/*
 * Minimal, self-contained ZIP writer (STORE method — no compression, which is
 * ideal since JPEG/PNG are already compressed). No external libraries.
 * Exposes: window.__DPE_buildZip(files) -> Blob
 *   files: [{ name: string, bytes: Uint8Array }]
 */
(function () {
  const crcTable = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function strBytes(s) {
    return new TextEncoder().encode(s);
  }

  function num(v, bytes) {
    const a = new Uint8Array(bytes);
    for (let i = 0; i < bytes; i++) a[i] = (v >>> (8 * i)) & 0xff;
    return a;
  }

  function concat(arr) {
    let len = 0;
    for (const a of arr) len += a.length;
    const out = new Uint8Array(len);
    let o = 0;
    for (const a of arr) {
      out.set(a, o);
      o += a.length;
    }
    return out;
  }

  function buildZip(files, mime) {
    const parts = [];
    const central = [];
    let offset = 0;

    for (const f of files) {
      const nameB = strBytes(f.name);
      const data = f.bytes;
      const crc = crc32(data);
      const local = concat([
        num(0x04034b50, 4), // local file header signature
        num(20, 2), // version needed
        num(0, 2), // flags
        num(0, 2), // method 0 = store
        num(0, 2), // mod time
        num(0x21, 2), // mod date = 1980-01-01 (valid DOS date)
        num(crc, 4),
        num(data.length, 4), // compressed size
        num(data.length, 4), // uncompressed size
        num(nameB.length, 2),
        num(0, 2), // extra len
        nameB,
      ]);
      parts.push(local, data);
      central.push({ nameB, crc, size: data.length, offset });
      offset += local.length + data.length;
    }

    const centralStart = offset;
    for (const c of central) {
      const cd = concat([
        num(0x02014b50, 4), // central dir header signature
        num(20, 2), // version made by
        num(20, 2), // version needed
        num(0, 2), // flags
        num(0, 2), // method
        num(0, 2), // time
        num(0x21, 2), // date = 1980-01-01
        num(c.crc, 4),
        num(c.size, 4),
        num(c.size, 4),
        num(c.nameB.length, 2),
        num(0, 2), // extra
        num(0, 2), // comment
        num(0, 2), // disk number
        num(0, 2), // internal attrs
        num(0, 4), // external attrs
        num(c.offset, 4),
        c.nameB,
      ]);
      parts.push(cd);
      offset += cd.length;
    }
    const centralSize = offset - centralStart;

    parts.push(
      concat([
        num(0x06054b50, 4), // end of central dir signature
        num(0, 2),
        num(0, 2),
        num(central.length, 2),
        num(central.length, 2),
        num(centralSize, 4),
        num(centralStart, 4),
        num(0, 2), // comment len
      ])
    );

    return new Blob(parts, { type: mime || "application/zip" });
  }

  window.__DPE_buildZip = buildZip;
})();
