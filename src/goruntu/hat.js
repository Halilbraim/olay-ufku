// Görüntü hattı: HDR sahne -> ışıma (bloom) -> bükülme, renk, tonlama -> ekran
import * as THREE from 'three';

const VS = `in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const BAS = `precision highp float; precision highp sampler2D; in vec2 v; out vec4 o;\n`;
const ucgen = new THREE.BufferGeometry();
ucgen.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
ucgen.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);

export class Gecis {
  constructor(fs, uniforms, ek = {}) {
    this.u = uniforms;
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: BAS + fs, uniforms, depthTest: false, depthWrite: false, ...ek });
    this.sahne = new THREE.Scene();
    this.mesh = new THREE.Mesh(ucgen, this.mat);
    this.mesh.frustumCulled = false;
    this.sahne.add(this.mesh);
    this.kam = new THREE.Camera();
  }
  ciz(r, hedef, yuz) { r.setRenderTarget(hedef, yuz); r.render(this.sahne, this.kam); }
}

const rt = (w, h, ek) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...ek });

const N = 6;

export class Hat {
  constructor(r) {
    this.r = r;
    this.soklar = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0));
    this.asagi = new Gecis(`uniform sampler2D t; uniform vec2 p; uniform float ilk;
      vec3 s(vec2 k){ return min(texture(t,v+k*p).rgb,vec3(60.)); }
      float w(vec3 c){ return ilk>.5 ? 1./(1.+max(c.r,max(c.g,c.b))) : 1.; }
      void main(){
        vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2));
        vec3 j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1));
        vec3 g0=(j+k+l+m)*.25,g1=(a+b+d+e)*.25,g2=(b+c+e+f)*.25,g3=(d+e+g+h)*.25,g4=(e+f+h+i)*.25;
        float w0=.5*w(g0),w1=.125*w(g1),w2=.125*w(g2),w3=.125*w(g3),w4=.125*w(g4);
        o=vec4((g0*w0+g1*w1+g2*w2+g3*w3+g4*w4)/(w0+w1+w2+w3+w4),1.);
      }`, { t: { value: null }, p: { value: new THREE.Vector2() }, ilk: { value: 0 } });
    this.yukari = new Gecis(`uniform sampler2D t; uniform vec2 p; uniform float k;
      void main(){ vec3 c=texture(t,v).rgb*4.;
        c+=(texture(t,v+vec2(p.x,0.)).rgb+texture(t,v-vec2(p.x,0.)).rgb+texture(t,v+vec2(0.,p.y)).rgb+texture(t,v-vec2(0.,p.y)).rgb)*2.;
        c+=texture(t,v+p).rgb+texture(t,v-p).rgb+texture(t,v+vec2(p.x,-p.y)).rgb+texture(t,v+vec2(-p.x,p.y)).rgb;
        o=vec4(c/16.*k,1.); }`, { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 1 } },
      { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
    this.son = new Gecis(`
      uniform sampler2D tS,tB; uniform float uT,uAs,uBulanik,uIsima,uPoz,uHasar,uYavas,uKarar,uBeyaz,uGren,uGri;
      uniform vec4 uSok[6]; uniform vec4 uMercek; uniform vec3 uGolge,uParlak;
      const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);
      const mat3 O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
      vec3 aces(vec3 c){ c=I*c; vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081; return clamp(O*(a/b),0.,1.); }
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){
        vec2 u=v; float kara=0.; vec3 halka=vec3(0.);
        vec2 as=vec2(uAs,1.);
        for(int i=0;i<6;i++){ vec4 s=uSok[i]; if(s.w<=0.) continue;
          vec2 d=(u-s.xy)*as; float r=length(d); float g=1.-abs(r-s.z)/(.03+s.z*.28);
          if(g>0.) u-=d/as/max(r,.001)*g*g*s.w; }
        if(uMercek.w>0.){ // tekillik bombası: Einstein halkası kadar bükülme
          vec2 d=(u-uMercek.xy)*as; float r=length(d),E=uMercek.z; float k=E*E/max(r*r,1e-5);
          float gz=smoothstep(E*7.,E*1.5,r)*uMercek.w;
          u=uMercek.xy+d*(1.-k*gz)/as; kara=smoothstep(E*.62,E*.56,r)*uMercek.w;
          halka=vec3(1.,.72,.38)*(exp(-abs(r-E*.68)/(E*.05))*3.+exp(-abs(r-E)/(E*.3))*.5)*uMercek.w;
        }
        vec2 m=u-.5; float r2=dot(m*as,m*as);
        vec3 c=vec3(0.),ws=vec3(0.); float ca=.0035+uHasar*.02+uYavas*.012;
        float bl=uBulanik*(.02+r2*.35)+ca*r2*4.; float jit=h(gl_FragCoord.xy+fract(uT)*61.)*.166;
        for(int i=0;i<6;i++){ float t=(float(i)/6.+jit); vec3 w=max(vec3(0.),1.-abs(t*2.-vec3(0.,1.,2.)));w+=.25*uBulanik;
          c+=min(texture(tS,u-m*bl*t).rgb,vec3(80.))*w; ws+=w; }
        c/=ws;
        c+=texture(tB,u).rgb*uIsima;
        c=c*(1.-kara)+halka;
        // zaman genleşmesi: merkez maviye, kenar kızıla kayar
        float lum=dot(c,vec3(.2126,.7152,.0722));
        c=mix(c,mix(vec3(lum),c,.55)*mix(vec3(.72,.95,1.35),vec3(1.35,.8,.62),smoothstep(.02,.45,r2)),uYavas*.85);
        c=mix(c,vec3(lum)*vec3(1.,.96,.92),uGri);
        c*=uPoz;
        c*=mix(uGolge,uParlak,smoothstep(0.,.7,lum));
        c*=1.-smoothstep(.12,.95,r2)*.72;
        c+=vec3(1.4,.06,.04)*uHasar*smoothstep(.08,.55,r2)*(.8+.2*sin(uT*30.));
        c=aces(c*1.35);
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(h(gl_FragCoord.xy+fract(uT*1.7)*97.)-.5)*uGren;
        c=mix(c,vec3(1.),uBeyaz)*(1.-uKarar);
        o=vec4(c,1.);
      }`, {
      tS: { value: null }, tB: { value: null }, uT: { value: 0 }, uAs: { value: 1 }, uBulanik: { value: 0 }, uIsima: { value: 0.11 }, uPoz: { value: 1 },
      uHasar: { value: 0 }, uYavas: { value: 0 }, uKarar: { value: 0 }, uBeyaz: { value: 0 }, uGren: { value: 0.028 }, uGri: { value: 0 },
      uSok: { value: this.soklar }, uMercek: { value: new THREE.Vector4() }, uGolge: { value: new THREE.Vector3(1, 1, 1) }, uParlak: { value: new THREE.Vector3(1, 1, 1) },
    });
    this.u = this.son.u;
    this.ornek = 4;
  }

  boyut(w, h) {
    w = Math.max(2, w | 0); h = Math.max(2, h | 0);
    if (this.w === w && this.h === h && this.sonOrnek === this.ornek) return;
    this.w = w; this.h = h; this.sonOrnek = this.ornek;
    this.ana?.dispose(); this.mip?.forEach(m => m.dispose());
    this.ana = rt(w, h, { depthBuffer: true, samples: this.ornek });
    this.mip = [];
    for (let i = 0, a = w, b = h; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mip.push(rt(a, b)); }
  }

  ciz(sahne, kamera, ekranEn, ekranBoy) {
    const r = this.r;
    r.setRenderTarget(this.ana); r.clear(); r.render(sahne, kamera);
    let k = this.ana;
    r.autoClear = false;
    for (let i = 0; i < N; i++) {
      this.asagi.u.t.value = k.texture; this.asagi.u.p.value.set(1 / k.width, 1 / k.height); this.asagi.u.ilk.value = i === 0 ? 1 : 0;
      this.asagi.ciz(r, this.mip[i]); k = this.mip[i];
    }
    for (let i = N - 1; i > 0; i--) {
      const m = this.mip[i];
      this.yukari.u.t.value = m.texture; this.yukari.u.p.value.set(1 / m.width, 1 / m.height); this.yukari.u.k.value = 1.0;
      this.yukari.ciz(r, this.mip[i - 1]);
    }
    this.u.tS.value = this.ana.texture; this.u.tB.value = this.mip[0].texture; this.u.uAs.value = ekranEn / ekranBoy;
    this.son.ciz(r, null);
    r.autoClear = true;
  }
}
