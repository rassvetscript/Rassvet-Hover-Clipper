# Rassvet Hover Clipper

[한국어](README.ko.md) · [Chrome Web Store](https://chromewebstore.google.com/detail/rassvet-hover-clipper/kecmcejecfcjflefddacapgjfjhegapp) · [Changelog](CHANGELOG.md) · [Privacy Policy](Privacy%20Policy)

Copy any link by hovering over it and pressing Shift. No right-click menu needed.

It began as a companion for Hitomi Downloader, where changing query parameters made
the same page look like several different URLs. Clean URL mode exists to solve that.

## Usage

| Action | Result |
| --- | --- |
| Hover a link + `Shift` | Copies the URL |
| Hold `Alt` (`Option` on macOS), then `Shift` | Copies `[text](URL)` |
| `Alt+C` | Turns Clean URL mode on or off |

**Clean URL mode** is on by default and removes everything from the first `?`:
`https://example.com/post/1?from=feed` becomes `https://example.com/post/1`.
Turn it off for sites that identify pages by a parameter, such as `watch?v=...`.

If `Alt+C` does not work, assign it at `chrome://extensions/shortcuts`.

## Install from source

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select this folder.

## Development

| File | Role |
| --- | --- |
| `content.js`, `styles.css` | Hover detection, copying and toasts on web pages |
| `popup.html`, `popup.css`, `popup.js` | Settings popup |
| `background.js` | `Alt+C` command and first-install guidance |
| `source.yaml` | Source text for all 12 locales |
| `build_i18n.py` | Generates `_locales/` from `source.yaml` (requires PyYAML) |
| `prepare_release.py` | Creates a comment-free release copy |

## License

MIT, as declared by the author.
