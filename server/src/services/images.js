// The sample pictures' old .svg form, drawn in code. The .webp ones are files in assets/samples.
const COLORS = [
  [63, 90, 122],
  [91, 107, 74],
  [122, 63, 79],
  [106, 90, 138],
  [138, 90, 43],
];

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
