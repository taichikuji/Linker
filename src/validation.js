const VARIABLE_TOKEN = '{*}';

function isStoredEntry(shortcut, value) {
  return Boolean(
    isValidShortcut(shortcut) && value
    && typeof value === 'object'
    && isValidTargetUrl(value.url)
    && (!hasVariable(value.url) || isValidDefault(value.fallbackUrl))
  );
}

function isValidShortcut(shortcut) {
  return typeof shortcut === 'string' && shortcut.length > 0
    && shortcut.length <= 100
    && !/[\s/?#&%\\]/u.test(shortcut)
    && new URL(`http://go/${shortcut}`).pathname === `/${shortcut}`;
}

function isValidTargetUrl(url) {
  if (typeof url !== 'string' || (hasVariable(url) && url.includes('\\'))) return false;

  try {
    return ['http:', 'https:'].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

function hasVariable(url) {
  return url.includes(VARIABLE_TOKEN);
}

function isValidDefault(url) {
  return isValidTargetUrl(url) && !hasVariable(url);
}
