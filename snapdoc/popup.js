const statusEl = document.getElementById("status");
const docInfoEl = document.getElementById("docinfo");
const $ = (id) => document.getElementById(id);

let outFmt = "pdf"; // pdf | docx | pptx | images

const FMT_LABEL = {
  pdf: "Export PDF",
  docx: "Export Word",
  pptx: "Export PowerPoint",
  images: "Export Images",
};

function setStatus(t) {
  statusEl.textContent = t;
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}
function isDrive(tab) {
  return tab && (tab.url || "").startsWith("https://drive.google.com/");
}

// Inject the capture scripts into the active Drive tab on demand. Uses the
// activeTab permission granted when the user opens the popup, so no standing
// host permission is required. Safe to call repeatedly (content.js guards
// against double-init).
async function ensureInjected(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["pdf.js", "zip.js", "ooxml.js", "detect.js", "encode.js", "content.js"],
  });
}
// Strip a known document extension off a name so the chosen output format's
// own extension can be appended, turning "Report.csv" into "Report.pdf" rather
// than "Report.csv.pdf". The extension list MUST stay identical to DOC_EXT_RE
// in detect.js: the popup page and the injected content script are separate
// worlds and share no module without a build step, so this literal is
// duplicated on purpose — change both or neither.
function sanitize(name) {
  return name
    .replace(/\.(pdf|docx?|pptx?|xlsx?|txt|rtf|odt|ods|odp|csv|epub)$/i, "")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---- show only the options relevant to the chosen format --------------
function syncSections() {
  $("pdfOptions").style.display = outFmt === "pdf" ? "" : "none";
  $("zipRow").style.display = outFmt === "images" ? "" : "none";
  $("ooxmlNote").style.display = outFmt === "docx" || outFmt === "pptx" ? "" : "none";
  // JPEG quality only matters when encoding is JPEG
  $("qualityRow").style.display = $("format").value === "png" ? "none" : "";
  $("export").textContent = FMT_LABEL[outFmt];
}

function selectFormat(fmt) {
  outFmt = fmt;
  document.querySelectorAll("#formatSeg button").forEach((b) => {
    b.classList.toggle("active", b.dataset.fmt === fmt);
  });
  syncSections();
  savePrefs();
}

// ---- persistence ------------------------------------------------------
const PREF_KEYS = ["format", "quality", "pageSize", "orientation", "zip"];
async function loadPrefs() {
  try {
    const p = await chrome.storage.local.get("dpePrefs");
    const prefs = p.dpePrefs || {};
    for (const k of PREF_KEYS) {
      if (prefs[k] === undefined) continue;
      const el = $(k);
      if (!el) continue;
      if (el.type === "checkbox") el.checked = !!prefs[k];
      else el.value = prefs[k];
    }
    if (prefs.outFmt) outFmt = prefs.outFmt;
    if (prefs.tipDismissed) $("tip").style.display = "none";
  } catch {}
}
function savePrefs() {
  const prefs = { outFmt };
  for (const k of PREF_KEYS) {
    const el = $(k);
    if (!el) continue;
    prefs[k] = el.type === "checkbox" ? el.checked : el.value;
  }
  prefs.tipDismissed = $("tip").style.display === "none";
  try {
    chrome.storage.local.set({ dpePrefs: prefs });
  } catch {}
}

// ---- init -------------------------------------------------------------
(async function init() {
  await loadPrefs();
  selectFormat(outFmt); // applies active state + section visibility

  document.querySelectorAll("#formatSeg button").forEach((b) => {
    b.addEventListener("click", () => selectFormat(b.dataset.fmt));
  });
  $("format").addEventListener("change", () => {
    syncSections();
    savePrefs();
  });
  PREF_KEYS.forEach((k) => {
    const el = $(k);
    if (el) el.addEventListener("change", savePrefs);
  });
  $("tipClose").addEventListener("click", () => {
    $("tip").style.display = "none";
    savePrefs();
  });

  try {
    const tab = await getActiveTab();
    if (!isDrive(tab)) {
      docInfoEl.textContent = "Open a Google Drive document preview first.";
      return;
    }
    let title = (tab.title || "").replace(/\s*[-–—]\s*Google Drive\s*$/i, "").trim();
    if (title) $("filename").value = sanitize(title);

    let resp;
    try {
      await ensureInjected(tab.id);
      resp = await chrome.tabs.sendMessage(tab.id, { type: "DPE_INFO" });
    } catch {
      resp = null;
    }
    if (resp && resp.ok) {
      if (resp.name) $("filename").value = resp.name;
      if (resp.totalPages > 0) {
        docInfoEl.textContent = "Detected " + resp.totalPages + " page(s).";
        $("start").max = resp.totalPages;
        $("end").max = resp.totalPages;
      } else {
        docInfoEl.textContent = "Preview detected. Page count unknown until export.";
      }
    } else {
      docInfoEl.textContent =
        "Reload the Drive tab if detection fails, then reopen this popup.";
    }
  } catch {
    docInfoEl.textContent = "Could not read the page.";
  }
})();

function readRange() {
  const s = parseInt($("start").value, 10);
  const e = parseInt($("end").value, 10);
  return {
    startPage: Number.isFinite(s) && s > 0 ? s : undefined,
    endPage: Number.isFinite(e) && e > 0 ? e : undefined,
  };
}

function setRunning(running) {
  $("export").disabled = running;
  document.querySelectorAll("#formatSeg button").forEach((b) => (b.disabled = running));
  $("cancel").style.display = running ? "block" : "none";
}

async function run() {
  setRunning(true);
  savePrefs();
  setStatus(
    "Capturing pages… large ranges can take a few minutes. Watch the counter on the page; you can leave this popup open."
  );
  try {
    const tab = await getActiveTab();
    if (!isDrive(tab)) {
      setStatus("Open a Google Drive document preview first, then click here.");
      return;
    }
    const filename = sanitize($("filename").value) || "snapdoc-export";
    const { startPage, endPage } = readRange();
    const lossless = $("format").value === "png";
    const jpegQuality = parseFloat($("quality").value);

    await ensureInjected(tab.id);
    const resp = await chrome.tabs.sendMessage(tab.id, {
      type: "DPE_CAPTURE",
      format: outFmt,
      filename,
      startPage,
      endPage,
      jpegQuality,
      lossless,
      zip: $("zip").checked,
      pageSize: $("pageSize").value,
      orientation: $("orientation").value,
    });
    if (resp && resp.ok) {
      let m = "Done — exported " + resp.count + " page(s).";
      if (resp.missing && resp.missing.length) {
        m +=
          " Couldn't render page(s): " +
          resp.missing.slice(0, 10).join(", ") +
          (resp.missing.length > 10 ? "…" : "") +
          ". Re-run to fill gaps.";
      }
      setStatus(m);
    } else {
      setStatus((resp && resp.error) || "Nothing captured. Make sure a preview is open.");
    }
  } catch (e) {
    setStatus(
      "Could not reach the page. Reload the Drive tab, then reopen this popup. (" +
        (e && e.message ? e.message : e) +
        ")"
    );
  } finally {
    setRunning(false);
  }
}

$("cancel").addEventListener("click", async () => {
  setStatus("Cancelling…");
  try {
    const tab = await getActiveTab();
    await chrome.tabs.sendMessage(tab.id, { type: "DPE_CANCEL" });
  } catch {}
});

$("export").addEventListener("click", run);
