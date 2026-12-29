// Burst types and letters. Everything is placed in time, so a whole show can be planned ahead.
import { KIND } from './gl.js';
import { layout } from './glyphs.js';

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2)); };

// Colours close to what real metal salts burn like
export const C = {
  gold: hex('#ffb347'), amber: hex('#ff8a1f'), silver: hex('#f3f1ff'), red: hex('#ff2a3a'), coral: hex('#ff5a45'),
  pink: hex('#ff4f93'), magenta: hex('#f02fae'), violet: hex('#8b55ff'), blue: hex('#3b74ff'), sky: hex('#4fb7ff'),
  teal: hex('#1fd9b8'), green: hex('#4be05a'), lime: hex('#b4ee3f'), lemon: hex('#ffe04a'), ember: hex('#c8461a'),
};
export const PALETTES = {
  emas: { nama: 'Emas', main: ['gold', 'lemon'], mix: ['gold', 'amber', 'silver', 'lemon'], swatch: ['#ffb347', '#ffe04a', '#f3f1ff'] },
  mawar: { nama: 'Mawar', main: ['pink', 'coral'], mix: ['pink', 'coral', 'silver', 'magenta', 'gold'], swatch: ['#ff4f93', '#ff5a45', '#f3f1ff'] },
  laut: { nama: 'Laut', main: ['sky', 'teal'], mix: ['sky', 'teal', 'blue', 'silver', 'lime'], swatch: ['#4fb7ff', '#1fd9b8', '#3b74ff'] },
  natal: { nama: 'Natal', main: ['red', 'silver'], mix: ['red', 'green', 'gold', 'silver', 'red', 'green'], swatch: ['#ff2a3a', '#4be05a', '#f3f1ff'], candy: true },
  rame: { nama: 'Rame', main: ['gold', 'pink'], mix: ['red', 'gold', 'teal', 'sky', 'pink', 'lime', 'violet'], swatch: ['#ff2a3a', '#4fb7ff', '#b4ee3f'] },
};

export class Fireworks {
  constructor(sky, random) { this.sky = sky; this.p = sky.parts; this.R = random; this.quality = 1; }

  r(a, b) { return a + this.R() * (b - a); }
  pick(list) { return list[Math.floor(this.R() * list.length)]; }

  // even directions on a sphere, slightly shaken
  dir(i, n, tilt) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + tilt;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }

  flash(x, y, col, power, t, size = 1) {
    const m = Math.max(...col), c = col.map((v) => (v / m) * 0.7 + 0.3);
    this.sky.light(x, y, c, power * 2.2, t, 0.09);
    this.sky.light(x, y, col.map((v) => v / m), power, t, 0.62);
    this.p.spawn(1, t + 0.5, (i, set) => set([x, y, 0], t, [0, 0, 0], 0.32, [c[0] * 9, c[1] * 9, c[2] * 9], 1, c, 0, 5.2 * size, 0, KIND.STAR, 0.5, [0, 0, 0, 0]));
  }

  rocket(x0, x, y, tBurst, rise = 1.15, col = C.gold, size = 1) {
    const t = tBurst - rise;
    this.p.spawn(1, tBurst, (i, set) => set([x0, 0.4, 0], t, [this.r(-1.2, 1.2), 0, 0], rise, [2.6, 1.9, 1.1], 1, col, 0, 0.42 * size, 0.55, KIND.ROCKET, this.R(), [x, y, 0, 0]));
    const n = Math.round(46 * this.quality);
    // sparks shed on the way up
    this.p.spawn(n, tBurst + 1.1, (i, set) => {
      const q = Math.pow(this.R(), 0.85), e = 1 - Math.pow(1 - q, 1.9);
      set([x0 + (x - x0) * e, 0.4 + (y - 0.4) * e, 0], t + q * rise, [this.r(-1.6, 1.6), this.r(-7, -1), this.r(-1, 1)], this.r(0.25, 0.9),
        [1.5, 0.95, 0.42], 1.6, [0.9, 0.3, 0.08], 5, 0.13, 0.09, KIND.STAR, this.R(), [0.8, 0, 0, 0.5]);
    });
    this.sky.light(x0, 2, C.gold, 0.35, t, 0.3);
  }

  stars(x, y, t, o) {
    const n = o.all ? o.n : Math.round(o.n * this.quality), tilt = this.r(0, 6);
    return this.p.spawn(n, t + o.life * 1.25 + 0.1, (i, set) => {
      const d = o.shape ? o.shape(i, n) : this.dir(i, n, tilt);
      const v = o.speed * this.r(1 - o.jit, 1 + o.jit * 0.4), a = o.colA, b = o.colB || o.colA, br = o.bright || 1;
      set([x, y, 0], t, [d[0] * v, d[1] * v, d[2] * v], o.life * this.r(0.78, 1.18), [a[0] * br, a[1] * br, a[2] * br], o.drag,
        [b[0] * br, b[1] * br, b[2] * br], o.grav, o.size * this.r(0.85, 1.15), o.trail, KIND.STAR, this.R(), [o.flick || 0, o.strobe || 0, o.crack || 0, o.glit || 0]);
    });
  }

  // reach = how wide the burst opens, in screen percent
  burst(type, x, y, t, colA, colB, reach = 14, soft = 1) {
    const s = reach / 14;
    const base = { colA, colB, jit: 0.09 };
    let pow = 1;
    if (type === 'peony') this.stars(x, y, t, { ...base, n: 170 * s, speed: 24 * s, drag: 1.65, grav: 2.6, life: 2.0, size: 0.27, trail: 0.16, bright: 1.7, flick: 0.3 });
    else if (type === 'mum') { // chrysanthemum: long tails, colour change
      this.stars(x, y, t, { ...base, n: 150 * s, speed: 25 * s, drag: 1.5, grav: 3, life: 2.5, size: 0.25, trail: 0.5, bright: 1.6, glit: 0.15, flick: 0.5 });
      this.stars(x, y, t, { ...base, colA: colB || C.silver, colB: colA, n: 60 * s, speed: 11 * s, drag: 1.7, grav: 2, life: 1.8, size: 0.24, trail: 0.12, bright: 1.7 });
    } else if (type === 'willow') { // slow gold rain
      this.stars(x, y, t, { ...base, n: 150 * s, speed: 22 * s, drag: 1.12, grav: 4.6, life: 4.4, size: 0.22, trail: 1.25, bright: 1.5, glit: 1, flick: 0.75, jit: 0.16 });
      pow = 1.3;
    } else if (type === 'kamuro') {
      this.stars(x, y, t, { ...base, n: 230 * s, speed: 27 * s, drag: 1.2, grav: 4.2, life: 4.6, size: 0.23, trail: 1.1, bright: 1.7, glit: 1, flick: 0.8, crack: 1, jit: 0.1 });
      pow = 1.8;
    } else if (type === 'palm') {
      const n = 13, k = this.r(0, 6);
      this.stars(x, y, t, { ...base, n, speed: 24 * s, drag: 1.25, grav: 4, life: 2.7, size: 0.62, trail: 0.95, bright: 1.6, glit: 0.8, jit: 0.12,
        shape: (i) => { const a = (i / 13) * 6.283 + k; return [Math.cos(a) * 0.95, Math.sin(a) * 0.95 + 0.12, this.r(-0.3, 0.3)]; } });
      this.stars(x, y, t, { ...base, colA: colB || C.silver, n: 40, speed: 9 * s, drag: 2, grav: 2, life: 1.3, size: 0.24, trail: 0.1, bright: 1.6, strobe: 0.8 });
    } else if (type === 'crackle') {
      this.stars(x, y, t, { ...base, n: 160 * s, speed: 23 * s, drag: 1.7, grav: 2.2, life: 2.3, size: 0.23, trail: 0.2, bright: 1.3, crack: 1.4, flick: 0.4 });
    } else if (type === 'strobe') {
      this.stars(x, y, t, { ...base, n: 90 * s, speed: 21 * s, drag: 1.8, grav: 1.7, life: 3.3, size: 0.27, trail: 0, bright: 1.5, strobe: 1, jit: 0.3 });
    } else if (type === 'ring') {
      const a = this.r(-0.5, 0.5), b = this.r(0.25, 0.55), n = 64;
      this.stars(x, y, t, { ...base, n, speed: 25 * s, drag: 1.6, grav: 2, life: 2.1, size: 0.3, trail: 0.16, bright: 1.9, jit: 0.02,
        shape: (i) => { const k = (i / (n * this.quality)) * 6.283, X = Math.cos(k), Y = Math.sin(k) * b; return [X * Math.cos(a) - Y * Math.sin(a), X * Math.sin(a) + Y * Math.cos(a), Math.sin(k) * 0.8]; } });
      this.stars(x, y, t, { ...base, colA: colB || C.silver, n: 90 * s, speed: 13 * s, drag: 1.8, grav: 2, life: 1.7, size: 0.25, trail: 0.1, bright: 1.7 });
    } else if (type === 'salju') { // a snowflake: six arms with little branches
      const k = this.r(-0.26, 0.26), pts = []; for (let a = 0; a < 6; a++) { const d = a * 1.0472 + k, X = Math.cos(d), Y = Math.sin(d); for (let q = 0.12; q <= 1.001; q += 0.088) pts.push([X * q, Y * q, 0]); for (const [m, l] of [[0.46, 0.27], [0.72, 0.2]]) for (const e of [-1.0472, 1.0472]) for (let q = 0.33; q <= 1; q += 0.33) pts.push([X * m + Math.cos(d + e) * l * q, Y * m + Math.sin(d + e) * l * q, 0]); }
      this.stars(x, y, t, { ...base, colA: C.silver, colB: colB || C.sky, n: pts.length, all: true, speed: 23 * s, drag: 1.7, grav: 1, life: 3, size: 0.3, trail: 0.08, bright: 2, jit: 0.01, flick: 0.5, shape: (i) => pts[i] });
    } else if (type === 'bintang') { // a five-point star with a bright heart
      const k = this.r(-0.2, 0.2), at = (j) => { const a = 1.5708 + (j * 6.283) / 10 + k, m = j % 2 ? 0.42 : 1; return [Math.cos(a) * m, Math.sin(a) * m]; };
      this.stars(x, y, t, { ...base, n: 100, all: true, speed: 24 * s, drag: 1.7, grav: 1.3, life: 2.7, size: 0.31, trail: 0.12, bright: 2, jit: 0.012, shape: (i) => { const q = i / 10, j = Math.floor(q), f = q - j, a = at(j), b = at(j + 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0]; } });
      this.stars(x, y, t, { ...base, colA: colB || C.silver, n: 46 * s, speed: 7 * s, drag: 1.8, grav: 1.3, life: 1.9, size: 0.24, trail: 0.1, bright: 1.7, strobe: 0.7 });
    } else if (type === 'pohon') { // a small green tree, red and gold baubles, star on top
      const tiers = [[-1, -0.32, 0.86], [-0.42, 0.18, 0.62], [0.08, 0.72, 0.4]], pts = []; for (const [lo, hi, w] of tiers) for (const m of [-1, 1]) for (let q = 0; q <= 1; q += 0.1) pts.push([m * w * (1 - q) ** 0.8, lo + (hi - lo) * q, 0]); for (const [lo, , w] of tiers) for (let q = -0.8; q <= 0.81; q += 0.2) pts.push([w * q, lo - 0.02 + 0.05 * q * q, 0]);
      this.stars(x, y, t, { ...base, colA: C.green, colB: C.lime, n: pts.length, all: true, speed: 25 * s, drag: 1.7, grav: 1.2, life: 3, size: 0.29, trail: 0.08, bright: 1.8, jit: 0.012, flick: 0.4, shape: (i) => pts[i] });
      const ball = [[-0.42, -0.72], [0.3, -0.74], [0.02, -0.5], [-0.24, -0.1], [0.26, -0.06], [0, 0.32]];
      this.stars(x, y, t, { ...base, colA: C.red, colB: C.gold, n: ball.length, all: true, speed: 25 * s, drag: 1.7, grav: 1.2, life: 3, size: 0.6, trail: 0, bright: 2.2, jit: 0, shape: (i) => [...ball[i], 0] });
      this.stars(x, y, t, { ...base, colA: C.gold, colB: C.lemon, n: 9, all: true, speed: 25 * s, drag: 1.7, grav: 1.2, life: 3.1, size: 0.46, trail: 0, bright: 2.4, jit: 0, strobe: 0.4, shape: (i) => [Math.cos(i * 0.7) * 0.07, 0.8 + Math.sin(i * 0.7) * 0.07, 0] });
      pow = 0.9;
    } else if (type === 'heart') {
      const n = Math.round(110 * this.quality), tilt = this.r(-0.14, 0.14);
      this.stars(x, y, t, { ...base, n: 110, speed: 24 * s, drag: 1.7, grav: 1.5, life: 2.7, size: 0.32, trail: 0.14, bright: 2, jit: 0.012,
        shape: (i) => { const k = (i / n) * 6.283, X = Math.sin(k) ** 3, Y = (13 * Math.cos(k) - 5 * Math.cos(2 * k) - 2 * Math.cos(3 * k) - Math.cos(4 * k)) / 16 + 0.1; return [X * Math.cos(tilt) - Y * Math.sin(tilt), X * Math.sin(tilt) + Y * Math.cos(tilt), 0]; } });
      pow = 0.9;
    } else if (type === 'cross') { // each star splits into four
      const n = 14, sp = 21 * s, dr = 1.5, ts = 0.78, k = this.r(0, 6), kids = [];
      this.stars(x, y, t, { ...base, n: n / this.quality, speed: sp, drag: dr, grav: 2, life: ts / 0.86, size: 0.4, trail: 0.4, bright: 1.6, glit: 0.4, jit: 0,
        shape: (i) => { const a = (i / n) * 6.283 + k, d = [Math.cos(a), Math.sin(a), this.r(-0.2, 0.2)]; kids.push(d); return d; } });
      const e = 1 - Math.exp(-dr * ts);
      kids.forEach((d) => {
        const px = x + (d[0] * sp * e) / dr, py = y + (d[1] * sp * e) / dr - 2 * (ts / dr - e / (dr * dr));
        const a0 = this.r(0, 1.57);
        this.p.spawn(4, t + ts + 1.3, (i, set) => {
          const a = a0 + i * 1.5708, c = colB || colA;
          set([px, py, 0], t + ts, [Math.cos(a) * 11 * s, Math.sin(a) * 11 * s, 0], 1.1, c.map((q) => q * 2), 1.9, c.map((q) => q * 1.4), 2, 0.32, 0.3, KIND.STAR, this.R(), [0.3, 0, 0, 0.2]);
        });
      });
    }
    const far = Math.min(1, s * s * 1.6) * soft; // small means far away: hardly any light on us
    this.flash(x, y, colA, pow * (0.55 + 0.5 * s) * far, t, (0.8 + s * 0.4) * Math.sqrt(far));
    this.sky.smoke(x, y - 1, reach * 1.25, 0.62 * Math.min(1.3, s + 0.2) * far, t + 0.12);
    if (pow > 1.2 || s > 1.2) this.sky.shake(0.35 * pow * s, t);
  }

  present(x0, y0, x1, y1, t, dur, col) { // a small parcel falling out of the sleigh, blinking
    const g = 24, vy = (y1 - y0) / dur + g * dur / 2, vx = (x1 - x0) / dur;
    this.p.spawn(26, t + dur, (i, set) => { const u = i ? (i / 26) * dur * 0.9 : 0; set([x0 + vx * u, y0 + vy * u - g * u * u / 2, 0], t + u, i ? [this.r(-1.5, 1.5), this.r(-3, 0), 0] : [vx, vy, 0], i ? this.r(0.2, 0.5) : dur / 0.98, i ? [1.7, 1.1, 0.45] : col.map((q) => q * 3 + 0.2), i ? 1.6 : 0.001, i ? [0.9, 0.4, 0.1] : col, i ? 3 : g, i ? 0.13 : 0.62, i ? 0.05 : 0.12, KIND.STAR, this.R(), [i ? 0.8 : 0, 0, 0, 0]); });
  }

  // fan of comets rising from the water
  fan(x, t, col, o = {}) {
    const n = o.n || 9, spread = o.spread || 1, v = o.speed || 46;
    this.p.spawn(n, t + 2.6, (i, set) => {
      const a = ((i / (n - 1)) - 0.5) * spread + (o.lean || 0);
      set([x, 0.4, 0], t + (o.sweep ? (i / n) * o.sweep : 0), [Math.sin(a) * v, Math.cos(a) * v, 0], 1.9, col.map((q) => q * 1.7), 1.7, [0.9, 0.32, 0.08], 9, 0.42, 0.5, KIND.STAR, this.R(), [0.4, 0, 0, 0.75]);
    });
    this.sky.light(x, 3, col.map((v2) => v2 / Math.max(...col)), 0.6, t, 0.4);
    this.sky.smoke(x, 3, 9, 0.35, t + 0.1);
  }

  sparks(x, y, t, col, n = 8, v = 9) { // hand-held sparkler and fuse crumbs
    this.p.spawn(n, t + 0.5, (i, set) => {
      const a = this.r(0, 6.283), s = v * this.r(0.3, 1);
      set([x, y, 0], t + this.r(0, 0.05), [Math.cos(a) * s, Math.sin(a) * s, 0], this.r(0.14, 0.4), col.map((q) => q * 2.2), 5, [1, 0.4, 0.1], 6, 0.1, 0.05, KIND.STAR, this.R(), [0.6, 0, 0, 0]);
    });
  }

  // ---- letters ----
  // Returns where each letter opens, so rockets and notes can match.
  plan(text, { cx = 0, cy = 46, maxW, maxH = 30 } = {}) {
    const W = this.sky.unitsW;
    const l = layout(text, maxW || Math.min(W * 0.86, 128), maxH);
    return { ...l, cx, cy, letters: l.letters.map((q) => ({ ...q, x: q.cx + cx, y: q.cy + cy })) };
  }

  // o.from = where the stars come from, o.calm = no light or smoke of its own, o.fall = seconds to fall away, o.candy = red and white stripes
  letter(plan, i, t, until, colA, colB, o = {}) {
    const L = plan.letters[i], h = L.h, [fx, fy] = o.from || [L.x, L.y], fall = o.fall || 2;
    const spacing = Math.max(0.235, h * 0.0175);
    const n = Math.min(L.cols ? 760 : 420, Math.max(o.calm ? 16 : 26, (L.len / spacing) * 1.55 * this.quality));
    const fat = L.solid ? 0.012 : 0.017, size = Math.min(0.33, 0.125 + h * 0.0082);
    const group = this.p.spawn(n, until + fall * 1.3, (k, set) => {
      const main = k % 3 !== 2, at = Math.floor(((k + this.R() * 0.4) / n) * (L.pts.length - 0.01)) % L.pts.length, q = L.pts[at];
      const a = this.r(0, 6.283), off = main ? h * 0.004 : h * fat * Math.sqrt(this.R()) * 1.5;
      let mix = Math.min(1, Math.max(0, 0.5 - (q[1] - L.cy) / h + this.r(-0.12, 0.12)));
      if (o.candy) { const s = (((q[0] * 0.62 + q[1]) / Math.max(2.2, h * 0.3)) % 1 + 1) % 1; mix = s < 0.56 ? 0 : 0.92; }
      const col = L.cols ? L.cols[at].map((v) => v * 1.9 + 0.03) : colA.map((v, j) => (v * (1 - mix) + colB[j] * mix) * (main ? 1.75 : 1.05)); // emoji keep their own colours
      set([fx + this.r(-0.3, 0.3), fy + this.r(-0.3, 0.3), 0], t + this.r(0, 0.05),
        [this.r(-2.4, 2.4), this.r(-1.5, 2.6), this.r(-1, 1)], fall * this.r(0.75, 1.25), col, 1.05, [1.0, 0.42, 0.12], 5.2,
        size * (main ? 1 : 0.66), 0.34, KIND.TEXT, this.R(), [q[0] + plan.cx + Math.cos(a) * off, q[1] + plan.cy + Math.sin(a) * off, this.r(-0.4, 0.4), until - t + this.r(-0.12, 0.3) * Math.min(1, fall / 2)]);
    });
    if (o.calm) return group;
    this.flash(L.x, L.y, colA, 0.4, t, Math.min(0.62, 0.2 + h * 0.02));
    this.sky.smoke(L.x, L.y, h * 0.75, 0.22, t + 0.2);
    // steady light while the letters hang there
    for (let s = t + 0.35; s < until; s += 0.45) this.sky.light(L.x, L.y, colA.map((v) => v / Math.max(...colA)), 0.075, s, 0.4);
    return group;
  }

  // a big tree made of hanging stars, for the last moment of the Christmas show; returns its parts like letters
  tree({ cx = 0, cy = 50, h = 30 } = {}) {
    const W = h * 0.36, part = (pts, len) => ({ pts, len, h: h * 0.5, w: W, cx: 0, cy: 0, x: cx, y: cy }), P = [], row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    const tier = (lo, hi, w) => [...row(26, (q) => [-w * (1 - q) ** 0.75, lo + (hi - lo) * q]), ...row(26, (q) => [w * (1 - q) ** 0.75, lo + (hi - lo) * q]), ...row(18, (q) => [w * (q * 2 - 1), lo + Math.sin(q * 3.1416) * -h * 0.025])];
    const T = [[-0.42, -0.06, 1], [-0.17, 0.17, 0.74], [0.06, 0.4, 0.5]].map(([a, b, w]) => part(tier(a * h, b * h, w * W), h * 1.35)); P.push(...T.map((p) => ({ ...p, tone: 'green' })));
    P.push({ ...part([...row(8, (q) => [-h * 0.035, -h * (0.5 - q * 0.07)]), ...row(8, (q) => [h * 0.035, -h * (0.5 - q * 0.07)])], h * 0.2), tone: 'amber' });
    const balls = [[-0.24, -0.34, 'red'], [0.02, -0.37, 'gold'], [0.25, -0.33, 'sky'], [-0.11, -0.24, 'pink'], [0.13, -0.23, 'red'], [-0.15, -0.1, 'gold'], [0.17, -0.09, 'pink'], [0.01, -0.03, 'red'], [-0.07, 0.12, 'sky'], [0.08, 0.14, 'gold']];
    for (const [x, y, c] of balls) P.push({ ...part(row(7, (q) => [x * h + Math.cos(q * 6.283) * h * 0.017, y * h + Math.sin(q * 6.283) * h * 0.017]), h * 0.16), tone: c });
    const pt = (j) => { const a = 1.5708 + (j * 6.283) / 10, m = (j % 2 ? 0.42 : 1) * h * 0.075; return [Math.cos(a) * m, h * 0.47 + Math.sin(a) * m]; };
    P.push({ ...part(row(60, (q) => { const k = Math.min(9.999, q * 10), j = Math.floor(k), f = k - j, a = pt(j), b = pt(j + 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }), h * 0.8), tone: 'gold', star: true });
    return { letters: P, cx, cy };
  }
}
