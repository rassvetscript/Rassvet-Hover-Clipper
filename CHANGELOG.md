# Changelog

Newest first. Entries marked † were missing from the original changelog and were
reconstructed by comparing the archived source of each version; their dates are
file dates. Since 1.8.5, released sources are available through the git tags.

## 1.11

- **1.11.2** (2026-12-29) Chrome Web Store release.
  - Changed: dividers inside popup cards are inset equally on both sides.
- **1.11.1** (not published)
  - Fixed: moving across a page with Shift held no longer copies every link. Each copy needs its own key press.
  - Fixed: the settings page of the popup was wider than the About page. Introduced in 1.11.0; 1.10.2 also widened briefly when going back.
  - Changed: redesigned the popup with grouped cards, a constant 320 × 460 size and the assigned shortcut shown in place.
  - Internal: browser tests use Comet by default and check the real popup window.
- **1.11.0** (not published)
  - Added: image URLs can be copied, with a popup switch to turn this off. Links win over images inside them, and image URLs keep their parameters.
  - Added: Alt can be pressed before or after Shift for Markdown. Links in SVG and open web components work.
  - Fixed: typing with Shift in a text field no longer overwrites the clipboard. A lone Shift tap there still copies.
  - Fixed: holding Shift no longer copies repeatedly, and Shift no longer stays active after switching windows.
  - Fixed: the first mode toggle after installation had no effect, and other open tabs kept the old mode.
  - Fixed: failed copies are reported as failures, and links without a URL no longer empty the clipboard.
  - Fixed: the extension stopped working on pages that block storage access.
  - Security: link text is no longer interpreted as HTML, and page scripts can no longer trigger a copy.
  - Changed: on-page messages are isolated, so they no longer restyle websites.
  - Changed: removed the Google Fonts request and the `tabs` permission; lowered the minimum Chrome version from 140 to 120.
  - Changed: shortcut settings open after installation only if Alt+C was not assigned.
  - Internal: rewrote the content script, moved the extension into `extension/`, and added unit and browser tests.

## 1.10

- **1.10.2** (2025-10-27) † Removed unused popup styles. Chrome Web Store release (2025-10-28).
- **1.10.1** (2025-10-11) UX enhancement and optimization. † Renamed "tooltip" to "toast" throughout the code and localized the popup's "Settings" header.
- **1.10.0** (2025-10-06) † Rebuilt the popup layout with a fixed header and a scrollable About page. Disabled the context menu inside the popup.

## 1.9

- **1.9.2** (2025-10-06) Changed the copy message from text-centric to icon-centric.
- **1.9.1** (2025-10-05) Copied URLs are shown in teal in Markdown mode.
- **1.9.0** (2025-10-04) Enhanced visual feedback for the popup window. † Added the `zh_CN` locale.

## 1.8

- **1.8.6** (2025-10-01) † Adjusted popup styles and one message in seven locales.
- **1.8.5** (2025-09-22) Enhanced the multilingual support framework.
- **1.8.4** (2025-09-20) Easier access to keyboard shortcut settings.
- **1.8.3** (2025-09-20) Modernized how Clean URL mode notifications are triggered.
- **1.8.2** (2025-09-20) Visual improvements to the popup window.
- **1.8.1** (2025-09-20) Replaced the checkbox with a toggle switch.
- **1.8.0** (2025-09-20) Added the popup settings window.

## 1.7

- **1.7.4** (2025-09-20) Reorganized the multilingual support system.
- **1.7.3** (2025-09-14) Added a shadow to the toggle message.
- **1.7.2** (2025-09-14) Added a blurred tooltip background, dynamic corner radius and minor contrast tweaks.
- **1.7.1** (2025-09-14) Optimized color contrast.
- **1.7.0** (2025-09-13) Added automatic light and dark mode.

## 1.6

- **1.6.10** (2025-09-13) Moved tooltip styles into CSS.
- **1.6.9** (2025-09-12) Code style cleanup.
- **1.6.8.1** (2025-09-12) † Highlighted the copied URL in green and lightened the tooltip backgrounds.
- **1.6.8** (2025-09-11) Shortened the cross-fade to a consistent 75 ms.
- **1.6.7** (2025-09-11) Added a cross-fade between tooltips.
- **1.6.4** (2025-09-11) Improved tooltip overlap prevention.
- **1.6.3** (2025-09-11) Adjusted the toggle message.
- **1.6.2** (2025-09-10) † Colored the ON/OFF state in the toggle message.
- **1.6.1** (2025-09-10) Turned Clean URL mode on by default and made it persistent.
- **1.6.0** (2025-09-10) Added Clean URL mode, which removes query parameters. Toggled with Alt+Shift+C.

## 1.0 – 1.5

- **1.5.1** (2025-09-09) Tooltips no longer intercept the mouse.
- **1.5.0** (2025-09-09) Added a one-second tooltip showing the copied URL.
- **1.4.1** (2025-09-07) Optimized the visual feedback animation.
- **1.4.0** (2025-09-07) Markdown modifier changed from Meta to Alt. Added Russian, Japanese and Spanish.
- **1.3.0** (2025-09-06) Added Chinese.
- **1.2.0** (2025-09-06) Added visual feedback.
- **1.1.0** (2025-09-06) Added Markdown copying with the Meta key.
- **1.0.0** (2025-09-05) Initial version: copy links with Shift.
