// Illustrations generated in code (no photos of real people): the seed's preview PNGs and the public sample SVGs.
import zlib from 'node:zlib';

const COLORS = [
  [63, 90, 122],
  [91, 107, 74],
  [122, 63, 79],
  [106, 90, 138],
  [138, 90, 43],
];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

// A 160×120 landscape: sky colour, a darker hill, a light sun. i picks the colour.
export function previewPng(i) {
  const w = 160,
    h = 120,
    [r, g, b] = COLORS[i % COLORS.length];
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = Buffer.alloc(1 + w * 3);
    for (let x = 0; x < w; x++) {
      const hill = y > 80 - 30 * Math.sin((x / w) * Math.PI);
      const sun = (x - 120) ** 2 + (y - 30) ** 2 < 15 ** 2;
      const px = sun ? [244, 233, 216] : hill ? [31, 26, 23] : [r, g, b];
      px.forEach((v, k) => {
        row[1 + x * 3 + k] = v;
      });
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const esc = (s) => s.replace(/[<&>"]/g, '');
export function sampleSvg(title, i) {
  const [r, g, b] = COLORS[(i + 4) % COLORS.length];
  const t = esc(title);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" role="img"><title>${t}</title>` +
    `<rect width="600" height="400" fill="rgb(${r},${g},${b})"/><circle cx="470" cy="110" r="60" fill="#f4e9d8" opacity=".35"/>` +
    '<path d="M180 190 L300 140 L420 190 L300 240 Z" fill="#1f1a17"/><rect x="250" y="215" width="100" height="45" fill="#1f1a17"/>' +
    '<path d="M420 190 L420 260" stroke="#e7c27d" stroke-width="6"/>' +
    `<text x="300" y="340" font-family="'Palatino Linotype', 'Noto Serif', 'Times New Roman', serif" font-size="28" fill="#fffaf2" text-anchor="middle">${t}</text></svg>`
  );
}
