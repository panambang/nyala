import { Sky } from './sky.js';
import { Show, Clock } from './show.js';
import { C } from './fireworks.js';
import { Sound } from './audio.js';
import { Musik } from './lagu.js';
import { musimNatal } from './natal.js';
import { malamTahunBaru, zonaSini } from './jam.js';
import { start, soundButton, pauseWhenHidden, calm } from './loop.js';

const $ = (id) => document.getElementById(id), g = $('ledak'), NS = 'http://www.w3.org/2000/svg';
for (let i = 0; i < 18; i++) { // the burst printed on the first box
  const a = (i / 18) * 6.283, l = document.createElementNS(NS, 'path'), r1 = i % 2 ? 46 : 38, r2 = i % 2 ? 62 : 72;
  l.setAttribute('d', `M${138 + Math.cos(a) * r1 * 0.72} ${52 + Math.sin(a) * r1 * 0.72}L${138 + Math.cos(a) * r2 * 0.72} ${52 + Math.sin(a) * r2 * 0.72}`); l.setAttribute('stroke', ['#d91e18', '#1a100c', '#fff2d2'][i % 3]); g.append(l);
}

{ // the face on the photo box, in sparks
  const titik = (x, y, r, c) => { const d = document.createElementNS(NS, 'circle'); d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', y.toFixed(1)); d.setAttribute('r', r); d.setAttribute('fill', c); $('muka').append(d); };
  for (const [cx, cy, s, col, seri] of [[34, 52, 25, ['#ffb52e', '#ffd98a'], 0], [82, 46, 31, ['#ff7fae', '#ffd0e0'], 1]]) {
    for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283; titik(cx + Math.cos(a) * s * 0.86, cy + Math.sin(a) * s, i % 3 ? 1.5 : 2, col[i % 2]); }
    for (const m of [-1, 1]) for (let i = 0; i < 5; i++) { const a = 3.5 + i * 0.57; titik(cx + m * s * 0.36 + Math.cos(a) * s * 0.17, cy - s * 0.12 + Math.sin(a) * s * 0.17, 1.5, '#fff8e4'); }
    for (let i = 0; i < 11; i++) { const a = 0.35 + (i / 10) * 2.44; titik(cx + Math.cos(a) * s * 0.5, cy + s * 0.16 + Math.sin(a) * s * 0.42, 1.7, '#fff8e4'); }
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = s * (1.14 + ((i * 7) % 5) * 0.07); titik(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r, 0.9, seri ? '#8db8ff' : col[0]); }
  }
}

{ // the line of light on the other one: a heart drawn in one go, the sparkler is still at its end
  const garis = (d, w, c, o = 1) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('stroke-width', w); p.setAttribute('stroke', c); p.setAttribute('opacity', o); $('coretan').append(p); }, hati = 'M50 84C30 66 10 52 11 32 12 12 38 8 49 29 58 6 88 8 90 31 91 46 80 58 67 68';
  garis(hati, 17, '#ff9a1f', 0.16); garis(hati, 10, '#ffa62e', 0.42); garis(hati, 5.5, '#ffd97c'); garis(hati, 2.6, '#fffdf3'); const ekor = (x, y, n, r0, r1, w, c) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.2, r = r1 * (i % 2 ? 1 : 0.66); garis(`M${(x + Math.cos(a) * r0).toFixed(1)} ${(y + Math.sin(a) * r0).toFixed(1)}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`, w, c); } };
  ekor(67, 68, 14, 3, 19, 1.7, '#ffe3a0'); for (const [x, y] of [[14, 22], [30, 14], [72, 12], [88, 42], [22, 55], [38, 74]]) ekor(x, y, 5, 4, 9, 1.1, '#ffc65c'); garis('M67 68h.01', 9, '#fffdf3');
}

const kotakMundur = $('mundur'), detik = () => { // the long box: time left until midnight
  const ms = Date.now(), t = malamTahunBaru(ms, zonaSini()), sisa = Math.ceil((t.at - ms) / 1000), p2 = (v) => String(v).padStart(2, '0'); kotakMundur.hidden = sisa > 31 * 86400;
  const teks = sisa > 0 ? `${p2(Math.floor(sisa / 3600))}:${p2(Math.floor(sisa / 60) % 60)}:${p2(sisa % 60)}` : `${t.tahun}!`, el = $('sisa'); if (el.children.length !== teks.length) el.replaceChildren(...[...teks].map((c) => Object.assign(document.createElement('i'), { className: c === ':' ? 'titik' : '' })));
  [...teks].forEach((c, i) => { if (el.children[i].textContent !== c) el.children[i].textContent = c; }); setTimeout(detik, 1000 - (ms % 1000) + 8);
}; detik();

if (musimNatal) { // snow on both lids
  document.body.classList.add('natal');
  document.querySelectorAll('.kotak:not(.lebar)').forEach((k, i) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 200 44'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', i ? 'salju balik' : 'salju');
    s.innerHTML = '<path d="M2 21C4 11 16 12 24 10 34 3 50 5 60 8 72 2 92 1 106 6 120 2 140 3 150 8 164 4 182 7 190 13 199 14 200 23 196 27 192 34 186 33 183 27 178 24 172 26 169 30 166 41 157 40 155 30 151 24 142 25 138 28 133 35 126 33 123 27 112 23 101 25 95 28 92 38 83 39 80 29 74 24 62 25 57 28 53 33 47 33 44 28 38 25 32 26 29 31 26 43 17 41 16 30 11 29 3 29 2 21z" fill="#c3d2e6"/><path d="M3 19C6 10 17 11 25 9 35 2 50 4 60 7 73 1 92 0 106 5 120 1 140 2 150 7 164 3 181 6 189 12 197 14 198 20 194 23 184 20 172 21 164 25 152 20 140 21 130 25 116 19 101 21 90 26 78 20 62 21 52 25 40 20 30 21 22 26 12 24 3 26 3 19z" fill="#fbfdff"/>'; k.append(s); });
}

const sound = new Sound(), clock = new Clock(sound), musik = new Musik(sound), LAGU0 = musimNatal ? 'wish' : 'nyala'; let sky = null;
soundButton($('suara'), sound); pauseWhenHidden(sound);
try { sky = new Sky($('langit'), { maxPixels: 1.2e6 }); } catch (e) { console.error(e); } // the two boxes still work without the sky
if (sky) {
  document.body.classList.add('ada-langit');
  if (calm) { sky.shake = () => {}; const f = sky.light.bind(sky); sky.light = (x, y, c, p, t, tau) => f(x, y, c, p * 0.45, t, tau * 1.5); }
  sky.season(musimNatal); let santaAt = 2.4;
  const show = new Show(sky, sound, { pal: musimNatal ? 'natal' : 'rame' }), fw = show.fw; let next = 0.6, k = 0;
  const wide = () => innerWidth > innerHeight && innerHeight <= 560;
  let tanda = { cy: 56, maxH: 25 }; // where the name fits: between the top edge and the boxes, with the line under it if there is room
  const tata = () => {
    if (wide()) { document.body.classList.remove('sempit'); document.body.style.removeProperty('--kata'); return; } const H = innerHeight, atap = document.querySelector('.etalase').getBoundingClientRect().top - 20, p = document.querySelector('header p').offsetHeight, muat = atap - p - 14 > H * 0.27;
    document.body.classList.toggle('sempit', !muat); document.body.style.setProperty('--kata', `${Math.min(atap - p, H * 0.4)}px`); const bawah = muat ? Math.min(atap - p, H * 0.4) - 12 : atap - 6, atas = H * 0.075, y = (px) => 76 - (px / H) * 100; tanda = { cy: (y(atas) + y(bawah)) / 2, maxH: Math.max(9, Math.min(25, y(atas) - y(bawah))) };
  }; tata(); document.fonts?.ready.then(tata);
  function write(now) { // the shop sign
    const p = fw.plan('NYALA', wide() ? { cx: -sky.unitsW * 0.26, cy: 50, maxW: sky.unitsW * 0.4, maxH: 26 } : { ...tanda, maxW: Math.min(sky.unitsW * 0.86, 104) }), end = now + 1.1 + 7.5;
    p.letters.forEach((L, i) => { const t = now + 1.1 + i * 0.16; fw.rocket(L.x * 0.5, L.x, L.y, t, 1.05, C.gold, 0.7); fw.letter(p, i, t, end, musimNatal ? C.red : C.lemon, musimNatal ? C.silver : C.red, { candy: musimNatal }); });
    next = end + 0.1;
  }
  const party = (now) => { const x = (Math.random() - 0.5) * sky.unitsW * 0.8, t = now + 1.1, a = show.col(), b = show.col(); const y = 52 + Math.random() * 22; fw.rocket(x * 0.6, x, y, t, 1.05, a, 0.7); fw.burst(['mum', 'peony', 'ring', 'willow', 'palm', 'heart', 'crackle'][k++ % 7], x, y, t, a, b, show.reach * (0.7 + Math.random() * 0.3)); };
  $('langit').addEventListener('pointerup', async (e) => { if (!sound.started) { sound.started = true; await sound.unlock(); musik.play(LAGU0, { at: clock.now() + 0.4, level: (t) => (t < 16 ? 0 : 1), vol: 0.6 }); } const [x, y] = sky.fromClient(e.clientX, e.clientY); show.pop(clock.now(), x, y); });
  let base = null, extra = 0, first = false; // the sign comes first, then a few shells, then the sign again
  start({ sky, sound, clock, onResize: (f) => { sky.resize(f); tata(); }, frame(now) {
    if (base === null) base = now; const t = now - base;
    if (t >= next) { if (extra < 3 && first) { party(now); extra++; next = t + 0.6; } else { extra = 0; first = true; write(now); next -= base; } }
    musik.tick(now); if (sky.natal) { const n = sky.natal; n.want = 0.5; n.beat = musik.lampu(now); n.place = wide() ? null : [-sky.unitsW * 0.24, 28.5]; if (t > santaAt) { santaAt = t + 17; n.fly(now, wide() ? { dur: 10, y: 66, rise: 3 } : { dur: 10, y: 27.5, rise: 3 }); } }
    show.sparkler(now); sky.render(now, { exposure: 1.3 });
  } });
}
