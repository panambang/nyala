// The night: sky, smoke, city, water, pier, and the camera.
import { Stage, Particles, program, QUAD_VS, NOISE } from './gl.js';
import { drawCity, drawPier, SPARKLER } from './paint.js';
import { Natal } from './natal.js';

const NL = 6, NS = 12;
const FRAME = `uniform vec2 uRes; uniform float uTime,uHor,uAsp; uniform vec4 uL[${NL}]; uniform vec4 uLC[${NL}];`;

export class Sky {
  constructor(canvas, opts = {}) {
    this.stage = new Stage(canvas, opts);
    const gl = this.gl = this.stage.gl;
    this.hor = 0.24;          // where the water starts, share of the height
    this.lights = [];
    this.puffs = [];
    this.shakes = [];
    this.city = this.pier = null;
    this.dim = 1;
    this.parts = new Particles(this.stage, 16384);

    this.pAtmos = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; ${FRAME} ${NOISE}
      uniform vec4 uP[${NS}]; uniform float uPA[${NS}];
      void main(){
        vec2 p=vec2((uv.x-.5)*uAsp,uv.y);
        float d=0.;
        for(int i=0;i<${NS};i++){ if(uPA[i]<=0.) continue; vec2 q=p-uP[i].xy; float r=uP[i].z;
          float n=fbm(q*(1.7/r)+uP[i].w*9.+vec2(uTime*.05,-uTime*.03));
          float n2=fbm(q*(4.2/r)-uP[i].w*5.+vec2(-uTime*.04,uTime*.05));
          d+=uPA[i]*exp(-dot(q,q)/(r*r)*2.1)*smoothstep(.22,.82,n*.72+n2*.34)*1.5; }
        d=min(d,1.1);
        vec3 lit=vec3(.020,.018,.020), glow=vec3(0.);
        for(int i=0;i<${NL};i++){ vec2 q=p-uL[i].xy; float r=dot(q,q); float a=uL[i].w;
          lit+=uLC[i].rgb*a/(1.+r*26.)*.95; glow+=uLC[i].rgb*a*(.045/(1.+r*9.)+.05*exp(-r*60.)); }
        o=vec4(lit*d*.5+glow,d*.42);
      }`);

    this.pComp = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; ${FRAME} ${NOISE}
      uniform sampler2D tS,tB,tB2,tA,tC,tP; uniform float uBloom,uExp,uDim,uCityH,uPierH,uHalf,uStars,uX; uniform vec2 uCam; uniform vec4 uMoon,uZ,uZr; uniform sampler2D tZ;
      vec3 sky(vec2 q){
        float h=clamp((q.y-uHor)/(1.-uHor),0.,1.);
        vec3 c=mix(vec3(.075,.036,.026),vec3(.017,.018,.031),smoothstep(0.,.20,h));
        c=mix(c,vec3(.0038,.0068,.0155),smoothstep(.14,.85,h));
        vec2 sp=vec2((q.x-.5)*uAsp,q.y)*78.; vec2 id=floor(sp); float r=h21(id);
        if(r>.962){ vec2 f=fract(sp)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.6;
          float tw=.6+.4*sin(uTime*(1.+r*3.)+r*900.);
          c+=uStars*vec3(.85,.92,1.)*exp(-dot(f,f)*70.)*tw*smoothstep(.2,.6,h)*(r-.962)*(r-.962)*560.; }
        if(uMoon.w>0.){ vec2 m=vec2((q.x-.5)*uAsp,q.y)-uMoon.xy; float d=length(m)/uMoon.z; // the moon, with its grey seas
          if(d<1.02){ vec2 k=m/uMoon.z; float sea=smoothstep(.42,.70,fbm(k*1.6+vec2(3.1,7.7))); c=mix(c,mix(vec3(1.,.92,.78),vec3(.62,.60,.62),sea*.8)*(.86+.14*vnoise(k*9.))*(1.-.30*d*d)*uMoon.w,(1.-smoothstep(.965,1.01,d))*smoothstep(0.,.045,uMoon.w)); }
          c+=vec3(.55,.50,.46)*uMoon.w*(.10*exp(-max(d-1.,0.)*2.6)+.035*exp(-max(d-1.,0.)*.55))*step(1.,d+.02); }
        return c;
      }
      vec3 above(vec2 q){
        vec3 c=sky(q); vec4 a=texture(tA,q); c=c*(1.-a.a)+a.rgb;
        if(uZ.z>0.){ vec2 e=vec2((q.x-.5)*uAsp,q.y)-uZ.xy; e=vec2(e.x*uZr.x+e.y*uZr.y,-e.x*uZr.y+e.y*uZr.x)/uZ.zw; // Santa
          if(abs(e.x)<1.&&abs(e.y)<1.){ vec2 k=e*.5+.5; vec4 z=texture(tZ,vec2(k.x,(uZr.w-1.-uZr.z+clamp(k.y,.012,.988))/uZr.w)); if(z.a>.004){
            vec3 li=vec3(.20,.22,.29); for(int i=0;i<${NL};i++){ vec2 d=vec2((q.x-.5)*uAsp,q.y)-uL[i].xy; li+=uLC[i].rgb*uL[i].w*.42/(1.+dot(d,d)*18.); }
            c=mix(c,z.rgb*z.rgb*li,z.a); } } }
        float y=(q.y-uHor)*100.;
        if(y<uCityH&&y>-.5){
          float x=(q.x-.5)*uAsp*100.+uCam.x*.35;
          vec3 m=texture(tC,vec2(x/(2.*uHalf)+.5,max(y,0.05)/uCityH)).rgb;
          vec3 lit=vec3(0.); for(int i=0;i<${NL};i++){ vec2 d=vec2((q.x-.5)*uAsp,q.y)-uL[i].xy; lit+=uLC[i].rgb*uL[i].w/(1.+dot(d,d)*5.); }
          vec3 haze=sky(vec2(q.x,uHor+.02));
          c=mix(c,haze*.50+lit*.030,m.r*.9);
          c=mix(c,haze*mix(.16,.07,smoothstep(0.,9.,y))+vec3(.0012,.0016,.003)+lit*.016,m.g);
          if(uX>.5){ vec2 up=texture(tC,vec2(x/(2.*uHalf)+.5,max(y+.42,.05)/uCityH)).rg; float cap=clamp(m.g-up.y,0.,1.)*.9+clamp(m.r-up.x,0.,1.)*(1.-m.g)*.35; c=mix(c,vec3(.075,.092,.135)+lit*.16,cap*.8); } // snow on the roofs
          float idh=h21(floor(vec2(x*.9,y*1.4)));
          vec3 wc=mix(vec3(1.,.66,.32),vec3(.72,.86,1.),step(.78,idh));
          c+=wc*m.b*m.b*(.22+.75*idh*idh)*(.93+.07*sin(uTime*2.+idh*80.));
        }
        c+=texture(tS,q).rgb+texture(tB,q).rgb*uBloom;
        return c;
      }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        vec3 c;
        if(uv.y>uHor) c=above(uv);
        else {
          float d=(uHor-uv.y)/uHor, z=1./(d*1.15+.035);
          vec2 w=vec2((uv.x-.5)*uAsp*z*4.6,z*2.4);
          float n1=vnoise(w*vec2(1.1,3.2)+vec2(uTime*.35,uTime*.9))-.5, n2=vnoise(w*vec2(2.7,8.)-vec2(uTime*.5,-uTime*1.5))-.5,
                n3=vnoise(w*vec2(7.,19.)+vec2(uTime*.7,uTime*2.1))-.5;
          vec2 off=vec2((n1*.5+n2*.35)*.045,(n1*.55+n2*.5+n3*.3)*.12)*(.10+d*.95);
          vec2 r=vec2(uv.x+off.x,uHor+pow(d,1.28)*.72+off.y*1.5);
          r.y=max(r.y,uHor+.002);
          c=above(r)*.66;
          vec3 s=vec3(0.); float jit=h21(gl_FragCoord.xy);
          for(int i=0;i<6;i++){ float k=(float(i)+jit)/6.; vec2 q=r+vec2(off.x*.8*(k-.5),(k-.25)*(.05+d*.30)); s+=(texture(tB,q).rgb*.8+texture(tS,q).rgb*.5)*(1.-k*.75); }
          c+=s*.17*uBloom*(1.1+1.3*n2);
          float fr=mix(.92,.46,smoothstep(0.,.9,d));
          float glint=smoothstep(.17,.42,n2*.8+n3*.7);
          vec3 lit=vec3(0.); for(int i=0;i<${NL};i++){ float dx=(uv.x-.5)*uAsp-uL[i].x; lit+=uLC[i].rgb*uL[i].w/(1.+dx*dx*16.); }
          c=c*fr+vec3(.0045,.0075,.012)+lit*glint*.085*(.25+d);
          c*=1.-.5*exp(-d*60.)*.6;
        }
        // pier and friends, lit on the edges that face the light
        float py=uv.y*100.;
        if(py<uPierH){
          float x=(uv.x-.5)*uAsp*100.+uCam.x*-.5; vec2 pu=vec2(x/(2.*uHalf)+.5,py/uPierH);
          vec4 pt=texture(tP,pu); float m=pt.a;
          if(m>.003){
            vec3 rim=vec3(0.), amb=vec3(0.);
            vec2 me=vec2((uv.x-.5)*uAsp,uv.y);
            for(int i=0;i<${NL};i++){ if(uL[i].w<=.001) continue; vec2 d=normalize(uL[i].xy-me+vec2(1e-4));
              vec2 e=d*vec2(1./(2.*uHalf),1./uPierH);
              float a=(m-texture(tP,pu+e*.24).a)+.6*(m-texture(tP,pu+e*.62).a);
              rim+=uLC[i].rgb*uL[i].w*max(a,0.); amb+=uLC[i].rgb*uL[i].w; }
            vec3 body=vec3(.0035,.0042,.0065)+amb*.0022;
            if(uX>.5){ float fold=.75+.5*vnoise(vec2(x*2.3,py*2.9)); body=mix(body,(vec3(.052,.064,.098)+amb*.055)*fold,pt.r); body=mix(body,(vec3(.10,.0045,.006)+amb*vec3(.075,.006,.006))*fold,pt.g); }
            c=mix(c,body+rim*.46,m);
          }
        }
        if(uv.y<=uHor) c+=texture(tS,uv).rgb+texture(tB,uv).rgb*uBloom*.6; // sparks in front of the water
        c=min(c,vec3(40.))*uExp*uDim;
        vec2 v=uv-.5; c*=1.-dot(v,v)*.55;
        c=aces(c); c=pow(c,vec3(1./2.2));
        c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.020;
        o=vec4(c,1.);
      }`);
    this.natal = null;
    this.view = { cx: 0, cy: 1.2, zk: 1 / 120, shift: 0, sx: 1, sy: 1 / 50, g: [0, -1, 0], wind: [0.55, 0.05] };
    this.resize(true);
  }

  resize(force) {
    const st = this.stage;
    if (!st.resize(force) && !force) return;
    this.asp = st.w / st.h;
    this.unitsW = 100 * this.asp;
    const half = this.unitsW / 2 + 4;
    this.half = half;
    this.paint(); // the silhouettes' width is capped below; they are soft anyway
  }

  // Christmas on or off
  season(on) { if (!!this.natal === on) return; this.natal = on ? (this.kept ||= new Natal(this)) : null; this.paint(); }

  paint() {
    const [n, k] = this.deret || [1, 0]; this.off = n > 1 ? (k - (n - 1) / 2) * this.unitsW : null; this.siapa = n > 1 ? [[1, 4], [2, 3], [4, 5], [1, 2, 3], [3, 5], [1, 2, 4]][k % 6] : null; // phone k of n in a row
    const st = this.stage, half = this.half, snow = !!this.natal;
    const w = Math.min(2048, Math.round(st.w * (half * 2) / this.unitsW));
    const per = w / (half * 2);
    this.cityH = 21; this.pierH = 17;
    this.city = st.canvasTexture(drawCity(w, Math.round(this.cityH * per), half, this.cityH, snow, this.off), this.city);
    this.pier = st.canvasTexture(drawPier(w, Math.round(this.pierH * per), half, this.pierH, snow, this.siapa), this.pier);
    this.sparkler = SPARKLER;
  }

  // a flash that lights smoke, water, city and people
  light(x, y, color, power, birth, tau = 0.45) {
    this.lights.push({ x, y, color, power, birth, tau });
    if (this.lights.length > 80) this.lights.splice(0, 20);
  }
  smoke(x, y, r, amount, birth) {
    this.puffs.push({ x, y, r, amount, birth, seed: Math.abs(Math.sin(x * 12.9 + y * 78.2 + birth)) });
    if (this.puffs.length > 60) this.puffs.splice(0, 20);
  }
  shake(power, birth) { this.shakes.push({ power, birth }); if (this.shakes.length > 20) this.shakes.shift(); }
  clear() { this.lights = []; this.puffs = []; this.shakes = []; this.parts.clear(); }

  // world units (x centre 0, y above water) to 0..1 screen
  toUV(x, y) { return [x / this.unitsW + 0.5, this.hor + (y - this.view.cy) / 100]; }
  fromClient(px, py) { const s = this.stage; return [(px / s.cw - 0.5) * this.unitsW, (1 - py / s.ch - this.hor) * 100 + this.view.cy]; }

  render(t, { stars = 1, exposure = 1.25 } = {}) {
    const st = this.stage, gl = this.gl, v = this.view, nat = this.natal;
    let sx = 0, sy = 0;
    for (const s of this.shakes) { const a = t - s.birth; if (a > 0 && a < 1.2) { const e = s.power * Math.exp(-a * 5.5); sx += Math.sin(a * 61) * e; sy += Math.cos(a * 53) * e; } }
    v.cx = Math.sin(t * 0.13) * 0.7 + sx; v.cy = 1.2 + sy;
    v.sx = 2 / this.unitsW; v.sy = 1 / 50; v.shift = 2 * this.hor - 1;

    // strongest lights right now
    const L = new Float32Array(NL * 4), LC = new Float32Array(NL * 4);
    const live = [];
    for (const l of this.lights) {
      const a = t - l.birth; if (a < 0 || a > l.tau * 7) continue;
      const p = l.power * Math.exp(-a / l.tau) * Math.min(1, a / 0.02 + 0.3);
      if (p > 0.004) live.push([p, l]);
    }
    live.sort((a, b) => b[0] - a[0]);
    live.slice(0, NL).forEach(([p, l], i) => {
      const [ux, uy] = this.toUV(l.x, l.y);
      L.set([(ux - 0.5) * this.asp, uy, 0, p], i * 4); LC.set([...l.color, 1], i * 4);
    });
    const P = new Float32Array(NS * 4), PA = new Float32Array(NS);
    const pl = this.puffs.map((p) => [p, t - p.birth]).filter(([, a]) => a > 0 && a < 16)
      .map(([p, a]) => [p, a, p.amount * Math.min(1, a / 0.9) * Math.exp(-a / 5.5)]).sort((a, b) => b[2] - a[2]).slice(0, NS);
    pl.forEach(([p, a, d], i) => {
      const [ux, uy] = this.toUV(p.x + a * 0.75, p.y + a * 0.12 - Math.min(a, 3) * 0.5);
      P.set([(ux - 0.5) * this.asp, uy, (p.r * (0.75 + 0.5 * (1 - Math.exp(-a / 3)) + a * 0.03)) / 100, p.seed], i * 4); PA[i] = d;
    });

    st.into(st.scene); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (nat) { nat.update(t); nat.glow(t); }
    this.parts.draw(t, v); this.percik?.gambar(t, v);
    st.bloom(0.86);

    const frame = (p) => p.use().f('uRes', st.w, st.h).f('uTime', t).f('uHor', this.hor).f('uAsp', this.asp).v4('uL', L).v4('uLC', LC);
    st.into(st.quarter);
    frame(this.pAtmos).v4('uP', P); gl.uniform1fv(this.pAtmos.loc('uPA'), PA);
    st.quad();

    st.into(null);
    frame(this.pComp).tex('tS', 0, st.scene.tex).tex('tB', 1, st.mips[0].tex).tex('tA', 2, st.quarter.tex)
      .tex('tC', 3, this.city).tex('tP', 4, this.pier).f('uBloom', 0.2).f('uExp', exposure).f('uDim', this.dim)
      .f('uCityH', this.cityH).f('uPierH', this.pierH).f('uHalf', this.half).f('uStars', stars).f('uCam', v.cx, v.cy);
    if (nat) nat.uniforms(this.pComp); else this.pComp.f('uX', 0).f('uMoon', 0, 0, 1, 0).f('uZ', 0, 0, 0, 1).tex('tZ', 5, this.pier);
    st.quad();
    nat?.snow(t, L, LC);
    this.tulisCap();
  }
  tulisCap() {
    const st = this.stage, gl = this.gl; if (this.label) { const [tex, w] = this.label, l = Math.min(0.62, w / st.w); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.pCap.use().tex('t', 0, tex).f('uB', 0.5 - l / 2, 0.0115, l, (l * st.w * 0.1) / st.h); gl.bindVertexArray(st.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); }
  }

  // a small line of words at the very bottom, for videos
  cap(teks) {
    if (!teks) { this.label = null; return; } const gl = this.gl, c = document.createElement('canvas'), p = c.getContext('2d'); c.width = 640; c.height = 64; p.font = '700 34px Barlow,sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = 'rgb(255 242 210/.62)'; p.fillText(teks, 320, 34);
    this.pCap ||= program(gl, `#version 300 es
      uniform vec4 uB; out vec2 k; void main(){ k=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4((uB.xy+k*uB.zw)*2.-1.,0.,1.); }`, `#version 300 es
      precision highp float; in vec2 k; out vec4 o; uniform sampler2D t; void main(){ vec4 c=texture(t,k); o=vec4(c.rgb*c.a,c.a); }`);
    this.label = [this.stage.canvasTexture(c, this.label?.[0]), 0.62 * Math.min(this.stage.w, this.stage.h * 0.85)];
  }
}
