/*
 * SnapDoc — content script: captures the pages rendered in a Google Drive
 * document preview and hands them to the popup for export.
 *
 * Large Drive previews are "virtualized": only a few pages exist in the DOM at
 * once, and images load lazily as you scroll. So we find every page container,
 * scroll each one into view, wait for its image to render, then capture it.
 *
 * It only reads pixels already drawn on screen (the same content you could
 * screenshot by hand). It does not fetch, decrypt, or extract the underlying file.
 *
 * Injected alongside detect.js (reads the viewer: name, page count, page
 * elements) and encode.js (data URL -> bytes), which must come BEFORE this file
 * in popup.js's injection list. This file owns the capture run itself: the
 * progress overlay, the two capture strategies, and the message handler that
 * turns captured pages into a download.
 */
(function () {
  // Injected on demand via activeTab + scripting. Guard against re-injection
  // so the message listener is only registered once.
  if (window.__SNAPDOC_LOADED__) return;
  window.__SNAPDOC_LOADED__ = true;

  const MIN_PAGE_DIM = 120;
  let JPEG_Q = 0.85; // set per-capture from the popup's quality choice
  let IMG_FORMAT = "jpeg"; // "jpeg" | "png" (png only used for image export)
  let CANCEL = false; // set by a DPE_CANCEL message to abort an in-progress run

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  // ---- progress overlay -------------------------------------------------
  let overlay = null;
  function showOverlay(text) {
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.style.cssText =
        "position:fixed;z-index:2147483647;bottom:16px;right:16px;background:#202124;" +
        "color:#fff;font:13px/1.4 -apple-system,Segoe UI,Roboto,sans-serif;padding:10px 14px;" +
        "border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,.4);max-width:260px;";
      document.body.appendChild(overlay);
    }
    overlay.textContent = text;
  }
  function hideOverlay(finalText) {
    if (overlay && finalText) {
      overlay.textContent = finalText;
      setTimeout(() => overlay && overlay.remove(), 4000);
      overlay = null;
    } else if (overlay) {
      overlay.remove();
      overlay = null;
    }
  }

  // ---- rasterize --------------------------------------------------------
  function rasterizeEl(el) {
    try {
      let w, h;
      if (el.tagName === "IMG") {
        w = el.naturalWidth || el.width;
        h = el.naturalHeight || el.height;
      } else {
        w = el.width;
        h = el.height;
      }
      if (!w || !h || w < MIN_PAGE_DIM || h < MIN_PAGE_DIM) return null;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(el, 0, 0, w, h);
      const dataURL =
        IMG_FORMAT === "png"
          ? canvas.toDataURL("image/png")
          : canvas.toDataURL("image/jpeg", JPEG_Q);
      return { dataURL, width: w, height: h };
    } catch (e) {
      console.warn("[SnapDoc] rasterize failed:", e);
      return null;
    }
  }

  async function renderedMediaFor(pageEl, timeout) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const img = pageEl.querySelector("img");
      if (img && img.complete && img.naturalWidth >= MIN_PAGE_DIM) return img;
      const canvas = pageEl.querySelector("canvas");
      if (canvas && canvas.width >= MIN_PAGE_DIM) return canvas;
      await sleep(120);
    }
    return pageEl.querySelector("img") || pageEl.querySelector("canvas") || null;
  }

  // Walk a list of page containers. startNum = absolute number of the first one.
  async function captureByPages(pageEls, startNum, totalDoc) {
    const count = pageEls.length;
    const results = [];
    for (let i = 0; i < count; i++) {
      if (CANCEL) break;
      const pageEl = pageEls[i];
      const absNum = startNum + i;
      pageEl.scrollIntoView({ block: "center" });
      showOverlay("Capturing page " + absNum + " / " + totalDoc + "…");
      const media = await renderedMediaFor(pageEl, 6000);
      let data = media ? rasterizeEl(media) : null;
      if (!data) {
        await sleep(400);
        const media2 = await renderedMediaFor(pageEl, 3000);
        data = media2 ? rasterizeEl(media2) : null;
      }
      if (data) {
        data.pageNum = absNum;
        results.push(data);
      } else {
        results.push({ missing: true, pageNum: absNum });
      }
    }
    return results;
  }

  async function captureByScroll(opts) {
    opts = opts || {};
    // In scroll mode we can't read a page's true number, so we treat the order
    // pages first appear (top-to-bottom) as their page number. To honour a
    // range we STOP as soon as we have collected up to endPage pages, instead
    // of scanning the whole document.
    const stopAt = opts.endPage ? Math.floor(opts.endPage) : Infinity;
    const scroller =
      window.__DPE_detect.scroller() || document.scrollingElement || document.body;
    const seen = new Map(); // key -> {data, order}
    let order = 0;
    const capture = () => {
      const imgs = Array.from(document.querySelectorAll("img")).filter((im) => {
        const s = im.currentSrc || im.src || "";
        return (
          (s.startsWith("blob:") || s.startsWith("data:")) &&
          (im.naturalWidth || 0) >= MIN_PAGE_DIM
        );
      });
      const canvases = Array.from(document.querySelectorAll("canvas")).filter(
        (c) => c.width >= MIN_PAGE_DIM
      );
      // keep document order (top of page first)
      const els = imgs.concat(canvases).sort((a, b) => {
        return (
          a.getBoundingClientRect().top - b.getBoundingClientRect().top
        );
      });
      for (const el of els) {
        if (seen.size >= stopAt) break;
        const key =
          el.tagName === "IMG"
            ? "img:" + (el.currentSrc || el.src)
            : "cv:" + Math.round(el.getBoundingClientRect().top + scroller.scrollTop);
        if (seen.has(key)) continue;
        const d = rasterizeEl(el);
        if (d) {
          d.__order = ++order;
          seen.set(key, d);
        }
      }
    };
    const step = Math.max(150, scroller.clientHeight * 0.8);
    scroller.scrollTop = 0;
    await sleep(300);
    capture();
    let guard = 0;
    while (
      !CANCEL &&
      seen.size < stopAt &&
      scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2 &&
      guard < 8000
    ) {
      scroller.scrollTop += step;
      guard++;
      showOverlay(
        "Scanning… captured " +
          seen.size +
          (stopAt !== Infinity ? " / " + stopAt : "") +
          " page(s)"
      );
      await sleep(220);
      capture();
    }
    if (seen.size < stopAt) {
      await sleep(300);
      capture();
    }
    // number pages by appearance order, then apply the range
    const list = Array.from(seen.values())
      .sort((a, b) => a.__order - b.__order)
      .map((d, i) => {
        d.pageNum = i + 1;
        return d;
      });
    const start = opts.startPage ? Math.max(1, Math.floor(opts.startPage)) : 1;
    const end = opts.endPage ? Math.floor(opts.endPage) : list.length;
    return list.filter((d) => d.pageNum >= start && d.pageNum <= end);
  }

  function clampRange(total, start, end) {
    let s = start ? Math.max(1, Math.floor(start)) : 1;
    let e = end ? Math.min(total, Math.floor(end)) : total;
    if (e < s) {
      const t = s;
      s = e;
      e = t;
    }
    return { s, e };
  }

  async function captureAll(opts) {
    opts = opts || {};
    const pageEls = window.__DPE_detect.pageContainers();
    let pages;
    if (pageEls.length >= 1) {
      const total = pageEls.length;
      const { s, e } = clampRange(total, opts.startPage, opts.endPage);
      const slice = pageEls.slice(s - 1, e);
      pages = await captureByPages(slice, s, total);
    } else {
      pages = await captureByScroll({
        startPage: opts.startPage,
        endPage: opts.endPage,
      });
    }
    const good = pages.filter((p) => p && !p.missing);
    const missing = pages.filter((p) => p && p.missing).map((p) => p.pageNum);
    return { good, missing, attempted: pages.length };
  }

  function triggerDownload(url, filename) {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.type === "DPE_INFO") {
      sendResponse({
        ok: true,
        name: window.__DPE_detect.docName(),
        // Prefer the viewer's "/ N" counter (works even in scroll-mode viewers
        // where no page containers exist yet); falls back to 0 if unknown.
        totalPages: window.__DPE_detect.totalPages(),
      });
      return; // sync
    }

    if (msg && msg.type === "DPE_CANCEL") {
      CANCEL = true;
      showOverlay("Cancelling…");
      sendResponse({ ok: true });
      return;
    }

    if (msg && msg.type === "DPE_CAPTURE") {
      (async () => {
        try {
          CANCEL = false;
          // Apply quality settings for this capture.
          const LOSSLESS = !!msg.lossless;
          JPEG_Q =
            typeof msg.jpegQuality === "number" ? msg.jpegQuality : 0.85;
          // Lossless captures at PNG (no JPEG loss); the PDF path then
          // re-compresses the raw pixels with FlateDecode.
          IMG_FORMAT = LOSSLESS ? "png" : "jpeg";
          const { good, missing, attempted } = await captureAll({
            startPage: msg.startPage,
            endPage: msg.endPage,
          });
          if (!good.length) {
            hideOverlay();
            sendResponse({
              ok: false,
              error:
                "No preview pages found. Open a document preview (…/file/d/…/view) and let the first page load, then try again.",
            });
            return;
          }
          const base = msg.filename || "snapdoc-export";
          if (msg.format === "pdf") {
            let pdfPages;
            if (LOSSLESS) {
              pdfPages = [];
              for (let i = 0; i < good.length; i++) {
                showOverlay(
                  "Compressing page " + (i + 1) + " / " + good.length + " (lossless)…"
                );
                pdfPages.push(
                  await window.__DPE_encode.dataURLToFlateRGB(good[i].dataURL)
                );
                good[i].dataURL = null; // free memory as we go
              }
            } else {
              pdfPages = good.map((p) => ({
                jpegBytes: window.__DPE_encode.dataURLToBytes(p.dataURL),
                width: p.width,
                height: p.height,
              }));
            }
            showOverlay("Building PDF from " + good.length + " page(s)…");
            const blob = window.__DPE_buildPdf(pdfPages, {
              pageSize: msg.pageSize || "original",
              orientation: msg.orientation || "auto",
            });
            const url = URL.createObjectURL(blob);
            triggerDownload(url, base + ".pdf");
          } else if (msg.format === "docx" || msg.format === "pptx") {
            const bext = IMG_FORMAT === "png" ? "png" : "jpg";
            showOverlay("Building " + msg.format.toUpperCase() + "…");
            const built = good.map((p) => ({
              bytes: window.__DPE_encode.dataURLToBytes(p.dataURL),
              ext: bext,
              width: p.width,
              height: p.height,
            }));
            const blob =
              msg.format === "docx"
                ? window.__DPE_buildDocx(built)
                : window.__DPE_buildPptx(built);
            const url = URL.createObjectURL(blob);
            triggerDownload(url, base + "." + msg.format);
          } else {
            const ext = IMG_FORMAT === "png" ? ".png" : ".jpg";
            if (msg.zip) {
              showOverlay("Zipping " + good.length + " image(s)…");
              const files = good.map((p, i) => ({
                name:
                  base +
                  "-p" +
                  String(p.pageNum || i + 1).padStart(4, "0") +
                  ext,
                bytes: window.__DPE_encode.dataURLToBytes(p.dataURL),
              }));
              const zipBlob = window.__DPE_buildZip(files);
              const url = URL.createObjectURL(zipBlob);
              triggerDownload(url, base + ".zip");
            } else {
              showOverlay("Downloading " + good.length + " image(s)…");
              for (let i = 0; i < good.length; i++) {
                const num = good[i].pageNum || i + 1;
                triggerDownload(
                  good[i].dataURL,
                  base + "-p" + String(num).padStart(4, "0") + ext
                );
                await sleep(120);
              }
            }
          }
          const note =
            (CANCEL ? "Cancelled — " : "Done — ") +
            good.length +
            " page(s)" +
            (missing.length ? ", " + missing.length + " could not be rendered" : "") +
            ".";
          hideOverlay(note);
          sendResponse({ ok: true, count: good.length, missing, attempted });
        } catch (e) {
          hideOverlay();
          sendResponse({ ok: false, error: String(e && e.message ? e.message : e) });
        }
      })();
      return true;
    }
  });
})();
