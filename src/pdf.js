/* Have I Been Cooked? · a small PDF writer. It knows text, lines, boxes, links and one picture, which is all a report needs.
   Positions are in points from the top left corner of an A4 page. */
const Pdf = (() => {
const W = 595.28, H = 841.89;
/* a PDF text has one byte for each letter (Windows-1252). A letter it doesn't have becomes a question mark */
const HIGH = '\u20ac \u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152 \u017d  \u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153 \u017e\u0178';
const byte = (ch) => { const n = ch.codePointAt(0); if ((n > 31 && n < 127) || (n > 159 && n < 256)) return n; const i = ch === ' ' ? -1 : HIGH.indexOf(ch); return i < 0 ? 63 : 128 + i; };
const n = (x) => String(+x.toFixed(2)), rgb = (c) => [1, 3, 5].map((i) => n(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');
const raw = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)), hex = (a) => `<${a.map((b) => b.toString(16).padStart(2, '0')).join('')}>`;

function make(fonts) {
  const pages = [], keys = Object.keys(fonts); let ops, links;
  const code = (s, f) => [...String(s)].map((ch) => { const b = byte(ch); return fonts[f].widths[b - 32] ? b : 63; });
  const width = (s, f, size) => code(s, f).reduce((a, b) => a + fonts[f].widths[b - 32], 0) * size / 1000;
  /** cuts a text into lines. A word that is longer than a line is cut too */
  function wrap(s, f, size, max) {
    const out = []; let line = '';
    for (let word of String(s).split(/\s+/).filter(Boolean)) {
      if (line && width(`${line} ${word}`, f, size) <= max) { line += ` ${word}`; continue; }
      if (line) out.push(line);
      while (width(word, f, size) > max) { const all = [...word]; let k = 1; while (k < all.length && width(all.slice(0, k + 1).join(''), f, size) <= max) k++; out.push(all.slice(0, k).join('')); word = all.slice(k).join(''); }
      line = word;
    }
    return line ? [...out, line] : out;
  }
  const page = () => { ops = []; links = []; pages.push({ ops, links }); };
  const at = (i) => { ({ ops, links } = pages[i]); };
  const text = (x, y, s, f, size, colour) => ops.push(`BT /${f} ${n(size)} Tf ${rgb(colour)} rg ${n(x)} ${n(H - y)} Td ${hex(code(s, f))} Tj ET`);
  const line = (x, y, x2, colour, w = 0.7) => ops.push(`${rgb(colour)} RG ${n(w)} w ${n(x)} ${n(H - y)} m ${n(x2)} ${n(H - y)} l S`);
  function box(x, y, w, h, colour, r = 0) {
    const k = r * 0.4477, b = H - y - h, t = H - y, p = (...a) => a.map(n).join(' ');
    ops.push(`${rgb(colour)} rg ${p(x + r, b)} m ${p(x + w - r, b)} l ${p(x + w - k, b, x + w, b + k, x + w, b + r)} c ${p(x + w, t - r)} l ${p(x + w, t - k, x + w - k, t, x + w - r, t)} c ${p(x + r, t)} l ${p(x + k, t, x, t - k, x, t - r)} c ${p(x, b + r)} l ${p(x, b + k, x + k, b, x + r, b)} c f`);
  }
  const picture = (x, y, w, h) => ops.push(`q ${n(w)} 0 0 ${n(h)} ${n(x)} ${n(H - y - h)} cm /pic Do Q`);
  const link = (x, y, w, h, url) => links.push(`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${[x, H - y - h, x + w, H - y].map(n).join(' ')}]/A<</S/URI/URI ${hex([...raw(encodeURI(url))])}>>>>`);
  /** jpeg: { bytes, w, h } or null -> the file as bytes */
  function save(title, jpeg) {
    const parts = [], start = []; let size = 0;
    const put = (x) => { const b = typeof x === 'string' ? raw(x) : x; parts.push(b); size += b.length; };
    const obj = (body, stream) => { start.push(size); put(`${start.length} 0 obj\n${stream ? body.replace('>>', `/Length ${stream.length}>>`) : body}\n`); if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); return start.length; };
    const first = 3 + keys.length * 3 + (jpeg ? 1 : 0) + 1; // the number of the first page
    put('%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n');
    obj('<</Type/Catalog/Pages 2 0 R/Lang(en-GB)/ViewerPreferences<</DisplayDocTitle true>>>>');
    obj(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}]/MediaBox[0 0 ${W} ${H}]>>`);
    const ref = keys.map((k, i) => {
      const f = fonts[k], name = `HIBCAA+Report-${k}`, file = raw(atob(f.file)), id = 3 + i * 3;
      obj(`<</Type/Font/Subtype/TrueType/BaseFont/${name}/Encoding/WinAnsiEncoding/FirstChar 32/LastChar 255/Widths[${f.widths.join(' ')}]/FontDescriptor ${id + 1} 0 R>>`);
      obj(`<</Type/FontDescriptor/FontName/${name}/Flags 32/FontBBox[${f.box.join(' ')}]/ItalicAngle 0/Ascent ${f.up}/Descent ${f.down}/CapHeight 700/StemV 90/FontFile2 ${id + 2} 0 R>>`);
      obj(`<</Length1 ${file.length}>>`, file); return `/${k} ${id} 0 R`;
    }).join('');
    const pic = jpeg ? `/XObject<</pic ${obj(`<</Type/XObject/Subtype/Image/Width ${jpeg.w}/Height ${jpeg.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode>>`, jpeg.bytes)} 0 R>>` : '';
    const info = obj(`<</Title ${hex(code(title, 'text'))}/Creator(Have I Been Cooked?)>>`);
    pages.forEach((p, i) => { obj(`<</Type/Page/Parent 2 0 R/Resources<</Font<<${ref}>>${pic}>>/Annots[${p.links.join('')}]/Contents ${first + i * 2 + 1} 0 R>>`); obj('<<>>', raw(p.ops.join('\n'))); });
    const from = size;
    put(`xref\n0 ${start.length + 1}\n0000000000 65535 f \n${start.map((s) => `${String(s).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${start.length + 1}/Root 1 0 R/Info ${info} 0 R>>\nstartxref\n${from}\n%%EOF\n`);
    const out = new Uint8Array(size); let i = 0; for (const b of parts) { out.set(b, i); i += b.length; } return out;
  }
  page();
  return { width, wrap, page, at, text, line, box, picture, link, save, count: () => pages.length };
}
return { make, W, H };
})();
if (typeof module !== 'undefined') module.exports = Pdf;
