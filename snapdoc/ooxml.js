/*
 * Self-contained builders for image-based Word (.docx) and PowerPoint (.pptx)
 * files. Each captured page becomes one full-page image / one slide. No
 * external libraries — parts are zipped with window.__DPE_buildZip.
 *
 * These are IMAGE wrappers: the text is not selectable/editable (screenshots
 * carry pixels, not text). For editable text you'd need OCR.
 *
 * Exposes:
 *   window.__DPE_buildDocx(pages) -> Blob
 *   window.__DPE_buildPptx(pages) -> Blob
 *   pages: [{ bytes: Uint8Array, ext: "jpg"|"png", width: px, height: px }]
 */
(function () {
  const EMU_PER_PX = 9525; // 96 dpi
  const enc = (s) => new TextEncoder().encode(s);
  const XMLH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  const REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
  const CT_NS = "http://schemas.openxmlformats.org/package/2006/content-types";
  const ODR = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

  // ---------------------------------------------------------------- DOCX
  function buildDocx(pages) {
    const A = "http://schemas.openxmlformats.org/drawingml/2006/main";
    const PIC = "http://schemas.openxmlformats.org/drawingml/2006/picture";
    const WP =
      "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing";
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const maxW = 5943600; // 6.5 inch usable width

    let body = "";
    const rels = [];
    const files = [];
    pages.forEach((p, i) => {
      const n = i + 1;
      const rId = "rIdImg" + n;
      let cx = p.width * EMU_PER_PX;
      let cy = p.height * EMU_PER_PX;
      const scale = Math.min(1, maxW / cx);
      cx = Math.round(cx * scale);
      cy = Math.round(cy * scale);
      body +=
        '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">' +
        '<wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
        '<wp:docPr id="' + n + '" name="Page ' + n + '"/>' +
        '<a:graphic xmlns:a="' + A + '"><a:graphicData uri="' + PIC + '">' +
        '<pic:pic xmlns:pic="' + PIC + '"><pic:nvPicPr>' +
        '<pic:cNvPr id="' + n + '" name="Page ' + n + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
        '<pic:blipFill><a:blip r:embed="' + rId + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
        '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
        '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>' +
        '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
      if (i < pages.length - 1)
        body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      rels.push(
        '<Relationship Id="' + rId + '" Type="' + ODR +
          '/image" Target="media/image' + n + "." + p.ext + '"/>'
      );
      files.push({ name: "word/media/image" + n + "." + p.ext, bytes: p.bytes });
    });

    const documentXml =
      XMLH +
      '<w:document xmlns:w="' + W + '" xmlns:r="' + ODR + '" xmlns:wp="' + WP + '">' +
      "<w:body>" + body + "<w:sectPr/></w:body></w:document>";

    const documentRels =
      XMLH + '<Relationships xmlns="' + REL_NS + '">' + rels.join("") + "</Relationships>";

    const contentTypes =
      XMLH +
      '<Types xmlns="' + CT_NS + '">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      "</Types>";

    const rootRels =
      XMLH +
      '<Relationships xmlns="' + REL_NS + '">' +
      '<Relationship Id="rId1" Type="' + ODR +
        '/officeDocument" Target="word/document.xml"/>' +
      "</Relationships>";

    const parts = [
      { name: "[Content_Types].xml", bytes: enc(contentTypes) },
      { name: "_rels/.rels", bytes: enc(rootRels) },
      { name: "word/document.xml", bytes: enc(documentXml) },
      { name: "word/_rels/document.xml.rels", bytes: enc(documentRels) },
    ].concat(files);

    return window.__DPE_buildZip(
      parts,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
  }

  // ---------------------------------------------------------------- PPTX
  const THEME_XML =
    XMLH +
    '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme"><a:themeElements>' +
    '<a:clrScheme name="Office">' +
    '<a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1>' +
    '<a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>' +
    '<a:dk2><a:srgbClr val="44546A"/></a:dk2><a:lt2><a:srgbClr val="E7E6E6"/></a:lt2>' +
    '<a:accent1><a:srgbClr val="4472C4"/></a:accent1><a:accent2><a:srgbClr val="ED7D31"/></a:accent2>' +
    '<a:accent3><a:srgbClr val="A5A5A5"/></a:accent3><a:accent4><a:srgbClr val="FFC000"/></a:accent4>' +
    '<a:accent5><a:srgbClr val="5B9BD5"/></a:accent5><a:accent6><a:srgbClr val="70AD47"/></a:accent6>' +
    '<a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink>' +
    "</a:clrScheme>" +
    '<a:fontScheme name="Office">' +
    '<a:majorFont><a:latin typeface="Calibri Light"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>' +
    '<a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>' +
    "</a:fontScheme>" +
    '<a:fmtScheme name="Office">' +
    "<a:fillStyleLst>" +
    '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
    '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
    '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
    "</a:fillStyleLst>" +
    "<a:lnStyleLst>" +
    '<a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>' +
    '<a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>' +
    '<a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>' +
    "</a:lnStyleLst>" +
    "<a:effectStyleLst>" +
    "<a:effectStyle><a:effectLst/></a:effectStyle>" +
    "<a:effectStyle><a:effectLst/></a:effectStyle>" +
    "<a:effectStyle><a:effectLst/></a:effectStyle>" +
    "</a:effectStyleLst>" +
    "<a:bgFillStyleLst>" +
    '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
    '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
    '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
    "</a:bgFillStyleLst>" +
    "</a:fmtScheme></a:themeElements></a:theme>";

  const PNS =
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';

  const SLIDE_MASTER_XML =
    XMLH +
    "<p:sldMaster " + PNS + "><p:cSld>" +
    '<p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>' +
    '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree>' +
    "</p:cSld>" +
    '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
    '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>' +
    "</p:sldMaster>";

  const SLIDE_MASTER_RELS =
    XMLH +
    '<Relationships xmlns="' + REL_NS + '">' +
    '<Relationship Id="rId1" Type="' + ODR + '/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
    '<Relationship Id="rId2" Type="' + ODR + '/theme" Target="../theme/theme1.xml"/>' +
    "</Relationships>";

  const SLIDE_LAYOUT_XML =
    XMLH +
    '<p:sldLayout ' + PNS + ' type="blank" preserve="1"><p:cSld name="Blank">' +
    '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree>' +
    "</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>";

  const SLIDE_LAYOUT_RELS =
    XMLH +
    '<Relationships xmlns="' + REL_NS + '">' +
    '<Relationship Id="rId1" Type="' + ODR + '/slideMaster" Target="../slideMasters/slideMaster1.xml"/>' +
    "</Relationships>";

  function slideXml(cx, cy, offX, offY) {
    return (
      XMLH +
      "<p:sld " + PNS + "><p:cSld><p:spTree>" +
      '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>' +
      "<p:pic><p:nvPicPr>" +
      '<p:cNvPr id="2" name="Page"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/>' +
      "</p:nvPicPr>" +
      '<p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>' +
      '<p:spPr><a:xfrm><a:off x="' + offX + '" y="' + offY + '"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>' +
      "</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>"
    );
  }

  function slideRels(ext, n) {
    return (
      XMLH +
      '<Relationships xmlns="' + REL_NS + '">' +
      '<Relationship Id="rId1" Type="' + ODR + '/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
      '<Relationship Id="rId2" Type="' + ODR + '/image" Target="../media/image' + n + "." + ext + '"/>' +
      "</Relationships>"
    );
  }

  function buildPptx(pages) {
    const SLIDE_W = 6858000; // 7.5in
    const SLIDE_H = 9144000; // 10in  (portrait, suits document pages)

    const files = [];
    const slideIdEntries = [];
    const presRels = [];
    const ctOverrides = [];

    pages.forEach((p, i) => {
      const n = i + 1;
      let cx = p.width * EMU_PER_PX;
      let cy = p.height * EMU_PER_PX;
      const scale = Math.min(SLIDE_W / cx, SLIDE_H / cy);
      cx = Math.round(cx * scale);
      cy = Math.round(cy * scale);
      const offX = Math.round((SLIDE_W - cx) / 2);
      const offY = Math.round((SLIDE_H - cy) / 2);

      files.push({ name: "ppt/slides/slide" + n + ".xml", bytes: enc(slideXml(cx, cy, offX, offY)) });
      files.push({ name: "ppt/slides/_rels/slide" + n + ".xml.rels", bytes: enc(slideRels(p.ext, n)) });
      files.push({ name: "ppt/media/image" + n + "." + p.ext, bytes: p.bytes });

      const rId = "rIdSlide" + n;
      slideIdEntries.push('<p:sldId id="' + (256 + i) + '" r:id="' + rId + '"/>');
      presRels.push('<Relationship Id="' + rId + '" Type="' + ODR + '/slide" Target="slides/slide' + n + '.xml"/>');
      ctOverrides.push('<Override PartName="/ppt/slides/slide' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>');
    });

    const presentationXml =
      XMLH +
      "<p:presentation " + PNS + ">" +
      '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rIdMaster"/></p:sldMasterIdLst>' +
      "<p:sldIdLst>" + slideIdEntries.join("") + "</p:sldIdLst>" +
      '<p:sldSz cx="' + SLIDE_W + '" cy="' + SLIDE_H + '"/>' +
      '<p:notesSz cx="' + SLIDE_W + '" cy="' + SLIDE_H + '"/>' +
      "</p:presentation>";

    const presentationRels =
      XMLH +
      '<Relationships xmlns="' + REL_NS + '">' +
      '<Relationship Id="rIdMaster" Type="' + ODR + '/slideMaster" Target="slideMasters/slideMaster1.xml"/>' +
      presRels.join("") +
      "</Relationships>";

    const rootRels =
      XMLH +
      '<Relationships xmlns="' + REL_NS + '">' +
      '<Relationship Id="rId1" Type="' + ODR + '/officeDocument" Target="ppt/presentation.xml"/>' +
      "</Relationships>";

    const contentTypes =
      XMLH +
      '<Types xmlns="' + CT_NS + '">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' +
      '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
      '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>' +
      '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
      ctOverrides.join("") +
      "</Types>";

    const parts = [
      { name: "[Content_Types].xml", bytes: enc(contentTypes) },
      { name: "_rels/.rels", bytes: enc(rootRels) },
      { name: "ppt/presentation.xml", bytes: enc(presentationXml) },
      { name: "ppt/_rels/presentation.xml.rels", bytes: enc(presentationRels) },
      { name: "ppt/theme/theme1.xml", bytes: enc(THEME_XML) },
      { name: "ppt/slideMasters/slideMaster1.xml", bytes: enc(SLIDE_MASTER_XML) },
      { name: "ppt/slideMasters/_rels/slideMaster1.xml.rels", bytes: enc(SLIDE_MASTER_RELS) },
      { name: "ppt/slideLayouts/slideLayout1.xml", bytes: enc(SLIDE_LAYOUT_XML) },
      { name: "ppt/slideLayouts/_rels/slideLayout1.xml.rels", bytes: enc(SLIDE_LAYOUT_RELS) },
    ].concat(files);

    return window.__DPE_buildZip(
      parts,
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    );
  }

  window.__DPE_buildDocx = buildDocx;
  window.__DPE_buildPptx = buildPptx;
})();
