// Finds the moving light in a dark picture and turns it into lines.
// Works on a small grid (about 90 x 160): per cell the mean colour (r, g, b) and the brightest spot (a).
// Places are in heights of the picture, with 0,0 in the middle: x to the right, y up.

export class Pelacak {
  constructor(w, h) {
    const n = w * h; Object.assign(this, { w, h, n, bg: new Float32Array(n), lebar: new Float32Array(n), tanda: new Uint8Array(n), tumpuk: new Int32Array(n), hist: new Int32Array(64), ada: false, rata: 0, penuh: 0, luas: 0, bising: 5, rataPena: 0, rataLalu: 0, kamar: false });
  }

  // px = the grid (bottom row first), dt = seconds since the last one. diam = learn lights that stand still (before the drawing starts)
  cari(px, dt, diam, sepi = false) { // sepi = nobody is drawing at this moment
    const { w, h, n, bg, lebar, tanda, tumpuk } = this; let tot = 0;
    if (!this.ada) { for (let i = 0; i < n; i++) bg[i] = px[i * 4 + 3]; this.ada = true; }
    const G = this.naikSemua(px); if (G > 1.03) for (let i = 0; i < n; i++) bg[i] = Math.min(255, bg[i] * G);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { // lamps flicker at their edge, so each one covers its neighbours too
      let m = bg[i]; if (x) m = Math.max(m, bg[i - 1]); if (x < w - 1) m = Math.max(m, bg[i + 1]); if (y) m = Math.max(m, bg[i - w]); if (y < h - 1) m = Math.max(m, bg[i + w]); lebar[i] = m;
    }
    let puncak = 0, silau = 0, S = 0, SN = 0; for (let i = 0; i < n; i++) { const d = i % w ? Math.abs(px[i * 4 + 3] - px[i * 4 - 1]) : 99; if (d < 90) { S += d; SN++; } }
    if (SN > n * 0.3) this.bising += (S / SN - this.bising) * 0.12; const B = Math.min(95, Math.max(34, this.bising * 4.6)); // a grainy picture asks for a clearer light
    let naikLuas = 0; for (let i = 0; i < n; i++) { const a = px[i * 4 + 3]; tot += a; if (a > 243) silau++; if (a - lebar[i] > 20 + B * 0.3) naikLuas++; if (a > puncak && a - lebar[i] > B) puncak = a; }
    this.rata = tot / n / 255; this.penuh = silau / n; const hasil = [], TH = Math.max(150, puncak * 0.84); let luas = 0;
    if (puncak >= 172) {
      for (let i = 0; i < n; i++) { const a = px[i * 4 + 3]; tanda[i] = a >= TH && a - lebar[i] > B ? 1 : 0; luas += tanda[i]; }
      if (luas < n * 0.34) for (let s = 0; s < n; s++) if (tanda[s]) {
        let top = 0, W = 0, X = 0, Y = 0, XX = 0, YY = 0, XY = 0, N = 0, M = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; tumpuk[top++] = s; tanda[s] = 0;
        while (top) {
          const i = tumpuk[--top], x = i % w, y = (i / w) | 0, v = px[i * 4 + 3], k = v - TH + 10; N++; if (v > M) M = v; W += k; X += x * k; Y += y * k; XX += x * x * k; YY += y * y * k; XY += x * y * k; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const a = x + dx, b = y + dy, j = b * w + a; if (a >= 0 && a < w && b >= 0 && b < h && tanda[j]) { tanda[j] = 0; tumpuk[top++] = j; } }
        }
        X /= W; Y /= W; const a = XX / W - X * X + 0.09, b = YY / W - Y * Y + 0.09, c = XY / W - X * Y, q = Math.sqrt((a - b) ** 2 / 4 + c * c), l1 = (a + b) / 2 + q, l2 = Math.max(0.05, (a + b) / 2 - q);
        if ((N === 1 && M < 228) || (N > n * 0.06 && N < 12.6 * Math.sqrt(l1 * l2) * 0.72)) continue; // a single grain of noise, or a wall that got light
        hasil.push({ p: M, x: (X + 0.5 - w / 2) / h, y: (Y + 0.5) / h - 0.5, r: (Math.sqrt(l2) * 1.9) / h, l: (Math.sqrt(l1) * 3.4) / h, n: N, w: W, c: this.warna(px, x0, x1, y0, y1) });
      }
    }
    this.luas = luas / n; hasil.sort((a, b) => b.w - a.w); // little sparks flying off a sparkler belong to the big light beside them
    const inti = []; for (const b of hasil) { if (inti.length >= 6) break; if (!inti.some((k) => k.n > b.n * 2.2 && Math.hypot(k.x - b.x, k.y - b.y) < 0.075 + k.l / 2)) inti.push(b); }
    // did the lamp of the room go on? Then much gets lighter at once, without one torch that outshines the rest: look at everything afresh
    let berat = 0; for (const b of hasil) berat += b.w; const terang = this.rataPena > 0 && this.rata > this.rataPena * 1.45 + 0.05; if (!terang) this.kamar = false; else if (sepi && this.rata - this.rataLalu > 0.1) this.kamar = true; this.rataLalu += (this.rata - this.rataLalu) * (1 - Math.exp(-dt / 0.25));
    if (!diam && sepi && naikLuas > n * 0.07 && !(hasil[0]?.p >= 250 && hasil[0].w > berat * 0.75 && !terang)) { for (let i = 0; i < n; i++) bg[i] = Math.max(bg[i], px[i * 4 + 3]); return []; }
    if (!sepi && !diam) this.rataPena = this.rataPena ? this.rataPena + (this.rata - this.rataPena) * 0.08 : this.rata; if (diam) this.rataPena = 0; if (this.kamar && sepi) inti.length = 0;
    const naik = 1 - Math.exp(-dt / (diam ? 0.6 : 1.6)), turun = 1 - Math.exp(-dt / 0.14); for (let i = 0; i < n; i++) { const d = px[i * 4 + 3] - bg[i]; bg[i] += d * (d > 0 ? naik : turun); }
    return inti;
  }

  // when the bright light goes away the phone makes the whole picture lighter: how much lighter than what we know?
  naikSemua(px) {
    const { n, bg, hist } = this; let N = 0; hist.fill(0); for (let i = 0; i < n; i++) if (bg[i] > 9 && bg[i] < 215) { hist[Math.min(63, Math.max(0, Math.round(Math.log2((px[i * 4 + 3] + 3) / (bg[i] + 3)) * 16 + 20)))]++; N++; }
    if (N < n * 0.06) return 1; let s = 0, k = 0; while (k < 63 && (s += hist[k]) < N * 0.6) k++; return Math.max(1, Math.min(3, 2 ** ((k - 20 + 0.5) / 16)));
  }

  // the light itself is burnt out to white; its colour is in the glow around it
  warna(px, x0, x1, y0, y1) {
    const { w, h } = this; let R = 0, G = 0, B = 0, S = 0; x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(w - 1, x1 + 3); y1 = Math.min(h - 1, y1 + 3);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = (y * w + x) * 4, r = px[o], g = px[o + 1], b = px[o + 2], m = Math.max(r, g, b), k = m < 24 ? 0 : (m - Math.min(r, g, b)) * m + 40; R += r * k; G += g * k; B += b * k; S += k; }
    const m = Math.max(R, G, B); if (!S || !m) return [1, 1, 1]; const c = [R / m, G / m, B / m].map((v) => v ** 2.2), jenuh = 1 - Math.min(...c); return jenuh < 0.3 ? c.map((v) => 0.75 + 0.25 * v) : c.map((v) => v ** 1.25);
  }

  // how bright the lit part of the room looks (0..1): the people, not the dark wall and not the lamps
  suasana(px) { const H = new Int32Array(64); let n = 0; for (let i = 0; i < px.length; i += 4) { const v = px[i] * 0.3 + px[i + 1] * 0.5 + px[i + 2] * 0.2; if (px[i + 3] < 232) { H[(v / 4) | 0]++; n++; } } if (n < this.n * 0.3) return 0.6; let s = 0, k = 0; while (k < 63 && (s += H[k]) < n * 0.85) k++; return (k * 4 + 2) / 255; }
}

const LANGKAH = 0.0055; // small straight pieces, each this long
const sela = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)));
// smooth curve through b and c, with a and d on either side (centripetal Catmull-Rom: no loops in sharp corners)
function lengkung(a, b, c, d, u) {
  const t1 = sela(a, b), t2 = t1 + sela(b, c), t3 = t2 + sela(c, d), t = t1 + (t2 - t1) * u, o = [];
  for (const k of ['x', 'y']) { const A1 = (a[k] * (t1 - t) + b[k] * t) / t1, A2 = (b[k] * (t2 - t) + c[k] * (t - t1)) / (t2 - t1), A3 = (c[k] * (t3 - t) + d[k] * (t - t2)) / (t3 - t2), B1 = (A1 * (t2 - t) + A2 * t) / t2, B2 = (A2 * (t3 - t) + A3 * (t - t1)) / (t3 - t1); o.push((B1 * (t2 - t) + B2 * (t - t1)) / (t2 - t1)); }
  return o;
}

// All lines of one drawing. `potong` is the drawing: small pieces in the order in which they were made.
export class Garis {
  constructor(tangan = false) { Object.assign(this, { potong: [], hidup: [], nomor: 0, awal: null, akhir: null, tangan, cerah: 0, jarak: 0, lama: 0 }); } // tangan = drawn in the air, where a light cannot be lifted between two letters

  mulai(t, x, y, r = 0.01, c = [1, 1, 1]) { const j = { id: this.nomor++, titik: [], vx: 0, vy: 0, s: 0, sah: false, dari: 0, x0: x, x1: x, y0: y, y1: y }; this.hidup.push(j); this.tambah(j, t, x, y, r, c); return j; }

  tambah(j, t, x, y, r = 0.01, c = [1, 1, 1]) {
    const T = j.titik, p = T.at(-1);
    if (p) { const d = Math.hypot(x - p.x, y - p.y), dt = Math.max(0.004, t - p.t), k = Math.min(1, 0.4 + d / 0.012); j.vx += ((x - p.x) / dt - j.vx) * 0.6; j.vy += ((y - p.y) / dt - j.vy) * 0.6; if (d < 0.0012) { p.akhir = t; return; } x = p.x + (x - p.x) * k; y = p.y + (y - p.y) * k; r = p.r + (r - p.r) * 0.3; c = p.c.map((v, i) => v + (c[i] - v) * 0.2); }
    T.push({ t, x, y, r, c, akhir: t }); j.x0 = Math.min(j.x0, x); j.x1 = Math.max(j.x1, x); j.y0 = Math.min(j.y0, y); j.y1 = Math.max(j.y1, y);
    if (!j.sah && T.length > 2 && Math.max(j.x1 - j.x0, j.y1 - j.y0) > 0.022) { j.sah = true; this.cerah = Math.max(this.cerah, j.p || 0); } // a light that does not travel is a lamp, not a pen
    if (j.sah) while (j.dari < T.length - 2) this.ruas(j, j.dari++);
  }
  ruas(j, i) {
    const T = j.titik, b = T[i], c = T[i + 1]; if (!c) return; const a = T[i - 1] || { x: 2 * b.x - c.x, y: 2 * b.y - c.y }, d = T[i + 2] || { x: 2 * c.x - b.x, y: 2 * c.y - b.y }, n = Math.max(1, Math.ceil(Math.hypot(c.x - b.x, c.y - b.y) / LANGKAH)); let q = [b.x, b.y], K = 1;
    if (this.tangan) { const D = Math.hypot(c.x - b.x, c.y - b.y), dt = Math.max(0.008, c.t - b.t); this.jarak = this.jarak * 0.985 + D; this.lama = this.lama * 0.985 + dt; const cepat = D / dt / Math.max(0.15, this.jarak / this.lama); K = Math.min(1, Math.max(0.2, 1 - (cepat - 1.3) / 0.9)); } // the quick hop to the next letter leaves a fainter line, like on real film
    for (let k = 1; k <= n; k++) { const u = k / n, p = k === n ? [c.x, c.y] : lengkung(a, b, c, d, u), l = Math.hypot(p[0] - q[0], p[1] - q[1]); j.s += l; j.k = (j.k ?? 1) + (K - (j.k ?? 1)) * 0.3; this.potong.push({ k: j.k, t: b.t + (c.t - b.t) * u, x0: q[0], y0: q[1], x1: p[0], y1: p[1], r: b.r + (c.r - b.r) * u, c: b.c, s: j.s, l, id: j.id }); q = p; }
    this.awal ??= b.t; this.akhir = c.t;
  }
  tutup(j) { if (j.sah) while (j.dari < j.titik.length - 1) this.ruas(j, j.dari++); j.mati = true; this.hidup = this.hidup.filter((k) => k !== j); }
  tutupSemua() { for (const j of [...this.hidup]) this.tutup(j); }

  // which light is which: join what was seen now to the lines that are being drawn
  ikuti(lampu, t) {
    const calon = [], bebas = new Set(lampu), lama = new Set(this.hidup);
    for (const j of this.hidup) { const p = j.titik.at(-1), dt = Math.max(0.01, t - p.akhir), v = Math.hypot(j.vx, j.vy); for (const b of lampu) { const d = Math.min(Math.hypot(b.x - p.x, b.y - p.y), Math.hypot(b.x - p.x - j.vx * dt, b.y - p.y - j.vy * dt)); let batas = 0.055 + (1.4 * v + 0.8) * dt + b.l * 0.5; if (lampu.length === 1 && this.hidup.length === 1 && dt < 0.15) batas = Math.max(batas, 0.34); if (d < batas) calon.push([d, j, b]); } }
    calon.sort((a, b) => a[0] - b[0]);
    for (const [, j, b] of calon) if (lama.has(j) && bebas.has(b)) { lama.delete(j); bebas.delete(b); j.p = Math.max(j.p || 0, b.p); this.tambah(j, t, b.x, b.y, b.r, b.c); }
    for (const j of lama) if (t - j.titik.at(-1).akhir > 0.21) this.tutup(j);
    for (const b of bebas) if (b.p >= this.cerah * 0.8) this.mulai(t, b.x, b.y, b.r, b.c).p = b.p;
  }
  get ujung() { return this.hidup.filter((j) => j.sah).map((j) => ({ ...j.titik.at(-1), v: Math.hypot(j.vx, j.vy), id: j.id })); }
}
