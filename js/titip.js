// A photo on its way to a friend. The film (small grids of numbers, not the photo itself) is packed into one picture, locked on this phone,
// kept online for 30 days, and unlocked on the other phone. The key is only in the link, after the #, and browsers never send that part.
import { GAYA } from './percik.js';

const API = /(^|\.)github\.io$/.test(location.hostname) ? 'https://nyala-yuk.pages.dev/api/foto' : new URL('api/foto', location.href).href;
export const LOKAL = 'lokal'; // "the photo is in this tab", for a sender who only has a look
const DEKAT = 'nyala-foto', TITIPAN = 'nyala-titipan', KEPALA = 6, KOLOM = 6, tegak = (n) => Math.ceil(n / 16) * 16; // whole JPEG blocks, so neighbours never mix

const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const dari64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };

// one tile per grid: how bright on top, colour and "is this a person" at half size below it
const ubin = (n, w, h) => { const H = tegak(h), s = Math.ceil(h / 2), kol = Math.min(n, KOLOM), tinggi = H + tegak(s); return { H, s, kol, tinggi, W: w * kol, T: tinggi * Math.ceil(n / kol), di: (i) => [(i % kol) * w, Math.floor(i / kol) * tinggi] }; };
export async function kemas({ film, fps, gaya = 'emas' }, mutu = 0.8) {
  const n = film.length, { w, h } = film[0], u = ubin(n, w, h), [c, p] = kanvas(u.W, u.T), [k, q] = kanvas(w, h), N = w * h * 4, lukis = (isi) => { const im = q.createImageData(w, h); isi(im.data); return im; };
  film.forEach(({ data }, i) => {
    const [x, y] = u.di(i); p.putImageData(lukis((d) => { for (let j = 0; j < N; j += 4) { d[j] = d[j + 1] = d[j + 2] = data[j + 3]; d[j + 3] = 255; } }), x, y);
    q.putImageData(lukis((d) => { for (let j = 0; j < N; j += 4) { d[j] = data[j]; d[j + 1] = data[j + 1]; d[j + 2] = data[j + 2]; d[j + 3] = 255; } }), 0, 0); p.drawImage(k, 0, 0, w, h, x, y + u.H, w / 2, u.s);
    q.putImageData(lukis((d) => { for (let j = 0; j < N; j += 4) { d[j] = d[j + 1] = d[j + 2] = data[N + j]; d[j + 3] = 255; } }), 0, 0); p.drawImage(k, 0, 0, w, h, x + w / 2, y + u.H, w / 2, u.s);
  });
  const jpg = await new Promise((r) => c.toBlob(r, 'image/jpeg', mutu)); if (!jpg || jpg.type !== 'image/jpeg') throw new Error('kemas');
  const out = new Uint8Array(KEPALA + jpg.size); out.set([78, 1, n, Math.round(fps * 10), h, GAYA[gaya] ?? 0]); out.set(new Uint8Array(await jpg.arrayBuffer()), KEPALA); return out;
}
export async function urai(bytes) {
  const [N, v, n, f, h, g] = bytes; if (N !== 78 || v !== 1 || !n || n > 60 || !f || h < 60 || h > 200) throw new Error('isi'); const w = 128, u = ubin(n, w, h), blob = new Blob([bytes.subarray(KEPALA)], { type: 'image/jpeg' });
  let im; try { im = await createImageBitmap(blob); } catch { const url = URL.createObjectURL(blob); im = new Image(); im.src = url; await im.decode(); URL.revokeObjectURL(url); }
  if ((im.naturalWidth || im.width) !== u.W || (im.naturalHeight || im.height) !== u.T) throw new Error('ukuran');
  const [, q] = kanvas(w, h), baca = (x, y, a, b) => { q.drawImage(im, x, y, a, b, 0, 0, w, h); return q.getImageData(0, 0, w, h).data; }, B = w * h * 4, film = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = u.di(i), data = new Uint8Array(B * 2); let d = baca(x, y + u.H, w / 2, u.s); data.set(d); d = baca(x, y, w, h); for (let j = 0; j < B; j += 4) data[j + 3] = d[j + 1];
    d = baca(x + w / 2, y + u.H, w / 2, u.s); for (let j = 0; j < B; j += 4) data[B + j] = d[j + 1]; film.push({ w, h, aspek: w / h, data });
  }
  im.close?.(); return { film, fps: f / 10, gaya: Object.keys(GAYA)[g] || 'emas' };
}

// ---- lock and store ----
const NOL = new Uint8Array(12); // every key locks one photo only, so the counter may start at zero
const gembok = (k, guna) => crypto.subtle.importKey('raw', k, 'AES-GCM', false, [guna]);
async function minta(url, opsi, detik) { const h = new AbortController(), t = setTimeout(() => h.abort(), detik * 1000); try { const r = await fetch(url, { ...opsi, signal: h.signal, credentials: 'same-origin', referrerPolicy: 'no-referrer' }); return [r, r.ok ? await r.arrayBuffer() : null]; } finally { clearTimeout(t); } }
// locks and stores; gives the word that goes into the link: 12 letters for the place, 22 for the key
export async function titip(bytes) {
  if (!globalThis.crypto?.subtle) throw new Error('https'); const k = crypto.getRandomValues(new Uint8Array(16)), isi = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: NOL }, await gembok(k, 'encrypt'), bytes);
  const [r, b] = await minta(API, { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-nyala': '1' }, body: isi }, 40); if (!b) throw new Error(r.status === 401 ? 'kunci' : 'titip ' + r.status);
  const { id } = JSON.parse(new TextDecoder().decode(b)); if (!/^[\w-]{12}$/.test(id)) throw new Error('id'); return id + b64(k);
}
// throws 'hilang' when the 30 days are over
export async function ambil(kata) {
  if (kata === LOKAL) { const f = dekat(); if (!f) throw new Error('hilang'); return urai(f); }
  let r, b; for (let i = 0; ; i++) { try { [r, b] = await minta(`${API}/${kata.slice(0, 12)}`, {}, 25); break; } catch (e) { if (i > 1) throw e; await new Promise((ok) => setTimeout(ok, 700 * (i + 1))); } }
  if (!b) throw new Error(r.status === 404 ? 'hilang' : 'ambil ' + r.status);
  return urai(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: NOL }, await gembok(dari64(kata.slice(12)), 'decrypt'), b)));
}

// ---- between two pages of this tab ----
export const taruh = (bytes) => { try { sessionStorage.setItem(DEKAT, b64(bytes)); sessionStorage.removeItem(TITIPAN); return true; } catch { return false; } };
export const dekat = () => { try { const s = sessionStorage.getItem(DEKAT); return s ? dari64(s) : null; } catch { return null; } };
export const buang = () => { try { sessionStorage.removeItem(DEKAT); sessionStorage.removeItem(TITIPAN); } catch { /* private mode */ } };
export const titipan = (kata) => { try { if (kata) sessionStorage.setItem(TITIPAN, kata); return sessionStorage.getItem(TITIPAN) || ''; } catch { return kata || ''; } }; // stored once, for as many friends as you like
