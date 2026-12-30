// The gift travels inside the link, after the #, so names never reach a server. Of a photo, only the place and the key are in here (js/titip.js).
import { LAGU } from './lagu.js';
import { padat, lega } from './padat.js';

export const OCC = { natal: 'Natal', tahunbaru: 'Tahun baru', ultah: 'Ulang tahun', bebas: 'Bebas' };
const PALS = ['natal', 'emas', 'mawar', 'laut', 'rame'];
export const SONG = { natal: 'jingle', tahunbaru: 'auld', ultah: 'ultah', bebas: 'nyala' }; // what plays when nobody chose, also for links from before there were songs
export const MAX = { to: 60, from: 40, msg: 1000, langit: 140, orang: 20 }; // langit = how much of a wish explodes; a longer one is also a letter

const BUANG = /[\u0000-\u0009\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, potong = (s, n) => [...s].slice(0, n).join('').trim();
const clean = (s, n) => potong(String(s ?? '').replace(BUANG, ' ').replace(/\s+/g, ' ').trim(), n);
const surat = (s, n) => potong(String(s ?? '').replace(/\r\n?/g, '\n').replace(BUANG, ' ').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim(), n); // keeps its lines

export function normal(d) {
  const occ = Object.hasOwn(OCC, d.occ) ? d.occ : 'tahunbaru';
  return {
    to: clean(d.to, MAX.to), from: clean(d.from, MAX.from), msg: surat(d.msg, MAX.msg),
    occ, pal: PALS.includes(d.pal) ? d.pal : 'emas', song: Object.hasOwn(LAGU, d.song) ? d.song : SONG[occ],
    foto: /^([\w-]{34}|lokal)$/.test(d.foto) ? d.foto : '',
  };
}
// The part of a wish that goes into the sky: all of a short one; of a long one the first whole sentences.
export function pembuka(msg, n = MAX.langit) {
  const s = surat(msg, MAX.msg); if ([...s].length <= n) return s;
  const p = [...s].slice(0, n + 1).join(''), k = [...p.matchAll(/[.!?…]+["')\]]*(?=\s)|\n/g)].at(-1); if (k && k.index >= 25) return p.slice(0, k.index + k[0].length).trim();
  const q = p.slice(0, -1), at = q.lastIndexOf(' '); return (at > 25 ? q.slice(0, at) : potong(q, n - 1)).replace(/[\s,;:.-]+$/, '') + '…';
}

// 2 = packed words, with the photo's word in front of them if there is one:  #2<words>  or  #2<photo>.<words>
export function encode(d) {
  const n = normal(d); return '2' + (n.foto ? n.foto + '.' : '') + padat([[n.occ, n.pal, n.song].join(), n.to, n.from, n.msg, ''].join('\0'));
}
export function decode(hash) {
  try {
    const h = String(hash).replace(/^#/, ''), b = /^2(?:([\w-]{34}|lokal)\.)?([\w-]+)/.exec(h); let d;
    if (b) { const t = lega(b[2]); if (!t) return null; const [cara, to, from, msg] = t.split('\0'), [occ, pal, song] = cara.split(','); d = normal({ to, from, msg, occ, pal, song, foto: b[1] }); } else { // links from before 31 December 2026: plain base64
      const a = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(h.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
      if (!Array.isArray(a) || a[0] !== 1) return null; d = normal({ to: a[1], from: a[2], msg: a[3], occ: a[4], pal: a[5], song: a[6], foto: a[7] });
    }
    return d.to ? d : null;
  } catch { return null; }
}
