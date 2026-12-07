// Checks the PDF wrapper: structure, cross-reference table and page sizes.
// Plain Node, no dependencies — the same way the engine's other tests run.
import { a4PagePx, imagesToPdf, pdfPageCount } from '../js/core/pdf.js';

// A 1×1 baseline JPEG, so the test needs no fixture file. The PDF reader never
// decodes it; the image bytes only have to be a real JPEG stream.
const ONE_PIXEL_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a'
  + 'HBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIy'
  + 'MjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAED'
  + 'ASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUF'
  + 'BAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0'
  + 'NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKj'
  + 'pKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QA'
  + 'HwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEE'
  + 'BSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZH'
  + 'SElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0'
  + 'tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3'
  + '+iiigD//2Q==',
  'base64',
);

let failures = 0;
function check(name, ok, detail) {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  (${detail})`}`);
}

const textOf = (bytes) => Buffer.from(bytes).toString('latin1');
const countOf = (text, needle) => text.split(needle).length - 1;

// --- one page, A4-shaped ---------------------------------------------------
const single = imagesToPdf([{ jpeg: ONE_PIXEL_JPEG, width: 600, height: 800 }], { title: 'Board (page 1)' });
const singleText = textOf(single);

check('JPEG fixture is a real JPEG', ONE_PIXEL_JPEG[0] === 0xff && ONE_PIXEL_JPEG[1] === 0xd8
  && ONE_PIXEL_JPEG[ONE_PIXEL_JPEG.length - 2] === 0xff && ONE_PIXEL_JPEG[ONE_PIXEL_JPEG.length - 1] === 0xd9);
check('starts with %PDF-1.', singleText.startsWith('%PDF-1.4'));
check('ends with %%EOF', singleText.endsWith('%%EOF\n'));
check('single page has one Page object', countOf(singleText, '/Type /Page\n') + countOf(singleText, '/Type /Page ') === 1, `found ${countOf(singleText, '/Type /Page')}`);
check('single page count is 1', pdfPageCount(single) === 1, String(pdfPageCount(single)));
check('A4-shaped render uses A4 points', singleText.includes('/MediaBox [0 0 595.276 841.89]'));
check('image data is copied verbatim', Buffer.from(single).indexOf(ONE_PIXEL_JPEG) > 0);
check('image uses DCTDecode', singleText.includes('/Filter /DCTDecode'));
check('title is escaped into Info', singleText.includes('/Title (Board \\(page 1\\))'));

// --- two pages ------------------------------------------------------------
const two = imagesToPdf([
  { jpeg: ONE_PIXEL_JPEG, width: 800, height: 600 },
  { jpeg: ONE_PIXEL_JPEG, width: 600, height: 800 },
]);
const twoText = textOf(two);

check('two pages: /Count is 2', pdfPageCount(two) === 2, String(pdfPageCount(two)));
check('two pages: two page objects', countOf(twoText, '/Type /Page ') === 2 || countOf(twoText, '/Type /Page\n') === 2, String(countOf(twoText, '/Type /Page ')));
check('two pages: two DCT streams', countOf(twoText, '/DCTDecode') === 2, String(countOf(twoText, '/DCTDecode')));
check('landscape A4 keeps landscape box', twoText.includes('/MediaBox [0 0 841.89 595.276]'));

// --- non A4 page ----------------------------------------------------------
const square = imagesToPdf([{ jpeg: ONE_PIXEL_JPEG, width: 400, height: 400 }]);
const squareText = textOf(square);
check('square page is sized to its own pixels', squareText.includes('/MediaBox [0 0 300 300]'));

// --- cross reference ------------------------------------------------------
const xrefAt = singleText.lastIndexOf('\nxref\n');
check('exactly one xref table', countOf(singleText, '\nxref\n') === 1);
check('exactly one startxref', countOf(singleText, 'startxref') === 1);

const lines = singleText.slice(xrefAt + 1).split('\n');
const trailerAt = lines.indexOf('trailer');
const sizeLine = lines[1] || '';
const [, sizeText] = sizeLine.split(' ');
const size = Number(sizeText);
const entries = lines.slice(2, trailerAt);

check('xref header names the object count', size === entries.length, `${sizeLine} vs ${entries.length} entries`);
check('free entry is first and empty', (entries[0] || '').startsWith('0000000000 65535 f'));

let offsetsOk = 0;
for (let id = 1; id < entries.length; id += 1) {
  const entry = entries[id] || '';
  const offset = Number(entry.slice(0, 10));
  const generation = entry.slice(11, 16);
  if (generation === '00000' && entry.endsWith(' n ') && singleText.startsWith(`${id} 0 obj`, offset)) {
    offsetsOk += 1;
  } else {
    console.log(`      object ${id}: entry ${JSON.stringify(entry)} at ${offset} -> ${JSON.stringify(singleText.slice(offset, offset + 9))}`);
  }
}
check('every xref offset lands on its object', offsetsOk === entries.length - 1, `${offsetsOk}/${entries.length - 1}`);

const startAt = Number(/startxref\n(\d+)/.exec(singleText)?.[1]);
check('startxref points at the table', startAt === xrefAt + 1, `${startAt} vs ${xrefAt + 1}`);

// --- helpers --------------------------------------------------------------
const px96 = a4PagePx(96);
const px192 = a4PagePx(192);
check('a4PagePx(96) is 794x1123', px96.w === 794 && px96.h === 1123, JSON.stringify(px96));
check('a4PagePx(192) doubles', px192.w === 1587 && px192.h === 2245, JSON.stringify(px192));

// --- refusals -------------------------------------------------------------
let threw = false;
try { imagesToPdf([]); } catch { threw = true; }
check('an empty page list is refused', threw);

let threwBad = false;
try { imagesToPdf([{ jpeg: new Uint8Array(0), width: 10, height: 10 }]); } catch { threwBad = true; }
check('pages without jpeg bytes are refused', threwBad);

console.log(failures ? `\n${failures} check(s) failed` : '\nAll PDF checks passed');
process.exit(failures ? 1 : 0);
