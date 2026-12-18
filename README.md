<p align="center">
  <img src="assets/icon_color.svg" alt="Linker mascot" width="128">
</p>

<h1 align="center">Linker</h1>

<p align="center">
  Create personal <code>go/</code> shortcuts for the websites you use most. 🦝
</p>

Know what go/links are? Great!

Don't know what go/links are? If curious, read about it [here!](https://www.trot.to/history-of-go-links)

Linker brings personal `go/` shortcuts to your browser, with routing handled locally.

<p align="center">
  <a href="https://chromewebstore.google.com/detail/linker/nacggecaljkbjoghmiidmkpgpkfpmhgm">
    <img src="https://developer.chrome.com/static/docs/webstore/branding/image/iNEddTyWiMfLSwFD6qGq.png" alt="Available in the Chrome Web Store" width="206">
  </a>
</p>

## Preview

<p align="center">
  <img src="assets/linker-preview.webp" alt="Linker beside its GitHub repository in a Mac browser window, showing three shortcuts including go/release" width="720">
</p>

## How it works

Linker's core workflow is simple: create a shortcut, then use `go/` to open it quickly.

### Save a shortcut

Click the Linker toolbar icon to open the side-panel manager, then select **Add new shortcut**. Use a unique, URL-safe name and an HTTP or HTTPS destination. A destination containing `{*}` requires a default URL without `{*}` for use without a value. Linker checks these inputs and the browser's shortcut capacity before saving; to change an existing shortcut, edit it instead.

If the destination is already saved, Linker shows the matching shortcuts with an **Edit** action. Matches preserve query strings, fragments, and path differences; a shortcut's default URL is labeled separately. These hints are advisory, so you can save another name for the same destination.

If a shortcut is saved but its redirect cannot be verified, the editor closes and **Retry redirect** stays available until dismissed. Retrying checks the browser rules without saving the shortcut again or opening a tab.

After a successful save and redirect check, the editor closes and **Add new shortcut** is immediately available again. A notification offers optional **Test shortcut** and **Edit** actions; dismiss it with × or Escape, or let it disappear after eight seconds. The timer pauses while you hover, focus its controls, or run a test. Test opens the actual `go/<shortcut>` address in a new tab after the browser's redirect rules are ready. For a parameterized shortcut, it tests the default destination. Opening the test tab does not verify that the destination website is available.

```mermaid
flowchart TD
  accTitle: Save a Linker shortcut
  accDescr: Enter a name and destination, add a default URL if the destination contains a variable, and save if validation and capacity checks pass. Otherwise, review the error and adjust the shortcut. Saving reports success or an error.
  A["Open the side-panel editor"] --> B["Enter a name and destination"]
  B --> C{"Does the URL contain {*}?"}
  C -->|Yes| D["Enter a default URL"]
  C -->|No| E{"Can this shortcut be saved?"}
  D --> E
  E -->|No| F["Review the error and adjust"]
  F --> B
  E -->|Yes| G["Save the shortcut"]
  G --> H{"Did saving succeed?"}
  H -->|Yes| I["Shortcut appears in the manager"]
  H -->|No| J["Show a save error"]
```

### Open a shortcut

Visit `go/<shortcut>` to open its destination. For example, save `issues` with destination `https://github.com/taichikuji/Linker/issues/{*}` and default URL `https://github.com/taichikuji/Linker/issues`: `go/issues/123` opens issue 123, while `go/issues` opens the issue list. A trailing slash is optional; query strings and fragments on the `go/` URL are ignored, so `go/issues/123/?src=slack#details` also opens issue 123.

```mermaid
flowchart TD
  accTitle: Open a Linker shortcut
  accDescr: Only URLs matching a saved shortcut rule are redirected. A regular shortcut opens its saved URL. A destination containing a variable uses the supplied value, or opens its default URL when no value is supplied.
  A["Visit a go/ URL"] --> B{"Does the URL match<br/>a saved shortcut rule?"}
  B -->|No| C["Leave navigation alone"]
  B -->|Yes| D{"Does the destination contain {*}?"}
  D -->|No| E["Open the saved URL"]
  D -->|Yes| F{"Was a value supplied?"}
  F -->|Yes| G["Replace {*} with the value"]
  G --> H["Open the resulting URL"]
  F -->|No| I["Open the default URL"]
```

Ordinary URLs, unknown shortcuts, and unsupported `go/` paths receive no redirect from Linker. For example, a shortcut without `{*}` does not accept an extra path such as `go/docs/123`.

The manager displays shortcuts as a compact list, with search in the header and **More actions (⋮) → Help, Export, Import**. Click outside More actions or press Escape to close it. Press Cmd/Ctrl+F outside the editor or a dialog to focus search. Results highlight matching shortcut names and URL text, including query strings and fragments. Press Enter to open the first result. A `/{value}` suffix marks variable shortcuts. Opening one from the manager uses its default URL. In Chrome's address bar, type `go/` and press Space to see saved shortcut names matching the prefix you type; unknown or unsupported inputs do not open a tab.

You can export shortcuts as JSON and import them into Linker, including compatible [Linkify](https://chromewebstore.google.com/detail/linkify/gojgbkejhelijlkgpmlbbkklljgmfljj) exports. Imports reject conflicting names after trimming and lowercasing. Shortcuts use Chrome's sync storage and can sync between browsers according to your Chrome Sync settings. The manager follows your browser's light or dark theme.

Linker routes shortcuts in your browser without a developer-operated server or a Linker account. Destination websites, Chrome's favicon support, and Chrome Sync may use the network.

For examples and the full explanation, see the [How to use Linker guide](https://github.com/taichikuji/Linker/wiki/How-to-use-Linker).

Read the [Linker Privacy Policy](PRIVACY.md) for details about shortcut data and Chrome Sync.

## A small note about Firefox

Although Linker supports MV3 which is also supported on Firefox, there's no official support for this as I do not personally use it.

You may want to port the extension to Firefox. I won't stop you. If you want to help me do this, I'd also appreciate it!

## Development

To develop new features, or fix bugs, follow this;

The project has no runtime dependencies. Run the test suite with Bun:

```bash
bun test
```

Before releasing, test the extension in Chrome and at least one other Chromium browser such as Brave or Edge. Check the side panel at narrow and wide widths, URL prefill, direct and parameterized shortcuts, import/export, redirect rules, and behavior after restarting the browser. The release workflow is documented in [GUIDE.md](.github/workflows/GUIDE.md).

## Contributing

I am more than happy to see and welcome contributors! Just please respect my way of coding.

I like things minimal and code should be readable and efficient.
If you see something you'd genuinely do better than me, I'd be more than happy to accept a Pull Request from you!

## Support

If you would like to support me, you can [buy me a coffee via PayPal](https://paypal.me/ivanperezf).

## Icon palette

- White: [#fce7d2](https://www.color-hex.com/color/fce7d2)
- Orange: [#db8758](https://www.color-hex.com/color/db8758)
- Brown: [#b13d14](https://www.color-hex.com/color/b13d14)

Found a bug or have an idea? Please report it with enough context to reproduce the behavior.

Thanks for taking the time to use Linker.

Much love 🦝❤️
