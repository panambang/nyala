// The choreography: one list of events in time, for picture and sound together.
import { Fireworks, C, PALETTES } from './fireworks.js';
import { rng } from './gl.js';
import { phrases, tidy } from './glyphs.js';
import { LAGU, chordTones } from './lagu.js';
import { buzz } from './audio.js';
import { GAYA, kotak, bingkai } from './percik.js';

export const BEAT = 0.6, BAR = 2.4;
const RONA = { emas: [1, 0.78, 0.42], asli: [1, 0.85, 0.72], rame: [0.75, 0.9, 1] }; // the light a picture throws on the water
const CH = {
  D: ['D3', 'A3', 'D4', 'F#4', 'E5'], A: ['C#3', 'A3', 'C#4', 'E4', 'A4'], Bm: ['B2', 'F#3', 'B3', 'D4', 'A4'], G: ['G2', 'D3', 'B3', 'D4', 'F#4'], Dhi: ['D3', 'A3', 'F#4', 'A4', 'D5', 'E5'],
};
const ROOT = { D: 'D2', A: 'C#2', Bm: 'B1', G: 'G1', Dhi: 'D2' };
export const SCALE = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6', 'B6', 'D7'];
export const ENDING = { natal: 'SELAMAT NATAL', tahunbaru: '2027', ultah: 'HBD', bebas: '' };

// Smooth clock that follows the sound, so picture and boom stay together
export class Clock {
  constructor(sound) { this.s = sound; this.base = 0; this.v = null; }
  now() {
    const a = this.s.t - (this.s.ctx?.outputLatency > 0 ? Math.min(0.25, this.s.ctx.outputLatency) : 0), p = performance.now() / 1000;
    if (this.v === null || (this.s.ctx && this.s.ctx.state !== 'running')) { this.off = a - p; this.v = a; return a; }
    const d = a - p - this.off;
    this.off += Math.abs(d) > 0.1 ? d : d * 0.03;
    this.v = Math.max(this.v, p + this.off);
    return this.v;
  }
}

export class Show {
  constructor(sky, sound, { name = '', occ = 'tahunbaru', pal = 'emas', msg = '', from = '', song = 'nyala', musik = null, foto = null, onMessage, onFoto, onEnd, seed = 7 } = {}) {
    Object.assign(this, { sky, sound, name, occ, pal: PALETTES[pal] || PALETTES.emas, msg, from, song, musik, foto, onMessage, onFoto, onEnd }); // foto = { film, fps, gaya }, needs sky.percik
    if (foto) { this.aspek = foto.film[0].aspek; this.gaya = foto.gaya; this.p = sky.percik; }
    this.sung = !!musik && song !== 'nyala' && !!LAGU[song]; // a song everyone knows, instead of our own score
    this.R = rng(seed + [...name].reduce((a, c) => (a * 31 + c.codePointAt(0)) | 0, 7));
    this.fw = new Fireworks(sky, this.R);
    this.ev = []; this.i = 0; this.live = false;
  }

  add(t, fn, lead = 0.3) { this.ev.push({ at: this.t0 + t, run: () => fn(this.t0 + t), go: this.t0 + t - lead }); }
  col() { return C[this.pal.mix[Math.floor(this.R() * this.pal.mix.length)]]; }
  get reach() { return Math.min(17, Math.max(10, this.sky.unitsW * 0.27)); }
  X(k) { return k * Math.min(this.sky.unitsW * 0.5, 62); }  // -1..1 to world
  pan(x) { return (x / (this.sky.unitsW / 2)) * 0.7; }

  // rocket + burst + boom that lands exactly at t
  shell(t, type, x, y, a, b, size = 1, { rise = 1.1, whistle = 0, vol = 1, quiet = false, unseen = false, mute = false, soft = 1 } = {}) {
    const fw = this.fw, from = x * 0.45 + (this.R() - 0.5) * 5, R = this.reach * size;
    if (!quiet) this.add(t - rise, (T) => { if (!unseen) fw.rocket(from, x, y, T + rise, rise, a, size); this.sound.launch(T, rise, { pan: this.pan(from), vol: 0.34 * vol, whistle }); });
    this.add(t, (T) => {
      fw.burst(type, x, y, T, a, b, R, soft); if (mute) return;
      this.sound.boom(T, { size: 0.55 + size * 0.6, pan: this.pan(x), vol: 0.62 * vol * Math.min(1.25, size + 0.15) });
      if (type === 'crackle') this.sound.crackle(T + 0.95, { pan: this.pan(x), vol: 0.42 * vol, long: true });
      if (type === 'kamuro') { this.sound.sizzle(T + 0.5, 4, { pan: this.pan(x), vol: 0.13 * vol }); this.sound.crackle(T + 2.3, { pan: this.pan(x), vol: 0.34 * vol, long: true }); }
      if (type === 'willow') this.sound.sizzle(T + 0.35, 3.6, { pan: this.pan(x), vol: 0.12 * vol });
      if (type === 'cross') this.sound.crackle(T + 0.75, { pan: this.pan(x), vol: 0.3 * vol });
      if (size > 1.1) setTimeout(() => buzz([18, 30, 40]), Math.max(0, (T - this.sound.t) * 1000));
    });
  }
  fans(t, col, lean = 0.12, vol = 0.4) {
    const x = Math.min(this.sky.unitsW * 0.36, 46);
    this.add(t, (T) => { this.fw.fan(-x, T, col, { lean, spread: 0.8, sweep: 0.12 }); this.fw.fan(x, T, col, { lean: -lean, spread: 0.8, sweep: 0.12 }); this.sound.launch(T, 0.7, { vol }); this.sound.thump(T, 0.34, 62); });
  }
  chord(t, k, bars = 1, vol = 0.12, open = 900, always = false) {
    if (this.sung && !always) return;
    this.add(t, (T) => { this.sound.pad(T, CH[k], bars * BAR - 0.3, { vol, open }); this.sound.bass(T, ROOT[k], BEAT * 1.6, vol * 1.75); this.sound.bass(T + BEAT * 2.5, ROOT[k], BEAT * 1.2, vol * 1.25); });
  }
  arp(t, notes, step, vol = 0.13) { if (!this.sung) notes.forEach((n, i) => n && this.add(t + i * step, (T) => this.sound.bell(T, n, { vol: vol * (i % 4 ? 0.8 : 1), pan: Math.sin(i * 1.9) * 0.5, dur: 1.5 }))); }

  // the note for the i-th letter or word: up our own scale, or up the chord the song is on right now
  note(i, n, q) {
    if (!this.sung) { const start = Math.max(0, Math.min(3, SCALE.length - n - 1)); return SCALE[Math.min(SCALE.length - 1, n > 12 ? start + (i % 8) + (i >> 3) : start + i + (n < 6 ? i >> 1 : 0))]; }
    const c = chordTones(this.musik.chordAt(q)), up = []; for (const o of [4, 5, 6]) for (const k of ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']) if (c.includes(k)) up.push(k + o);
    return up[Math.min(up.length - 1, 2 + (n > 9 ? i % 7 : i))];
  }

  // The wish: a few words at a time, every word its own little shell. Returns when it is over.
  say(T, a, b) {
    const W = this.sky.unitsW, px = this.sky.stage.ch || 760, low = Math.max(4.6, Math.min(10.5, 3500 / px)), wide = W > 120, box = { cy: wide ? 46 : 48, maxW: Math.min(W * 0.92, 132), maxH: wide ? 40 : 36 };
    const list = phrases(this.msg, box.maxW, box.maxH, low).map((t) => ({ t, tone: [C.silver, a] })); if (list.length && this.from) list.push({ t: 'DARI ' + tidy(this.from), tone: [a, b], candy: this.pal.candy });
    this.msgAt = T; if (!list.length) return T;
    this.add(T, () => this.onMessage?.(true), 0);
    for (const { t, tone, candy } of list) {
      const p = this.fw.plan(t, box); if (p.scale > 0.105) Object.assign(p, this.fw.plan(t, { ...box, maxH: Math.min(box.maxH, p.lines.length * 14.2 - 4) }));
      const words = []; p.letters.forEach((L, i) => (words[L.word] ||= []).push(i)); const n = words.length, step = n > 8 ? BEAT / 4 : BEAT / 2, read = 0.95 + 0.058 * t.length, dur = Math.max(BEAT * 4, Math.ceil((n * step + read) / (BEAT * 2)) * BEAT * 2), until = T + dur - 0.4;
      words.forEach((ids, w) => {
        const at = T + w * step, first = p.letters[ids[0]], end = p.letters[ids.at(-1)], x = (first.x + end.x) / 2, y = first.y, h = first.h;
        this.add(at - 0.8, (q) => { this.fw.rocket(x * 0.55, x, y, q + 0.8, 0.8, tone[0], 0.5); if (w % 2 === 0) this.sound.launch(q, 0.75, { pan: this.pan(x), vol: 0.11 }); });
        this.add(at, (q) => {
          for (const i of ids) this.fw.letter(p, i, q, this.t0 + until, tone[0], tone[1], { from: [x, y], calm: true, fall: 0.75, candy });
          this.fw.flash(x, y, tone[1], 0.24, q, 0.3); this.sky.smoke(x, y, h * 1.3, 0.12, q + 0.2);
          this.sound.boom(q, { size: 0.36, pan: this.pan(x), vol: 0.24 }); this.sound.bell(q, this.note(w, n, q), { vol: this.sung ? 0.12 : 0.24, pan: this.pan(x), dur: 2 });
        });
      });
      for (let s = 0.4; s < dur - 0.5; s += 0.6) this.add(T + s, (q) => this.sky.light(0, box.cy, tone[1].map((v) => v / Math.max(...tone[1])), 0.16, q, 0.5));
      this.add(until, (q) => this.sound.sizzle(q, 0.9, { vol: 0.06 }));
      const far = this.X(this.R() > 0.5 ? 0.78 : -0.78); this.add(T + BEAT * 2, (q) => { this.fw.quality = 0.6; this.fw.burst('willow', far, 17, q, C.gold, C.amber, 4.5); this.fw.quality = 1; });
      T += dur;
    }
    this.add(T - 0.2, () => this.onMessage?.(false), 0);
    return T;
  }

  // ---- a picture in the sky (this.p = the sparks, this.aspek and this.gaya of the film) ----
  get kotakMuka() { return kotak(this.sky.unitsW, this.aspek); }
  get rona() { return RONA[this.gaya]; }
  // small shells at the sides and low, never through a face
  pinggir(t, i, size = 0.5, vol = 0.4) {
    const W = this.sky.unitsW, [, cy, w] = this.kotakMuka, s = i % 2 ? 1 : -1, luang = W / 2 - w / 2 > 15, type = ['peony', 'mum', 'ring', 'crackle', 'palm', 'mum'][i % 6];
    if (luang) this.shell(t, type, s * (w / 2 + (W / 2 - w / 2) * (0.35 + 0.3 * this.R())), cy + (this.R() - 0.4) * 26, this.col(), this.col(), size + 0.35, { rise: 0.9, vol }); else this.shell(t, type, s * W * (0.24 + this.R() * 0.14), 11.5 + this.R() * 5, this.col(), this.col(), size, { rise: 0.6, vol });
  }
  // four rockets, one shell that opens at B, naik = how long they climb
  mukaBuka(B, naik = 1.2) {
    const { p, sound: S } = this, [cx, cy, w, h] = this.kotakMuka, A = B - naik, warna = [C.gold, C.pink, C.sky, C.lemon], asal = [[-0.2, 0.16], [0.22, 0.1], [-0.12, -0.2], [0.17, -0.16]].map(([x, y], i) => [cx + x * w, cy + y * h, [0, 0.1, 0.2, 0.28][i]]);
    asal.forEach(([x, y, d], i) => this.add(A + 0.02 + d * 0.6, (T) => { const at = this.t0 + B + d; this.fw.rocket(x * 0.6 + (i - 1.5) * 3, x, y, at, at - T, warna[i], 0.9); S.launch(T, at - T, { pan: this.pan(x), vol: 0.24, whistle: i % 2 ? 0 : 0.9 }); }));
    this.add(A + 0.05, (T) => S.riser(T, naik - 0.05, 0.2));
    this.add(B, (T) => { p.kosong(); p.tempatkan(this.kotakMuka); p.gaya = [GAYA.emas, GAYA.emas]; Object.assign(p, { lahir: T, asal: asal.map((a) => a.slice()), on: true }); S.boom(T, { size: 1.9, vol: 0.95 }); S.crackle(T + 0.35, { vol: 0.3, long: true }); S.sizzle(T + 0.2, 4, { vol: 0.09 }); this.sky.shake(1.5, T); });
    asal.forEach(([x, y, d], i) => this.add(B + d, (T) => { this.fw.flash(x, y, warna[i], 0.8, T, i ? 0.6 : 1.15); this.sky.smoke(x, y, h * 0.42, 0.2, T + 0.15); if (i) S.boom(T, { size: 0.9, pan: this.pan(x) * 1.4, vol: 0.42 }); }));
    this.fans(B, C.gold, 0.14, 0.34);
  }
  mukaLampu(a, b, warna, kuat = 0.15) { const [cx, cy] = this.kotakMuka; for (let s = a; s < b; s += 0.4) this.add(s, (T) => this.sky.light(cx, cy, warna, kuat, T, 0.42)); }
  // a wave of light, and behind it another colour
  mukaSapu(t, ke, up) { const { p, sound: S } = this; this.add(t, (T) => { p.warnai(T, ke, 1.15); S.sizzle(T, 1.5, { vol: 0.08 }); for (let i = 0; i < 9; i++) S.bell(T + i * 0.085, SCALE[up + i], { vol: 0.1, pan: -0.7 + i * 0.17, dur: 1.6 }); }, 0); this.add(t + 1.95, () => p.sampai(), 0); }
  mukaJatuh(Z) { const { p, sound: S } = this, [cx, cy, , h] = this.kotakMuka; this.add(Z, (T) => { p.jatuh = T; S.boom(T, { size: 2, vol: 0.95 }); S.crackle(T + 0.5, { vol: 0.36, long: true }); S.sizzle(T + 0.2, 3.2, { vol: 0.2 }); this.sky.shake(1.6, T); this.fw.flash(cx, cy, C.gold, 1.3, T, 1.3); this.sky.smoke(cx, cy, h * 0.6, 0.45, T + 0.1); }, 0); }

  // the sky full, two bars: a wave to the right and one back, then gold everywhere. Half of it makes no sound of its own, or it would only be noise
  hujan(T, types) {
    const R = () => this.R(), ramai = this.occ === 'natal' ? null : PALETTES.rame.mix, warna = (i) => (ramai && i % 2 ? C[ramai[i % ramai.length]] : this.col()), W = this.sky.unitsW, lebar = W > 70, gelombang = lebar ? 12 : 8, emas = lebar ? [-0.86, -0.5, -0.16, 0.2, 0.54, 0.9] : [-0.7, 0.62, -0.16, 0.8, -0.44, 0.3];
    for (let i = 0; i < gelombang; i++) for (const s of [0, 1]) { // the wave
      const q = i / (gelombang - 1), x = this.X((s ? 1 - 2 * q : 2 * q - 1) * 0.84), at = T + (s * 4 + q * 3.4) * (BEAT / 2);
      this.shell(at, types[(i * 3 + s * 5) % types.length], x, (s ? 62 : 40) + Math.sin(q * 3.14) * 9 + R() * 4, warna(i + s), warna(i * 3 + 1), 0.82 + 0.1 * (i % 3), { rise: 0.8, vol: 0.55, soft: 0.3, quiet: i % 2 === 1, mute: i % 2 === 1 });
    }
    [0, 1, 2, 3].forEach((k) => this.fans(T + k * BEAT, this.col(), 0.14 - k * 0.09, 0.26));
    T += BAR;
    for (let i = 0; i < 12; i++) { // gold high up, colours under it
      const at = T + i * (BEAT / 3), x = this.X(emas[i % 6] * (0.92 + R() * 0.16));
      this.shell(at, i % 3 === 2 ? 'mum' : 'willow', x, 50 + ((i * 7) % 5) * 4 + R() * 3, C.gold, i % 2 ? C.lemon : C.amber, 0.9 + (i / 12) * 0.25, { rise: 0.8, vol: 0.5, soft: 0.22, quiet: i % 3 !== 0, mute: i % 3 === 1 });
      this.shell(at + BEAT / 6, types[(i * 5 + 2) % types.length], this.X((i % 2 ? 1 : -1) * (0.15 + 0.7 * R())), 30 + R() * 12, warna(i * 2 + 1), warna(i), 0.7, { quiet: true, soft: 0.22, mute: i % 2 === 0, vol: 0.5 });
    }
    [0, 1, 2, 3].forEach((k) => this.fans(T + k * BEAT, k % 2 ? C.silver : C.gold, k % 2 ? 0.16 : -0.02, 0.3)); this.add(T, () => this.sky.shake(0.9, this.t0 + T));
  }

  // t0 = moment the first rocket leaves, in clock time
  // paper = the paper rocket on the page is the first shell, so don't draw a second one
  plan(t0, paper = false) {
    this.t0 = t0; this.ev = []; this.i = 0; this.live = true; const nat = this.occ === 'natal' ? this.sky.natal : null;
    const main = this.pal.main.map((k) => C[k]), [a, b] = main, W = this.sky.unitsW, wide = W > 70;
    const R = () => this.R();
    let T = 1.5;
    if (nat) { nat.on = t0 + T; nat.want = 0.55; nat.trips = []; } // the big tree lights up with the first shell

    // bar 1: one big shell, all alone
    this.shell(T, 'willow', 0, 55, C.gold, C.amber, 1.22, { rise: 1.5, whistle: 1, unseen: paper });
    this.chord(T, 'D', 1, 0.11, 700);
    this.arp(T + BEAT * 1.5, ['A4', 'D5', 'F#5', 'A5', 'E5'], BEAT / 2, 0.1);
    T += BAR;
    // bar 2: answers on every beat
    this.chord(T, 'A', 1, 0.12, 900);
    const kinds = nat ? ['salju', 'bintang', 'salju', 'pohon'] : ['peony', 'mum', 'ring', 'peony'];
    [-0.5, 0.52, -0.1, 0.4].forEach((k, i) => this.shell(T + i * BEAT, kinds[i], this.X(k), [60, 48, 64, 38][i], this.col(), this.col(), 0.8 + 0.08 * i, { rise: 0.95 }));
    if (wide) [0.86, -0.9].forEach((k, i) => this.shell(T + (i * 2 + 1) * BEAT, 'mum', this.X(k), 44 + i * 10, this.col(), this.col(), 0.85));
    this.arp(T, ['E5', 'A5', 'C#5', 'E5', 'A5', 'B5', 'A5', 'E5'], BEAT / 2, 0.09);
    T += BAR;
    // bar 3: one accent, then the sky goes quiet for the name
    this.chord(T, 'Bm', 1, 0.12, 800);
    this.shell(T, nat ? 'salju' : 'cross', this.X(-0.35), 56, this.col(), nat ? C.sky : C.silver, 0.95, { rise: 0.95 });
    this.shell(T + BEAT, 'crackle', this.X(0.42), 50, this.col(), C.gold, 0.85, { rise: 0.9 });
    this.fans(T + BEAT, a);
    this.add(T + BEAT * 2, (q) => this.sound.riser(q, BEAT * 2, 0.13));
    T += BAR;

    // the name: every letter is its own shell, on its own note
    const plan = this.name ? this.fw.plan(this.name, { cy: 47, maxH: wide ? 34 : 38 }) : { letters: [] };
    const n = plan.letters.length;
    this.namePlan = plan;
    if (n) {
      const step = n <= 4 ? BEAT : n <= 8 ? BEAT / 2 : n <= 16 ? BEAT / 4 : (BAR * 1.1) / n;
      const tiap = Math.ceil(n / 24), span = Math.max(1, Math.ceil((n * step - 0.01) / BAR)) * BAR, hold = BAR * 2, until = T + span + hold;
      this.nameAt = T; this.nameUntil = until; if (nat) this.add(T - 1.4, () => { nat.want = 0.07; }, 0); // the moon steps back for the letters
      plan.letters.forEach((L, i) => {
        const at = T + i * step;
        this.add(at - 1.05, (q) => { this.fw.rocket(L.x * 0.5, L.x, L.y, q + 1.05, 1.05, a, 0.7); if (n <= 8 || i % 2 === 0) this.sound.launch(q, 1.0, { pan: this.pan(L.x), vol: 0.2, whistle: n <= 6 ? 0.4 : 0 }); });
        this.add(at, (q) => {
          const note = this.note(i, n, q), soft = this.sung ? 0.5 : 1; this.fw.letter(plan, i, q, this.t0 + until, a, b, { candy: this.pal.candy }); if (i % tiap) return;
          this.sound.boom(q, { size: 0.45, pan: this.pan(L.x), vol: n > 8 ? 0.3 : 0.42 });
          this.sound.bell(q, note, { vol: 0.34 * soft, pan: this.pan(L.x), dur: 2.4 });
          if (!this.sung) this.sound.bell(q, SCALE[Math.max(0, SCALE.indexOf(note) - 5)], { vol: 0.14, pan: -this.pan(L.x), dur: 1.8 });
          setTimeout(() => buzz(12), Math.max(0, (q - this.sound.t) * 1000));
        });
      });
      this.chord(T, 'G', span / BAR, 0.11, 900);
      T += span;
      // complete: let it shine
      this.add(T, (q) => { this.sound.boom(q, { size: 1.25, vol: 0.72 }); (this.sung ? [0, 2, 4] : ['D5', 'F#5', 'A5', 'D6']).map((k) => (this.sung ? this.note(k + 1, 5, q) : k)).forEach((k, i) => this.sound.bell(q + i * 0.035, k, { vol: 0.2, pan: (i - 1.5) * 0.3, dur: 3.2 })); this.sound.sizzle(q, 4.4, { vol: 0.07 }); this.sky.shake(0.25, q); });
      this.chord(T, 'D', 1, 0.15, 1500); this.chord(T + BAR, 'Bm', 1, 0.13, 1200);
      this.fans(T, a, 0.14, 0.44); this.fans(T + BAR, b, 0.05, 0.36);
      this.arp(T + BEAT, ['D5', 'A5', 'F#5', 'D6', 'A5', 'E6', 0, 'F#5', 'B5', 'D6', 'A5', 'F#6', 'D6', 'B5'], BEAT / 2, 0.1);
      T += hold;
      this.add(T, (q) => { this.sound.sizzle(q, 2.6, { vol: 0.2 }); this.sound.crackle(q + 0.5, { vol: 0.16, long: true }); });
    }

    // the message, over a calm sky
    const calmAt = T;
    if (this.msg) {
      const from = T, end = this.say(T + (n ? BEAT * 3 : 0), a, b), len = Math.ceil((end - from - 0.01) / BAR) * BAR; this.msgUntil = end;
      const pr = ['G', 'A', 'Bm', 'G'];
      for (let i = 0; i < len / BAR; i++) {
        this.chord(T + i * BAR, pr[i % 4], 1, 0.1, 800);
        this.arp(T + i * BAR + BEAT, [['D5', 'G5', 'B5', 'D6'], ['C#5', 'E5', 'A5', 'E6'], ['D5', 'F#5', 'B5', 'F#6'], ['D5', 'G5', 'A5', 'B5']][i % 4], BEAT / 2, 0.08);
      }
      T += len;
    } else T += BEAT;

    const buildAt = T;

    if (nat) { // Santa comes over, and every present he drops is a shell
      const dur = 6.6, trip = nat.fly(t0 + T - 0.9, { dur, y: 61, rise: 8, size: 1.12 }), pop = ['salju', 'peony', 'bintang', 'pohon', 'ring', 'salju', 'peony'];
      this.add(T - 1.3, () => { nat.want = 0.6; }, 0); this.add(T + BAR * 2.4, () => { nat.want = 0.22; }, 0);
      this.add(T, (q) => { for (let i = 0; i < 18; i++) this.sound.jingles(q + i * BEAT / 2, 0.13 * Math.sin(((i + 1) / 19) * 3.1416), -0.8 + (i / 18) * 1.6); });
      for (let i = 0; i < 7; i++) {
        const at = T + BEAT * (1.5 + i), p = nat.at(trip, t0 + at - 0.75), x = p.x - 9 * p.k, y = 36 + ((i * 5) % 3) * 5; if (Math.abs(x) > W * 0.46) continue;
        this.add(at - 0.75, (q) => { this.sound.bell(q, 'A6', { vol: 0.07, dur: 0.6 }); this.fw.present(x, p.y - 3 * p.k, x + 2.5, y, q, 0.75, i % 2 ? C.green : C.red); }); this.shell(at, pop[i], x + 2.5, y, this.col(), i % 2 ? C.gold : C.silver, 0.78, { quiet: true, vol: 0.7 });
      }
      this.chord(T, 'G', 1, 0.12, 1200); T += BAR;
    }

    // build
    this.chord(T, 'A', 1, 0.13, 1600);
    this.add(T, (q) => { this.sound.riser(q, BAR, 0.24); });
    [0, 1, 2, 2.5, 3, 3.25, 3.5, 3.75].forEach((k, i) => this.add(T + k * BEAT, (q) => { this.sound.thump(q, 0.26 + i * 0.045, 80 + i * 4); this.fw.fan(this.X((i % 2 ? 1 : -1) * (0.75 - i * 0.07)), q, this.col(), { n: 5, spread: 0.5, speed: 36 + i * 3 }); }));
    T += BAR;

    // finale: two bars, every half beat, wider and higher
    ['G', 'A', 'Bm', 'A'].forEach((k, i) => { this.chord(T + i * BAR, k, 1, 0.16, 2200); });
    const spots = [-0.62, 0.55, 0.05, -0.3, 0.7, -0.72, 0.28, -0.05], types = nat ? ['salju', 'mum', 'bintang', 'peony', 'pohon', 'crackle', 'salju', 'ring', 'mum', 'bintang', 'peony', 'salju', 'palm', 'pohon', 'crackle', 'mum'] : ['mum', 'peony', 'cross', 'ring', 'crackle', 'palm', 'mum', 'heart', 'peony', 'mum', 'strobe', 'palm', 'crackle', 'ring', 'peony', 'mum'];
    for (let i = 0; i < 16; i++) {
      const x = this.X(spots[i % 8] * (0.8 + R() * 0.3)), y = 36 + ((i * 37) % 31) + R() * 4;
      this.shell(T + i * (BEAT / 2), types[i], x, y, this.col(), this.col(), 0.72 + (i / 16) * 0.35 + (i % 4 === 0 ? 0.12 : 0), { rise: 0.85, vol: i % 2 ? 0.62 : 0.85, quiet: i % 3 === 2, soft: 0.5 });
      if (wide) this.shell(T + i * (BEAT / 2) + BEAT / 4, types[(i + 5) % 16], this.X((i % 2 ? 1 : -1) * (0.75 + R() * 0.35)), 32 + R() * 34, this.col(), this.col(), 0.85, { vol: 0.4, quiet: true, soft: 0.5 });
      if (!this.sung) this.add(T + i * (BEAT / 2), (q) => this.sound.bell(q, SCALE[3 + ((i * 3) % 11)], { vol: 0.13, pan: (R() - 0.5) * 0.8 }));
    }
    [0, 2, 4, 6].forEach((k) => this.fans(T + k * BEAT, this.col(), 0.1 * (k / 2 - 1), 0.3));
    T += BAR * 2;
    this.hujan(T, types); T += BAR * 2;

    // last three, the biggest
    this.chord(T, 'Bm', 0.5, 0.17, 2400); this.chord(T + BEAT * 2, 'G', 0.5, 0.17, 2400);
    this.shell(T, 'kamuro', this.X(-0.42), 52, C.gold, C.amber, 1.05, { rise: 1.1 });
    this.shell(T + BEAT, 'kamuro', this.X(0.42), 57, C.gold, C.amber, 1.1, { rise: 1.1 });
    this.shell(T + BEAT * 2, 'kamuro', 0, 50, C.gold, C.lemon, 1.5, { rise: 1.4, vol: 1.25 });
    T += BAR;
    this.chord(T, 'Dhi', 3, 0.16, 1900, true); const lastAt = T;
    const word = ENDING[this.occ];
    if (nat) { // a tree of stars over the real one, and the greeting under it
      const h = Math.min(33, W * 0.95), cy = 56.5, tree = this.fw.tree({ cy, h }), end = T + 7;
      tree.letters.forEach((P, i) => { const at = P.star ? 1.2 : i < 3 ? i * 0.15 : 0.35 + i * 0.055; this.add(T + at, (q) => { this.fw.letter(tree, i, q, this.t0 + end, C[P.tone], P.star ? C.lemon : P.tone === 'green' ? C.lime : C[P.tone], { from: [0, cy + (P.star ? h * 0.47 : 0)], calm: i > 3 && !P.star, fall: 2.2 }); this.sound.bell(q, ['D5', 'F#5', 'A5', 'D6', 'F#6'][i % 5], { vol: P.star ? 0.3 : 0.12, dur: 3 }); if (i < 3 || P.star) this.sound.boom(q, { size: P.star ? 0.9 : 0.7, vol: 0.5 }); }); });
      const p2 = this.fw.plan(word, { cy: 30.5, maxH: 15, maxW: Math.min(W * 0.84, 84) });
      p2.letters.forEach((L, i) => this.add(T + BEAT * 3 + i * 0.075, (q) => { this.fw.letter(p2, i, q, this.t0 + end, C.red, C.silver, { candy: true }); if (i % 2 === 0) { this.sound.boom(q, { size: 0.45, pan: this.pan(L.x), vol: 0.3 }); this.sound.bell(q, ['D5', 'F#5', 'A5', 'D6'][(i / 2) % 4], { vol: 0.2, dur: 2.6 }); } }));
      this.add(T + 1.2, (q) => { this.sound.sizzle(q, 4.6, { vol: 0.08 }); this.sky.shake(0.3, q); }); this.add(end, (q) => this.sound.sizzle(q, 2.4, { vol: 0.16 })); T += 1.4;
    } else if (word) {
      const p2 = this.fw.plan(word, { cy: 46, maxH: 24, maxW: Math.min(W * 0.78, 90) }), end = T + 5.2;
      p2.letters.forEach((L, i) => this.add(T + i * 0.15, (q) => { this.fw.letter(p2, i, q, this.t0 + end, C.silver, C.gold); this.sound.boom(q, { size: 0.8, pan: this.pan(L.x), vol: 0.5 }); this.sound.bell(q, ['D5', 'F#5', 'A5', 'D6'][i % 4], { vol: 0.32, dur: 3.4 }); }));
      this.add(end, (q) => this.sound.sizzle(q, 2.4, { vol: 0.16 }));
    } else {
      this.shell(T, 'heart', 0, 46, C.red, C.pink, 1.55, { quiet: true });
      this.add(T, (q) => ['D5', 'F#5', 'A5', 'D6'].forEach((k, i) => this.sound.bell(q + i * 0.12, k, { vol: 0.3, dur: 3.4 })));
    }
    this.fans(T, C.gold, 0.16, 0.5);
    this.arp(T + BAR, ['A5', 'F#5', 'D5', 'A4', 'D5', 'E5'], BEAT, 0.09);
    this.endAt = T + (word ? 6.6 : 5.2);
    if (this.foto) {
      const B = this.mukaAt = this.endAt + (nat ? 0.9 : 0.3), g = GAYA[this.gaya]; this.endAt = this.mukaUntil = B + BAR * 4.5; if (nat) this.add(B - 2, () => { nat.want = 0; }, 0); // no moon behind a face
      this.mukaBuka(B); this.mukaLampu(B + 0.6, this.endAt, this.rona); this.mukaSapu(B + BAR * 1.5, g, 5); this.add(B, (q) => this.onFoto?.(q), 0);
      [4, 6, 10, 12, 14].forEach((b, i) => this.pinggir(B + b * BEAT, i, 0.5, 0.3)); this.fans(B + BAR * 2.5, a, 0.1, 0.2);
    }
    if (this.sung) { // counted back in whole bars, so the last note is the last shell
      const S = LAGU[this.song], bar = S.q * S.m, from = lastAt - Math.floor((lastAt - 0.1) / bar) * bar, name = this.nameAt || 0;
      this.musik.play(this.song, { at: t0 + from, until: t0 + lastAt, level: (t) => { const s = t - t0; return s >= buildAt + BAR - 0.01 ? 2 : s >= buildAt - 0.01 ? 1 : s >= calmAt - 0.01 ? 0 : s >= name - 0.01 ? 1 : 0; } });
    }
    this.add(this.endAt, () => { this.live = false; this.onEnd?.(); }, 0);
    this.ev.sort((p, q) => p.go - q.go);
    return this;
  }

  update(now) { if (this.foto && this.p.on) this.p.film(...bingkai(this.foto.film, this.foto.fps, now - this.t0 - (this.mukaAt || 0))); while (this.i < this.ev.length && this.ev[this.i].go <= now) this.ev[this.i++].run(); }
  stop() { this.ev = []; this.i = 0; this.live = false; this.musik?.stop(); }
  // while the name or the wish hangs there, nobody shoots through it
  clean(now) { const s = now - this.t0; return this.live && ((s > this.nameAt - 1 && s < this.nameUntil) || (this.msg && s > this.msgAt - 0.8 && s < this.msgUntil) || (this.foto && s > this.mukaAt - 1 && s < this.mukaUntil + 0.5)); }
  silau(now) { if (!this.foto || !this.live) return 0; const s = now - this.t0, k = (t, a, d) => (s >= t && s < t + 2 ? a * Math.exp(-(s - t) * d) : 0); return k(this.mukaAt, 0.6, 5); } // the flash that everybody sees

  // the friend at the end of the pier keeps a sparkler going
  sparkler(now) {
    if (now - (this.sp || 0) < 0.055) return;
    this.sp = now;
    const s = this.sky.sparkler, x = s.x, y = s.y - this.sky.hor * 100 + this.sky.view.cy;
    if (Math.abs(x) > this.sky.unitsW / 2) return;
    this.fw.sparks(x, y, now, C.lemon, 5, 13);
    if ((this.spn = (this.spn || 0) + 1) % 4 === 0) this.sky.light(x, y, [1, 0.72, 0.36], 0.05, now, 0.16);
  }

  // tap the sky
  pop(now, x, y) {
    const list = ['peony', 'mum', 'ring', 'heart', 'willow', 'cross', 'crackle', 'palm', 'strobe'], type = list[(this.pi = ((this.pi ?? -1) + 1)) % list.length];
    const a = this.col(), b = this.col(), rise = 0.5, t = now + rise, size = 0.75 + Math.random() * 0.3;
    y = Math.max(14, y);
    this.fw.rocket(x * 0.7, x, y, t, rise, a, 0.8);
    const d = this.sound.t - now, s = this.sound; // sound time and clock differ by the output delay
    s.launch(now + d, rise, { pan: this.pan(x), vol: 0.26 });
    this.fw.burst(type, x, y, t, a, b, this.reach * size);
    s.boom(t + d, { size: 0.5 + size * 0.5, pan: this.pan(x), vol: 0.55 });
    s.bell(t + d, SCALE[Math.max(0, Math.min(15, Math.round((x / this.sky.unitsW + 0.5) * 15)))], { vol: 0.2, pan: this.pan(x) });
    if (type === 'crackle') s.crackle(t + d + 0.9, { vol: 0.35, long: true });
    if (type === 'willow') s.sizzle(t + d + 0.3, 3, { vol: 0.1 });
    setTimeout(() => buzz(16), rise * 1000);
  }
}
