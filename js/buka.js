import { Sky } from './sky.js';
import { Show, Clock } from './show.js';
import { C } from './fireworks.js';
import { Sound, buzz } from './audio.js';
import { Musik } from './lagu.js';
import { decode, encode, normal } from './payload.js';
import { Percik, GAYA, bingkai } from './percik.js';
import { ambil } from './titip.js';
import { start, soundButton, pauseWhenHidden, stayAwake, sorry, calm } from './loop.js';

const $ = (id) => document.getElementById(id);
const gift = decode(location.hash) || normal({ to: 'Kamu', from: '', msg: 'Link ini kosong. Bikin punyamu sendiri, yuk.', occ: 'tahunbaru', pal: 'rame' });

// ---- write the label ----
$('dari').textContent = gift.from ? 'dari ' + gift.from : '';
document.title = `Kembang api buat ${gift.to}`;
$('kutip').hidden = !gift.msg; $('isi').textContent = gift.msg; $('ttd').textContent = gift.from; // the wish again, to read at leisure
$('penutup').textContent = { natal: `Selamat Natal, ${gift.to}!`, tahunbaru: `Selamat tahun baru, ${gift.to}!`, ultah: `Selamat ulang tahun, ${gift.to}!`, bebas: `Buat ${gift.to}.` }[gift.occ];
$('balas').href = 'kirim.html#' + encode({ to: gift.from || 'Teman', from: gift.to, msg: '', occ: gift.occ, pal: gift.pal, song: gift.song });
if (!gift.from) $('balas').textContent = 'Bikin buat teman';
if (new URLSearchParams(location.search).has('lihat')) { // the sender is only having a look
  $('balas').href = $('pulang').href = 'kirim.html'; $('balas').textContent = 'Bikin linknya'; $('pulang').hidden = false;
}
const fit = () => { // one big line, or two when the name is long
  const t = $('untuk'), room = 140, span = (s, y) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); e.textContent = s; e.setAttribute('x', 92); e.setAttribute('y', y); return e; };
  const size = (max) => { let s = max; t.setAttribute('font-size', s); while (s > 10 && Math.max(...[...t.children].map((c) => c.getComputedTextLength())) > room) t.setAttribute('font-size', --s); return s; };
  t.replaceChildren(span(gift.to, 253)); const one = size(31), w = gift.to.split(' ');
  if (one >= 21 || w.length < 2) return;
  const cut = w.map((_, i) => i).slice(1).sort((a, b) => Math.abs(w.slice(0, a).join(' ').length - w.slice(a).join(' ').length) - Math.abs(w.slice(0, b).join(' ').length - w.slice(b).join(' ').length))[0];
  t.replaceChildren(span(w.slice(0, cut).join(' '), 241), span(w.slice(cut).join(' '), 262)); if (size(21) <= one) { t.replaceChildren(span(gift.to, 253)); t.setAttribute('font-size', one); }
};
fit(); document.fonts?.ready.then(fit);

let sky, sound, clock, show, state = 'tunggu', t0 = 0, burnAt = 0;
try { sky = new Sky($('langit'), { maxPixels: 1.35e6, onLost: () => sorry('Grafiknya terhenti. Muat ulang halamannya, ya.') }); }
catch (e) { console.error(e); sorry(); throw e; }
sound = new Sound(); clock = new Clock(sound); const musik = new Musik(sound), natal = gift.occ === 'natal';
if (natal) { sky.season(true); sky.natal.on = Infinity; } // dark until the first shell
soundButton($('suara'), sound); pauseWhenHidden(sound);
if (calm) { const f = sky.light.bind(sky); sky.light = (x, y, c, p, t, tau) => f(x, y, c, p * 0.45, t, tau * 1.5); sky.shake = () => {}; }

// ---- the photo, if there is one: fetched while the rocket waits ----
let foto = null, fotoGagal = '', fotoSiap = !gift.foto; const fotoJanji = gift.foto && ambil(gift.foto).then((f) => { sky.percik = new Percik(sky); foto = f; }).catch((e) => { console.error(e); fotoGagal = e.message === 'hilang' ? 'Tadinya ada fotonya juga, tapi udah kehapus. Foto cuma disimpan 30 hari.' : 'Ada fotonya juga, tapi nggak kebuka. Cek internet, terus muat ulang halamannya.'; }).finally(() => { fotoSiap = true; });
const make = () => new Show(sky, sound, { foto, onFoto: () => { $('bacakan').textContent = gift.from ? `Foto dari ${gift.from} muncul di langit.` : 'Fotonya muncul di langit.'; },
  name: gift.to, occ: gift.occ, pal: gift.pal, msg: gift.msg, from: gift.from, song: gift.song, musik,
  onMessage: (on) => { if (on) $('bacakan').textContent = gift.msg + (gift.from ? ' Dari ' + gift.from : ''); }, onEnd: finish, // for people who listen to the page
});
show = make();

// ---- fuse ----
const fuse = $('sumbu'), fuse2 = $('sumbu2'), len = fuse.getTotalLength(), BURN = 1.55;
const pc = $('percik'), px = pc.getContext('2d'); let bits = [];
const sizeP = () => { const d = Math.min(2, devicePixelRatio || 1); pc.width = innerWidth * d; pc.height = innerHeight * d; px.setTransform(d, 0, 0, d, 0, 0); };
sizeP();
const onScreen = (p) => { const m = fuse.getScreenCTM(); return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f]; };
const tip = (q) => onScreen(fuse.getPointAtLength(len * (1 - q)));

function spit(x, y, n, v) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (0.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.25, a: 0, l: 0.18 + Math.random() * 0.42, w: 0.8 + Math.random() * 1.6, h: 32 + Math.random() * 18 }); }
}
function drawBits(dt, glow) {
  px.clearRect(0, 0, innerWidth, innerHeight);
  if (!bits.length && !glow) return;
  px.globalCompositeOperation = 'lighter'; px.lineCap = 'round';
  if (glow) {
    const [x, y, r] = glow, g = px.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.09, 'rgba(255,226,140,.95)'); g.addColorStop(0.26, 'rgba(255,150,40,.42)'); g.addColorStop(1, 'rgba(255,90,10,0)');
    px.fillStyle = g; px.fillRect(x - r, y - r, r * 2, r * 2);
  }
  bits = bits.filter((b) => (b.a += dt) < b.l);
  for (const b of bits) {
    b.vy += 620 * dt; b.vx *= 1 - 2.4 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    const k = 1 - b.a / b.l; px.strokeStyle = `hsla(${b.h - (1 - k) * 18},100%,${58 + k * 34}%,${k})`; px.lineWidth = b.w * (0.4 + k * 0.6);
    px.beginPath(); px.moveTo(b.x, b.y); px.lineTo(b.x - b.vx * 0.024, b.y - b.vy * 0.024); px.stroke();
  }
}

// ---- light it ----
let hiss;
$('sulut').addEventListener('click', async () => {
  if (state !== 'tunggu') return;
  state = 'siap'; await sound.unlock(); sound.started = true; stayAwake();
  if (!fotoSiap) { $('sulut').lastChild.textContent = 'Bentar, disiapin…'; await Promise.race([fotoJanji, new Promise((r) => setTimeout(r, 9000))]); } if (foto) show = make(); // slow signal: the photo may take a moment, but never forever
  $('kado').classList.add('nyala');
  sound.strike(sound.t + 0.02, 0.55); sound.night(0.045);
  hiss = sound.fuse(sound.t + 0.1, 0.34);
  burnAt = clock.now() + 0.12; state = 'sumbu'; buzz([10, 40, 14]);
  t0 = burnAt + BURN + 0.22;
  show.plan(t0, true);
  hiss.stop(sound.t + BURN + 0.5, 0.25);
});

const rocket = $('roket');
function flight(now) { // the paper rocket flies away from us and becomes the first shell
  const q = (now - t0) / 1.5;
  if (q >= 1) { $('kado').hidden = true; state = 'main'; return; }
  const box = $('benda').getBoundingClientRect(), [ux, uy] = sky.toUV(0, 55);
  const e = 1 - Math.pow(1 - q, 1.9), z = 1 / (1 + e * e * 30), sx = box.left + box.width / 2, sy = box.top + box.height * 0.4;
  const tx = ux * innerWidth - sx, ty = (1 - uy) * innerHeight - sy, wob = Math.sin(q * 34) * 5 * (1 - e);
  rocket.style.transform = `translate(${tx * e + wob}px,${ty * e}px) scale(${z}) rotate(${Math.sin(q * 21) * 1.6}deg)`;
  const bx = sx + tx * e + wob, by = sy + ty * e + box.height * 0.1 * z;
  const [wx, wy] = sky.fromClient(bx, by), n = 7;
  sky.parts.spawn(n, now + 1.3, (i, set) => set([wx, wy, 0], now, [(Math.random() - 0.5) * 9 * z + (Math.random() - 0.5) * 2, -10 * z - Math.random() * 6, 0], 0.35 + Math.random() * 0.75, [2.6, 1.7, 0.8], 1.8, [1, 0.35, 0.08], 6, 0.1 + 0.5 * z, 0.1, 0, Math.random(), [0.7, 0, 0, 0.5]));
  sky.light(wx, wy, [1, 0.7, 0.35], 0.16, now, 0.08);
  if (q < 0.25) spit(bx, by, 5, 260);
}

let quietAt = 1.5, santaAt = 2.5;
function santa(now) { // he keeps passing while nothing else is going on
  if (!natal || (foto && state === 'habis')) return; const end = state === 'habis', low = !!sky.natal.place;
  if (now < santaAt) return; santaAt = now + 17;
  sky.natal.fly(now, { dur: 10, y: low ? 42 : 65, rise: low ? 3 : 4, size: end ? 1 : 0.92 }); if (sound.started) for (let i = 0; i < 22; i++) sound.jingles(sound.t + 1 + i * 0.36, 0.05 * Math.sin(((i + 1) / 23) * 3.1416), -0.8 + (i / 22) * 1.6);
}
function idle(now) { // someone far away is already celebrating
  santa(now);
  if (now < quietAt) return;
  quietAt = now + 2.2 + Math.random() * 3;
  const end = state === 'habis', muka = end && sky.percik?.on, x = muka ? (Math.random() < 0.5 ? -1 : 1) * sky.unitsW * (0.36 + Math.random() * 0.1) : (Math.random() - 0.5) * sky.unitsW * 0.9, y = muka ? 30 + Math.random() * 14 : end ? 38 + Math.random() * 26 : 13 + Math.random() * 12, // around the faces, not through them
    col = C[['gold', 'pink', 'sky', 'lime', 'coral'][Math.floor(Math.random() * 5)]];
  show.fw.quality = 0.6; show.fw.burst(['peony', 'willow', 'mum'][Math.floor(Math.random() * 3)], x, y, now + 0.05, col, C.gold, (end && !muka ? 7 : 4) + Math.random() * 2.5); show.fw.quality = 1;
}

let hemat = false;
function mukaAkhir() { // the faces stay, above the last words
  const p = sky.percik, a = foto.film[0].aspek, [, bawah] = sky.fromClient(0, $('habis').offsetTop + $('penutup').offsetTop - 8), [, atas] = sky.fromClient(0, Math.max(14, innerHeight * 0.03)), h = Math.min(atas - bawah, sky.unitsW * 0.9 / a, 51); if (h < 20) { p.on = false; return null; }
  const k = [0, (atas + bawah) / 2, h * a, h]; p.tempatkan(k); return k;
}
function finish() {
  if (fotoGagal) $('hint').textContent = fotoGagal;
  state = 'habis'; quietAt = clock.now() + 1.2; santaAt = clock.now() + 4; $('habis').hidden = false; hiss = null;
  musik.play(gift.song, { at: clock.now() + 1.6, level: 0, vol: 0.62 }); // the song goes on softly, like a music box
  if (foto) { const p = sky.percik, t = clock.now() + 0.9; p.kosong(); const k = mukaAkhir(); if (k) { const [, cy, w, h] = k; p.gaya = [GAYA[foto.gaya], GAYA[foto.gaya]]; if (natal) sky.natal.want = 0; Object.assign(p, { lahir: t, asal: [[-0.2, 0.12, 0], [0.22, 0.1, 0.1], [-0.12, -0.2, 0.2], [0.17, -0.16, 0.28]].map(([x, y, d]) => [x * w, cy + y * h, d]), on: true }); show.fw.flash(0, cy, C.gold, 0.6, t, 1); } }
}
$('ulang').addEventListener('click', async () => {
  await sound.unlock(); $('habis').hidden = true; musik.stop(); sky.clear(); sky.percik?.kosong(); bits = []; show = make(); state = 'main'; show.plan(clock.now() + 0.5);
});
$('langit').addEventListener('pointerdown', (e) => {
  if (state !== 'main' && state !== 'habis') return;
  if (state === 'main' && show.clean(clock.now())) return; // keep the name and the wish clean
  const [x, y] = sky.fromClient(e.clientX, e.clientY); show.pop(clock.now(), x, y);
});

function frame(now, dt) {
  let glow = null;
  if (state === 'tunggu' || state === 'siap' || (state === 'habis' && !show.live)) idle(now);
  if (state === 'sumbu') {
    const q = Math.min(1, Math.max(0, (now - burnAt) / BURN)), left = len * (1 - q);
    fuse.style.strokeDasharray = `${left} ${len}`; fuse2.style.strokeDashoffset = 0; fuse2.style.strokeDasharray = dash(left);
    const [x, y] = tip(q); spit(x, y, q < 1 ? 5 : 12, q < 1 ? 230 : 420); glow = [x, y, 46 + Math.random() * 16];
    if (q >= 1) rocket.style.transform = `translate(${(Math.random() - 0.5) * 7}px,${(Math.random() - 0.5) * 4}px)`;
    if (now >= t0) { state = 'terbang'; $('kado').classList.add('terbang'); buzz([60, 30, 120]); }
  }
  if (state === 'terbang') flight(now);
  if (state !== 'main' && state !== 'habis') drawBits(dt, glow); else if (bits.length) drawBits(dt, null);
  show.update(now); musik.tick(now); if (natal) { sky.natal.beat = musik.lampu(now); sky.natal.place = state === 'tunggu' && innerWidth < innerHeight ? [-sky.unitsW * 0.32, 43] : null; } // the moon waits beside the rocket, not behind the title
  show.sparkler(now); const p = sky.percik;
  if (p && !hemat && show.live && now > show.t0 + show.mukaAt - 2.6) { hemat = true; if (sky.stage.scale < 0.6) p.hemat(12000); } // a phone that had to make the picture smaller gets fewer, bigger sparks
  sky.render(now, { exposure: 1.3 + (calm ? 0 : show.silau(now)) });
}
const dash = (left) => { let s = '', d = 0; while (d < left) { s += '3 5 '; d += 8; } return s + '0 9999'; };

start({ sky, sound, clock, frame, onResize: (f) => { sky.resize(f); sizeP(); fit(); if (foto && state === 'habis') mukaAkhir(); }, extra: { get show() { return show; }, get foto() { return foto; }, fotoJanji, finish, get state() { return state; } } });
