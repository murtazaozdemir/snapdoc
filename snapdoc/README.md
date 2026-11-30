# SnapDoc: Preview Exporter

SnapDoc is a Preview Exporter — a Chrome extension that saves the pages
**currently displayed** in a Google Drive document preview as a PDF, Word,
PowerPoint, images, or a ZIP.

It captures only what is already rendered on your screen — the same content you
could screenshot by hand. It does **not** fetch, decrypt, or extract the
underlying protected file, and it does not change the owner's sharing settings.
You are responsible for respecting copyright, confidentiality, and licensing of
anything you export.

## Install (unpacked)

1. Open Chrome and go to `chrome://extensions`.
2. Turn on **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select this `snapdoc` folder.
5. The extension icon appears in the toolbar (pin it for easy access).

## Use

1. Open a document in Google Drive so the **preview** is showing
   (a `drive.google.com/file/d/.../view` page, not the file list).
2. Wait for the first page to render.
3. Click the extension icon. The output file name is **auto-filled with the
   document's real name**, and the detected **page count** is shown.
4. Optionally set a **page range** (e.g. From 20, To 50). Leave both blank for
   the whole document.
5. Click **Export PDF** or **Export images**.
6. The extension steps through each page in range, waits for it to render,
   captures it, and downloads the result. A counter shows progress on the page.

### Does scroll speed matter?

Yes — Drive loads each page's image only when it scrolls near view. The
extension doesn't use a fixed scroll speed; it waits up to 6 seconds for each
page to finish rendering before capturing, so pacing is driven by rendering, not
a speed setting. Slower connections take longer but stay reliable. Keep the
Drive tab in the foreground while it runs — background tabs are throttled and
can produce blank pages.

## Features

- Export to **PDF**, **Word (.docx)**, **PowerPoint (.pptx)**, individual
  **images**, or a single **ZIP** of images (Word/PowerPoint embed each page as
  an image — not editable text, which would require OCR)
- **JPEG or PNG** output; JPEG quality Normal/High/Maximum
- **Lossless PDF** option (raw pixels via FlateDecode) for perfectly crisp text
- **Page range** (e.g. 20–50) that stops scanning at your "To" page
- **PDF page size** (Original / A4 / A3 / A5 / Letter / Legal / Tabloid) and
  **orientation** (Auto / Portrait / Landscape), images fit centered
- **Auto-detects** the document's real name and page count
- **Cancel** button to stop a long run
- **Remembers your settings** between sessions
- Works with both image- and canvas-based Drive previews

## Notes & limitations

- Only what the preview actually renders can be captured. Very long documents
  are fine — the extension scrolls through them automatically.
- PDF output is image-based (one picture per page); it has no selectable text,
  just like a scan.
- Google Slides previews and some non-standard viewers may not be detected.
- If nothing is captured, reload the Drive tab and reopen the preview, then try
  again — the content script needs to load with the page.

## Files

- `manifest.json` — extension manifest (MV3)
- `content.js` — scrolls the preview, collects rendered page images/canvases
- `pdf.js` — self-contained PDF writer (no external libraries)
- `zip.js` / `ooxml.js` — ZIP writer and Word/PowerPoint builders
- `popup.html` / `popup.js` — the toolbar UI
- `build.mjs` / `package.json` — obfuscated build tooling for the store

## Building for the Chrome Web Store

The clean source in this folder loads directly as an unpacked extension for
development. For the store, ship an obfuscated build:

```
npm install     # once
npm run build   # creates ./dist
```

Then zip the **contents** of `dist/` and upload that zip. Keep this source repo
private; publish only the zipped `dist/`. Obfuscation is a deterrent, not real
protection — see `MONETIZATION.md` for the server-gated approach to protecting
paid features.
