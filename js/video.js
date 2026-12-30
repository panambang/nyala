// Makes the video on the phone itself: every frame is drawn at its own time, so it is smooth even when the phone is slow.
// Picture: H.264, sound: AAC, together in an MP4, because that is what WhatsApp, TikTok and Instagram all take.
import { Sky } from './sky.js';
import { Percik } from './percik.js';
import { Potret, LAMA, barisan, musimTahunBaru } from './potret.js';
import { Sound } from './audio.js';
import { Musik } from './lagu.js';

const FPS = 30, W = 720, H = 1280, SR = 48000;
const AAC = { codec: 'mp4a.40.2', sampleRate: SR, numberOfChannels: 2, bitrate: 160000 };
const napas = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); // let the page breathe, also when it is in the background

const cek = new Map(); // can this browser do it? asked once per size
export function bisa(w = W, h = H) {
  const kunci = w + 'x' + h; if (!cek.has(kunci)) cek.set(kunci, (async () => {
    if (!('VideoEncoder' in window && 'AudioEncoder' in window && 'VideoFrame' in window && window.OfflineAudioContext)) return null;
    try {
      if (!(await AudioEncoder.isConfigSupported(AAC)).supported) return null;
      for (const codec of ['avc1.64001f', 'avc1.4d001f', 'avc1.42e01f', 'avc1.42001f']) for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
        const c = { codec, width: w, height: h, bitrate: 4.2e6, framerate: FPS, hardwareAcceleration, avc: { format: 'avc' } }; if ((await VideoEncoder.isConfigSupported(c)).supported) return c;
      }
    } catch { /* not this one */ } return null;
  })()); return cek.get(kunci);
}

// ---- sound: the same show, played into a file at many times normal speed ----
const LANGKAH = 0.4, DIAM = new Proxy({ t: -1e5 }, { get: (o, k) => (k in o ? o[k] : () => ({ stop() {}, level() {} })) });
async function suaranya(opsi, lebar) {
  const ctx = new OfflineAudioContext(2, Math.ceil(LAMA * SR), SR), s = new Sound(ctx), diam = () => {};
  const langit = { unitsW: lebar, stage: { ch: 760 }, parts: { spawn: diam }, light: diam, smoke: diam, shake: diam, percik: { kosong: diam, tempatkan: diam, warnai: diam, sampai: diam, terbang: diam } };
  const luar = Object.create(s, { t: { value: -1e5 } }), musik = new Musik(s), show = new Potret(langit, luar, { ...opsi, musik }).plan(0); // the show's own clock stays off, so no phone buzzes
  // notes are made just before they sound: a finished note costs nothing, a waiting one does
  let i = 0; const sampai = (t) => { while (i < show.ev.length && show.ev[i].go <= t) show.ev[i++].run(); while (musik.on && musik.next < t) { musik.step(musik.i++, musik.next); musik.next += (0.25 * musik.S.q) / musik.tempo; if (musik.i >= musik.steps) musik.on = false; } };
  return cepat(ctx, LAMA, sampai);
}
function cepat(ctx, lama, sampai) { if (ctx.suspend) { for (let t = LANGKAH; t < lama; t += LANGKAH) ctx.suspend(t).then(() => { sampai(t + LANGKAH + 0.1); ctx.resume(); }); sampai(LANGKAH + 0.1); } else sampai(1e9); return ctx.startRendering(); }
// any list of sounds: [{ t, fn(sound, t) }]
export async function suaraDari(lama, daftar) { const ctx = new OfflineAudioContext(2, Math.ceil(lama * SR), SR), s = new Sound(ctx), L = [...daftar].sort((a, b) => a.t - b.t); let i = 0; return cepat(ctx, lama, (t) => { while (i < L.length && L[i].t <= t) { const e = L[i++]; e.fn(s, e.t); } }); }

// ---- the file ----
const teks = (s) => [...s].map((c) => c.charCodeAt(0)), u8 = (...v) => v, u16 = (v) => [(v >> 8) & 255, v & 255], u32 = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const gabung = (list) => { let n = 0; for (const a of list) n += a.length; const o = new Uint8Array(n); n = 0; for (const a of list) { o.set(a, n); n += a.length; } return o; };
const box = (type, ...isi) => { const b = gabung(isi.map((x) => (x instanceof Uint8Array ? x : Uint8Array.from(x)))); return gabung([Uint8Array.from(u32(b.length + 8)), Uint8Array.from(teks(type)), b]); };
const penuh = (type, v, f, ...isi) => box(type, u8(v, (f >> 16) & 255, (f >> 8) & 255, f & 255), ...isi);
const MAT = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);
const runs = (list) => { const o = []; for (const v of list) { if (o.length && o.at(-1)[1] === v) o.at(-1)[0]++; else o.push([1, v]); } return o; };

// v, a = { chunks: [{ data, key, ts, dur }], desc }; times in microseconds, chunks in the order they were made
export function mp4(v, a) {
  const W = v.w || 720, H = v.h || 1280;
  const VT = 90000, us = (x, r) => Math.round(x * r / 1e6), jalur = [{ ...v, rate: VT, kind: 'vide' }, { ...a, rate: SR, kind: 'soun' }];
  for (const j of jalur) {
    const ts = j.chunks.map((c) => us(c.ts, j.rate)), urut = [...ts].sort((x, y) => x - y); j.dts = urut.map((t) => t - urut[0]); // decoding goes in order; showing may differ
    j.ctts = ts.map((t, i) => t - urut[0] - j.dts[i]); j.geser = Math.max(0, -Math.min(...j.ctts)); j.ctts = j.ctts.map((x) => x + j.geser);
    j.durs = j.dts.map((t, i) => (i + 1 < j.dts.length ? j.dts[i + 1] - t : us(j.chunks[i].dur || 0, j.rate) || (i ? t - j.dts[i - 1] : 1))); j.total = j.durs.reduce((x, y) => x + y, 0);
  }
  const potong = []; // half a second of picture, half a second of sound, and so on
  { const at = [0, 0]; for (let t = 0.5; at[0] < jalur[0].chunks.length || at[1] < jalur[1].chunks.length; t += 0.5) jalur.forEach((j, k) => { const dari = at[k]; while (at[k] < j.chunks.length && j.dts[at[k]] < t * j.rate) at[k]++; if (at[k] > dari) potong.push([k, dari, at[k] - dari]); }); }
  const lama = Math.max(...jalur.map((j) => Math.round(j.total / j.rate * 1000)));
  const kepala = (mulai) => {
    let off = mulai; const letak = [[], []]; for (const [k, d, n] of potong) { letak[k].push([off, n]); for (let i = d; i < d + n; i++) off += jalur[k].chunks[i].data.length; }
    const trak = jalur.map((j, k) => {
      const vid = k === 0, entri = vid
        ? box('avc1', u8(0, 0, 0, 0, 0, 0), u16(1), new Uint8Array(16), u16(W), u16(H), u32(0x480000), u32(0x480000), u32(0), u16(1), new Uint8Array(32), u16(24), u16(65535), box('avcC', j.desc), box('colr', teks('nclx'), u16(1), u16(1), u16(1), u8(0)))
        : box('mp4a', u8(0, 0, 0, 0, 0, 0), u16(1), new Uint8Array(8), u16(2), u16(16), u32(0), u32(SR * 65536), penuh('esds', 0, 0, u8(3, 23 + j.desc.length), u16(2), u8(0), u8(4, 15 + j.desc.length, 0x40, 0x15, 0, 0, 0), u32(AAC.bitrate), u32(AAC.bitrate), u8(5, j.desc.length), j.desc, u8(6, 1, 2)));
      const s2c = []; letak[k].forEach(([, n], i) => { if (!s2c.length || s2c.at(-1)[1] !== n) s2c.push([i + 1, n]); });
      const stts = runs(j.durs), tabel = [penuh('stsd', 0, 0, u32(1), entri), penuh('stts', 0, 0, u32(stts.length), stts.flatMap(([n, d]) => [...u32(n), ...u32(d)]))];
      if (vid) { if (j.ctts.some((x) => x)) { const c = runs(j.ctts); tabel.push(penuh('ctts', 0, 0, u32(c.length), c.flatMap(([n, d]) => [...u32(n), ...u32(d)]))); } const kunci = j.chunks.flatMap((c, i) => (c.key ? [i + 1] : [])); tabel.push(penuh('stss', 0, 0, u32(kunci.length), kunci.flatMap(u32))); }
      tabel.push(penuh('stsc', 0, 0, u32(s2c.length), s2c.flatMap(([f, n]) => [...u32(f), ...u32(n), ...u32(1)])), penuh('stsz', 0, 0, u32(0), u32(j.chunks.length), j.chunks.flatMap((c) => u32(c.data.length))), penuh('stco', 0, 0, u32(letak[k].length), letak[k].flatMap(([o]) => u32(o))));
      const ms = Math.round(j.total / j.rate * 1000);
      return box('trak', penuh('tkhd', 0, 3, u32(0), u32(0), u32(k + 1), u32(0), u32(ms), new Uint8Array(8), u16(0), u16(vid ? 0 : 1), u16(vid ? 0 : 256), u16(0), MAT, u32(vid ? W * 65536 : 0), u32(vid ? H * 65536 : 0)),
        ...(j.geser ? [box('edts', penuh('elst', 0, 0, u32(1), u32(ms), u32(j.geser), u16(1), u16(0)))] : []),
        box('mdia', penuh('mdhd', 0, 0, u32(0), u32(0), u32(j.rate), u32(j.total), u16(0x55c4), u16(0)), penuh('hdlr', 0, 0, u32(0), teks(j.kind), new Uint8Array(12), teks('Nyala'), u8(0)),
          box('minf', vid ? penuh('vmhd', 0, 1, new Uint8Array(8)) : penuh('smhd', 0, 0, u32(0)), box('dinf', penuh('dref', 0, 0, u32(1), penuh('url ', 0, 1))), box('stbl', ...tabel))));
    });
    return box('moov', penuh('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(lama), u32(0x10000), u16(256), new Uint8Array(10), MAT, new Uint8Array(24), u32(3)), ...trak);
  };
  const ftyp = box('ftyp', teks('isom'), u32(512), teks('isomiso2avc1mp41')), kira = kepala(0).length, awal = ftyp.length + kira + 8, moov = kepala(awal); let berat = 8; for (const [k, d, n] of potong) for (let i = d; i < d + n; i++) berat += jalur[k].chunks[i].data.length;
  return new Blob([ftyp, moov, Uint8Array.from([...u32(berat), ...teks('mdat')]), ...potong.flatMap(([k, d, n]) => jalur[k].chunks.slice(d, d + n).map((c) => c.data))], { type: 'video/mp4' });
}

// ---- putting it together ----
let studio = null, nada = {};
export function kanvas() { if (!studio) { const c = document.createElement('canvas'); const sky = new Sky(c, { size: [W, H], onLost: () => { studio = null; } }); sky.percik = new Percik(sky); studio = { c, sky }; } return studio.c; }

// opsi = { film, fps, gaya, teks }; maju(0..1) reports progress; henti = AbortSignal
let terakhir = Promise.resolve(); // one at a time: they share the studio
export function bikinVideo(opsi, cara) { const j = terakhir.catch(() => {}).then(() => buat(opsi, cara)); terakhir = j; return j; }
async function buat(opsi, { maju = () => {}, henti, cap = '' } = {}) {
  const cekHenti = () => { if (henti?.aborted) throw new DOMException('batal', 'AbortError'); }, cfg = await bisa(); cekHenti(); if (!cfg) throw new Error('tidak-bisa'); kanvas(); const { c, sky } = studio;
  const kunci = [musimTahunBaru(), barisan(opsi.teks || '', 1.15).length].join(); if (nada.kunci !== kunci) nada = { kunci, pcm: suaranya(opsi, sky.unitsW) }; const suara = nada.pcm; suara.catch(() => { nada = {}; }); // the sound stays the same when only the colours change
  sky.clear(); sky.percik.kosong(); sky.cap(cap); const show = new Potret(sky, DIAM, { ...opsi, sampul: true }).plan(0);
  try { return await rangkai({ canvas: c, lama: LAMA, cfg, suara, maju, cekHenti, gambar: (T) => { show.jalan(T); show.sparkler(T); const akhir = Math.min(1, Math.max(0, (LAMA - T) / 0.7)); sky.dim = 0.12 + 0.88 * akhir; sky.render(T, { exposure: 1.3 + show.silau(T) }); } }); }
  finally { sky.clear(); sky.percik.kosong(); }
}
// picture by picture into one file: gambar(T) draws the canvas at moment T, suara = promise of the finished sound
export async function rangkai({ canvas: c, lama, cfg, gambar, suara, maju = () => {}, cekHenti = () => {} }) {
  const V = { chunks: [], desc: null, w: cfg.width, h: cfg.height }, A = { chunks: [], desc: null }; let gagal = null;
  const tampung = (X) => (k, meta) => { const data = new Uint8Array(k.byteLength); k.copyTo(data); X.chunks.push({ data, key: k.type === 'key', ts: k.timestamp, dur: k.duration }); const d = meta?.decoderConfig?.description; if (d && !X.desc) X.desc = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); };
  const ae = new AudioEncoder({ output: tampung(A), error: (e) => { gagal = e; } }), ve = new VideoEncoder({ output: tampung(V), error: (e) => { gagal = e; } });
  try {
    ve.configure(cfg); const N = Math.floor(lama * FPS);
    for (let f = 0; f < N; f++) {
      const T = f / FPS; if (gagal) throw gagal; cekHenti(); gambar(T);
      const fr = new VideoFrame(c, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS), alpha: 'discard' }); ve.encode(fr, { keyFrame: f % 60 === 0 }); fr.close();
      maju(0.05 + 0.93 * (f / N)); await napas(); while (ve.encodeQueueSize > 3 && !gagal) await new Promise((r) => setTimeout(r, 4));
    }
    const pcm = await suara; cekHenti(); ae.configure(AAC); const L = pcm.getChannelData(0), R = pcm.numberOfChannels > 1 ? pcm.getChannelData(1) : L, blok = 4800;
    for (let i = 0; i < L.length; i += blok) { const n = Math.min(blok, L.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n)); d.set(R.subarray(i, i + n), n); const a = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / SR * 1e6), data: d }); ae.encode(a); a.close(); }
    await Promise.all([ve.flush(), ae.flush()]); if (gagal) throw gagal; if (!V.desc) throw new Error('tanpa-avcC'); if (!A.desc) A.desc = Uint8Array.from([0x11, 0x90]); // 48 kHz, stereo
    maju(1); return mp4(V, A);
  } finally { for (const e of [ae, ve]) if (e.state !== 'closed') e.close(); }
}

// ---- other browsers: film the page while the show plays ----
export function rekaman(canvas, sound) {
  if (!window.MediaRecorder || !canvas.captureStream) return null; const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)); if (!type) return null;
  const st = canvas.captureStream(30); let out = null; if (sound.ctx) { out = sound.ctx.createMediaStreamDestination(); sound.out.connect(out); out.stream.getAudioTracks().forEach((t) => st.addTrack(t)); }
  const rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 6e6 }), bagian = []; rec.ondataavailable = (e) => { if (e.data.size) bagian.push(e.data); }; rec.start(1000);
  return { stop: () => new Promise((r) => { rec.onstop = () => { if (out) sound.out.disconnect(out); st.getVideoTracks().forEach((t) => t.stop()); r(new Blob(bagian, { type: type.split(';')[0] })); }; rec.stop(); }) };
}
