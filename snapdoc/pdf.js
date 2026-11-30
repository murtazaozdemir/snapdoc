/*
 * Minimal, self-contained PDF writer. No external libraries, works offline.
 * Exposes: window.__DPE_buildPdf(pages, opts) -> Blob
 *   pages: [{ jpegBytes|flateBytes: Uint8Array, width: px, height: px }]
 *   opts:  { pageSize: "original"|"a4"|"a3"|"letter"|"legal",
 *            orientation: "auto"|"portrait"|"landscape" }
 * JPEG pages use DCTDecode; lossless pages use raw RGB + FlateDecode.
 */
(function () {
  // Standard page sizes in PDF points (1/72 inch), portrait orientation.
  const SIZES = {
    a4: [595.28, 841.89],
    a3: [841.89, 1190.55],
    a5: [419.53, 595.28],
    letter: [612, 792],
    legal: [612, 1008],
    tabloid: [792, 1224],
  };

  function pageBox(imgW, imgH, opts) {
    const ps = opts && opts.pageSize ? opts.pageSize : "original";
    if (ps === "original" || !SIZES[ps]) return [imgW, imgH];
    let [pw, ph] = SIZES[ps];
    let orient = (opts && opts.orientation) || "auto";
    if (orient === "auto") orient = imgW > imgH ? "landscape" : "portrait";
    if (orient === "landscape" && pw < ph) [pw, ph] = [ph, pw];
    if (orient === "portrait" && pw > ph) [pw, ph] = [ph, pw];
    return [pw, ph];
  }

  function fmt(n) {
    return Math.round(n * 100) / 100;
  }

  function buildPdf(pages, opts) {
    const enc = new TextEncoder();
    const chunks = [];
    let offset = 0;
    const offsets = [];

    function push(bytes) {
      if (typeof bytes === "string") bytes = enc.encode(bytes);
      chunks.push(bytes);
      offset += bytes.length;
    }
    function startObj(num) {
      offsets[num] = offset;
      push(num + " 0 obj\n");
    }
    function endObj() {
      push("endobj\n");
    }

    push("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

    const pageCount = pages.length;
    const pageObjNums = [];
    for (let i = 0; i < pageCount; i++) pageObjNums.push(3 + i * 3);

    startObj(1);
    push("<< /Type /Catalog /Pages 2 0 R >>\n");
    endObj();

    startObj(2);
    push(
      "<< /Type /Pages /Count " +
        pageCount +
        " /Kids [" +
        pageObjNums.map((n) => n + " 0 R").join(" ") +
        "] >>\n"
    );
    endObj();

    for (let i = 0; i < pageCount; i++) {
      const p = pages[i];
      const pageNum = 3 + i * 3;
      const contentNum = 4 + i * 3;
      const imageNum = 5 + i * 3;

      const [boxW, boxH] = pageBox(p.width, p.height, opts);

      // Fit the image within the page box, preserving aspect ratio, centered.
      let sx, sy, tx, ty;
      if (boxW === p.width && boxH === p.height) {
        sx = boxW;
        sy = boxH;
        tx = 0;
        ty = 0;
      } else {
        const scale = Math.min(boxW / p.width, boxH / p.height);
        sx = p.width * scale;
        sy = p.height * scale;
        tx = (boxW - sx) / 2;
        ty = (boxH - sy) / 2;
      }

      startObj(pageNum);
      push(
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " +
          fmt(boxW) +
          " " +
          fmt(boxH) +
          "] /Resources << /XObject << /Im0 " +
          imageNum +
          " 0 R >> >> /Contents " +
          contentNum +
          " 0 R >>\n"
      );
      endObj();

      const content =
        "q\n" +
        fmt(sx) +
        " 0 0 " +
        fmt(sy) +
        " " +
        fmt(tx) +
        " " +
        fmt(ty) +
        " cm\n/Im0 Do\nQ\n";
      const contentBytes = enc.encode(content);
      startObj(contentNum);
      push("<< /Length " + contentBytes.length + " >>\nstream\n");
      push(contentBytes);
      push("\nendstream\n");
      endObj();

      const isFlate = !!p.flateBytes;
      const imgBytes = isFlate ? p.flateBytes : p.jpegBytes;
      const filter = isFlate ? "/FlateDecode" : "/DCTDecode";
      startObj(imageNum);
      push(
        "<< /Type /XObject /Subtype /Image /Width " +
          p.width +
          " /Height " +
          p.height +
          " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter " +
          filter +
          " /Length " +
          imgBytes.length +
          " >>\nstream\n"
      );
      push(imgBytes);
      push("\nendstream\n");
      endObj();
    }

    const totalObjs = 2 + pageCount * 3;
    const xrefStart = offset;
    push("xref\n");
    push("0 " + (totalObjs + 1) + "\n");
    push("0000000000 65535 f \n");
    for (let n = 1; n <= totalObjs; n++) {
      push(String(offsets[n] || 0).padStart(10, "0") + " 00000 n \n");
    }
    push(
      "trailer\n<< /Size " +
        (totalObjs + 1) +
        " /Root 1 0 R >>\nstartxref\n" +
        xrefStart +
        "\n%%EOF"
    );

    return new Blob(chunks, { type: "application/pdf" });
  }

  window.__DPE_buildPdf = buildPdf;
})();
