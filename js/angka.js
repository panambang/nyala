// A clock of hanging sparks. When a digit changes, the same sparks fly on and become the next one.
import { KIND } from './gl.js';
import { glyph } from './glyphs.js';
import { C } from './fireworks.js';

const MAX = 340, SLOTS = 15, GAP = 22;
const wide = (ch) => (/\d/.test(ch) ? 60 : ch === ' ' ? 22 : glyph(ch).w); // digits all take the same room, so nothing shifts when a 1 passes by

export class Angka {
  constructor(sky) { this.sky = sky; this.p = sky.parts; this.isi = new Map(); this.free = []; this.lit = 0; this.R = Array.from({ length: MAX }, () => [Math.random(), Math.random(), Math.random(), Math.random(), Math.random()]); }

  buka() { if (this.on) return; this.on = true; this.p.reserve(MAX * SLOTS); this.isi.clear(); this.free = Array.from({ length: SLOTS }, (_, i) => i); }
  tutup() { if (!this.on) return; this.on = false; this.p.reserve(0); this.isi.clear(); }

  // rows: { id, t: '21:34', cx, cy, h, w: most width, a, b: colours }. T = the moment it changes, in clock time
  atur(rows, T) {
    this.buka(); const want = new Map();
    for (const r of rows) {
      const list = [...r.t], room = list.map(wide), tot = room.reduce((a, b) => a + b, 0) + GAP * (list.length - 1), s = Math.min(r.h / 100, r.w / tot); let x = -tot / 2;
      list.forEach((ch, j) => { if (ch !== ' ') want.set(`${r.id}.${j}`, { ch, x: r.cx + (x + room[j] / 2) * s, y: r.cy, s, r, id: `${ch}|${s.toFixed(3)}|${(r.cx + x * s).toFixed(1)}|${r.cy}|${r.a}` }); x += room[j] + GAP; });
    }
    for (const [k, c] of this.isi) if (!want.has(k)) { this.lepas(c, T); this.isi.delete(k); this.free.push(c.slot); }
    let i = 0; for (const [k, w] of want) { const old = this.isi.get(k); if (old?.id === w.id) continue; const slot = old ? old.slot : this.free.shift(); if (slot === undefined) continue; this.isi.set(k, this.tulis({ ...w, slot }, old, T + (old ? 0 : i++ * 0.07))); }
  }

  tulis(c, old, T) {
    const g = glyph(c.ch), h = c.s * 100, n = c.n = Math.round(Math.min(MAX, Math.max(26, g.len * c.s * 4.2, h * 6))), pts = [], a = C[c.r.a || 'gold'], b = C[c.r.b || 'silver'], size = Math.min(0.36, 0.13 + h * 0.0082);
    for (let i = 0; i < n; i++) { const R = this.R[i], q = g.pts[Math.floor(((i + R[0] * 0.4) / n) * (g.pts.length - 0.01)) % g.pts.length], main = i % 3 !== 2, e = R[1] * 6.283, off = main ? h * 0.004 : h * 0.025 * Math.sqrt(R[2]); pts.push([c.x + (q[0] - g.w / 2) * c.s + Math.cos(e) * off, c.y - (q[1] - 50) * c.s + Math.sin(e) * off]); }
    c.pts = pts;
    this.p.put(c.slot * MAX, n, Infinity, (i, set) => {
      const R = this.R[i], main = i % 3 !== 2, from = old ? old.pts[Math.floor((i / n) * old.pts.length)] : [c.x + (R[1] - 0.5) * 2, c.y + (R[2] - 0.5) * 2], [x, y] = pts[i];
      const mix = Math.min(1, Math.max(0, 0.5 - (y - c.y) / h + (R[3] - 0.5) * 0.24));
      set([from[0], from[1], 0], T + (old ? R[4] * 0.03 - 0.06 : 0), [0, 0, 0], 1, a.map((v, j) => (v * mix + b[j] * (1 - mix)) * (main ? 1.6 : 0.95)), 1.05, [1, 0.42, 0.12], 5.2, size * (main ? 1 : 0.66), 0.3, KIND.TEXT, R[0], [x, y, (R[2] - 0.5) * 0.6, 1e6]);
    });
    return c;
  }

  // one digit lets go
  lepas(c, T) {
    if (!c.pts) return;
    this.p.put(c.slot * MAX, c.n, T + 2.6, (i, set) => { const R = this.R[i], [x, y] = c.pts[i], a = C[c.r.b || 'silver']; set([x, y, 0], T - 1, [(R[1] - 0.5) * 7, (R[2] - 0.3) * 6, 0], 1.1 + R[3] * 0.9, a.map((v) => v * 1.4), 1.05, [1, 0.42, 0.12], 5.2, 0.26, 0.34, KIND.TEXT, R[0], [x, y, 0, 1 + R[4] * 0.25]); });
  }
  jatuh(T) { for (const c of this.isi.values()) this.lepas(c, T); this.isi.clear(); this.free = Array.from({ length: SLOTS }, (_, i) => i); }

  // the light it throws on water, houses and people
  sinar(now, col = [1, 0.8, 0.5], power = 0.1) {
    if (!this.isi.size || now - this.lit < 0.45) return; this.lit = now; let x = 0, y = 0; for (const c of this.isi.values()) { x += c.x; y += c.y; }
    this.sky.light(x / this.isi.size, y / this.isi.size, col, power, now, 0.42);
  }
}
