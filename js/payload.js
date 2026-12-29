// The gift travels inside the link, after the #, so names never reach a server. Of a photo, only the place and the key are in here (js/titip.js).
import { LAGU } from './lagu.js';

export const OCC = { natal: 'Natal', tahunbaru: 'Tahun baru', ultah: 'Ulang tahun', bebas: 'Bebas' };
const PALS = ['natal', 'emas', 'mawar', 'laut', 'rame'];
export const SONG = { natal: 'jingle', tahunbaru: 'auld', ultah: 'ultah', bebas: 'nyala' }; // what plays when nobody chose, also for links from before there were songs
export const MAX = { to: 24, from: 24, msg: 140 };

const clean = (s, n) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, n).join('');

export function normal(d) {
  const occ = Object.hasOwn(OCC, d.occ) ? d.occ : 'tahunbaru';
  return {
    to: clean(d.to, MAX.to), from: clean(d.from, MAX.from), msg: clean(d.msg, MAX.msg),
    occ, pal: PALS.includes(d.pal) ? d.pal : 'emas', song: Object.hasOwn(LAGU, d.song) ? d.song : SONG[occ],
    foto: /^([\w-]{34}|lokal)$/.test(d.foto) ? d.foto : '',
  };
}
export function encode(d) {
  const n = normal(d), bytes = new TextEncoder().encode(JSON.stringify([1, n.to, n.from, n.msg, n.occ, n.pal, n.song, ...(n.foto ? [n.foto] : [])]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(hash) {
  try {
    const raw = atob(hash.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/'));
    const a = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    if (!Array.isArray(a) || a[0] !== 1) return null;
    const d = normal({ to: a[1], from: a[2], msg: a[3], occ: a[4], pal: a[5], song: a[6], foto: a[7] });
    return d.to ? d : null;
  } catch { return null; }
}
