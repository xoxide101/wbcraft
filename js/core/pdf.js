// FlowCraft Core: raster pages to PDF.
//
// A PDF of a board is just a container of pictures, so the export path renders
// each page to a JPEG and this module wraps those bytes as image XObjects with
// /DCTDecode — the JPEG stream is copied, never decoded or re-compressed, so an
// A4 page costs nothing but a header and a cross-reference table.
//
// Everything is assembled as bytes: JPEG data is binary and a JS string would
// mangle 0x00, 0x25 ("%") and 0x0a, which is exactly what the parser looks for.
// Only the structural parts are ASCII; they are encoded with TextEncoder and
// concatenated with the image streams.
//
// File shape (spec ISO 32000-1 §7.5): header, indirect objects, xref table,
// trailer, startxref, %%EOF. Object numbers are fixed up front:
//   1 catalog, 2 page tree, then three objects per page (page, content, image),
//   and one info object at the end carrying the title.

const PT_PER_INCH = 72;
const MM_PER_INCH = 25.4;

// A4 in points (210 × 297 mm). PDF user space is 1/72 inch.
const A4_PT = {
  w: (210 / MM_PER_INCH) * PT_PER_INCH,
  h: (297 / MM_PER_INCH) * PT_PER_INCH,
};

// How far an image may be from A4's aspect ratio and still get an A4 page.
// 12% keeps 3:4 renders (600×800) on A4 while a square or a wide strip is
// sized to its own picture instead.
const A4_SLACK = 0.12;

const encoder = new TextEncoder();

// PDF reals only need a few decimals; trimming keeps the file readable and the
// numbers stable between runs.
const num = (value) => {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

// Text strings are an ASCII subset: backslash, parens and line breaks escape,
// everything else is left alone.
const pdfText = (value) => `(${String(value == null ? '' : value)
  .replace(/[\\()]/g, (ch) => `\\${ch}`)
  .replace(/[\r\n\t]+/g, ' ')})`;

// A sink that knows its own byte length, so xref offsets are exact as objects
// are appended. Building one Uint8Array at the end avoids Blob/stream APIs that
// differ between browsers and Node.
class ByteSink {
  constructor() {
    this.parts = [];
    this.length = 0;
  }

  put(bytes) {
    this.parts.push(bytes);
    this.length += bytes.length;
  }

  ascii(text) {
    this.put(encoder.encode(text));
  }

  finish() {
    const out = new Uint8Array(this.length);
    let at = 0;
    for (const part of this.parts) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  }
}

// The pixel size of one A4 page at a given dpi, so a caller can render pages
// that map 1:1 onto PDF points.
export function a4PagePx(dpi = 96) {
  const density = Number(dpi) > 0 ? Number(dpi) : 96;
  return {
    w: Math.round((210 / MM_PER_INCH) * density),
    h: Math.round((297 / MM_PER_INCH) * density),
  };
}

// A4 if the picture is A4-shaped (either orientation), otherwise the picture at
// its own resolution.
function pageBox(width, height, dpi) {
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  if (long > 0 && Math.abs(short / long - 210 / 297) <= A4_SLACK) {
    return width >= height ? { w: A4_PT.h, h: A4_PT.w } : { w: A4_PT.w, h: A4_PT.h };
  }
  const scale = PT_PER_INCH / dpi;
  return { w: width * scale, h: height * scale };
}

// pages: [{ jpeg: Uint8Array, width, height }] — JPEG bytes and their pixel size.
// opts:  { dpi = 96, title = '' } — dpi only matters for pages that are not A4.
export function imagesToPdf(pages, opts = {}) {
  const dpi = Number(opts.dpi) > 0 ? Number(opts.dpi) : 96;
  const list = (Array.isArray(pages) ? pages : [])
    .filter((page) => page && page.jpeg && page.jpeg.length && page.width > 0 && page.height > 0)
    .map((page) => ({
      jpeg: page.jpeg instanceof Uint8Array ? page.jpeg : new Uint8Array(page.jpeg),
      width: Math.round(page.width),
      height: Math.round(page.height),
    }));
  if (!list.length) throw new Error('imagesToPdf needs at least one page with jpeg bytes and a pixel size');

  const pageObjects = list.length * 3;
  const infoId = 3 + pageObjects; // 1 catalog + 1 pages + 3 per page
  const offsets = new Array(infoId + 1).fill(0);

  const sink = new ByteSink();
  sink.ascii('%PDF-1.4\n');
  // A comment with four high bytes marks the file as binary (spec §7.5.2), so
  // transfer tools stop treating it as text and rewriting line endings.
  sink.put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const begin = (id) => {
    offsets[id] = sink.length;
    sink.ascii(`${id} 0 obj\n`);
  };

  begin(1);
  sink.ascii('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  begin(2);
  const kids = list.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  sink.ascii(`<< /Type /Pages /Kids [${kids}] /Count ${list.length} >>\nendobj\n`);

  list.forEach((page, i) => {
    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const box = pageBox(page.width, page.height, dpi);

    begin(pageId);
    sink.ascii(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(box.w)} ${num(box.h)}]`
      + ` /Resources << /XObject << /Im0 ${imageId} 0 R >> >>`
      + ` /Contents ${contentId} 0 R >>\nendobj\n`);

    // The image is scaled to the full page by the CTM: w 0 0 h 0 0 cm.
    const content = encoder.encode(`q\n${num(box.w)} 0 0 ${num(box.h)} 0 0 cm\n/Im0 Do\nQ\n`);
    begin(contentId);
    sink.ascii(`<< /Length ${content.length} >>\nstream\n`);
    sink.put(content);
    sink.ascii('endstream\nendobj\n');

    begin(imageId);
    sink.ascii(`<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height}`
      + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode'
      + ` /Length ${page.jpeg.length} >>\nstream\n`);
    sink.put(page.jpeg);
    // A stream's data is exactly /Length bytes; the newline before endstream is
    // outside it and exists only so the keyword starts on its own line.
    sink.ascii('\nendstream\nendobj\n');
  });

  begin(infoId);
  sink.ascii(`<< /Title ${pdfText(opts.title || '')} /Producer ${pdfText('WBcraft')} >>\nendobj\n`);

  const startxref = sink.length;
  const count = infoId;
  sink.ascii('xref\n');
  sink.ascii(`0 ${count + 1}\n`);
  sink.ascii('0000000000 65535 f \n');
  for (let id = 1; id <= count; id += 1) {
    // Each entry is exactly 20 bytes: ten-digit offset, generation, in-use flag.
    sink.ascii(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  sink.ascii('trailer\n');
  sink.ascii(`<< /Size ${count + 1} /Root 1 0 R /Info ${infoId} 0 R >>\n`);
  sink.ascii('startxref\n');
  sink.ascii(`${startxref}\n`);
  sink.ascii('%%EOF\n');

  return sink.finish();
}

// A cheap count for tests and status lines: the page tree carries /Count.
export function pdfPageCount(bytes) {
  if (!bytes || !bytes.length) return 0;
  const text = new TextDecoder('latin1').decode(bytes);
  const match = /\/Type\s*\/Pages\b[\s\S]{0,400}?\/Count\s+(\d+)/.exec(text) || /\/Count\s+(\d+)/.exec(text);
  return match ? Number(match[1]) : 0;
}
