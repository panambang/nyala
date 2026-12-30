import { Sky } from './sky.js';
import { Show, Clock, SCALE } from './show.js';
import { C, PALETTES } from './fireworks.js';
import { Sound, buzz } from './audio.js';
import { Musik, LAGU } from './lagu.js';
import { phrases } from './glyphs.js';
import { OCC, SONG, MAX, encode, decode, pembuka } from './payload.js';
import { Percik, GAYA, bingkai } from './percik.js';
import { urai, titip, dekat, buang, titipan, LOKAL } from './titip.js';
import { start, soundButton, pauseWhenHidden, bangunkan, sorry, calm } from './loop.js';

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
if (location.hash) buang(); // an answer to a friend starts without the photo of the gift before it
const cari = new URLSearchParams(location.search), barusan = cari.has('foto'); cari.delete('foto'); // straight from the camera
if (location.hash || barusan) history.replaceState(null, '', location.pathname + (cari.size ? '?' + cari : ''));

const semua = () => [...new Set($('untuk').value.split(/[,\n;]+/).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean))];
const names = () => [...new Set(semua().slice(0, MAX.orang).map((s) => [...s].slice(0, MAX.to).join('').trim()))];
const form = () => ({ to: $('untuk').value, from: $('dari').value.trim(), msg: $('pesan').value, occ: pick('acara'), pal: pick('warna'), song: pick('lagu') });
const keep = () => { try { sessionStorage.setItem('nyala-form', JSON.stringify(form())); } catch { /* private mode */ } };

// ---- the sky ----
let sky; const sound = new Sound(), clock = new Clock(sound);
try { sky = new Sky($('langit'), { maxPixels: 9e5, onLost: () => sorry('Grafiknya terhenti. Muat ulang halamannya, ya.') }); } catch (e) { console.error(e); sorry(); throw e; }
if (calm) { sky.shake = () => {}; const f = sky.light.bind(sky); sky.light = (x, y, c, p, t, tau) => f(x, y, c, p * 0.45, t, tau * 1.5); }
soundButton($('suara'), sound); pauseWhenHidden(sound);
const musik = new Musik(sound), play = (loud) => { const t = clock.now() + 0.15; musik.play(pick('lagu'), { at: t, level: loud ? (q) => (q < t + 9.6 ? 1 : 0) : 0, vol: loud ? 0.8 : 0.6 }); };
bangunkan(sound, () => { if (!musik.on) play(false); });
const season = () => sky.season(pick('acara') === 'natal');
season();

let foto = null, giliran = 0; // the photo for this gift { film, fps, gaya, bytes }, and whether it is next in the sky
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

let ditulis = ''; // the part of the wish that hangs in the sky now
const line = () => { // the part of the wish around the cursor, cut the way the show will cut it. What only goes on paper is not in the sky
  const el = $('pesan'), box = area(), buka = pembuka(el.value), list = phrases(buka, box.maxW, box.maxH, Math.max(4.6, Math.min(10.5, 3300 / sky.stage.ch))), at = (el.selectionStart ?? 0) >= el.value.length && document.activeElement !== el ? 0 : el.value.slice(0, el.selectionStart ?? 0).trim().split(/\s+/).filter(Boolean).length;
  let n = 0; for (const p of list) { n += p.split(' ').length; if (at <= n) return p; } return list.at(-1) || '';
};
function nasib() { // under the wish: how long it is, and what happens to it
  const s = $('pesan').value.trim(), n = [...s].length, buka = pembuka(s), surat = buka !== pembuka(s, MAX.msg); $('hitung').textContent = n ? `${n.toLocaleString('id')}/${MAX.msg.toLocaleString('id')}` : ''; $('hitung').classList.toggle('mentok', n >= MAX.msg);
  if (!surat) { $('nasib').textContent = n ? 'Meledak semua di langit.' : 'Boleh panjang. Boleh juga kosong.'; } else { const b = document.createElement('b'); b.textContent = buka.replace(/\s+/g, ' '); $('nasib').replaceChildren('Yang meledak di langit: ', b, ' Lengkapnya jadi surat di akhir.'); }
  const el = $('pesan'); el.style.height = 'auto'; el.style.height = Math.min(290, Math.max(98, Math.ceil((el.scrollHeight - 2) / 32) * 32 + 2)) + 'px'; // grows with the wish, up to nine lines
}
function write(now, fast) { // all letters at once
  let name = wish ? line() : shown(); ditulis = wish ? name : ''; if (wish && !name) { wish = false; name = shown(); } wipe(); padamkan(now); giliran = 1; again = foto ? now + 0.6 : Infinity; if (!name) return;
  const p = show.fw.plan(name, area()), [c0, c1] = show.pal.main.map((k) => C[k]), a = wish ? C.silver : c0, b = wish ? c0 : c1, gap = fast ? 0.035 : Math.min(0.11, 1.1 / p.letters.length), end = now + p.letters.length * gap + 8;
  p.letters.forEach((L, i) => { mine.push(show.fw.letter(p, i, now + i * gap, end, a, b, { candy: show.pal.candy && !wish, calm: wish })); });
  if (!fast) { const d = sound.t - now; p.letters.forEach((L, i) => i < 12 && sound.bell(now + d + i * gap, SCALE[Math.min(15, 3 + i)], { vol: 0.13, dur: 1.5 })); }
  again = end + 1.6; if (document.activeElement !== $('pesan')) wish = false; // next time the name again
}

// ---- the photo ----
const padamkan = (now) => { const p = sky.percik; if (p?.on && now < p.jatuh) { p.jatuh = now; mukaHabis = now + 3; } };
let mukaHabis = 0, miniAt = 0;
function muka(now) { // the faces take their turn in the sky
  const p = sky.percik, a = foto.film[0].aspek, h = Math.min(side.matches ? 54 : 61, sky.unitsW * 0.92 / a), cy = side.matches ? 47 : 46, w = h * a, t = now + 0.75, warna = [C.gold, C.pink, C.sky, C.lemon], asal = [[-0.2, 0.12, 0], [0.22, 0.1, 0.09], [-0.12, -0.2, 0.18], [0.17, -0.16, 0.27]].map(([x, y, d]) => [x * w, cy + y * h, d]);
  wipe(); p.kosong(); p.tempatkan([0, cy, w, h]); p.gaya = [GAYA[foto.gaya], GAYA[foto.gaya]]; Object.assign(p, { lahir: t, asal, jatuh: t + 7, on: true }); mukaHabis = t + 10; giliran = 0; again = t + 8.6;
  asal.forEach(([x, y, d], i) => show.fw.rocket(x * 0.6, x, y, t + d, 0.75, warna[i], 0.8)); show.fw.flash(0, cy, C.gold, 0.7, t, 1); sound.launch(sound.t, 0.75, { vol: 0.2 }); sound.boom(sound.t + 0.75, { size: 1.1, vol: 0.4 }); sound.crackle(sound.t + 1.1, { vol: 0.12 });
}
function mini(now) { // the small picture on the label
  if (now < miniAt) return; miniAt = now + 1 / 12; const [P] = bingkai(foto.film, foto.fps, now), c = $('mini'); if (c.height !== P.h) c.height = P.h; const q = c.getContext('2d'), im = q.createImageData(P.w, P.h), d = im.data, s = P.data;
  for (let j = 0; j < d.length; j += 4) { const t = s[j + 3] / 255; d[j] = 255 * Math.min(1, 0.05 + t * 1.35); d[j + 1] = 255 * Math.min(1, 0.06 + t * t * 0.95); d[j + 2] = 255 * Math.min(1, 0.11 + t * t * t * 0.62); d[j + 3] = 255; } q.putImageData(im, 0, 0);
}
async function pasangFoto() {
  const bytes = dekat(); if (bytes) try { foto = { ...(await urai(bytes)), bytes }; sky.percik ||= new Percik(sky, 14000); Object.assign(sky.percik, { ukur: 0.62, kuat: 0.6 }); /* a small sky: softer, or the eyes drown in light */ } catch (e) { console.error(e); buang(); }
  $('tambah').hidden = !!foto; $('terpasang').hidden = !foto; if (foto && barusan) { muka(clock.now() + 0.3); $('b-foto').scrollIntoView({ block: 'center' }); }
}
$('hapus').addEventListener('click', () => { padamkan(clock.now()); foto = null; buang(); $('tambah').hidden = false; $('terpasang').hidden = true; sound.tick(); again = Math.min(again, clock.now() + 2); $('tambah').focus(); });

function typed(ch, now) { // one key, one shell
  const name = shown(), p = name ? show.fw.plan(name, area()) : null, L = p?.letters.at(-1), col = show.col();
  if (!L || !ch.trim()) return;
  const x = L.x + (Math.random() - 0.5) * 4, y = L.y + (Math.random() - 0.5) * 4, i = p.letters.length;
  show.fw.burst(['peony', 'mum', 'ring', 'peony', 'crackle'][i % 5], x, y, now, col, show.col(), show.reach * 0.62, 0.35);
  sound.boom(sound.t, { size: 0.42, pan: show.pan(x), vol: 0.34 }); sound.bell(sound.t, SCALE[(i * 2 + 1) % 14], { vol: 0.3, pan: show.pan(x) });
  buzz(9);
}

function potongNama() { // say it when a name or a friend does not fit any more
  const s = semua(), n = s.findIndex((q) => [...q].length > MAX.to), b = $('bantu-untuk'); b.textContent = s.length > MAX.orang ? `Paling banyak ${MAX.orang} nama sekali kirim. Sisanya nanti lagi, ya.` : n >= 0 ? `Satu nama paling panjang ${MAX.to} huruf. Lebihnya kepotong.` : 'Boleh banyak nama, pisahkan pakai koma.'; b.classList.toggle('awas', s.length > MAX.orang || n >= 0);
}
function count() {
  const n = [...shown()].filter((c) => c.trim()).length, el = $('jumlah');
  if (el.textContent !== String(n)) { el.textContent = n; const c = $('cap'); c.classList.remove('loncat'); void c.offsetWidth; c.classList.add('loncat'); }
  const k = names().length; $('kirim').textContent = k > 1 ? `Bikin ${k} link` : 'Bikin linknya';
}
$('untuk').addEventListener('input', (e) => {
  const now = clock.now(), v = $('untuk').value; $('salah').textContent = '';
  if (e.data && v.length > last.length) typed(e.data.at(-1), now);
  potongNama(); last = v; wish = false; formAt = now + (shown() ? 0.42 : 0); count(); keep();
});
for (const e of ['input', 'focus']) $('pesan').addEventListener(e, () => { if (e === 'input') nasib(); if (wish && ditulis && line() === ditulis && clock.now() < again - 2.5) return; wish = true; formAt = clock.now() + (e === 'input' ? 0.7 : 0.25); }); // typing on in the letter leaves the sky alone
$('pesan').addEventListener('blur', () => { wish = false; again = Math.min(again, clock.now() + 3); });
$('untuk').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
$('dari').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
$('warna').addEventListener('change', () => { palette(); const now = clock.now(); write(now, true); show.fw.fan(-show.X(0.7), now, show.col(), { lean: 0.16 }); show.fw.fan(show.X(0.7), now, show.col(), { lean: -0.16 }); sound.launch(sound.t, 0.6, { vol: 0.3 }); sound.thump(sound.t, 0.3); keep(); });
let ownColour = !!first?.pal, ownSong = !!first?.song; $('warna').addEventListener('change', () => { ownColour = true; }); $('lagu').addEventListener('change', () => { ownSong = true; play(true); keep(); });
$('acara').addEventListener('change', () => { const o = pick('acara'), carol = (s) => ['jingle', 'wish', 'malam'].includes(s); season();
  if ((pick('warna') === 'natal') !== (o === 'natal')) ownColour = false; if (carol(pick('lagu')) !== (o === 'natal')) ownSong = false; // no carols at a birthday
  if (!ownColour) { set('warna', PALET[o]); palette(); wish = false; write(clock.now(), true); } if (!ownSong && pick('lagu') !== SONG[o]) { set('lagu', SONG[o]); play(true); }
  if (!$('pesan').value.trim() || all.includes($('pesan').value)) { $('pesan').value = IDEAS[pick('acara')][0]; nasib(); } sound.tick(); keep(); });
$('ide').addEventListener('click', () => { const l = IDEAS[pick('acara')]; $('pesan').value = l[(l.indexOf($('pesan').value) + 1) % l.length]; nasib(); wish = true; formAt = clock.now() + 0.05; sound.tick(); keep(); });
for (const id of ['pesan', 'dari']) $(id).addEventListener('input', keep);
$('langit').addEventListener('pointerdown', (e) => { const r = $('langit').getBoundingClientRect(), [x, y] = sky.fromClient(e.clientX - r.left, e.clientY - r.top); show.pop(clock.now(), x, y); });

// ---- links ----
const page = /\.html$/.test(location.pathname) ? 'buka.html' : 'buka'; // online the address is shorter
let denganFoto = false; const link = (to) => new URL(page + '#' + encode({ ...form(), to, foto: denganFoto ? titipan() : '' }), location.href).href;
const text = (to) => `${to}, ada kembang api${pick('acara') === 'natal' ? ' Natal' : ''} buat kamu. Buka, kerasin suaranya, terus sulut sumbunya:\n${link(to)}`;
const need = () => { if (names().length) return true; $('salah').textContent = 'Isi dulu nama temanmu.'; $('untuk').focus(); return false; };
$('lihat').addEventListener('click', () => { if (!need()) return; keep(); location.href = 'buka.html?lihat#' + encode({ ...form(), to: names()[0], foto: foto ? LOKAL : '' }); });

async function copy(t, btn) {
  let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch {
    const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; $('siap').append(a); a.select(); ok = document.execCommand('copy'); a.remove();
  }
  const old = btn.dataset.t ||= btn.textContent; btn.textContent = ok ? 'Tersalin' : 'Gagal, coba lagi'; clearTimeout(btn.tm); btn.tm = setTimeout(() => { btn.textContent = old; }, 1600);
  if (ok) { sound.bell(sound.t, 'A5', { vol: 0.2 }); buzz(12); }
}
const WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.3 14.8l-.4-.2-2.5.7.7-2.4-.3-.4A8 8 0 0 1 12 4zM8.7 7.6c-.3 0-.7.1-1 .5-.4.5-1 1.1-1 2.4s1 2.7 1.2 2.9c.1.2 2 3.1 4.9 4.2 2.4 1 2.9.7 3.4.7s1.7-.7 1.9-1.4c.2-.6.2-1.2.2-1.3-.1-.2-.3-.3-.6-.4l-2-1c-.3-.1-.5-.1-.7.2l-.8 1c-.2.2-.3.2-.6.1-1.7-.8-2.8-1.5-3.8-3.2-.3-.5.3-.5.8-1.5.1-.2 0-.3 0-.5l-.9-2.2c-.2-.5-.5-.5-.7-.5z"/></svg>';
const isLocal = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

const isi = (judul, info, gagal = false) => { $('siap-judul').textContent = judul; $('siap-info').textContent = info; $('coba').hidden = $('tanpa').hidden = !gagal; $('daftar').replaceChildren(); $('grup').hidden = true; if (!$('siap').open) $('siap').showModal(); };
let sibuk = false; async function kirim(pakai = !!foto) { // with a photo: first lock it and put it away, then the links
  if (sibuk) return; denganFoto = pakai; if (!pakai || titipan()) return daftar();
  isi('Sebentar…', 'Fotonya lagi dikunci dan disimpan.'); sibuk = true; const f = foto; let ok = false; try { const kata = await titip(f.bytes); if (foto === f) { titipan(kata); ok = true; } } catch (e) { console.error(e); } sibuk = false;
  if (!$('siap').open) return; if (ok) daftar(); else isi('Fotonya belum tersimpan', 'Cek internetnya, terus coba lagi.', true);
}
$('coba').addEventListener('click', () => kirim()); $('tanpa').addEventListener('click', () => kirim(false));
$('form').addEventListener('submit', (e) => { e.preventDefault(); if (!need()) return; keep(); kirim(); });
function daftar() {
  isi('Siap dikirim', ''); const list = names(); $('daftar').replaceChildren(...list.map((to) => {
    const li = document.createElement('li'), n = document.createElement('span'), a = document.createElement('a'), c = document.createElement('button');
    n.className = 'nm'; n.textContent = to;
    a.className = 'tombol wa'; a.innerHTML = WA; a.append('Kirim lewat WhatsApp'); a.target = '_blank'; a.rel = 'noopener'; a.href = 'https://wa.me/?text=' + encodeURIComponent(text(to));
    c.className = 'tombol polos'; c.type = 'button'; c.textContent = 'Salin'; c.addEventListener('click', () => copy(link(to), c));
    li.append(n, a, c); return li;
  }));
  $('siap-info').textContent = isLocal ? 'Ini masih alamat percobaan di komputermu. Temanmu baru bisa buka linknya setelah Nyala dipasang online.' : (list.length > 1 ? 'Satu link buat satu orang, jangan ketukar.' : 'Tinggal kirim. Namanya muncul begitu sumbunya disulut.') + (denganFoto ? ' Fotonya bisa dibuka sampai 30 hari.' : '');
  $('grup').hidden = list.length < 2;
  const now = clock.now(); [-0.5, 0.5].forEach((k) => show.fw.fan(show.X(k), now, show.col(), { lean: -k * 0.3 })); sound.launch(sound.t, 0.7, { vol: 0.4 });
}
$('grup').addEventListener('click', () => copy('Kembang api buat kalian. Buka punyamu, kerasin suaranya:\n\n' + names().map((n) => `${n}: ${link(n)}`).join('\n\n'), $('grup')));
$('tutup').addEventListener('click', () => $('siap').close());
$('siap').addEventListener('click', (e) => { if (e.target === $('siap')) $('siap').close(); });

// keep the sky in view while the keyboard is open
const H = innerHeight, vv = window.visualViewport;
vv?.addEventListener('resize', () => { const open = vv.height < H * 0.76 && !side.matches; document.body.style.setProperty('--langit', open ? Math.round(vv.height * 0.46) + 'px' : ''); });
new ResizeObserver(() => { if (sky.stage.cw !== $('langit').clientWidth || sky.stage.ch !== $('langit').clientHeight) { sky.resize(false); wipe(); again = clock.now() + 0.2; } }).observe($('langit'));

pasangFoto(); last = $('untuk').value; count(); nasib(); potongNama(); document.fonts?.ready.then(nasib); again = shown() ? 0.8 : Infinity;
start({ sky, sound, clock, onResize: (f) => sky.resize(f), frame(now) {
  musik.tick(now); if (sky.natal) { const m = sky.percik?.on; sky.natal.want = m ? 0 : shown() ? 0.12 : 0.5; sky.natal.beat = musik.lampu(now); if (now > santaAt && !m) { santaAt = now + 16; sky.natal.fly(now, { dur: 9, y: side.matches ? 66 : 60, rise: 6 }); } }
  if (formAt && now >= formAt) { formAt = 0; write(now, false); }
  if (now >= again) { if (foto && giliran) muka(now); else write(now, false); }
  if (foto) { mini(now); const p = sky.percik; if (p.on) { p.film(...bingkai(foto.film, foto.fps, now)); if (now > mukaHabis) p.on = false; else if (now > p.lahir && now < p.jatuh) sky.light(0, 46, [1, 0.82, 0.55], 0.012, now, 0.4); } } else if (sky.percik?.on && now > mukaHabis) sky.percik.on = false;
  if (!shown() && now > quiet) { // an empty label still has a party in the distance
    quiet = now + 1.3 + Math.random() * 1.8; const x = (Math.random() - 0.5) * sky.unitsW * 0.8, y = 40 + Math.random() * 28, c = show.col();
    show.fw.rocket(x * 0.7, x, y, now + 1, 0.95, c, 0.6); show.fw.burst(['mum', 'peony', 'willow', 'ring'][Math.floor(Math.random() * 4)], x, y, now + 1, c, show.col(), show.reach * (0.6 + Math.random() * 0.4));
  }
  show.sparkler(now); sky.render(now, { exposure: 1.3 });
}, extra: { get show() { return show; }, write } });
