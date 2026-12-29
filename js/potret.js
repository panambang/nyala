// The show for one picture: rockets, the shell that opens into your faces, a wave of colour, the words, the faces once more, and gold rain.
// The same plan runs on the page (live) and in the video maker (picture and sound worked out apart from each other).
import { Show, SCALE, BEAT, BAR } from './show.js';
import { C } from './fireworks.js';
import { GAYA } from './percik.js';
import { tulisan } from './wajah.js';
import { LAGU } from './lagu.js';
import { malamTahunBaru, zonaSini } from './jam.js';

const terang = (c) => { const m = Math.max(...c); return c.map((v) => v / m); };
export const BUKA = 1.2; // seconds until the shell opens
export const LAMA = BUKA + BAR * 7 + 3.4; // the whole show
export const kotak = (W, aspek) => { const h = Math.min(51, W * 0.95 / aspek); return [0, 46.5, h * aspek, h]; };
const RONA = { emas: [1, 0.78, 0.42], asli: [1, 0.85, 0.72], rame: [0.75, 0.9, 1] };

// a film that runs to its end and back again, so it never jumps
export function bingkai(film, fps, t) {
  const n = film.length; if (n < 2) return [film[0], film[0], 0]; const L = (n - 1) * 2, q = ((t * fps) % L + L) % L, i = Math.floor(q), at = (j) => film[j % L < n ? j % L : L - (j % L)]; return [at(i), at(i + 1), q - i];
}

// what stands in the sky: "HAPPY NEW YEAR 2027" becomes a few short lines
export function barisan(teks, lebar) {
  const w = teks.toUpperCase().replace(/[^\p{L}\p{N}\s!?&'.,:+-]/gu, ' ').trim().split(/\s+/).filter(Boolean); if (!w.length) return [];
  let best = [w.join(' ')], nilai = -1; // try every way to break it in up to four lines, keep the one that can be written biggest
  for (let m = 0; m < 1 << Math.min(w.length - 1, 9); m++) { const b = [w[0]]; for (let i = 1; i < w.length; i++) (m >> (i - 1)) & 1 ? b.push(w[i]) : (b[b.length - 1] += ' ' + w[i]); if (b.length > 4) continue; const tinggi = b.map((t) => Math.min(0.42, lebar / (t.length * 0.78 + 0.2))), tot = tinggi.reduce((a, h) => a + h * 0.92, 0), k = Math.min(1, 1 / tot), v = tinggi.reduce((a, h, i) => a + (h * k) ** 0.5 * b[i].length, 0) / b.join('').length; if (v > nilai) { nilai = v; best = b; } }
  return best;
}
export const musimTahunBaru = () => { const t = malamTahunBaru(Date.now(), zonaSini()), d = (t.at - Date.now()) / 864e5; return d < 16 || d > 357 ? t.tahun - (d > 357 ? 1 : 0) : 0; }; // from mid December to a week into January

export class Potret extends Show {
  // film = grids from baca(), fps = how fast, gaya = emas | asli | rame, teks = words for the sky (may be empty)
  constructor(sky, sound, { film, fps = 12, gaya = 'emas', teks = '', musik = null, sampul = false }) {
    super(sky, sound, { pal: 'rame', musik, seed: 21 }); Object.assign(this, { film, fps, gaya, teks, sampul, aspek: film[0].aspek, p: sky.percik });
  }
  get k() { return kotak(this.sky.unitsW, this.aspek); }
  // at the sides and low, never through a face
  pinggir(t, i, size = 0.5, vol = 0.4) {
    const W = this.sky.unitsW, [, cy, w] = this.k, s = i % 2 ? 1 : -1, luang = W / 2 - w / 2 > 15, type = ['peony', 'mum', 'ring', 'crackle', 'palm', 'mum'][i % 6];
    if (luang) this.shell(t, type, s * (w / 2 + (W / 2 - w / 2) * (0.35 + 0.3 * this.R())), cy + (this.R() - 0.4) * 26, this.col(), this.col(), size + 0.35, { rise: 0.9, vol }); else this.shell(t, type, s * W * (0.24 + this.R() * 0.14), 11.5 + this.R() * 5, this.col(), this.col(), size, { rise: 0.6, vol });
  }

  plan(t0) {
    this.t0 = t0; this.ev = []; this.i = 0; this.live = true;
    const { p, sound: S } = this, [cx, cy, w, h] = this.k, W = this.sky.unitsW, B = BUKA, g = GAYA[this.gaya], awal = this.gaya === 'emas' ? GAYA.emas : GAYA.emas, rona = RONA[this.gaya], baris = barisan(this.teks, 1.15), kata = baris.length > 0;
    const asal = [[-0.2, 0.16], [0.22, 0.1], [-0.12, -0.2], [0.17, -0.16]].map(([x, y], i) => [cx + x * w, cy + y * h, [0, 0.1, 0.2, 0.28][i]]);

    if (this.sampul) this.add(0, () => { p.kosong(); p.tempatkan(this.k); p.gaya = [g, g]; p.on = true; }); // a video shows its best picture first, for the little preview in a chat, and lets it fade

    // four rockets, one shell
    asal.forEach(([x, y, d], i) => this.add(0.02 + d * 0.6, (T) => { const at = this.t0 + B + d; this.fw.rocket(x * 0.6 + (i - 1.5) * 3, x, y, at, at - T, [C.gold, C.pink, C.sky, C.lemon][i], 0.9); S.launch(T, at - T, { pan: this.pan(x), vol: 0.24, whistle: i % 2 ? 0 : 0.9 }); }));
    this.add(0.05, (T) => S.riser(T, B - 0.05, 0.2));
    this.add(B, (T) => { p.kosong(); p.tempatkan(this.k); p.gaya = [awal, awal]; Object.assign(p, { lahir: T, asal: asal.map((a) => a.slice()), on: true }); S.boom(T, { size: 1.9, vol: 0.95 }); S.crackle(T + 0.35, { vol: 0.3, long: true }); S.sizzle(T + 0.2, 4, { vol: 0.09 }); this.sky.shake(1.5, T); });
    asal.forEach(([x, y, d], i) => this.add(B + d, (T) => { this.fw.flash(x, y, [C.gold, C.pink, C.sky, C.lemon][i], 0.8, T, i ? 0.6 : 1.15); this.sky.smoke(x, y, h * 0.42, 0.2, T + 0.15); if (i) S.boom(T, { size: 0.9, pan: this.pan(x) * 1.4, vol: 0.42 }); }));
    this.fans(B, C.gold, 0.14, 0.34);

    // the music runs in whole bars from the shell to the last boom
    const lagu = musimTahunBaru() ? 'auld' : 'nyala'; if (this.musik) this.add(B, (T) => this.musik.play(lagu, { at: T, until: this.t0 + B + BAR * 7, vol: 0.95, level: (t) => { const s = t - this.t0 - B; return s < BAR * 0.9 ? 1 : 2; } }));
    this.chord(B, 'Dhi', 1, 0.1, 1800, true);

    // light on the water and the city while it hangs there
    const lampu = (a, b, c, kuat = 0.15) => { for (let s = a; s < b; s += 0.4) this.add(s, (T) => this.sky.light(cx, cy, c, kuat, T, 0.42)); };
    lampu(B + 0.6, B + BAR * 4, rona); lampu(B + BAR * 4, B + BAR * 6, kata ? [1, 0.62, 0.42] : rona, 0.17); lampu(B + BAR * 6, B + BAR * 7, rona);

    // a wave of light goes over it, and the colours of the chosen style come out
    const sapu = (t, ke, up) => { this.add(t, (T) => { p.warnai(T, ke, 1.15); S.sizzle(T, 1.5, { vol: 0.08 }); for (let i = 0; i < 9; i++) S.bell(T + i * 0.085, SCALE[up + i], { vol: 0.1, pan: -0.7 + i * 0.17, dur: 1.6 }); }, 0); this.add(t + 1.95, () => p.sampai(), 0); };
    sapu(B + BAR * 1.5, g, 5);

    // small shells on the beat, low and at the sides
    let n = 0; for (const b of [4, 6, 8, 10, 11, 12, 14]) this.pinggir(B + b * BEAT, n++);
    this.fans(B + BAR * 2, C.pink, 0.1, 0.24);

    if (kata) {
      const kt = [0, 46.5, Math.min(W * 0.93, 74), Math.min(48, W * 0.93)], T4 = B + BAR * 4 - 0.55;
      this.kataPlan = { baris, kt }; if (p.n) this.T = tulisan(baris, kt[2] / kt[3], Math.round(p.n * 0.72)); // worked out now, so nothing stutters later
      this.add(T4 - 0.75, (T) => S.riser(T, 0.75, 0.16));
      this.add(T4, (T) => { p.terbang(T, kt, { T: this.T, gaya: g, lama: 1.0 }); S.lewat(T, 1, { vol: 0.2 }); }, 0); this.add(T4 + 1.12, () => p.sampai(), 0);
      baris.forEach((_, i) => this.add(B + BAR * 4 + i * BEAT, (T) => { S.boom(T, { size: i ? 0.7 : 1.05, vol: i ? 0.4 : 0.6 }); S.bell(T, ['D5', 'F#5', 'A5', 'D6'][i], { vol: 0.2, dur: 2.6 }); this.fw.flash((i - 1) * 9, cy + 8 - i * 8, [C.gold, C.pink, C.lemon, C.coral][i], 0.5, T, 0.7); this.sky.shake(0.4, T); }));
      for (const b of [17, 18.5, 19, 20, 21, 22]) this.pinggir(B + b * BEAT, n++, 0.5, 0.36);
      this.add(B + BAR * 6 - 1.05, (T) => { p.terbang(T, this.k, { gaya: g, lama: 1.0 }); S.lewat(T, 1, { dari: 0.8, ke: -0.8, vol: 0.18 }); }, 0); this.add(B + BAR * 6 + 0.07, () => p.sampai(), 0);
    } else { sapu(B + BAR * 3.5, this.gaya === 'rame' ? GAYA.emas : GAYA.rame, 4); sapu(B + BAR * 5, g, 6); for (const b of [16, 18, 19, 20, 22]) this.pinggir(B + b * BEAT, n++, 0.5, 0.36); }
    this.add(B + BAR * 6, (T) => { S.boom(T, { size: 1.1, vol: 0.55 }); this.sky.shake(0.4, T); this.fw.flash(cx, cy, C.gold, 0.6, T, 0.8); }); this.fans(B + BAR * 6, C.sky, 0.12, 0.3);
    this.add(B + BAR * 7 - 1.5, (T) => S.riser(T, 1.45, 0.24));

    // the last word: everything lets go
    const Z = B + BAR * 7;
    this.add(Z, (T) => { p.jatuh = T; S.boom(T, { size: 2, vol: 0.95 }); S.crackle(T + 0.5, { vol: 0.36, long: true }); S.sizzle(T + 0.2, 3.2, { vol: 0.2 }); this.sky.shake(1.6, T); this.fw.flash(cx, cy, C.gold, 1.3, T, 1.3); this.sky.smoke(cx, cy, h * 0.6, 0.45, T + 0.1); }, 0);
    this.chord(Z, 'Dhi', 1.2, 0.15, 2000, true); this.fans(Z, C.gold, 0.16, 0.4);
    for (const [x, y, d, s] of [[-0.3, 54, 0.05, 0.95], [0.3, 58, 0.16, 0.95]]) this.shell(Z + d, 'willow', this.X(x * 2), y, C.gold, C.amber, s, { quiet: true, vol: 0.5 });
    this.add(LAMA, () => { this.live = false; this.onEnd?.(); }, 0);
    this.ev.sort((a, b) => a.go - b.go); return this;
  }
  // every frame: which picture of the film, and what the show does now
  jalan(now) { const [P, Q, m] = bingkai(this.film, this.fps, now - this.t0 - BUKA); this.p.film?.(P, Q, m); this.p.kuat = this.sampul && now - this.t0 < BUKA - 0.31 ? Math.exp(-Math.max(0, now - this.t0 - 0.1) * 7) : 1; this.update(now); }
  silau(now) { const s = now - this.t0, k = (t, a, d) => (s >= t && s < t + 2 ? a * Math.exp(-(s - t) * d) : 0); return k(BUKA, 0.75, 5) + k(BUKA + BAR * 7, 0.7, 4); } // the flash that everybody sees
}
