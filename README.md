# Rassvet Hover Clipper

[한국어](README.ko.md) · [Chrome Web Store](https://chromewebstore.google.com/detail/rassvet-hover-clipper/kecmcejecfcjflefddacapgjfjhegapp) · [Changelog](CHANGELOG.md) · [Privacy Policy](Privacy%20Policy)

Copy any link by hovering over it and pressing Shift. No right-click menu needed.

It began as a companion for Hitomi Downloader, where changing query parameters made
the same page look like several different URLs. Clean URL mode exists to solve that.

## Usage

| Action | Result |
| --- | --- |
| Hover a link + `Shift` | Copies the URL |
| Hover an image without a link + `Shift` | Copies the image URL |
| `Alt+Shift` (`Option+Shift` on macOS) | Copies as Markdown: `[text](URL)` or `![alt](URL)` |
| `Alt+C` or `Alt+Shift+C` | Turns Clean URL mode on or off |

Each press copies once; moving the pointer with `Shift` held copies nothing.
While you are typing in a text field, `Shift` copies only when tapped on its own.

**Clean URL mode** is on by default and removes everything from the first `?`:
`https://example.com/post/1?from=feed` becomes `https://example.com/post/1`.
Turn it off for sites that identify pages by a parameter, such as `watch?v=...`.
Image URLs always keep their parameters.

If `Alt+C` does not work, assign it at `chrome://extensions/shortcuts`.

## Install from source

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension` folder.

## Development

| Path | Role |
| --- | --- |
| `extension/core.js` | Default settings, URL and Markdown formatting |
| `extension/content.js` | Hover detection, copying and on-page messages |
| `extension/popup.*` | Settings popup |
| `extension/background.js` | `Alt+C` command and first-install guidance |
| `tools/source.yaml` | Source text for all 12 locales; edit this, not `_locales/` |

Requires Node.js 22+ and Python 3 with PyYAML. There are no npm packages to install.

```sh
npm test              # unit tests
npm run test:browser  # installs the extension in headless Comet (or Chrome, Edge) and tests it
npm run i18n          # regenerate extension/_locales
npm run build         # create dist/hover-clipper-<version>.zip for the store
```

To release, update `version` in `extension/manifest.json` and `CHANGELOG.md`, then run
`npm run build`. Keep the `Privacy Policy` file name: the store listing links to it.

## License

[MIT](LICENSE)
