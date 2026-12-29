// WebGL2 helpers: programs, HDR targets, bloom, and the stateless particle system.
// Every particle's position is a closed formula of time, so the GPU does the work
// and any moment of a show can be drawn directly (used for testing too).

export const QUAD_VS = `#version 300 es
out vec2 uv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

export const NOISE = `
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }
`;

export function program(gl, vs, fs) {
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    }
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
  const cache = new Map();
  return {
    use() { gl.useProgram(p); return this; },
    loc(n) { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n); },
    f(n, ...v) { gl['uniform' + v.length + 'f'](this.loc(n), ...v); return this; },
    i(n, v) { gl.uniform1i(this.loc(n), v); return this; },
    v4(n, arr) { gl.uniform4fv(this.loc(n), arr); return this; },
    tex(n, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.loc(n), unit); return this; },
  };
}

export class Stage {
  constructor(canvas, { maxPixels = 1.5e6, onLost, size = null } = {}) {
    this.canvas = canvas; this.size = size; // size = fixed pixels, for a canvas that is not on the page (video)
    const gl = this.gl = canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('no-webgl2');
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost?.(); });

    this.maxPixels = maxPixels;
    this.scale = 1;            // lowered automatically on slow phones
    this.vao = gl.createVertexArray();
    this.pickFormat();

    this.pDown = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 d){ return texture(t,uv+d*px).rgb; }
      float w(vec3 c){ return 1./(1.+max(c.r,max(c.g,c.b))*.35); }
      void main(){
        vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),
             g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1));
        vec3 r;
        if(first>.5){ // weighted, so single hot pixels do not flicker
          vec3 A=(j+k+l+m)*.25,B=(a+b+d+e)*.25,C=(b+c+e+f)*.25,D=(d+e+g+h)*.25,E=(e+f+h+i)*.25;
          float wa=w(A)*.5,wb=w(B)*.125,wc=w(C)*.125,wd=w(D)*.125,we=w(E)*.125;
          r=(A*wa+B*wb+C*wc+D*wd+E*we)/(wa+wb+wc+wd+we);
        } else r=e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125;
        o=vec4(min(r,vec3(60.)),1.);
      }`);
    this.pUp = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float k;
      void main(){ vec3 s=texture(t,uv).rgb*4.;
        s+=(texture(t,uv+vec2(px.x,0)).rgb+texture(t,uv-vec2(px.x,0)).rgb+texture(t,uv+vec2(0,px.y)).rgb+texture(t,uv-vec2(0,px.y)).rgb)*2.;
        s+=texture(t,uv+px).rgb+texture(t,uv-px).rgb+texture(t,uv+vec2(px.x,-px.y)).rgb+texture(t,uv+vec2(-px.x,px.y)).rgb;
        o=vec4(s/16.*k,1.); }`);
    this.targets = {};
    this.resize(true);
  }

  pickFormat() {
    const gl = this.gl;
    const wide = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    this.hdr = !!wide;
    this.fmt = wide ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  }

  target(w, h) {
    const gl = this.gl;
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, this.fmt[0], w, h, 0, this.fmt[1], this.fmt[2], null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h, free: () => { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } };
  }

  // Texture from a 2D canvas (city, silhouettes)
  canvasTexture(cv, old) {
    const gl = this.gl;
    const tex = old || gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex;
  }

  resize(force) {
    const c = this.canvas;
    const cw = c.clientWidth || innerWidth, ch = c.clientHeight || innerHeight;
    let dpr = Math.min(devicePixelRatio || 1, 2.5);
    dpr = Math.min(dpr, Math.sqrt(this.maxPixels / Math.max(1, cw * ch))) * this.scale;
    const [w, h] = this.size || [Math.max(2, Math.round(cw * dpr)), Math.max(2, Math.round(ch * dpr))];
    if (!force && w === this.w && h === this.h) return false;
    Object.assign(this, { w, h, cw: this.size ? w : cw, ch: this.size ? h : ch, dpr });
    c.width = w; c.height = h;
    for (const t of this.all || []) t.free();
    this.scene = this.target(w, h);
    this.quarter = this.target(w / 4, h / 4);
    this.mips = [];
    let mw = w / 2, mh = h / 2;
    for (let i = 0; i < 6 && Math.min(mw, mh) > 6; i++) { this.mips.push(this.target(mw, mh)); mw /= 2; mh /= 2; }
    this.all = [this.scene, this.quarter, ...this.mips];
    return true;
  }

  into(t) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : this.w, t ? t.h : this.h);
  }

  quad() { this.gl.bindVertexArray(this.vao); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }

  bloom(radius = 0.85) {
    const gl = this.gl, m = this.mips;
    gl.disable(gl.BLEND);
    this.pDown.use();
    let src = this.scene;
    m.forEach((d, i) => {
      this.into(d);
      this.pDown.tex('t', 0, src.tex).f('px', 1 / src.w, 1 / src.h).f('first', i ? 0 : 1);
      this.quad(); src = d;
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    this.pUp.use();
    for (let i = m.length - 1; i > 0; i--) {
      this.into(m[i - 1]);
      this.pUp.tex('t', 0, m[i].tex).f('px', 1 / m[i].w, 1 / m[i].h).f('k', radius);
      this.quad();
    }
    gl.disable(gl.BLEND);
  }

  // Slow frames: try a lower resolution. If that does not help, the screen itself is capped
  // (battery saver, 30 Hz), so go back to full sharpness.
  watch(dt) {
    if (dt <= 0 || dt > 0.25 || document.hidden || this.kunci) return false;
    const q = this.q ||= { n: 0, list: [], cap: 0.0235, trial: null };
    if (++q.n <= 8) return false; // settle after a change
    q.list.push(dt);
    if (q.n < (q.trial ? 38 : 53)) return false;
    const avg = q.list.sort((a, b) => a - b)[q.list.length >> 1]; q.n = 0; q.list = []; // the middle value, so one hitch does not count
    if (q.trial) {
      const { base, scale } = q.trial; q.trial = null;
      if (avg > base * 0.88) { this.scale = scale; q.cap = base * 1.3; return true; }
      return false;
    }
    if (avg > q.cap && this.scale > 0.5) { q.trial = { base: avg, scale: this.scale }; this.scale = Math.max(0.5, this.scale * 0.72); return true; }
    return false;
  }
}

// ---------------------------------------------------------------- particles

export const KIND = { STAR: 0, TEXT: 1, ROCKET: 2 };
const FLOATS = 24;

const MOTION = `
layout(location=0) in vec4 a0; // origin, birth
layout(location=1) in vec4 a1; // velocity, life
layout(location=2) in vec4 a2; // colour A, drag
layout(location=3) in vec4 a3; // colour B, gravity
layout(location=4) in vec4 a4; // size, trail seconds, kind, seed
layout(location=5) in vec4 a5; // text+rocket: target, hold | star: flicker, strobe, crackle, glitter
uniform float uTime, uPx, uFloor; uniform vec3 uG; uniform vec4 uC; uniform vec2 uS, uRes, uWind;
float hh(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
vec3 posAt(float t){
  t=max(t,0.);
  float sd=a4.w;
  if(a4.z>1.5){ // rocket
    float q=clamp(t/a1.w,0.,1.); float r=1.-pow(max(1.-q,1e-5),1.9);
    vec3 p=mix(a0.xyz,a5.xyz,r);
    p.x+=a1.x*sin(q*3.1416)+sin(t*17.+sd*40.)*.16*q;
    return p;
  }
  if(a4.z>.5){ // letter star: flies out, hovers, then falls
    float q=1.-exp(-(a5.w>1e5?12.:4.6)*t); q=min(q*1.008,1.); // the digits of a clock hurry, they have to be read
    vec3 p=mix(a0.xyz,a5.xyz,q);
    float hv=smoothstep(.5,1.5,t);
    p.xy+=hv*vec2(sin(t*1.7+sd*30.),cos(t*1.3+sd*50.))*.09;
    float f=max(t-a5.w,0.), k=a2.w, e=exp(-k*f);
    p+=a1.xyz*(1.-e)/k+uG*a3.w*(f/k-(1.-e)/(k*k));
    return p;
  }
  float k=a2.w, e=exp(-k*t);
  vec3 p=a0.xyz+a1.xyz*(1.-e)/k+uG*a3.w*(t/k-(1.-e)/(k*k));
  p.xy+=uWind*t*(1.-e);
  if(uFloor>.5 && p.z<0.) p.z=-p.z*.32;
  return p;
}
vec4 project(vec3 p){ float w=max(1.-p.z*uC.z,.05); return vec4((p.x-uC.x)*uS.x,(p.y-uC.y)*uS.y+uC.w*w,0.,w); }
float lifeOf(){ return a4.z>.5&&a4.z<1.5 ? a5.w+a1.w : a1.w; }
float glow(float t){
  float L=lifeOf(), n=t/L;
  if(t<0.||n>1.) return 0.;
  if(a4.z>1.5) return smoothstep(0.,.08,t)*(1.-smoothstep(.86,1.,n));
  if(a4.z>.5){
    float tw=.62+.38*sin(t*(7.+hh(a4.w*91.)*9.)+a4.w*60.);
    float gl=step(.965,hh(floor(uTime*15.)+a4.w*733.))*2.6;
    float hold=smoothstep(.0,.05,t)*(tw+gl*smoothstep(.8,1.4,t))*(1.+2.2*exp(-t*3.5));
    float f=max(t-a5.w,0.)/a1.w;
    return hold*(1.-smoothstep(.25,1.,f))*(1.+f*step(.5,hh(floor(uTime*22.)+a4.w*311.))*1.6);
  }
  float b=smoothstep(0.,.03,t)*(1.-smoothstep(.45,1.,n))*(1.+3.2*exp(-t*7.));
  float fl=mix(1.,.25+1.5*hh(floor(uTime*28.)+a4.w*517.),a5.x*smoothstep(.25,.6,n));
  float st=mix(1.,step(.62,hh(floor(uTime*13.+a4.w*7.)+a4.w*97.))*3.4,a5.y*smoothstep(.2,.35,n));
  float cr=a5.z*step(.93,hh(floor(uTime*34.)+a4.w*1313.))*smoothstep(.5,.62,n)*(1.-smoothstep(.93,1.,n))*16.;
  return b*fl*st+cr;
}
vec3 tint(float t){
  float n=a4.z>.5&&a4.z<1.5 ? .22+max(t-a5.w,0.)/a1.w*.7 : t/lifeOf(); // letters keep their colour until they fall
  vec3 c=mix(a2.rgb,a3.rgb,smoothstep(.22,.62,n));
  float hot=a4.z>.5&&a4.z<1.5 ? .5*exp(-t*1.6)+.10 : exp(-t*5.)*.8;
  return mix(c,vec3(1.,.95,.86)*max(max(c.r,c.g),c.b),hot);
}
`;

export class Particles {
  constructor(stage, capacity = 16384) {
    this.stage = stage;
    const gl = this.gl = stage.gl;
    this.cap = this.ring = capacity;
    this.head = 0;
    this.now = -1e9;
    this.groups = [];
    this.SEG = 12;
    this.pTrail = program(gl, `#version 300 es
      precision highp float;
      ${MOTION}
      uniform float uSeg;
      out vec3 vC; out float vV; out float vTe; out float vG; flat out float vS;
      void main(){
        float t=uTime-a0.w; float side=float(gl_VertexID&1)*2.-1.; float s=float(gl_VertexID>>1)/uSeg;
        float tl=min(a4.y,t); float g=glow(t);
        if(g<=0.||tl<=0.001){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float tj=t-s*tl, d=tl/uSeg*.6;
        vec4 p=project(posAt(tj)), q=project(posAt(tj-d));
        if(tj-d<0.) q=project(posAt(0.));
        vec2 A=p.xy/p.w*uRes, B=q.xy/q.w*uRes, dir=A-B; float len=length(dir);
        vec2 n=len>.0001?vec2(-dir.y,dir.x)/len:vec2(0.,1.);
        float w=a4.x*uPx/p.w*(1.-s*.75)*.62, mw=.85, wd=max(w,mw);
        gl_Position=vec4((A+n*side*wd)/uRes,0.,1.);
        float fade=pow(max(1.-s,1e-4),1.6);
        vec3 c=tint(t);
        vec3 ember=mix(c,c*vec3(1.05,.55,.28),s*(.35+.5*a5.w*step(a4.z,.5)));
        vC=ember*g*fade*(w/wd)*.85; vV=side; vTe=tj; vG=a4.z<.5?a5.w:(a4.z>1.5?.75:.35); vS=a4.w;
      }`, `#version 300 es
      precision highp float; in vec3 vC; in float vV; in float vTe; in float vG; flat in float vS; out vec4 o; uniform float uTime;
      float hh(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
      void main(){
        float a=exp(-vV*vV*2.6);
        float c=floor(vTe*85.); float h=hh(c+vS*919.), h2=hh(c*1.7+floor(uTime*20.)+vS*77.);
        float gl=smoothstep(.45,1.,h)*(.4+2.6*h2*h2);
        o=vec4(vC*a*mix(1.,gl,vG),1.);
      }`);
    this.pHead = program(gl, `#version 300 es
      precision highp float;
      ${MOTION}
      out vec3 vC;
      void main(){
        float t=uTime-a0.w; float g=glow(t);
        if(g<=0.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
        vec4 p=project(posAt(t)); gl_Position=vec4(p.xy/p.w,0.,1.);
        float px=a4.x*uPx/p.w*3.4, mx=2.6, s=max(px,mx);
        gl_PointSize=min(s,220.);
        vC=tint(t)*g*min(1.,px*px/(mx*mx)+.12)*1.5;
      }`, `#version 300 es
      precision highp float; in vec3 vC; out vec4 o;
      void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard;
        o=vec4(vC*(exp(-r*9.)*1.25+exp(-r*2.6)*.16*(1.-r)),1.); }`);

    this.data = new Float32Array(capacity * FLOATS);
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    this.vaoT = gl.createVertexArray();
    this.vaoH = gl.createVertexArray();
    for (const [vao, div] of [[this.vaoT, 1], [this.vaoH, 0]]) {
      gl.bindVertexArray(vao);
      for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, div); }
    }
    gl.bindVertexArray(null);
  }

  // fn(i, set) fills one particle. set(origin, birth, vel, life, colA, drag, colB, grav, size, trail, kind, seed, extra)
  spawn(count, end, fn) {
    count = Math.min(Math.max(1, Math.round(count)), this.ring);
    if (this.head + count > this.ring) this.head = 0;
    const start = this.head; this.head = start + count;
    return this.write(start, count, end, fn);
  }

  // keep n places apart for stars that hang on for minutes (the clock in the sky); put() fills them, spawn() leaves them alone
  reserve(n) { this.ring = this.cap - n; if (this.head > this.ring) this.head = 0; this.groups = this.groups.filter((g) => g.start + g.count <= this.ring); }
  put(at, count, end, fn) { return this.write(this.ring + at, count, end, fn); }

  write(start, count, end, fn) {
    const stop = start + count, D = this.data;
    this.groups = this.groups.filter((g) => g.end > this.now && (g.start >= stop || g.start + g.count <= start));
    for (let i = 0; i < count; i++) {
      let o = (start + i) * FLOATS;
      fn(i, (org, birth, vel, life, cA, drag, cB, grav, size, trail, kind, seed, ex) => {
        D[o++] = org[0]; D[o++] = org[1]; D[o++] = org[2]; D[o++] = birth;
        D[o++] = vel[0]; D[o++] = vel[1]; D[o++] = vel[2]; D[o++] = life;
        D[o++] = cA[0]; D[o++] = cA[1]; D[o++] = cA[2]; D[o++] = drag;
        D[o++] = cB[0]; D[o++] = cB[1]; D[o++] = cB[2]; D[o++] = grav;
        D[o++] = size; D[o++] = trail; D[o++] = kind; D[o++] = seed;
        D[o++] = ex[0]; D[o++] = ex[1]; D[o++] = ex[2]; D[o++] = ex[3];
      });
    }
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, start * FLOATS * 4, D, start * FLOATS, count * FLOATS);
    const g = { start, count, end };
    this.groups.push(g);
    return g;
  }

  clear() { this.groups = []; this.head = 0; }

  draw(time, view) {
    this.now = time;
    const gl = this.gl, st = this.stage;
    this.groups = this.groups.filter((g) => g.end > time);
    if (!this.groups.length) return;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const set = (p) => p.use().f('uTime', time).f('uPx', st.h * 0.5 * view.sy).f('uFloor', view.floor ? 1 : 0)
      .f('uG', ...view.g).f('uC', view.cx, view.cy, view.zk, view.shift).f('uS', view.sx, view.sy)
      .f('uRes', st.w / 2, st.h / 2).f('uWind', ...(view.wind || [0, 0]));
    const point = (g) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      for (let i = 0; i < 6; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, FLOATS * 4, (g.start * FLOATS + i * 4) * 4);
    };
    set(this.pTrail).f('uSeg', this.SEG);
    gl.bindVertexArray(this.vaoT);
    for (const g of this.groups) if (!g.noTrail) { point(g); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (this.SEG + 1) * 2, g.count); }
    set(this.pHead);
    gl.bindVertexArray(this.vaoH);
    for (const g of this.groups) { point(g); gl.drawArrays(gl.POINTS, 0, g.count); }
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  }
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
