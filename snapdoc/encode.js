/*
 * SnapDoc — turning a captured page's data URL into the bytes the file
 * builders want.
 *
 * Split out of content.js (which was over Rule 26's 500-line line): these are
 * pure conversions with no DOM state and no dependency on the capture run, so
 * they belong beside the other builders rather than inside the capture loop.
 *
 * Injected as a classic script alongside content.js, same convention as
 * pdf.js, zip.js and ooxml.js.
 *
 * Exposes:
 *   window.__DPE_encode.dataURLToBytes(dataURL)    -> Uint8Array (the encoded image as-is)
 *   window.__DPE_encode.dataURLToFlateRGB(dataURL) -> { flateBytes, width, height }
 */
(function () {
  function dataURLToBytes(dataURL) {
    const base64 = dataURL.split(",")[1];
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function loadImage(url) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = url;
    });
  }

  // zlib deflate via the browser's CompressionStream (output is zlib-wrapped,
  // exactly what PDF /FlateDecode expects).
  async function deflate(bytes) {
    if (typeof CompressionStream === "undefined") {
      throw new Error("Lossless PDF needs a newer browser (CompressionStream unavailable).");
    }
    const cs = new CompressionStream("deflate");
    const writer = cs.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const ab = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(ab);
  }

  // Decode a (lossless PNG) data URL to raw RGB bytes, deflated for the PDF.
  // Done one page at a time so peak memory stays to a single page.
  async function dataURLToFlateRGB(dataURL) {
    const img = await loadImage(dataURL);
    const w = img.naturalWidth,
      h = img.naturalHeight;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, w, h).data;
    const rgb = new Uint8Array(w * h * 3);
    let j = 0;
    for (let i = 0; i < data.length; i += 4) {
      rgb[j++] = data[i];
      rgb[j++] = data[i + 1];
      rgb[j++] = data[i + 2];
    }
    const flateBytes = await deflate(rgb);
    return { flateBytes, width: w, height: h };
  }

  window.__DPE_encode = {
    dataURLToBytes: dataURLToBytes,
    dataURLToFlateRGB: dataURLToFlateRGB,
  };
})();
