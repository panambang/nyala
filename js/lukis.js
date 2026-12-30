// Light painting: write in the air with a sparkler or a torch, the line stays. Or draw it on the glass with a finger.
import { Sky } from './sky.js';
import { Clock, Show } from './show.js';
import { C, Fireworks } from './fireworks.js';
import { rng } from './gl.js';
import { Cahaya } from './cahaya.js';
import { Pelacak, Garis } from './jejak.js';
import { layout } from './glyphs.js';
import { musimTahunBaru } from './potret.js';
import { Sound, buzz } from './audio.js';
import { bisa, rangkai, suaraDari, rekaman } from './video.js';
import { start, soundButton, pauseWhenHidden, stayAwake, bangunkan, sorry, calm } from './loop.js';

const $ = (id) => document.getElementById(id), kam = $('kam'), kanvas = $('langit'), uji = new URLSearchParams(location.search).has('uji');
let sky; try { sky = new Sky(kanvas, { maxPixels: 1.35e6, onLost: () => sorry('Grafiknya terhenti. Muat ulang halamannya, ya.') }); } catch (e) { console.error(e); sorry(); throw e; }
const st = sky.stage, sound = new Sound(), clock = new Clock(sound), alat = new Show(sky, sound, { pal: 'rame' }), cahaya = sky.percik = new Cahaya(sky), tahun = musimTahunBaru();
soundButton($('suara'), sound); pauseWhenHidden(sound); let malam = null; bangunkan(sound, () => { malam = sound.night(0.03); });
if (calm) { const f = sky.light.bind(sky); sky.light = (x, y, c, k, t, tau) => f(x, y, c, k * 0.4, t, tau * 1.5); sky.shake = () => {}; }
const situs = /github\.io$/.test(location.hostname) ? location.host + location.pathname.replace(/\/lukis(\.html)?$/, '') + '/lukis' : (location.hostname === 'localhost' ? 'nyala-yuk.pages.dev' : location.host) + '/lukis', alamat = () => 'https://' + situs + (/github\.io/.test(situs) ? '.html' : '');

const MAKS = 15, PIJAK = 0.15; // longest drawing; notes fall on this beat
const SKALA = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6'], AKOR = [['D3', 'A3', 'F#4'], ['B2', 'F#3', 'D4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4']];
let fase = '', gaya = 'emas', garis = new Garis(), pelacak = null, hasil = null;
const kini = () => clock.now(), nanti = (d, fn) => { const f = fase; setTimeout(() => { if (fase === f) fn(); }, d * 1000); };
const petunjuk = (t) => { if ($('petunjuk').textContent !== t) $('petunjuk').textContent = t; };
function ke(f) { fase = document.body.dataset.fase = f; document.body.classList.remove('menggambar'); petunjuk(''); }
const aba = (t, kelas = '') => { const a = $('aba'); a.className = 'slab ' + kelas; a.textContent = t; void a.offsetWidth; if (t) a.classList.add('main'); };
const tegak = () => innerWidth <= innerHeight;

function pilihGaya(g) { gaya = cahaya.gaya = g; for (const b of document.querySelectorAll('[data-gaya]')) b.setAttribute('aria-pressed', b.dataset.gaya === g); }
document.querySelectorAll('[data-gaya]').forEach((b) => b.addEventListener('click', () => { const g = b.dataset.gaya; if (g === gaya) return; pilihGaya(g); sound.bell(sound.t, { emas: 'D5', asli: 'F#5', rame: 'A5' }[g], { vol: 0.2 }); if (fase === 'jadi') olah(); else cahaya.ulang(); }));

// the canvas: the whole screen for the night sky, a fixed frame for the camera
function tata() {
  if (cahaya.langit) { kanvas.removeAttribute('style'); return; } const W = innerWidth, H = innerHeight, a = cahaya.asp, w = Math.min(W, H * a), h = w / a; kanvas.style.cssText = `width:${w}px;height:${h}px;left:${(W - w) / 2}px;top:${tegak() ? 0 : (H - h) / 2}px;right:auto;bottom:auto`;
}
function keLangit() { cahaya.langit = true; st.size = null; tata(); sky.resize(true); cahaya.ukur(); }

// ---- first screen: an invisible hand shows how it goes ----
let demo = null; const kataDemo = [...(tahun ? [String(tahun)] : []), 'HALO', 'KITA'];
function tulisDemo(n = 0) {
  const g = new Garis(), a = cahaya.asp, H = innerHeight, panel = $('p-awal').offsetHeight || H * 0.34, atas = 0.07, bawah = Math.min(0.62, (panel - 40) / H), cy = 0.5 - atas - (1 - atas - bawah) / 2, L = layout(kataDemo[n % kataDemo.length], a * 0.8, Math.min(0.3, (1 - atas - bawah) * 0.62)).letters, tangan = []; let t = 0;
  for (const l of L) { let q = null; for (const [x, y] of l.pts) { if (q) t += Math.hypot(x - q[0], y - q[1]) / 0.62; tangan.push([t, x + Math.sin(t * 7) * 0.0022, y + cy + Math.cos(t * 5.3) * 0.0022, l]); q = [x, y]; } t += 0.16; }
  demo = { n, g, tangan, i: 0, j: null, l: null, t0: kini() + 0.5, lama: t }; cahaya.bersih(); cahaya.garis = g.potong;
}
function jalanDemo(now) {
  const d = demo, t = now - d.t0; while (d.i < d.tangan.length && d.tangan[d.i][0] <= t) { const [at, x, y, l] = d.tangan[d.i++]; if (l !== d.l) { if (d.j) d.g.tutup(d.j); d.j = d.g.mulai(at, x, y, 0.011); d.l = l; } else d.g.tambah(d.j, at, x, y, 0.011); } if (d.i === d.tangan.length && d.j) { d.g.tutup(d.j); d.j = null; }
  cahaya.T = t; if (t > d.lama + 0.6) cahaya.gel = [((t - d.lama - 0.6) / 1.5) * d.lama, 1.6]; const s = d.lama + 4.2; cahaya.kuat = t > s ? Math.max(0, 1 - (t - s) / 0.7) : 1; if (t > s + 0.8) tulisDemo(d.n + 1);
}
function awal(pesan = '') {
  tutupKamera(); batal(); if (!kartuKosong()) lepasKartu(); st.kunci = false; ke('awal'); keLangit(); sky.clear(); const i = $('info-awal'); i.classList.toggle('salah', !!pesan); i.textContent = pesan || 'Semuanya tetap di HP ini, nggak dikirim ke mana pun.'; cahaya.balik = false; tulisDemo();
}

// ---- camera ----
let arah = 'user', aliran = null, buka = 0, adaBaru = false, waktuKam = -1, tKisi = 0, tKisi0 = 0, simpanAt = 0, terangAt = 0, jaga = null;
function tutupKamera() { buka++; aliran?.getTracks().forEach((t) => t.stop()); aliran = null; kam.srcObject = null; }
const kunciLayar = async () => { if (!jaga || jaga.released) jaga = await stayAwake(); };
async function bukaKamera() {
  if (!navigator.mediaDevices?.getUserMedia) { awal('Browser ini nggak bisa buka kamera langsung. Pakai jari aja, atau buka di Chrome atau Safari.'); return; }
  const giliran = ++buka; let s; $('buka').disabled = true;
  try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: arah, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); }
  catch (e) { $('buka').disabled = false; if (giliran === buka) awal(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'Kameranya belum diizinin. Buka izin kamera di browser, atau pakai jari aja.' : e.name === 'NotFoundError' ? 'Nggak ada kamera di sini. Pakai jari aja.' : 'Kameranya lagi dipakai aplikasi lain. Tutup dulu, atau pakai jari aja.'); return; }
  $('buka').disabled = false; if (giliran !== buka || document.hidden) { s.getTracks().forEach((t) => t.stop()); return; }
  aliran?.getTracks().forEach((t) => t.stop()); aliran = s; kam.srcObject = s; try { await kam.play(); } catch { /* starts by itself */ } if (giliran !== buka) return; s.getVideoTracks()[0].addEventListener('ended', () => { if (aliran === s && fase !== 'jadi') awal('Kameranya berhenti. Coba buka lagi.'); });
  if (kam.requestVideoFrameCallback) { const lagi = () => { if (aliran !== s) return; adaBaru = true; kam.requestVideoFrameCallback(lagi); }; kam.requestVideoFrameCallback(lagi); } kunciLayar(); siapKamera();
}
function siapKamera() { // ready for a new drawing
  if (!kartuKosong()) lepasKartu(); st.kunci = false; st.size = null; cahaya.langit = false; cahaya.asp = tegak() ? 9 / 16 : 16 / 9; ke('kamera'); tata(); st.resize(true); cahaya.aturKamera(cahaya.asp); cahaya.balik = false; sky.clear(); pelacak = new Pelacak(cahaya.kisi.w, cahaya.kisi.h); garis = new Garis(true); cahaya.bersih(); cahaya.garis = garis.potong; t0 = kini(); tKisi = tKisi0 = kini(); terangAt = kini() + 1.5; petunjukAt = kini() + 6; petunjuk('Sandarin HP-nya, gelapin ruangan, terus gerakin lampunya.'); pajanan(0); sound.bell(sound.t, 'D5', { vol: 0.2 }); sound.bell(sound.t + 0.12, 'A5', { vol: 0.2 });
}
const kemampuan = () => { try { return aliran?.getVideoTracks()[0].getCapabilities?.() || {}; } catch { return {}; } }, atur = async (o) => { try { await aliran?.getVideoTracks()[0].applyConstraints({ advanced: [o] }); } catch { /* this camera cannot */ } };
function pajanan(v) { const e = kemampuan().exposureCompensation; if (e && e.min < 0) atur({ exposureCompensation: v ? Math.max(e.min, v) : 0 }); } // darker while drawing: a thinner light and less noise

let cahayaRekam = 0.1, cahayaFoto = 0.3; const cerahkan = (s, tuju, paling) => Math.min(paling, Math.max(0.75, (tuju / Math.max(0.02, s)) ** 2.2)); // a dark room gets some help, a bright one is held back
let t0 = 0, tr = 0, petunjukAt = 0; // tr = time inside the drawing
function adaGambar(now) { // is there a new camera picture?
  if (kam.readyState < 2 || !kam.videoWidth) return false; if (kam.requestVideoFrameCallback) { if (adaBaru) { adaBaru = false; waktuKam = kam.currentTime; return true; } if (now - tKisi < 0.5) return false; } // some phones do not report the pictures of a hidden video if (kam.currentTime === waktuKam) return false; waktuKam = kam.currentTime; return now - tKisi > 0.012;
}
function lihat(now) {
  if (!adaGambar(now)) return; const px = cahaya.baca();
  if (px) { // the grid of the picture before this one
    const s = pelacak.suasana(px); if (fase === 'pose') cahayaFoto = s; else { if (fase === 'rekam') cahayaRekam += (s - cahayaRekam) * 0.04; else cahayaRekam = s; const lampu = pelacak.cari(px, Math.min(0.2, Math.max(0.01, tKisi - tKisi0)), fase !== 'rekam', !garis.ujung.length); garis.ikuti(lampu, tKisi - t0); }
  }
  cahaya.kamera(kam, true); tKisi0 = tKisi; tKisi = now;
  if (fase === 'rekam' && now >= simpanAt) { if (garis.awal === null && cahaya.waktu.length > 7) cahaya.waktu = []; cahaya.simpan(now - t0); simpanAt = now + (MAKS + 1.2) / cahaya.muat; }
  if (fase === 'pose' && fotoDari && now > fotoDari) { cahaya.jepret(now - fotoDari < 0.05 || !cahaya.adaFoto); if (cahaya.adaFoto >= 6 || now > fotoDari + 0.4) selesaiPose(); }
}

$('buka').addEventListener('click', bukaKamera);
$('balik').addEventListener('click', () => { arah = arah === 'user' ? 'environment' : 'user'; aliran?.getTracks().forEach((t) => t.stop()); bukaKamera(); });
let kilat = true; $('kilatan').addEventListener('click', () => { kilat = !kilat; $('kilatan').setAttribute('aria-pressed', kilat); petunjuk(kilat ? 'Kilat nyala di akhir, biar muka kalian kelihatan.' : 'Tanpa kilat.'); petunjukAt = kini() + 4; });
$('jepret').addEventListener('click', () => {
  if (fase === 'rekam') { if (garis.awal !== null) selesaiRekam(); else siapKamera(); return; } if (fase !== 'kamera' || !cahaya.crop) return; ke('hitung'); petunjuk('Pindah huruf? Tutup lampunya sebentar.'); buzz(12); pajanan(-1.5);
  ['3', '2', '1'].forEach((d, i) => nanti(i * 0.9, () => { aba(d); sound.bell(sound.t, 'A4', { vol: 0.34 }); sound.tick(sound.t, 1900, 0.14); buzz(20); })); nanti(2.7, mulaiRekam);
});
function mulaiRekam() {
  const now = kini(); garis.tutupSemua(); garis = new Garis(true); cahaya.bersih(); cahaya.garis = garis.potong; t0 = now; tr = 0; simpanAt = 0; mulaiNada(); ke('rekam'); $('jepret').setAttribute('aria-label', 'Selesai'); aba('Tulis!', 'kata2'); sound.bell(sound.t, 'A5', { vol: 0.36, dur: 2.4 }); sound.bell(sound.t, 'D6', { vol: 0.2 }); buzz([30, 20, 30]); nanti(1.1, () => aba('')); petunjuk('Nyalain lampunya, mulai nulis.');
}
function jagaRekam() { // stops by itself: the light went out, or the time is up
  const isi = $('jepret').querySelector('.isi'); if (garis.awal === null) { if (tr > 9) petunjuk('Lampunya belum kelihatan. Arahin ke kamera, atau lebih dekat.'); if (tr > 40) siapKamera(); return; }
  const n = tr - garis.awal, diam = garis.ujung.length ? 0 : tr - garis.akhir, p = garis.potong; isi.style.strokeDasharray = `${Math.min(1, n / MAKS) * 100} 100`; petunjuk(diam > 0.5 && (p.at(-1)?.s > 0.1 || p.length > 60) ? 'Udah? Tunggu bentar…' : 'Udah? Tutup lampunya 2 detik.'); if (n > MAKS || (diam > 2.1 && p.length > 24)) selesaiRekam(); else if (diam > 5) mulaiRekam();
}
let fotoDari = 0;
function selesaiRekam() { // now everybody looks at the camera
  garis.tutupSemua(); cahaya.gores(1e9); $('jepret').querySelector('.isi').style.strokeDasharray = ''; $('jepret').setAttribute('aria-label', 'Mulai melukis'); hentiNada(); ke('pose'); fotoDari = 0; cahaya.adaFoto = 0; pajanan(0); sound.bell(sound.t, 'D5', { vol: 0.3 }); sound.bell(sound.t + 0.15, 'F#5', { vol: 0.3 }); sound.bell(sound.t + 0.3, 'A5', { vol: 0.34, dur: 2.4 }); aba('Semua gaya!', 'kata3'); buzz([20, 40, 20]);
  nanti(1.3, () => { aba('2'); sound.tick(sound.t, 1900, 0.2); }); nanti(2.05, () => { aba('1'); sound.tick(sound.t, 2100, 0.2); });
  nanti(2.8, () => { aba(''); if (kilat) { if (arah === 'user') { $('kilat').className = 'nyala'; } else if (kemampuan().torch) atur({ torch: true }); } sound.strike(sound.t, 0.5); buzz(40); fotoDari = kini() + (kilat ? 0.55 : 0.05); });
  nanti(5, selesaiPose); // the camera stopped sending pictures
}
function selesaiPose() {
  if (fase !== 'pose') return; if (!cahaya.adaFoto && cahaya.crop) cahaya.jepret(true); const k = $('kilat'); if (k.className) { k.className = ''; void k.offsetWidth; if (!calm) k.className = 'main'; } if (arah !== 'user') atur({ torch: false });
  hasil = { jenis: 'kamera', potong: garis.potong, awal: garis.awal, akhir: garis.akhir, nada: nada.daftar, asp: cahaya.asp, terang: [cerahkan(cahayaRekam, 0.26, 3), cerahkan(cahayaFoto, 0.5, 9)] }; tutupKamera(); jadi();
}

// ---- finger ----
const jari = new Map(); let jariAt = -9, perfAt = 0; const titikJari = (e) => { const r = kanvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width - 0.5) * cahaya.asp, 0.5 - (e.clientY - r.top) / r.height]; }, WARNA = ['gold', 'pink', 'sky', 'lime', 'violet'].map((k) => { const c = C[k], m = Math.max(...c); return c.map((v) => v / m); });
function mulaiJari() { if (!kartuKosong()) lepasKartu(); st.kunci = false; ke('jari'); keLangit(); sky.clear(); garis = new Garis(); cahaya.bersih(); cahaya.balik = false; cahaya.garis = garis.potong; jari.clear(); tr = 0; jariAt = -9; mulaiNada(); $('selesai').disabled = true; petunjuk('Gambar di langit pakai jari. Rame-rame juga bisa.'); kunciLayar(); }
$('pakai-jari').addEventListener('click', mulaiJari); $('hapus').addEventListener('click', () => { hentiNada(); mulaiJari(); });
kanvas.addEventListener('pointerdown', (e) => { if (fase === 'awal') { const [x, y] = sky.fromClient(e.clientX, e.clientY); alat.pop(kini(), x, Math.max(20, y)); return; } if (fase !== 'jari' || jari.size > 4) return; kanvas.setPointerCapture?.(e.pointerId); const [x, y] = titikJari(e), k = [0, 1, 2, 3, 4].find((i) => ![...jari.values()].some((v) => v.k === i)); jari.set(e.pointerId, { k, j: garis.mulai(tr, x, y, 0.012, WARNA[k]) }); document.body.classList.add('menggambar'); petunjuk(''); });
kanvas.addEventListener('pointermove', (e) => { const v = jari.get(e.pointerId); if (!v || fase !== 'jari') return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = titikJari(q); garis.tambah(v.j, Math.max(v.j.titik.at(-1).t + 0.001, tr + Math.min(0.03, Math.max(-0.03, (q.timeStamp - perfAt) / 1000))), x, y, 0.012, WARNA[v.k]); } });
for (const n of ['pointerup', 'pointercancel']) kanvas.addEventListener(n, (e) => { const v = jari.get(e.pointerId); if (!v) return; jari.delete(e.pointerId); garis.tutup(v.j); if (!jari.size) document.body.classList.remove('menggambar'); $('selesai').disabled = garis.awal === null; });
$('selesai').addEventListener('click', selesaiJari);
function selesaiJari() { if (fase !== 'jari' || garis.awal === null) return; for (const v of jari.values()) garis.tutup(v.j); jari.clear(); hentiNada(); hasil = { jenis: 'jari', potong: garis.potong, awal: garis.awal, akhir: garis.akhir, nada: nada.daftar, asp: tegak() ? 9 / 16 : 16 / 9, layar: cahaya.asp }; jadi(); }

// ---- the light makes music: higher is a higher note, faster is louder ----
let nada = { daftar: [] };
function mulaiNada() { nada.desis?.stop(); nada = { daftar: [], g: -1, akor: -1, desis: null, akhir: '' }; }
function hentiNada() { nada.desis?.stop(); nada.desis = null; }
function bermusik() {
  if (garis.awal === null) return; const n = tr - garis.awal, g = Math.floor(n / PIJAK) + 1, U = garis.ujung; if (!nada.desis && sound.ok()) nada.desis = sound.fuse(sound.t, 0.01); nada.desis?.level(U.length ? 0.05 + Math.min(0.16, Math.max(...U.map((u) => u.v)) * 0.12) : 0.004);
  const a = Math.floor(n / 2.4); if (a !== nada.akor) { nada.akor = a; if (fase !== 'jari' || U.length) sound.pad(sound.t, AKOR[a % 4], 2.3, { vol: 0.06, attack: 0.25, release: 0.7 }); }
  if (g === nada.g) return; nada.g = g; const at = garis.awal + g * PIJAK; U.slice(0, 3).forEach((u, i) => { const o = nadanya(u, g, i); if (o) { nada.daftar.push({ t: at, ...o }); sound.bell(sound.t + Math.max(0, at - tr), o.n, o); } });
}
function nadanya(u, g, i) { if (u.v < 0.1) return null; const n = SKALA[Math.min(SKALA.length - 1, Math.max(0, Math.round((u.y + 0.42) * 1.2 * (SKALA.length - 1))))], sama = n === nada.akhir; if ((sama && g % 2) || (i && (g + i) % 3)) return null; nada.akhir = n; return { n, vol: (0.09 + Math.min(0.15, u.v * 0.1)) * (sama ? 0.7 : 1), pan: Math.max(-0.7, Math.min(0.7, (u.x / cahaya.asp) * 1.4)), dur: 1.6, bright: 0.8 }; }

// ---- the replay: first the finished picture for a moment, then how it was made, then the flash ----
const SAMPUL = 0.5, EKOR = 4.6;
function rencana(h) { const a = h.awal - 0.3, D = h.akhir + 0.35 - a; return { a, D, V: SAMPUL + D, lama: SAMPUL + D + EKOR }; }
let putar = null;
function siapPutar(h) { sky.clear(); cahaya.garis = h.potong; cahaya.sampai = 0; cahaya.ulang(); cahaya.R = rng(9); cahaya.gores(1e9); putar = { ...rencana(h), h, mulai: false, pecah: false, lalu: 0, api: null }; }
function gambarSaat(v) {
  const P = putar, { h, a, V } = P, dt = Math.min(0.1, Math.max(0, v - P.lalu)); P.lalu = v; const [tl, tf] = h.terang || [1, 1]; let o = { dari: 'foto', terang: tf }; cahaya.ujung = [];
  if (v < SAMPUL) { cahaya.T = 99; cahaya.gel = [-9, 0]; const q = Math.max(0, (v - 0.32) / 0.18); cahaya.kuat = 1 - q; o.terang = tf * (1 - q); o.redup = 1 - q; }
  else if (v < V) {
    if (!P.mulai) { P.mulai = true; cahaya.sampai = 0; cahaya.ulang(); } const T = a + v - SAMPUL; cahaya.T = T; cahaya.kuat = 1; let n = cahaya.sampai; while (n < h.potong.length && h.potong[n].t <= T) n++; const baru = cahaya.gores(n); cahaya.percikan(baru, v); pasangUjung(h.potong, n, T, v); terangiLangit(baru, v); o = { dari: 'lapis', terang: tl * Math.min(1, (v - SAMPUL) / 0.25) };
  } else {
    if (!P.pecah) { P.pecah = true; cahaya.gores(1e9); cahaya.pecah(v); if (cahaya.langit) pesta(v); } const s = v - V; cahaya.T = 99; cahaya.kuat = 1 + 1.7 * Math.exp(-s / 0.32); const w = (s - 0.7) / 1.5, w2 = (s - 2.6) / 1.5; cahaya.gel = w > 0 && w < 1.15 ? [a + w * P.D, 1.7] : w2 > 0 && w2 < 1.15 ? [a + w2 * P.D, 1.7] : [-9, 0]; if (s > 0.25 && v < P.lama - 0.8) cahaya.hujan(v, dt); o.kilat = calm ? 0 : Math.exp(-s / 0.13); o.zum = 1 + 0.045 * (1 - Math.exp(-s / 2.4));
  }
  lukiskan(v, o);
}
function lukiskan(t, o) { if (cahaya.langit) { sky.dim = 0.25 + 0.75 * (o.redup ?? 1); sky.render(t, { exposure: 1.3 + (o.kilat || 0) * 0.9 }); } else cahaya.render(t, { exposure: 1.25, ...o }); }
function pasangUjung(D, n, T, t) { const ada = new Map(); for (let i = n - 1; i >= 0 && i > n - 400; i--) { const p = D[i]; if (T - p.t > 0.13) break; if (!ada.has(p.id)) ada.set(p.id, p); } cahaya.ujung = [...ada.values()].map((p) => ({ x: p.x1, y: p.y1, k: (cahaya.langit ? 0.6 : 0.3) * (0.7 + 0.5 * Math.abs(Math.sin(t * 43 + p.id))), a: Math.sin(t * 9 + p.id) * 0.5, w: cahaya.warnaUjung(p) })); }
function terangiLangit(baru, t) { if (!cahaya.langit || !baru.length) return; const p = baru.at(-1), [x, y] = cahaya.dunia(p.x1, p.y1); sky.light(x, y, cahaya.warnaUjung(p), 0.17, t, 0.28); }
function pesta(t) { // over the city a drawing ends with shells around it
  const f = new Fireworks(sky, rng(31)), W = sky.unitsW, pilih = ['mum', 'peony', 'willow', 'ring', 'crackle', 'palm']; f.flash(0, 46, C.gold, 1, t, 1.2);
  [[-0.36, 60, 0.1], [0.37, 64, 0.35], [-0.3, 24, 0.75], [0.33, 27, 1.1], [0.02, 70, 1.6], [-0.38, 50, 2.1], [0.38, 46, 2.5]].forEach(([x, y, d], i) => { const c = [C.gold, C.pink, C.sky, C.lime, C.violet, C.coral][i % 6]; f.rocket(x * W * 0.6, x * W, y, t + d + 0.55, 0.75, c, 0.6); f.burst(pilih[i % 6], x * W, y, t + d + 0.55, c, C.silver, 8 + (i % 3) * 2, 0.7); });
}
function bunyi(h) { // everything you hear in the video
  const { a, D, V } = rencana(h), L = [], pada = (t, fn) => L.push({ t: Math.max(0, t), fn }), akor = Math.ceil((D - 0.2) / 2.4); let desis = null;
  pada(0.02, (s, t) => { s.sizzle(t, 0.5, { vol: 0.12 }); s.riser(t + 0.05, 0.42, 0.1); }); pada(0, (s) => s.night(0.03));
  for (const e of h.nada) { const t = SAMPUL + e.t - a; if (t < V - 0.05) pada(t, (s, q) => s.bell(q, e.n, { ...e, vol: e.vol * 1.15 })); }
  for (let i = 0; i < akor; i++) { const t = SAMPUL + 0.2 + i * 2.4, d = Math.min(2.3, V - t); if (d > 0.4) pada(t, (s, q) => { s.pad(q, AKOR[i % 4], d, { vol: 0.075, attack: 0.25, release: 0.5 }); s.bass(q, AKOR[i % 4][0], Math.min(1.6, d), 0.12); }); }
  pada(SAMPUL + 0.1, (s, t) => { desis = s.fuse(t, 0.01); }); let nyala = false; const U = []; for (const p of h.potong) { const q = U.at(-1); if (q && p.t - q[1] < 0.25) q[1] = Math.max(q[1], p.t); else U.push([p.t, p.t]); } for (const [x, y] of U) { pada(SAMPUL + 0.12 + x - a, (s, t) => desis.level(0.14, t)); pada(SAMPUL + 0.12 + y - a, (s, t) => desis.level(0.012, t)); }
  if (D > 1.6) pada(V - 1, (s, t) => s.riser(t, 1, 0.13)); pada(V, (s, t) => { desis?.stop(t); s.strike(t, 0.5); s.boom(t, { size: 1.7, vol: 0.9 }); s.crackle(t + 0.25, { vol: 0.3, long: true }); s.sizzle(t + 0.2, 3.6, { vol: 0.13 }); s.pad(t, ['D3', 'A3', 'D4', 'F#4'], 2.6, { vol: 0.1, attack: 0.05, release: 1.6 }); s.bass(t, 'D2', 1.8, 0.24); });
  ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => pada(V + 0.12 + i * PIJAK, (s, t) => s.bell(t, n, { vol: 0.26, dur: 2.6, pan: (i - 1.5) * 0.3 }))); ['A5', 'B5', 'A5', 'F#5', 'D5'].forEach((n, i) => pada(V + 1.32 + i * 0.3, (s, t) => s.bell(t, n, { vol: 0.17, dur: 2, pan: Math.sin(i) * 0.4 })));
  if (h.jenis === 'jari') [0.1, 0.35, 0.75, 1.1, 1.6, 2.1, 2.5].forEach((d, i) => pada(V + d + 0.5, (s, t) => { s.boom(t + 0.05, { size: 0.8, pan: i % 2 ? 0.5 : -0.5, vol: 0.4 }); if (i % 3 === 2) s.crackle(t + 0.3, { vol: 0.16 }); }));
  return L;
}

// ---- the result ----
let henti = null, foto = null, video = null, lihatApa = 'foto', langsung = null;
const status = (t) => { if ($('status').textContent !== t) $('status').textContent = t; }, kartuKosong = () => !$('kartu').querySelector('canvas,video,img');
function batal() { henti?.abort(); henti = null; if (langsung) { langsung.rek?.stop(); langsung = null; } }
function lepasKartu() { $('kartu').querySelectorAll('video,img').forEach((x) => x.remove()); document.body.prepend(kanvas); for (const x of [foto, video]) if (x) URL.revokeObjectURL(x.url); foto = video = null; sky.cap(''); }
function jadi() { ke('jadi'); aba(''); st.kunci = true; $('kartu').classList.toggle('lebar', hasil.asp > 1); $('cermin').parentElement.classList.toggle('sendiri', hasil.jenis === 'jari'); tampil('foto'); olah(); }
function tampil(apa) { lihatApa = apa; $('kartu').dataset.lihat = apa; for (const b of document.querySelectorAll('.dua [data-lihat]')) b.setAttribute('aria-pressed', b.dataset.lihat === apa); const v = $('kartu').querySelector('video'); if (v) { if (apa === 'video') { v.currentTime = 0; v.play().catch(() => {}); } else { v.pause(); v.muted = true; $('dengar').dataset.teks = 'Ketuk buat dengar'; } } tombol(); }
document.querySelectorAll('.dua [data-lihat]').forEach((b) => b.addEventListener('click', () => { if (lihatApa !== b.dataset.lihat) { tampil(b.dataset.lihat); buzz(8); } }));
function tombol() { // the buttons belong to what is on the card
  const x = lihatApa === 'foto' ? foto : video, ks = $('kirim-simpan'); ks.classList.toggle('tunggu', !x); if (x) { const bisaKirim = !!navigator.canShare?.({ files: [x.file] }); ks.classList.toggle('tanpa-kirim', !bisaKirim); $('simpan').href = x.url; $('simpan').download = x.file.name; status(lihatApa === 'foto' ? (bisaKirim ? 'Jadi! Kirim ke grup.' : 'Jadi! Simpan fotonya.') : bisaKirim ? 'Videonya siap dikirim.' : 'Videonya siap disimpan.'); }
  else if (lihatApa === 'video') status(langsung ? 'Videonya direkam sambil diputar.' : henti ? 'Videonya lagi dibikin…' : 'Videonya gagal dibikin.');
  const gagal = lihatApa === 'video' && !video && !henti && !langsung && foto; $('ulangi').hidden = !gagal; ks.hidden = !!gagal;
}
function ukuranHasil(besar) { const [p, l] = besar ? [1080, 1920] : [720, 1280]; st.size = hasil.asp < 1 ? [p, l] : [l, p]; if (hasil.jenis === 'jari') { cahaya.langit = true; sky.resize(true); } else st.resize(true); cahaya.ukur(); }
// a drawing made on a tall screen has to fit the 9:16 picture
function pasIsi(h) { if (h.jenis !== 'jari' || h.pas) return; h.pas = true; let x = 0, y0 = 1, y1 = -1; for (const p of h.potong) { x = Math.max(x, Math.abs(p.x0), Math.abs(p.x1)); y0 = Math.min(y0, p.y0); y1 = Math.max(y1, p.y1); } const k = Math.min(1.25, (h.asp / 2 - 0.035) / Math.max(x, 0.02), 0.9 / Math.max(0.1, y1 - y0)), my = (y0 + y1) / 2, tuju = Math.max(-0.02, Math.min(0.46 - ((y1 - y0) * k) / 2, my * k)); for (const p of h.potong) { p.x0 *= k; p.x1 *= k; p.y0 = (p.y0 - my) * k + tuju; p.y1 = (p.y1 - my) * k + tuju; p.l *= k; p.s *= k; } }
async function olah() { // photo first (at once), then the video
  batal(); const h = henti = new AbortController(), kartu = $('kartu'); kartu.querySelectorAll('video,img').forEach((x) => x.remove()); for (const x of [foto, video]) if (x) URL.revokeObjectURL(x.url); foto = video = null; kartu.classList.remove('beres'); kartu.classList.add('kosong'); kartu.style.setProperty('--maju', 0); delete $('dengar').dataset.teks; status('Bentar…'); tombol(); kanvas.removeAttribute('style'); kartu.prepend(kanvas); pasIsi(hasil); const nama = `lukis-cahaya${tahun ? '-' + tahun : ''}`;
  try {
    await new Promise((r) => setTimeout(r, 30)); if (h.signal.aborted) return; ukuranHasil(true); sky.cap(situs); siapPutar(hasil); cahaya.T = 99; cahaya.pecah(0, 360, 0.8); if (cahaya.langit) pesta(-1.4); cahaya.hujan(0, 1, 60); cahaya.kuat = 1.12; const blob = await new Promise((r) => { lukiskan(0.5, { dari: 'foto', terang: hasil.terang?.[1] || 1 }); kanvas.toBlob(r, 'image/jpeg', 0.92); }); if (h.signal.aborted) return; if (!blob) throw new Error('foto');
    foto = { url: URL.createObjectURL(blob), file: new File([blob], nama + '.jpg', { type: 'image/jpeg' }) }; const g = new Image(); g.alt = 'Lukisan cahaya kalian'; g.src = foto.url; kartu.prepend(g); tombol(); sound.bell(sound.t, 'D5', { vol: 0.24 }); sound.bell(sound.t + 0.1, 'A5', { vol: 0.26, dur: 2 }); await g.decode().catch(() => {}); await new Promise((r) => setTimeout(r, 120)); if (h.signal.aborted) return;
    ukuranHasil(false); siapPutar(hasil); const cfg = await bisa(...st.size); if (h.signal.aborted) return; if (!cfg) { henti = null; rekamLangsung(); return; }
    kartu.classList.remove('kosong'); const { lama } = putar, b = await rangkai({ canvas: kanvas, lama, cfg, suara: suaraDari(lama, bunyi(hasil)), gambar: gambarSaat, cekHenti: () => { if (h.signal.aborted) throw new DOMException('batal', 'AbortError'); }, maju: (q) => { kartu.style.setProperty('--maju', q.toFixed(3)); if (lihatApa === 'video') status(`Videonya lagi dibikin… ${Math.round(q * 100)}%`); } });
    if (h.signal.aborted) return; henti = null; pasangVideo(b, nama);
  } catch (e) { if (e.name === 'AbortError' || h.signal.aborted) return; console.error(e); henti = null; if (!foto) status('Gagal dibikin. Coba warna lain, atau lukis lagi.'); else if (lihatApa === 'video') status('Videonya gagal dibikin.'); tombol(); }
}
function rekamLangsung() { // this browser can only film along while it plays
  const rek = rekaman(kanvas, sound); if (!rek) { if (lihatApa === 'video') status('Browser ini nggak bisa bikin video. Fotonya tetap bisa.'); return; } $('kartu').classList.remove('kosong'); siapPutar(hasil); langsung = { t: kini() + 0.15, rek, acara: bunyi(hasil).sort((a, b) => a.t - b.t), i: 0 }; tombol();
}
function jalanLangsung(now) { const L = langsung, v = now - L.t; if (v < 0) return; while (L.i < L.acara.length && L.acara[L.i].t <= v + 0.1) { const e = L.acara[L.i++]; if (sound.ok()) e.fn(sound, L.t - now + sound.t + e.t); } $('kartu').style.setProperty('--maju', Math.min(1, v / putar.lama).toFixed(3)); if (v < putar.lama) { gambarSaat(v); return; } langsung = null; L.rek.stop().then((b) => { if (fase === 'jadi' && !henti) pasangVideo(b, `lukis-cahaya${tahun ? '-' + tahun : ''}`); }); }
function pasangVideo(blob, nama) {
  const mp4 = blob.type.includes('mp4'), url = URL.createObjectURL(blob), v = document.createElement('video'), kartu = $('kartu'); video = { url, file: new File([blob], `${nama}.${mp4 ? 'mp4' : 'webm'}`, { type: blob.type }) }; Object.assign(v, { src: url, muted: true, loop: true, playsInline: true }); kanvas.remove(); kartu.prepend(v); kartu.classList.remove('kosong'); kartu.classList.add('beres', 'belum'); v.addEventListener('timeupdate', () => kartu.classList.remove('belum'), { once: true }); $('dengar').dataset.teks = 'Ketuk buat dengar'; if (lihatApa === 'video') v.play().catch(() => {}); tombol(); buzz([20, 40, 20]);
}
$('coba-lagi').addEventListener('click', olah);
$('dengar').addEventListener('click', () => { const v = $('kartu').querySelector('video'); if (!v) return; if (v.muted) { v.muted = false; v.currentTime = 0; v.play().catch(() => {}); delete $('dengar').dataset.teks; } else { v.muted = true; $('dengar').dataset.teks = 'Ketuk buat dengar'; } });
$('kirim').addEventListener('click', async () => {
  const x = lihatApa === 'foto' ? foto : video; if (!x) return; const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), isi = { files: [x.file] }; if (!iOS) isi.text = `Lukisan cahaya kita! Bikin punyamu: ${alamat()}`; // iPhones send either the file or the words
  try { await navigator.share(isi); status('Terkirim? Lukis lagi yuk.'); } catch (e) { if (e.name !== 'AbortError') { status('Nggak bisa kirim dari sini. Simpan dulu.'); $('kirim-simpan').classList.add('tanpa-kirim'); } }
});
$('simpan').addEventListener('click', () => status('Cek folder Download atau galeri.'));
$('cermin').addEventListener('click', () => { cahaya.balik = !cahaya.balik; olah(); });
$('lagi').addEventListener('click', () => { const j = hasil.jenis; batal(); if (j === 'jari') mulaiJari(); else bukaKamera(); });
$('pulang').addEventListener('click', (e) => { if (fase === 'awal') return; e.preventDefault(); hentiNada(); awal(); });
document.addEventListener('visibilitychange', () => { if (uji) return; if (document.hidden) { if (aliran) { tutupKamera(); hentiNada(); aba(''); $('kilat').className = ''; ke('kamera'); } } else if (fase === 'kamera' && !aliran) bukaKamera(); else if (fase === 'jadi' && lihatApa === 'video') $('kartu').querySelector('video')?.play().catch(() => {}); });

// ---- every frame ----
let jauhAt = 0;
function frame(now, dt) {
  if (fase === 'jadi') { if (langsung) jalanLangsung(now); return; } perfAt = performance.now();
  if (fase === 'awal') {
    jalanDemo(now); if (now > jauhAt) { jauhAt = now + 1.8 + Math.random() * 2.4; const f = alat.fw; f.quality = 0.6; f.burst(['peony', 'mum', 'willow'][Math.floor(Math.random() * 3)], (Math.random() - 0.5) * sky.unitsW * 0.9, 12 + Math.random() * 6, now + 0.05, alat.col(), C.gold, 3.6 + Math.random() * 2, 0.7); f.quality = 1; }
  } else if (fase === 'jari') { if (jari.size) jariAt = now; if (now - jariAt < 0.2) tr += dt; cahaya.T = tr; bermusik(); if (garis.awal !== null && tr - garis.awal > 22) selesaiJari(); if (fase !== 'jari') return; }
  else { lihat(now); if (!['kamera', 'hitung', 'rekam', 'pose'].includes(fase)) return; if (fase !== 'pose') tr = now - t0; cahaya.T = fase === 'pose' ? 99 : tr; if (fase === 'rekam') { bermusik(); jagaRekam(); if (fase !== 'rekam') return; } }
  const baru = cahaya.gores(1e9), J = fase === 'awal' ? demo.g : garis, T = cahaya.T; if (baru.length) { cahaya.percikan(baru, now); terangiLangit(baru, now); } pasangUjung(J.potong, J.potong.length, fase === 'pose' ? 1e6 : T, now);
  if (cahaya.langit) { alat.sparkler(now); sky.dim = 1; sky.render(now, { exposure: 1.3 }); return; }
  if (fase === 'kamera' || fase === 'hitung') { cahaya.pudar(Math.exp(-dt / 0.42)); if (now > terangAt && fase === 'kamera') { terangAt = now + 0.6; if (pelacak.luas > 0.12) { petunjuk('Lampunya kedekatan. Mundur selangkah.'); petunjukAt = now + 3; } else if (pelacak.rata > 0.4) { petunjuk('Masih terang. Matiin lampu biar garisnya jelas.'); petunjukAt = now + 3; } else if (now > petunjukAt) { petunjukAt = now + 7; petunjuk($('petunjuk').textContent.startsWith('Kata panjang') || !tegak() ? 'Sandarin HP-nya, gelapin ruangan, terus gerakin lampunya.' : 'Kata panjang? Miringin HP-nya.'); } } }
  if (cahaya.crop && aliran) cahaya.render(now, { dari: 'kamera', terang: { kamera: 0.9, hitung: 0.8, rekam: 0.72, pose: 0.95 }[fase] }); else { st.into(null); st.gl.clearColor(0, 0, 0, 1); st.gl.clear(st.gl.COLOR_BUFFER_BIT); }
}

pilihGaya(gaya); awal();
start({ sky, sound, clock, frame, onResize: (f) => {
  if (fase === 'jadi') return; if (cahaya.langit) { sky.resize(f); if (fase === 'awal') tulisDemo(demo?.n || 0); cahaya.ukur(); return; }
  if (!f && fase === 'kamera' && (cahaya.asp < 1) !== tegak()) { siapKamera(); return; } tata(); st.resize(f); cahaya.ukur();
}, extra: { get fase() { return fase; }, get garis() { return garis; }, get hasil() { return hasil; }, set hasil(h) { hasil = h; }, get foto() { return foto; }, get video() { return video; }, get pelacak() { return pelacak; }, cahaya, jadi, awal, ke } });
