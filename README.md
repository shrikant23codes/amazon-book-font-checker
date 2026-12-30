# Amazon.in Book Font Checker

A minimal, on-demand Chrome Extension (Manifest V3) that checks book reviews on `amazon.in` to warn you if buyers report small or hard-to-read font.

Nothing runs automatically while you browse — it only checks when you click the extension icon.

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/amazonin-book-font-checke/lfmjlnphgbegflohmelcmibokjbpldhg)**

## Screenshots

| Small font reported | No small font issues found |
| :---: | :---: |
| <img src="screenshots/warning.png" alt="Small font reported warning dialog" width="340" /> | <img src="screenshots/clear.png" alt="No small font issues found dialog" width="340" /> |

## How it works

1. Open any book page on `amazon.in`.
2. Click the **Amazon.in Book Font Checker** toolbar icon.
3. The extension scans:
   - Visible reviews on the page (plus Amazon's "Customers say" summary, if present)
   - Amazon.in's review search results for `font` and `print` using your active browser session (with automatic fallback to on-page reviews if Amazon redirects to sign-in or rate-limits)
4. A small floating dialog appears in the top-right corner telling you whether small-font complaints were found, along with a direct link to check the filtered reviews and a `×` button (or `Esc`) to close it.

Click the extension icon again to toggle the dialog closed.

## Install

### Chrome Web Store

Install directly from the [Chrome Web Store](https://chromewebstore.google.com/detail/amazonin-book-font-checke/lfmjlnphgbegflohmelcmibokjbpldhg).

### Locally (for development)

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select this folder (`amazon-book-font-checker`).

## Extending keywords

All detection rules live in [keywords.js](keywords.js) inside `CONFIG`:

- `searchQueries`: keywords passed to Amazon.in's review search (`filterByKeyword`).
- `subjects`: words referring to typography (`font`, `print`, `text`, `letters`, ...).
- `sizeModifiers`: words/phrases indicating small or hard-to-read text (`small`, `tiny`, `hard to read`, `chota`, ...).
- `strongPhrases`: standalone phrases that strongly indicate small font (`magnifying glass`, `eye strain`, ...).
- `negations`: phrases that suppress false positives in the same sentence (`not small`, `good font`, `large print`, ...).
- `proximityWindow`: maximum word distance between a subject and a size modifier.

## Development checks

```bash
node --check background.js keywords.js ui.js checker.js
node --test tests/keywords.test.mjs
```
