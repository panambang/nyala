// From a photo (or a live camera picture) to light: which places in the sky should shine, how much, and in which colour.
// A face is recognised by its shapes, not by how dark the room was. So every part of the picture is first brought to the same light.
// Nothing here leaves the phone: a picture goes in, a small grid of numbers comes out.
export const G = 128; // the picture is read on a small grid, this wide

const buf = new Map();
const room = (name, n, T = Float32Array) => { const b = buf.get(name); if (b && b.length >= n) return b; const a = new T(n); buf.set(name, a); return a; };

// average over a square around every point, at the same cost for any size
function rata(src, out, w, h, r) {
  const S = room('S', (w + 1) * (h + 1), Float64Array), W = w + 1; S.fill(0, 0, W);
  for (let y = 0; y < h; y++) { let row = 0; S[(y + 1) * W] = 0; for (let x = 0; x < w; x++) { row += src[y * w + x]; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + row; } }
  for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1); out[y * w + x] = (S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0]) / ((y1 - y0) * (x1 - x0)); } }
}
const halus = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const kulit = (r, g, b) => { const e = (r - g) / (r + g + b + 16), k = (g - b) / (r + g + b + 16); return halus(0.022, 0.07, e) * (1 - halus(0.38, 0.58, e)) * halus(-0.07, -0.01, k) * halus(14, 46, r); }; // could this be skin?

const kain = document.createElement('canvas'), pena = kain.getContext('2d', { willReadFrequently: true });

// sumber = image, video or canvas; potong = [x, y, w, h] in its own pixels; cermin = mirrored like a selfie; ingat = keeps the light steady from one frame to the next
// gives a grid for the graphics chip: colour and "how bright" on top, "is this a person" below it
export function baca(sumber, potong, { aspek = 0.8, cermin = false, ingat = null } = {}) {
  const w = G, h = Math.round(G / aspek), n = w * h; if (kain.width !== w || kain.height !== h) { kain.width = w; kain.height = h; }
  pena.setTransform(cermin ? -1 : 1, 0, 0, 1, cermin ? w : 0, 0); pena.imageSmoothingQuality = 'high'; pena.fillStyle = '#000'; pena.fillRect(0, 0, w, h); pena.drawImage(sumber, ...potong, 0, 0, w, h);
  const px = pena.getImageData(0, 0, w, h).data, L = room('L', n), M = room('M', n), Q = room('Q', n), V = room('V', n), B = room('B', n), K = room('K', n), KK = room('KK', n), KL = room('KL', n), H = new Uint32Array(64);
  if (ingat && ingat.cahaya < 0.24) { // in the dark a camera makes noise: mix with the picture before
    const a = 0.3 + 0.4 * halus(0.05, 0.24, ingat.cahaya), q = ingat.px && ingat.px.length === px.length ? ingat.px : (ingat.px = Float32Array.from(px)); for (let j = 0; j < q.length; j++) px[j] = q[j] = q[j] * (1 - a) + px[j] * a;
  }
  let sum = 0, ada = 0;
  for (let i = 0, j = 0; i < n; i++, j += 4) { const l = (px[j] * 0.35 + px[j + 1] * 0.52 + px[j + 2] * 0.13) / 255; L[i] = l; Q[i] = l * l; sum += l; H[Math.min(63, l * 64 | 0)]++; ada += K[i] = kulit(px[j], px[j + 1], px[j + 2]); }
  let lo = 0, hi = 63, s = 0; while (lo < 62 && (s += H[lo]) < n * 0.04) lo++; s = 0; while (hi > lo + 1 && (s += H[hi]) < n * 0.03) hi--; lo /= 64; hi = (hi + 1) / 64;
  // the same for the people alone: their faces always get the full range from shadow to light, also in front of a bright wall
  H.fill(0); let nK = 0; for (let i = 0; i < n; i++) if (K[i] > 0.5) { H[Math.min(63, L[i] * 64 | 0)]++; nK++; } let lp = 0, hp = 63; s = 0; while (lp < 62 && (s += H[lp]) < nK * 0.05) lp++; s = 0; while (hp > lp + 1 && (s += H[hp]) < nK * 0.05) hp--; lp /= 64; hp = (hp + 1) / 64; if (nK < n * 0.015) { lp = lo; hp = hi; }
  const semua = 1 - halus(0.02, 0.07, ada / n); // coloured party light: nobody looks like skin, so everything may shine
  if (ingat) { const k = ingat.lo === undefined ? 1 : 0.12; ingat.lo = lo = (ingat.lo ?? lo) * (1 - k) + lo * k; ingat.hi = hi = (ingat.hi ?? hi) * (1 - k) + hi * k; ingat.lp = lp = (ingat.lp ?? lp) * (1 - k) + lp * k; ingat.hp = hp = (ingat.hp ?? hp) * (1 - k) + hp * k; ingat.cahaya = (ingat.cahaya ?? sum / n) * (1 - k) + (sum / n) * k; }
  const span = Math.max(0.07, hi - lo), spanP = Math.max(0.06, hp - lp), sepi = 0.012 + 0.043 * Math.min(1, span / 0.35), nyata = halus(0.034, 0.075, hi - lo), R = Math.round(w * 0.15), data = new Uint8Array(n * 8); // two stacked pictures of n points, 4 bytes each
  rata(L, M, w, h, R); rata(Q, V, w, h, R); rata(L, B, w, h, 2); rata(K, KK, w, h, 3); rata(K, KL, w, h, 9); // the wide one fills in teeth, eyes and glasses
  for (let i = 0, j = 0, y = 0; y < h; y++) {
    const ty = Math.abs(y / (h - 1) * 2 - 1) ** 3.4;
    for (let x = 0; x < w; x++, i++, j += 4) {
      const l = L[i], m = M[i], sd = Math.sqrt(Math.max(0, V[i] - m * m)), lokal = 0.5 + ((l - m) / (sd + sepi)) * 0.27, tajam = (l - B[i]) * Math.min(6, 1.6 / span);
      const orang = Math.max(semua, KK[i], halus(0.34, 0.6, KL[i])), luas = ((l - lo) / span) * (1 - orang) + (0.12 + 0.88 * (l - lp) / spanP) * orang, polos = (1 - halus(0.05, 0.19, sd / Math.max(0.4, Math.min(1, span * 1.4)))) * (1 - orang); // a bare wall steps back, people come forward
      const tepi = 1 - halus(0.76, 1.02, (Math.abs(x / (w - 1) * 2 - 1) ** 3.4 + ty) ** (1 / 3.4)); // soft corners, no frame
      data[j] = px[j]; data[j + 1] = px[j + 1]; data[j + 2] = px[j + 2];
      data[j + 3] = 255 * nyata * Math.min(1, halus(0.2, 1.02, lokal * 0.56 + luas * 0.44 + tajam + orang * 0.1)) * tepi * (1 - 0.72 * polos) * halus(0.02, 0.2, luas + 0.05);
      data[n * 4 + j] = orang * 255;
    }
  }
  return { w, h, aspek, data };
}

// where are the people in this photo? The middle of everything that looks like skin, and how far it reaches
export function cariOrang(sumber, W, H) {
  const w = 64, h = Math.max(8, Math.round(64 * H / W)), c = document.createElement('canvas'); c.width = w; c.height = h; const p = c.getContext('2d', { willReadFrequently: true }); p.drawImage(sumber, 0, 0, w, h);
  const d = p.getImageData(0, 0, w, h).data, K = new Float32Array(w * h), S = new Float32Array(w * h); for (let i = 0, j = 0; i < w * h; i++, j += 4) K[i] = kulit(d[j], d[j + 1], d[j + 2]);
  rata(K, S, w, h, 2); let n = 0, x = 0, y = 0; for (let i = 0; i < w * h; i++) { const v = S[i] > 0.45 ? S[i] * (1.3 - Math.floor(i / w) / h) : 0; n += v; x += v * (i % w); y += v * Math.floor(i / w); } // faces are usually above hands
  if (n < w * h * 0.012) return null; x /= n; y /= n; let sx = 0, sy = 0; for (let i = 0; i < w * h; i++) { const v = S[i] > 0.45 ? S[i] * (1.3 - Math.floor(i / w) / h) : 0; sx += v * ((i % w) - x) ** 2; sy += v * (Math.floor(i / w) - y) ** 2; }
  let atas = 0, q = 0; for (let r = 0; r < h && q < n * 0.08; r++) { atas = r; for (let i = r * w; i < r * w + w; i++) q += S[i] > 0.45 ? S[i] * (1.3 - r / h) : 0; } // the foreheads
  return { atas: atas / h, x: (x + 0.5) / w, y: (y + 0.5) / h, sx: Math.sqrt(sx / n) / w, sy: Math.sqrt(sy / n) / h, luas: n / (w * h) };
}

// words: gives points inside the letters, spread evenly. aspek = width / height of the box they fill
export function tulisan(baris, aspek, n) {
  const c = document.createElement('canvas'), w = c.width = 420, h = c.height = Math.round(w / aspek), p = c.getContext('2d', { willReadFrequently: true }); p.fillStyle = '#fff'; p.textAlign = 'center';
  const cap = 0.72, jarak = 0.2, ukur = baris.map((t) => { p.font = '100px Slab'; return Math.min(h * 0.4, (w * 0.98 * 100) / p.measureText(t).width); }); let tot = ukur.reduce((a, s) => a + s * (cap + jarak), 0) - jarak * ukur.at(-1); const k = Math.min(1, h * 0.98 / tot); tot *= k; let y = (h - tot) / 2;
  const letak = []; for (const [i, t] of baris.entries()) { const s = ukur[i] * k; p.font = `${s}px Slab`; p.fillText(t, w / 2, y + s * cap); letak.push([y / h, (y + s * cap) / h]); y += s * (cap + jarak); }
  const d = p.getImageData(0, 0, w, h).data, out = new Float32Array(n * 2); let k2 = 0, a = 0.5, b = 0.5; // points of an even sequence, only those that fall inside a letter
  for (let i = 0; i < n * 60 && k2 < n; i++) { a = (a + 0.7548776662466927) % 1; b = (b + 0.5698402909980532) % 1; if (d[((b * h | 0) * w + (a * w | 0)) * 4 + 3] > 120) { out[k2 * 2] = a; out[k2 * 2 + 1] = b; k2++; } }
  return { titik: out.subarray(0, k2 * 2), n: k2, letak, padat: k2 };
}
