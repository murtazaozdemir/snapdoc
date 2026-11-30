# TODO — future ideas

## OCR / searchable text layer (planned, not yet implemented)

Add optional OCR (optical character recognition) over the captured page images
to produce:

- A **searchable, selectable-text PDF** (image + hidden text layer underneath).
- **Plain-text (.txt)** export.
- Selectable text inside the Word (.docx) export.

Notes / tradeoffs to weigh when building it:

- Runs entirely on the already-captured page images (no access to the original
  file), so it stays within "capture what's on screen."
- Requires bundling an in-browser OCR engine (several MB) — increases the
  extension size.
- Adds noticeable processing time per page.
- Accuracy depends on capture sharpness, so higher Drive zoom matters even more.
- Would satisfy two pieces of user feedback: the ".txt export" request and the
  "text-based / selectable PDF" request. (It still cannot recover the original
  vector text layer — only a recognized approximation.)

Status: parked for a future version.

## Promotion / Google visibility (open items, added 2026-10-03)

Done: Search Console property `https://murtazaozdemir.github.io/snapdoc/` (HTML-file
verification, `google04d5e4a59102332a.html` — never delete it), landing page with
"Add to Chrome" button, meta/OG tags, structured data, 3 how-to guides, sitemap.xml.
Site source: `snapdoc-repo/` (GitHub Pages, push to `main` = live).

Still open (need Murtaza's Google login, so not automatable here):
- [ ] Search Console → Sitemaps: remove the `/sitemap.xml` entry ("Couldn't fetch",
      the leading slash points at the domain root, which 404s) and resubmit as
      `sitemap.xml`. "Couldn't fetch" can linger a few hours on new submissions.
- [ ] Search Console → URL Inspection → Request indexing for the homepage.
- [ ] Chrome Web Store dashboard → Store listing → Official URL → pick the verified
      site, then publish.
- [ ] Bing Webmaster Tools → "Import from Google Search Console" (covers Bing + DuckDuckGo).
- [ ] Ask early users for Chrome Web Store ratings (biggest in-store ranking factor).
- [ ] Post on Product Hunt, Reddit (r/chrome_extensions, r/productivity), AlternativeTo.
- [ ] ~60s YouTube demo with the store link in the description.
- [ ] Optional: custom domain (snapdoc.app if owned) instead of github.io; it would
      also allow a real robots.txt (only honored at a domain root).

Messaging rule: never market it as "download view-only files" / "bypass restrictions";
that invites Chrome Web Store policy review. Keep "save the pages you're viewing".
