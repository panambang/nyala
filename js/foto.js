import { Sky } from './sky.js';
import { Clock, Show } from './show.js';
import { C } from './fireworks.js';
import { Percik, GAYA } from './percik.js';
import { Sound, buzz } from './audio.js';
import { Musik } from './lagu.js';
import { baca, cariOrang, tulisan } from './wajah.js';
import { teman } from './contoh.js';
import { Potret, LAMA, bingkai, kotak, barisan, musimTahunBaru } from './potret.js';
import { bisa, bikinVideo, kanvas, rekaman } from './video.js';
import { siapkanBunyi } from './pesta.js';
import { kemas, taruh } from './titip.js';
import { start, soundButton, pauseWhenHidden, stayAwake, bangunkan, sorry, calm } from './loop.js';

const $ = (id) => document.getElementById(id), kam = $('kam'), alamatSini = new URLSearchParams(location.search), uji = alamatSini.has('uji'), ucapan = alamatSini.has('ucapan'), FPS = 12, BINGKAI = 30; // 2.5 seconds of movement
let sky; try { sky = new Sky($('langit'), { maxPixels: 1.35e6, onLost: () => sorry('Grafiknya terhenti. Muat ulang halamannya, ya.') }); } catch (e) { console.error(e); sorry(); throw e; }
const sound = new Sound(), clock = new Clock(sound), musik = new Musik(sound), alat = new Show(sky, sound, { pal: 'rame' }), p = sky.percik = new Percik(sky);
soundButton($('suara'), sound); pauseWhenHidden(sound); bangunkan(sound, () => sound.night(0.03));
if (calm) { const f = sky.light.bind(sky); sky.light = (x, y, c, k, t, tau) => f(x, y, c, k * 0.4, t, tau * 1.5); sky.shake = () => {}; }

const situs = /github\.io$/.test(location.hostname) ? location.host + location.pathname.replace(/\/foto(\.html)?$/, '') + '/foto' : (location.hostname === 'localhost' ? 'nyala-yuk.pages.dev' : location.host) + '/foto'; // small line under the video
const tahun = musimTahunBaru(), alamat = () => 'https://' + situs + (/github\.io/.test(situs) ? '.html' : '');
let fase = '', gaya = 'emas', teks = tahun ? `HAPPY NEW YEAR ${tahun}` : '', film = [], fps = FPS, show = null, bunyi = null, bunyiAt = 0;
const kini = () => clock.now(), nanti = (d, fn) => { const f = fase; setTimeout(() => { if (fase === f) fn(); }, d * 1000); };
if (ucapan) { document.title = 'Foto buat ucapan | Nyala'; $('p-awal').querySelector('h1').textContent = 'Foto buat ucapan'; $('p-awal').querySelector('p').textContent = 'Muka kalian muncul di langit temanmu, paling akhir, jadi penutupnya.'; $('pulang').href = 'kirim.html'; $('pulang').setAttribute('aria-label', 'Kembali ke ucapan'); }
function ke(f) { fase = document.body.dataset.fase = f; document.body.classList.remove('bisa-lewat'); $('petunjuk').textContent = { kamera: 'Gerak dikit! Itu kamu, dari percikan.', atur: 'Geser dan cubit biar mukanya pas.' }[f] || ''; }
const aba = (t, kata) => { const a = $('aba'); a.className = 'slab'; a.textContent = t; void a.offsetWidth; a.classList.toggle('kata2', !!kata); if (t) a.classList.add('main'); };

function pilihGaya(g) { gaya = g; for (const b of document.querySelectorAll('[data-gaya]')) b.setAttribute('aria-pressed', b.dataset.gaya === g); }
pilihGaya(gaya);
document.querySelectorAll('[data-gaya]').forEach((b) => b.addEventListener('click', () => { const g = b.dataset.gaya; if (g === gaya) return; pilihGaya(g); sound.bell(sound.t, { emas: 'D5', asli: 'F#5', rame: 'A5' }[g], { vol: 0.2 }); if (fase === 'jadi') siapkanVideo(); else if (p.ubahAt > 1e5) { p.warnai(kini(), GAYA[g], 0.7); ubahSelesai = kini() + 1.2; } else p.gaya[1] = GAYA[g]; }));
let ubahSelesai = 1e9;

// ---- first screen: three drawn friends, so you see at once what it does ----
const c0 = document.createElement('canvas'); c0.width = c0.height = 480; const p0 = c0.getContext('2d'); let contoh = [], contohKe = 0, sapuAt = 0, urutan = 0;
const gambarContoh = () => { teman(p0, 480, 480, contoh.length / 23); contoh.push(baca(c0, [0, 0, 480, 480], { aspek: 1 })); };
function awal(pesan = '') {
  tutupKamera(); show?.stop(); show = null; const n = kini(); if (!contoh.length) gambarContoh(); film = contoh; fps = 9; ke('awal'); const i = $('info-awal'); i.classList.toggle('salah', !!pesan); i.textContent = pesan || (ucapan ? 'Fotonya tetap di HP ini sampai kamu bikin linknya.' : 'Fotonya tetap di HP ini, nggak dikirim ke mana pun.');
  p.kosong(); p.tempatkan(kotak(sky.unitsW, 1)); const [, cy, w, h] = p.ka; Object.assign(p, { lahir: n + 0.5, asal: [[-0.2, 0.1], [0.25, 0.12], [-0.1, -0.2], [0.15, -0.1]].map(([x, y], i) => [x * w, cy + y * h, i * 0.1]), on: true }); alat.fw.flash(0, cy, C.gold, 0.7, n + 0.5, 1); sapuAt = n + 5; urutan = 0;
}

// ---- camera ----
let arah = 'user', aliran = null, ingat = {}, lalu = null, baru = null, baruAt = 0, bacaAt = 0, jeda = 1 / 18, bidik = { x: 0.5, y: 0.5, z: 1 }, foto = null, rekamDari = 0, lampuTanya = 0, buka = 0;
const aspekSini = () => (sky.unitsW > 70 ? 1.25 : 0.8);
function tutupKamera() { buka++; aliran?.getTracks().forEach((t) => t.stop()); aliran = null; kam.srcObject = null; }
async function bukaKamera() {
  if (!navigator.mediaDevices?.getUserMedia) { awal('Browser ini nggak bisa buka kamera langsung. Pilih foto aja, atau buka di Chrome atau Safari.'); return; }
  const giliran = ++buka; let st; $('buka').disabled = true;
  try { st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: arah, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }); }
  catch (e) { $('buka').disabled = false; if (giliran === buka) awal(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'Kameranya belum diizinin. Buka izin kamera di browser, atau pilih foto aja.' : e.name === 'NotFoundError' ? 'Nggak ada kamera di sini. Pilih foto aja.' : 'Kameranya lagi dipakai aplikasi lain. Tutup dulu, atau pilih foto aja.'); return; }
  $('buka').disabled = false; if (giliran !== buka || document.hidden) { st.getTracks().forEach((t) => t.stop()); return; }
  aliran?.getTracks().forEach((t) => t.stop()); aliran = st; kam.srcObject = st; try { await kam.play(); } catch { /* starts by itself */ }
  if (giliran !== buka) return; ingat = {}; lalu = baru = null; bidik = { x: 0.5, y: 0.5, z: 1 }; lampuTanya = kini() + 1.4; st.getVideoTracks()[0].addEventListener('ended', () => { if (aliran === st && fase !== 'acara') awal('Kameranya berhenti. Coba buka lagi.'); });
  ke('kamera'); p.kosong(); p.gaya = [GAYA[gaya], GAYA[gaya]]; p.tempatkan(kotak(sky.unitsW, aspekSini())); p.kuat = 0; p.on = true; sound.bell(sound.t, 'D5', { vol: 0.2 }); sound.bell(sound.t + 0.12, 'A5', { vol: 0.2 });
}
// the part of the picture we look at: as big as fits, closer with two fingers
function potong(W, H, aspek) { let h = Math.min(H, W / aspek) / bidik.z, w = h * aspek; bidik.x = Math.min(1 - w / W / 2, Math.max(w / W / 2, bidik.x)); bidik.y = Math.min(1 - h / H / 2, Math.max(h / H / 2, bidik.y)); return [bidik.x * W - w / 2, bidik.y * H - h / 2, w, h]; }
function cermin(now) { // one camera picture becomes one grid
  if (now < bacaAt || !kam.videoWidth || kam.readyState < 2) return; const t = performance.now(), P = baca(kam, potong(kam.videoWidth, kam.videoHeight, aspekSini()), { aspek: aspekSini(), cermin: arah === 'user', ingat });
  const ms = performance.now() - t; jeda = ms > 22 ? 1 / 10 : ms > 13 ? 1 / 14 : 1 / 18; bacaAt = now + jeda; lalu = baru || P; baru = P; baruAt = now; if (p.kuat < 1) p.kuat = Math.min(1, p.kuat + 0.12);
  if (fase === 'rekam' && film.length < Math.floor((now - rekamDari) * FPS) + 1) film.push(P);
  if (lampuTanya && now > lampuTanya) { lampuTanya = 0; if (ingat.cahaya < 0.15 && arah === 'user') nyalaLampu(true); }
}
const nyalaLampu = (on) => { document.body.classList.toggle('lampu', on); $('lampu').setAttribute('aria-pressed', on); if (on && fase === 'kamera') $('petunjuk').textContent = 'Gelap, ya? Layarnya jadi lampu.'; };
$('lampu').addEventListener('click', () => { lampuTanya = 0; nyalaLampu($('lampu').getAttribute('aria-pressed') !== 'true'); });
$('buka').addEventListener('click', bukaKamera);
$('balik').addEventListener('click', () => { arah = arah === 'user' ? 'environment' : 'user'; nyalaLampu(false); aliran?.getTracks().forEach((t) => t.stop()); bukaKamera(); });
$('jepret').addEventListener('click', () => {
  if (fase !== 'kamera' || !baru) return; ke('hitung'); buzz(12);
  ['3', '2', '1'].forEach((d, i) => nanti(i * 0.85, () => { aba(d); sound.bell(sound.t, ['A4', 'A4', 'A4'][i], { vol: 0.34 }); sound.tick(sound.t, 1900, 0.14); buzz(20); }));
  nanti(2.55, () => { film = []; rekamDari = kini(); ke('rekam'); aba('Gayaaa!', true); sound.bell(sound.t, 'A5', { vol: 0.36, dur: 2.4 }); sound.bell(sound.t, 'D6', { vol: 0.2 }); buzz([30, 20, 30]); });
});
function selesaiRekam() { // the camera goes off before the show starts
  aba(''); $('jepret').querySelector('.isi').style.strokeDasharray = ''; const k = $('kilat'); k.classList.remove('main'); void k.offsetWidth; if (!calm) k.classList.add('main'); sound.strike(sound.t, 0.4); buzz(40); if (baru && film.length < 2) film.push(baru); fps = FPS; tutupKamera(); nyalaLampu(false); lanjut(0.85);
}
const lanjut = (tunda) => (ucapan ? tampilkan(tunda) : mainkan(tunda));

// ---- a photo from the gallery ----
let kerja = null; document.querySelectorAll('[data-galeri]').forEach((b) => b.addEventListener('click', () => $('berkas').click()));
$('berkas').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) pakaiFoto(f); });
async function pakaiFoto(berkas) {
  let g; try { g = await createImageBitmap(berkas); } catch { try { const u = URL.createObjectURL(berkas); g = new Image(); g.src = u; await g.decode(); URL.revokeObjectURL(u); } catch { awal('Foto itu nggak bisa dibuka di sini. Coba foto lain, JPG atau PNG.'); return; } }
  const W = g.width || g.naturalWidth, H = g.height || g.naturalHeight, k = Math.min(1, 1100 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.max(2, Math.round(W * k)); c.height = Math.max(2, Math.round(H * k)); c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); g.close?.();
  tutupKamera(); nyalaLampu(false); foto = c; foto.aspek = Math.min(1.7, Math.max(0.8, c.width / c.height)); if (sky.unitsW > 70) foto.aspek = Math.min(1.7, Math.max(1, c.width / c.height));
  bidik = { x: 0.5, y: 0.42, z: 1 }; const o = cariOrang(c, c.width, c.height); if (o) { const h0 = Math.min(c.height, c.width / foto.aspek), h = Math.max(o.sy * c.height * 5.2, o.sx * c.width * 4.6 / foto.aspek); const z = Math.min(2.6, Math.max(1, h0 / h)); bidik = { x: o.x, y: o.atas + (h0 / z / c.height) * 0.27, z }; }
  p.kosong(); p.gaya = [GAYA[gaya], GAYA[gaya]]; p.tempatkan(kotak(sky.unitsW, foto.aspek)); p.lahir = kini() + 0.05; p.asal = [0, 1, 2, 3].map((i) => [(i - 1.5) * 6, 46, i * 0.04]); p.on = true; ke('atur'); bacaFoto();
}
function bacaFoto() { baru = baca(foto, potong(foto.width, foto.height, foto.aspek), { aspek: foto.aspek }); lalu = baru; }
$('nyalain').addEventListener('click', () => { // a photo cannot move, so the camera does: a slow, small circle
  const z = { ...bidik }; film = []; for (let i = 0; i < 12; i++) { const a = (i / 11) * 3.1416, r = 0.012 / z.z; bidik = { x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, z: z.z * (1.03 + 0.022 * Math.sin(a)) }; film.push(baca(foto, potong(foto.width, foto.height, foto.aspek), { aspek: foto.aspek })); } bidik = z; fps = 3.4; lanjut(0.85);
});

// one finger moves, two fingers zoom
const jari = new Map(); let cubit = 0;
$('langit').addEventListener('pointerdown', (e) => { if (fase === 'atur' || fase === 'kamera') { jari.set(e.pointerId, [e.clientX, e.clientY]); cubit = 0; e.target.setPointerCapture?.(e.pointerId); } else if (fase === 'awal') { const [x, y] = sky.fromClient(e.clientX, e.clientY); alat.pop(kini(), x, Math.min(18, y)); } });
$('langit').addEventListener('pointermove', (e) => {
  const a = jari.get(e.pointerId); if (!a || !(fase === 'atur' || fase === 'kamera')) return; const W = fase === 'atur' ? foto.width : kam.videoWidth, H = fase === 'atur' ? foto.height : kam.videoHeight, asp = fase === 'atur' ? foto.aspek : aspekSini(), lebar = p.ka[2] / sky.unitsW * sky.stage.cw, [, , w] = potong(W, H, asp), s = w / lebar, balik = fase === 'kamera' && arah === 'user' ? -1 : 1;
  if (jari.size === 1) { bidik.x -= balik * (e.clientX - a[0]) * s / W; bidik.y -= (e.clientY - a[1]) * s / H; } jari.set(e.pointerId, [e.clientX, e.clientY]);
  if (jari.size === 2) { const [q, r] = [...jari.values()], d = Math.hypot(q[0] - r[0], q[1] - r[1]); if (cubit) bidik.z = Math.min(5, Math.max(1, bidik.z * d / cubit)); cubit = d; } if (fase === 'atur') perluBaca = true;
});
let perluBaca = false; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { jari.delete(e.pointerId); cubit = 0; });
$('langit').addEventListener('wheel', (e) => { if (fase !== 'atur' && fase !== 'kamera') return; e.preventDefault(); bidik.z = Math.min(5, Math.max(1, bidik.z * Math.exp(-e.deltaY * 0.0012))); if (fase === 'atur') perluBaca = true; }, { passive: false });

// ---- for a gift: one shell to see how it looks, then back to the wish ----
function tampilkan(tunda) {
  const n = kini(), t = n + tunda + 0.75, k = kotak(sky.unitsW, film[0].aspek), [, cy, w, h] = k; p.jatuh = n; ke('pakai'); $('info-pakai').textContent = ''; $('pakai').disabled = false;
  [[-0.2, 0.12], [0.22, 0.1], [-0.12, -0.2], [0.17, -0.16]].forEach(([x, y], i) => alat.fw.rocket(x * w * 0.6, x * w, cy + y * h, t + i * 0.09, 0.75, [C.gold, C.pink, C.sky, C.lemon][i], 0.9)); sound.launch(sound.t + tunda, 0.75, { vol: 0.3, whistle: 0.7 });
  nanti(tunda + 0.75, () => { p.kosong(); p.tempatkan(k); p.gaya = [GAYA[gaya], GAYA[gaya]]; Object.assign(p, { lahir: kini(), asal: [[-0.2, 0.12, 0], [0.22, 0.1, 0.09], [-0.12, -0.2, 0.18], [0.17, -0.16, 0.27]].map(([x, y, d]) => [x * w, cy + y * h, d]), on: true }); alat.fw.flash(0, cy, C.gold, 0.9, kini(), 1.2); sound.boom(sound.t, { size: 1.6, vol: 0.85 }); sound.crackle(sound.t + 0.35, { vol: 0.26, long: true }); sky.shake(1.2, kini()); buzz([20, 30, 60]); });
}
async function keUcapan(tombol) { // the photo waits in this tab until a link is made
  tombol.disabled = true; let ok = false; try { ok = taruh(await kemas({ film, fps, gaya })); } catch (e) { console.error(e); }
  if (ok) location.href = 'kirim.html?foto'; else { tombol.disabled = false; const t = 'Fotonya nggak bisa disimpan di browser ini. Coba bukan mode penyamaran.'; if (fase === 'jadi') status(t); else $('info-pakai').textContent = t; }
}
$('pakai').addEventListener('click', () => keUcapan($('pakai'))); $('ke-ucapan').addEventListener('click', () => { batalVideo(); keUcapan($('ke-ucapan')); });
$('ulang').addEventListener('click', () => (foto ? ulangFoto() : bukaKamera()));

// ---- the show ----
let rek = null, video = null, jaga = null;
async function mainkan(tunda = 0) {
  const n = kini(); if (tunda) p.jatuh = n; else p.on = false; ke('acara'); batalVideo(); kunciLayar(); sky.clear();
  const cfg = await bisa(); if (fase !== 'acara') return; if (!cfg && !video) { sky.stage.kunci = true; sky.cap(situs); rek = rekaman($('langit'), sound); } // this browser can only film along
  show = new Potret(sky, sound, { film, fps, gaya, teks, musik }).plan(Math.max(kini(), n + tunda) + 0.1); show.onEnd = () => jadi(); nanti(4, () => document.body.classList.add('bisa-lewat'));
}
$('lewati').addEventListener('click', () => { if (fase !== 'acara') return; show?.stop(); jadi(true); });
async function kunciLayar() { if (!jaga || jaga.released) jaga = await stayAwake(); }
async function jadi(dipotong = false) {
  show = null; musik.stop(0.5); p.on = false; if (rek) { const r = rek; rek = null; sky.stage.kunci = false; sky.cap(''); const b = await r.stop(); if (!dipotong) pasangVideo(b); }
  ke('jadi'); if (!video) siapkanVideo();
}

// ---- the video ----
let henti = null, gagalKe = 0;
function batalVideo() { henti?.abort(); henti = null; }
const status = (t) => { if ($('status').textContent !== t) $('status').textContent = t; };
async function siapkanVideo() {
  batalVideo(); if (video) { URL.revokeObjectURL(video.url); video = null; } const kartu = $('kartu'), ks = $('kirim-simpan'); kartu.querySelectorAll('canvas,video').forEach((x) => x.remove()); kartu.classList.remove('beres'); delete $('dengar').dataset.teks; ks.classList.add('tunggu'); ks.hidden = false; $('ulangi').hidden = true; kartu.style.setProperty('--maju', 0);
  if (!(await bisa())) { status('Videonya direkam sambil diputar.'); ks.hidden = true; $('ulangi').hidden = false; $('coba-lagi').textContent = 'Putar dan rekam'; return; }
  const h = henti = new AbortController(); status('Videonya lagi dibikin…'); await new Promise((r) => setTimeout(r, 60)); if (h.signal.aborted) return;
  try {
    kartu.prepend(kanvas()); const b = await bikinVideo({ film, fps, gaya, teks }, { cap: situs, henti: h.signal, maju: (q) => { kartu.style.setProperty('--maju', q.toFixed(3)); status(`Videonya lagi dibikin… ${Math.round(q * 100)}%`); } });
    if (h.signal.aborted) return; henti = null; gagalKe = 0; pasangVideo(b);
  } catch (e) { if (e.name === 'AbortError' || h.signal.aborted) return; console.error(e); henti = null; gagalKe++; status('Videonya gagal dibikin.'); ks.hidden = true; $('ulangi').hidden = false; $('coba-lagi').textContent = 'Coba lagi'; }
}
$('coba-lagi').addEventListener('click', async () => { if (await bisa()) siapkanVideo(); else mainkan(); });
function pasangVideo(blob) {
  const mp4 = blob.type.includes('mp4'), nama = `kembang-api${tahun ? '-' + tahun : ''}.${mp4 ? 'mp4' : 'webm'}`, url = URL.createObjectURL(blob), v = document.createElement('video'), file = new File([blob], nama, { type: blob.type }); video = { url, file };
  Object.assign(v, { src: url, muted: true, loop: true, playsInline: true, autoplay: true }); const kartu = $('kartu'); kartu.querySelectorAll('canvas,video').forEach((x) => x.remove()); kartu.prepend(v); kartu.classList.add('beres'); v.play().catch(() => {}); $('dengar').dataset.teks = 'Ketuk buat dengar';
  const s = $('simpan'), ks = $('kirim-simpan'), kirim = !!navigator.canShare?.({ files: [file] }); s.href = url; s.download = nama; ks.classList.remove('tunggu'); ks.classList.toggle('tanpa-kirim', !kirim); ks.hidden = false; $('ulangi').hidden = true; status(kirim ? 'Jadi! Kirim ke grup.' : 'Jadi! Simpan videonya.');
  sound.bell(sound.t, 'D5', { vol: 0.26 }); sound.bell(sound.t + 0.1, 'F#5', { vol: 0.26 }); sound.bell(sound.t + 0.2, 'A5', { vol: 0.3, dur: 2.4 }); buzz([20, 40, 20]);
}
$('dengar').addEventListener('click', () => { const v = $('kartu').querySelector('video'); if (!v) return; if (v.muted) { v.muted = false; v.currentTime = 0; v.play().catch(() => {}); delete $('dengar').dataset.teks; } else { v.muted = true; $('dengar').dataset.teks = 'Ketuk buat dengar'; } });
$('kirim').addEventListener('click', async () => {
  if (!video) return; const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), isi = { files: [video.file] }; if (!iOS) isi.text = `Muka kita jadi kembang api! Bikin punyamu: ${alamat()}`; // iPhones send either the video or the words, so there only the video
  try { await navigator.share(isi); status('Terkirim? Bikin lagi yuk.'); } catch (e) { if (e.name !== 'AbortError') { status('Nggak bisa kirim dari sini. Simpan dulu videonya.'); $('kirim-simpan').classList.add('tanpa-kirim'); } }
});
$('simpan').addEventListener('click', () => status('Cek folder Download atau galeri.'));
$('lagi').addEventListener('click', () => { batalVideo(); diamkan(); foto ? ulangFoto() : bukaKamera(); });
function ulangFoto() { foto = null; awal(); }
$('putar').addEventListener('click', () => { diamkan(); mainkan(); });
const diamkan = () => { $('kartu').querySelector('video')?.pause(); };

// ---- the words ----
const saran = tahun ? [`HAPPY NEW YEAR ${tahun}`, `SELAMAT TAHUN BARU ${tahun}`, `HALO ${tahun}!`] : ['HAPPY BIRTHDAY', 'KITA KEREN!', 'TERIMA KASIH'];
$('saran').replaceChildren(...saran.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { $('i-kata').value = t; }); return b; }));
$('ganti-kata').addEventListener('click', () => { $('i-kata').value = teks; $('d-kata').returnValue = ''; $('d-kata').showModal(); });
$('d-kata').addEventListener('click', (e) => { if (e.target === $('d-kata')) $('d-kata').close(''); });
$('d-kata').addEventListener('close', () => { if ($('d-kata').returnValue !== 'ok') return; const t = $('i-kata').value.trim().toUpperCase(); if (t === teks) return; teks = t; siapkanVideo(); });

$('pulang').addEventListener('click', (e) => { if (fase === 'awal') return; e.preventDefault(); batalVideo(); diamkan(); foto = null; awal(); });
document.addEventListener('visibilitychange', () => { if (uji) return; if (document.hidden) { if (aliran) { const f = fase; tutupKamera(); if (f !== 'acara') { ke('kamera'); aba(''); } } } else if (['kamera', 'hitung', 'rekam'].includes(fase) && !aliran) bukaKamera(); else if (fase === 'jadi') $('kartu').querySelector('video')?.play().catch(() => {}); });

// ---- every frame ----
let jauhAt = 0, genap = false, lambat = 0;
function frame(now, dt) {
  if (sky.stage.scale < 0.6 && dt > 0.03 && ['awal', 'kamera'].includes(fase) && !p.acak && p.ubahAt > 1e5) { if (++lambat > 90) { lambat = -1e9; p.hemat(12000); } } else if (lambat > 0) lambat -= 0.5;
  if (p.ubahAt < 1e5 && now > ubahSelesai && !show) { p.sampai(); ubahSelesai = 1e9; }
  if (fase === 'awal') {
    if (contoh.length < 12 && now > contohKe && now > p.lahir + 1.6) { gambarContoh(); contohKe = now + 0.09; }
    if (now > sapuAt && !show) { sapuAt = now + 5; urutan++; p.warnai(now, [0, 1, 2][urutan % 3], 1.15); ubahSelesai = now + 1.9; }
    const [P, Q, m] = bingkai(contoh, fps, contoh.length < 12 ? 0 : now); p.film(P, Q, m);
    if (now > jauhAt) { jauhAt = now + 1.6 + Math.random() * 2; const a = alat.col(); alat.fw.quality = 0.6; alat.fw.burst(['peony', 'mum', 'willow'][Math.floor(Math.random() * 3)], (Math.random() - 0.5) * sky.unitsW * 0.9, 11 + Math.random() * 6, now + 0.05, a, C.gold, 3.6 + Math.random() * 2, 0.7); alat.fw.quality = 1; }
    sky.light(0, 46, [1, 0.8, 0.5], 0.012 * Math.min(2, dt * 60) * 3, now, 0.3);
  } else if (['kamera', 'hitung', 'rekam'].includes(fase)) {
    cermin(now); if (baru) p.film(lalu, baru, Math.min(1, (now - baruAt) / jeda)); if (now > jauhAt) { jauhAt = now + 0.4; sky.light(0, 46, [1, 0.82, 0.55], 0.15, now, 0.42); }
    if (fase === 'rekam') { const q = Math.min(1, film.length / BINGKAI); $('jepret').querySelector('.isi').style.strokeDasharray = `${q * 100} 100`; if (film.length >= BINGKAI || now - rekamDari > BINGKAI / FPS + 1.5) selesaiRekam(); }
  } else if (fase === 'atur') { if (perluBaca) { perluBaca = false; bacaFoto(); } p.film(baru); if (now > jauhAt) { jauhAt = now + 0.4; sky.light(0, 46, [1, 0.82, 0.55], 0.15, now, 0.42); } }
  else if (fase === 'pakai') { p.film(...bingkai(film, fps, now)); if (now > jauhAt) { jauhAt = now + 0.4; if (p.on && now > p.lahir && p.jatuh > 1e5) sky.light(0, 46, [1, 0.82, 0.55], 0.15, now, 0.42); } }
  else if (fase === 'jadi') { if (henti) return; if ((genap = !genap)) return; if (now > jauhAt) { jauhAt = now + 1 + Math.random() * 1.6; alat.fw.quality = 0.6; alat.fw.burst(['peony', 'mum', 'ring', 'willow'][Math.floor(Math.random() * 4)], (Math.random() - 0.5) * sky.unitsW * 0.9, 30 + Math.random() * 36, now + 0.05, alat.col(), alat.col(), 8 + Math.random() * 5, 0.6); alat.fw.quality = 1; } } // the graphics chip is busy with the video
  if (show?.live) { if (now > show.t0) show.jalan(now); else { show.update(now); } }
  musik.tick(now); panaskan(now); alat.sparkler(now);
  sky.dim = fase === 'jadi' ? 0.5 : 1; sky.render(now, { exposure: 1.3 + (show && !calm ? show.silau(now) : 0) });
}
function panaskan(now) { if (!sound.ok() || !['awal', 'kamera', 'atur'].includes(fase)) return; bunyi ||= siapkanBunyi(sound, false); if (bunyi.length && now > bunyiAt) { bunyi.shift()(now); bunyiAt = now + 0.1; } } // bells are worked out ahead, so nothing stutters in the show

awal();
start({ sky, sound, clock, frame, onResize: (f) => { sky.resize(f); if (fase === 'awal') p.tempatkan(kotak(sky.unitsW, 1)); else if (fase === 'kamera') p.tempatkan(kotak(sky.unitsW, aspekSini())); else if (fase === 'atur') p.tempatkan(kotak(sky.unitsW, foto.aspek)); else if (fase === 'pakai') p.tempatkan(kotak(sky.unitsW, film[0].aspek)); }, extra: { get fase() { return fase; }, get show() { return show; }, get film() { return film; }, get video() { return video; }, p, awal, ke, pakaiFoto, siapkanVideo, set gaya(g) { pilihGaya(g); }, set teks(t) { teks = t; }, LAMA, barisan, tulisan } });
