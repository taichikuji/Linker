importScripts('../validation.js');

const CONFIG = {
  STORAGE_NAMESPACE: 'sync',
  RESOURCE_TYPES: ['main_frame']
};

const MAX_REGEX_RULES = chrome.declarativeNetRequest.MAX_NUMBER_OF_REGEX_RULES;
// This is always kept fulfilled after logging a failure, so a bad update cannot
// prevent the next storage change from rebuilding redirect rules.
let ruleSyncQueue = Promise.resolve();
let appliedSnapshot;

/**
 * Escapes text before inserting it into a declarativeNetRequest RE2 pattern.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeOmniboxText(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
  return value.replace(/[&<>"']/g, character => entities[character]);
}

/**
 * Reads all compatible Linkify/Linker entries from sync storage.
 */
async function getStoredEntries() {
  const stored = await chrome.storage[CONFIG.STORAGE_NAMESPACE].get(null);
  return Object.entries(stored)
    .filter(([key, value]) => isStoredEntry(key, value))
    .sort(([left], [right]) => left.localeCompare(right));
}

/**
 * Builds one fallback rule for every shortcut. Parameterized entries get one
 * additional higher-priority rule that substitutes the trailing value into
 * each `{*}` token.
 */
function buildRedirectRules(entries) {
  let nextRuleId = 1;
  const rules = [];

  entries.forEach(([shortcut, value]) => {
    const directShortcut = escapeRegex(shortcut);
    const parameterized = hasVariable(value.url);
    const defaultUrl = parameterized ? value.fallbackUrl : value.url;

    if (parameterized) {
      const regexSubstitution = value.url.replaceAll(VARIABLE_TOKEN, '\\1');

      rules.push({
        id: nextRuleId++,
        priority: 2,
        action: {
          type: 'redirect',
          redirect: { regexSubstitution }
        },
        condition: {
          regexFilter: `^https?://go/${directShortcut}/([^?#]+?)/?(?:[?#].*)?$`,
          resourceTypes: CONFIG.RESOURCE_TYPES
        }
      });
    }

    rules.push({
      id: nextRuleId++,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: { url: defaultUrl }
      },
      condition: {
        regexFilter: `^https?://go/${directShortcut}/?(?:[?#].*)?$`,
        resourceTypes: CONFIG.RESOURCE_TYPES
      }
    });
  });

  return rules;
}

/**
 * Atomically replaces Linker's dynamic redirect rules.
 */
async function updateRedirectRules(verifyOnly) {
  const entries = await getStoredEntries();
  const snapshot = JSON.stringify(entries);
  if (verifyOnly && snapshot === appliedSnapshot) return entries;
  const newRules = buildRedirectRules(entries);

  const oldRules = await chrome.declarativeNetRequest.getDynamicRules();
  try {
    if (newRules.length > MAX_REGEX_RULES) {
      throw new Error(`Generated ${newRules.length} regex rules; browser limit is ${MAX_REGEX_RULES}.`);
    }
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: oldRules.map(rule => rule.id),
      addRules: newRules
    });
  } catch (error) {
    // Atomic rejection leaves old destinations active. Retire only obsolete routes.
    appliedSnapshot = undefined;
    const route = rule => JSON.stringify([rule.condition.regexFilter, rule.action.redirect]);
    const wanted = new Set(newRules.map(route));
    const stale = oldRules.filter(rule => !wanted.has(route(rule))).map(rule => rule.id);
    if (stale.length) await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: stale });
    throw error;
  }
  appliedSnapshot = snapshot;
  return entries;
}

/**
 * Serializes updates so rapid sync-storage changes cannot install stale rules.
 */
function scheduleRuleUpdate(verifyOnly = false) {
  const next = ruleSyncQueue.then(() => updateRedirectRules(verifyOnly));
  ruleSyncQueue = next.catch(error => {
    console.error('Error updating Linker redirect rules:', error);
  });
  return next;
}

async function testShortcut(shortcut) {
  if (!isValidShortcut(shortcut)) throw new Error('Cannot test an invalid shortcut.');
  const url = `http://go/${shortcut}`;

  // Use the applied snapshot, rather than racing storage against rule installation.
  const appliedEntries = await scheduleRuleUpdate();
  if (!appliedEntries.some(([name]) => name === shortcut)) {
    throw new Error('This shortcut is no longer available.');
  }
  await chrome.tabs.create({ active: true, url });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'test-shortcut' && message?.type !== 'rules-ready') return;
  const operation = message.type === 'rules-ready' ? scheduleRuleUpdate(true) : testShortcut(message.shortcut);
  operation.then(
    () => sendResponse({ ok: true }),
    error => sendResponse({ ok: false, error: error.message || 'Could not test the shortcut.' })
  );
  return true;
});

async function openSidePanel(sourceTab) {
  try {
    await chrome.sidePanel.open({ windowId: sourceTab.windowId });
    await chrome.runtime.sendMessage({
      type: 'focus-search',
      windowId: sourceTab.windowId
    }).catch(() => {});
  } catch (error) {
    console.error('Error opening Linker side panel:', error);
  }
}

chrome.action.onClicked.addListener(openSidePanel);

chrome.omnibox.onInputChanged.addListener(async (text, suggest) => {
  try {
    const query = text.trim().toLowerCase();
    const entries = await getStoredEntries();
    suggest(entries
      .filter(([name]) => name.toLowerCase().startsWith(query))
      .slice(0, 5)
      .map(([name, entry]) => ({
        content: name,
        description: `go/${escapeOmniboxText(name)} — ${escapeOmniboxText(entry.url)}`
      })));
  } catch (error) {
    console.error('Error loading Linker suggestions:', error);
    suggest([]);
  }
});

chrome.omnibox.onInputEntered.addListener(async (text, disposition) => {
  const input = text.trim().split(/[?#]/, 1)[0];
  const name = input.split('/')[0];
  const shortcut = name.toLowerCase();
  const url = `http://go/${input}`;
  // A rewritten path could miss the redirect rule and request the go host.
  if (!shortcut || new URL(url).pathname !== `/${input}`) return;

  try {
    const entry = (await scheduleRuleUpdate(true)).find(([key]) => key === shortcut)?.[1];
    const suffix = input.slice(name.length + 1);
    if (!entry || (suffix && !hasVariable(entry.url))) return;

    await (disposition === 'currentTab'
      ? chrome.tabs.update({ url })
      : chrome.tabs.create({ url, active: disposition === 'newForegroundTab' }));
  } catch (error) {
    console.error('Error opening Linker shortcut:', error);
  }
});

chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === CONFIG.STORAGE_NAMESPACE && Object.keys(changes).length > 0) {
    // Storage has already accepted the shortcut; only the browser routing failed.
    scheduleRuleUpdate().catch(() => {
      chrome.runtime.sendMessage({ type: 'rule-update-failed' }).catch(() => {});
    });
  }
});

// Background contexts can start independently of browser startup events.
scheduleRuleUpdate().catch(() => {});
