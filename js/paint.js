// Silhouettes drawn with canvas 2D, then lit by the fireworks in the shader.
import { rng } from './gl.js';
import { treeShape, hat, snowman, SNOWC } from './natal.js';

// red = far buildings, green = near buildings, blue = lit windows
// off = which part of a longer waterfront this is, for phones lying side by side
export function drawCity(w, h, halfW, unitsH, natal = false, off = null) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  c.setTransform(w / (2 * halfW), 0, 0, -h / unitsH, w / 2, h);
  c.globalCompositeOperation = 'lighter'; if (off) c.translate(-off, 0);
  const R = rng(27), span = off === null ? 130 : 230;

  c.fillStyle = '#f00';
  for (let x = -span; x < span;) {
    const bw = 1.6 + R() * 4.2, bh = 2.6 + Math.pow(R(), 2.2) * 10 * (0.55 + 0.45 * Math.cos(x * 0.045));
    c.fillRect(x, 0, bw, bh);
    if (R() > 0.72) c.fillRect(x + bw * 0.42, bh, bw * 0.16, 1 + R() * 2.4);
    x += bw * (0.75 + R() * 0.5);
  }

  const lights = (x, y, bw, bh, on, tone) => {
    const cols = Math.max(2, Math.floor(bw / 0.62)), rows = Math.floor(bh / 0.72);
    const gx = bw / cols, gy = bh / Math.max(1, rows);
    for (let r = 1; r < rows; r++) for (let k = 0; k < cols; k++) {
      if (R() > on) continue;
      c.fillStyle = `rgb(0,0,${Math.round(255 * (0.25 + R() * 0.75) * tone)})`;
      c.fillRect(x + k * gx + gx * 0.2, y + r * gy + gy * 0.2, gx * 0.56, gy * 0.42);
    }
  };
  const block = (x, bw, bh, on = 0.3) => {
    c.fillStyle = '#0f0'; c.fillRect(x, 0, bw, bh);
    const step = R();
    if (step > 0.6) c.fillRect(x + bw * 0.18, bh, bw * 0.64, 0.7 + R());
    if (step > 0.82) c.fillRect(x + bw * 0.47, bh, bw * 0.07, 2.2 + R() * 2);
    lights(x, 0, bw, bh, on, 0.85);
  };
  for (let x = -span; x < span;) {
    const near = Math.abs(x + 10.5) < 5.5 || (natal && Math.abs(x + 1.5) < 7); // room around Monas, and around the tree
    const bw = 2.2 + R() * 3.6, bh = near ? 1.2 + R() * 1.2 : 2.2 + Math.pow(R(), 1.7) * 9.5;
    block(x, bw, bh, 0.24 + R() * 0.4);
    x += bw + (R() > 0.7 ? R() * 1.8 : 0.06);
  }
  // Monas, a landmark most people here know
  const mx = -10.5;
  c.fillStyle = '#0f0';
  const poly = (...p) => { c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](mx + x, y)); c.closePath(); c.fill(); };
  poly([-3.1, 2.5], [-2.2, 1.5], [-1, 0.9], [-1, 0], [1, 0], [1, 0.9], [2.2, 1.5], [3.1, 2.5]);
  poly([-0.62, 2.5], [0.62, 2.5], [0.27, 13.6], [-0.27, 13.6]);
  poly([-0.85, 13.6], [0.85, 13.6], [0.62, 14.2], [-0.62, 14.2]);
  c.fillStyle = '#00f';
  poly([-0.42, 14.3], [-0.5, 14.9], [-0.1, 15.9], [0.1, 15.3], [0.45, 14.9], [0.36, 14.3]);
  c.fillStyle = '#007'; poly([-0.16, 2.9], [0.16, 2.9], [0.07, 13.2], [-0.07, 13.2]);
  // one tall tower with a mast on the other side
  c.fillStyle = '#0f0';
  c.fillRect(11.2, 0, 3.4, 13.2); c.fillRect(11.8, 13.2, 2.2, 1.5); c.fillRect(12.78, 14.7, 0.24, 4.2);
  lights(11.2, 0, 3.4, 13.2, 0.42, 1);
  c.fillStyle = '#00f'; c.fillRect(12.72, 18.7, 0.36, 0.36);
  if (natal) treeShape(c);
  // shoreline: a low line of small lamps
  c.fillStyle = '#0f0'; c.fillRect(-span, 0, span * 2, 0.55);
  for (let x = -span; x < span; x += 1.7 + R() * 1.6) { c.fillStyle = `rgb(0,0,${150 + R() * 105 | 0})`; c.fillRect(x, 0.62, 0.17, 0.2); }
  return cv;
}

// Friends on the pier, seen from behind. y up, one unit = one screen percent.
export const SPARKLER = { x: 0, y: 0 };
export function drawPier(w, h, halfW, unitsH, natal = false, siapa = null) { // siapa = only these friends, by number
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.setTransform(w / (2 * halfW), 0, 0, -h / unitsH, w / 2, h);
  const INK = '#000'; c.fillStyle = c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round';
  const deck = 4.6;
  c.fillRect(-140, 0, 280, deck - 0.55);
  c.fillRect(-140, deck - 0.35, 280, 0.4);
  for (let x = -138; x < 140; x += 7.7) { c.fillRect(x, 0, 0.62, deck + 1.5); c.beginPath(); c.arc(x + 0.31, deck + 1.55, 0.44, 0, 7); c.fill(); }

  if (natal) { // a night of snow on the planks and the posts
    c.fillStyle = SNOWC; c.beginPath(); c.moveTo(-140, deck - 0.2); for (let x = -140; x <= 140; x += 0.7) c.lineTo(x, deck + 0.3 + 0.16 * Math.sin(x * 1.3) + 0.12 * Math.sin(x * 0.47 + 2)); c.lineTo(140, deck - 0.2); c.fill();
    for (let x = -138; x < 140; x += 7.7) { c.beginPath(); c.ellipse(x + 0.31, deck + 1.86, 0.62, 0.42, 0, 0, 7); c.fill(); }
    snowman(c, 17.4, deck - 0.1); c.fillStyle = c.strokeStyle = INK;
  }
  let no = 0; const P = (fn, x, s = 1, lean = 0) => { if (siapa && !siapa.includes(++no)) return; c.save(); c.translate(x, deck - 0.1); c.rotate(lean); c.scale(s, s); fn(); c.restore(); c.fillStyle = c.strokeStyle = INK; };
  const line = (lw, ...p) => { c.lineWidth = lw; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const el = (x, y, rx, ry, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, 7); c.fill(); };
  const torso = (sh = 1.35, hip = 1.45, top = 4.2) => {
    c.beginPath(); c.moveTo(-hip, 0); c.bezierCurveTo(-hip * 1.05, 1.5, -sh * 0.86, 2, -sh, 3.2);
    c.bezierCurveTo(-sh, top - 0.25, -0.75, top - 0.05, -0.4, top + 0.12); c.lineTo(0.4, top + 0.12);
    c.bezierCurveTo(0.75, top - 0.05, sh, top - 0.25, sh, 3.2); c.bezierCurveTo(sh * 0.86, 2, hip * 1.05, 1.5, hip, 0); c.fill();
  };
  const head = (y = 5.25, r = 0.82) => { el(0, y, r * 0.88, r * 1.04); c.fillRect(-0.36, y - 1.35, 0.72, 1); };

  // 1: cap, leaning back on his hands
  P(() => { torso(1.45, 1.4); head(); if (!natal) { el(0, 5.62, 0.86, 0.72); line(0.42, -0.5, 5.45, 0.9, 5.4); } line(0.62, -1.25, 3.4, -2.05, 1.7, -2.2, 0.1); line(0.62, 1.25, 3.4, 1.95, 1.7, 2.1, 0.1); if (natal) hat(c, 0, 5.72, 0.84, -1); }, -12.6, 1, 0.03);
  // 2 and 3: two people leaning on each other, one with a hijab
  P(() => { torso(1.25, 1.4, 4); el(0, 5.0, 0.98, 1.2); c.beginPath(); c.moveTo(-0.98, 5.1); c.bezierCurveTo(-1.15, 3.8, -1.4, 3.4, -1.32, 2.7); c.lineTo(1.32, 2.7); c.bezierCurveTo(1.4, 3.4, 1.15, 3.8, 0.98, 5.1); c.fill(); }, -6.9, 0.97, -0.09);
  P(() => { torso(1.42, 1.35); head(5.28, 0.85); el(0, 5.7, 0.88, 0.66); line(0.66, -1.15, 3.4, -2.2, 2.7, -2.7, 2.2); if (natal) hat(c, 0, 5.75, 0.88, 1); }, -4.0, 1.03, 0.07);
  // 4: standing, both arms up
  P(() => {
    line(0.78, -0.5, 3.6, -0.72, 0); line(0.78, 0.5, 3.6, 0.7, 0);
    c.save(); c.translate(0, 3); torso(1.2, 0.92, 4); head(5.05, 0.78); el(0, 5.42, 0.8, 0.6); el(0.62, 5.05, 0.34, 0.85, 0.2);
    line(0.52, -1, 3.55, -2.15, 5, -2.35, 6.7); line(0.52, 1, 3.55, 2.05, 5.15, 2.05, 6.95); if (natal) hat(c, 0, 5.5, 0.8, 1); c.restore();
  }, 3.1, 0.93);
  // 5: holding a sparkler
  P(() => { torso(1.28, 1.38); head(5.2, 0.8); el(0, 5.62, 0.84, 0.62); el(0, 6.42, 0.42, 0.4); line(0.56, 1.05, 3.4, 2.3, 3.6, 3.05, 4.8); line(0.13, 3.05, 4.8, 3.75, 6.7);
    if (natal) for (const d of [-1, 1]) { line(0.17, d * 0.4, 5.9, d * 0.75, 6.9, d * 0.65, 7.7); line(0.14, d * 0.7, 6.75, d * 1.25, 7.25); line(0.14, d * 0.72, 7.15, d * 0.35, 7.6); } }, 9.2, 0.98, -0.02);
  SPARKLER.x = siapa && !siapa.includes(5) ? 1e6 : 9.2 + 3.75 * 0.98; SPARKLER.y = deck + 6.7 * 0.98 - 0.1;
  // drinks between them
  if (!siapa || siapa.includes(1)) { line(0.5, -9.6, deck, -9.6, deck + 0.75); line(0.24, -9.6, deck + 0.7, -9.6, deck + 1.35); }
  if (!siapa || siapa.includes(4)) line(0.62, 6.1, deck, 6.1, deck + 0.7);
  return cv;
}
