// Seen from above: wet paving at night, rope fuses, scraps of firecracker paper.
import { Stage, Particles, program, QUAD_VS, NOISE } from './gl.js';

const NL = 14, NS = 8, SCRAPS = 640;
export const U = 6;          // one world unit = 6 CSS pixels, so a ring always fits around a finger
export const RING = 10.6;
const BULB = [[1, 0.55, 0.2], [1, 0.12, 0.1], [0.12, 0.85, 0.22], [0.2, 0.45, 1], [1, 0.25, 0.5]];

const LIGHT = `
uniform vec4 uL[${NL}]; uniform vec4 uLC[${NL}]; uniform float uAmb;
vec3 light(vec2 p,float z,vec3 N,float w){
  vec3 V=vec3(0.,0.,1.), sum=vec3(0.);
  vec3 M=normalize(vec3(-.45,.62,.62)), Hm=normalize(M+V);
  sum+=vec3(.040,.058,.108)*uAmb*(max(dot(N,M),0.)*1.25+pow(max(dot(N,Hm),0.),mix(18.,160.,w))*mix(.35,1.1,w));
  for(int i=0;i<${NL};i++){ if(uLC[i].a<=0.) continue;
    vec3 L=vec3(uL[i].xy-p,uL[i].z-z); float d2=dot(L,L); vec3 D=L*inversesqrt(d2); float a=uL[i].w/(1.+d2*uLC[i].a);
    vec3 H=normalize(D+V);
    sum+=uLC[i].rgb*a*(max(dot(N,D),0.)+pow(max(dot(N,H),0.),mix(22.,340.,w))*mix(.55,5.5,w)); }
  return sum;
}`;

export class Ground {
  constructor(canvas, opts = {}) {
    this.stage = new Stage(canvas, opts);
    const gl = this.gl = this.stage.gl;
    this.parts = new Particles(this.stage, 16384);
    this.lights = []; this.puffs = []; this.shakes = []; this.shocks = []; this.rings = [];
    this.natal = !!opts.natal; this.amb = 1; this.burn = [0, 0, 1, 0]; this.flash = 0; this.kick = 0;

    // ---- the paving, drawn once per screen size: normal.xy, brightness, water ----
    this.pBake = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform vec2 uHalf; ${NOISE}
      const vec2 S=vec2(1.,1.7320508);
      vec4 hex(vec2 p){ vec4 c=floor(vec4(p,p-vec2(.5,1.))/S.xyxy)+.5; vec4 h=vec4(p-c.xy*S,p-(c.zw+.5)*S);
        return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5); }
      float hd(vec2 p){ p=abs(p); return max(dot(p,S*.5),p.x); }
      float water(vec2 p){ return smoothstep(.50,.61,fbm(p*.030+vec2(4.3,9.1))*.86+fbm(p*.11)*.16); }
      float H(vec2 p){
        vec4 h=hex(p/14.5); float e=.5-hd(h.xy); vec2 r=vec2(h21(h.zw+3.7),h21(h.zw*1.7+8.1))-.5;
        float edge=smoothstep(.0,.05,e+(vnoise(p*1.7)-.5)*.014);
        float z=dot(h.xy,r)*.95+r.x*.30+edge*1.15;
        z+=(fbm(p*.9)-.5)*.42+(fbm(p*3.4)-.5)*.17;
        float chip=smoothstep(.66,.74,vnoise(p*.55+20.))*smoothstep(.10,.02,e); return z-chip*.5;
      }
      void main(){
        vec2 p=(uv*2.-1.)*uHalf; float e=.16;
        float a=H(p),b=H(p+vec2(e,0.)),c=H(p+vec2(0.,e)); vec2 n=-(vec2(b,c)-a)/e*.62;
        vec4 h=hex(p/14.5); float ed=.5-hd(h.xy), gr=1.-smoothstep(.012,.05,ed);
        float w=max(water(p)*(1.-.35*smoothstep(.2,1.5,a-.7)),gr*.55);
        float id=h21(h.zw+1.3);
        float al=(.50+.34*id)*(.74+.5*fbm(p*.55))*(.86+.28*vnoise(p*7.))*(1.-gr*.62);
        o=vec4(n,al+step(.86,id)*4.,w); // +4 marks the red blocks
      }`);

    if (this.natal) { // where the snow lies: how much, and its soft bumps
      this.pDrift = program(gl, QUAD_VS, `#version 300 es
        precision highp float; in vec2 uv; out vec4 o; uniform vec2 uHalf; uniform sampler2D tG; ${NOISE}
        float S(vec2 p){ return fbm(p*.036+vec2(2.7,5.1))*.82+fbm(p*.13+3.)*.30+fbm(p*.62+11.)*.045; }
        float M(vec2 p,float gap){ return smoothstep(.535,.585,S(p)+gap*.10+(fbm(p*1.5+5.)-.5)*.034); }
        float B(vec2 p){ return vnoise(p*.10+20.)*2.6+vnoise(p*.24+31.)*.85+vnoise(p*.62+7.)*.16; }
        void main(){ vec2 p=(uv*2.-1.)*uHalf; vec4 g=texture(tG,uv); float e=.45, gap=clamp(1.-(g.b-step(3.,g.b)*4.)*2.3,0.,1.);
          float m=M(p,gap), b=B(p); vec2 n=-(vec2(M(p+vec2(e,0.),gap),M(p+vec2(0.,e),gap))-m)/e*.85-(vec2(B(p+vec2(e,0.)),B(p+vec2(0.,e)))-b)/e*.95; o=vec4(m,n,smoothstep(.50,.60,S(p+vec2(-1.1,1.3))+gap*.05)); } // a smooth blanket with a rounded edge; a = its shadow on the stones`);
      this.pFlake = program(gl, `#version 300 es
        layout(location=0) in vec4 a; uniform float uTime,uPx,uAmb; uniform vec2 uHalf,uCam; uniform vec4 uL[${NL}]; uniform vec4 uLC[${NL}]; out vec4 vC; flat out vec3 vR;
        void main(){ float q=fract(a.z+uTime*mix(.10,.20,a.w)), z=(1.-q)*62., w=1.-z*.0125; vec2 h=uHalf*1.25; // they fall away from us, down to the stones
          vec2 p=(fract(a.xy+vec2(uTime*.006,uTime*-.004))*2.-1.)*h+vec2(sin(uTime*(.6+a.w)+a.z*60.),cos(uTime*(.5+a.z)+a.w*60.))*1.6;
          vec3 l=vec3(.52,.58,.70)*mix(.35,1.,uAmb); for(int i=0;i<${NL};i++){ if(uLC[i].a<=0.) continue; vec2 e=uL[i].xy-p; l+=uLC[i].rgb*uL[i].w*.5/(1.+(dot(e,e)+z*z*.5)*uLC[i].a); } l=l/(1.+max(l.r,max(l.g,l.b))*.5)*1.3;
          float near=smoothstep(.5,1.,z/62.), px=uPx*mix(.5,.95,a.w)/w; gl_Position=vec4((p-uCam)/uHalf/w,0.,1.); gl_PointSize=max(px,2.);
          vC=vec4(l,smoothstep(0.,.1,q)*(1.-smoothstep(.93,1.,q))*mix(.95,.30,near)); vR=vec3(cos(a.w*9.+uTime*(a.w-.5)),sin(a.w*9.+uTime*(a.w-.5)),step(7.,px)*(1.-near)); }`, `#version 300 es
        precision highp float; in vec4 vC; flat in vec3 vR; out vec4 o;
        void main(){ vec2 d=gl_PointCoord*2.-1.; float r=length(d); if(r>1.) discard; float a=1.-smoothstep(.3,1.,r);
          if(vR.z>.35){ d=vec2(d.x*vR.x-d.y*vR.y,d.x*vR.y+d.y*vR.x); float w=abs(fract(atan(d.y,d.x)/1.0472+.5)-.5)*1.0472*r; float s=max((1.-smoothstep(.05,.16,w))*(1.-smoothstep(.7,1.,r)),(1.-smoothstep(.2,.42,r))*.9); a=mix(a,max(a*.3,s),smoothstep(.35,.8,vR.z)); }
          a*=vC.a; o=vec4(vC.rgb*a,a); }`);
      const F = new Float32Array(320 * 4).map(() => Math.random()); this.fbuf = gl.createBuffer(); this.fvao = gl.createVertexArray(); gl.bindVertexArray(this.fvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.fbuf); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null);
    }

    this.pGround = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tG; uniform vec2 uHalf,uCam; uniform float uTime,uZoom,uX; uniform vec4 uBurn; uniform vec4 uW; uniform sampler2D tN; uniform vec3 uR[10]; ${NOISE} ${LIGHT}
      const vec3 BC[5]=vec3[5](${BULB.map((b) => `vec3(${b.map((v) => v.toFixed(2)).join(',')})`).join(',')});
      vec3 bulbs(vec2 q){ vec3 s=vec3(0.); // party lights hanging above, seen in the water
        for(int i=0;i<3;i++){ float k=float(i); vec2 d=vec2(cos(.42+k*.5),sin(.42+k*.5)), n=vec2(-d.y,d.x); vec2 r=q-vec2(6.-k*13.,k*34.-30.);
          float x=dot(r,d), y=dot(r,n)+cos(x*.045)*4.; float c=(fract(x/13.)-.5)*13.; s+=(exp(-(c*c+y*y)*.55)+.10*exp(-(c*c+y*y)*.05))*(uX>.5?BC[int(mod(floor(x/13.)+k*2.,5.))]*1.15:vec3(1.,.55,.20)); }
        return s; }
      void main(){
        vec2 p=(uv*2.-1.)*uHalf*uZoom+uCam; vec4 g=texture(tG,p/uHalf*.5+.5);
        float red=step(3.,g.b), al=g.b-red*4., w=g.a;
        vec2 rp=vec2(vnoise(p*.5+uTime*.6)-.5,vnoise(p*.5-uTime*.5+9.)-.5)*.05+vec2(vnoise(p*1.7+uTime)-.5,vnoise(p*1.7-uTime+5.)-.5)*.03;
        vec2 dw=p-uW.xy; float rw=length(dw), front=exp(-pow((rw-uW.z)/5.,2.))*uW.w;
        vec2 n=mix(g.xy,g.xy*.05+rp,w)+dw/max(rw,.1)*front*.55;
        vec3 N=normalize(vec3(n,1.));
        vec3 base=mix(vec3(.34,.33,.335),vec3(.42,.17,.13),red)*al*mix(1.,.42,w);
        float bd=length(p-uBurn.xy), soot=uBurn.w*smoothstep(uBurn.z,uBurn.z*.18,bd*(.72+.6*fbm(vec2(atan(p.y-uBurn.y,p.x-uBurn.x)*3.5,bd*.12))));
        base*=1.-soot*.93;
        float sn=0.; vec3 fl=vec3(0.);
        if(uX>.5){ vec4 d=texture(tN,p/uHalf*.5+.5); sn=1.; float rag=(vnoise(p*.55)-.5)*3.4+(vnoise(p*1.9)-.5)*.8; // warm hands melt it, a bang blows it away
          for(int i=0;i<10;i++){ if(uR[i].z<=0.) continue; sn*=1.-uR[i].z*(1.-smoothstep(11.9,18.6,length(p-uR[i].xy)+rag)); }
          sn*=1.-min(1.,uBurn.w)*(1.-smoothstep(uBurn.z*1.05,uBurn.z*1.75,bd+rag*2.)); base*=1.-.5*d.a*sn*(1.-d.r); sn*=d.r;
          N=normalize(mix(N,normalize(vec3(d.gb,1.)),sn)); base=mix(base,vec3(.70,.74,.82)*(.94+.12*vnoise(p*3.1)),sn); vec2 gp=floor(p*5.); float gh=h21(gp); vec2 gf=fract(p*5.)-.5; fl=vec3(step(.975,gh)*sn*exp(-dot(gf,gf)*26.)*(.4+.6*sin(uTime*1.5+gh*900.))); w*=1.-sn; }
        vec3 lt=light(p,0.,N,w*(1.-soot)); vec3 c=base*lt*1.9+fl*lt*3.;
        float sh=w*(1.-soot);
        c+=sh*(vec3(.0035,.006,.014)+bulbs(p*.9+N.xy*46.)*.24*(.6+.4*uAmb))*uAmb;
        o=vec4(c,1.);
      }`);

    // ---- one fuse: rope in a circle that ends in a firecracker ----
    this.pRing = program(gl, `#version 300 es
      uniform vec4 uAt; uniform vec2 uHalf,uCam; uniform float uZoom; out vec2 q; out vec2 wp;
      void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q=c*24.; float s=sin(uAt.z),k=cos(uAt.z); wp=uAt.xy+vec2(q.x*k-q.y*s,q.x*s+q.y*k)*uAt.w;
        gl_Position=vec4((wp-uCam)/uHalf/uZoom,0.,1.); }`, `#version 300 es
      precision highp float; in vec2 q; in vec2 wp; out vec4 o; uniform vec4 uAt,uSt,uCol; uniform float uTime,uSeed,uX; ${NOISE} ${LIGHT}
      // uSt: burnt share, drawn share, dead, cracker visible
      vec2 rot(vec2 v){ float s=sin(uAt.z),k=cos(uAt.z); return vec2(v.x*k-v.y*s,v.x*s+v.y*k); }
      float ringR(float a){ return ${RING.toFixed(1)}+.26*sin(a*3.+uSeed)+.15*sin(a*7.-uSeed*2.); }
      void main(){
        float a=atan(q.x,q.y); a=a<0.?a+6.2831853:a; float u=a/6.2831853, r=length(q), R=ringR(a);
        float left=.955*(1.-uSt.x), have=step(u,.955*uSt.y), burnt=smoothstep(left-.002,left+.004,u);
        float hw=mix(.80,.42+.12*vnoise(vec2(a*14.,uSeed)),burnt), d=r-R; float rope=have*(1.-smoothstep(hw-.10,hw+.04,abs(d)));
        // the cracker, just outside the ring
        vec2 c=q-vec2(.9,R+6.2); float t=.20; c=vec2(c.x*cos(t)-c.y*sin(t),c.x*sin(t)+c.y*cos(t));
        float crk=uSt.w*(1.-smoothstep(1.84,1.98,abs(c.x)))*(1.-smoothstep(4.3,4.42,abs(c.y)));
        vec2 l0=vec2(-.35,1.3), sc=c-vec2(.9,-1.0);
        // soft shadows
        vec2 qs=q-vec2(.55,-.8); float rs=length(qs); float shade=have*exp(-pow((rs-R)/1.25,2.))*.55;
        shade=max(shade,uSt.w*.6*(1.-smoothstep(1.4,2.9,abs(sc.x)))*(1.-smoothstep(3.7,5.2,abs(sc.y))));
        float alpha=max(max(rope,crk),shade); if(alpha<.004) discard;
        vec3 col=vec3(0.), em=vec3(0.);
        if(rope>.004){
          float x=clamp(d/hw,-1.,1.); vec2 rd=normalize(q); float tw=sin(a*R*mix(2.5,1.25,uX)+d*3.4); vec2 tg=vec2(rd.y,-rd.x);
          vec3 N=normalize(vec3(rot(rd*x*1.1+tg*cos(a*R*2.5+d*3.4)*.55),sqrt(max(1.-x*x,.05))));
          vec3 b=mix(uCol.rgb*.85+.04,mix(vec3(.80,.70,.50),vec3(.90,.88,.86),uX),smoothstep(mix(-.2,.02,uX),mix(.45,.26,uX),tw)); // at Christmas the rope is a candy cane b*=.72+.28*smoothstep(-1.,-.3,tw);
          b=mix(b,vec3(.05,.045,.042)*(1.+vnoise(vec2(a*30.,d*4.))),burnt); b=mix(b,vec3(dot(b,vec3(.33)))*.42+b*.12,uSt.z);
          col=b*light(wp,1.,N,.05)*1.5+b*uCol.rgb*.10*uCol.a*(1.-burnt);
          float beh=(u-left)*66.; em=vec3(1.,.27,.05)*burnt*(1.-uSt.z)*exp(-beh*.42)*(.6+1.1*vnoise(vec2(a*26.,uTime*7.)))*step(.001,uSt.x)*2.6;
          em+=uCol.rgb*.55*uCol.a*(1.-burnt)*(1.-uSt.z);
        }
        if(crk>.004){
          float x=c.x/1.95; vec3 N=normalize(vec3(rot(vec2(x*1.05,0.)),sqrt(max(1.-x*x,.03))));
          float band=smoothstep(.0,.08,.55-abs(abs(c.y)-3.0)), star=1.-smoothstep(.62,.72,length(vec2(c.x,c.y))*(1.+.22*cos(atan(c.x,c.y)*5.)));
          vec3 b=mix(vec3(.62,.025,.02),vec3(.95,.56,.07),max(band,star)); b*=.9+.2*vnoise(c*vec2(9.,1.6)+uSeed);
          b=mix(b,vec3(dot(b,vec3(.3)))*.55+.02,uSt.z*.86);
          vec3 cc=b*light(wp,1.6,N,.22)*1.7; col=mix(col,cc,crk); em*=1.-crk; rope=max(rope,crk);
        }
        float s=max(rope,crk); o=vec4((col+em)*s,1.-(1.-s)*(1.-shade));
      }`);

    // ---- paper scraps ----
    this.pScrap = program(gl, `#version 300 es
      layout(location=0) in vec4 a; layout(location=1) in vec4 b; // x y z rot | flip w h shade
      uniform vec2 uHalf,uCam; uniform float uZoom,uShadow; out vec2 c; out vec2 wp; flat out vec3 F; flat out float sh; flat out float vz;
      void main(){ c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float k=cos(a.w),s=sin(a.w),f=cos(b.x);
        vec2 q=c*b.yz; q.x*=f*.94+.06; wp=a.xy+vec2(q.x*k-q.y*s,q.x*s+q.y*k); F=normalize(vec3(k*sin(b.x),s*sin(b.x),abs(f)+.12)); sh=b.w*(f<0.?-1.:1.); vz=a.z;
        vec2 at=wp+uShadow*(vec2(.22,-.34)+vec2(.25,-.35)*a.z); float w=1.-(uShadow>.5?0.:a.z)*.006;
        gl_Position=vec4((at-uCam)/uHalf/uZoom/w,0.,1.); }`, `#version 300 es
      precision highp float; in vec2 c; in vec2 wp; flat in vec3 F; flat in float sh; flat in float vz; out vec4 o; uniform float uShadow; ${NOISE} ${LIGHT}
      void main(){
        float e=max(abs(c.x)+(vnoise(c*3.+abs(sh)*70.)-.5)*.42,abs(c.y)+(vnoise(c.yx*4.+abs(sh)*90.)-.5)*.34); float al=1.-smoothstep(.80,.92,e); if(al<.01) discard;
        if(uShadow>.5){ o=vec4(0.,0.,0.,al*.5/(1.+vz*.12)); return; }
        float s=abs(sh); vec3 b=s>.93?vec3(.95,.58,.10):mix(vec3(.62,.022,.02),vec3(.86,.075,.05),fract(s*7.)); if(sh<0.) b=mix(b,vec3(.86,.66,.58),.68); // pale inside
        b*=.82+.3*vnoise(c*2.+s*40.); vec3 N=normalize(F+vec3(c*.16,0.));
        o=vec4(b*light(wp,vz+.2,N,.08)*1.7*al,al);
      }`);
    this.sd = new Float32Array(SCRAPS * 8); this.scr = [];
    this.sbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.sbuf); gl.bufferData(gl.ARRAY_BUFFER, this.sd.byteLength, gl.DYNAMIC_DRAW);
    this.svao = gl.createVertexArray(); gl.bindVertexArray(this.svao);
    for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);

    // ---- smoke, then everything together ----
    this.pSmoke = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform vec2 uHalf; uniform float uTime; uniform vec4 uP[${NS}]; uniform float uPA[${NS}]; ${NOISE} ${LIGHT}
      void main(){ vec2 p=(uv*2.-1.)*uHalf; float d=0.;
        for(int i=0;i<${NS};i++){ if(uPA[i]<=0.) continue; vec2 q=p-uP[i].xy; float r=uP[i].z; float n=fbm(q*(2.1/r)+uP[i].w*9.+uTime*.10), m=fbm(q*(5./r)-uP[i].w*5.-uTime*.14);
          d+=uPA[i]*exp(-dot(q,q)/(r*r)*2.)*smoothstep(.2,.8,n*.7+m*.36)*1.5; }
        d=min(d,.92); vec3 l=vec3(.012,.014,.02)*uAmb; for(int i=0;i<${NL};i++){ if(uLC[i].a<=0.) continue; vec2 q=uL[i].xy-p; l+=uLC[i].rgb*uL[i].w/(1.+(dot(q,q)+90.)*uLC[i].a); }
        o=vec4(l*d*.27,d*.72); }`);
    this.pComp = program(gl, QUAD_VS, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tS,tB,tA; uniform vec2 uHalf; uniform vec4 uW; uniform float uExp,uTime,uFlash,uVig; ${NOISE}
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        vec2 p=(uv*2.-1.)*uHalf, d=p-uW.xy; float r=length(d), k=exp(-pow((r-uW.z)/7.,2.))*uW.w; vec2 off=d/max(r,.1)*k*4.5/uHalf*.5;
        vec2 q=uv-off; vec3 c=vec3(texture(tS,q-off*.35).r,texture(tS,q).g,texture(tS,q+off*.35).b);
        vec4 a=texture(tA,q); c=c*(1.-a.a)+a.rgb; c+=texture(tB,q).rgb*.17;
        c=min(c,vec3(40.))*uExp+vec3(1.,.86,.66)*uFlash;
        vec2 v=uv-.5; c*=1.-dot(v,v)*uVig;
        c=pow(aces(c),vec3(1./2.2)); c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.022; o=vec4(c,1.);
      }`);
    this.view = { cx: 0, cy: 0, zk: 0.0062, shift: 0, sx: 1, sy: 1, g: [0, 0, -1], wind: [0, 0], floor: true };
    this.resize(true);
  }

  resize(force) {
    const st = this.stage; if (!st.resize(force) && !force) return;
    this.hw = st.cw / U / 2; this.hh = st.ch / U / 2;
    const gl = this.gl; this.baked?.free(); this.baked = st.target(st.w, st.h);
    st.into(this.baked); gl.disable(gl.BLEND); this.pBake.use().f('uHalf', this.hw, this.hh); st.quad();
    if (this.natal) { this.drift?.free(); this.drift = st.target(st.w / 2, st.h / 2); st.into(this.drift); this.pDrift.use().f('uHalf', this.hw, this.hh).tex('tG', 0, this.baked.tex); st.quad(); }
    if (!this.scr.length) this.litter(); else for (const s of this.scr) { s.x = Math.max(-this.hw, Math.min(this.hw, s.x)); s.y = Math.max(-this.hh, Math.min(this.hh, s.y)); }
  }
  fromClient(px, py) { return [(px - this.stage.cw / 2) / U, (this.stage.ch / 2 - py) / U]; }
  toClient(x, y) { return [this.stage.cw / 2 + x * U, this.stage.ch / 2 - y * U]; }

  litter() { // what is left of the last string of crackers
    const n = Math.min(300, Math.round(this.hw * this.hh * 0.085)), R = Math.random;
    this.scr = [];
    for (let i = 0; i < n; i++) { // in drifts, not evenly
      const c = i % 5, a = R() * 6.283, d = Math.pow(R(), 0.8) * (c ? 26 : 70), cx = [0, -0.7, 0.75, -0.35, 0.5][c] * this.hw, cy = [0, 0.62, 0.2, -0.75, -0.45][c] * this.hh;
      this.scrap(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }
  }
  scrap(x, y, v) {
    const R = Math.random, s = { x, y, z: 0, vx: 0, vy: 0, vz: 0, r: R() * 6.283, vr: 0, f: (R() - 0.5) * 0.7 + (R() < 0.4 ? 3.14 : 0), vf: 0, w: 0.5 + R() * 0.65, h: 0.32 + R() * 0.45, c: R(), on: false };
    if (v) { Object.assign(s, { vx: v[0], vy: v[1], vz: v[2], vr: (R() - 0.5) * 22, vf: (R() - 0.5) * 26, on: true, z: 1 }); }
    if (this.scr.length >= SCRAPS) this.scr.shift(); this.scr.push(s);
  }
  push(x, y, power, reach) { // a blast of air
    for (const s of this.scr) {
      const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy) || 0.1; if (d > reach) continue;
      const k = power * Math.pow(1 - d / reach, 1.4) * (0.5 + Math.random() * 0.9), a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.7;
      s.vx += Math.cos(a) * k; s.vy += Math.sin(a) * k; s.vz += k * (0.25 + Math.random() * 0.55); s.vr += (Math.random() - 0.5) * k * 0.8; s.vf += (Math.random() - 0.5) * k; s.on = true;
    }
  }
  move(dt) {
    for (const s of this.scr) {
      if (!s.on) continue;
      const air = s.z > 0.02, k = Math.exp(-(air ? 1.9 : 9) * dt);
      s.vz -= 42 * dt; s.vz *= Math.exp(-(air ? 1.6 : 0) * dt); s.vx *= k; s.vy *= k; s.vr *= k; s.vf *= k;
      if (air) { s.vx += Math.sin(s.f * 2 + s.c * 9) * 7 * dt; s.vy += Math.cos(s.f * 2 + s.c * 5) * 7 * dt; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.r += s.vr * dt; s.f += s.vf * dt;
      if (s.z <= 0) { s.z = 0; s.vz = s.vz < -6 ? -s.vz * 0.22 : 0; s.vf *= 0.4; const flat = Math.round(s.f / Math.PI) * Math.PI + Math.sin(s.c * 60) * 0.3; s.f += (flat - s.f) * Math.min(1, dt * 9);
        if (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vz) < 0.15 && Math.abs(flat - s.f) < 0.03) s.on = false; }
    }
  }

  light(x, y, z, color, power, birth, tau, fall = 0.012) { this.lights.push({ x, y, z, color, power, birth, tau, fall }); if (this.lights.length > 90) this.lights.splice(0, 20); }
  smoke(x, y, r, amount, birth, life = 3) { this.puffs.push({ x, y, r, amount, birth, life, seed: Math.random() * 7 }); if (this.puffs.length > 40) this.puffs.splice(0, 10); }
  shake(power, birth) { this.shakes.push({ power, birth }); if (this.shakes.length > 12) this.shakes.shift(); }
  shock(x, y, power, birth) { this.shocks.push({ x, y, power, birth }); if (this.shocks.length > 4) this.shocks.shift(); }

  // rings: [{x,y,rot,scale,burnt,drawn,dead,cracker,col,glow,seed}], still: lights that are on right now
  render(t, dt, rings = [], still = [], { exposure = 1.35 } = {}) {
    const st = this.stage, gl = this.gl, v = this.view, H = [this.hw, this.hh];
    this.move(Math.min(dt, 0.05));
    let sx = 0, sy = 0;
    for (const s of this.shakes) { const a = t - s.birth; if (a > 0 && a < 1.6) { const e = s.power * Math.exp(-a * 4.6); sx += Math.sin(a * 63) * e; sy += Math.cos(a * 55 + 1) * e; } }
    const zoom = 1 - this.kick; v.cx = sx; v.cy = sy; v.sx = 1 / this.hw / zoom; v.sy = 1 / this.hh / zoom;

    const live = still.map((l) => [l.power, l]);
    for (const l of this.lights) { const a = t - l.birth; if (a < 0 || a > l.tau * 8) continue; const p = l.power * Math.exp(-a / l.tau); if (p > 0.004) live.push([p, l]); }
    live.sort((a, b) => b[0] - a[0]);
    const L = new Float32Array(NL * 4), LC = new Float32Array(NL * 4);
    live.slice(0, NL).forEach(([p, l], i) => { L.set([l.x, l.y, l.z, p], i * 4); LC.set([...l.color, l.fall || 0.012], i * 4); });
    const W = [0, 0, 0, 0]; for (const s of this.shocks) { const a = t - s.birth; if (a >= 0 && a < 1.1) { W[0] = s.x; W[1] = s.y; W[2] = 6 + a * 165 * (1 - a * 0.22); W[3] = s.power * Math.exp(-a * 3.1); } }
    const base = (p) => p.use().f('uHalf', ...H).f('uTime', t).f('uCam', sx, sy).f('uZoom', zoom).f('uAmb', this.amb).v4('uL', L).v4('uLC', LC);

    st.into(st.scene); gl.disable(gl.BLEND);
    base(this.pGround).tex('tG', 0, this.baked.tex).f('uBurn', ...this.burn).f('uW', ...W).f('uX', this.natal ? 1 : 0).tex('tN', 1, (this.drift || this.baked).tex);
    if (this.natal) { const R3 = new Float32Array(30); rings.slice(0, 10).forEach((r, i) => R3.set([r.x, r.y, Math.min(1, r.warm ?? 0)], i * 3)); gl.uniform3fv(this.pGround.loc('uR'), R3); }
    st.quad();

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const n = Math.min(SCRAPS, this.scr.length), D = this.sd;
    this.scr.forEach((s, i) => { if (i < n) { const o = i * 8; D[o] = s.x; D[o + 1] = s.y; D[o + 2] = s.z; D[o + 3] = s.r; D[o + 4] = s.f; D[o + 5] = s.w; D[o + 6] = s.h; D[o + 7] = s.c; } });
    const paper = () => { base(this.pScrap); gl.bindVertexArray(this.svao); this.pScrap.f('uShadow', 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); this.pScrap.f('uShadow', 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.sbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 8); paper(); }

    if (rings.length) {
      base(this.pRing).f('uX', this.natal ? 1 : 0); gl.bindVertexArray(st.vao);
      for (const r of rings) { if (r.drawn <= 0) continue; this.pRing.f('uAt', r.x, r.y, r.rot, r.scale ?? 1).f('uSt', r.burnt, r.drawn, r.dead, r.cracker).f('uCol', ...r.col, r.glow).f('uSeed', r.seed); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    this.parts.draw(t, v);
    st.bloom(0.86);

    const P = new Float32Array(NS * 4), PA = new Float32Array(NS);
    this.puffs = this.puffs.filter((p) => t - p.birth < p.life * 3);
    this.puffs.map((p) => [p, t - p.birth]).filter(([, a]) => a > 0).map(([p, a]) => [p, a, p.amount * Math.min(1, a / 0.16) * Math.exp(-a / p.life)]).sort((a, b) => b[2] - a[2]).slice(0, NS)
      .forEach(([p, a, d], i) => { P.set([p.x + a * 1.6, p.y + a * 0.9, p.r * (0.55 + 0.75 * (1 - Math.exp(-a * 1.7)) + a * 0.07), p.seed], i * 4); PA[i] = d; });
    st.into(st.quarter); base(this.pSmoke).v4('uP', P); gl.uniform1fv(this.pSmoke.loc('uPA'), PA); st.quad();

    st.into(null);
    this.pComp.use().tex('tS', 0, st.scene.tex).tex('tB', 1, st.mips[0].tex).tex('tA', 2, st.quarter.tex).f('uHalf', ...H).f('uW', ...W).f('uExp', exposure).f('uTime', t).f('uFlash', this.flash).f('uVig', 0.85 + (1 - this.amb) * 0.5);
    st.quad();
    if (this.natal) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.pFlake.use().f('uHalf', ...H).f('uCam', sx, sy).f('uTime', t).f('uAmb', Math.min(1, this.amb)).f('uPx', st.h / this.hh / 2).v4('uL', L).v4('uLC', LC);
      gl.bindVertexArray(this.fvao); gl.drawArrays(gl.POINTS, 0, Math.min(320, Math.round(110 + this.hw * this.hh * 0.045))); gl.bindVertexArray(null); gl.disable(gl.BLEND);
    }
  }
}
