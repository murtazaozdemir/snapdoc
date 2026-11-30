/*
 * SnapDoc — reading the Drive viewer's DOM: what document is this, how many
 * pages does it claim, and where are the page elements?
 *
 * Split out of content.js (which was over Rule 26's 500-line line): this file
 * only INSPECTS the page. It takes no capture settings, holds no run state and
 * draws nothing, so it can be reasoned about without the capture loop in view.
 *
 * Injected as a classic script alongside content.js, so it follows this
 * extension's existing convention (pdf.js, zip.js, ooxml.js) and hands its one
 * job over through a single explicit window property.
 *
 * Exposes:
 *   window.__DPE_detect.docName()        -> string (never empty)
 *   window.__DPE_detect.totalPages()     -> number (0 when unknown)
 *   window.__DPE_detect.pageContainers() -> Element[] (empty in scroll-mode viewers)
 *   window.__DPE_detect.scroller()       -> Element | null
 */
(function () {
  // ---- detect the document's real name ---------------------------------
  const DOC_EXT_RE = /\.(pdf|docx?|pptx?|xlsx?|txt|rtf|odt|ods|odp|csv|epub)$/i;
  // Drive sidebar / section names we must never mistake for a filename.
  const GENERIC_TITLES = new Set(
    [
      "shared with me",
      "my drive",
      "shared drives",
      "computers",
      "recent",
      "starred",
      "spam",
      "trash",
      "storage",
      "home",
      "projects",
      "google drive",
      "priority",
      "activity",
    ].map((s) => s.toLowerCase())
  );

  function isVisible(el) {
    if (!el || !el.offsetParent) {
      // offsetParent is null for fixed elements too; double-check via rect
      const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (!r || (r.width === 0 && r.height === 0)) return false;
    }
    return true;
  }

  // Return the element's own text, ignoring nested children's text.
  function ownText(el) {
    let s = "";
    for (const n of el.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) s += n.textContent;
    }
    return s.trim();
  }

  function cleanName(t) {
    return (t || "")
      .replace(DOC_EXT_RE, "")
      .replace(/[\\/:*?"<>|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function detectDocName() {
    const candidates = [];

    // Strategy A: any visible element whose text/aria-label is a filename
    // ending in a known document extension. The header title matches this.
    const all = document.querySelectorAll(
      "[aria-label], [title], span, div, h1, h2, h3"
    );
    for (const el of all) {
      const texts = [
        el.getAttribute && el.getAttribute("aria-label"),
        el.getAttribute && el.getAttribute("title"),
        ownText(el),
      ];
      for (const raw of texts) {
        if (!raw) continue;
        const v = raw.trim();
        if (v.length > 0 && v.length < 200 && DOC_EXT_RE.test(v) && isVisible(el)) {
          const top = el.getBoundingClientRect().top;
          candidates.push({ v, top });
        }
      }
    }
    if (candidates.length) {
      // header title is highest on the page
      candidates.sort((a, b) => a.top - b.top);
      return cleanName(candidates[0].v);
    }

    // Strategy B: page title, but reject generic Drive section names.
    let t = (document.title || "")
      .replace(/\s*[-–—]\s*Google Drive\s*$/i, "")
      .trim();
    if (t && !GENERIC_TITLES.has(t.toLowerCase())) {
      return cleanName(t);
    }

    return "snapdoc-export";
  }

  // ---- detect total page count from the "/ N" viewer counter -----------
  function detectTotalPages() {
    // The paginated toolbar has an <input> for the current page and a nearby
    // "/ 557" label. Find an input, then look for "/ number" in its ancestors.
    for (const inp of document.querySelectorAll("input")) {
      let node = inp;
      for (let up = 0; up < 5 && node; up++) {
        const txt = node.textContent || "";
        const m = txt.match(/\/\s*(\d{1,7})/);
        if (m) return parseInt(m[1], 10);
        node = node.parentElement;
      }
    }
    // Fallback: structural page containers we can find right now.
    const pc = findPageContainers().length;
    return pc || 0;
  }

  // ---- locate the viewer ------------------------------------------------
  const PAGE_SELECTORS = [
    ".drive-viewer-paginated-page",
    "[class*='paginated-page']",
    ".ndfHFb-c4YZDc-cYSp0e-DARUcf",
  ];
  const SCROLLER_SELECTORS = [
    ".drive-viewer-paginated-scrollable",
    "[class*='paginated-scrollable']",
  ];

  function firstMatch(selectors) {
    for (const sel of selectors) {
      const list = document.querySelectorAll(sel);
      if (list.length) return { sel, list };
    }
    return null;
  }

  function findScroller() {
    const m = firstMatch(SCROLLER_SELECTORS);
    if (m) return m.list[0];
    let best = null,
      score = 0;
    for (const el of document.querySelectorAll("div")) {
      if (el.scrollHeight > el.clientHeight + 50 && el.clientHeight > 300) {
        const media = el.querySelectorAll("img, canvas").length;
        const s = media * 100000 + el.scrollHeight;
        if (s > score) {
          score = s;
          best = el;
        }
      }
    }
    return best;
  }

  function findPageContainers() {
    const m = firstMatch(PAGE_SELECTORS);
    if (m) return Array.from(m.list);
    return [];
  }

  window.__DPE_detect = {
    docName: detectDocName,
    totalPages: detectTotalPages,
    pageContainers: findPageContainers,
    scroller: findScroller,
  };
})();
