// The countdown and the party at midnight. Everything hangs on one number: seconds since 00.00 (before that it is negative).
// Phones that know the same time play the same party, without being connected. In a row, every phone shows its own part of one wide sky.
import { Show, SCALE, BEAT, BAR } from './show.js';
import { C } from './fireworks.js';
import { rng, KIND } from './gl.js';
import { buzz } from './audio.js';
import { Musik, LAGU } from './lagu.js';

const nada = () => ({ stop() {}, level() {} });
const BISU = new Proxy({ t: -1e5 }, { get: (o, k) => (k in o ? o[k] : nada) }); // for catching up without noise
const terang = (c) => { const m = Math.max(...c); return c.map((v) => v / m); };

export const LAMA = 47;    // seconds from 00.00 to the end of the show
export const MULAI = -10;  // the big ten
const AULD = { mulai: 1.2, akhir: 38.4, level: (s) => (s < 9.6 || s > 26.3 ? 2 : 1) }; // the song: when it starts, its last word, and when everybody joins in
const PUTAR = 24;          // afterwards the party goes on in rounds of this long

// Bells and flutes are computed the first time they sound, and that takes a moment. So while there is time, play every note
// of the show once without sound: small jobs, to be run one by one. Then nothing stutters at midnight.
export function siapkanBunyi(sound, lagu) { // lagu = also the song of the countdown
  const kerja = [], bisu = sound.gain(0); bisu.connect(sound.sum);
  const diam = (fn) => kerja.push((now) => { const d = sound.direct; sound.direct = bisu; try { fn(now + 0.03); } finally { sound.direct = d; } });
  for (const n of SCALE) for (const dur of [1.6, 3.4]) diam((t) => sound.bell(t, n, { vol: 0.001, dur }));
  if (lagu) {
    const m = new Musik(sound), q = LAGU.auld.q / 4; m.play('auld', { at: AULD.mulai, until: AULD.akhir }); m.bus.gain.value = 0;
    for (let i = 0; i < m.steps; i++) if (i % 4 === 0 || m.grid.has(i)) kerja.push((now) => { m.level = AULD.level(AULD.mulai + i * q); m.step(i, now + 0.03); });
    kerja.push(() => m.stop());
  }
  return kerja;
}

export class Pesta extends Show {
  constructor(sky, sound, { n = 1, k = 0, tahun = 2027, musik = null, terus = false } = {}) {
    super(sky, sound, { pal: 'rame', musik, seed: 11 + k });
    Object.assign(this, { n, k, tahun: String(tahun), terus, putaran: 0, urut: false, W: sky.unitsW });
    this.P = rng(2027 + n * 7); // choices that must be the same on every phone
    this.lagu = musik && k === 0; // in a row only the first phone plays the tune, or it would sound like an echo
    this.hitung(); this.pukul0(); this.live = true;
  }

  // ---- planning on the true clock ----
  add(t, fn, lead = 0.3) { this.ev.push({ t, go: t - lead, fn }); this.urut = false; }
  update(now, s) {
    const z = now - s; if (this.t0 === undefined || Math.abs(z - this.t0) > 0.1) this.t0 = z; else this.t0 += (z - this.t0) * 0.03;
    if (this.terus && s > LAMA - 3) { const r = Math.floor((s - LAMA + 3) / PUTAR); this.putaran = Math.max(this.putaran, r - 1); while (this.putaran <= r) this.lanjut(this.putaran++); } // whoever comes in later joins the round that is on
    if (!this.urut) { this.ev = this.ev.slice(this.i).sort((a, b) => a.go - b.go); this.i = 0; this.urut = true; }
    while (this.i < this.ev.length && this.ev[this.i].go <= s) {
      const e = this.ev[this.i++], late = s - e.t;
      if (late < 0.3) e.fn(this.t0 + e.t);
      else if (late < 10) { const S = this.sound; this.sound = BISU; this.telat = true; try { e.fn(this.t0 + e.t); } finally { this.sound = S; this.telat = false; } } // came in halfway: show what still hangs there
    }
  }

  // ---- one sky over n phones: u = 0 is the middle of the first phone, 1 the middle of the second ----
  lx(u) { return (u - this.k) * this.W; }
  acak(a, b) { return a + this.P() * (b - a); }
  warna(list = this.pal.mix) { return C[list[Math.floor(this.P() * list.length)]]; }
  get tegak() { return this.n > 1 || this.W < 80; }

  tembak(t, type, u, y, a, b, size = 1, opt = {}) {
    const x = this.lx(u), far = Math.abs(x) - this.W / 2;
    if (far > this.reach * size * 1.1) { if (far < this.W * 0.9) this.add(t, (T) => this.sky.light(x, y, terang(a), 0.5 * size, T, 0.5)); return; } // only its glow comes over
    this.shell(t, type, x, y, a, b, size, { ...opt, vol: (opt.vol ?? 1) * (far > 0 ? 0.4 : 1) });
  }

  // a ball of fire that crosses all the phones
  komet(t, u0, u1, dur, y, col, b = C.gold) { this.add(t, (T) => this.terbang(T, u0, u1, dur, y, col, b), 0.5); }
  terbang(T, u0, u1, dur, y, col, b = C.gold) {
    const W = this.W, arah = Math.sign(u1 - u0), v = ((u1 - u0) * W) / dur, masuk = Math.max(0, ((this.k - arah * 0.62 - u0) / (u1 - u0)) * dur), keluar = Math.min(dur, ((this.k + arah * 0.62 - u0) / (u1 - u0)) * dur); if (keluar <= masuk) return;
    const t = T + masuk, d = keluar - masuk, x0 = this.lx(u0) + v * masuk, fw = this.fw, hop = (q) => Math.sin(((masuk + q * d) / dur) * this.n * 6.283) * 1.4;
    this.sky.parts.spawn(1, t + d, (i, set) => set([x0, y + hop(0), 0], t, [v, 0, 0], d * 2.4, col.map((q) => q * 5 + 1.2), 0.004, col, 0, 0.95, 0.2, KIND.STAR, 0.5, [0, 0, 0, 0]));
    this.sky.parts.spawn(150 * fw.quality, t + d + 1.7, (i, set) => { const q = i / (150 * fw.quality); set([x0 + v * d * q, y + hop(q) * 0.3 + fw.r(-0.3, 0.3), 0], t + q * d, [v * fw.r(0.02, 0.22), fw.r(-4, 3), fw.r(-1, 1)], fw.r(0.4, 1.5), b.map((c) => c * 1.9 + 0.1), 1.7, [0.9, 0.3, 0.08], 5, fw.r(0.13, 0.26), 0.14, KIND.STAR, this.R(), [0.8, 0, 0, 0.6]); });
    for (let q = 0.05; q < 1; q += 0.12) this.sky.light(x0 + v * d * q, y, terang(b), 0.34, t + q * d, 0.13);
    this.sound.lewat(t - 0.05, d + 0.25, { dari: -0.9 * arah, ke: 0.9 * arah, vol: 0.2 });
  }

  // one round shock wave, thin, so a number inside it stays easy to read
  cincin(x, y, T, col, reach, n = 84) {
    const v = reach * 1.75; this.fw.stars(x, y, T, { colA: col, colB: col, all: true, n, speed: v, drag: 1.6, grav: 1.4, life: 1.25, size: 0.27, trail: 0.12, bright: 1.9, jit: 0.012, shape: (i) => [Math.cos((i / n) * 6.2832), Math.sin((i / n) * 6.2832), 0] });
    this.fw.flash(x, y, col, 0.9, T, 0.8); this.sky.smoke(x, y, reach, 0.3, T + 0.1);
  }

  // big signs over the phones: one word per phone, or the digits of the year spread out evenly
  tanda(t, until, a, b, { gap = 0.12, vol = 1 } = {}) {
    const { n, W, tahun: th } = this, out = [], cy = 47;
    if (n === 1) { const p = this.fw.plan(this.tegak ? `${th.slice(0, 2)} ${th.slice(2)}` : th, { cy: this.tegak ? 45 : 48, maxH: this.tegak ? 53 : 40, maxW: Math.min(W * 0.84, 120) }); p.letters.forEach((L, i) => out.push([p, i])); }
    else {
      const u = n === 2 ? [-0.25, 0.25, 0.75, 1.25] : n === 3 ? [0.175, 0.725, 1.275, 1.825] : [...th].map((_, i) => i + (n - (n === 5 ? 5 : 4)) / 2), ch = n === 5 ? [...th, '!'] : [...th], h = Math.min(44, (W * (n < 4 ? 0.39 : 0.74)) / 0.6); if (n === 5) u.push(4);
      ch.forEach((c, i) => out.push([this.fw.plan(c, { cx: this.lx(u[i]), cy, maxH: h, maxW: W }), 0]));
    }
    out.forEach(([p, i], j) => { const L = p.letters[i]; if (Math.abs(L.x) > W * 0.8) return;
      this.add(t + j * gap, (T) => {
        this.fw.letter(p, i, T - 0.08, this.t0 + until, a, b, { fall: 2.4 }); this.cincin(L.x, L.y, T, b, L.h * (this.n > 1 ? 0.8 : 0.62));
        this.sound.boom(T, { size: 1.15, pan: this.pan(L.x), vol: 0.66 * vol }); this.sound.bell(T, ['D5', 'F#5', 'A5', 'D6', 'F#6'][j], { vol: 0.32, dur: 3.4 }); this.getar([30, 20, 60], T);
      }); });
    this.add(until, (T) => this.sound.sizzle(T, 2.4, { vol: 0.17 }));
  }
  getar(p, T) { if (!this.telat) setTimeout(() => buzz(p), Math.max(0, (T - this.sound.t) * 1000)); }

  kata(t, until, a, b) {
    const { n, W, tahun: th } = this, cell = [['SELAMAT TAHUN BARU'], ['SELAMAT', 'TAHUN BARU'], ['SELAMAT', 'TAHUN', 'BARU'], ['SELAMAT', 'TAHUN', 'BARU', th], ['HORE', 'SELAMAT', 'TAHUN', 'BARU', th], ['HORE', 'SELAMAT', 'TAHUN', 'BARU', th, 'HORE']][n - 1], maxW = Math.min(W * 0.88, 130), rata = n > 2 ? this.fw.plan('SELAMAT', { maxW, maxH: 46 }).scale * 100 : this.tegak ? 46 : 38; let w = 0; // one height for all phones, like a banner
    cell.forEach((txt, c) => {
      const p = this.fw.plan(txt, { cy: 48, maxH: rata, maxW }), words = []; p.letters.forEach((L, i) => (words[L.word] ||= []).push(i));
      for (const ids of words) { const at = t + w++ * BEAT; if (c !== this.k) continue; const A = p.letters[ids[0]], Z = p.letters[ids.at(-1)], x = (A.x + Z.x) / 2, y = A.y;
        this.add(at - 0.8, (T) => { this.fw.rocket(x * 0.4, x, y, T + 0.8, 0.8, a, 0.7); this.sound.launch(T, 0.75, { vol: 0.2 }); });
        this.add(at, (T) => { for (const i of ids) this.fw.letter(p, i, T, this.t0 + until, a, b, { from: [x, y], calm: true, fall: 1.4 }); this.fw.flash(x, y, b, 0.5, T, 0.5); this.sky.smoke(x, y, 14, 0.2, T + 0.2); this.sound.boom(T, { size: 0.7, vol: 0.5 }); this.sound.bell(T, SCALE[4 + w], { vol: 0.24, dur: 2.6 }); }); }
    });
    for (let s = 0.3; s < until - t; s += 0.6) this.add(t + s, (T) => this.sky.light(0, 48, terang(b), 0.14, T, 0.5));
  }

  // ---- the last minute ----
  hitung() {
    const { n, k } = this;
    for (let s = -60; s < MULAI; s++) { // a heart that beats faster to the end
      const q = (s + 60) / 50; this.add(s, (T) => { this.sound.tick(T, s % 2 ? 1500 : 1900, 0.07 + q * 0.07); this.sound.thump(T, 0.16 + q * 0.2, 58 + q * 14); if (q > 0.5) this.sound.thump(T + 0.5, 0.1 + q * 0.12, 58 + q * 14); });
      if (s % 10 === 0) { this.chord(s, ['G', 'A', 'Bm', 'G', 'A'][(s + 60) / 10], 10 / BAR, 0.07 + q * 0.05, 700 + q * 900, true); if (n > 1) this.komet(s, -0.7, n - 0.3, 0.55 * n + 0.3, 63, C.gold); }
      if (s % 5 === 0 && s > -56) for (let c = 0; c < n; c++) { const a = this.warna(), side = this.P() > 0.5 ? 1 : -1, x = this.lx(c); if (c === k) this.add(s, (T) => { this.fw.fan(x + side * Math.min(this.W * 0.36, 40), T, a, { lean: -side * 0.1, spread: 0.6, n: 7, speed: 30 + q * 8 }); this.sound.launch(T, 0.6, { vol: 0.2 + q * 0.12 }); }); }
    }
    // ten to one: in a row the number jumps from phone to phone, the last three are for everybody
    for (let c = 10; c > 0; c--) {
      const j = 10 - c, q = j / 9, span = 2 * Math.max(1, n - 1), m = j % span, di = n === 1 || c <= 3 ? -1 : m < n ? m : span - m, mine = di < 0 || di === k, a = C[['gold', 'gold', 'amber', 'amber', 'coral', 'coral', 'red', 'red', 'pink', 'silver'][j]];
      this.add(-c, (T) => {
        if (mine) {
          const p = this.fw.plan(String(c), { cy: 46, maxH: 36 + q * 9, maxW: Math.min(this.W * 0.8, 80) }); p.letters.forEach((_, i) => this.fw.letter(p, i, T - 0.1, T + 0.82, C.silver, a, { from: [0, 46], fall: 0.55 }));
          this.cincin(0, 46, T, a, Math.min(this.W * 0.56, 27 + q * 9)); this.sky.shake(0.25 + q * 0.7, T); this.getar(c > 3 ? 22 : [40, 30, 40], T);
          this.sound.boom(T, { size: 0.7 + q * 0.45, vol: 0.5 + q * 0.2 });
        } else { this.sky.light((di - k) * this.W, 46, terang(a), 0.9, T, 0.4); this.fw.fan(0, T, a, { n: 7, spread: 0.7, speed: 24 + j * 2 }); } // the others answer with a fountain
        const up = SCALE[Math.min(15, 2 + j)]; this.sound.bell(T, up, { vol: 0.2 + q * 0.12, dur: 1.6 }); this.sound.bell(T, SCALE[Math.max(0, j - 3)], { vol: 0.14, dur: 1.4 }); this.sound.thump(T, 0.4 + q * 0.2, 64); this.sound.thump(T + 0.5, 0.2 + q * 0.12, 64);
      });
      if (c <= 5) this.add(-c + 0.5, (T) => { const x = Math.min(this.W * 0.4, 46); this.fw.fan(-x, T, a, { n: 5, spread: 0.4, speed: 32 + j * 1.6, lean: 0.06 }); this.fw.fan(x, T, a, { n: 5, spread: 0.4, speed: 32 + j * 1.6, lean: -0.06 }); });
    }
    this.chord(-10, 'A', 10 / BAR, 0.11, 1500, true); this.add(-3.2, (T) => this.sound.riser(T, 3.1, 0.3));
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) this.add(-1.25 + i * 0.05, (T) => { const x = (s * this.W * (0.12 + i * 0.13)); this.fw.rocket(x * 0.8, x, 58 - i * 7, T + 1.25 - i * 0.05, 1.2, C.gold, 0.9); this.sound.launch(T, 1.15, { pan: s * 0.5, vol: 0.2, whistle: i ? 0 : 0.8 }); });
  }

  // ---- 00.00 ----
  pukul0() {
    const { n } = this, semua = [...Array(n).keys()];
    // the moment itself: everything at once
    this.add(0, (T) => { this.sound.boom(T, { size: 2.1, vol: 1 }); this.sound.boom(T + 0.06, { size: 1.4, pan: -0.5, vol: 0.6 }); this.sound.boom(T + 0.11, { size: 1.3, pan: 0.5, vol: 0.6 }); this.sky.shake(2.2, T); this.sound.crackle(T + 0.7, { vol: 0.4, long: true }); this.sound.sizzle(T + 0.3, 6, { vol: 0.12 }); this.getar([140, 40, 80, 40, 160], T); });
    for (const c of semua) for (const [dx, y, type, sz] of [[-0.33, 66, 'mum', 1], [0.35, 64, 'mum', 1], [-0.36, 28, 'peony', 0.9], [0.36, 27, 'peony', 0.9]]) this.tembak(0.02 + Math.abs(dx) * 0.1, type, c + dx, y, this.warna(), this.warna(), sz, { quiet: true, vol: 0.35 });
    this.tanda(0.04, 9.4, C.silver, C.gold, { gap: n > 1 ? 0.16 : 0.1 });
    this.chord(0, 'Dhi', 1.2, 0.17, 2400, true);
    for (let i = 0; i < 7; i++) this.fans(i * BEAT * 2, this.warna(), 0.13 * ((i % 3) - 1), 0.34);
    for (let i = 0; i < 9; i++) for (const c of semua) { const s = (i + c) % 2 ? 1 : -1; this.tembak(1.8 + i * 0.8 + c * 0.1, ['willow', 'crackle', 'mum'][i % 3], c + s * this.acak(0.2, 0.42), this.acak(15, 21), this.warna(), C.gold, 0.55, { rise: 0.7, vol: 0.5 }); }
    if (this.lagu) this.add(AULD.mulai, (T) => this.musik.play('auld', { at: T, until: this.t0 + AULD.akhir, vol: 1.05, level: (t) => AULD.level(t - this.t0) }));

    // the wish
    this.kata(10.8, 16.2, C.lemon, C.pink);
    this.add(16.2, (T) => this.sound.sizzle(T, 1.6, { vol: 0.1 }));
    for (let i = 0; i < 9; i++) for (const c of semua) this.tembak(11 + i * 0.6, ['peony', 'willow', 'mum'][i % 3], c + ((i + c) % 2 ? 1 : -1) * this.acak(0.05, 0.4), this.acak(13, 20), this.warna(), this.warna(), 0.42, { quiet: true, vol: 0.35 });

    // waves that roll over the whole row, and the fireballs
    const m = n === 1 ? 6 : n * 3, jalan = 1.7;
    [['mum', 1, 'gold', 'lemon'], ['peony', -1, 'red', 'pink'], ['ring', 1, 'sky', 'silver'], ['palm', -1, 'gold', 'coral']].forEach(([type, arah, a, b], w) => {
      for (let i = 0; i < m; i++) { const q = i / (m - 1), u = -0.42 + (arah > 0 ? q : 1 - q) * (n - 0.16); this.tembak(16.8 + w * BAR + q * jalan, type, u, 40 + 16 * Math.sin(q * 3.1416) + (i % 2) * 6, C[a], C[b], 0.74, { rise: 0.8, vol: 0.7, quiet: i % 2 === 1 }); }
    });
    for (const [t, arah, y, a] of [[19.0, 1, 63, C.pink], [21.4, -1, 58, C.sky], [23.8, 1, 66, C.lime], [24.4, -1, 54, C.gold]]) this.komet(t, arah > 0 ? -0.7 : n - 0.3, arah > 0 ? n - 0.3 : -0.7, 0.42 * n + 0.8, y, a);

    // the end: more and more, wider and higher
    this.add(25.2, (T) => this.sound.riser(T, 1.2, 0.2));
    const jenis = ['mum', 'peony', 'cross', 'ring', 'crackle', 'palm', 'mum', 'heart', 'peony', 'strobe', 'mum', 'crackle', 'palm', 'ring', 'peony', 'willow'], spot = [-0.3, 0.27, 0.02, -0.16, 0.35, -0.36, 0.14, -0.04];
    for (let i = 0; i < 32; i++) for (const c of semua) { const dx = spot[(i + c * 3) % 8] * this.acak(0.8, 1.2), y = 34 + ((i * 37 + c * 11) % 31) + this.acak(0, 4), a = this.warna(), b = this.warna(); if (n > 3 && (i + c) % 3 === 2) continue; this.tembak(26.4 + i * BEAT / 2, jenis[(i + c * 5) % 16], c + dx, y, a, b, 0.72 + (i / 32) * 0.42, { rise: 0.85, vol: i % 2 ? 0.55 : 0.8, quiet: i % 3 === 2 }); }
    for (let i = 0; i < 8; i++) this.fans(26.4 + i * BEAT * 2, this.warna(), 0.1 * ((i % 3) - 1), 0.28);
    for (const c of semua) { this.tembak(36, 'kamuro', c - 0.2, 54, C.gold, C.amber, 1.05, { rise: 1.1 }); this.tembak(36.6, 'kamuro', c + 0.22, 58, C.gold, C.amber, 1.1, { rise: 1.1 }); this.tembak(37.5, 'kamuro', c, 50, C.gold, C.lemon, 1.5, { rise: 1.4, vol: 1.2 }); }
    this.tanda(38.4, 45, C.gold, C.pink, { gap: 0.15 }); this.chord(38.4, 'Dhi', 3, 0.16, 1900, true); this.fans(38.4, C.gold, 0.16, 0.5);
    if (n > 1 || !this.tegak) for (const c of semua) this.tembak(39.4, 'heart', c, 13.5, C.red, C.pink, 0.5, { quiet: true, vol: 0.5 });
  }

  // ---- after midnight: the party goes on, round after round ----
  lanjut(putar) {
    this.P = rng(2027 + putar * 97 + this.n); const { n } = this, t = LAMA + putar * PUTAR, semua = [...Array(n).keys()], jenis = ['mum', 'peony', 'willow', 'ring', 'palm', 'heart', 'crackle', 'cross'];
    this.komet(t + 0.6, putar % 2 ? n - 0.3 : -0.7, putar % 2 ? -0.7 : n - 0.3, 0.45 * n + 0.8, this.acak(52, 66), this.warna());
    for (let i = 0; i < 9; i++) for (const c of semua) this.tembak(t + 1.5 + i * 1.15 + this.P() * 0.4 + c * 0.12, jenis[Math.floor(this.P() * 8)], c + this.acak(-0.34, 0.34), this.acak(38, 66), this.warna(), this.warna(), this.acak(0.7, 1.05), { vol: 0.8 });
    this.tanda(t + 13.4, t + 20.5, this.warna(['gold', 'silver', 'lemon']), this.warna(['pink', 'sky', 'coral', 'teal']), { gap: 0.16, vol: 0.7 });
    for (const c of semua) this.tembak(t + 22.2, 'willow', c, 55, C.gold, C.amber, 1.1);
    if (this.lagu && putar % 2 === 1) this.add(t, (T) => { if (!this.musik.on) this.musik.play(putar % 4 === 1 ? 'nyala' : 'auld', { at: T, level: putar % 4 === 1 ? 0 : 1, vol: 0.6 }); });
  }

  // no shells of your own through the numbers and the words
  bersih(s) { return (s > -11 && s < 9.6) || (s > 10 && s < 16.2) || (s > 38 && s < 45.2); }
}
