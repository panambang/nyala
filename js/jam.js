// The true time, the same on every phone, without a server of our own.
// Every web server says what time it is, but only in whole seconds. So we ask right when a new second should begin:
// "still the old one" or "already the new one" halves what we don't know, a few times in a row, down to hundredths.

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

export class Jam {
  constructor(url = 'manifest.webmanifest') { this.url = url; this.off = 0; this.err = null; this.busy = null; this.base = Date.now() - performance.now(); }

  now() { return Date.now() + this.off; } // true time in ms

  // the phone's own clock was changed, or the phone slept: ask again
  tick() {
    const b = Date.now() - performance.now();
    if (Math.abs(b - this.base) > 180) { this.base = b; this.cocok(); }
  }

  cocok() { return (this.busy ||= this.ask().catch(() => false).finally(() => { this.busy = null; })); }

  async ask() {
    let lo = -Infinity, hi = Infinity, lag = 120, best = Infinity; // the true time is our clock + something between lo and hi
    for (let i = 0; i < 12; i++) {
      if (i > 1) { // aim: our question arrives when the second changes, as far as we know now
        const t = Date.now() + lag / 2 + (lo + hi) / 2, w = 1000 - (((t % 1000) + 1000) % 1000); await tidur(w < 4 ? w + 1000 : w);
      }
      const p0 = performance.now(), t0 = Date.now();
      const r = await fetch(this.url, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout?.(5000) });
      const rtt = performance.now() - p0, d = Date.parse(r.headers.get('date'));
      if (!Number.isFinite(d)) return false;
      if (i === 0) { lag = Math.min(lag, rtt); continue; } // the first one also opens the connection, too slow to count
      best = Math.min(best, rtt); lag = best;
      const l = d - (t0 + rtt), h = d + 1000 - t0;
      if (l > hi || h < lo) { lo = l; hi = h; } else { lo = Math.max(lo, l); hi = Math.min(hi, h); } // the clock moved meanwhile: start over
      if (hi - lo < Math.max(24, best * 1.15)) break;
    }
    this.off = (lo + hi) / 2; this.err = (hi - lo) / 2; this.base = Date.now() - performance.now();
    return true;
  }
}

// ---- which midnight ----
const NAMA = { 420: 'WIB', 480: 'WITA', 540: 'WIT' };
export const namaZona = (z) => NAMA[z] || `UTC${z < 0 ? '-' : '+'}${Math.floor(Math.abs(z) / 60)}${z % 60 ? ':' + String(Math.abs(z) % 60).padStart(2, '0') : ''}`;
export const zonaSini = () => -new Date().getTimezoneOffset();

// zone in minutes ahead of UTC. For half a day after midnight the new year is still "tonight", then it counts to the next one.
export function malamTahunBaru(ms, z) {
  const y = new Date(ms + z * 6e4).getUTCFullYear(), awal = Date.UTC(y, 0, 1) - z * 6e4;
  return ms - awal < 12 * 36e5 ? { at: awal, tahun: y } : { at: Date.UTC(y + 1, 0, 1) - z * 6e4, tahun: y + 1 };
}
