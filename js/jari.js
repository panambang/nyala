import { Ground, U, RING } from './ground.js';
import { KIND } from './gl.js';
import { Clock, SCALE } from './show.js';
import { C } from './fireworks.js';
import { Sound, buzz } from './audio.js';
import { Musik } from './lagu.js';
import { musimNatal } from './natal.js';
import { HUKUMAN } from './hukuman.js';
import { start, soundButton, pauseWhenHidden, stayAwake, sorry, calm } from './loop.js';

const $ = (id) => document.getElementById(id), R = Math.random, r = (a, b) => a + R() * (b - a);
const COLORS = [C.pink, C.sky, C.lemon, C.green, C.amber, C.violet, C.teal, C.red, C.silver, C.lime];
const TEAM = [{ nama: 'Merah', col: C.red }, { nama: 'Biru', col: C.sky }];
const MODES = { satu: 'Satu kena', tim: 'Bagi tim', urut: 'Urutan' };
const FLAME = [1, 0.62, 0.26], touch = navigator.maxTouchPoints > 1, HOLD = 1.5;

// fair pick: the phone's own secure random numbers, no bias
const dice = (n) => { const a = new Uint32Array(1), lim = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
const shuffle = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = dice(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// ---- choices ----
const choice = (box, group, list, first) => {
  for (const [k, v] of Object.entries(list)) { const l = document.createElement('label'), i = document.createElement('input'); Object.assign(i, { type: 'radio', name: group, value: k, checked: k === first }); const s = document.createElement('span'); s.textContent = v.nama || v; l.append(i, s); $(box).append(l); }
};
let saved = {}; try { saved = JSON.parse(localStorage.getItem('nyala-jari')) || {}; } catch { /* private mode */ }
choice('mode', 'mode', MODES, MODES[saved.mode] ? saved.mode : 'satu'); choice('hukuman', 'hukuman', HUKUMAN, HUKUMAN[saved.hukuman] ? saved.hukuman : 'tantangan');
const pick = (g) => document.querySelector(`input[name=${g}]:checked`).value;
const showBox = () => { $('kotak-hukuman').hidden = pick('mode') !== 'satu'; };
showBox();
$('menu').addEventListener('change', () => { showBox(); sound.tick(); buzz(8); try { localStorage.setItem('nyala-jari', JSON.stringify({ mode: pick('mode'), hukuman: pick('hukuman') })); } catch { /* private mode */ } });
const bags = {};
const draw = (k) => { if (!bags[k]?.length) bags[k] = shuffle(HUKUMAN[k].isi); return bags[k].pop(); };

// ---- scene ----
let G; const sound = new Sound(), clock = new Clock(sound);
try { G = new Ground($('lantai'), { maxPixels: 1.3e6, natal: musimNatal, onLost: () => sorry('Grafiknya terhenti. Muat ulang halamannya, ya.') }); } catch (e) { console.error(e); sorry(); throw e; }
if (calm) G.shake = () => {};
soundButton($('suara'), sound); pauseWhenHidden(sound);

const musik = new Musik(sound), LAGUNYA = musimNatal ? 'jingle' : 'nyala', BAIT = musimNatal ? 64 : 0, main = (level = 1, at = 0.15, from = 0, vol = 0.55) => musik.play(LAGUNYA, { at: clock.now() + at, level, from, vol }); // BAIT = where the chorus starts
if (musimNatal) document.body.classList.add('natal');
let detak = 0;
let state = 'menu', P = [], stableAt = 0, plan = null, hiss = null, night = null, amb = 1, mode = 'satu', hint = '';
const demo = { x: 0, y: 0, rot: 0.25, scale: 2, burnt: 0, drawn: 1, dead: 0, cracker: 1, col: C.gold, glow: 0.35, seed: 2, t0: 0, fl: 1 };

const say = (t, top = false, small = '') => {
  const k = t + top + small; if (k === hint) return; hint = k;
  const el = $('petunjuk'); el.textContent = t; el.classList.toggle('atas', top); if (small) { const s = document.createElement('small'); s.textContent = small; el.append(s); }
};
function tag(p, text, cls, dy = 0) { // a word next to a finger, on the side with room
  p.tag?.remove(); if (!text) { p.tag = null; return; }
  const s = document.createElement('span'), i = document.createElement('i'), [x, y] = G.toClient(p.x, p.y), up = y > 170, w = innerWidth;
  i.textContent = text; s.className = cls; s.append(i); $('tanda').append(s); p.tag = s;
  const half = i.offsetWidth / 2 + 14; s.style.transform = `translate(${Math.min(w - half, Math.max(half, x))}px,${y + (up ? -1 : 1) * (92 + dy)}px)`;
}

// ---- fingers ----
const aim = (p) => Math.atan2(-(0 - p.x), 0 - p.y) + (Math.hypot(p.x, p.y) < 12 ? 0.6 : 0); // the cracker points to the middle, away from the hand
function add(id, cx, cy) {
  if (state !== 'tunggu') return;
  if (P.length >= 10) return;
  const now = clock.now(), used = new Set(P.map((p) => p.i)), i = COLORS.findIndex((_, k) => !used.has(k)), [x, y] = G.fromClient(cx, cy);
  const p = { id, i, x, y, tx: x, ty: y, col: COLORS[i], scale: 1, burnt: 0, drawn: 0, dead: 0, cracker: 1, glow: 1, seed: r(0, 9), born: now, down: true, fl: 1, out: 0 };
  p.rot = p.tr = aim(p); P.push(p); stableAt = now;
  sound.bell(sound.t, SCALE[Math.min(15, 2 + P.length * 1)], { vol: 0.42, dur: 1.6 }); sound.tick(sound.t, 900, 0.2); buzz(18);
  G.light(x, y, 6, p.col, 3.2, now, 0.22, 0.01); G.push(x, y, 26, 26);
  G.parts.spawn(26, now + 1.3, (k, set) => { const a = (k / 26) * 6.283, s = r(16, 30); set([x + Math.cos(a) * 5, y + Math.sin(a) * 5, 0.6], now, [Math.cos(a) * s, Math.sin(a) * s, r(3, 14)], r(0.4, 0.95), p.col.map((v) => v * 2.4 + 0.1), 3.2, p.col, 26, 0.24, 0.09, KIND.STAR, R(), [0.4, 0, 0, 0.2]); });
}
function drop(p) {
  p.down = false; const now = clock.now();
  if (state === 'tunggu') { P = P.filter((q) => q !== p); tag(p); stableAt = now; ghosts.push({ ...p, gone: now }); sound.dud(sound.t, { vol: 0.22 }); }
  else if (state === 'bakar' && now < plan.firstOut) cancel(p);
}
const ghosts = [];
function cancel(p) {
  const now = clock.now(); hiss?.stop(); hiss = null; state = 'tunggu'; plan = null; stableAt = now + 1.3; musik.stop(0.05); main(1, 1.5); sound.dud(sound.t, { vol: 0.7 }); buzz([30, 40, 30]);
  puff(p.x, p.y, now, 0.7); P = P.filter((q) => q !== p); ghosts.push({ ...p, gone: now }); note = ['Sumbu kecabut!', now + 1.8];
}
let note = null;

const el = $('lantai'), opt = { passive: false };
el.addEventListener('touchstart', (e) => { e.preventDefault(); for (const t of e.changedTouches) add(t.identifier, t.clientX, t.clientY); }, opt);
el.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) { const p = P.find((q) => q.id === t.identifier && q.down); if (p) [p.tx, p.ty] = G.fromClient(t.clientX, t.clientY); } }, opt);
const lift = (e) => { e.preventDefault(); for (const t of e.changedTouches) { const p = P.find((q) => q.id === t.identifier && q.down); if (p) drop(p); } };
el.addEventListener('touchend', lift, opt);
el.addEventListener('touchcancel', (e) => {
  const many = P.filter((p) => p.down).length; lift(e);
  if (many >= 3 && (state === 'tunggu')) note = [many >= 5 ? 'HP ini menyerah' : 'Diganggu gestur HP', clock.now() + 5, many >= 5 ? `Layarnya cuma kuat ${Math.min(5, navigator.maxTouchPoints)} jari. Kurangi satu.` : 'Matikan gestur 3 jari buat screenshot di Setelan, terus coba lagi.'];
}, opt);
for (const g of ['gesturestart', 'contextmenu']) document.addEventListener(g, (e) => e.preventDefault());
// with a mouse: click to put a finger down, click it again to take it away
let mid = 1000;
el.addEventListener('mousedown', (e) => {
  if (e.button) return; const [x, y] = G.fromClient(e.clientX, e.clientY), hit = P.find((p) => p.down && Math.hypot(p.x - x, p.y - y) < RING);
  if (hit && state === 'tunggu') drop(hit); else add('m' + mid++, e.clientX, e.clientY);
});

// ---- the round, planned the moment the fuses are lit ----
function light(now) {
  state = 'bakar'; mode = pick('mode'); const n = P.length, T0 = now + 0.3, order = shuffle(P);
  plan = { T0, outs: [], order };
  let t = T0 + (mode === 'satu' ? 2.6 : 2.2);
  if (mode === 'satu') {
    plan.win = order[n - 1];
    for (let i = 0; i < n - 2; i++) { plan.outs.push([t, order[i]]); t += Math.max(0.4, 0.72 - i * 0.06) * r(0.85, 1.2); }
    plan.duel = t - 0.1; t += n > 1 ? r(1.5, 2.1) : 0; plan.outs.push([t, order[n - 2]]); plan.hush = t + 0.16; plan.boom = t + 1.05; plan.firstOut = plan.outs[0][0];
  } else { plan.hush = t; plan.boom = t + 0.55; plan.firstOut = t; }
  sound.strike(sound.t, 0.5); hiss = sound.fuse(sound.t + 0.05, 0.16 + Math.min(0.22, n * 0.03)); buzz([12, 30, 20]);
  for (const p of P) { G.light(p.x, p.y, 7, FLAME, 2.2, now, 0.2, 0.012); p.wasDown = true; tag(p); }
  say('');
}

function puff(x, y, now, k = 1) {
  G.smoke(x, y, 13 * k, 0.75 * k, now, 1.3);
  G.parts.spawn(16, now + 0.9, (i, set) => { const a = r(0, 6.283), s = r(2, 16); set([x + Math.cos(a) * 2, y + Math.sin(a) * 2, 0.8], now, [Math.cos(a) * s, Math.sin(a) * s, r(4, 16)], r(0.25, 0.7), [1.6, 0.7, 0.25], 2.6, [0.6, 0.12, 0.02], 34, 0.15, 0.06, KIND.STAR, R(), [0.7, 0, 0, 0]); });
}
const tipOf = (p) => { const u = 0.955 * (1 - p.burnt) * 6.283, k = RING + 0.26 * Math.sin(u * 3 + p.seed) + 0.15 * Math.sin(u * 7 - p.seed * 2), x = Math.sin(u) * k * p.scale, y = Math.cos(u) * k * p.scale, s = Math.sin(p.rot), c = Math.cos(p.rot); return [p.x + x * c - y * s, p.y + x * s + y * c]; };

function die(p, now, i) {
  p.out = now; hiss?.level(0.08 + 0.05 * P.filter((q) => !q.out).length);
  const [x, y] = tipOf(p); puff(x, y, now); sound.dud(sound.t, { vol: 0.62, pan: (p.x / G.hw) * 0.7 }); sound.bell(sound.t, SCALE[Math.max(0, 7 - i)], { vol: 0.12, dur: 0.9 });
  tag(p, 'Aman', 'aman', -8); if (p.down) buzz(22);
}

function bang(p, now, big, col = C.gold, col2 = C.red) { // big = 1 for the real one
  const { x, y } = p, s = big, N = Math.round(60 + 420 * s);
  p.cracker = 0; if (s > 0.8) p.drawn = 0;
  G.parts.spawn(N, now + 3.4, (i, set) => {
    const y0 = r(0.02, 1), q = Math.sqrt(1 - y0 * y0), a = i * 2.39996, v = (34 + 92 * s) * r(0.35, 1), c = i % 4 ? col : col2;
    set([x, y, 1.2], now, [Math.cos(a) * q * v, Math.sin(a) * q * v, y0 * v * 0.85], r(0.7, 1.3) * (0.7 + s * 0.9), c.map((k) => k * (2 + s * 1.4) + 0.15), 1.75, i % 5 ? [1, 0.32, 0.06] : col2, 38, r(0.2, 0.36) + s * 0.1, 0.13 + s * 0.13, KIND.STAR, R(), [0.5, 0, i % 3 ? 0 : 1.1 * s, 0.45]);
  });
  if (s > 0.8) {
    G.parts.spawn(150, now + 4.2, (i, set) => { const a = r(0, 6.283), v = r(6, 58); set([x, y, 1], now + r(0, 0.06), [Math.cos(a) * v, Math.sin(a) * v, r(20, 74)], r(1.8, 3.8), [2.2, 1.1, 0.35], 0.9, [1, 0.16, 0.02], 46, 0.24, 0.12, KIND.STAR, R(), [0.8, 0, 0, 0.6]); });
    G.parts.spawn(1, now + 0.4, (i, set) => set([x, y, 3], now, [0, 0, 0], 0.26, [14, 11, 7.5], 1, [8, 4, 1.4], 0, 15, 0, KIND.STAR, 0.5, [0, 0, 0, 0]));
    G.light(x, y, 16, [1, 0.86, 0.62], calm ? 12 : 40, now, 0.11, 0.0052); G.light(x, y, 9, FLAME, 6.5, now + 0.05, 0.7, 0.0045);
    G.shock(x, y, 1, now); G.shake(calm ? 0.8 : 3.6, now); G.push(x, y, 175, 110); G.flash = calm ? 0.1 : 0.5; G.kick = calm ? 0 : 0.07; G.burn = [x, y, 21, 1];
    for (let i = 0; i < 190; i++) { const a = r(0, 6.283), v = r(8, 118); G.scrap(x + Math.cos(a) * 2, y + Math.sin(a) * 2, [Math.cos(a) * v, Math.sin(a) * v, r(16, 66)]); }
    G.smoke(x, y, 34, 1.15, now + 0.05, 2.4); G.smoke(x + 9, y + 6, 24, 0.8, now + 0.12, 3); G.smoke(x - 8, y - 5, 26, 0.8, now + 0.18, 2.7);
    const t = sound.t; sound.boom(t, { size: 2.1, vol: 1.15 }); sound.boom(t + 0.03, { size: 0.8, vol: 0.7 }); sound.crackle(t + 0.12, { vol: 0.7, long: true }); sound.crackle(t + 0.6, { vol: 0.42, long: true }); sound.sizzle(t + 0.2, 3.2, { vol: 0.16 });
    ['D4', 'F#4', 'A4', 'D5'].forEach((k, i) => sound.bell(t + 0.75 + i * 0.09, k, { vol: 0.3, dur: 2.6 }));
    buzz([220, 50, 110, 50, 60]);
  } else {
    G.light(x, y, 8, col, 6, now, 0.3, 0.006); G.push(x, y, 60, 46); G.shake(0.5, now); G.smoke(x, y, 15, 0.5, now, 1.4);
    for (let i = 0; i < 16; i++) { const a = r(0, 6.283), v = r(8, 50); G.scrap(x, y, [Math.cos(a) * v, Math.sin(a) * v, r(10, 36)]); }
    if (p.down) buzz(40);
  }
}

function finish(now) { // what happens at the end of the fuse
  hiss?.stop(sound.t, 0.05); hiss = null; state = 'hasil'; plan.done = []; main((t) => (t < now + 12 ? 2 : 1), mode === 'satu' ? 1.15 : mode === 'tim' ? 0.7 : P.length * 0.5 + 0.4, BAIT, 0.6); // and everybody sings
  if (mode === 'satu') { const w = plan.win; P.forEach((p) => tag(p)); bang(w, now, 1); tag(w, 'KENA!', 'kena', -52); plan.done.push([now + 1.25, () => card(w)]); }
  else if (mode === 'tim') {
    const n = P.length, flip = dice(2); plan.order.forEach((p, i) => { p.team = TEAM[(i + flip) % 2]; });
    sound.boom(sound.t, { size: 1.3, vol: 0.9 }); ['D4', 'A4', 'D5', 'F#5'].forEach((k, i) => sound.bell(sound.t + 0.1 + i * 0.07, k, { vol: 0.28, dur: 2 }));
    for (const p of P) { p.to = p.team.col; p.burnt = 0; bang(p, now, 0.12, p.team.col, C.silver); tag(p, p.team.nama, 'besar', 6); p.tag.style.fontSize = '26px'; }
    const a = P.filter((p) => p.team === TEAM[0]).length; plan.done.push([now + 1.7, () => card(null, `${a} merah lawan ${n - a} biru`, 'Bagi tim')]);
  } else {
    plan.order.forEach((p, i) => plan.done.push([now + i * 0.5, (t) => { bang(p, t, 0.12, p.col, C.silver); p.done = true; p.burnt = 0; tag(p, String(i + 1), 'besar', 4); sound.boom(sound.t, { size: 0.6, vol: 0.6 }); sound.bell(sound.t, SCALE[Math.min(15, 3 + i)], { vol: 0.4, dur: 1.8 }); }]));
    const t = now + P.length * 0.5 + 0.8; plan.done.push([t, () => card(null, 'Mulai dari nomor 1.', 'Urutan jadi')]);
  }
}

function card(w, text, label) {
  const k = pick('hukuman'), c = $('kartu'), y = w ? G.toClient(w.x, w.y) : [0, 0], fill = () => { $('isi').textContent = text || draw(k) || 'Terserah yang lain, kamu dapat apa.'; };
  fill(); $('jenis').textContent = label || (k === 'polos' ? 'Kamu kena' : HUKUMAN[k].nama); $('ganti').hidden = !w || k === 'polos'; $('ganti').onclick = () => { fill(); sound.tick(); sound.bell(sound.t, 'A5', { vol: 0.16 }); buzz(10); clear(); };
  const ys = P.map((p) => G.toClient(p.x, p.y)).filter((q) => Math.abs(q[0] - innerWidth / 2) < 250).map((q) => q[1]); // only players the card could cover
  const low = w ? y[1] < innerHeight / 2 : !ys.length || innerHeight - Math.max(...ys) > Math.min(...ys) - 60; // the side with room
  c.className = (low ? 'bawah' : 'puncak') + (w && w.x > 0 ? ' kiri' : ' kanan') + (w ? '' : ' tipis'); c.hidden = false; setTimeout(clear, 440);
  function clear() { // the big word must not hide behind the card
    if (!w?.tag || c.hidden) return; const r = c.getBoundingClientRect(), i = w.tag.firstChild, m = new DOMMatrix(w.tag.style.transform), h = i.offsetHeight / 2 + 12, l = i.offsetWidth / 2; if (m.e + l < r.left || m.e - l > r.right || m.f + h < r.top - 8 || m.f - h > r.bottom + 8) return;
    w.tag.style.translate = `0 ${low ? r.top - 18 - h - m.f : r.bottom + 18 + h - m.f}px`;
  }
}

function reset() { // back to an empty street, with the mess left behind
  for (const p of P) tag(p); const now = clock.now(); if (!musik.on) main(1); else musik.level = 1; if (state === 'hasil') P.forEach((p) => p.drawn > 0 && ghosts.push({ ...p, gone: now }));
  P = []; plan = null; note = null; state = 'tunggu'; stableAt = now; $('kartu').hidden = true;
}
$('lagi').addEventListener('click', () => { sound.tick(); buzz(10); reset(); });
$('mulai').addEventListener('click', async () => {
  await sound.unlock(); sound.started = true; night ||= sound.night(0.03); stayAwake(); sound.strike(sound.t, 0.4); buzz(14);
  if (touch && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  $('menu').classList.add('pergi'); $('menu').inert = true; reset(); ghosts.push({ ...demo, gone: clock.now() });
});
$('pulang').addEventListener('click', (e) => { // from the game to the menu first, then out
  if (state === 'menu') return; e.preventDefault(); hiss?.stop(); hiss = null; if (state === 'bakar') musik.stop(0.1); reset(); musik.tempo = 1; musik.level = 0; state = 'menu'; demo.t0 = clock.now() + 0.3; say(''); $('menu').classList.remove('pergi'); $('menu').inert = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
});

function place() { // the title sits inside the big rope circle
  const w = innerWidth, h = innerHeight, land = w > h && h <= 560, bw = land ? w / 2 : w, top = land ? h : h - Math.min(h * 0.6, $('menu').querySelector('.panel').offsetHeight + 6), d = Math.max(150, Math.min(bw - 56, top - 92, 380)), cy = land ? h / 2 : 46 + (top - 46) / 2 + 20;
  demo.scale = d / 2 / U / (RING + 1.5); [demo.x, demo.y] = G.fromClient(land ? w / 4 : w / 2, cy);
  $('judul').style.setProperty('--ty', cy + 'px'); $('judul').style.setProperty('--ts', d * 0.162 + 'px');
}

// ---- every frame ----
function sparksAt(list, now) { // all fuse tips in one batch
  const jobs = []; for (const [p, k] of list) { const [x, y] = tipOf(p), n = Math.floor(k * 4.4 + R()); for (let i = 0; i < n; i++) jobs.push([x, y, k]); }
  if (!jobs.length) return;
  G.parts.spawn(jobs.length, now + 0.75, (i, set) => { const [x, y, k] = jobs[i], a = r(0, 6.283), v = r(6, 34) * (0.6 + k * 0.4); set([x, y, 0.9], now - R() * 0.016, [Math.cos(a) * v, Math.sin(a) * v, r(6, 34)], r(0.14, 0.5), [3, 2.1, 1.1], 3.4, [1.3, 0.36, 0.05], 44, r(0.12, 0.22), 0.07, KIND.STAR, R(), [0.6, 0, 0, 0.1]); });
}

function frame(now, dt) {
  musik.tick(now);
  const still = [], spark = [], rings = [], k = (s) => 1 - Math.exp(-dt * s), flick = () => 0.75 + R() * 0.5;
  let want = 1;

  if (state === 'menu') {
    const q = (now - demo.t0) / 9; demo.drawn = Math.min(1, Math.max(0, now - demo.t0) * 1.6); demo.cracker = q < 1 ? Math.min(1, Math.max(0, now - demo.t0) * 3) : 0; demo.burnt = Math.min(1, Math.max(0, q));
    if (q > 0.02 && q < 1) spark.push([demo, 1]);
    if (q >= 1 && !demo.pop) { demo.pop = true; const s = Math.sin(demo.rot), c = Math.cos(demo.rot), L = (RING + 6) * demo.scale, at = { x: demo.x - s * L, y: demo.y + c * L, down: false }; bang(at, now, 0.3, C.gold, C.red); demo.cracker = 0; sound.started && sound.boom(sound.t, { size: 0.7, vol: 0.5 }); }
    if (q > 1.16) { demo.t0 = now; demo.pop = false; }
    rings.push(demo); want = 0.85;
  }

  if (state === 'tunggu') {
    const n = P.length, held = now - stableAt, hold = P.some((p) => String(p.id)[0] === 'm') ? HOLD + 0.9 : HOLD;
    if (note && now < note[1]) say(note[0], n > 0, note[2] || ''); else {
      note = null;
      if (!n) say(touch ? 'Semua taruh satu jari di sini' : 'Klik beberapa tempat', false, touch ? 'Minimal dua orang. ' + (navigator.maxTouchPoints < 10 ? `HP ini baca sampai ${navigator.maxTouchPoints} jari.` : '') : 'Tiap klik jadi satu jari. Di HP, pakai jari beneran.');
      else if (n === 1) say('Ajak yang lain', true); else say('Tahan. Jangan diangkat.', true);
    }
    const q = n > 1 ? Math.min(1, Math.max(0, held) / hold) : 0;
    for (const p of P) { p.glow = 0.8 + 0.35 * Math.sin(now * 5 + p.i) + q * 1.6; p.burnt += (0 - p.burnt) * k(9); }
    if (n > 1) { const s = Math.floor(q * 4); if (s !== plan?.s && held > 0.1) { plan = { s }; if (s && s < 4) sound.tick(sound.t, 700 + s * 260, 0.16); } if (held >= hold) light(now); }
  }

  if (state === 'bakar') {
    const { T0, boom, hush, duel, outs, win } = plan, left = P.filter((p) => !p.out), q = Math.min(1, Math.max(0, (now - T0) / (boom - T0)));
    while (outs.length && now >= outs[0][0]) { const [, p] = outs.shift(); die(p, now, P.length - left.length); }
    const two = mode === 'satu' && now > duel && now < hush, s = Math.sin((now - (duel || 0)) * 6.4);
    P.forEach((p) => { if (p.out) return; p.burnt = q; p.fl = 1; p.glow = 0.7 + 0.3 * Math.sin(now * 9 + p.i); });
    if (two) { const [a, b] = left; if (b) { a.fl = s > 0 ? 1.15 : 0.13; b.fl = s > 0 ? 0.13 : 1.15; if (Math.sign(s) !== plan.sg) { plan.sg = Math.sign(s); sound.tick(sound.t, s > 0 ? 1500 : 1100, 0.14); } } }
    if (now > hush) { for (const p of left) p.fl = mode === 'satu' ? 0.35 : 0.5; if (!plan.quiet) { plan.quiet = true; hiss?.level(0.05, sound.t, 0.2); } }
    if (now > T0) for (const p of left) spark.push([p, p.fl]);
    want = mode === 'satu' ? Math.max(0.1, 0.72 - 0.5 * q - (now > (duel || 1e9) ? 0.24 : 0)) : 0.5;
    if (now > hush) { want = 0.05; if (musik.on) musik.stop(0.03); } // the music breaks off in the middle of the line
    else { musik.tempo = 1 + 1.05 * Math.pow(q, 1.25); musik.level = two ? 0 : q > 0.3 ? 2 : 1; const p = musik.pos(now), k = p === null ? 0 : Math.floor(p / 2 + 0.05); if (k !== detak && now >= T0) { detak = k; sound.thump(sound.t, 0.24 + 0.2 * q, 62); buzz(14); G.beat = now; } } // the heart beats with the song
    if (now >= boom) finish(now);
  }

  if (state === 'hasil') {
    plan.done = plan.done.filter(([t, f]) => (now >= t ? (f(now), false) : true));
    want = 0.72; for (const p of P) { p.glow = mode === 'satu' ? 0.9 : 1.5; if (p === plan.win) continue; if (mode !== 'satu' && !p.done && mode === 'urut') spark.push([p, 0.25]); }
  }

  // movement, colours, afterlife
  for (const p of P) {
    if (Math.hypot(p.tx - p.x, p.ty - p.y) > 0.02) { const mx = p.x, my = p.y; if (state !== 'hasil') { p.x += (p.tx - p.x) * k(24); p.y += (p.ty - p.y) * k(24); } if (Math.hypot(p.x - mx, p.y - my) / Math.max(dt, 0.001) > 60 && state === 'tunggu') stableAt = Math.max(stableAt, now - 0.4); if (Math.hypot(p.x - mx, p.y - my) > 0.5) G.push(p.x, p.y, 7, 12); }
    const t = aim(p); let d = t - p.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); if (state === 'tunggu') p.rot += d * k(5);
    if (p.to) p.col = p.col.map((v, i) => v + (p.to[i] - v) * k(8));
    if (!(p === plan?.win && state === 'hasil')) p.drawn = Math.min(1, (now - p.born) * 3.4);
    p.dead += ((p.out ? 1 : 0) - p.dead) * k(7); p.warm = Math.min(1, (p.warm || 0) + dt * 1.1);
    if (p.drawn > 0) rings.push(p);
    if (!p.out && p.drawn > 0) still.push({ x: p.x, y: p.y, z: 5, color: p.col, power: (state === 'hasil' ? 0.6 : 0.36) * (0.5 + p.glow * 0.5) * Math.max(0.12, amb), fall: 0.013 });
  }
  for (let i = ghosts.length - 1; i >= 0; i--) { const g = ghosts[i], a = (now - g.gone) / 0.4; if (a >= 1) { ghosts.splice(i, 1); continue; } rings.push({ ...g, drawn: g.drawn * (1 - a), cracker: g.cracker * (1 - a), glow: g.glow * (1 - a) }); }
  for (const [p, f] of spark) { const [x, y] = tipOf(p); still.push({ x, y, z: 3.4, color: FLAME, power: 1.5 * f * flick(), fall: 0.0085 }); }
  sparksAt(spark, now);
  const pulse = G.beat ? Math.exp(-(now - G.beat) * 7) : 0;
  amb += (want - amb) * k(want < amb ? 5 : 1.6); G.amb = amb * (1 + pulse * 0.35);
  G.flash *= Math.exp(-dt * 13); G.kick *= Math.exp(-dt * 5.5); G.burn[3] *= state === 'hasil' ? 1 : Math.exp(-dt * 0.25);
  G.render(now, dt, rings, still);
}

place(); demo.t0 = 0.2;
document.fonts?.ready.then(place);
$('menu').addEventListener('change', place);
start({ sky: null, stage: G.stage, sound, clock, frame, onResize: (f) => { G.resize(f); place(); }, extra: { G, add, drop, get P() { return P; }, get state() { return state; }, get plan() { return plan; } } });
if (!new URLSearchParams(location.search).has('uji')) demo.t0 = clock.now() + 0.4;
