// A picture made of hanging sparks. Every spark has one place and its own threshold: it burns only where the picture is brighter than that.
// Places are spread evenly in the order they are switched on, so a face gets its shades from how many sparks burn, like an engraving.
// The picture itself is a small texture. A moving picture is only a new texture now and then; the sparks look up their own colour.
import { program, rng } from './gl.js';

export const GAYA = { emas: 0, asli: 1, rame: 2 };
export const kotak = (W, aspek) => { const h = Math.min(51, W * 0.95 / aspek); return [0, 46.5, h * aspek, h]; }; // where a picture hangs in the sky: middle, width, height
// a film that runs to its end and back again, so it never jumps
export function bingkai(film, fps, t) {
  const n = film.length; if (n < 2) return [film[0], film[0], 0]; const L = (n - 1) * 2, q = ((t * fps) % L + L) % L, i = Math.floor(q), at = (j) => film[j % L < n ? j % L : L - (j % L)]; return [at(i), at(i + 1), q - i];
}

const GERAK = `
layout(location=0) in vec4 aA; // place in what hangs now: u, v, threshold (or brightness, for words), seed
layout(location=1) in vec4 aB; // place in what comes next
uniform float uTime,uPx,uLahir,uUbah,uLama,uSapu,uJatuh,uKuat,uUkur,uMix; uniform vec4 uKa,uKb,uJ; uniform vec4 uC; uniform vec2 uS,uRes; uniform vec4 uAsal[4]; uniform sampler2D tF,tG;
float hh(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
vec2 tempat(vec4 a, vec4 k){ return k.xy+vec2(a.x-.5,.5-a.y)*k.zw; }
float ubah(float t){ float d=mix(hh(aA.w*733.)*.45,(aA.x*.62+(1.-aA.y)*.38)*1.25,uSapu); float q=clamp((t-uUbah-d*uLama)/(uLama*mix(.55,.22,uSapu)),0.,1.); return q*q*q*(q*(q*6.-15.)+10.); }
vec2 posAt(float t){
  vec2 p=tempat(aA,uKa); float sd=aA.w, h1=hh(sd*913.), h2=hh(sd*377.+3.), h3=hh(sd*151.+7.);
  float tb=t-uLahir;
  if(tb<9.){ int n=int(h3*4.); vec4 o=uAsal[n]; float a=max(tb-o.z,0.), k=mix(2.9,6.2,h1); // out of the shell, and slower and slower to its place
    float q=1.-exp(-k*a); p=mix(o.xy,p,min(q*1.01,1.)); p.y-=9.*h2*a*a*exp(-3.1*a); }
  float q=ubah(t);
  if(q>0.){ vec2 b=tempat(aB,uKb), d=b-p; float bel=sin(q*3.1416); p=mix(p,b,q)+(1.-uSapu)*bel*(vec2(-d.y,d.x)*(h1-.5)*.9+vec2(h2-.5,h3-.35)*9.); }
  p+=vec2(sin(t*1.7+sd*300.),cos(t*1.3+sd*500.))*.07;
  float f=t-uJatuh-h2*.55;
  if(f>0.){ vec2 v=(p-uKa.xy)*mix(.25,1.15,h1)+vec2(h3-.5,h1-.2)*7.; float e=exp(-1.1*f); p+=v*(1.-e)/1.1+vec2(.5,-6.4)*(f/1.1-(1.-e)/1.21); }
  return p;
}
vec4 proj(vec2 p){ return vec4((p.x-uC.x)*uS.x,(p.y-uC.y)*uS.y+uC.w,0.,1.); }
vec4 lihat(sampler2D s, vec2 u){ return texture(s,vec2(u.x,min(u.y,.996)*.5)); }
vec3 emas(float t){ return t<.4?mix(vec3(.80,.24,.06),vec3(1.,.50,.12),t/.4):t<.75?mix(vec3(1.,.50,.12),vec3(1.,.74,.32),(t-.4)/.35):mix(vec3(1.,.74,.32),vec3(1.,.90,.66),(t-.75)/.25); }
vec3 pelangi(float t){ return clamp(.5+.62*cos(6.2832*(vec3(1.,1.,1.)*t*.86+vec3(-.02,.62,.36))),.05,1.); }
vec4 isi(vec4 a, float kata, float gaya){ // colour, and how much it burns
  if(kata>.5){ vec3 c=mix(vec3(1.,.96,.82),mix(vec3(1.,.66,.18),vec3(1.,.30,.42),smoothstep(.55,1.,a.y)),smoothstep(.0,.55,a.y)); return vec4(c*c,a.z*.62); }
  vec4 f=lihat(tF,a.xy), g=lihat(tG,a.xy), c=mix(f,g,uMix); vec2 w=vec2(a.x,.504+min(a.y,.992)*.5); float o=mix(texture(tF,w).r,texture(tG,w).r,uMix), t=c.a; vec3 k;
  if(gaya<.5){ k=mix(mix(vec3(.12,.20,.78),vec3(.46,.66,1.),t)*.8,emas(t),smoothstep(.12,.55,o)); }
  else if(gaya<1.5){ float m=max(max(c.r,c.g),max(c.b,.12)), l=dot(c.rgb,vec3(.33)); k=clamp(mix(vec3(l),c.rgb,mix(1.35,1.06,o))*(.50+.52*t)/m,0.,1.); k=mix(mix(vec3(.45,.55,.8),vec3(1.,.76,.52),o)*(.5+.5*t),k,smoothstep(.10,.34,max(c.r,max(c.g,c.b)))); k=mix(k,max(k,k.r*vec3(1.,.54,.38)),o); } // too dark to know the colour: a friendly guess
  else { k=mix(pelangi(a.x*.55+a.y*.45),vec3(1.),t*t*.42); }
  float b=smoothstep(a.z-.012,a.z+.05,t)*(.40+.85*t); b*=1.+1.6*smoothstep(.10,.45,abs(f.a-g.a)); // whatever moves, sparkles
  return vec4(k*k*(k*.35+.65),b);
}
vec4 cahaya(){ // rgb, strength
  float t=uTime, sd=aA.w, tb=t-uLahir, h3=hh(sd*151.+7.); int n=int(h3*4.); float a=tb<9.?tb-uAsal[n].z:9.; if(a<0.) return vec4(0.);
  float q=ubah(t); vec4 A=q<1.?isi(aA,uJ.x,uJ.z):vec4(0.), B=q>0.?isi(aB,uJ.y,uJ.w):vec4(0.); float v=mix(A.a,B.a,q); vec3 c=mix(A.rgb,B.rgb,q);
  float m=sin(q*3.1416); v=max(v,m*(1.-uSapu)*.12*step(.5,hh(sd*57.)))*(1.+m*mix(.5,2.4,uSapu)); c=mix(c,vec3(1.,.9,.7)*max(c.r,max(c.g,c.b)),m*.55);
  v*=smoothstep(0.,.05,a)*(1.+2.4*exp(-a*2.6)); c=mix(c,vec3(1.,.95,.86)*max(c.r,max(c.g,c.b)),.6*exp(-a*1.5));
  float tw=.76+.24*sin(t*(5.+hh(sd*91.)*8.)+sd*600.), gl=step(.985,hh(floor(t*14.)+sd*7330.))*1.5; v*=tw+gl;
  float f=t-uJatuh-hh(sd*377.+3.)*.55, L=mix(1.3,2.7,hh(sd*913.));
  if(f>0.){ v*=(1.-smoothstep(.3,1.,f/L))*(1.+1.6*step(.55,hh(floor(t*22.)+sd*3110.))*smoothstep(.1,.5,f)); c=mix(c,c*vec3(1.,.5,.2)+vec3(.12,.04,.005),smoothstep(.0,.7,f/L)); }
  return vec4(c,v*uKuat);
}`;

export class Percik {
  constructor(sky, n = 20000) {
    this.sky = sky; const gl = this.gl = sky.gl; this.n = n;
    this.pTitik = program(gl, `#version 300 es
      precision highp float; precision highp sampler2D; ${GERAK}
      out vec3 vC;
      void main(){ vec4 c=cahaya(); if(c.a<.012){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
        gl_Position=proj(posAt(uTime)); float px=uUkur*uPx*(.8+.4*hh(aA.w*61.)), mx=2.2, s=max(px,mx); gl_PointSize=s; vC=c.rgb*c.a*min(1.,px*px/(mx*mx)+.1); }`, `#version 300 es
      precision highp float; in vec3 vC; out vec4 o;
      void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard; o=vec4(vC*(exp(-r*7.)*1.3+exp(-r*2.4)*.14*(1.-r)),1.); }`);
    this.pEkor = program(gl, `#version 300 es
      precision highp float; precision highp sampler2D; ${GERAK} uniform float uEkor; out vec3 vC; out float vV;
      void main(){ vec4 c=cahaya(); if(c.a<.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float side=float(gl_VertexID&1)*2.-1., s=float(gl_VertexID>>1)/2.; vec2 A=proj(posAt(uTime-s*uEkor)).xy*uRes, B=proj(posAt(uTime-(s+.2)*uEkor)).xy*uRes, d=A-B; float len=length(d); vec2 k=len>.0001?vec2(-d.y,d.x)/len:vec2(0.,1.);
        gl_Position=vec4((A+k*side*max(uUkur*uPx*.24*(1.-s*.7),.8))/uRes,0.,1.); vC=mix(c.rgb,c.rgb*vec3(1.,.6,.3),s)*c.a*pow(1.-s,1.4)*.5*smoothstep(1.2,5.,len); vV=side; }`, `#version 300 es
      precision highp float; in vec3 vC; in float vV; out vec4 o; void main(){ o=vec4(vC*exp(-vV*vV*2.6),1.); }`);
    const R = this.R = rng(4), s = this.slot = new Float32Array(n * 2); for (let i = 0; i < n; i++) { s[i * 2] = (0.5 + (i + 1) * 0.7548776662466927 + (R() - 0.5) * 0.004) % 1; s[i * 2 + 1] = (0.5 + (i + 1) * 0.5698402909980532 + (R() - 0.5) * 0.004) % 1; } // the first k of these are always spread evenly
    this.D = [new Float32Array(n * 4), new Float32Array(n * 4)]; for (let i = 0; i < n; i++) this.D[0].set([s[i * 2], s[i * 2 + 1], (i + 0.5) / n, R()], i * 4); this.D[1].set(this.D[0]);
    this.b = this.D.map((d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); return b; });
    this.vao = [1, 0].map((div) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); this.b.forEach((b, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(i, div); }); return v; }); gl.bindVertexArray(null);
    this.tex = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; });
    this.muat = [null, null]; this.kuat = 1; this.ukur = 0.5; this.kosong();
  }
  kosong() { this.ka = [0, 46, 40, 50]; this.kb = this.ka.slice(); this.lahir = -1e6; this.ubahAt = 1e6; this.lama = 1; this.sapu = 0; this.jatuh = 1e6; this.asal = [0, 1, 2, 3].map(() => [0, 46, 0]); this.mix = 0; this.kata = [0, 0]; this.gaya = [0, 0]; this.on = false; if (this.acak) { for (let i = 0; i < this.n; i++) { const j = i * 4; this.D[0][j] = this.slot[i * 2]; this.D[0][j + 1] = this.slot[i * 2 + 1]; this.D[0][j + 2] = (i + 0.5) / this.n; } this.kirim(0); this.acak = false; } }
  kirim(i) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.b[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.D[i]); }

  // two neighbouring pictures of a film, and how far we are from the first to the second
  film(P, Q = P, mix = 0) {
    if (this.muat[1] === P && this.muat[0] !== P) { this.tex.reverse(); this.muat.reverse(); } // what was next is now
    [P, Q].forEach((p, i) => { if (this.muat[i] === p) return; const gl = this.gl; this.muat[i] = p; gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, p.w, p.h * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, p.data); });
    this.mix = mix;
  }
  hemat(n) { if (n >= this.n) return; this.n = n; this.ukur *= 1.2; for (let i = 0; i < n; i++) this.D[0][i * 4 + 2] = (i + 0.5) / n; this.kirim(0); } // fewer, bigger sparks for a slow phone
  tempatkan(k) { this.ka = k.slice(); this.kb = k.slice(); }

  // the same picture in another colour, as a wave of light
  warnai(t, gaya, lama = 1.1) { this.D[1].set(this.D[0]); this.kirim(1); Object.assign(this, { ubahAt: t, lama, sapu: 1 }); this.kata[1] = this.kata[0]; this.gaya[1] = gaya; this.kb = this.ka.slice(); }
  // every spark flies to a place in something else: words (T from tulisan()), or back to the picture
  terbang(t, kotak, { T = null, gaya = 0, lama = 1.3 } = {}) {
    const n = this.n, R = this.R, s = this.slot, pakai = T ? Math.min(n, T.n) : n, X = new Float32Array(n * 3); // where to: u, v, threshold
    for (let i = 0; i < n; i++) { if (!T) { X[i * 3] = s[i * 2]; X[i * 3 + 1] = s[i * 2 + 1]; X[i * 3 + 2] = (i + 0.5) / n; } else { const j = i % pakai; X[i * 3] = T.titik[j * 2]; X[i * 3 + 1] = T.titik[j * 2 + 1]; X[i * 3 + 2] = i < pakai ? 0.75 + 0.25 * R() : 0; } }
    // near to near, with some disorder: sort both by rows and pair them up
    const urut = (at, k, W, H) => { const key = new Float32Array(n); for (let i = 0; i < n; i++) key[i] = Math.floor(at[i * k + 1] * H / 8 + (R() - 0.5) * 1.6) * 1000 + at[i * k] * W + (R() - 0.5) * W * 0.4; return Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => key[a] - key[b]); };
    const a = urut(this.D[0], 4, this.ka[2], this.ka[3]), b = urut(X, 3, kotak[2], kotak[3]), D = this.D[1]; for (let q = 0; q < n; q++) { const i = a[q] * 4, j = b[q] * 3; D[i] = X[j]; D[i + 1] = X[j + 1]; D[i + 2] = X[j + 2]; D[i + 3] = this.D[0][i + 3]; }
    this.kirim(1); this.acak = true; Object.assign(this, { ubahAt: t, lama, sapu: 0, kb: kotak.slice() }); this.kata[1] = T ? 1 : 0; this.gaya[1] = gaya;
  }
  sampai() { this.D[0].set(this.D[1]); this.kirim(0); this.ka = this.kb.slice(); this.kata[0] = this.kata[1]; this.gaya[0] = this.gaya[1]; this.ubahAt = 1e6; this.sapu = 0; } // arrived: what came next is what hangs now

  gambar(t, v) {
    if (!this.on || t < this.lahir) return; const gl = this.gl, st = this.sky.stage; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const A = new Float32Array(16); this.asal.forEach((a, i) => A.set(a, i * 4));
    const set = (p) => p.use().f('uTime', t).f('uPx', st.h * 0.5 * v.sy).f('uLahir', this.lahir).f('uUbah', this.ubahAt).f('uLama', this.lama).f('uSapu', this.sapu).f('uJatuh', this.jatuh).f('uKuat', this.kuat).f('uUkur', this.ukur).f('uMix', this.mix).f('uKa', ...this.ka).f('uKb', ...this.kb).f('uJ', ...this.kata, ...this.gaya).f('uC', v.cx, v.cy, 0, v.shift).f('uS', v.sx, v.sy).f('uRes', st.w / 2, st.h / 2).v4('uAsal', A).tex('tF', 0, this.tex[0]).tex('tG', 1, this.tex[1]);
    if (t - this.lahir < 2.4 || (t > this.ubahAt && t < this.ubahAt + this.lama * 1.1 && !this.sapu) || t > this.jatuh) { set(this.pEkor).f('uEkor', 0.075); gl.bindVertexArray(this.vao[0]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 6, this.n); }
    set(this.pTitik); gl.bindVertexArray(this.vao[1]); gl.drawArrays(gl.POINTS, 0, this.n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
}
