import { Sky } from './sky.js';
import { Show, Clock, SCALE } from './show.js';
import { C, PALETTES } from './fireworks.js';
import { Sound, buzz } from './audio.js';
import { Musik, LAGU } from './lagu.js';
import { phrases } from './glyphs.js';
import { OCC, SONG, MAX, encode, decode } from './payload.js';
import { start, soundButton, pauseWhenHidden, sorry, calm } from './loop.js';

const $ = (id) => document.getElementById(id);
const IDEAS = {
  natal: ['Semoga Natalmu hangat, rumahmu ramai, dan kita tetap sering ketemu.', 'Kado paling bagus tahun ini: masih temenan sama kamu. Selamat Natal!', 'Selamat Natal. Semoga damainya awet, kuenya juga.', 'Semoga Santa tahu alamat kosanmu. Amin.'],
  tahunbaru: ['Semoga 2027 lebih ringan, lebih lucu, dan kita tetap sering ketemu.', 'Makasih udah nemenin 2026. Tahun depan jangan ke mana-mana ya.', '2027: rezeki lancar, tidur cukup, cicilan lunas. Amin paling serius.', 'Tahunnya baru, kelakuannya boleh tetap sama. Aku suka kok.'],
  ultah: ['Umur nambah, serunya jangan berkurang.', 'Semoga yang kamu doain diam-diam cepat kejadian.', 'Traktirannya aku tunggu. Doanya udah aku kirim duluan.'],
  bebas: ['Nggak ada acara apa-apa. Cuma pengin kamu senyum hari ini.', 'Makasih ya, udah jadi teman yang selalu ada.', 'Semangat. Kamu udah sejauh ini.'],
};
const all = Object.values(IDEAS).flat();

// ---- build the choices ----
const radio = (group, value, label, extra) => {
  const l = document.createElement('label'), i = document.createElement('input');
  Object.assign(i, { type: 'radio', name: group, value }); const s = document.createElement('span'); if (extra) s.append(extra); s.append(label); l.append(i, s); return l;
};
for (const [k, v] of Object.entries(OCC)) $('acara').append(radio('acara', k, v));
const note = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<path d="M9 18V5.5l10-2V16" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/><ellipse cx="6.300" cy="18" rx="3.300" ry="2.700" fill="currentColor"/><ellipse cx="16.300" cy="16" rx="3.300" ry="2.700" fill="currentColor"/>'; return s; };
for (const [k, v] of Object.entries(LAGU)) $('lagu').append(radio('lagu', k, v.nama, note()));
for (const [k, p] of Object.entries(PALETTES)) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-50 -50 100 100'); s.setAttribute('aria-hidden', 'true');
  for (const [r, n, c, w] of [[36, 18, p.swatch[0], 3.4], [23, 12, p.swatch[1], 3], [10, 6, p.swatch[2], 2.4]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r, q = document.createElementNS(NS, 'path'), x = Math.cos(a), y = Math.sin(a);
    q.setAttribute('d', `M${x * r * 0.76} ${y * r * 0.76}L${x * r} ${y * r}`); q.setAttribute('stroke', c); q.setAttribute('stroke-width', w); q.setAttribute('stroke-linecap', 'round'); s.append(q);
  }
  $('warna').append(radio('warna', k, p.nama, s));
}
const pick = (g) => document.querySelector(`input[name=${g}]:checked`)?.value;
const set = (g, v) => { const i = document.querySelector(`input[name=${g}][value=${v}]`); if (i) i.checked = true; };

// ---- start values: a reply link, or what was typed before a preview ----
let first = decode(location.hash);
if (!first) try { first = JSON.parse(sessionStorage.getItem('nyala-form')); } catch { /* nothing saved */ }
$('untuk').value = first?.to || ''; $('dari').value = first?.from || '';
const today = new Date(), occ0 = today.getMonth() === 11 && today.getDate() < 31 ? 'natal' : 'tahunbaru', PALET = { natal: 'natal', tahunbaru: 'emas', ultah: 'rame', bebas: 'laut' }; // what fits each occasion, until someone chooses
set('acara', first?.occ || occ0); set('warna', first?.pal || PALET[pick('acara')]); set('lagu', first?.song || SONG[pick('acara')]);
$('pesan').value = first?.msg || IDEAS[pick('acara')][0];
if (location.hash) history.replaceState(null, '', location.pathname + location.search);

const names = () => [...new Set($('untuk').value.split(/[,\n;]+/).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean))].slice(0, 20).map((s) => [...s].slice(0, MAX.to).join(''));
const form = () => ({ to: $('untuk').value, from: $('dari').value.trim(), msg: $('pesan').value, occ: pick('acara'), pal: pick('warna'), song: pick('lagu') });
const keep = () => { try { sessionStorage.setItem('nyala-form', JSON.stringify(form())); } catch { /* private mode */ } };

// ---- the sky ----
let sky; const sound = new Sound(), clock = new Clock(sound);
try { sky = new Sky($('langit'), { maxPixels: 9e5, onLost: () => sorry('Grafiknya terhenti. Muat ulang halamannya, ya.') }); } catch (e) { console.error(e); sorry(); throw e; }
if (calm) { sky.shake = () => {}; const f = sky.light.bind(sky); sky.light = (x, y, c, p, t, tau) => f(x, y, c, p * 0.45, t, tau * 1.5); }
soundButton($('suara'), sound); pauseWhenHidden(sound);
const musik = new Musik(sound), play = (loud) => { const t = clock.now() + 0.15; musik.play(pick('lagu'), { at: t, level: loud ? (q) => (q < t + 9.6 ? 1 : 0) : 0, vol: loud ? 0.8 : 0.6 }); };
const wake = async () => { if (sound.started) return; sound.started = true; await sound.unlock(); if (!musik.on) play(false); };
const season = () => sky.season(pick('acara') === 'natal');
season();
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true });

let show, mine = [], last = '', formAt = 0, again = 0, quiet = 0, santaAt = 3, wish = false; // wish = the sky shows the message instead of the name
const side = matchMedia('(min-width:900px),(min-width:640px) and (orientation:landscape) and (max-height:560px)'); // same rule as kirim.css
const area = () => (side.matches ? { cy: innerHeight < 560 ? 39 : 47, maxH: innerHeight < 560 ? 27 : 36, maxW: Math.min(sky.unitsW * 0.88, 128) } : { cy: 40, maxH: 31, maxW: Math.min(sky.unitsW * 0.86, 128) });
const palette = () => { show = new Show(sky, sound, { pal: pick('warna') }); show.fw.quality = 0.85; };
palette();

const shown = () => { // the name under the cursor, so typing a list still feels alive
  const v = $('untuk').value, at = $('untuk').selectionStart ?? v.length;
  return [...(v.slice(v.slice(0, at).lastIndexOf(',') + 1).split(',')[0].trim() || names().at(-1) || '')].slice(0, MAX.to).join('');
};
const wipe = () => { const g = new Set(mine); sky.parts.groups = sky.parts.groups.filter((x) => !g.has(x)); sky.lights = sky.lights.filter((l) => l.birth < clock.now() + 0.05); mine = []; };

const line = () => { // the part of the wish around the cursor, cut the way the show will cut it
  const el = $('pesan'), box = area(), list = phrases(el.value, box.maxW, box.maxH, Math.max(4.6, Math.min(10.5, 3300 / sky.stage.ch))), at = (el.selectionStart ?? 0) >= el.value.length && document.activeElement !== el ? 0 : el.value.slice(0, el.selectionStart ?? 0).trim().split(/\s+/).filter(Boolean).length;
  let n = 0; for (const p of list) { n += p.split(' ').length; if (at <= n) return p; } return list.at(-1) || '';
};
function write(now, fast) { // all letters at once
  let name = wish ? line() : shown(); if (wish && !name) { wish = false; name = shown(); } wipe(); again = Infinity; if (!name) return;
  const p = show.fw.plan(name, area()), [c0, c1] = show.pal.main.map((k) => C[k]), a = wish ? C.silver : c0, b = wish ? c0 : c1, gap = fast ? 0.035 : Math.min(0.11, 1.1 / p.letters.length), end = now + p.letters.length * gap + 8;
  p.letters.forEach((L, i) => { mine.push(show.fw.letter(p, i, now + i * gap, end, a, b, { candy: show.pal.candy && !wish, calm: wish })); });
  if (!fast) { const d = sound.t - now; p.letters.forEach((L, i) => i < 12 && sound.bell(now + d + i * gap, SCALE[Math.min(15, 3 + i)], { vol: 0.13, dur: 1.5 })); }
  again = end + 1.6; if (document.activeElement !== $('pesan')) wish = false; // next time the name again
}

function typed(ch, now) { // one key, one shell
  const name = shown(), p = name ? show.fw.plan(name, area()) : null, L = p?.letters.at(-1), col = show.col();
  if (!L || !ch.trim()) return;
  const x = L.x + (Math.random() - 0.5) * 4, y = L.y + (Math.random() - 0.5) * 4, i = p.letters.length;
  show.fw.burst(['peony', 'mum', 'ring', 'peony', 'crackle'][i % 5], x, y, now, col, show.col(), show.reach * 0.62, 0.35);
  sound.boom(sound.t, { size: 0.42, pan: show.pan(x), vol: 0.34 }); sound.bell(sound.t, SCALE[(i * 2 + 1) % 14], { vol: 0.3, pan: show.pan(x) });
  buzz(9);
}

function count() {
  const n = [...shown()].filter((c) => c.trim()).length, el = $('jumlah');
  if (el.textContent !== String(n)) { el.textContent = n; const c = $('cap'); c.classList.remove('loncat'); void c.offsetWidth; c.classList.add('loncat'); }
  const k = names().length; $('kirim').textContent = k > 1 ? `Bikin ${k} link` : 'Bikin linknya';
}
$('untuk').addEventListener('input', (e) => {
  const now = clock.now(), v = $('untuk').value; $('salah').textContent = '';
  if (e.data && v.length > last.length) typed(e.data.at(-1), now);
  last = v; wish = false; formAt = now + (shown() ? 0.42 : 0); count(); keep();
});
for (const e of ['input', 'focus']) $('pesan').addEventListener(e, () => { wish = true; formAt = clock.now() + (e === 'input' ? 0.7 : 0.25); });
$('pesan').addEventListener('blur', () => { wish = false; again = Math.min(again, clock.now() + 3); });
$('untuk').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
$('dari').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
$('warna').addEventListener('change', () => { palette(); const now = clock.now(); write(now, true); show.fw.fan(-show.X(0.7), now, show.col(), { lean: 0.16 }); show.fw.fan(show.X(0.7), now, show.col(), { lean: -0.16 }); sound.launch(sound.t, 0.6, { vol: 0.3 }); sound.thump(sound.t, 0.3); keep(); });
let ownColour = !!first?.pal, ownSong = !!first?.song; $('warna').addEventListener('change', () => { ownColour = true; }); $('lagu').addEventListener('change', () => { ownSong = true; play(true); keep(); });
$('acara').addEventListener('change', () => { const o = pick('acara'), carol = (s) => ['jingle', 'wish', 'malam'].includes(s); season();
  if ((pick('warna') === 'natal') !== (o === 'natal')) ownColour = false; if (carol(pick('lagu')) !== (o === 'natal')) ownSong = false; // no carols at a birthday if (!ownColour) { set('warna', PALET[o]); palette(); wish = false; write(clock.now(), true); } if (!ownSong && pick('lagu') !== SONG[o]) { set('lagu', SONG[o]); play(true); }
  if (!$('pesan').value.trim() || all.includes($('pesan').value)) $('pesan').value = IDEAS[pick('acara')][0]; sound.tick(); keep(); });
$('ide').addEventListener('click', () => { const l = IDEAS[pick('acara')]; $('pesan').value = l[(l.indexOf($('pesan').value) + 1) % l.length]; wish = true; formAt = clock.now() + 0.05; sound.tick(); keep(); });
for (const id of ['pesan', 'dari']) $(id).addEventListener('input', keep);
$('langit').addEventListener('pointerdown', (e) => { const r = $('langit').getBoundingClientRect(), [x, y] = sky.fromClient(e.clientX - r.left, e.clientY - r.top); show.pop(clock.now(), x, y); });

// ---- links ----
const page = /\.html$/.test(location.pathname) ? 'buka.html' : 'buka'; // online the address is shorter
const link = (to) => new URL(page + '#' + encode({ ...form(), to }), location.href).href;
const text = (to) => `${to}, ada kembang api${pick('acara') === 'natal' ? ' Natal' : ''} buat kamu. Buka, kerasin suaranya, terus sulut sumbunya:\n${link(to)}`;
const need = () => { if (names().length) return true; $('salah').textContent = 'Isi dulu nama temanmu.'; $('untuk').focus(); return false; };
$('lihat').addEventListener('click', () => { if (!need()) return; keep(); location.href = 'buka.html?lihat#' + encode({ ...form(), to: names()[0] }); });

async function copy(t, btn) {
  let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch {
    const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; $('siap').append(a); a.select(); ok = document.execCommand('copy'); a.remove();
  }
  const old = btn.dataset.t ||= btn.textContent; btn.textContent = ok ? 'Tersalin' : 'Gagal, coba lagi'; clearTimeout(btn.tm); btn.tm = setTimeout(() => { btn.textContent = old; }, 1600);
  if (ok) { sound.bell(sound.t, 'A5', { vol: 0.2 }); buzz(12); }
}
const WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.3 14.8l-.4-.2-2.5.7.7-2.4-.3-.4A8 8 0 0 1 12 4zM8.7 7.6c-.3 0-.7.1-1 .5-.4.5-1 1.1-1 2.4s1 2.7 1.2 2.9c.1.2 2 3.1 4.9 4.2 2.4 1 2.9.7 3.4.7s1.7-.7 1.9-1.4c.2-.6.2-1.2.2-1.3-.1-.2-.3-.3-.6-.4l-2-1c-.3-.1-.5-.1-.7.2l-.8 1c-.2.2-.3.2-.6.1-1.7-.8-2.8-1.5-3.8-3.2-.3-.5.3-.5.8-1.5.1-.2 0-.3 0-.5l-.9-2.2c-.2-.5-.5-.5-.7-.5z"/></svg>';
const isLocal = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

$('form').addEventListener('submit', (e) => {
  e.preventDefault(); if (!need()) return; keep();
  const list = names(); $('daftar').replaceChildren(...list.map((to) => {
    const li = document.createElement('li'), n = document.createElement('span'), a = document.createElement('a'), c = document.createElement('button');
    n.className = 'nm'; n.textContent = to;
    a.className = 'tombol wa'; a.innerHTML = WA; a.append('Kirim lewat WhatsApp'); a.target = '_blank'; a.rel = 'noopener'; a.href = 'https://wa.me/?text=' + encodeURIComponent(text(to));
    c.className = 'tombol polos'; c.type = 'button'; c.textContent = 'Salin'; c.addEventListener('click', () => copy(link(to), c));
    li.append(n, a, c); return li;
  }));
  $('siap-info').textContent = isLocal ? 'Ini masih alamat percobaan di komputermu. Temanmu baru bisa buka linknya setelah Nyala dipasang online.' : (list.length > 1 ? 'Satu link buat satu orang, jangan ketukar.' : 'Tinggal kirim. Namanya muncul begitu sumbunya disulut.');
  $('grup').hidden = list.length < 2;
  $('siap').showModal(); const now = clock.now(); [-0.5, 0.5].forEach((k) => show.fw.fan(show.X(k), now, show.col(), { lean: -k * 0.3 })); sound.launch(sound.t, 0.7, { vol: 0.4 });
});
$('grup').addEventListener('click', () => copy('Kembang api buat kalian. Buka punyamu, kerasin suaranya:\n\n' + names().map((n) => `${n}: ${link(n)}`).join('\n\n'), $('grup')));
$('tutup').addEventListener('click', () => $('siap').close());
$('siap').addEventListener('click', (e) => { if (e.target === $('siap')) $('siap').close(); });

// keep the sky in view while the keyboard is open
const H = innerHeight, vv = window.visualViewport;
vv?.addEventListener('resize', () => { const open = vv.height < H * 0.76 && !side.matches; document.body.style.setProperty('--langit', open ? Math.round(vv.height * 0.46) + 'px' : ''); });
new ResizeObserver(() => { if (sky.stage.cw !== $('langit').clientWidth || sky.stage.ch !== $('langit').clientHeight) { sky.resize(false); wipe(); again = clock.now() + 0.2; } }).observe($('langit'));

last = $('untuk').value; count(); again = shown() ? 0.8 : Infinity;
start({ sky, sound, clock, onResize: (f) => sky.resize(f), frame(now) {
  musik.tick(now); if (sky.natal) { sky.natal.want = shown() ? 0.12 : 0.5; sky.natal.beat = musik.lampu(now); if (now > santaAt) { santaAt = now + 16; sky.natal.fly(now, { dur: 9, y: side.matches ? 66 : 60, rise: 6 }); } }
  if (formAt && now >= formAt) { formAt = 0; write(now, false); }
  if (now >= again) write(now, false);
  if (!shown() && now > quiet) { // an empty label still has a party in the distance
    quiet = now + 1.3 + Math.random() * 1.8; const x = (Math.random() - 0.5) * sky.unitsW * 0.8, y = 40 + Math.random() * 28, c = show.col();
    show.fw.rocket(x * 0.7, x, y, now + 1, 0.95, c, 0.6); show.fw.burst(['mum', 'peony', 'willow', 'ring'][Math.floor(Math.random() * 4)], x, y, now + 1, c, show.col(), show.reach * (0.6 + Math.random() * 0.4));
  }
  show.sparkler(now); sky.render(now, { exposure: 1.3 });
}, extra: { get show() { return show; }, write } });
