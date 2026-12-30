// Light painting on the graphics chip: the camera picture, the glowing line on top of it, and the memory of both for the replay.
// Places on the picture are in heights, 0,0 in the middle, x right, y up (the same as in jejak.js).
import { program, QUAD_VS, NOISE, KIND, rng } from './gl.js';
import { C } from './fireworks.js';

const penuh = (c) => { const m = Math.max(...c); return c.map((v) => v / m); }, campur = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const PELANGI = ['pink', 'gold', 'lime', 'sky', 'violet'].map((k) => penuh(C[k])), pelangi = (q) => { q = (((q % 1) + 1) % 1) * 5; const i = Math.floor(q) % 5; return campur(PELANGI[i], PELANGI[(i + 1) % 5], q % 1); };
const tempat = (p) => p.x0 * 1.45 + p.y0 * 0.35 + 0.42; // the rainbow follows the place, so drawing the same shape twice keeps its colours
// one look per colour choice: w = thickness, panas = how white the heart is, duri = little sparks along the line, panjang = how far they fly
const RUPA = {
  emas: { w: 0.0046, panas: 2.6, duri: 4.2, panjang: 0.058, warna: () => [1, 0.50, 0.13], api: () => [1, 0.50, 0.14] },
  asli: { w: 0.0056, panas: 1.9, duri: 0.7, panjang: 0.032, warna: (p) => p.c, api: (p) => campur(p.c, [1, 1, 1], 0.2) },
  rame: { w: 0.0052, panas: 1.7, duri: 2.6, panjang: 0.048, warna: (p) => pelangi(tempat(p)), api: (p) => pelangi(tempat(p) + 0.05) },
};
const LAPIS = 120, SEBANGKU = 12; // room for this many small pictures; numbers per stroke

const KAM = 'uniform sampler2D tK; uniform vec4 uCrop; vec3 kam(vec2 u){ return texture(tK,u*uCrop.xy+uCrop.zw).rgb; }';
const AKHIR = `
  uniform sampler2D tS,tB,tW; uniform float uExp,uTerang,uKilat,uBalik,uWaktu,uPantul,uZum;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){
    vec2 q=(uv-.5)/uZum+.5; if(uBalik>.5) q.x=1.-q.x; vec3 b=pow(latar(q),vec3(2.2)); float l=dot(b,vec3(.2126,.7152,.0722));
    b=max(mix(vec3(l),b,.94)-.0012,0.); b=b*uTerang/(1.+max(uTerang-1.,0.)*max(b.r,max(b.g,b.b)))*mix(vec3(.74,.88,1.22),vec3(1.05,1.,.92),smoothstep(0.,.2,l)); // cool shadows, warm faces
    vec3 s=texture(tS,q).rgb, g=texture(tB,q).rgb, w=texture(tW,q).rgb;
    b+=(b*2.6+.0016)*w*uPantul; // the line lights the people a little
    vec3 c=(b+s+g*.2)*uExp; vec2 v=uv-.5; c*=1.-dot(v,v)*.62; c=mix(c,vec3(6.,5.7,5.1),uKilat);
    c=pow(aces(c),vec3(1./2.2)); c+=(h21(gl_FragCoord.xy+fract(uWaktu)*61.)-.5)*.022; o=vec4(c,1.);
  }`;

export class Cahaya {
  constructor(sky) {
    Object.assign(this, { sky, st: sky.stage, gl: sky.stage.gl, parts: sky.parts, asp: 9 / 16, gaya: 'emas', langit: true, garis: [], sampai: 0, T: 0, kuat: 1, gel: [-9, 0], ujung: [], balik: false, siapKam: false, waktu: [], R: rng(5), nyala: true });
    const gl = this.gl; this.K = this.st.hdr ? 1 : 0.2; // without HDR everything is kept five times darker and made bright again at the end
    this.pGores = program(gl, `#version 300 es
      layout(location=0) in vec4 a; layout(location=1) in vec4 c; layout(location=2) in vec4 e; uniform float uAsp; out vec2 P; flat out vec4 A,C,E;
      void main(){ vec2 d=a.zw-a.xy; float L=length(d); vec2 k=L>1e-6?d/L:vec2(1.,0.), s=vec2(float(gl_VertexID&1)*2.-1.,float(gl_VertexID>>1)*2.-1.);
        P=mix(a.xy,a.zw,s.x*.5+.5)+k*s.x*e.x+vec2(-k.y,k.x)*s.y*e.x; A=a; C=c; E=e; gl_Position=vec4(P.x*2./uAsp,P.y*2.,0.,1.); }`, `#version 300 es
      precision highp float; in vec2 P; flat in vec4 A,C,E; out vec4 o; uniform float uK;
      void main(){ vec2 d=A.zw-A.xy; float h=clamp(dot(P-A.xy,d)/max(dot(d,d),1e-9),0.,1.), r=length(P-A.xy-d*h), q=r/C.a; vec3 c;
        if(E.z<.5) c=(C.rgb*(1.5*exp(-q*q)+.16*exp(-q*.55)+.02*exp(-q*.24))+vec3(1.,.94,.82)*E.w*exp(-q*q*3.2))*smoothstep(E.x,E.x*.45,r);
        else c=C.rgb*exp(-q*q*1.6)*pow(1.-h,1.3);
        if(max(c.r,max(c.g,c.b))<.0035) discard; o=vec4(c*uK,E.y/32.); }`);
    this.pJejak = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tJ; uniform float uT,uWaktu,uKuat,uPanas,uK,uAsp; uniform vec2 uGel,uRes; uniform vec4 uU[6]; uniform vec3 uUC; ${NOISE}
      void main(){ vec4 j=texture(tJ,uv); float t=j.a*32.; vec3 c=j.rgb;
        float k=1.+uPanas*exp(-max(uT-t,0.)*4.6)+uGel.y*exp(-pow((t-uGel.x)/.24,2.)); // new parts are hotter; a wave of light can run along the line
        c*=k*(.84+.32*vnoise(uv*uRes*.30+floor(uWaktu*15.)*vec2(3.7,9.1)));
        c*=uKuat/uK; vec2 p=(uv-.5)*vec2(uAsp,1.);
        for(int i=0;i<6;i++){ if(uU[i].z<=0.) continue; vec2 d=p-uU[i].xy; float a=uU[i].w, s=dot(d,d); d=vec2(d.x*cos(a)+d.y*sin(a),-d.x*sin(a)+d.y*cos(a)); vec2 b=abs(d);
          c+=uU[i].z*(mix(vec3(1.),uUC,.35)*.00042/(s+.00005)+uUC*(exp(-b.y*620.-b.x*30.)+exp(-b.x*620.-b.y*30.))*1.5); }
        o=vec4(c,1.); }`);
    this.buf = gl.createBuffer(); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); this.ukur();
  }

  // ---- sizes ----
  ukur() { // after every change of size the line is drawn again, sharp
    const { st } = this; this.jejak?.free(); this.jejak = st.target(st.w, st.h); if (this.langit) this.asp = st.w / st.h; this.ulang();
  }
  ulang() { const { gl } = this; this.st.into(this.jejak); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const n = this.sampai; this.sampai = 0; this.gores(n); }
  bersih() { this.garis = []; this.sampai = 0; this.ulang(); this.waktu = []; this.ujung = []; this.gel = [-9, 0]; this.kuat = 1; }

  // ---- the line ----
  gores(n) { // draw the pieces up to number n
    const dari = this.sampai, daftar = this.garis; n = Math.min(n, daftar.length); if (n <= dari) return []; const inti = [], duri = [], G = RUPA[this.gaya], tipis = Math.max(0.00085, 0.72 / this.st.h);
    for (let i = dari; i < n; i++) {
      const p = daftar[i], c = G.warna(p), kk = p.k ?? 1, f = Math.min(1.55, Math.max(0.8, 0.62 + p.r * 34)) * (0.5 + 0.5 * kk), w = G.w * f; inti.push(p.x0, p.y0, p.x1, p.y1, ...c.map((v) => v * 1.25 * kk), w, w * 11, p.t, 0, G.panas * kk * kk);
      const R = rng(i * 7919 + 13); let k = (G.duri * p.l * kk) / 0.0055; k = Math.floor(k) + (R() < k % 1 ? 1 : 0); const a0 = G.api(p);
      while (k-- > 0) {
        const a = R() * 6.2832, l = (0.16 + 0.84 * R() ** 2.6) * G.panjang * f, u = R(), x = p.x0 + (p.x1 - p.x0) * u, y = p.y0 + (p.y1 - p.y0) * u, dx = Math.cos(a), dy = Math.sin(a), b = 0.5 + 1.5 * R() ** 2, ex = x + dx * l, ey = y + dy * l - l * l * 1.6;
        duri.push(x, y, ex, ey, ...a0.map((v) => v * b), tipis, tipis * 2.4, p.t, 1, 0);
        if (R() < 0.16 && l > 0.02) for (let m = 0; m < 5; m++) { const q = R() * 6.2832, s = 0.0025 + R() * 0.0065, g = 0.86 + R() * 0.12, fx = x + (ex - x) * g, fy = y + (ey - y) * g; duri.push(fx, fy, fx + Math.cos(q) * s, fy + Math.sin(q) * s, ...a0.map((v) => v * b * 1.25), tipis, tipis * 2.4, p.t, 1, 0); } // some sparks burst once more
      }
    }
    const { gl, st } = this; st.into(this.jejak); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.pGores.use().f('uAsp', this.asp).f('uK', this.K); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    for (const [d, jenis] of [[inti, gl.MAX], [duri, gl.FUNC_ADD]]) { if (!d.length) continue; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, SEBANGKU * 4, i * 16); gl.blendEquationSeparate(jenis, gl.MAX); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, d.length / SEBANGKU); }
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.bindVertexArray(null); this.sampai = n; return daftar.slice(dari, n);
  }
  pudar(k) { const { gl, st } = this; st.into(this.jejak); gl.enable(gl.BLEND); gl.blendColor(k, k, k, 1); gl.blendFuncSeparate(gl.ZERO, gl.CONSTANT_COLOR, gl.ZERO, gl.ONE); (this.pKosong ||= program(gl, QUAD_VS, '#version 300 es\nprecision highp float; out vec4 o; void main(){ o=vec4(0.); }')).use(); st.quad(); gl.disable(gl.BLEND); } // before the drawing starts, the line is only a tail

  dunia(x, y) { return this.langit ? [x * 100, (y + 0.5 - this.sky.hor) * 100 + 1.2] : [x * 100, y * 100]; }
  // sparks that fall off new pieces of the line
  percikan(baru, t, banyak = 1) {
    let l = 0; for (const p of baru) l += p.l; const G = RUPA[this.gaya], R = this.R, n = Math.min(70, Math.floor((l / 0.0055) * 0.5 * banyak + R())); if (n < 1 || !baru.length) return;
    this.parts.spawn(n, t + 1.7, (i, set) => { const p = baru[Math.floor(R() * baru.length)], [x, y] = this.dunia(p.x1, p.y1), a = R() * 6.283, v = 3 + R() * R() * 22, c = campur(G.api(p), [1, 0.9, 0.7], R() * 0.5); set([x, y, 0], t - R() * 0.03, [Math.cos(a) * v, Math.sin(a) * v + 4, (R() - 0.5) * 8], 0.3 + R() * 1.1, c.map((q) => q * 2.1), 1.5, [c[0] * 0.95, c[1] * 0.42, c[2] * 0.3], 38, 0.1 + R() * 0.08, 0.05 + R() * 0.05, KIND.STAR, R(), [0.7, 0, 0.15, 0.4]); });
  }
  pecah(t, n = 420, kuat = 1) { // the whole line throws sparks at once
    const D = this.garis, G = RUPA[this.gaya], R = this.R; if (!D.length) return;
    for (let k = 0; k < 2; k++) this.parts.spawn(n / 2, t + 2.9, (i, set) => { const p = D[Math.floor(R() * D.length)], [x, y] = this.dunia(p.x1, p.y1), a = R() * 6.283, v = (6 + R() * 26) * kuat, c = G.api(p); set([x, y, 0], t + R() * 0.05, [Math.cos(a) * v, Math.sin(a) * v + 6, (R() - 0.5) * 20], 0.6 + R() * 1.7, c.map((q) => q * 2.4), 1.7, [c[0], c[1] * 0.45, c[2] * 0.3], 17, 0.11 + R() * 0.1, 0.09 + R() * 0.1, KIND.STAR, R(), [0.6, 0, 0.5, 0.6]); });
  }
  hujan(t, dt, laju = 90) { // after that they drip off it quietly
    const D = this.garis, G = RUPA[this.gaya], R = this.R, n = Math.floor(laju * dt + R()); if (!D.length || n < 1) return;
    this.parts.spawn(n, t + 2.2, (i, set) => { const p = D[Math.floor(R() * D.length)], [x, y] = this.dunia(p.x1, p.y1), c = G.api(p); set([x, y, 0], t, [(R() - 0.5) * 7, (R() - 0.5) * 7, 0], 0.6 + R() * 1.4, c.map((q) => q * 1.9), 1.5, [c[0], c[1] * 0.42, c[2] * 0.3], 15, 0.1 + R() * 0.07, 0.07, KIND.STAR, R(), [0.8, 0, 0.3, 0.4]); });
  }

  // the line, added to whatever is being drawn (Sky calls this too, in the place of its photo sparks)
  gambar(t) {
    if (!this.nyala) return; const { gl, st } = this, U = new Float32Array(24); this.ujung.slice(0, 6).forEach((u, i) => U.set([u.x, u.y, u.k, u.a ?? 0], i * 4)); const w = this.ujung[0]?.w || [1, 0.7, 0.35];
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.pJejak.use().tex('tJ', 0, this.jejak.tex).f('uT', this.T).f('uWaktu', t).f('uKuat', this.kuat).f('uPanas', 1.7).f('uK', this.K).f('uAsp', this.asp).f('uGel', ...this.gel).f('uRes', st.w, st.h).f('uUC', ...w).v4('uU', U); st.quad(); gl.disable(gl.BLEND);
  }
  warnaUjung(p) { return RUPA[this.gaya].warna(p); }

  // ---- the camera ----
  siapkanKamera() { // only when it is needed
    if (this.siapKam) return; const { gl } = this; this.siapKam = true; this.tK = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tK); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.pKecil = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform vec2 uSel; ${KAM}
      void main(){ vec3 s=vec3(0.); float m=0.; for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec3 c=kam(uv+(vec2(float(x),float(y))-1.5)*.25*uSel); s+=c; m=max(m,max(dot(c,vec3(.3,.5,.2)),.88*max(c.r,max(c.g,c.b)))); } o=vec4(s/16.,m); }`);
    this.pSalin = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform vec2 uSel; ${KAM} void main(){ vec2 d=uSel*.25; o=vec4((kam(uv+d)+kam(uv-d)+kam(uv+vec2(d.x,-d.y))+kam(uv+vec2(-d.x,d.y)))*.25,1.); }`);
    this.pKam = program(gl, QUAD_VS, `#version 300 es\nprecision highp float; in vec2 uv; out vec4 o; ${NOISE} ${KAM} vec3 latar(vec2 u){ return kam(u); } ${AKHIR}`);
    this.pPutar = program(gl, QUAD_VS, `#version 300 es\nprecision highp float; precision highp sampler2DArray; in vec2 uv; out vec4 o; ${NOISE} uniform sampler2DArray tL; uniform vec3 uL; vec3 latar(vec2 u){ return mix(texture(tL,vec3(u,uL.x)).rgb,texture(tL,vec3(u,uL.y)).rgb,uL.z); } ${AKHIR}`);
  }
  aturKamera(asp) { // asp = shape of the picture, 9/16 upright or 16/9 on its side
    this.siapkanKamera(); const { gl, st } = this, tegak = asp < 1; this.langit = false; this.asp = asp; const h = tegak ? 160 : 90, w = Math.round(h * asp); this.kisi?.free(); const fmt = st.fmt; st.fmt = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]; this.kisi = st.target(w, h); st.fmt = fmt; this.px = new Uint8Array(w * h * 4); this.pbo ||= gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.adaKisi = false;
    this.foto?.free(); this.foto = tegak ? st.target(720, 1280) : st.target(1280, 720); this.adaFoto = 0;
    if (this.bentuk !== tegak) { // one block of small pictures, kept on the graphics chip
      this.bentuk = tegak; if (this.tL) gl.deleteTexture(this.tL); const [a, b] = tegak ? [234, 416] : [416, 234]; this.lw = a; this.lh = b;
      for (this.muat = LAPIS; this.muat > 20; this.muat = Math.round(this.muat / 2)) { while (gl.getError()); this.tL = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tL); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, a, b, this.muat); if (!gl.getError()) break; gl.deleteTexture(this.tL); }
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); this.fbL ||= gl.createFramebuffer();
    }
    this.ukur();
  }
  kamera(video, cermin) { // a new camera picture
    const { gl } = this, W = video.videoWidth, H = video.videoHeight, fw = Math.min(1, (this.asp * H) / W), fh = Math.min(1, W / (H * this.asp)); gl.bindTexture(gl.TEXTURE_2D, this.tK); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); this.crop = [cermin ? -fw : fw, -fh, 0.5 + (cermin ? fw : -fw) / 2, 0.5 + fh / 2];
    const { st, kisi: k } = this; st.into(k); gl.disable(gl.BLEND); this.pKecil.use().tex('tK', 0, this.tK).f('uCrop', ...this.crop).f('uSel', 1 / k.w, 1 / k.h); st.quad();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.readPixels(0, 0, k.w, k.h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.flush(); this.adaKisi = true;
  }
  baca() { // the small grid of the picture before this one: by now it is ready, so the phone does not have to wait for it
    if (!this.adaKisi) return null; const { gl } = this; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.adaKisi = false; return this.px;
  }
  simpan(t) { // remember a small copy of this picture for the replay
    if (this.waktu.length >= this.muat) return false; const { gl, st } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbL); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.tL, 0, this.waktu.length); gl.viewport(0, 0, this.lw, this.lh); gl.disable(gl.BLEND); this.pSalin.use().tex('tK', 0, this.tK).f('uCrop', ...this.crop).f('uSel', 1 / this.lw, 1 / this.lh); st.quad(); this.waktu.push(t); return true;
  }
  jepret(baru) { // the picture of the people: the mean of a few camera pictures, so less noise
    if (baru) this.adaFoto = 0; const { gl, st } = this, k = 1 / ++this.adaFoto; st.into(this.foto); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, k); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); this.pSalin.use().tex('tK', 0, this.tK).f('uCrop', ...this.crop).f('uSel', 0.6 / this.foto.w, 0.6 / this.foto.h); st.quad(); gl.disable(gl.BLEND);
  }

  // one full picture. dari = 'kamera' (now), 'lapis' (the replay, at this.T) or 'foto' (the people)
  render(t, { dari = 'kamera', terang = 1, kilat = 0, exposure = 1.25, pantul = 1, zum = 1 } = {}) {
    const { gl, st } = this; st.into(st.scene); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.parts.draw(t, { cx: 0, cy: 0, zk: 1 / 120, shift: 0, sx: 2 / (100 * this.asp), sy: 1 / 50, g: [0, -1, 0], wind: [0, 0] }); this.gambar(t); st.bloom(0.86); st.into(null); let p;
    if (dari === 'lapis' && this.waktu.length) {
      const W = this.waktu; let i = 0; while (i < W.length - 1 && W[i + 1] <= this.T) i++; const j = Math.min(i + 1, W.length - 1), f = j > i ? Math.min(1, Math.max(0, (this.T - W[i]) / (W[j] - W[i]))) : 0; p = this.pPutar.use(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tL); p.i('tL', 3).f('uL', i, j, f);
    } else p = dari === 'foto' && this.adaFoto ? this.pKam.use().tex('tK', 3, this.foto.tex).f('uCrop', 1, 1, 0, 0) : this.pKam.use().tex('tK', 3, this.tK).f('uCrop', ...this.crop);
    p.tex('tS', 0, st.scene.tex).tex('tB', 1, st.mips[0].tex).tex('tW', 2, st.mips[Math.min(4, st.mips.length - 1)].tex).f('uExp', exposure).f('uTerang', terang).f('uKilat', kilat).f('uBalik', this.balik ? 1 : 0).f('uWaktu', t).f('uPantul', pantul).f('uZum', zum); st.quad(); this.sky.tulisCap?.();
  }
}
