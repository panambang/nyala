// The Christmas scene: snow, a big tree by the water, strings of lamps, the moon, and Santa on his way through.
import { program, rng } from './gl.js';

// 1 December to 6 January. ?musim=natal or ?musim=biasa to look at the other one.
export const musimNatal = (() => {
  const q = new URLSearchParams(globalThis.location?.search || '').get('musim'); if (q) return q === 'natal';
  const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6);
})();

export const TREE = { x: 1.2, base: 0.7, h: 17.5, w: 6.2 };
const LAMP = [[1, 0.52, 0.13], [1, 0.05, 0.05], [0.09, 0.85, 0.16], [0.12, 0.36, 1], [1, 0.16, 0.42], [1, 0.62, 0.2]];

// ---- Santa, eight reindeer legs at a time: four frames of a gallop, drawn once ----
const FR = 4, SW = 1024, SH = 288, LEN = 27, HIGH = LEN * SH / SW;
export function drawSanta() {
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH * FR; const c = cv.getContext('2d'); c.lineCap = c.lineJoin = 'round';
  const s = SW / LEN;
  for (let f = 0; f < FR; f++) {
    const ph = (f / FR) * 6.283; c.setTransform(s, 0, 0, -s, SW / 2, SH * (f + 1) - 0.35 * s);
    const line = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
    const el = (col, x, y, a, b, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
    const deer = (X, Y, k, far, nose) => {
      const A = far ? '#6d4a30' : '#a87549', B = far ? '#543722' : '#8a5c37', w = Math.sin(ph + k), up = 0.16 * Math.cos(ph + k); c.save(); c.translate(X, Y + up);
      const leg = (x, dir, swing, bend) => { const a = dir * swing, kx = x + Math.sin(a) * 1.0, ky = 1.95 - Math.cos(a) * 0.95, b = a - dir * bend; line(B, 0.3, x, 2, kx, ky); line(B, 0.21, kx, ky, kx + Math.sin(b) * 0.95, ky - Math.cos(b) * 0.95); };
      leg(0.95, 1, 0.35 + w * 0.8, 0.5 - w * 0.5); leg(1.15, 1, 0.2 + w * 0.7, 0.7 - w * 0.5); leg(-0.95, -1, 0.35 + w * 0.8, -0.3 + w * 0.3); leg(-1.15, -1, 0.15 + w * 0.75, -0.2 + w * 0.3);
      el(A, 0, 2.42, 1.5, 0.64, 0.05); el(A, 0.92, 2.55, 0.68, 0.68); line(A, 0.68, 1.1, 2.7, 1.75, 3.75); el(A, 2.12, 3.86, 0.56, 0.3, -0.22); el(B, 1.6, 4.1, 0.16, 0.3, 0.9); line('#efe3cf', 0.26, -1.45, 2.65, -1.68, 2.95);
      for (const d of [0, 0.24]) { line('#d8c19a', 0.13, 1.72 + d, 4.05, 1.38 + d, 4.7, 1.5 + d, 5.35, 1.82 + d, 5.75); line('#d8c19a', 0.1, 1.42 + d, 4.75, 0.95 + d, 5.15); line('#d8c19a', 0.1, 1.47 + d, 5.1, 2.02 + d, 5.25); }
      line('#e02a22', 0.24, 0.62, 3.1, 0.5, 1.82); line('#ffcf4d', 0.16, 1.2, 3.25, 1.62, 2.92); el(nose ? '#ff2a1c' : '#2a1a12', 2.66, 3.78, nose ? 0.2 : 0.13, nose ? 0.2 : 0.13); c.restore();
    };
    const row = [-3.6, 1.3, 6.2];
    line('#e8b64a', 0.09, -7.6, 3.2, -3, 2.9, 1.9, 2.9, 6.8, 2.9);
    row.forEach((x, i) => deer(x + 1.0, 0.42, i * 2.1 + 1, true)); row.forEach((x, i) => deer(x + 1.6, 0, i * 2.1, false, i === 2));
    // sack, Santa, sleigh
    c.save(); c.translate(0.3, 0.1 + 0.1 * Math.sin(ph));
    el('#7a4a24', -11.15, 4.35, 1.15, 1.35, 0.15); el('#8f5a2e', -11.25, 4.6, 0.8, 0.95, 0.15); c.fillStyle = '#2fae4a'; c.fillRect(-11.6, 5.35, 0.75, 0.7); c.fillStyle = '#ffcf4d'; c.fillRect(-11.3, 5.35, 0.15, 0.7); c.fillStyle = '#d6322a'; c.fillRect(-12.1, 5, 0.55, 0.55);
    el('#d6221c', -9.55, 3.55, 0.98, 1.25); line('#f7f2ea', 0.26, -10.3, 2.95, -8.75, 2.95); line('#d6221c', 0.55, -9.4, 4.05, -8.45, 3.55, -7.75, 3.6); el('#f7f2ea', -7.95, 3.57, 0.2, 0.28); el('#2a1a12', -7.6, 3.62, 0.24, 0.24);
    el('#e9b08a', -9.3, 5.0, 0.5, 0.52); el('#f7f2ea', -9.12, 4.68, 0.55, 0.52, -0.4); el('#f7f2ea', -9.66, 4.95, 0.24, 0.42);
    c.fillStyle = '#d6221c'; c.beginPath(); c.moveTo(-9.85, 5.3); c.quadraticCurveTo(-9.7, 6.35, -10.75, 6.35); c.quadraticCurveTo(-9.1, 7, -8.75, 5.45); c.fill(); line('#f7f2ea', 0.27, -9.88, 5.3, -8.76, 5.46); el('#f7f2ea', -10.8, 6.3, 0.27, 0.27);
    c.fillStyle = '#b3130f'; c.beginPath(); c.moveTo(-12.7, 4.3); c.bezierCurveTo(-13, 2.6, -12.6, 1.5, -11.6, 1.35); c.lineTo(-8.6, 1.35); c.bezierCurveTo(-7.4, 1.4, -6.9, 2.4, -6.9, 3.5); c.bezierCurveTo(-7.6, 2.7, -8.6, 2.75, -9.6, 2.75); c.bezierCurveTo(-11.2, 2.75, -12, 3, -12.7, 4.3); c.fill();
    c.strokeStyle = '#ffcf4d'; c.lineWidth = 0.17; c.stroke(); line('#ffcf4d', 0.13, -12.2, 2.1, -7.7, 2.1);
    line('#ffcf4d', 0.15, -11.4, 1.35, -11.5, 0.55); line('#ffcf4d', 0.15, -8.7, 1.35, -8.6, 0.55); c.strokeStyle = '#ffcf4d'; c.lineWidth = 0.22; c.beginPath(); c.moveTo(-12.8, 0.55); c.lineTo(-7.7, 0.55); c.bezierCurveTo(-6.4, 0.6, -5.9, 1.6, -6.5, 2.2); c.stroke(); c.restore();
  }
  return cv;
}

// ---- shapes that belong to the city and the pier drawings ----
export function treeShape(c) { // one dark fir, in the same picture as the buildings
  const { x, base, h, w } = TREE; c.fillStyle = '#0f0'; c.fillRect(x - 0.45, 0, 0.9, base + 1);
  for (let i = 0; i < 6; i++) { const y = base + (i / 6) * h * 0.92, k = w * (1 - i / 6.4), top = y + h * 0.29; c.beginPath(); c.moveTo(x - k, y); c.quadraticCurveTo(x - k * 0.45, y + h * 0.08, x, Math.min(top, base + h)); c.quadraticCurveTo(x + k * 0.45, y + h * 0.08, x + k, y); c.quadraticCurveTo(x, y + 0.7, x - k, y); c.fill(); }
}
export const SNOWC = '#f00', RED = '#0f0'; // pier picture: red channel = snow and white fur, green channel = red cloth
export function hat(c, x, y, r, side = 1) {
  c.fillStyle = RED; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x - r * 0.7 * side, y + r * 1.9, x + side * r * 1.9, y + r * 1.25); c.quadraticCurveTo(x + side * r * 1.1, y + r * 1.1, x + r, y); c.fill();
  c.strokeStyle = SNOWC; c.lineWidth = r * 0.46; c.beginPath(); c.moveTo(x - r * 0.92, y); c.quadraticCurveTo(x, y + r * 0.2, x + r * 0.92, y); c.stroke();
  c.fillStyle = SNOWC; c.beginPath(); c.arc(x + side * r * 1.95, y + r * 1.15, r * 0.34, 0, 7); c.fill();
}
export function snowman(c, x, y) {
  const el = (col, dx, dy, a, b = a) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx, y + dy, a, b, 0, 0, 7); c.fill(); }, line = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x + p[0], y + p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(x + p[i], y + p[i + 1]); c.stroke(); };
  line('#000', 0.17, -1.2, 3.2, -2.7, 4.5, -3.3, 4.4); line('#000', 0.17, 1.2, 3.2, 2.6, 4.8, 2.5, 5.5);
  el(SNOWC, 0, 1.45, 1.75, 1.55); el(SNOWC, 0, 3.4, 1.28, 1.15); el(SNOWC, 0, 5.0, 0.92, 0.88);
  line(RED, 0.5, -0.85, 4.3, 0, 4.12, 0.85, 4.3); line(RED, 0.42, 0.55, 4.2, 0.85, 3.2);
  for (const [dx, dy, a] of [[-0.33, 5.2, 0.11], [0.33, 5.2, 0.11], [0, 3.6, 0.12], [0, 3.1, 0.12]]) el('#000', dx, dy, a);
  line(RED, 0.16, 0.02, 4.95, 0.42, 4.88); hat(c, x, y + 5.55, 0.86, -1);
}

export class Natal {
  constructor(sky) {
    this.sky = sky; const gl = this.gl = sky.gl; this.on = -1e9; this.beat = -1; this.moon = this.want = 0.55; this.amount = 1; this.trips = []; this.dust = 0;
    this.pLamp = program(gl, `#version 300 es
      layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 d; // x y parallax ground | rgb size | phase speed order group
      uniform float uTime,uOn,uBeat,uHor,uW,uCam,uPx; out vec3 vC;
      void main(){ float X=a.x+a.z*uCam, y=(a.w>.5?0.:uHor)+a.y/100.; gl_Position=vec4(2.*X/uW,2.*y-1.,0.,1.);
        float t=uTime-uOn-d.z*1.5; float on=smoothstep(0.,.12,t)*(1.+2.4*exp(-max(t,0.)*2.6));
        float tw=.72+.28*sin(uTime*d.y+d.x*6.283); if(uBeat>=0.&&d.w>=0.){ float q=mod(uBeat+d.w,2.); tw*=q<1.?1.5-.55*q:.42; }
        vC=b.rgb*on*tw; float px=b.w*uPx*3.4; gl_PointSize=clamp(px,2.6,260.); vC*=min(1.,px*px/6.8); if(on<=0.) gl_Position=vec4(2.); }`, `#version 300 es
      precision highp float; in vec3 vC; out vec4 o; void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard; o=vec4(vC*(exp(-r*9.)*1.25+exp(-r*2.6)*.16*(1.-r)),1.); }`);
    this.pSnow = program(gl, `#version 300 es
      layout(location=0) in vec4 a; uniform float uTime,uAsp,uH,uCam; uniform vec4 uM; uniform vec4 uL[6]; uniform vec4 uLC[6]; out vec4 vC; flat out vec3 vR;
      void main(){ float z=a.z, z2=z*z, near=step(.965,z); float sp=mix(.035,.125,z2)*(1.+near*.7);
        vec2 p=vec2(fract(a.x+uTime*sp*.16/uAsp+uCam*.0009*z)*1.12-.06,1.06-fract(a.y+uTime*sp)*1.12);
        p.x+=(sin(uTime*(.5+a.w)+a.w*50.)*.5+sin(uTime*1.7+a.w*90.)*.2)*.022*(.4+z)/uAsp;
        vec3 l=vec3(.27,.31,.40); vec2 q=vec2((p.x-.5)*uAsp,p.y); for(int i=0;i<6;i++){ vec2 e=q-uL[i].xy; l+=uLC[i].rgb*uL[i].w*.55/(1.+dot(e,e)*16.); }
        l=l/(1.+max(l.r,max(l.g,l.b))*.45)*1.25; l+=vec3(1.5,1.45,1.35)*uM.w*smoothstep(uM.z*1.6,uM.z*.95,length(q-uM.xy)); // never dark specks on the moon
        float px=uH*mix(.0026,.0085,z2)*(1.+near*3.2); gl_PointSize=max(px,2.); gl_Position=vec4(p*2.-1.,0.,1.);
        vC=vec4(l,mix(.42,.9,z)*mix(1.,.17,near)*min(1.,px/2.)); vR=vec3(cos(uTime*(a.w-.5)*1.6+a.w*9.),sin(uTime*(a.w-.5)*1.6+a.w*9.),step(7.5,px)*(1.-near)); }`, `#version 300 es
      precision highp float; in vec4 vC; flat in vec3 vR; out vec4 o;
      void main(){ vec2 d=gl_PointCoord*2.-1.; float r=length(d); if(r>1.) discard; float a=1.-smoothstep(.35,1.,r);
        if(vR.z>.5){ d=vec2(d.x*vR.x-d.y*vR.y,d.x*vR.y+d.y*vR.x); float w=abs(fract(atan(d.y,d.x)/1.0472+.5)-.5)*1.0472*r; a=max(a*.30,(1.-smoothstep(.05,.15,w))*(1.-smoothstep(.72,1.,r))); a=max(a,(1.-smoothstep(.2,.4,r))*.9); }
        a*=vC.a; o=vec4(vC.rgb*a,a); }`);
    this.lv = gl.createVertexArray(); this.lb = gl.createBuffer(); this.sv = gl.createVertexArray(); this.sb = gl.createBuffer();
    const R = rng(5), N = 1100, D = new Float32Array(N * 4); for (let i = 0; i < N; i++) { D[i * 4] = R(); D[i * 4 + 1] = R(); D[i * 4 + 2] = R(); D[i * 4 + 3] = R(); }
    gl.bindVertexArray(this.sv); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null);
    this.santa = sky.stage.canvasTexture(drawSanta());
    this.lamps();
  }

  lamps() {
    const R = rng(31), L = [], { x, base, h, w } = TREE, put = (X, Y, k, ground, col, size, order, group, power = 1, speed = 1 + R() * 4) => L.push(X, Y, k, ground, col[0] * power, col[1] * power, col[2] * power, size, R(), speed, order, group);
    const c0 = -0.35; // the city drifts a little against the camera
    put(x, base + h * 0.34, c0, 0, [0.1, 0.34, 0.1], 5.6, 0.1, -1, 0.10, 0); put(x, base + h * 0.2, c0, 0, [0.7, 0.36, 0.1], 4.6, 0, -1, 0.10, 0);
    const turns = 6.5, n = 210; // garlands wound around it, only the side we can see
    for (let i = 0; i < n; i++) {
      const u = Math.pow(i / n, 0.86), a = u * turns * 6.283, front = Math.cos(a); if (front < -0.12) continue;
      const half = w * (1 - u) * 0.93 + 0.12, sag = -0.55 * (1 - u) * front, k = i % 3 ? 0 : 1 + ((i / 3) % 4);
      put(x + Math.sin(a) * half + (R() - 0.5) * 0.12, base + 0.7 + u * (h - 1.5) + sag, c0, 0, LAMP[k | 0], 0.16 + (1 - u) * 0.05 + (k ? 0.05 : 0), u, i % 2, (k ? 5.4 : 3.6) * (0.55 + 0.45 * front));
    }
    const top = base + h + 0.55; // the star
    for (let i = 0; i < 40; i++) { const k = (i / 40) * 5, s = Math.floor(k), f = k - s, a = (j) => 1.5708 + (j * 6.283) / 5, o = [Math.cos(a(s)), Math.sin(a(s))], m = [Math.cos(a(s + 0.5)) * 0.42, Math.sin(a(s + 0.5)) * 0.42], e = [Math.cos(a(s + 1)), Math.sin(a(s + 1))], p = f < 0.5 ? [o[0] + (m[0] - o[0]) * f * 2, o[1] + (m[1] - o[1]) * f * 2] : [m[0] + (e[0] - m[0]) * (f * 2 - 1), m[1] + (e[1] - m[1]) * (f * 2 - 1)]; put(x + p[0] * 1.35, top + p[1] * 1.35, c0, 0, [1, 0.68, 0.24], 0.15, 1.05, -1, 3.4, 2); }
    put(x, top, c0, 0, [1, 0.72, 0.32], 1.5, 1.05, -1, 1.5, 2.2); put(x, top, c0, 0, [1, 0.6, 0.22], 6.5, 1.05, -1, 0.10, 2.2);
    // strings between the posts of the pier; people sit in front of some of the lamps
    const deck = 4.6, hide = [[-15.2, -10.2], [-8.9, -1.6], [1.8, 4.5], [7.4, 11.2], [15.2, 19.8]]; let g = 0;
    for (let p = -138; p < 138; p += 7.7) for (let i = 1; i < 8; i++) { const f = i / 8, X = p + 0.31 + f * 7.7, Y = deck + 1.75 - Math.sin(f * 3.1416) * 1.05; g++; if (hide.some(([m, q]) => X > m && X < q)) continue; put(X, Y, 0.5, 1, LAMP[[0, 1, 2, 3, 4][g % 5]], 0.2, 0.25 + 0.4 * Math.abs(X) / 60, g % 2, 3.4); }
    const gl = this.gl, D = new Float32Array(L); this.n = D.length / 12;
    gl.bindVertexArray(this.lv); gl.bindBuffer(gl.ARRAY_BUFFER, this.lb); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); } gl.bindVertexArray(null);
  }

  // Santa crosses from the left. `drop(x, y)` is called for every present he lets go.
  fly(t0, { dur = 9, y = 60, rise = 9, size = 1, drops = [], drop } = {}) { this.trips = this.trips.filter((s) => t0 < s.t0 + s.dur); const s = { t0, dur, y, rise, size, drops: [...drops], drop }; this.trips.push(s); return s; }
  at(s, t) {
    const W = this.sky.unitsW, q = (t - s.t0) / s.dur, k = s.size * Math.min(1.35, Math.max(0.8, W / 60)), half = (LEN / 2) * k, X = (u) => -W / 2 - half - 2 + u * (W + half * 2 + 4), Y = (u) => s.y + s.rise * (Math.sin(u * 3.1416) - 0.35) + Math.sin(u * 19) * 0.5;
    const a = Math.atan2(Y(q + 0.01) - Y(q - 0.01), X(q + 0.01) - X(q - 0.01)); return { q, x: X(q), y: Y(q), a, k };
  }
  where(x, s) { const W = this.sky.unitsW, k = s.size * Math.min(1.35, Math.max(0.8, W / 60)), half = (LEN / 2) * k; return s.t0 + s.dur * (x + W / 2 + half + 2) / (W + half * 2 + 4); } // when he passes x

  get home() { return this.place || [Math.min(this.sky.unitsW * 0.27, 40), 63]; } // where the moon belongs; `place` moves it
  update(t) { // gold dust behind the sleigh
    const dt = Math.max(0, Math.min(0.1, t - (this.last ?? t))); this.last = t; this.moon += (this.want - this.moon) * (1 - Math.exp(-dt * 1.8)); const h = this.home, e = 1 - Math.exp(-dt * 0.9); this.spot = this.spot ? this.spot.map((v, i) => v + (h[i] - v) * e) : [...h];
    const s = this.trips.find((q) => t >= q.t0 && t < q.t0 + q.dur); this.now = s ? { ...this.at(s, t), f: Math.floor(t * 11) % FR } : null; if (!s) return;
    while (s.drops.length && this.now.x >= s.drops[0]) { const x = s.drops.shift(); s.drop?.(x, this.now.y, t); }
    if (t - this.dust < 0.045 || t < this.dust) { if (t < this.dust - 1) this.dust = t; return; } this.dust = t;
    const { x, y, a, k } = this.now, c = Math.cos(a), n = Math.sin(a), at = (dx, dy) => [x + (dx * c - dy * n) * k, y + (dx * n + dy * c) * k, 0], R = Math.random;
    this.sky.parts.spawn(9, t + 2.4, (i, set) => { const p = i < 6 ? at(-12.5 + R() * 5, -3.2 + R() * 0.8) : at(-6 + R() * 15, -3.4 + R()); set(p, t - R() * 0.04, [-3 - R() * 5, -1.5 - R() * 3, 0], 0.7 + R() * 1.4, i % 4 ? [2.3, 1.35, 0.42] : [1.9, 2, 2.4], 1.1, [1, 0.42, 0.1], 1.2, 0.11 + R() * 0.1, 0.05, 0, R(), [0.8, 0.7, 0, 0]); });
    const [nx, ny] = at(10.45, -0.05); this.sky.parts.spawn(1, t + 0.12, (i, set) => set([nx, ny, 0], t - 0.03, [0, 0, 0], 0.11, [1.5, 0.03, 0.02], 1, [1.5, 0.03, 0.02], 0, 0.27 * k, 0, 0, 0.5, [0, 0, 0, 0]));
  }

  glow(t) { // into the bright picture, so the lamps shine and the water mirrors them
    const gl = this.gl, s = this.sky; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    this.pLamp.use().f('uTime', t).f('uOn', this.on).f('uBeat', this.beat ?? -1).f('uHor', s.hor).f('uW', s.unitsW).f('uCam', s.view.cx).f('uPx', s.stage.h / 100);
    gl.bindVertexArray(this.lv); gl.drawArrays(gl.POINTS, 0, this.n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  uniforms(p) {
    const s = this.sky, W = s.unitsW, [mx, my] = this.spot || this.home, m = s.toUV(mx, my), r = Math.min(5.6, W * 0.105) / 100, z = this.now, [ux, uy] = z ? s.toUV(z.x, z.y) : [0, 0];
    this.disc = [(m[0] - 0.5) * s.asp, m[1], r, this.moon];
    p.f('uX', 1).f('uMoon', (m[0] - 0.5) * s.asp, m[1], r, this.moon).f('uZ', (ux - 0.5) * s.asp, uy, z ? (LEN / 200) * z.k : 0, (HIGH / 200) * (z?.k || 1)).f('uZr', z ? Math.cos(z.a) : 1, z ? Math.sin(z.a) : 0, z?.f || 0, FR).tex('tZ', 5, this.santa);
  }
  snow(t, L, LC) { // in front of everything
    if (this.amount <= 0) return; const gl = this.gl, s = this.sky, n = Math.round(Math.min(1100, 430 * Math.sqrt(s.asp / 0.5)) * this.amount);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.pSnow.use().f('uTime', t).f('uAsp', s.asp).f('uH', s.stage.h).f('uCam', s.view.cx).f('uM', ...(this.disc || [0, 0, 0, 0])).v4('uL', L).v4('uLC', LC);
    gl.bindVertexArray(this.sv); gl.drawArrays(gl.POINTS, 0, n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
}
