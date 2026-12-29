// Background songs. Only old tunes that belong to everyone, arranged here and played by audio.js.
// Everything is written in D major, the same key as the fireworks.

// "F#5:1.5" = note and length in quarters; no length = 1; "-" = rest
const tune = (s) => { let at = 0; const out = []; for (const w of s.split(/\s+/)) { if (!w || w === '|') continue; const [n, d] = w.split(':'), q = Number(d || 1); if (n !== '-') out.push({ at, d: q, n }); at += q; } return { notes: out, len: at }; };

const VOICE = {
  D: ['D3', 'A3', 'D4', 'F#4'], G: ['D3', 'G3', 'B3', 'D4'], A: ['E3', 'A3', 'C#4', 'E4'], A7: ['E3', 'A3', 'C#4', 'G4'], Bm: ['D3', 'F#3', 'B3', 'D4'],
  E7: ['E3', 'G#3', 'B3', 'D4'], Em: ['E3', 'G3', 'B3', 'E4'], 'F#': ['F#3', 'A#3', 'C#4', 'F#4'],
};
const ROOT = { D: ['D2', 'A2'], G: ['G2', 'D2'], A: ['A2', 'E2'], A7: ['A2', 'E2'], Bm: ['B2', 'F#2'], E7: ['E2', 'B2'], Em: ['E2', 'B2'], 'F#': ['F#2', 'C#2'] };

// q = seconds per quarter, m = quarters per bar, parts in singing order; the last part ends the song, `tail` bars of it sound on the final word
export const LAGU = {
  jingle: { nama: 'Jingle Bells', q: 0.3, m: 4, bells: 2, tail: 1, urut: ['a', 'b', 'c', 'd'],
    a: ['', 'A4 F#5 E5 D5 | A4:3 A4:.5 A4:.5 | A4 F#5 E5 D5 | B4:4 | B4 G5 F#5 E5 | C#5:4 | A5 A5 G5 E5 | F#5:4', 'D D D G Em A A7 D'],
    b: ['', 'A4 F#5 E5 D5 | A4:4 | A4 F#5 E5 D5 | B4:3 B4 | B4 G5 F#5 E5 | A5 A5 A5 A5 | B5 A5 G5 E5 | D5:2 A5:2', 'D D D G Em A A7 D'],
    c: ['', 'F#5 F#5 F#5:2 | F#5 F#5 F#5:2 | F#5 A5 D5:1.5 E5:.5 | F#5:4 | G5 G5 G5:1.5 G5:.5 | G5 F#5 F#5 F#5:.5 F#5:.5 | F#5 E5 E5 F#5 | E5:2 A5:2', 'D D D D G D E7 A'],
    d: ['', 'F#5 F#5 F#5:2 | F#5 F#5 F#5:2 | F#5 A5 D5:1.5 E5:.5 | F#5:4 | G5 G5 G5:1.5 G5:.5 | G5 F#5 F#5 F#5:.5 F#5:.5 | A5 A5 G5 E5 | D5:4', 'D D D D G D A7 D'],
    intro: ['', 'G5 G5 G5:1.5 G5:.5 | G5 F#5 F#5 F#5:.5 F#5:.5 | A5 A5 G5 E5 | D5:4', 'G D A7 D'] },
  wish: { nama: 'We Wish You', q: 0.4, m: 3, bells: 1, tail: 1, urut: ['a', 'b', 'a'],
    a: ['A4', 'D5 D5:.5 E5:.5 D5:.5 C#5:.5 | B4 B4 B4 | E5 E5:.5 F#5:.5 E5:.5 D5:.5 | C#5 A4 A4 | F#5 F#5:.5 G5:.5 F#5:.5 E5:.5 | D5 B4 A4:.5 A4:.5 | B4 E5 C#5 | D5:3', 'D G E7 A F# Bm Em/A7 D'],
    b: ['A4', 'D5 D5 D5 | C#5:2 C#5 | D5 C#5 B4 | A4:2 E5 | F#5 E5 D5 | A5 A4 A4:.5 A4:.5 | B4 E5 C#5 | D5:3', 'D A E7 A D A Em/A7 D'],
    intro: ['A4:.5 A4:.5', 'B4 E5 C#5 | D5:3', 'Em/A7 D'] },
  malam: { nama: 'Malam Kudus', q: 0.4, m: 3, bells: 0, tail: 2, urut: ['a', 'b', 'c'],
    a: ['', 'A4:1.5 B4:.5 A4 | F#4:3 | A4:1.5 B4:.5 A4 | F#4:3 | E5:2 E5 | C#5:3 | D5:2 D5 | A4:3', 'D D D D A A7 D D'],
    b: ['', 'B4:2 B4 | D5:1.5 C#5:.5 B4 | A4:1.5 B4:.5 A4 | F#4:3 | B4:2 B4 | D5:1.5 C#5:.5 B4 | A4:1.5 B4:.5 A4 | F#4:3', 'G G D D G G D D'],
    c: ['', 'E5:2 E5 | G5:1.5 E5:.5 C#5 | D5:3 | F#5:3 | D5 A4 F#4 | A4:1.5 G4:.5 E4 | D4:3 | D5:3', 'A A7 D D D A7 D D'],
    intro: ['', 'D5 A4 F#4 | A4:1.5 G4:.5 E4 | D4:3 | -:3', 'D A7 D D'] },
  auld: { nama: 'Auld Lang Syne', q: 0.6, m: 4, bells: 0.5, tail: 1, urut: ['a', 'b', 'c', 'd'],
    a: ['A4', 'D5:1.5 D5:.5 D5 F#5 | E5:1.5 D5:.5 E5 F#5 | D5:1.5 D5:.5 F#5 A5 | B5:4', 'D A7 D G'],
    b: ['B5', 'A5:1.5 F#5:.5 F#5 D5 | E5:1.5 D5:.5 E5 F#5 | D5:1.5 B4:.5 B4 A4 | D5:4', 'D A7 G/A7 D'],
    c: ['B5', 'A5:1.5 F#5:.5 F#5 D5 | E5:1.5 D5:.5 E5 B5 | A5:1.5 F#5:.5 F#5 A5 | B5:4', 'D A7 D G'],
    d: ['D6', 'A5:1.5 F#5:.5 F#5 D5 | E5:1.5 D5:.5 E5 F#5 | D5:1.5 B4:.5 B4 A4 | D5:4', 'D A7 G/A7 D'],
    intro: ['E5 F#5', 'D5:1.5 B4:.5 B4 A4 | D5:4', 'G/A7 D'] },
  ultah: { nama: 'Happy Birthday', q: 0.6, m: 3, bells: 0.5, tail: 1, urut: ['a'],
    a: ['A4:.75 A4:.25', 'B4 A4 D5 | C#5:2 A4:.75 A4:.25 | B4 A4 E5 | D5:2 A4:.75 A4:.25 | A5 F#5 D5 | C#5 B4 G5:.75 G5:.25 | F#5 D5 E5 | D5:3', 'D A A7 D D G D/A7 D'],
    intro: ['G5:.75 G5:.25', 'F#5 D5 E5 | D5:3', 'D/A7 D'] },
  nyala: { nama: 'Musik Nyala', q: 0.6, m: 4, bells: 0, tail: 1, urut: ['a', 'b'],
    a: ['', '- A4:.5 D5:.5 F#5:.5 A5:.5 E5 | - C#5:.5 E5:.5 A5:.5 B5:.5 E5 | - D5:.5 F#5:.5 B5:.5 A5:.5 F#5 | - D5:.5 G5:.5 B5:.5 A5:.5 D5', 'D A Bm G'],
    b: ['', '- A5:.5 F#5:.5 D5:.5 A4:.5 E5 | - E5:.5 C#5:.5 A5:.5 E5:.5 B4 | - B5:.5 F#5:.5 D5:.5 F#5:.5 A5 | D5:4', 'G A Bm D'] },
};

const parts = new Map();
function part(key, name) {
  const id = key + name; if (parts.has(id)) return parts.get(id);
  const S = LAGU[key], [pre, mel, ch] = S[name], p = tune(pre), m = tune(mel), bars = ch.split(' ');
  if (Math.abs(m.len - bars.length * S.m) > 1e-6) throw new Error(`Lagu ${id}: ${m.len} ketuk untuk ${bars.length} birama`);
  const out = { bars: bars.length, len: m.len, pre: p.notes.map((n) => ({ ...n, at: n.at - p.len })), mel: m.notes, ch: bars.flatMap((b, i) => { const [x, y] = b.split('/'), half = S.m === 3 ? 1 : 2; return y ? [{ at: i * S.m, d: half, c: x }, { at: i * S.m + half, d: S.m - half, c: y }] : [{ at: i * S.m, d: S.m, c: x }]; }) };
  parts.set(id, out); return out;
}

// Put parts in a row. `until` = quarters before the final word; without it: the whole song, for looping.
export function compose(key, until) {
  const S = LAGU[key], row = []; let start = 0, end;
  if (until === undefined) { let at = 0; for (const n of S.urut) { row.push([at, part(key, n)]); at += part(key, n).len; } end = at; }
  else { // counted back from the end, so the tune lands exactly on the last word
    const last = part(key, S.urut.at(-1)); let at = until - (last.bars - S.tail) * S.m, i = S.urut.length - 2;
    if (at < 0) at = until; else row.unshift([at, last]);
    while (row.length) { const p = part(key, S.urut[(i + S.urut.length * 9) % S.urut.length]); if (at - p.len < 0) break; at -= p.len; row.unshift([at, p]); i--; }
    if (S.intro && row.length) { const p = part(key, 'intro'); if (at - p.len >= 0) { at -= p.len; row.unshift([at, p]); } }
    start = at; end = until + S.tail * S.m + S.m;
  }
  const mel = [], ch = [];
  if (start > 0) for (let at = start - Math.ceil(start / S.m) * S.m; at < start - 0.01; at += S.m) { const a = Math.max(0, at); ch.push({ at: a, d: at + S.m - a, c: 'D', vamp: true }); }
  for (const [at, p] of row) {
    const first = p.pre.length ? at + p.pre[0].at : at; // a pickup takes its time from the note before it
    for (const n of mel) if (n.at + n.d > first + 0.01) n.d = Math.max(0.25, first - n.at);
    for (const n of p.pre) if (at + n.at >= 0) mel.push({ ...n, at: at + n.at });
    for (const n of p.mel) mel.push({ ...n, at: at + n.at }); for (const c of p.ch) ch.push({ ...c, at: at + c.at });
  }
  if (until === undefined && row[0][1].pre.length) for (const n of row[0][1].pre) { const at = end + n.at; for (const q of mel) if (q.at + q.d > at + 0.01 && q.at < at) q.d = at - q.at; if (!mel.some((q) => Math.abs(q.at - at) < 0.01)) mel.push({ ...n, at }); }
  return { S, mel, ch, end };
}

export const chordTones = (c) => VOICE[c].map((n) => n.replace(/\d/, ''));

// Plays a song a moment ahead of time. Tempo and loudness may change while it runs.
export class Musik {
  constructor(sound) { this.s = sound; this.on = false; this.vol = 0.8; }

  // at = when it starts, until = clock time of the final word (then it plays once), level = 0 music box, 1 band, 2 everyone
  play(key, { at = this.s.t + 0.12, until, level = 0, vol = 1, tempo = 1, from = 0 } = {}) {
    this.stop(0.15); const S = LAGU[key]; if (!S) return;
    const c = compose(key, until === undefined ? undefined : Math.round(((until - at) / S.q) * 4) / 4), grid = new Map(), put = (t, e) => { const k = Math.round(t * 4); (grid.get(k) || grid.set(k, []).get(k)).push(e); };
    for (const n of c.mel) put(n.at, { n }); for (const h of c.ch) put(h.at, { h });
    Object.assign(this, { key, S, c, grid, t0: at - from * S.q, loop: until === undefined, level, vol: vol * 0.8, tempo, i: Math.round(from * 4), next: at, on: true, chord: null, steps: Math.round(c.end * 4) });
    if (!this.s.off) { this.bus = this.s.gain(1, this.s.music); this.bus.connect(this.s.gain(0.42, this.s.rev)); }
  }
  stop(d = 0.4) {
    if (this.bus) { const b = this.bus, t = this.s.at(this.s.t); b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, d / 3); setTimeout(() => b.disconnect(), d * 1000 + 4000); }
    this.bus = null; this.on = false;
  }
  // where the song is right now, in quarters (for lights that move with it)
  pos(now) { return this.on ? this.i / 4 - ((this.next - now) / this.S.q) * this.tempo : null; }
  lampu(now) { const p = this.pos(now); return p === null ? -1 : Math.max(0, (p * this.S.q) / (this.key === 'malam' ? 1.2 : 0.6)); } // lamps change on this count
  chordAt(t) { let c = 'D'; const q = (t - this.t0) / this.S.q; for (const h of this.c.ch) if (h.at <= q + 0.01) c = h.c; return c; }

  tick(now) {
    if (!this.on) return;
    while (this.next < now + 0.34) {
      if (this.next > now - 0.12) this.step(this.i, this.next);
      this.i++; this.next += (0.25 * this.S.q) / this.tempo;
      if (this.i >= this.steps) { if (this.loop) this.i = 0; else { this.on = false; return; } }
    }
  }

  step(i, t) {
    const s = this.s; if (!s.ok() || !this.bus) return; // muted: keep counting, so it is in the right place when the sound comes back
    const { S, vol: V } = this, q = S.q / this.tempo, L = Math.round(typeof this.level === 'function' ? this.level(t) : this.level), beat = i / 4, inBar = (((beat % S.m) + S.m) % S.m), keep = s.direct; s.direct = this.bus; // notes go through this song's own volume
    try {
      for (const e of this.grid.get(i) || []) {
        if (e.h) {
          this.chord = e.h.c; const v = VOICE[e.h.c], d = e.h.d * q;
          s.pad(t, v, Math.max(0.3, d - 0.1), { vol: [0.055, 0.07, 0.1][L] * V, open: [800, 1200, 2100][L], attack: 0.09, release: 0.45 });
          if (!L) s.bass(t, ROOT[e.h.c][0], Math.min(1.4, d * 0.8), 0.13 * V);
        }
        if (e.n) this.sing(t, e.n, e.n.d * q, L, V);
      }
      const c = this.chord || 'D', v = VOICE[c], on = Number.isInteger(beat);
      if (on && L) {
        const strong = S.m === 3 ? inBar === 0 : inBar % 2 === 0;
        if (strong) s.bass(t, ROOT[c][inBar === 0 ? 0 : 1], q * (S.m === 3 ? 1.6 : 1.1), (L > 1 ? 0.3 : 0.22) * V);
        else for (const n of v.slice(1)) s.pluck(t, n, (L > 1 ? 0.06 : 0.045) * V);
        if (L > 1 && strong) s.thump(t, 0.24 * V, 70); if (L > 1 && !strong) s.brush(t, 0.1 * V);
      }
      if (S.bells && L && (on || (S.bells > 1 && L > 1 && i % 2 === 0))) { const k = on ? (inBar === 0 ? 1 : 0.7) : 0.4; if (S.bells >= 1 || inBar % 2 === 1) s.jingles(t, 0.085 * k * V * (L > 1 ? 1.25 : 1)); }
      if (!L && i % 2 === 0 && !(this.grid.get(i) || []).some((e) => e.n)) s.bell(t, v[1 + ((i / 2) % 3)].replace(/\d/, (d) => Number(d) + 1), { vol: 0.045 * V, dur: 1.1, bright: 0.5, pan: Math.sin(i) * 0.5 }); // the little wheel inside a music box
    } finally { s.direct = keep; }
  }

  sing(t, n, d, L, V) {
    const s = this.s, up = n.n.replace(/\d/, (x) => Number(x) + 1);
    if (!L) { s.bell(t, n.n, { vol: 0.25 * V, dur: Math.min(2.4, d + 1.1), bright: 0.55 }); s.bell(t, up, { vol: 0.08 * V, dur: 1.1, bright: 0.4 }); return; }
    s.bell(t, n.n, { vol: 0.27 * V, dur: Math.min(2.2, d + 0.9), bright: 0.9 }); s.bell(t, up, { vol: (L > 1 ? 0.16 : 0.1) * V, dur: 1.2, bright: 0.8 });
    s.lead(t, n.n, d * 0.92, (L > 1 ? 0.125 : 0.06) * V); if (L > 1) s.lead(t, up, d * 0.9, 0.045 * V);
  }
}
