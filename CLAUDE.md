# CLAUDE.md — SnapDoc

A rulebook, not a manual (Rule 9 step 2). The user-facing manual is
`snapdoc/README.md`; future feature ideas are `snapdoc/TODO.md`; open work and
audit findings are `TODO.md` beside this file.

Written 2026-11-06 as a stub holding only *Where The Logs Live*; filled in
2026-11-25. Every claim below was checked against the files on that date.

## What this is

**Two separate things in one folder, with different lifecycles. Most mistakes
here come from treating them as one app.**

| | What | Where | Ships how |
|---|---|---|---|
| **The extension** | `SnapDoc: Preview Exporter`, Chrome MV3, v1.7.3 | `snapdoc/` | Zip `dist/` → Chrome Web Store |
| **The site** | Static marketing + legal pages | `snapdoc-repo/` | Push to `main` → GitHub Pages |
| **`snapdoc-policy/`** | **Superseded.** A duplicate — see *Deliberate exceptions* | `snapdoc-policy/` | Ships nowhere |

The extension saves the pages **currently rendered** in a Google Drive document
preview as PDF, Word, PowerPoint, images or a ZIP, with page range, JPEG/PNG
quality and layout options. It captures what is already on screen; it does not
fetch, decrypt or extract the underlying file. That boundary is the product's
whole legal position — see `snapdoc/README.md` — so do not add anything that
reads the original file.

- **Web Store listing**: `olcbfnjipfnchjficmeajjaamajkojde`
  (`https://chromewebstore.google.com/detail/snapdoc-preview-exporter/olcbfnjipfnchjficmeajjaamajkojde`)
- **Site**: `https://murtazaozdemir.github.io/snapdoc/`
- **Site repo**: `github.com/murtazaozdemir/snapdoc` (remote URL is clean, no token)

## ⚠️ The extension source is in no repository

`/Users/Shared/snapdoc` has no `.git`. The only git tree under this folder is
`snapdoc-repo/.git`, and it tracks **14 files, all of them the static site**. So
the shipped product has **no history and no remote**, and `/Users/Shared/CLAUDE.md`
maps `snapdoc → snapdoc/snapdoc-repo`, which is why it was never in the GitHub
inventory either.

This is tracked as the audit finding `code-outside-the-repo` in `TODO.md`. It is
an open decision for Murtaza (it needs a new **private** repo — `build.mjs`'s own
header assumes one — plus a call on the six loose release zips). **A session
running in this folder cannot fix it**: the sandbox refuses every write under
`.git`, including inside `snapdoc-repo`. Measured 2026-11-25; the detail is in
`TODO.md`.

Practical consequence while it stands: **there is no undo here.** No commit, no
branch, no `git checkout --`. Treat every edit under `snapdoc/` as permanent, and
note `/Users/Shared/CLAUDE.md`'s merge rule forbids deleting anything under
`/Users/Shared` anyway.

## How to run it locally

No build step is needed to *run* it — the sources are classic scripts loaded
directly.

```sh
# Load the extension from source:
#   chrome://extensions → Developer mode → Load unpacked → select snapdoc/
```

Then open a Drive preview (`drive.google.com/file/d/.../view`, not the file list),
let the first page render, and click the toolbar icon. Keep the Drive tab in the
**foreground** — background tabs are throttled and produce blank pages.

The site is plain static files: open `snapdoc-repo/index.html`, or serve the
folder with any static server.

## How to build and deploy

```sh
cd snapdoc
npm install      # once — installs esbuild only (2 packages)
npm run build    # → dist/, minified
# then zip the CONTENTS of dist/ and upload to the Chrome Web Store
```

**`npm run build` is not a deploy.** Upload is manual in the Web Store dashboard
and goes through Google review. There is no CI and no deploy token anywhere in
this app.

**Never obfuscate.** v1.7.2 was **rejected** by Chrome Web Store review for
obfuscated code (control-flow flattening, hex identifiers, encoded string arrays
via `javascript-obfuscator`). Program Policies allow minification but not
obfuscation, so `build.mjs` uses esbuild's standard minifier only. The reason sits
in `build.mjs`'s header; keep it there.

**Verify the artefact, not the exit code** (the build writes files and a wrong
build still exits 0). After `npm run build`, confirm:

- `dist/detect.js` and `dist/encode.js` exist and are non-empty;
- `dist/popup.js`'s injection list is **all six** files:
  `files:["pdf.js","zip.js","ooxml.js","detect.js","encode.js","content.js"]`;
- every file's timestamp actually moved.

That check is not theoretical: `dist/` sat stale from 2026-08-14 until 2026-11-25,
self-consistently built from the *pre-split* source, so zipping it would have
shipped the old extension rather than a broken one — the failure mode that looks
like success.

**`dist/` is gitignored and regenerable. Never edit it; rebuild it.**

**A Web Store upload needs a version bump.** `dist/` currently carries `1.7.3`,
which is the version already published, and the Store rejects a duplicate. Bump
`snapdoc/manifest.json` **and** `snapdoc/package.json` together — they are
separate files holding the same number, with nothing enforcing that.

## How to test it

**There is no test suite. None. Not a single test file.** Nothing to run, and no
gate to add one to — there is no repository, so no pre-commit hook and no CI.

So every change to `snapdoc/` is verified by hand, and the floor is:

```sh
cd snapdoc && for f in *.js; do node --check "$f"; done   # syntax only
```

`node --check` proves the files parse and nothing more. The extension's real
behaviour needs the unpacked extension loaded against a real Drive preview, which
**no audit or judgement pass in this app has ever done** — see `TODO.md`. Do not
read a clean static check as a working extension.

## Secrets, services and data — all three are empty, deliberately

- **Secrets: none.** No API key, no token, no `.env`, nothing in a dashboard.
  Nothing to rotate. (Rule 4's inventory is therefore empty, not unwritten.)
- **Outside services the code calls: none.** Verified 2026-11-25 — there is no
  `fetch`, `XMLHttpRequest`, `sendBeacon` or `WebSocket` anywhere in the seven
  sources. The extension makes **no network requests at all**.
- **Analytics / telemetry: none**, which is the other half of why there are no
  logs below.
- **Chrome API surface**, the whole of it: `chrome.runtime.onMessage`,
  `chrome.scripting.executeScript`, `chrome.storage.local`, `chrome.tabs.query`,
  `chrome.tabs.sendMessage`.
- **Permissions**: `activeTab`, `scripting`, `storage` — and **no
  `host_permissions`**. Keep it that way; a host permission would change the
  Store review category and the privacy story.
- **The only stored data** is one `chrome.storage.local` key, `dpePrefs`
  (`popup.js:73` reads it, `popup.js:95` writes it) — the user's own export
  preferences, on their own machine. No document content is ever stored or sent.

**Backups (Rule 5): there is nothing to back up and nothing to restore**, because
there is no server, no database and no user data held anywhere. What is *not*
backed up is the source itself — see the no-repository warning above. That is the
real exposure here, and it is a version-control gap, not a backup gap.

## Where the logs live

**A browser extension and a static site: there is no server, so most of Rule 7
step 17 does not apply, and the parts that do are unmet.**

- **The extension logs to the browser console and nowhere else — exactly one call
  site**, `console.warn` at `snapdoc/content.js:82`. (The stub version of this file
  said six; that was true before the 2026-11-21 split and cleanup, and recounted
  to one on 2026-11-25.) A failure a user hits leaves **no record this project can
  read**, and there is no error-report path back.
- **The site has no request log at all.** Settled 2026-11-25: it is served by
  **GitHub Pages** from `github.com/murtazaozdemir/snapdoc` — three independent
  in-repo sources agree (`snapdoc-repo/sitemap.xml`'s `<loc>` entries,
  `index.html`'s `rel="canonical"` and its `og:url`, all
  `https://murtazaozdemir.github.io/snapdoc/`), and there is no `CNAME`, so no
  custom domain. GitHub Pages gives the repository owner **no access log**; the
  Traffic API's view and clone counts are a 14-day aggregate, not a request log.
  Not verified from here: that Pages is still *enabled* in repo settings, which
  needs the GitHub API — `gh` is blocked by this sandbox (`~/.config/gh`).
- **What step 17 still wants from an extension** and is not built: the release tag
  on every logged error, the last few steps before it, and any route for a user's
  failure to reach you. Not a `request_id` — that has no meaning without a server.

**No registrar and no renewal date** (Rule 30): `github.io` is GitHub's domain and
there is no custom domain to renew. Nothing expires. The one thing that must not
be deleted is the Search Console verification file
`snapdoc-repo/google04d5e4a59102332a.html`.

## Dashboard-only settings (Rule 9 step 9)

Nothing in this app is configured as code, because there is no platform config
file to put it in. These live only in a dashboard and would have to be
reconstructed from here:

| Setting | Where | Notes |
|---|---|---|
| GitHub Pages source (branch + `/root`) | repo Settings → Pages | No `CNAME`; no custom domain |
| Web Store listing, screenshots, pricing, visibility | Chrome Web Store dashboard | Copy lives in `snapdoc/STORE_LISTING.md` |
| Search Console property | Search Console | HTML-file verification; **never delete** `google04d5e4a59102332a.html` |

## Deliberate exceptions, with reasons (Rule 9 step 3)

1. **`sanitize` in `popup.js` duplicates `DOC_EXT_RE` from `detect.js`.** The
   popup page and the injected content script are separate worlds and share no
   module without a build step, so the extension list is duplicated on purpose.
   **The two literals must stay identical** — they had silently diverged
   (`sanitize` was missing `ods|odp|csv|epub`) until 2026-11-25. A comment above
   `sanitize` says so; keep it.
2. **Injected scripts hand work to each other through explicit `window.__DPE_*`
   properties** (`__DPE_buildPdf`, `__DPE_buildZip`, `__DPE_buildDocx`,
   `__DPE_buildPptx`, `__DPE_detect`, `__DPE_encode`). They are classic scripts
   sharing one global scope, so this namespace is the contract, not an accident.
   Follow it rather than adding bare globals — doing so is also what kept the
   2026-11-21 split of `content.js` from producing a cascade of false
   `no-unused-vars` findings.
3. **`snapdoc-policy/` is a superseded duplicate, kept not deleted.** Its README
   describes publishing the legal pages to a separate public `snapdoc-policy`
   repo; that never happened — the pages went into the `snapdoc` repo instead. Its
   `privacy.html` and `terms.html` are **byte-identical** to `snapdoc-repo/`'s.
   It is retained because `/Users/Shared/CLAUDE.md` forbids deleting anything
   under `/Users/Shared`. **Do not edit it and do not treat it as a source** —
   `snapdoc-repo/` is what is published.
4. **The legal pages exist in three copies, in two versions.** `snapdoc/`'s
   bundled copies differ from the two published ones in brand colour and — the
   part that matters — the bundled copy carries a Google non-affiliation /
   trademark disclaimer that the **published** page does not. Tracked in
   `TODO.md`; not a deliberate choice, just unsynced.
5. **An in-browser OCR feature is planned in `snapdoc/TODO.md` and collides with a
   standing machine rule.** `~/.claude/CLAUDE.md` forbids adding an OCR library
   without first saying why ScanExact (`/Users/Shared/scanexact`) will not do. The
   honest reason is that it genuinely cannot: ScanExact is a local Python
   subprocess and this is a Chrome extension with no shell. **State that before
   writing any OCR code**, so the exception is recorded rather than taken
   silently.

## Policies

- **The source is private on purpose.** `build.mjs`'s header says "Keep this repo
  and the clean source PRIVATE"; minification exists to raise the cost of
  copy/rebrand. Any repository created for the extension must be **private**.
  Minification cannot make client-side code secret — real protection for paid
  features belongs on a server (`snapdoc/MONETIZATION.md`).
- **Editing the site is a deploy.** Pushing `snapdoc-repo/main` publishes
  immediately via Pages; there is no staging copy and no review step.
- **Editing the extension is not a deploy.** It reaches users only through a
  manual Web Store upload and Google review. The two halves of this folder are
  never released together.
- **Audit findings live in `TODO.md`** (Rule 25), never in a second list. The
  portfolio auditor at `/Users/Shared/bugdetector` holds only the index.
- **`AUDIT-BRIEF.md` is a map of this app's weak points.** It is untracked only
  because *everything* here is untracked; if a repository is ever initialised,
  add it to `.gitignore` in that same first commit.
