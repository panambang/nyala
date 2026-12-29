import { Sky } from './sky.js';
import { Show, Clock } from './show.js';
import { C } from './fireworks.js';
import { Sound, buzz } from './audio.js';
import { Musik } from './lagu.js';
import { Angka } from './angka.js';
import { Pesta, siapkanBunyi, LAMA, MULAI } from './pesta.js';
import { Jam, malamTahunBaru, namaZona, zonaSini } from './jam.js';
import { start, soundButton, pauseWhenHidden, stayAwake, bangunkan, sorry, calm } from './loop.js';

const $ = (id) => document.getElementById(id), p2 = (v) => String(v).padStart(2, '0');
const isLocal = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)), uji = q.has('uji');
const bulat = (v, a, b, d) => { const x = Math.round(Number(v)); return v !== null && Number.isFinite(x) && x >= a && x <= b ? x : d; };

// z = whose midnight (minutes ahead of UTC), n and k = phone k of n in a row; all of it lives in the link after the #
let zona = bulat(h.get('z'), -720, 840, null), n = bulat(h.get('n'), 2, 6, 1), k = n > 1 ? bulat(h.get('k'), 1, n, 1) - 1 : 0;
if (zona === null) zona = zonaSini();
const jam = new Jam(), paksa = isLocal && q.has('target') ? Number(q.get('target')) : null;
const malam = (ms) => (paksa ? { at: paksa, tahun: new Date(paksa).getFullYear() + 1 } : malamTahunBaru(ms, zona));
const ujiDari = malam(Date.now()).at + Number(q.get('s') || -75) * 1000, waktu = (now) => (uji ? ujiDari + now * 1000 : jam.now());

let sky; try { sky = new Sky($('langit'), { maxPixels: 1.35e6, onLost: () => sorry('Grafiknya terhenti. Muat ulang halamannya, ya.') }); } catch (e) { console.error(e); sorry(); throw e; }
const sound = new Sound(), clock = new Clock(sound), musik = new Musik(sound), angka = new Angka(sky), alat = new Show(sky, sound, { pal: 'rame' });
sound.nonstop = true; // time never waits here, also when a phone call takes the sound away
soundButton($('suara'), sound); pauseWhenHidden(sound);
if (calm) { const f = sky.light.bind(sky); sky.light = (x, y, c, p, t, tau) => f(x, y, c, p * 0.4, t, tau * 1.5); sky.shake = () => {}; }

// ---- what we are counting to ----
let pesta = null, latihan = null, henti = false, kini = null, s = -1e9, fase = '', total = -1, W0 = 0;
function tujuan(ms) {
  const asli = malam(ms), sisa = (asli.at - ms) / 1000;
  if (latihan !== null && (ms > latihan + LAMA * 1000 || (sisa < 75 && sisa > -LAMA))) { if (n === 1) selesaiLatihan(); latihan = null; } // the real one always wins
  if (latihan === null && n > 1 && !henti && sisa > 300) latihan = Math.ceil((ms + 4000) / 6e4) * 6e4; // in a row: practise at every full minute, so all phones start together without a wire
  return latihan === null ? asli : { at: latihan, tahun: asli.tahun, latihan: true };
}
function bersihkan() { pesta?.stop(); pesta = null; angka.tutup(); sky.clear(); total = -1; if (musik.on) musik.stop(0.3); }
function selesaiLatihan() { $('info').dataset.usai = '1'; }

// ---- the digits: what this phone shows of the time left ----
function baris(tot) {
  const W = sky.unitsW, d = Math.floor(tot / 86400), j = Math.floor(tot / 3600) % 24, m = Math.floor(tot / 60) % 60, dt = tot % 60, H = p2(d * 24 + j);
  const row = (id, t, cy, tall, w = 0.84, a = 'gold', b = 'silver') => ({ id, t, cx: 0, cy, h: tall, w: W * w, a, b });
  if (n === 1) {
    if (tot <= 60) return [row('s', String(tot), 45, 38, 0.8, 'coral', 'lemon')];
    const hari = d ? [row('hari', `${d} HARI`, W > 100 ? 57.5 : 60.6, 6.2, 0.6, 'sky', 'silver')] : [];
    if (W > 100) return [...hari, row('s', (d || j ? `${p2(j)}:` : '') + `${p2(m)}:${p2(dt)}`, d ? 37.5 : 44, d ? 24 : 28)];
    if (d || j) return [...hari, row('jm', `${p2(j)}:${p2(m)}`, d ? 48.5 : 55, 14.2), row('s', p2(dt), d ? 27.5 : 32, d ? 20 : 23, 0.84, 'coral', 'lemon')];
    return [row('jm', p2(m), 54.5, 20), row('s', p2(dt), 30, 20, 0.84, 'coral', 'lemon')];
  }
  const sel = (t, cap, hot) => (t ? [row('x', t, 47, t.length > 1 ? 32 : 42, 0.84, hot ? 'coral' : 'gold', hot ? 'lemon' : 'silver'), ...(cap ? [row('c', cap, 22, 5.2, 0.6, 'sky', 'silver')] : [])] : []);
  if (tot <= 60) { const t = p2(tot), mid = n / 2; return n % 2 ? sel(k === (n - 1) / 2 ? t : '', '', true) : sel(k === mid - 1 ? t[0] : k === mid ? t[1] : '', '', true); }
  const [M, S] = [p2(m), p2(dt)], ada = d || j;
  if (n === 2) return k ? sel(S, 'DETIK', true) : ada ? [row('x', H, 58, 19), row('y', M, 32, 19)] : sel(M, 'MENIT');
  if (n === 3) return [sel(H, 'JAM'), sel(M, 'MENIT'), sel(S, 'DETIK', true)][k];
  if (n === 4) return (d ? [sel(String(d), 'HARI'), sel(p2(j), 'JAM'), sel(M, 'MENIT'), sel(S, 'DETIK', true)] : j ? [sel(p2(j), 'JAM'), sel(M, 'MENIT'), sel(S, 'DETIK', true), sel(String(kini.tahun), 'MENUJU')] : [sel(M[0]), sel(M[1]), sel(S[0], '', true), sel(S[1], '', true)])[k];
  if (n === 5) return (ada ? [sel(H, 'JAM'), sel(':'), sel(M, 'MENIT'), sel(':'), sel(S, 'DETIK', true)] : [sel(M[0]), sel(M[1]), sel(':'), sel(S[0], '', true), sel(S[1], '', true)])[k];
  return sel((H + M + S)[k], '', k > 3);
}

// ---- while we wait ----
let jauhAt = 1.2, lewatKe = -1;
function menunggu(now, ms) {
  if (now > jauhAt) { // others can't wait either
    const dekat = Math.min(1, Math.max(0, 1 + s / 3600)); jauhAt = now + (2.6 - dekat * 1.5) * (0.6 + Math.random());
    const x = (Math.random() - 0.5) * sky.unitsW * 0.95, col = C[['gold', 'pink', 'sky', 'lime', 'coral', 'teal'][Math.floor(Math.random() * 6)]]; alat.fw.quality = 0.6;
    alat.fw.burst(['peony', 'willow', 'mum'][Math.floor(Math.random() * 3)], x, 11 + Math.random() * 9, now + 0.05, col, C.gold, 3.6 + Math.random() * 2.6, 0.7); alat.fw.quality = 1;
  }
  if (n > 1 && s < -61) { const d = Math.floor(ms / 1e4); if (d !== lewatKe) { if (lewatKe > 0) satuPesta().terbang(now + 0.2, -0.7, n - 0.3, 0.55 * n + 0.3, 66, C.gold); lewatKe = d; } } // shows whether the phones lie in the right order
}
let bunyi = null, bunyiAt = 0;
function panaskan(now) { // make the sounds of the show ahead of time, a little at a time
  if (!sound.ok() || (s > -0.8 && s < LAMA)) return; if (bunyi?.k !== k) { bunyi = siapkanBunyi(sound, k === 0); bunyi.k = k; }
  if (bunyi.length && now > bunyiAt) { bunyi.shift()(now); bunyiAt = now + (s > -15 && s < 0 ? 0.03 : 0.1); }
}
let pembantu; const satuPesta = () => (pembantu && pembantu.k === k && pembantu.n === n && pembantu.W === sky.unitsW ? pembantu : (pembantu = new Pesta(sky, sound, { n, k })));

// ---- words on the page ----
const jamDi = (ms) => new Date(ms).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(':', '.');
let tulisan = '';
function tulis(ms) {
  const sini = jamDi(kini.at), beda = !kini.latihan && sini !== '00.00', usai = $('info').dataset.usai;
  const kunci = [kini.at, kini.latihan, fase, n, k, henti, latihan, jam.err, jam.gagal, sound.started, usai, Math.floor(ms / 6e4)].join(); if (kunci === tulisan) return; tulisan = kunci;
  document.body.dataset.fase = fase; document.body.classList.toggle('jejer', n > 1); document.body.classList.toggle('coba', !!kini.latihan);
  $('judul').textContent = kini.latihan ? 'Latihan dulu' : `Menuju ${kini.tahun}`;
  $('info').textContent = usai ? `Itu baru latihan. Yang asli nanti, pas 00.00 ${namaZona(zona)}.` : `Pas 00.00 ${namaZona(zona)}, semua HP yang buka link ini meledak bareng.${beda ? ` Di tempatmu itu jam ${sini}.` : ''}`;
  const e = jam.err, geser = Math.abs(jam.off) / 1000, koma = (v) => v.toFixed(v < 10 ? 1 : 0).replace('.', ',');
  $('cocok').textContent = e === null ? (jam.gagal ? 'Lagi nggak ada internet, jadi ikut jam HP ini.' : 'Nyocokin jam…') : geser > 0.7 ? `Jam HP kamu ${jam.off > 0 ? 'telat' : 'kecepetan'} ${geser > 90 ? `${Math.round(geser / 60)} menit` : `${koma(geser)} detik`}. Di sini sudah dibetulin.` : `Jam sudah dicocokin, selisihnya sekitar ${Math.max(0.01, e / 1000).toFixed(2).replace('.', ',')} detik.`;
  $('ketuk').hidden = !!sound.started;
  $('posisi-teks').textContent = `HP ${k + 1} dari ${n}`; $('latih').textContent = henti ? 'Latihan' : 'Stop latihan'; $('latih').hidden = !(malam(ms).at - ms > 300000);
  $('selamat').textContent = `Selamat tahun baru ${kini.tahun}!`;
  const url = new URL((/\.html$/.test(location.pathname) ? 'mundur.html' : 'mundur') + `#z=${zona}`, location.href).href, pesan = `Hitung mundur bareng ke ${kini.tahun}! Buka sebelum jam 12 malam, kerasin suaranya. Pas 00.00 ${namaZona(zona)} semua HP meledak bareng:\n${url}`;
  $('ajak').href = 'https://wa.me/?text=' + encodeURIComponent(pesan); $('salin').dataset.url = url;
  const sisa = Math.max(0, kini.at - ms) / 6e4; $('bacakan').textContent = fase === 'lama' ? `${Math.floor(sisa / 60)} jam ${Math.floor(sisa % 60)} menit lagi menuju ${kini.tahun}` : fase === 'pesta' ? $('selamat').textContent : '';
}

// ---- buttons ----
bangunkan(sound, () => sound.night(0.035)); addEventListener('pointerdown', () => muncul(), { capture: true });
$('langit').addEventListener('pointerdown', (e) => { if (pesta?.bersih(s)) return; const [x, y] = sky.fromClient(e.clientX, e.clientY); alat.pop(clock.now(), x, y); });
const coba = () => { latihan = waktu(clock.now()) + 10700; delete $('info').dataset.usai; }; // on your own: right away
$('coba').addEventListener('click', coba); $('ulang').addEventListener('click', coba);
$('salin').addEventListener('click', async () => {
  const b = $('salin'), t = b.dataset.url; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); }
  $('salin-teks').textContent = ok ? 'Tersalin' : 'Gagal'; clearTimeout(b.tm); b.tm = setTimeout(() => { $('salin-teks').textContent = 'Salin'; }, 1600); if (ok) sound.bell(sound.t, 'A5', { vol: 0.2 });
});

// ---- phones in a row ----
let pilihN = Math.max(2, n > 1 ? n : 4), pilihK = null;
function gambar() {
  $('berapa').replaceChildren(...[2, 3, 4, 5, 6].map((v) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.setAttribute('aria-pressed', v === pilihN); b.addEventListener('click', () => { pilihN = v; pilihK = null; sound.tick(); gambar(); }); return b; }));
  $('nomor').replaceChildren(...Array.from({ length: pilihN }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1; b.setAttribute('aria-label', `Nomor ${i + 1} dari kiri`); b.setAttribute('aria-pressed', i === pilihK); b.addEventListener('click', () => { pilihK = i; sound.bell(sound.t, ['D5', 'F#5', 'A5', 'B5', 'D6', 'F#6'][i], { vol: 0.24 }); buzz(10); gambar(); }); return b; }));
  $('siap').disabled = pilihK === null;
}
const simpan = () => history.replaceState(null, '', location.pathname + location.search + `#z=${zona}` + (n > 1 ? `&n=${n}&k=${k + 1}` : ''));
function jajar(N, K) { n = N; k = K; latihan = null; henti = false; lewatKe = -1; kini = null; sky.deret = [n, k]; sky.paint(); simpan(); if (n > 1) muncul(); }
$('jejer').addEventListener('click', () => { pilihK = null; gambar(); $('susun').showModal(); });
$('batal').addEventListener('click', () => $('susun').close()); $('susun').addEventListener('click', (e) => { if (e.target === $('susun')) $('susun').close(); });
$('siap').addEventListener('click', () => { if (pilihK === null) return; $('susun').close(); jajar(pilihN, pilihK); document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); });
$('keluar').addEventListener('click', () => { jajar(1, 0); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); });
$('latih').addEventListener('click', () => { henti = !henti; latihan = null; tulisan = ''; });
let diam; function muncul() { const b = $('posisi'); b.classList.add('ada'); clearTimeout(diam); diam = setTimeout(() => b.classList.remove('ada'), 5000); }
if (n > 1) { sky.deret = [n, k]; sky.paint(); muncul(); }

// ---- the exact time, and a screen that stays on when it matters ----
const cocok = async () => { jam.gagal = !(await jam.cocok()); };
if (!uji) { cocok(); setInterval(() => { if (!document.hidden && (s < -25 || s > LAMA)) cocok(); }, 240000); }
let kunci = null, tidurSejak = 0;
async function jaga() { if (uji || document.hidden || (kunci && !kunci.released) || !(s > -900 || n > 1 || latihan !== null)) return; kunci = await stayAwake(); }
setInterval(jaga, 4000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { tidurSejak = performance.now(); return; } kunci = null; jaga(); if (!uji) cocok(); if (performance.now() - tidurSejak > 1500) kini = null; }); // come back into the middle of it

let genap = false;
function frame(now, dt) {
  const ms = waktu(now), t = tujuan(ms); if (!uji) jam.tick();
  if (!kini || t.at !== kini.at || Math.abs(sky.unitsW - W0) > 0.6) { bersihkan(); W0 = sky.unitsW; jauhAt = Math.min(jauhAt, now + 1); }
  kini = t; s = (ms - t.at) / 1000;
  fase = s < -60 ? 'lama' : s < MULAI ? 'menit' : s < LAMA ? 'acara' : 'pesta';
  if (s > -61 && !pesta) pesta = new Pesta(sky, sound, { n, k, tahun: t.tahun, musik, terus: !t.latihan });
  if (s < MULAI) {
    const tot = Math.ceil(-s); if (tot !== total) { angka.atur(baris(tot), total < 0 ? now : now - (tot + s)); total = tot; }
    menunggu(now, ms); angka.sinar(now, tot <= 60 ? [1, 0.62, 0.36] : [1, 0.8, 0.5], tot <= 60 ? 0.16 : 0.1);
    if (sound.started && !musik.on && s < -64 && k === 0) musik.play('nyala', { at: now + 0.5, level: 0, vol: 0.5 });
    if (musik.on && s > -62.5) musik.stop(2);
  } else if (angka.on) { if (angka.isi.size) angka.jatuh(now); if (s > MULAI + 3) angka.tutup(); }
  pesta?.update(now, s); musik.tick(now); panaskan(now); tulis(ms);
  if (s < -65 && !uji && (genap = !genap)) return; // hours of waiting: half the frames is enough, and kinder to the battery
  alat.sparkler(now);
  const gelap = s > -0.5 && s < 0 ? 1 - 0.75 * Math.min(1, (s + 0.5) / 0.3) : 1, silau = s >= 0 && s < 3 && !calm ? 1.1 * Math.exp(-s * 3.4) : 0; // the sky holds its breath, then goes off
  sky.dim = gelap; sky.render(now, { exposure: 1.3 + silau });
}
start({ sky, sound, clock, frame, onResize: (f) => sky.resize(f), extra: { get pesta() { return pesta; }, get s() { return s; }, get fase() { return fase; }, jam, angka, coba, jajar, get n() { return n; }, get k() { return k; } } });
