# SnapDoc — Chrome Web Store submission pack

Everything below is ready to paste into the Chrome Web Store Developer Dashboard
when you publish. Character limits noted where the store enforces them.

---

## Name
`SnapDoc: Preview Exporter`

## Summary  (max 132 characters)
`Save Google Drive document previews as PDF, Word, PowerPoint or images — with page ranges, quality options, all done locally.`

## Category
Productivity  (secondary: Workflow & Planning, if a second is offered)

## Language
English (United States)

---

## Detailed description  (paste into "Description")

Save the pages you're viewing in a Google Drive document preview as a polished
PDF, Word, PowerPoint, or image file — in a couple of clicks.

SnapDoc captures the pages already displayed in the Drive preview and turns them
into the format you need. It's built for the moment when you can open and read a
document in Drive and simply want your own copy to keep, print, or drop into a
report or deck.

WHAT YOU CAN EXPORT
• PDF — one page per sheet, with optional A4 / A3 / A5 / Letter / Legal /
  Tabloid page sizes and portrait/landscape orientation
• Word (.docx) — each page placed as a full-page image
• PowerPoint (.pptx) — each page as its own slide
• Images — JPEG or PNG, saved individually or bundled into a single ZIP

MADE TO BE FLEXIBLE
• Page ranges — export just pages 20–50 instead of the whole document
• Quality control — JPEG (Normal / High / Maximum) or lossless PNG
• Lossless PDF option for perfectly crisp text
• Automatic file-name and page-count detection
• Cancel a long export at any time
• Remembers your settings between sessions

PRIVATE BY DESIGN
Everything happens locally in your browser. SnapDoc does not collect, transmit,
or store your documents or any personal data on any server. Files are generated
on your own device.

TIP FOR THE SHARPEST RESULTS
Zoom the Drive viewer to 150–200% before exporting — Drive then renders each
page at a higher resolution, and SnapDoc captures that extra detail.

GOOD TO KNOW
SnapDoc works with the content already displayed in your browser preview — the
same pages you can see and read. It does not bypass access controls, decrypt
files, or download anything you cannot already view, and it does not change a
document's sharing settings. Exported Word and PowerPoint files contain page
images, not editable/selectable text (that would require OCR, which is planned
for a future update). Google Slides previews are not currently supported.

Please respect copyright, confidentiality, licensing terms, and your
organization's policies. You are responsible for ensuring your use complies with
applicable laws and agreements.

SnapDoc is an independent, third-party extension and is not affiliated with,
sponsored by, or endorsed by Google. Google Drive is a trademark of Google LLC.
Use of this trademark is subject to Google Permissions.

---

## Single purpose  (paste into "Single purpose description")
SnapDoc has one purpose: to let the user save the document pages currently
displayed in a Google Drive preview as a PDF, Word, PowerPoint, or image file.

---

## Permission justifications  (paste each into the matching field)

(Note: this build uses NO host permission — only activeTab — to avoid the
in-depth host-permission review.)

activeTab
When the user clicks the SnapDoc toolbar button on a Google Drive preview, the
extension uses activeTab to access that current tab only, at that moment, so it
can read the pages already rendered and detect the document name and page count.
No standing access to any site is kept.

scripting
Used to inject the capture code (PDF/Word/PowerPoint/image builders) into the
active Google Drive tab on demand when the user starts an export.

storage
Used to remember the user's export preferences (chosen format, image quality,
page size and orientation) locally between sessions, so they don't have to
reconfigure each time. Nothing stored here leaves the device.

REMOTE CODE
No. SnapDoc contains all its code within the package and loads no remote or
external scripts.

---

## Data usage disclosures  (check-boxes in "Privacy practices")

- Does this item collect or use ... personally identifiable information? NO
- ... health information? NO
- ... financial and payment information? NO
- ... authentication information? NO
- ... personal communications? NO
- ... location? NO
- ... web history? NO
- ... user activity (clicks, mouse, keystrokes)? NO
- ... website content (text, images, files the user is viewing)?
      SnapDoc processes the preview pages the user chooses to export, but does so
      entirely on the user's device and never transmits or stores them remotely.
      (If a checkbox is required here, disclose "website content — processed
      locally, not transmitted.")

Certifications (tick all three):
- I do not sell or transfer user data to third parties, outside of approved use cases
- I do not use or transfer user data for purposes unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

Privacy policy URL:
https://murtazaozdemir.github.io/snapdoc/privacy.html

---

## Assets to upload

- Store icon: 128×128 — use icon128.png (already in the package)
- Screenshots: 1280×800 or 640×400, at least one required. Suggested set:
  1. The SnapDoc popup open over a Drive document preview
  2. The "Export as" format picker (PDF / Word / PPT / Images)
  3. PDF layout options (page size + orientation)
  4. A finished exported PDF/Word file open on screen
- Small promo tile (optional but recommended): 440×280
- Marquee promo (optional): 1400×560

---

## Suggested version to submit
1.7.2
