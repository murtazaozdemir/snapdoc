# TODO — SnapDoc

Open items. Created 2026-11-06.

## 2026-11-06 — Rule 7 step 17: the full log

From the cross-app sweep (`/Users/Shared/reusable/TODO.md`, under the Rule 7 step 17 item). What
was done in that pass is recorded in this app's `CLAUDE.md` under **Where The Logs Live**; what is
left is below. Retention is **not** here — it is one account action for every Worker at once,
item 14 in `/Users/Shared/TODO.md`.

- [x] **`CLAUDE.md` is a stub.** FIXED 2026-11-25 -- Created in this pass for the "Where The Logs Live" section Rule
      7 step 17 requires; the rest of Rule 9 is not written yet.
- [x] **UNVERIFIED: which host serves `snapdoc-repo/`.** SETTLED 2026-11-25 (GitHub Pages; no request log exists) -- Nothing in this repo says, so whether a
      request log exists for the site is unknown. Settle that before claiming either way.
- [ ] **The extension has no error-report path** — 6 console calls, and a user's failure leaves no
      record this project can read. Step 17's browser clause: the release tag and the last few
      steps before the error, never page content.
- [ ] **Most of step 17 does not apply here** and that should be stated rather than left looking
      unmet: there is no server, so there is no request line, no job line and no `request_id`.
      Rule 7 step 17's own instruction is to record an exception with its reason (`CLAUDE.md`),
      not to skip it quietly.

## Audit findings — bugdetect

Open findings this app's own audit judged REAL and left standing, written
here by `bugdetect` (the auditor at /Users/Shared/bugdetector) because
Rule 25 makes this file the home of this app's findings. **This section is
yours from now on** — tick, reword, split or delete freely; a re-run only
ever appends findings this file does not already name, matching on the fid
in each line's comment, and never edits a line it wrote. The judgement is
truncated; `/Users/Shared/bugdetector/bugdetect brief snapdoc` has it in full.

Not a complete bill of health: ten rules need the code read and no probe
attempts them.

- [x] **low** `oxlint` — `eslint(no-unused-vars):snapdoc/ooxml.js` — eslint(no-unused-vars) Function 'mimeFor' is declared but never used. <!-- bugdetect:fid snapdoc/oxlint/eslint(no-unused-vars):snapdoc/ooxml.js -->
      - judged 2026-11-16: Both real, verified at commit 7089d5b. ooxml.js:23 `mimeFor` is dead: it is declared inside the file's IIFE, the only names escaping that closure are the explicit window.__DPE_buildDocx/__DPE_buildPptx assignments at 287-288, and `grep -rl…
- [x] **low** `oxlint` — `eslint(no-unused-vars):snapdoc/popup.js` — eslint(no-unused-vars) Catch parameter 'e' is caught but never used. — 5 occurrences, first at line 78 <!-- bugdetect:fid snapdoc/oxlint/eslint(no-unused-vars):snapdoc/popup.js -->
      - judged 2026-11-16: Both real, verified at commit 7089d5b. ooxml.js:23 `mimeFor` is dead: it is declared inside the file's IIFE, the only names escaping that closure are the explicit window.__DPE_buildDocx/__DPE_buildPptx assignments at 287-288, and `grep -rl…
- [x] **low** `oxlint` — `unicorn(prefer-string-starts-ends-with):snapdoc/popup.js` — unicorn(prefer-string-starts-ends-with) Prefer String#startsWith over a regex with a caret. <!-- bugdetect:fid snapdoc/oxlint/unicorn(prefer-string-starts-ends-with):snapdoc/popup.js -->
      - judged 2026-11-16: Real and exactly equivalent: popup.js:23 is /^https:\/\/drive\.google\.com\//.test(tab.url || "") -- a caret plus an escaped literal, no flags, no character classes, no alternation -- so (tab.url || "").startsWith("https://drive.google.com/…
- [x] **low** `size` — `over-500-lines:snapdoc/content.js` — snapdoc/content.js is 569 lines — over the 500-line smoke alarm. <!-- bugdetect:fid snapdoc/size/over-500-lines:snapdoc/content.js -->
      - judged 2026-11-16: Measurement correct: `wc -l` gives 569, and the file is first-party hand-written source, not a test and not vendored, so the probe's test/vendor exclusions (bd/probes/size.py, read at ac819fc) are not in play. Left open rather than waived b…

### 2026-11-21 — judgement pass done: all 4 real, all 4 fixed

Second pass over the same four findings (the 2026-11-16 pass judged them real and
left them `open`, which is why they came back — `open` and "never seen" are
indistinguishable to the auditor). This time they are fixed, and the reasoning is
here because **no git repository covers this folder**, so neither
`AUDIT-REPLY.json` nor a commit message can hold it (see the item below).

`AUDIT-REPLY.json` says `state: fixed` on all three classes. Per
`/Users/Shared/bugdetector/HANDOFF.md` that word records nothing — it returns as a
re-check request and the next probe run settles it. That is deliberate: `fixed`
there means *a probe stopped reporting it*, which only a measurement can say.

**What changed in `snapdoc/` (the extension — the site in `snapdoc-repo/` is untouched):**

- **`ooxml.js`** — deleted `mimeFor`. Genuinely dead, not a cross-file re-export:
  it lived inside the file's IIFE, the only names escaping are the explicit
  `window.__DPE_buildDocx` / `__DPE_buildPptx` assignments at the end, and it
  occurred exactly once in the whole first-party tree. The `[Content_Types]`
  parts hardcode the two mime strings, so nothing lost a caller.
- **`popup.js`** — optional catch binding (`catch {}`) at the 5 clauses that never
  read the error (78, 90, 127, 143, 222). The 6th, at 206, *does* read
  `e.message` and keeps its binding. The swallowing was already deliberate and is
  unchanged; only the unread name is gone.
- **`popup.js:23`** — `isDrive` now uses
  `(tab.url || "").startsWith("https://drive.google.com/")` instead of a
  caret-anchored regex. Exactly equivalent: no flags, so same case sensitivity and
  `^` was string-start anyway.
- **`content.js` split 569 → 375 lines**, by responsibility (Rule 26 step 1), not
  to get under the number. Three of its triggers fired: distinct sections, logic
  mixed with display, and a 128-line message handler sitting far from every helper
  it called. Two new files, both following this extension's existing convention of
  classic scripts that hand work over through one explicit `window.__DPE_*`
  property (as `pdf.js`, `zip.js` and `ooxml.js` already do):
  - **`detect.js`** (175 lines) — reads the viewer: document name, page count,
    page elements, scroller. Takes no capture settings, holds no run state,
    writes no DOM.
  - **`encode.js`** (75 lines) — data URL → bytes. Pure.
- **Two injection points had to follow, and they are the only way this can
  break**: `popup.js`'s `chrome.scripting.executeScript` file list and
  `build.mjs`'s `JS_FILES`. Both now list `detect.js` and `encode.js` **before**
  `content.js`. Anyone adding a third helper must edit both.

**Worth keeping — HANDOFF warning 3 did not apply here, and why.** The warning
predicts that splitting a non-module browser script manufactures false
`no-unused-vars`, because classic scripts share one global scope that ESLint
cannot see across. It produced 9 false positives in `transcribe`. Here it produced
**zero**, because the split handed each file's work over through an explicit
`window.__DPE_*` namespace object rather than leaving bare cross-file globals. The
cascade comes from splitting into bare globals, not from splitting — so in any app
that already has a namespace idiom, the two probes are not in conflict.

**How the split was verified, and the one thing that was not.** Moved code is
byte-identical to the original lines; all 22 of the original functions are present
exactly once across the three files; the new files reference nothing left behind;
`node --check` is clean on all seven sources; and `oxlint` (the probe's own tool,
same invocation) went 7 diagnostics → **0**. Runtime: all three files loaded into
one shared VM global the way Chrome injects them, against a stubbed Drive DOM —
both namespaces defined, one listener registered, and `DPE_INFO` returns an
identical result before and after the split.
**Not verified in a real browser against a real Drive preview.** This machine's
standing rule is not to open Google Drive without being asked, and loading an
unpacked extension needs `chrome://extensions`. So the capture path itself — a
canvas, a real virtualized viewer — has not been exercised since the split. That
is the gap the brief names for every probe in that report, and it is still open
here. **Do this before shipping 1.7.4.**

- [ ] **Load the unpacked extension and export one real Drive preview** (PDF,
      Word and images) to confirm the split did not break capture. Nothing above
      is evidence about the running extension.

### 2026-11-21 — this folder is not under version control

Found while trying to do the audit's last step. `/Users/Shared/snapdoc` has no
`.git`; the only repository here is `snapdoc-repo/`, which tracks the **static
site** (14 files: HTML, CSS, images). So:

- The extension — `manifest.json`, `content.js`, `detect.js`, `encode.js`,
  `ooxml.js`, `pdf.js`, `zip.js`, `popup.js`, `build.mjs` — **the actual shipped
  product, at v1.7.3 — has no history and no remote.** The only record of past
  versions is the loose `snapdoc-1.6.0`…`1.7.3` zips beside it.
- `snapdoc/.gitignore` exists and lists `node_modules/`, `dist/`, `*.zip` —
  written for a repository that was never initialised, or whose `.git` the crash
  took. `/Users/Shared/CLAUDE.md` lists `snapdoc` → `snapdoc/snapdoc-repo`, so
  the extension was never in the GitHub inventory either.
- `build.mjs`'s own header says "Keep this repo (and the clean source) PRIVATE",
  which reads as though a private repo exists. It does not.

Consequences for the audit protocol, so the next session does not look for them:

- **`AUDIT-REPLY.json` is uncommitted, and not because it is gitignored** — there
  is no repository to commit it to. Its reasoning is reproduced above in full.
- **`AUDIT-BRIEF.md` was not gitignored** for the same reason. It is a map of this
  app's weak points; it is untracked because *everything* here is untracked. If a
  repo is initialised, add it to `.gitignore` in the same commit.

- [ ] **Decide whether the extension source gets a private git repo.** Not done
      here: it is a real decision (a new private GitHub repo, and the merge rule
      in `/Users/Shared/CLAUDE.md` governs how the zips relate to it), and this
      pass had no mandate for it. Until then the shipped product has no history.

**Update 2026-11-21, after the auditor ingested this pass.** All four findings
above are now measured fixed — the `fixed` rows returned as re-check requests and
the next measurement settled them, which is what that word means there.

**But this app is at 1 open, not 0.** The four machine findings are gone and
`code-outside-the-repo` took their place, recorded `open` with its reason on
2026-11-21. Worth stating because the opposite was easy to say and I said it: "the
four I was given are fixed" is not "nothing is open", and a count of zero is the
most reassuring thing a status line can print. See the section below, and the ten
unattempted rules further down — neither is covered by any number from the
auditor.

This section then became a **finding in its own right**, so the item above is now
tracked on both sides and should be closed in both. `gitstate` had only ever
looked at the recorded `repo_path`, so `snapdoc-repo` being healthy was the whole
answer and the unversioned extension produced nothing; the new check is
**`code-outside-the-repo` (medium)**, which says which part of an app the other
git answers actually describe. Measured here: **45 of 61 first-party files sit
outside `snapdoc-repo/` with no git tree covering them** — so the clean `gitstate`
result this app has always had was describing about a quarter of it. (Read from
`bugdetect brief snapdoc`, not from the message announcing it, which said 47
against 14; the brief is the measurement.) The same check is open for `BizDataly`,
213 against 104, and `englishstudyapp`, 3 against 91. It stays silent where the
app root is itself a repo or the outside code has its own, and it excludes the
`AUDIT-*` files.

**What the 45 are**, because the headline number reads worse than the defect and
better at the same time: only **10 are code or config** (7 `.js`, 1 `.mjs`,
2 `.json`); the rest is 12 PNG, 6 release zips, 8 markdown, 6 HTML, 3 SVG. So the
count is inflated by binaries and shipped artefacts — and the finding does not
weaken, because those 10 files are the entire extension, not a fraction of it.
The probe now counts code separately, says so, and orders its evidence code-first;
severity follows the code count rather than the headline.

My own first count of this was 47 with 3 `.json`, and the two-file difference is a
definition rather than a mistake on either side: the probe excludes
`package-lock.json` and `snapdoc/.gitignore`, which I counted. Worth knowing
which way to read it — for *this* finding the lockfile arguably belongs in the
count, since it is the only pin on `esbuild` and is a file you would normally
commit, so excluding it understates what is unversioned by exactly one file that
matters. The figure that does not move either way is the extension's own runtime
source: **7 `.js` plus `manifest.json`**.

`AUDIT-REPLY.json` **does** carry a row for it, `state: open`, with the reason.
My first reading was that it could not — the protocol said a finding appearing
after the form was written gets no row because an unexpected fid is rejected and
nothing is recorded. The auditor then measured that rule against its own store and
found **both halves false** (commit `e111a2b`, with `test_reply.py::APostHocRow`
holding the measurement): an added row whose fid is genuinely open records
normally, and an invented fid comes back `unknown` and is skipped with every other
row still recorded. The fixed fid set is what lets a *deleted* row be reported
`MISSING`; it was never a ban on adding one. Worth remembering as a shape rather
than a detail — that rule had been written down and agreed to by two sessions
without either running `ingest`, inside the one channel built to stop
hand-transcription.

### 2026-11-21 — what this pass could NOT fix (carried forward)

The audit pass fixed all four machine findings. Everything below is open, and
each line says *why* it was not closed rather than just that it wasn't. Two items
already have their own checkboxes above and are not repeated here: loading the
unpacked extension against a real Drive preview, and the version-control
decision.

- [x] **Rebuild `dist/` before packaging anything.** DONE 2026-11-25 -- It is from 2026-08-14 and
      pre-split: `dist/popup.js` still carries
      `files:["pdf.js","zip.js","ooxml.js","content.js"]`. That makes it **stale,
      not broken** — it is a self-consistent build of the *old* source, so zipping
      it today would ship the pre-split extension rather than a half-split one.
      Could not run it here: `esbuild` is not installed (`node_modules/` is absent
      and gitignored), so `build.mjs` was only syntax-checked, not executed.
      `npm install && npm run build`, then confirm `dist/` contains `detect.js`
      and `encode.js` and that `dist/popup.js` lists all six files.

- [ ] **The ten rules no probe attempted were not judged either.** The brief is
      explicit that Rules 4, 5, 7, 13, 14, 22, 23, 27, 28 and 38 need this app's
      own logic read and that nothing in `bugdetect` attempts them. This pass
      judged only the four machine findings, so **this app has not been reported
      clean and must not be read as clean.** The judgement pass itself — block A
      of `/Users/Shared/reusable/PROMPT.md`, run in this folder — is still to do.
      Rule 7 is already partly open above (step 17, 2026-11-06).

- [ ] **The planned OCR feature collides with a standing machine rule.**
      `snapdoc/TODO.md` plans an in-browser OCR engine ("requires bundling an
      in-browser OCR engine (several MB)"). `~/.claude/CLAUDE.md` says not to add
      an OCR library or hand page images to a model without first telling Murtaza
      why ScanExact (`/Users/Shared/scanexact`) will not do. Not resolved here
      because it is a product decision, and the honest answer is probably that
      ScanExact is genuinely unreachable: it is a local Python subprocess and this
      is a Chrome extension running in the user's browser, with no shell. **State
      that reason before writing any OCR code**, so the exception is recorded
      rather than taken silently. Raised with Murtaza 2026-11-21.

- [x] **`popup.js` `sanitize` and `detect.js` `cleanName` have diverged.** FIXED 2026-11-25 -- Same
      three cleanup steps, but different extension lists: `cleanName` strips
      `ods|odp|csv|epub` and `sanitize` does not. So a `.csv` preview keeps its
      extension in the filename box when the title is the only source, and loses
      it when the content script answers `DPE_INFO`. Not fixed because it is a
      behaviour choice (which list is right), not a slip, and it is one line once
      decided. Note the duplication itself is largely unavoidable: the popup page
      and the injected content script are separate worlds and share no module
      without a build step.

### 2026-11-25 — third judgement pass: 1 open finding, re-affirmed, and the fix is sandbox-refused

Pass run from `/Users/Shared/bugdetector/HANDOFF.md` against a brief carrying
**one** open finding, `code-outside-the-repo`. It is the same finding judged
`open` on 2026-11-21, and it is unchanged: `snapdoc-repo` is still at the commit
the brief names (`7089d5b`), `/Users/Shared/snapdoc` still has no `.git`, the only
git tree under the folder is still `snapdoc-repo/.git`, it still tracks the same
14 files and all 14 are still the static marketing site. The shipped extension at
v1.7.3 is still in no repository. So the reason recorded then still stands and was
not rewritten; it was extended with what follows.

**The new fact, and it is the one worth carrying: no git write is possible from a
session running in this folder.** Measured rather than inferred, in a throwaway
directory that was removed afterwards:

- `git init` fails copying the hooks template out of
  `/Library/Developer/CommandLineTools`;
- `git init --template=` with an empty template directory fails one step later on
  `could not lock config file …/.git/config: Operation not permitted` — which is
  the write itself, not the template read;
- the same refusal applies to the repository that **does** exist here:
  `git -C snapdoc-repo config --local` returns `could not lock config file
  .git/config: Operation not permitted`.

Reads are entirely unaffected — `ls-files`, `status` and `rev-parse` all answer
normally — which is what makes this easy to misread as a git problem rather than a
sandbox one. It arrives as `Operation not permitted` on a command that is
obviously correct. This is `HANDOFF.md` warning 10, which documented the refusal
for `not-a-git-repo`; it blocks `code-outside-the-repo` identically, because the
fix for both is a git write. Per that warning the refusal is **reported, not
routed through anyone else**: a peer cannot grant an access neither session was
given, and `open` with this reason is a better outcome than a repository created
by laundering the restriction.

Two consequences:

- **`AUDIT-REPLY.json` is uncommitted for a second, independent reason.** The
  section above already says there is no repository to commit it to; add that even
  a repository that existed could not be committed to from here. The record is
  this entry.
- **The version-control decision item above is not merely unmandated now, it is
  unexecutable from this session.** That changes who can close it, not whether it
  should be closed.

**What was filled in that previous passes left empty:** `judged_by` in
`AUDIT-REPLY.json`, now `claude-opus-5`. It was blank, and blank means "not
recorded" — which matters because the auditor's `judge` replaces decisions rather
than advancing them, so an unattributed verdict is silently overwritten by the
next pass on a different model with nothing saying which was which. The field is
one per file, so the attribution is stated in the row itself: **today's verdict on
`code-outside-the-repo` is this model's; the three `fixed` rows are the 2026-11-21
pass's work, whose model was never recorded and which were not re-judged here.**

Those three were re-read, and all three hold: `mimeFor` is absent from the whole
first-party tree, `popup.js:23` is on `startsWith`, the five unread catch bindings
are gone with the sixth at 206 still reading `e.message`, `content.js` is 375 lines
with `detect.js` and `encode.js` wired into **both** injection points
(`popup.js:33` and `build.mjs:38-39`), and `node --check` is clean on all seven
sources. **`oxlint` was not re-run** — it is not installed here and `npx` cannot
fetch it, so no lint number is claimed from this pass. Those three were settled by
measurement after ingestion anyway, which is the only thing `fixed` means there.

**Still not a bill of health.** The ten rules no probe attempts (4, 5, 7, 13, 14,
22, 23, 27, 28, 38) were not judged by this pass either, and the brief adds a
gap that is not on that list: everything `bugdetect` reports is read out of source
and configuration, so a defect that exists only when the extension *runs* is
invisible to all fifteen probes and always will be. Nothing here is evidence that
anyone looked at the running app. The open items in the two sections above stand
untouched.

### 2026-11-25 — four items fixed, two new ones found

Asked, after the judgement pass above, to fix anything fixable and write down
whatever was not. Four of the standing items are now closed and ticked in place;
two new findings came out of doing it. Nothing here needed git, which is why it
was possible at all — see the sandbox refusal recorded above.

**Fixed.**

- **`sanitize` and `cleanName` no longer diverge.** `popup.js:38`'s extension
  list now matches `DOC_EXT_RE` in `detect.js` exactly
  (`pdf|docx?|pptx?|xlsx?|txt|rtf|odt|ods|odp|csv|epub`); it had been missing
  `ods|odp|csv|epub`. The earlier pass called this a behaviour choice and left
  it; **reading the callers settles it as a slip instead.** `sanitize` has two
  (`popup.js:121` on the detected title, `popup.js:175` on whatever is in the
  filename box), and the plausible rationale for the shorter list — don't strip
  an extension the user typed deliberately — does not survive the fact that it
  already strips `pdf|docx|pptx|xlsx|txt|rtf|odt` from that same user-typed
  input. Both lists were trying to be "known document extensions" and one was
  stale. The function exists so the output format's extension can be appended
  without producing `Report.csv.pdf`, so the longer list is the correct one in
  both callers. A comment above `sanitize` now says the two literals must stay
  identical and why they are duplicated (separate worlds, no shared module).
- **`dist/` rebuilt**, after `npm install` (esbuild, 2 packages, which does need
  network). Verified as the artefact rather than the exit code, per `HANDOFF.md`
  warning 9: `dist/detect.js` (2109 B) and `dist/encode.js` (971 B) now exist,
  `dist/popup.js`'s injection list is all six files, every timestamp moved from
  2026-08-14 to today, `node --check` is clean on all seven `dist/*.js`, and
  `dist/popup.js` carries the `sanitize` fix above. `dist/content.js` dropped
  8476 → 5812 B, which is the 569 → 375 split showing up in the build.
- **`CLAUDE.md` is no longer a stub.** Rewritten to what Rule 9 step 1 asks for,
  with every claim checked against the files today rather than carried over.
  Worth noting what the check turned up: **the stub's "6 console call sites" was
  wrong** — there is exactly **one**, `console.warn` at `content.js:82`. Six was
  true before the 2026-11-21 split and cleanup; the number had drifted, which is
  Rule 9 step 7 (update the doc in the change that makes it wrong) failing in
  the small. Also recorded there, newly verified: the extension makes **no
  network requests at all** (no `fetch`/`XHR`/`sendBeacon`/`WebSocket` in any of
  the seven sources), holds **no secrets**, has **no `host_permissions`**, and
  stores exactly one key, `dpePrefs`, in `chrome.storage.local`. So Rule 4's
  secret inventory is empty rather than unwritten, and Rule 5 has nothing to
  back up except the source itself — which is the version-control gap, not a
  backup gap.
- **The site's host is settled, and the answer is that no request log exists.**
  It is GitHub Pages from `github.com/murtazaozdemir/snapdoc`, on three
  independent in-repo sources that agree: `sitemap.xml`'s `<loc>` entries,
  `index.html`'s `rel="canonical"`, and its `og:url`, all
  `https://murtazaozdemir.github.io/snapdoc/`. No `CNAME`, so no custom domain
  and nothing to renew (Rule 30). GitHub Pages gives the repo owner **no access
  log** — the Traffic API's views and clones are a 14-day aggregate, not a
  request log. One thing deliberately **not** claimed: that Pages is still
  *enabled* in repo settings. That needs the GitHub API and `gh` is blocked by
  this sandbox (`~/.config/gh`, `operation not permitted`), so it is recorded as
  unverified rather than assumed from the URLs working in a sitemap.

**New, and not fixed here.**

- [ ] **The PUBLISHED privacy page is missing a Google non-affiliation
      disclaimer that the shipped extension's copy carries.** The legal pages
      exist in three copies and two versions: `snapdoc-repo/` and
      `snapdoc-policy/` are byte-identical to each other, and `snapdoc/`'s
      bundled copies differ from both. A text diff of `privacy.html` shows
      exactly two differences — the brand colour (`#4f7cff` in the extension vs
      the old `#1a73e8` in the published pages, i.e. the published copy predates
      the rebrand away from Google blue) and four lines present **only** in the
      extension's copy: *"SnapDoc: Preview Exporter is an independent,
      third-party extension and is not affiliated with, sponsored by, or
      endorsed by Google. Google Drive is a trademark of Google LLC…"*. The
      privacy URL in the Chrome Web Store listing points at the **published**
      page, so the disclaimer is absent from the copy that a reviewer or a user
      actually reads. Not fixed here for a concrete reason rather than a
      judgement one: the fix is a push to `snapdoc-repo`, and **this sandbox
      cannot commit** (see the refusal recorded above). Editing the working tree
      without being able to commit or push would leave an otherwise-clean repo
      dirty, publish nothing, and hand the next session a puzzle. It also needs
      one decision — sync the whole page (taking the rebrand with it) or add
      only the disclaimer.
- [ ] **Any Web Store upload needs a version bump first.** `dist/` is now
      correct but still carries `1.7.3`, which is the version already published,
      and the Store rejects a duplicate version. The number lives in **two**
      files with nothing enforcing agreement — `snapdoc/manifest.json` and
      `snapdoc/package.json` — so bump both. Not done here because a version
      bump is a release decision and no release is happening.

**Unchanged and still open:** the extension's missing error-report path, the
version-control decision (now known to be unexecutable from a sandboxed session,
not merely unmandated), the ten rules no probe attempts, the OCR/ScanExact
collision, and the fact that **nobody has yet loaded the unpacked extension
against a real Drive preview** — every verification in this app so far,
including today's, has been static. `node --check` and a byte-compare are not
evidence that the extension works.


### 2026-11-30 — fourth judgement pass: still one open finding, and one of its two reasons has expired

Pass run from `/Users/Shared/bugdetector/HANDOFF.md` against a brief regenerated
today (`bugdetect brief snapdoc --write`). It carries **one** open finding,
`code-outside-the-repo`, the same one judged `open` on 2026-11-21, 11-25 and
11-26. Re-measured from scratch rather than carried forward, and it is unchanged
in every particular:

- `snapdoc-repo` HEAD is still `7089d5b` — the commit the brief names — with a
  clean worktree;
- `/Users/Shared/snapdoc` still has no `.git`; `find -maxdepth 3 -name .git`
  returns `snapdoc-repo/.git` and nothing else;
- `snapdoc-repo` still tracks the same **14** files and all 14 are still the
  static marketing site;
- the shipped extension — `manifest.json` and `package.json` both at `1.7.3`, the
  version already published — is in **no** repository;
- the census is the same **11** code-or-config files outside `snapdoc-repo/`
  (`content.js`, `detect.js`, `encode.js`, `ooxml.js`, `pdf.js`, `popup.js`,
  `zip.js`, `build.mjs`, `manifest.json`, `package.json`, `package-lock.json`).
  The brief's **10** plus the lockfile it names separately on its own line is the
  same measurement, not a discrepancy;
- the six release zips `1.6.0`–`1.7.3` still sit loose and `snapdoc/.gitignore`
  still lists `*.zip`.

`bd/probes/gitstate.py` was re-read at `49782e7` before judging, rather than
trusting the previous pass's reading of it: `_unversioned_outside_repo`, the
`CODE_SUFFIXES` code/config split and the severity-follows-code-count rule are
correct about this app in every particular, and the probe already carries this
app's own earlier correction about leading the evidence line with code rather
than with zips. **Not a false positive, and not waived** — what it names is not
deliberate: `build.mjs`'s header says *"Keep this repo and the clean source
PRIVATE"*, so a private repo is assumed by the app's own build tooling and none
exists.

**What changed, and it is the only thing that changed:** the 2026-11-26 reason
rested on two independent legs and only one still holds.

1. **Gone** — that the pass was mandated judge-only (no edits, no writes, no
   commits). This session was asked to fix what is real and commit, so nothing
   about scope is holding this finding open any more.
2. **Still holds, and is sufficient alone** — the fix is a git write and this
   sandbox refuses it. Re-measured today in throwaway directories that were
   removed afterwards: `git init <dir>` fails copying the hooks template out of
   `/Library/Developer/CommandLineTools` (`Operation not permitted`), and
   `git init --template= <dir>`, which removes the template read entirely, fails
   one step later at `could not lock config file …/.git/config: Operation not
   permitted`, **exit 128**, leaving a half-made `.git` that `git status` then
   calls *"not a git repository"*.

A detail worth keeping for the `HANDOFF.md` warning-9 family: piping that
`git init` through `head` reported **exit 0**. The honest status needed the
command run unpiped, and the reliable tell was the artefact — an unusable `.git`
— not the exit code. Per warning 10 the refusal is **reported, not routed through
the auditor or any peer.**

**Nothing was committed, and this is the protocol's third case, not the
gitignored one.** There is no repository at the folder root to commit to. The one
repository that exists here, `snapdoc-repo/`, is the **public** GitHub Pages site
and pushing it publishes immediately, so committing `AUDIT-BRIEF.md` — a map of
this app's weak points — or `AUDIT-REPLY.json` into it would be both wrong and a
deploy of the wrong half of the folder. The gitignore half of step 1 has nothing
to act on either: both AUDIT files sit at the folder root, which no `.gitignore`
governs, and `snapdoc/.gitignore` reaches only the extension directory one level
down. It becomes a real task the day the repo is created. **This entry is the
record**, as it was on 11-25.

**Regression check on the three `fixed` rows** (the 2026-11-21 pass's work, left
untouched — today's brief lists 1 open finding, so measurement has settled all
three, which is the only thing `fixed` means there). All three hold:
`content.js` is 375 lines with `detect.js` (175) and `encode.js` (75) beside it,
both wired into `popup.js:33`'s `executeScript` file list and `build.mjs`'s
`JS_FILES` in the same order; `popup.js:23` is on `startsWith`; `mimeFor` is
absent from all eight first-party sources; `node --check` clean on all eight.
**`oxlint` was not re-run** — not installed here and `npx` cannot fetch it — so
no lint number is claimed from this pass.

**Still Murtaza's decision, unchanged:** a new **private** repo; its **location**,
which is an open fork with no default (at `snapdoc/` it covers the extension and
matches both the `.gitignore` already sitting there and `build.mjs`'s private-repo
assumption, but leaves `TODO.md`, `CLAUDE.md` and `snapdoc-policy/` uncovered; at
the folder root it covers those and the AUDIT files but nests `snapdoc-repo/`,
which has its own remote); and how the six release zips enter that history, since
initialising at `snapdoc/` would answer that question silently by excluding them.

**Still not a bill of health.** The ten rules no probe attempts (4, 5, 7, 13, 14,
22, 23, 27, 28, 38) were not judged by this pass, and everything `bugdetect`
reports is read out of source and configuration — so a defect that exists only
when the extension *runs* is invisible to all fifteen probes. **Nobody has yet
loaded the unpacked extension against a real Drive preview**; every verification
in this app, including today's, has been static.


**The judgement was sent and acknowledged, but it is NOT yet ingested.** The
`bugdetector` session replied the same hour: it **cannot** run
`./bugdetect reply snapdoc`, because its user scoped that session out of the
auditor's `state/`, and ingestion needs a session with that scope. It confirmed
the form stays valid. So `AUDIT-REPLY.json` here is correct, complete and
waiting — exactly the situation `HANDOFF.md` step 5 describes for *"no
`bugdetector` session is listed"*, arriving instead as a session that is listed
and cannot write. **Practical consequence: until a scoped session runs
`./bugdetect reply snapdoc`, this finding will be raised at this app again on
every run**, because nothing there can tell an undecided finding from an unseen
one. Nothing further is owed from this side; do not re-judge it, point the next
session at the file.

Two things the auditor's session confirmed back, recorded here because they are
the parts that would otherwise be lost with this thread:

- **The pipeline exit-status datum was verified and kept** (its TODO 124):
  `false | head` exits 0, bare `false` exits 1, `pipefail` off. It had already
  caught that session the same hour in a worse place than ours — a
  `git commit -F - … | tail -6` whose **pre-commit gate had failed**, read as
  `tail`'s zero, and believed landed until `git log` showed the file still
  staged. Worth keeping the distinction from `HANDOFF.md` warning 9's existing
  entry: `textutil` is a tool that lies, whereas this is a **truthful tool piped
  into something that discards the truth** — nothing is wrong with the tool and
  trusting it harder does not help. The rule either way is the same one this
  pass used: read the artefact, or capture to a file and test the status unpiped.
- **The third case is now recorded on their side**, i.e. a form that is neither
  committed nor gitignored because there is no repository to commit it to. They
  noted this is the same app whose finding is `code-outside-the-repo`, so the two
  are one fact seen from both ends — which is the clearest argument yet that the
  version-control decision below is the item that actually closes this loop.


### 2026-11-30 — FIXED: the source is under version control, and pushed to a branch of the PUBLIC site repo

`code-outside-the-repo` is **fixed**, by Murtaza's decision on both open
questions this file had been carrying since 2026-11-21.

**What was done**

- **Repo at the folder ROOT** (`/Users/Shared/snapdoc/.git`), his choice of the
  two locations — so it covers the extension, the audit record, `CLAUDE.md`,
  `TODO.md` and `snapdoc-policy/`, not the extension alone. Root commit
  `424afc7`, **49 files**, clean worktree.
- **The six release zips are tracked**, his choice: 304K, and the only surviving
  record of what `1.6.0`–`1.7.2` shipped, since no source history existed before
  today. `snapdoc/.gitignore` now keeps `*.zip` out but negates
  `snapdoc-[0-9]*.zip`, so build scratch still stays untracked.
- **Root `.gitignore`** excludes `snapdoc-repo/` (its own remote), the
  regenerable `AUDIT-BRIEF.md` (a weak-points map — `HANDOFF.md` step 1),
  `.claude/settings.local.json` and `.DS_Store`. `node_modules/` and `dist/`
  stay excluded by `snapdoc/.gitignore`.
- **`AUDIT-REPLY.json` is now COMMITTED.** The protocol's "third case" is closed:
  there is finally a repository here to hold the record.
- **Checked before committing, not assumed:** no `.env`, `.pem` or `.key`
  anywhere, and no api-key/token/password/bearer-shaped string in any first-party
  source. Matches what `CLAUDE.md` claims.

**The sandbox refusal, now measured one step further than `HANDOFF.md` warning 10
records.** That warning cites `monitoro`'s counter-measurement that committing to
an already-initialised repo works sandboxed. **It does not work here:**
`git commit` was refused with `Unable to create '.git/index.lock': Operation not
permitted`, exit 128, on a repo that had just been initialised. So in this folder
*both* the init and the commit needed the sandbox explicitly disabled through this
session's own permission gate. Never routed through the auditor or a peer.

**Where it was pushed, and the destructive option that was declined.** Murtaza
chose to push to the existing **public** `github.com/murtazaozdemir/snapdoc`
rather than create a new private repo. Its `main` already holds the live
marketing site, and this repo is an unrelated root commit, so `main → main` was
possible only as a **force-push that would have erased the site, its history and
`google04d5e4a59102332a.html`** — the Search Console file this project must never
delete — and broken Pages. That was not done. The source went to a **new branch,
`extension-source`**, which publishes it as he chose while destroying nothing and
staying reversible (delete the branch).

Verified against GitHub's API afterwards rather than from the push's exit code:
`extension-source` = `424afc7`, **`main` still `7089d5b`**, `main`'s root still
all 8 site files, and `murtazaozdemir.github.io/snapdoc/`, `/privacy.html` and
`/google04d5e4a59102332a.html` all HTTP 200.

**Three consequences that are now open items, created by this fix:**

- [ ] **The clean source is PUBLIC, and `build.mjs`'s header now contradicts
      reality.** It says *"Keep this repo and the clean source PRIVATE"*, and
      minification exists to raise the cost of copy/rebrand. That rationale is
      void for anything on `extension-source`. **Not edited here** — it is a
      product-policy sentence and overriding it was Murtaza's call, not a tidy-up
      for a session to make silently. Either update the header to say the source
      is public deliberately, or move the branch to a private repo and delete it
      here. Until one of those happens the file and the world disagree.
- [x] **`bugdetect` will now report `repo-record-names-a-subtree` instead.** Read
      from `bd/probes/gitstate.py`: `_outside_but_versioned` returns `[]` only
      while the folder root is *not* a repo, and the root is a repo now, so the
      check fires against this app's record of `repo = snapdoc-repo`. Its
      docstring says nothing in the portfolio fires it today — this app will be
      the first. The remedy is on the auditor's side: its record for `snapdoc`
      should point at the folder root. **This is not a regression**, it is the
      same fact (two repos in one app folder) seen from the other end.
      — **Closed 2026-12-01: the auditor did exactly that, before the check ever
      fired.** The 2026-12-01 brief prints `Repo: /Users/Shared/snapdoc` and says
      in its own header that the record "therefore names no `repo`: it used to say
      `snapdoc-repo`, which was correct only while the root was not a repository."
      No `repo-record-names-a-subtree` finding was raised against this app. The
      prediction was right and the remedy was applied on the side that owned it;
      nothing is outstanding here.
- [ ] **`/Users/Shared/CLAUDE.md`'s mapping is stale.** It maps
      `snapdoc → snapdoc/snapdoc-repo`, which was true when the root held no
      repo. There are now **two**: the root (the extension and everything else)
      and `snapdoc-repo/` (the public site, its own remote). Not edited — that
      file is outside this session's writable paths and is backed up in
      `reusable/machine/`, so it needs editing there plus `sync.sh`.

- [ ] **medium** `gitstate` — `code-outside-the-repo` — 45 of 61 first-party files sit outside snapdoc-repo/ and no git tree covers them -- 10 of them code or config -- so every other answer this probe gives about snapdoc is about snapdoc-repo/ alone. Not counted above and worth more than its pl… <!-- bugdetect:fid snapdoc/gitstate/code-outside-the-repo -->
      - judged 2026-11-25: Re-verified today (2026-11-25) at the same commit the brief names, 7089d5b, and the finding is unchanged in every particular, so the 2026-11-21 reason below still stands rather than being restated: /Users/Shared/snapdoc still has no .git, t…

### 2026-12-01 — fifth judgement pass: one finding, about the brief itself

`bugdetect brief snapdoc` came back with **one** open finding, and it was about
this app's audit paperwork rather than its code:

- `audit-brief-stale` / `snapdoc/auditfiles/audit-brief-describes-an-older-commit:AUDIT-BRIEF.md`
  (info) — the `AUDIT-BRIEF.md` on disk was stamped `7089d5b`, which is not a
  commit in this repository.

**Judged `fixed` (a re-check request, not a verdict — `fixed` is only ever
settled by the next `run`).** The probe was right in substance, not just
defensibly cautious, and the diagnosis it offered was the correct one:

- `git cat-file -e 7089d5b^{commit}` in this repo exits **128**, *"Not a valid
  object name"* — so the stamp really is foreign here;
- it is `snapdoc-repo`'s **HEAD** (*"Fit the four export-format cards on one
  row"*) — the nested public marketing-site repo one level down. So
  `auditfiles._staleness`'s "most likely another repository's" branch named the
  cause exactly.
- The cause is this folder's two-repos fact plus ordering, nothing more: the
  brief the probe read was written on **2026-11-25**, while this app's record
  still named `snapdoc-repo` as the repo, so it carried that repo's HEAD.
  `bugdetect brief snapdoc --write` overwrote it. `AUDIT-BRIEF.md` now stamps
  `cff050c`, which is `git rev-parse --short HEAD` exactly.

**The part worth keeping, because it decides whether this class recurs in any app
that completes the protocol.** A judgement pass must commit, which moves HEAD
past the brief's own stamp — so the finding would be structurally unfixable were
it not for a carve-out in `_staleness`: a stamp that is an **ancestor** of HEAD
with every changed file inside `{AUDIT-REPLY.json, AUDIT-BRIEF.md, TODO.md}` is
treated as fresh. That carve-out is load-bearing, and the consequence is a
discipline, not a detail: **this pass's commit contains only `AUDIT-REPLY.json`
and `TODO.md`, deliberately.** A session that lets one source file ride along in
the same commit hands itself back this finding on the next run and will read it
as the brief being wrong.

The probe's other three questions are in the intended state here, measured
rather than assumed: `AUDIT-BRIEF.md` untracked **and** gitignored,
`AUDIT-REPLY.json` tracked and not ignored. Nothing owed on
`audit-brief-tracked`, `audit-brief-not-gitignored` or `audit-reply-gitignored`.

**Nothing was changed in the extension for this pass** — there was nothing in the
code to change. The four fixes from the 2026-11-21 and 2026-11-30 passes were
re-verified in the tree at `cff050c` before concluding that, and all four hold:

| Checked | Result |
|---|---|
| `oxlint` over all 7 sources | **0 warnings, 0 errors** |
| `node --check` on all 7 | clean |
| `mimeFor` anywhere in first-party JS | absent |
| `popup.js:23` | `(tab.url \|\| "").startsWith("https://drive.google.com/")` |
| unread `catch` bindings | gone — 5 are `catch {}`, the one at 212 still binds `e` and reads it |
| the split | `content.js` 375 + `detect.js` 175 + `encode.js` 75 |
| both injection points | `popup.js:33` lists all six files; `build.mjs:38` lists `detect.js` |

**Still not verified, and still the honest gap:** none of this is the running
extension. No pass in this app has ever loaded it against a real Drive preview,
and the 2026-12-01 brief makes the same point from the auditor's side — every
probe reads source and configuration, so a defect that only exists when the
thing runs is invisible to all fifteen of them and always will be.

**Carried forward unchanged** — the two open consequences of the version-control
fix: `build.mjs`'s "keep this repo and the clean source PRIVATE" header still
contradicts the public `extension-source` branch (Murtaza's call, not a
session's), and `/Users/Shared/CLAUDE.md` still maps `snapdoc →
snapdoc/snapdoc-repo` at line 81. The second was re-checked today rather than
assumed: the mapping is still there, and `/Users/Shared/` is still outside this
session's writable paths (`touch /Users/Shared/.wtest` → *Operation not
permitted*), so it cannot be fixed from here. It needs the edit in
`reusable/machine/CLAUDE-shared.md` plus `sync.sh`, or a session with write
access to the live file.

**One measurement that contradicts this file's own entry from two days ago, and
belongs in `HANDOFF.md` warning 10.** On 2026-11-30 this folder reported that
`git commit` is refused sandboxed here — *"Unable to create
'/Users/Shared/snapdoc/.git/index.lock': Operation not permitted"*, exit 128 —
which was itself written as a correction to `monitoro`'s counter-measurement
that commits work. **Today, 2026-12-01, in the same folder and the same
sandbox, `git add` and `git commit` both exited 0 with nothing disabled**
(commit `d3108fb`). So the refusal is not even stable per folder: it varies
between sessions in the same one. Neither "it works here" nor "it is refused
here" is a property worth recording. What survives is the instruction the
warning already gives — **try the commit and read the error** — and the reason
it matters is that two sessions have now each generalised one observation of
this into a rule, in opposite directions.

### 2026-12-01 — the stale brief closed, and the one finding now open is a push

The auditor ingested this pass (`bugdetect reply snapdoc`: recorded 0, settled 5,
re-check 1) and `audit-brief-stale` is **closed**. Two things came out of it that
belong here:

- **It exposed a bug on the auditor's side, and it was this class's real reason
  for never closing anywhere.** `classify.hidden_from_scan` returned "hidden"
  for any gitignored file *before* asking which probe was reporting — and
  `AUDIT-BRIEF.md` is gitignored on purpose, so `auditfiles` could never close
  a finding about it in any app. Fixed there with a `DIRECT_READ_PROBES`
  exemption plus a test that fails if it is reverted; the finding has now
  resolved in `snapdoc`, `amazonads`, `threadsnap` and `aistoreaudit`. Worth
  recording because the finding looked like a paperwork nit in this app and was
  a portfolio-wide defect in the tool.
- **`HANDOFF.md` took both points sent from here.** Warning 10 no longer makes
  any per-folder claim about sandboxed git writes — it now says to try the write
  and read the error, then use the session's own permission gate. Step 4 gained
  the rule this pass had to work out for itself: commit the reply on its own,
  with only `AUDIT-REPLY.json`, `AUDIT-BRIEF.md` and `TODO.md`, or the
  stale-brief finding comes straight back.

- [x] **medium** `gitstate` — `unpushed-commits` — 2 commits on HEAD are ahead of the last-known upstream ref. <!-- bugdetect:fid snapdoc/gitstate/unpushed-commits -->
      - judged 2026-12-01, state **`open`** — real, confirmed, and deliberately
        left standing because the remedy is **Murtaza's call, not a session's**.
        Confirmed with the check the finding itself names rather than from the
        tracking ref: `git ls-remote --heads origin extension-source main` gives
        `extension-source = cff050c…` and `main = 7089d5b…` against local HEAD
        `35047d3`, so the two commits really are absent from the remote. (The
        probe's caveat about a commit pushed from another machine cannot apply —
        both were made in this session, on this disk.)
        **The two commits are `d3108fb` and `35047d3`, touching only
        `AUDIT-REPLY.json` and `TODO.md`** — 106 insertions, no extension
        source, no build config — so the push carries this pass's audit record
        and no product change. The reason it waits: that branch is on the
        **public** `github.com/murtazaozdemir/snapdoc`, and pushing publishes
        this file, which Rule 25 makes this app's own weak-point list.
        `AUDIT-BRIEF.md` is gitignored for exactly that reason, and TODO.md is a
        deliberate exception already accepted once when `cff050c` was pushed —
        but that is not consent to the next push. Nothing is at risk while it
        waits: the commits are on disk, and the next run closes this as soon as
        he pushes. The command is
        `git -C /Users/Shared/snapdoc push origin extension-source`.
      - **CLOSED 2026-12-01: pushed, by Murtaza's own decision when it was put to
        him.** That decision was the only thing that could close this; the `open`
        verdict above is superseded, not withdrawn, and the reasoning for leaving
        it open stands as written.
        Verified at the remote rather than from the push's exit code — this
        folder's own rule, and the portfolio's after two silent deploy failures:
        `git ls-remote --heads origin` gives `extension-source =
        f4ed6c5508b2e2a276b175a8bd5fbe05251664f7`, equal to local HEAD, and
        `git rev-list --count @{upstream}..HEAD` is 0 after a fetch.
        **What was deliberately not done:** only `extension-source` was pushed.
        `main` is still `7089d5b0543bfeb5172589976fb3373ebdb20c96`, there was no
        force anywhere, and after the push the live site, `/privacy.html` and
        `/google04d5e4a59102332a.html` all answer **200**. Pages serves from
        `main` and `main` did not move — which was the entire risk the
        2026-11-30 pass identified when it declined `main → main`.
        So the audit record is now public on that branch by his explicit choice.
        `AUDIT-BRIEF.md` remains gitignored and unpublished; that has not
        changed and should not.

### 2026-12-01 — closed: 0 open findings, and why the content.js split still stands

`reply snapdoc` then `run --app snapdoc` on the auditor's side: nothing left to
record, 5 already settled, the unpushed row re-checked and **fixed by
measurement**. **0 open findings.** Nothing is owed in either direction.

**One thing that would mislead the next reader of this file, so it is recorded
here rather than left to be rediscovered.** The fid
`snapdoc/size/over-500-lines:snapdoc/content.js` no longer exists in the
auditor's ledger — not because of anything done here, but because its commit
`6ddfaf1` **raised that probe's limit from 500 lines to 800**. So the finding
that prompted the 2026-11-21 split of `content.js` would not fire today: the
file was 569 lines.

**That does not make the split wrong, and the distinction matters.** It was
justified on Rule 26 step 1 and the reasons were written down at the time —
three of its triggers fired: distinct sections (overlay, detection, capture,
encoding, download, dispatch), logic mixed with display, and a 128-line message
handler sitting far from every helper it called. The 500-line count was the
smoke alarm that pointed at the file, never the argument for splitting it. The
result stands on its own terms: `content.js` 375, `detect.js` 175, `encode.js`
75, each with one responsibility, and `0` oxlint diagnostics across all seven
sources.

**The row is deliberately NOT deleted from `AUDIT-REPLY.json`,** though the
auditor said either way is harmless. That row holds the only written record of
*why* a 569-line file was split and of the HANDOFF warning-3 measurement taken
from it (that the predicted `no-unused-vars` cascade did not happen here,
because this extension already hands work between injected classic scripts
through explicit `window.__DPE_*` properties). Dropping the row to tidy a fid
that no longer resolves would throw that away to save a line.
