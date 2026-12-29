// A single-stroke alphabet drawn for this project, so names look like sparkler writing.
// Units: height 100, y down. Any other character falls back to the phone's own font.

const G = {
  A: [64, 'M0 100L32 0L64 100M12 64L52 64'],
  B: [62, 'M0 0L0 100L34 100C52 100 62 90 62 74C62 58 52 48 34 48L0 48M34 48C48 48 57 39 57 24C57 9 48 0 34 0L0 0'],
  C: [62, 'M62 20C56 7 46 0 33 0C12 0 0 18 0 50C0 82 12 100 33 100C46 100 56 93 62 80'],
  D: [62, 'M0 0L0 100L26 100C50 100 62 82 62 50C62 18 50 0 26 0L0 0'],
  E: [52, 'M52 0L0 0L0 100L52 100M0 48L43 48'],
  F: [52, 'M52 0L0 0L0 100M0 48L43 48'],
  G: [64, 'M62 20C56 7 46 0 33 0C12 0 0 18 0 50C0 82 12 100 33 100C53 100 64 88 64 68L64 54L38 54'],
  H: [60, 'M0 0L0 100M60 0L60 100M0 48L60 48'],
  I: [0, 'M0 0L0 100'],
  J: [44, 'M44 0L44 72C44 90 36 100 22 100C9 100 0 92 0 78'],
  K: [60, 'M0 0L0 100M57 0L0 58M20 38L60 100'],
  L: [50, 'M0 0L0 100L50 100'],
  M: [76, 'M0 100L0 0L38 62L76 0L76 100'],
  N: [62, 'M0 100L0 0L62 100L62 0'],
  O: [66, 'M33 0C12 0 0 18 0 50C0 82 12 100 33 100C54 100 66 82 66 50C66 18 54 0 33 0'],
  P: [60, 'M0 100L0 0L32 0C50 0 60 10 60 28C60 46 50 56 32 56L0 56'],
  Q: [68, 'M33 0C12 0 0 18 0 50C0 82 12 100 33 100C54 100 66 82 66 50C66 18 54 0 33 0M42 74L70 106'],
  R: [62, 'M0 100L0 0L32 0C50 0 60 10 60 28C60 46 50 56 32 56L0 56M30 56L62 100'],
  S: [60, 'M57 18C52 6 42 0 30 0C12 0 2 10 2 25C2 40 12 45 30 49C50 53 60 60 60 75C60 91 48 100 30 100C15 100 5 93 0 80'],
  T: [64, 'M0 0L64 0M32 0L32 100'],
  U: [62, 'M0 0L0 66C0 88 12 100 31 100C50 100 62 88 62 66L62 0'],
  V: [64, 'M0 0L32 100L64 0'],
  W: [92, 'M0 0L23 100L46 18L69 100L92 0'],
  X: [60, 'M0 0L60 100M60 0L0 100'],
  Y: [62, 'M0 0L31 50L62 0M31 50L31 100'],
  Z: [60, 'M2 0L58 0L0 100L60 100'],
  0: [60, 'M30 0C11 0 0 18 0 50C0 82 11 100 30 100C49 100 60 82 60 50C60 18 49 0 30 0'],
  1: [24, 'M0 20L24 0L24 100'],
  2: [60, 'M2 26C2 10 13 0 30 0C47 0 58 10 58 26C58 40 50 50 36 64L0 100L60 100'],
  3: [60, 'M2 16C8 5 17 0 29 0C46 0 56 9 56 24C56 39 46 47 28 47C48 47 60 57 60 74C60 90 48 100 29 100C15 100 5 94 0 82'],
  4: [62, 'M46 100L46 0L0 70L62 70'],
  5: [60, 'M54 0L8 0L4 46C11 39 19 36 29 36C48 36 60 48 60 67C60 87 48 100 28 100C14 100 5 93 0 82'],
  6: [60, 'M53 10C48 3 41 0 33 0C12 0 0 20 0 54C0 84 11 100 31 100C49 100 60 88 60 69C60 50 49 39 32 39C16 39 4 49 1 62'],
  7: [58, 'M0 0L58 0L20 100'],
  8: [60, 'M30 47C14 47 5 38 5 24C5 9 14 0 30 0C46 0 55 9 55 24C55 38 46 47 30 47C11 47 0 58 0 74C0 90 11 100 30 100C49 100 60 90 60 74C60 58 49 47 30 47'],
  9: [60, 'M7 90C12 97 19 100 27 100C48 100 60 80 60 46C60 16 49 0 29 0C11 0 0 12 0 31C0 50 11 61 28 61C44 61 56 51 59 38'],
  '!': [0, 'M0 0L0 68M0 94L0 100'],
  '?': [52, 'M0 22C2 8 12 0 26 0C42 0 52 10 52 25C52 44 26 46 26 70M26 94L26 100'],
  '.': [0, 'M0 94L0 100'],
  ',': [4, 'M4 92L0 110'],
  '-': [34, 'M0 52L34 52'],
  "'": [0, 'M0 0L0 20'],
  '+': [48, 'M0 52L48 52M24 28L24 76'],
  '&': [70, 'M68 100L16 32C6 18 14 0 30 0C46 0 52 18 40 30L14 52C-6 70 4 100 30 100C50 100 62 84 66 60'],
  '/': [40, 'M0 104L40 -4'],
  ':': [0, 'M0 40L0 47M0 92L0 100'],
  ';': [4, 'M4 40L4 47M4 92L0 110'],
  '"': [16, 'M0 0L0 20M16 0L16 20'],
  '(': [18, 'M18 -6C4 14 0 32 0 50C0 68 4 86 18 106'],
  ')': [18, 'M0 -6C14 14 18 32 18 50C18 68 14 86 0 106'],
  '…': [48, 'M0 94L0 100M24 94L24 100M48 94L48 100'],
  '=': [44, 'M0 38L44 38M0 64L44 64'],
  '%': [72, 'M62 0L10 100M14 4C4 4 0 14 0 24C0 34 4 44 14 44C24 44 28 34 28 24C28 14 24 4 14 4M58 56C48 56 44 66 44 76C44 86 48 96 58 96C68 96 72 86 72 76C72 66 68 56 58 56'],
  '#': [62, 'M22 4L12 96M50 4L40 96M2 34L62 34M0 66L60 66'],
  '*': [44, 'M22 8L22 56M2 20L42 44M42 20L2 44'],
};

const SPACE = 34, GAP = 22;
const cache = new Map();

function fromPath(d) {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d);
  const len = p.getTotalLength(), n = Math.max(6, Math.round(len / 2.2)), pts = [];
  for (let i = 0; i <= n; i++) { const q = p.getPointAtLength((i / n) * len); pts.push([q.x, q.y]); }
  return { len, pts };
}

// one visible character at a time, so family or flag emoji stay whole
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('id', { granularity: 'grapheme' }) : null;
const split = (s) => (seg ? [...seg.segment(s)].map((q) => q.segment) : [...s]);

function fromFont(ch) {
  const cv = document.createElement('canvas'); cv.width = 200; cv.height = 170;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.font = '700 110px system-ui, sans-serif'; c.textBaseline = 'alphabetic'; c.textAlign = 'center';
  c.fillStyle = '#fff'; c.fillText(ch, 100, 125);
  const w = Math.min(150, Math.max(20, c.measureText(ch).width));
  const px = c.getImageData(0, 0, 200, 170).data, pts = [], cols = []; let colour = false;
  for (let y = 0; y < 170; y += 4) for (let x = 0; x < 200; x += 4) {
    const o = (y * 200 + x) * 4; if (px[o + 3] <= 120) continue;
    pts.push([x - 100 + w / 2, y - 25]); const q = [px[o], px[o + 1], px[o + 2]];
    if (Math.max(...q) - Math.min(...q) > 40) colour = true;
    cols.push(q.map((v) => Math.pow(v / 255, 2.2)));
  }
  return { w, len: pts.length * 1.5, pts: pts.length ? pts : [[0, 50]], cols: colour ? cols : null, solid: true };
}

export function glyph(ch) {
  if (cache.has(ch)) return cache.get(ch);
  const g = G[ch];
  const out = g ? { w: g[0], ...fromPath(g[1]) } : fromFont(ch);
  cache.set(ch, out);
  return out;
}

const SAME = { '’': "'", '‘': "'", '`': "'", '“': '"', '”': '"', '–': '-', '—': '-' };
export function tidy(text) {
  // É becomes E, so accented names still use the sparkler alphabet
  return split(text.toUpperCase()).map((c) => { const b = SAME[c] || c.normalize('NFD')[0]; return G[b] ? b : c; }).join('').replace(/\s+/g, ' ').trim();
}

const widthOf = (s) => split(s).reduce((a, c) => a + (c === ' ' ? SPACE : glyph(c).w + GAP), -GAP);

// The most even way to put words on L lines: the widest line as narrow as possible.
function wrap(words, wide, L) {
  const n = words.length, W = (i, j) => { let w = -GAP + SPACE * (j - i - 1); for (let k = i; k < j; k++) w += wide[k]; return j < n && words[j - 1] === '&' ? 1e9 : w; }; // never leave & at a line end
  const best = Array.from({ length: L + 1 }, () => new Float64Array(n + 1).fill(1e18)), cut = Array.from({ length: L + 1 }, () => new Int16Array(n + 1)); best[0][0] = 0;
  for (let l = 1; l <= L; l++) for (let j = l; j <= n; j++) for (let i = l - 1; i < j; i++) { const v = Math.max(best[l - 1][i], W(i, j)); if (v < best[l][j]) { best[l][j] = v; cut[l][j] = i; } }
  const lines = []; for (let l = L, j = n; l > 0; l--) { const i = cut[l][j]; lines.unshift(words.slice(i, j).join(' ')); j = i; }
  return { lines, w: best[L][n] };
}

// Break into lines so the letters get as large as the sky allows.
function fit(text, maxW, maxH, most = 9) {
  const words = text.split(' '), wide = words.map((w) => widthOf(w) + GAP); let best = null;
  for (let L = 1; L <= Math.min(words.length, most); L++) {
    const { lines, w } = wrap(words, wide, L), h = L * 100 + (L - 1) * 42, s = Math.min(maxW / Math.max(w, 40), maxH / h);
    if (!best || s > best.s * 1.02) best = { s, lines, h };
  }
  return best;
}

// Cut a wish into phrases that fit the sky one after another, with letters at least `low` high.
export function phrases(text, maxW, maxH, low, long = 46) {
  text = tidy(text); if (!text) return [];
  const w = text.split(' '), n = w.length, ok = new Map(), stop = (j) => (j === n || /[.!?…]$/.test(w[j - 1]) ? 0 : /[,;:]$/.test(w[j - 1]) ? 60 : /^(DAN|YANG|DI|KE|BUAT|UNTUK|DARI|SAMA|TAPI|BIAR|JANGAN)$/.test(w[j - 1]) ? 420 : 200);
  const good = (i, j) => { const k = i * 1000 + j; if (!ok.has(k)) { const t = w.slice(i, j).join(' '); ok.set(k, j - i === 1 || (t.length <= long && fit(t, maxW, maxH, 5).s * 100 >= low)); } return ok.get(k); };
  const cost = new Float64Array(n + 1).fill(1e18), from = new Int16Array(n + 1); cost[0] = 0;
  for (let j = 1; j <= n; j++) for (let i = j - 1; i >= 0; i--) {
    if (!good(i, j)) break;
    const len = w.slice(i, j).join(' ').length, c = cost[i] + 900 + stop(j) + Math.max(0, 18 - len) ** 2 * 3; // few phrases, cut where one would breathe
    if (c < cost[j]) { cost[j] = c; from[j] = i; }
  }
  const out = []; for (let j = n; j > 0; j = from[j]) out.unshift(w.slice(from[j], j).join(' '));
  return out;
}

export function layout(text, maxW, maxH) {
  text = tidy(text);
  if (!text) return { letters: [], scale: 0 };
  const best = fit(text, maxW, maxH); let word = 0;
  const { s, lines, h } = best, letters = [];
  lines.forEach((line, li) => {
    let x = -widthOf(line) / 2;
    const top = -h / 2 + li * 142;
    for (const ch of split(line)) {
      if (ch === ' ') { x += SPACE; word++; continue; }
      const g = glyph(ch);
      letters.push({
        ch, line: li, word, solid: g.solid, cols: g.cols, len: g.len * s,
        cx: (x + g.w / 2) * s, cy: -(top + 50) * s, w: g.w * s, h: 100 * s,
        pts: g.pts.map(([px, py]) => [(x + px) * s, -(top + py) * s]),
      });
      x += g.w + GAP;
    }
    word++;
  });
  return { letters, scale: s, lines };
}
