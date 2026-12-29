// Every sound is made here, no audio files. Works on a live or an offline context (for checking levels).
import { rng } from './gl.js';

export const NOTE = (() => {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * 2 ** ((names.indexOf(m[1]) + (Number(m[2]) + 1) * 12 - 69) / 12); };
})();

export class Sound {
  constructor(ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.muted = false;
    if (!ctx && !AC) { this.off = true; return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones */ }
    this.ctx = ctx || new AC({ latencyHint: 'balanced' });
    this.shift = 0; this.free = !ctx; this.p0 = performance.now() / 1000;
    this.build();
  }

  // Phones keep sound locked until the first tap, and the sound's own clock stands still until then. So time runs
  // on the normal clock first ("free"), and the sound joins in where we are. nonstop = also while the sound is interrupted.
  get t() {
    const p = performance.now() / 1000; if (this.off) return p;
    const run = this.ctx.state === 'running';
    if (this.free) { if (!run) return p - this.p0; this.join(); }
    else if (!run && this.nonstop) { this.p0 = p - this.ctx.currentTime - this.shift; this.free = true; return p - this.p0; }
    return this.ctx.currentTime + this.shift;
  }
  join() { this.shift = Math.max(0, performance.now() / 1000 - this.p0 - this.ctx.currentTime); this.free = false; }
  at(t) { return Math.max(0, t - this.shift); } // our time to the sound card's time

  // must run inside a tap
  async unlock() {
    if (this.off) return;
    if (this.free && !this.nonstop) this.join();
    const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, 22050); s.connect(this.ctx.destination); s.start();
    if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
    if (this.ctx.state !== 'running' && !this.free) { this.p0 = performance.now() / 1000 - this.ctx.currentTime - this.shift; this.free = true; } // still locked: the picture goes on
  }

  build() {
    const c = this.ctx, R = this.R = rng(99);
    this.out = c.createGain(); this.out.gain.value = 0.9;
    const glue = c.createDynamicsCompressor();
    glue.threshold.value = -13; glue.knee.value = 12; glue.ratio.value = 2.4; glue.attack.value = 0.006; glue.release.value = 0.24;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -3.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.09;
    const trim = c.createGain(); trim.gain.value = 1;
    this.sum = c.createGain();
    this.sum.connect(glue); glue.connect(lim); lim.connect(trim); trim.connect(this.out); this.out.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0.6; this.music.connect(this.sum);
    this.fx = c.createGain(); this.fx.gain.value = 1; this.fx.connect(this.sum);

    // open air by the water: a few slaps from the buildings, then a long soft tail
    const sr = c.sampleRate, len = Math.floor(sr * 3.4), ir = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr, dark = Math.exp(-t * 1.5) * 0.5 + 0.03;
        lp += ((R() * 2 - 1) - lp) * dark;
        d[i] = lp * Math.exp(-t * 1.75) * 0.8 * Math.min(1, t / 0.03);
      }
      for (const [at, g] of [[0.19, 0.5], [0.31, 0.36], [0.47, 0.3], [0.74, 0.18]]) {
        const s0 = Math.floor((at + ch * 0.013) * sr); let q = 0;
        for (let i = 0; i < sr * 0.05; i++) { q += ((R() * 2 - 1) - q) * 0.22; d[s0 + i] += q * g * Math.exp(-i / (sr * 0.012)); }
      }
    }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    const rg = c.createGain(); rg.gain.value = 0.85; this.rev.connect(rg); rg.connect(this.sum);

    const make = (sec, fn) => { const b = c.createBuffer(1, Math.floor(sr * sec), sr), d = b.getChannelData(0); fn(d, d.length); return b; };
    this.white = make(2.5, (d, n) => { for (let i = 0; i < n; i++) d[i] = R() * 2 - 1; });
    this.brown = make(3, (d, n) => { let v = 0; for (let i = 0; i < n; i++) { v = (v + (R() * 2 - 1) * 0.05) * 0.996; d[i] = v * 2.4; } });
    // crackle: hundreds of tiny snaps, each a decaying click
    const snaps = (sec, rate, tone, shape) => make(sec, (d, n) => {
      const k = Math.floor(sec * rate);
      for (let j = 0; j < k; j++) {
        const u = R(), at = Math.floor(shape(u) * (n - 900)), a = Math.pow(R(), 2.2) * 0.9 + 0.1, f = tone * (0.6 + R() * 1.1), dec = 0.0012 + R() * 0.0035;
        for (let i = 0; i < 700 && at + i < n; i++) { const t = i / sr; d[at + i] += a * Math.exp(-t / dec) * (Math.sin(6.283 * f * t) * 0.5 + (R() * 2 - 1) * 0.7); }
      }
    });
    this.crackA = snaps(1.7, 190, 2600, (u) => 0.04 + 0.9 * Math.pow(u, 0.8));
    this.crackB = snaps(1.3, 130, 1800, (u) => 0.03 + 0.92 * u);
    this.fizz = snaps(2.0, 420, 5200, (u) => u * 0.97);
  }

  // ---- plumbing ----
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  chain(pan, wet, bus = this.fx) {
    const g = this.gain(1), c = this.ctx; if (this.direct) { g.connect(this.direct); return g; } // a song shares one room and one place on the stage
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, pan || 0)); g.connect(p); p.connect(bus); if (wet) p.connect(this.gain(wet, this.rev)); }
    else { g.connect(bus); if (wet) g.connect(this.gain(wet, this.rev)); }
    return g;
  }
  noise(buf, t, dur, rate = 1, loop = false) {
    const s = this.ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.loop = loop;
    t = this.at(t); s.start(t, loop ? this.R() * buf.duration * 0.8 : 0); if (dur) s.stop(t + dur); return s;
  }
  filt(type, f, q = 0.7) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
  env(param, t, pts) { t = this.at(t); param.cancelScheduledValues(t); param.setValueAtTime(Math.max(pts[0][1], 0.0001), t + pts[0][0]); for (const [dt, v, lin] of pts.slice(1)) lin ? param.linearRampToValueAtTime(v, t + dt) : param.exponentialRampToValueAtTime(Math.max(v, 0.0001), t + dt); }
  osc(type, f, t, dur) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; t = this.at(t); o.start(t); o.stop(t + dur); return o; }
  ok() { return !this.off && !this.muted && !this.free; }

  // ---- fireworks ----
  boom(t, { size = 1, pan = 0, vol = 1 } = {}) {
    if (!this.ok()) return;
    const out = this.chain(pan, 0.55), s = size;
    const o = this.osc('sine', 120, t, 1.3 * s + 0.3), g = this.gain(0); // chest thump
    this.env(o.frequency, t, [[0, 150], [0.05, 82 / Math.sqrt(s)], [0.55 * s, 34 / Math.sqrt(s)]]);
    this.env(g.gain, t, [[0, 0.0001], [0.006, 0.72 * vol, 1], [0.12, 0.42 * vol], [1.05 * s, 0.0001]]);
    o.connect(g); g.connect(out);
    const n = this.noise(this.white, t, 1.6 * s, 0.7 + this.R() * 0.3), f = this.filt('lowpass', 2000, 0.4), h = this.gain(0); // air
    this.env(f.frequency, t, [[0, 3800], [0.07, 900], [0.8 * s, 120]]);
    this.env(h.gain, t, [[0, 0.0001], [0.004, 0.8 * vol, 1], [0.09, 0.3 * vol], [1.2 * s, 0.0001]]);
    n.connect(f); f.connect(h); h.connect(out);
    const b = this.osc('triangle', 300, t, 0.5 * s + 0.1), bg = this.gain(0); // knock
    this.env(b.frequency, t, [[0, 430], [0.05, 210 / Math.sqrt(s)], [0.4 * s, 92]]);
    this.env(bg.gain, t, [[0, 0.0001], [0.004, 0.6 * vol, 1], [0.07, 0.34 * vol], [0.42 * s, 0.0001]]);
    b.connect(bg); bg.connect(out);
    const w = this.noise(this.white, t, 0.7 * s, 0.6), wf = this.filt('bandpass', 380, 0.7), wg = this.gain(0); // body
    this.env(wf.frequency, t, [[0, 900], [0.1, 420], [0.6 * s, 190]]);
    this.env(wg.gain, t, [[0, 0.0001], [0.005, 1.5 * vol, 1], [0.08, 0.6 * vol], [0.62 * s, 0.0001]]);
    w.connect(wf); wf.connect(wg); wg.connect(out);
    const k = this.noise(this.white, t, 0.06, 1.5), kf = this.filt('highpass', 1900), kg = this.gain(0); // crack
    this.env(kg.gain, t, [[0, 0.42 * vol], [0.035, 0.0001]]); k.connect(kf); kf.connect(kg); kg.connect(out);
  }

  crackle(t, { pan = 0, vol = 0.5, long = false } = {}) {
    if (!this.ok()) return;
    const out = this.chain(pan, 0.35), n = this.noise(long ? this.crackA : this.crackB, t, 2, 0.8 + this.R() * 0.45), g = this.gain(vol);
    n.connect(g); g.connect(out);
  }

  sizzle(t, dur, { pan = 0, vol = 0.16 } = {}) { // falling glitter
    if (!this.ok()) return;
    const out = this.chain(pan, 0.4), n = this.noise(this.fizz, t, dur, 0.85 + this.R() * 0.3, true), f = this.filt('bandpass', 5200, 0.5), g = this.gain(0);
    this.env(g.gain, t, [[0, 0.0001], [dur * 0.22, vol, 1], [dur, 0.0001]]); n.connect(f); f.connect(g); g.connect(out);
  }

  launch(t, rise, { pan = 0, vol = 0.5, whistle = 0 } = {}) {
    if (!this.ok()) return;
    const out = this.chain(pan, 0.3), n = this.noise(this.white, t, rise + 0.1, 1, true), f = this.filt('bandpass', 500, 0.9), g = this.gain(0);
    this.env(f.frequency, t, [[0, 420], [0.12, 1500], [rise, 760]]);
    this.env(g.gain, t, [[0, 0.0001], [0.03, 0.55 * vol, 1], [0.3, 0.26 * vol], [rise, 0.0001]]);
    n.connect(f); f.connect(g); g.connect(out);
    const th = this.osc('sine', 90, t, 0.3), tg = this.gain(0); this.env(th.frequency, t, [[0, 170], [0.14, 48]]);
    this.env(tg.gain, t, [[0, 0.55 * vol], [0.22, 0.0001]]); th.connect(tg); tg.connect(out);
    if (whistle) {
      const o = this.osc('sine', 1500, t, rise), w = this.osc('sine', 1503, t, rise), v = this.osc('sine', 11, t, rise), vg = this.gain(16), q = this.gain(0);
      for (const x of [o, w]) { this.env(x.frequency, t, [[0, 1250], [rise * 0.35, 2350], [rise, 1480]]); v.connect(vg); vg.connect(x.frequency); x.connect(q); }
      this.env(q.gain, t, [[0, 0.0001], [0.09, 0.07 * whistle, 1], [rise * 0.8, 0.045 * whistle], [rise, 0.0001]]); q.connect(out);
    }
  }

  lewat(t, dur, { dari = -0.8, ke = 0.8, vol = 0.3 } = {}) {
    if (!this.ok()) return;
    const c = this.ctx, g = this.gain(0), n = this.noise(this.white, t, dur, 1, true), f = this.filt('bandpass', 900, 0.8), z = this.noise(this.fizz, t, dur, 1.1, true), zg = this.gain(0.5); let out = this.fx;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.setValueAtTime(dari, this.at(t)); p.pan.linearRampToValueAtTime(ke, this.at(t) + dur); p.connect(this.fx); p.connect(this.gain(0.4, this.rev)); out = p; }
    this.env(f.frequency, t, [[0, 700], [dur * 0.45, 2600], [dur, 600]]); this.env(g.gain, t, [[0, 0.0001], [dur * 0.45, vol, 1], [dur, 0.0001]]);
    n.connect(f); f.connect(g); z.connect(zg); zg.connect(g); g.connect(out);
  }

  fuse(t = this.t, vol = 0.3) { // returns a handle with level() and stop()
    if (!this.ok()) return { level() {}, stop() {} };
    const out = this.chain(0, 0.12), g = this.gain(0), a = this.noise(this.white, t, 0, 1, true), af = this.filt('bandpass', 5400, 0.6), ag = this.gain(0.32);
    const b = this.noise(this.fizz, t, 0, 0.9, true), bg = this.gain(0.75);
    a.connect(af); af.connect(ag); ag.connect(g); b.connect(bg); bg.connect(g); g.connect(out);
    this.env(g.gain, t, [[0, 0.0001], [0.12, vol, 1]]);
    return {
      level: (v, at = this.t, d = 0.15) => { at = this.at(at); g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(v, at, d / 3); },
      stop: (at = this.t, d = 0.12) => { at = this.at(at); g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0.0001, at, d / 3); a.stop(at + d * 2 + 0.1); b.stop(at + d * 2 + 0.1); },
    };
  }

  strike(t = this.t, vol = 0.5) { // match or lighter
    if (!this.ok()) return;
    const out = this.chain(0, 0.2), n = this.noise(this.white, t, 0.5, 1.2), f = this.filt('bandpass', 3200, 0.8), g = this.gain(0);
    this.env(f.frequency, t, [[0, 6200], [0.07, 2200], [0.4, 4200]]);
    this.env(g.gain, t, [[0, 0.0001], [0.012, vol, 1], [0.06, vol * 0.3], [0.13, vol * 0.6], [0.45, 0.0001]]); n.connect(f); f.connect(g); g.connect(out);
  }

  dud(t = this.t, { pan = 0, vol = 0.6 } = {}) { // a fuse that dies: pfft
    if (!this.ok()) return;
    const out = this.chain(pan, 0.3), n = this.noise(this.white, t, 0.7, 0.8), f = this.filt('bandpass', 1400, 1.1), g = this.gain(0);
    this.env(f.frequency, t, [[0, 2600], [0.1, 900], [0.5, 240]]);
    this.env(g.gain, t, [[0, 0.0001], [0.008, vol, 1], [0.05, vol * 0.28], [0.08, vol * 0.62], [0.16, vol * 0.22], [0.2, vol * 0.36], [0.55, 0.0001]]);
    n.connect(f); f.connect(g); g.connect(out);
    const o = this.osc('triangle', 300, t, 0.35), h = this.gain(0); this.env(o.frequency, t, [[0, 330], [0.26, 92]]);
    this.env(h.gain, t, [[0, 0.0001], [0.01, vol * 0.42, 1], [0.3, 0.0001]]); o.connect(h); h.connect(out);
  }

  // ---- music ----
  // Bells, strings and flute are worked out once per note and then played back: a tenth of the work for a phone.
  baked(key, sec, fn) {
    const B = (this.bakes ||= new Map()); if (B.has(key)) return B.get(key);
    const sr = 32000, n = Math.floor(sec * sr), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0); fn(d, n, sr);
    for (let i = 0; i < 160; i++) d[n - 1 - i] *= i / 160; B.set(key, b); return b;
  }
  voice(buf, t, vol, out) { const s = this.ctx.createBufferSource(), g = this.gain(vol); s.buffer = buf; s.connect(g); g.connect(out); s.start(this.at(t)); }

  bell(t, note, { vol = 0.3, pan = 0, dur = 1.9, bright = 1 } = {}) {
    if (!this.ok()) return;
    const f = typeof note === 'number' ? note : NOTE(note), len = [1.2, 1.8, 2.4, 3.4].find((v) => v >= dur - 0.05) || 3.4;
    const buf = this.baked(`b${f.toFixed(1)}|${bright}|${len}`, len, (d, n, sr) => {
      const W = 6.28319 / sr, k1 = Math.log(0.4) / 0.246, k2 = Math.log(0.0002) / (len - 0.25), k3 = Math.log(0.0003) / (len * 0.55), m0 = f * 1.5 * bright, m1 = Math.log(0.08 / bright) / 0.18; let p = 0;
      for (let i = 0; i < n; i++) {
        const q = i / sr, at = Math.min(1, q / 0.004), e = q < 0.25 ? Math.exp(k1 * Math.max(0, q - 0.004)) : 0.4 * Math.exp(k2 * (q - 0.25)), mod = m0 * Math.exp(m1 * Math.min(q, 0.18)) * (q > 0.18 ? Math.exp(-(q - 0.18) * 14) : 1);
        p += W * (f + mod * Math.sin(W * f * 3.007 * i)); d[i] = at * (Math.sin(p) * e + 0.3 * Math.exp(k3 * q) * Math.sin(W * f * 2.003 * i));
      }
    });
    this.voice(buf, t, vol, this.chain(pan, 0.5, this.music));
  }

  pad(t, notes, dur, { vol = 0.12, open = 900, attack = 0.7, release = 1.3 } = {}) {
    if (!this.ok()) return;
    const f = this.filt('lowpass', open * 0.4, 0.5), g = this.gain(0), out = this.chain(0, 0.45, this.music);
    this.env(f.frequency, t, [[0, open * 0.45], [Math.min(dur * 0.6, 1.6), open], [dur + release, open * 0.35]]);
    this.env(g.gain, t, [[0, 0.0001], [attack, vol, 1], [dur, vol * 0.85, 1], [dur + release, 0.0001]]);
    notes.forEach((n, i) => {
      const q = NOTE(n), p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      for (const det of [-7, 6]) { const o = this.osc('sawtooth', q, t, dur + release + 0.05); o.detune.value = det + i; const og = this.gain(0.34); o.connect(og); if (p) { p.pan.value = (i % 2 ? 1 : -1) * 0.35; og.connect(p); p.connect(f); } else og.connect(f); }
    });
    f.connect(g); g.connect(out);
  }

  bass(t, note, dur, vol = 0.34) {
    if (!this.ok()) return;
    const q = NOTE(note), out = this.chain(0, 0.05, this.music), o = this.osc('sawtooth', q * 2, t, dur + 0.2), s = this.osc('sine', q, t, dur + 0.2), g = this.gain(0), f = this.filt('lowpass', 560, 0.8), sg = this.gain(0.42);
    this.env(g.gain, t, [[0, 0.0001], [0.03, vol, 1], [dur * 0.7, vol * 0.6], [dur + 0.15, 0.0001]]); o.connect(f); s.connect(sg); sg.connect(g); f.connect(g); g.connect(out);
  }

  thump(t, vol = 0.5, f0 = 74) { // heartbeat / soft drum
    if (!this.ok()) return;
    const out = this.chain(0, 0.12), o = this.osc('sine', f0, t, 0.4), g = this.gain(0); this.env(o.frequency, t, [[0, f0 * 1.7], [0.05, f0], [0.3, f0 * 0.6]]);
    this.env(g.gain, t, [[0, 0.0001], [0.008, vol, 1], [0.3, 0.0001]]); o.connect(g); g.connect(out);
    const n = this.noise(this.brown, t, 0.12, 1.5), h = this.gain(0); this.env(h.gain, t, [[0, vol * 0.4], [0.09, 0.0001]]); n.connect(h); h.connect(out);
  }

  // ---- the small band for the songs ----
  pluck(t, note, vol = 0.06) { // short strings on the off beat
    if (!this.ok()) return;
    const f = NOTE(note), buf = this.baked('p' + note, 0.4, (d, n, sr) => { const H = 9; for (let h = 1; h <= H; h++) { const w = (6.28319 * f * h * (1 + h * h * 0.00012)) / sr, a = (h % 2 ? 0.62 : 0.4) / h ** 1.25, dec = 9 + h * 5; for (let i = 0; i < n; i++) { const q = i / sr; d[i] += a * Math.min(1, q / 0.006) * Math.exp(-q * dec) * Math.sin(w * i); } } });
    this.voice(buf, t, vol * 1.25, this.chain((this.R() - 0.5) * 0.5, 0.25, this.music));
  }
  lead(t, note, dur, vol = 0.08) { // a soft flute under the bells, so long notes keep singing
    if (!this.ok()) return;
    const f = NOTE(note), len = Math.max(0.2, Math.round(dur * 10) / 10), buf = this.baked(`l${note}|${len}`, len + 0.3, (d, n, sr) => {
      let p = 0; for (let i = 0; i < n; i++) { const q = i / sr, vib = Math.min(1, q / 0.5) * 0.004; p += (6.28319 * f * (1 + vib * Math.sin(33.3 * q))) / sr; const e = Math.min(1, q / 0.035) * (q < len ? 1 - 0.28 * (q / len) : 0.72 * Math.exp(-(q - len) * 16)); d[i] = e * (0.81 * Math.sin(p) - 0.09 * Math.sin(3 * p) + 0.032 * Math.sin(5 * p) + 0.22 * Math.sin(2 * p)); }
    });
    this.voice(buf, t, vol, this.chain(0, 0.5, this.music));
  }
  brush(t, vol = 0.1) { // soft snare
    if (!this.ok()) return;
    const out = this.chain(0.1, 0.18, this.music), n = this.noise(this.white, t, 0.2, 1), f = this.filt('bandpass', 2700, 0.5), g = this.gain(0); this.env(g.gain, t, [[0, 0.0001], [0.004, vol, 1], [0.05, vol * 0.4], [0.17, 0.0001]]); n.connect(f); f.connect(g); g.connect(out);
  }
  jingles(t, vol = 0.09, pan = 0.12) { // sleigh bells: one shake, a handful of small bells a little apart
    if (!this.ok()) return;
    this.shaken ||= (() => { const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * 0.42), b = c.createBuffer(1, n * 4, sr), d = b.getChannelData(0), R = this.R;
      for (let k = 0; k < 4; k++) for (let j = 0; j < 15; j++) {
        const f = 3300 + Math.pow(R(), 1.3) * 6200, at = Math.floor(Math.pow(R(), 1.8) * 0.05 * sr), a = 0.16 + R() * 0.2, dec = 0.035 + R() * 0.085, ph = R() * 6;
        for (let i = 0; i + at < n; i++) { const s = i / sr, e = Math.exp(-s / dec); if (e < 0.002) break; d[k * n + at + i] += a * e * (Math.sin(6.283 * f * s + ph) + 0.5 * Math.sin(6.283 * f * 1.47 * s)); }
      } return b; })();
    const s = this.ctx.createBufferSource(), g = this.gain(vol), out = this.chain(pan, 0.22, this.music); s.buffer = this.shaken; s.playbackRate.value = 0.94 + this.R() * 0.12; s.connect(g); g.connect(out); s.start(this.at(t), Math.floor(this.R() * 4) * 0.42, 0.42);
  }

  riser(t, dur, vol = 0.24) {
    if (!this.ok()) return;
    const out = this.chain(0, 0.3), n = this.noise(this.white, t, dur, 1, true), f = this.filt('bandpass', 400, 1.6), g = this.gain(0);
    this.env(f.frequency, t, [[0, 320], [dur, 6200]]); this.env(g.gain, t, [[0, 0.0001], [dur * 0.92, vol], [dur, 0.0001]]); n.connect(f); f.connect(g); g.connect(out);
    const o = this.osc('sawtooth', 73, t, dur), of = this.filt('lowpass', 300, 4), og = this.gain(0); this.env(o.frequency, t, [[0, 73.4], [dur, 146.8]]); this.env(of.frequency, t, [[0, 160], [dur, 1500]]);
    this.env(og.gain, t, [[0, 0.0001], [dur * 0.95, vol * 0.5], [dur, 0.0001]]); o.connect(of); of.connect(og); og.connect(out);
  }

  tick(t = this.t, f = 1900, vol = 0.12) {
    if (!this.ok()) return;
    const out = this.chain(0, 0.06), o = this.osc('triangle', f, t, 0.08), g = this.gain(0); this.env(o.frequency, t, [[0, f], [0.04, f * 0.55]]); this.env(g.gain, t, [[0, vol], [0.06, 0.0001]]); o.connect(g); g.connect(out);
  }

  night(vol = 0.05) { // water and a faraway city; runs until stopped
    if (!this.ok()) return { stop() {} };
    const t = this.t, n = this.noise(this.brown, t, 0, 0.8, true), f = this.filt('lowpass', 520), g = this.gain(0), l = this.ctx.createOscillator(), lg = this.gain(vol * 0.4);
    l.frequency.value = 0.17; l.connect(lg); lg.connect(g.gain); l.start(this.at(t));
    this.env(g.gain, t, [[0, 0.0001], [2, vol, 1]]); n.connect(f); f.connect(g); g.connect(this.fx);
    return { stop: () => { const e = this.at(this.t); g.gain.setTargetAtTime(0, e, 0.4); n.stop(e + 2); l.stop(e + 2); } };
  }

  mute(on) { this.muted = on; if (!this.off) this.out.gain.setTargetAtTime(on ? 0 : 0.9, this.ctx.currentTime, 0.04); }
}

export const buzz = (p) => { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; try { navigator.vibrate?.(p); } catch { /* not allowed */ } };
