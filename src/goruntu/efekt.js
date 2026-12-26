// Efektler. Parçacıkların konumu ekran kartında, kapalı formülle hesaplanır:
//   x(t) = x₀ + v₀·(1 - e^(-k·t))/k      (sürtünmeli hareketin integrali)
// İşlemci yalnızca doğum anını yazar; 8000 kıvılcım neredeyse bedavadır.
import * as THREE from 'three';
import { G } from '../g.js';
import { rnd, rasgeleYon, clamp, TAU, v3 } from '../yardimci.js';

const ORT = { uT: { value: 0 }, uD: { value: 0 }, uHiz: { value: 60 } };
const dortgen = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
const _a = v3(), _b = v3(), _c = v3(), _d = v3();

function kur(adet, adim, alanlar, vs, fs, sira, uniforms = {}, ek = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(dortgen, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const veri = new Float32Array(adet * adim);
  const ib = new THREE.InstancedInterleavedBuffer(veri, adim, 1); ib.setUsage(THREE.DynamicDrawUsage);
  let of = 0; for (const [ad, n] of alanlar) { g.setAttribute(ad, new THREE.InterleavedBufferAttribute(ib, n, of)); of += n; }
  g.instanceCount = adet;
  const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...ORT, ...uniforms }, ...PREMUL, side: THREE.DoubleSide, ...ek });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = sira;
  return { veri, ib, g, m, mesh, adet, adim, i: 0, kirli0: Infinity, kirli1: -1, tur: false };
}

const PARCA = `uniform float uT,uD,uHiz; varying vec2 q; varying vec4 vC; varying vec4 vP;`;

export class Efekt {
  constructor(sahne, gurDoku) {
    this.sahne = sahne;
    // --- kıvılcım: hız yönünde uzayan çizgi
    this.kiv = kur(7000, 16, [['aP', 4], ['aV', 4], ['aC', 4], ['aS', 4]], PARCA + `
      attribute vec4 aP,aV,aC,aS;
      void main(){ float y=uT-aV.w; if(y<0.||y>aC.w){ gl_Position=vec4(0.,0.,2.,1.); return; }
        float k=max(aS.z,.001),e=exp(-k*y); vec3 p=aP.xyz+aV.xyz*(1.-e)/k; p.z+=(uD-aP.w)*aS.w; vec3 h=aV.xyz*e+vec3(0.,0.,uHiz*aS.w*.35);
        float f=y/aC.w; vec3 ku=p-h*aS.y; vec3 g=normalize(cameraPosition-p); vec3 yn=cross(h,g); float L=length(yn); yn=L>1e-4?yn/L:vec3(1.,0.,0.);
        float w=aS.x*(1.-f*.7); vec3 r=mix(ku,p,position.y*.5+.5)+yn*position.x*w+normalize(h+1e-5)*position.y*w;
        q=position.xy; vC=vec4(aC.rgb*(1.-f*f),1.); gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); }`,
      `varying vec2 q; varying vec4 vC; void main(){ float d=length(vec2(q.x,max(0.,abs(q.y)-.4)*1.6)); float a=exp(-d*d*5.)+exp(-d*d*28.)*1.6; a*=smoothstep(1.,.75,max(abs(q.x),abs(q.y))); gl_FragColor=vec4(vC.rgb*a,0.); }`, 60);
    // --- bulut: ateş, duman, halka, parlama
    this.bul = kur(1400, 20, [['aP', 4], ['aV', 4], ['aC', 4], ['aS', 4], ['aE', 4]], PARCA + `
      attribute vec4 aP,aV,aC,aS,aE; varying vec4 vE;
      void main(){ float y=uT-aV.w; if(y<0.||y>aC.w){ gl_Position=vec4(0.,0.,2.,1.); return; }
        float k=max(aE.w,.001),e=exp(-k*y); vec3 p=aP.xyz+aV.xyz*(1.-e)/k; p.z+=uD-aP.w; float f=y/aC.w;
        float b=mix(aS.x,aS.y,1.-pow(1.-f,3.)); float a=aS.z+y*.35*sign(sin(aS.z*7.)); vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*b;
        if(aS.w>3.5) r=position.xy*vec2(b,b);
        vec4 m=viewMatrix*vec4(p,1.); m.xy+=r; q=position.xy; vC=aC; vC.w=f; vP=vec4(aS.w,aS.z,b,-m.z); vE=aE; gl_Position=projectionMatrix*m; }`,
      `uniform sampler2D uGur; uniform float uT; varying vec2 q; varying vec4 vC,vP,vE;
      void main(){ float d=length(q); if(d>1.) discard; float f=vC.w; float tip=vP.x; vec3 c=vC.rgb; vec4 o=vec4(0.);
        float yakin=smoothstep(1.5,9.,vP.w);
        if(tip<.5){ float a=pow(1.-d,2.4)*(1.-f)*(1.-f); o=vec4(c*a,0.); }
        else if(tip<1.5){ float w=mix(.13,.035,smoothstep(2.,22.,vP.z))*(1.-f*.4); float a=smoothstep(w,0.,abs(d-.86))+.12*smoothstep(.3,.9,d)*step(d,.9); o=vec4(c*a*(1.-f)*(1.-f),0.); }
        else if(tip<2.5){ vec2 u=q*.33+vP.y*vec2(1.7,3.1); float n=texture2D(uGur,u+vec2(0.,f*.12)).x*.6+texture2D(uGur,u*2.3-f*.1).y*.45+texture2D(uGur,u*5.).z*.15;
          float kn=smoothstep(1.,.15,d)*1.25+n-.62-f*1.05; float a=smoothstep(.0,.30,kn); float s=clamp(kn*1.5+.25-f*.6,0.,1.);
          vec3 r=mix(vE.rgb*.25,c,smoothstep(.1,.5,s)); r=mix(r,vec3(1.,.93,.8)*max(c.r,max(c.g,c.b)),smoothstep(.55,1.,s)*(1.-f)); o=vec4(r*a*(1.-f*.8),a*.35*smoothstep(.2,.7,f)); }
        else if(tip<3.5){ vec2 u=q*.28+vP.y*vec2(2.3,1.1); float n=texture2D(uGur,u+f*.05).x*.65+texture2D(uGur,u*2.7).y*.45; float a=smoothstep(.25,.85,(1.-d)*.95+n-.42)*smoothstep(0.,.12,f)*(1.-f)*.55; float is=clamp(q.y*.4+.6,0.,1.); o=vec4(c*a*is,a); }
        else { float x=abs(q.x),y=abs(q.y); float a=exp(-y*46.)*pow(1.-x,2.)+exp(-x*60.)*pow(max(0.,1.-y*1.8),2.)*.5+pow(1.-d,5.)*1.2; o=vec4(c*a*(1.-f)*(1.-f),0.); }
        gl_FragColor=o*yakin; }`, 30, { uGur: { value: gurDoku } });
    // --- ışın: iki nokta arası (oyuncu plazması, şimşek, lazer)
    this.isin = kur(1100, 12, [['aA', 4], ['aB', 4], ['aC', 4]], PARCA + `
      attribute vec4 aA,aB,aC;
      void main(){ vec3 y=aB.xyz-aA.xyz; float L=length(y); vec3 yn=y/max(L,1e-4); vec3 a=aA.xyz-yn*aA.w,b=aB.xyz+yn*aA.w; vec3 p=mix(a,b,position.y*.5+.5); vec3 s=normalize(cross(yn,cameraPosition-p)+1e-6);
        p+=s*position.x*aA.w; q=position.xy; vC=aC; vP=vec4(aB.w,L,aA.w,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `uniform float uT; uniform sampler2D uGur; varying vec2 q; varying vec4 vC,vP;
      void main(){ float x=abs(q.x); float uc=smoothstep(1.,1.-min(.9,vP.z*2.2/max(vP.y,.01)),abs(q.y)); vec3 c=vC.rgb; float a;
        if(vP.x<.5) a=exp(-x*x*9.)*.75+exp(-x*x*70.)*2.4;                                   // plazma
        else if(vP.x<1.5){ float n=texture2D(uGur,vec2(q.y*vP.y*.02-uT*2.4,q.x*.12+.3)).x; a=exp(-x*x*(7.+n*8.))*.9+smoothstep(.34,.18,x)*2.6; a*=.75+n*.6; }  // kalın lazer
        else if(vP.x<2.5) a=exp(-x*x*40.)*1.2+exp(-x*x*6.)*.25;                             // ince çizgi / şimşek
        else a=exp(-x*x*30.)*(.45+.55*step(.5,fract(q.y*vP.y*.12-uT*3.)));                  // uyarı çizgisi
        vec3 r=c*a; if(vP.x<1.5) r+=vec3(max(c.r,max(c.g,c.b)))*smoothstep(.30,.0,x)*(vP.x<.5?.9:.8);
        gl_FragColor=vec4(r*uc*vC.a,0.); }`, 50, { uGur: { value: gurDoku } });
    // --- küre: düşman mermisi
    this.kure = kur(800, 8, [['aP', 4], ['aC', 4]], PARCA + `
      attribute vec4 aP,aC;
      void main(){ vec4 m=viewMatrix*vec4(aP.xyz,1.); float b=max(aP.w*1.9,-m.z*.0075); m.xy+=position.xy*b; q=position.xy; vC=aC; gl_Position=projectionMatrix*m; }`,
      `uniform float uT; varying vec2 q; varying vec4 vC;
      void main(){ float d=length(q); if(d>1.) discard; float a=atan(q.y,q.x); float cek=smoothstep(.36,.27,d); float hal=smoothstep(.10,.0,abs(d-.50))*(.75+.25*sin(a*3.+uT*9.+vC.a)); float g=pow(1.-d,2.)*.9;
        vec3 c=vC.rgb*(hal*2.2+g*1.1)+vec3(1.,.95,.9)*cek*3.2; float kapa=smoothstep(.62,.40,d)*.75; gl_FragColor=vec4(c,kapa); }`, 55);
    // --- hız çizgileri (uzay tozu)
    const NZ = 900, tz = kur(NZ, 4, [['aP', 4]], PARCA + `
      attribute vec4 aP; uniform float uUz; varying float vA;
      void main(){ vec3 p=aP.xyz; p.z=mod(aP.z+uD*(.8+aP.w*.4),320.)-300.; float L=(.12+uHiz*.012*uUz); float w=.018+.022*aP.w; vec3 h=vec3(0.,0.,1.); vec3 s=normalize(cross(h,cameraPosition-p)); w=max(w,distance(cameraPosition,p)*.0007);
        vec3 r=p+h*position.y*L+s*position.x*w; q=position.xy; vA=smoothstep(-300.,-200.,p.z)*smoothstep(14.,2.,p.z)*(.35+.65*aP.w); gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); }`,
      `uniform vec3 uRenk; varying vec2 q; varying float vA; void main(){ gl_FragColor=vec4(uRenk*vA*(1.-q.x*q.x)*(1.-abs(q.y)),0.); }`, 20, { uRenk: { value: new THREE.Vector3(0.6, 0.65, 0.8) }, uUz: { value: 1 } });
    for (let i = 0; i < NZ; i++) { const a = rnd(TAU), r = 3 + Math.pow(Math.random(), 0.7) * 62; tz.veri.set([Math.cos(a) * r, Math.sin(a) * r * 0.8, rnd(320), Math.random()], i * 4); }
    tz.ib.needsUpdate = true; this.toz = tz;
    // --- uzay sisi: derinlik veren büyük, yumuşak bulutlar
    const NS = 26, si = kur(NS, 8, [['aP', 4], ['aS', 4]], PARCA + `
      attribute vec4 aP,aS;
      void main(){ vec3 p=aP.xyz; p.z=mod(aP.z+uD*.9,620.)-600.; vec4 m=viewMatrix*vec4(p,1.); float a=aS.x; vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*vec2(1.35,.8))*aP.w; m.xy+=r; q=position.xy;
        vC=vec4(aS.yzw,smoothstep(-600.,-380.,p.z)*smoothstep(-8.,-95.,p.z)); vP=vec4(aS.x,0.,0.,0.); gl_Position=projectionMatrix*m; }`,
      `uniform sampler2D uGur; uniform vec3 uS1,uS2; uniform float uYog; varying vec2 q; varying vec4 vC,vP;
      void main(){ float d=length(q); if(d>1.) discard; vec2 u=q*.22+vP.x*vec2(1.3,2.9); float n=texture2D(uGur,u).x*.7+texture2D(uGur,u*2.6).y*.42; float a=smoothstep(.36,.95,n+(1.-d)*.55-.28)*(1.-d*d)*vC.a*uYog; gl_FragColor=vec4(mix(uS1,uS2,n*vC.x*1.4)*a,a*.32); }`, 10,
      { uGur: { value: gurDoku }, uS1: { value: new THREE.Vector3() }, uS2: { value: new THREE.Vector3() }, uYog: { value: 1 } });
    for (let i = 0; i < NS; i++) { const a = rnd(TAU), r = rnd(38, 135); si.veri.set([Math.cos(a) * r, Math.sin(a) * r * 0.6, (i / NS) * 620, rnd(45, 95), rnd(TAU), rnd(0.4, 1), 0, 0], i * 8); }
    si.ib.needsUpdate = true; this.sis = si;
    // --- izler (şerit)
    this.IN = 26; this.IS = 72;
    const n = this.IN * this.IS * 2;
    this.izG = new THREE.BufferGeometry();
    this.izP = new Float32Array(n * 3); this.izC = new Float32Array(n * 4);
    this.izG.setAttribute('position', new THREE.BufferAttribute(this.izP, 3).setUsage(THREE.DynamicDrawUsage)); this.izG.setAttribute('aC', new THREE.BufferAttribute(this.izC, 4).setUsage(THREE.DynamicDrawUsage));
    const ix = []; for (let s = 0; s < this.IS; s++) for (let i = 0; i < this.IN - 1; i++) { const a = (s * this.IN + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.izG.setIndex(ix);
    this.izM = new THREE.Mesh(this.izG, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aC; varying vec4 vC; void main(){ vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec4 vC; void main(){ float x=vC.a; float a=(1.-x*x); gl_FragColor=vec4(vC.rgb*a*a,0.); }` }));
    this.izM.frustumCulled = false; this.izM.renderOrder = 40;
    this.izler = Array.from({ length: this.IS }, (_, i) => ({ i, dolu: false, canli: false, p: Array.from({ length: this.IN }, () => ({ x: 0, y: 0, z: 0, d: 0, t: -99 })), n: 0, r: 1, g: 1, b: 1, w: 0.2, omur: 0.4, son: 0 }));
    // --- patlama ışıkları
    this.isiklar = Array.from({ length: 3 }, () => { const l = new THREE.PointLight(0xffffff, 0, 90, 1.7); l.userData = { g: 0, k: 1 }; sahne.add(l); return l; });
    this.li = 0;
    for (const s of [this.sis, this.toz, this.bul, this.isin, this.kure, this.kiv]) sahne.add(s.mesh);
    sahne.add(this.izM);
    this.nIsin = 0; this.nKure = 0; this.simsekler = []; this.kalite = 1;
  }

  _yaz(s, dizi) {
    s.veri.set(dizi, s.i * s.adim);
    if (s.i < s.kirli0) s.kirli0 = s.i; if (s.i > s.kirli1) s.kirli1 = s.i;
    if (++s.i >= s.adet) { s.i = 0; s.tur = true; }
  }

  kivilcim(p, vx, vy, vz, r, g, b, omur, boy = 0.09, uzama = 0.03, surtunme = 1.5, dunya = 1) {
    this._yaz(this.kiv, [p.x, p.y, p.z, G.mesafe, vx, vy, vz, G.t, r, g, b, omur, boy, uzama, surtunme, dunya]);
  }
  bulut(p, vx, vy, vz, renk, omur, b0, b1, tip, renk2 = [0.3, 0.05, 0.02], surt = 1.2) {
    this._yaz(this.bul, [p.x, p.y, p.z, G.mesafe, vx, vy, vz, G.t, renk[0], renk[1], renk[2], omur, b0, b1, rnd(TAU), tip, renk2[0], renk2[1], renk2[2], surt]);
  }
  // tek karelik ışın. tip: 0 plazma, 1 lazer, 2 ince, 3 uyarı
  cizgi(a, b, w, r, g, bl, tip = 0, alfa = 1) {
    if (this.nIsin >= this.isin.adet) return;
    const o = this.nIsin++ * 12, d = this.isin.veri;
    d[o] = a.x; d[o + 1] = a.y; d[o + 2] = a.z; d[o + 3] = w; d[o + 4] = b.x; d[o + 5] = b.y; d[o + 6] = b.z; d[o + 7] = tip; d[o + 8] = r; d[o + 9] = g; d[o + 10] = bl; d[o + 11] = alfa;
  }
  top(p, r, c, faz = 0) {
    if (this.nKure >= this.kure.adet) return;
    const o = this.nKure++ * 8, d = this.kure.veri;
    d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = r; d[o + 4] = c[0]; d[o + 5] = c[1]; d[o + 6] = c[2]; d[o + 7] = faz;
  }
  simsek(a, b, renk = [0.5, 0.8, 3], omur = 0.16) { this.simsekler.push({ a: a.clone(), b: b.clone(), renk, t: omur, omur }); }

  isikPatla(p, renk, guc, sure = 0.35) {
    const l = this.isiklar[this.li++ % this.isiklar.length]; l.position.copy(p); l.color.setRGB(renk[0], renk[1], renk[2]); l.userData.g = guc; l.userData.k = 1 / sure;
  }

  patlama(p, b = 1, renk = [6, 2.2, 0.5], vz = 0) { // b: yaklaşık yarıçap
    const n = Math.round(clamp(10 + b * 9, 8, 60) * this.kalite), koyu = [renk[0] * 0.07, renk[1] * 0.03, renk[2] * 0.03];
    this.bulut(p, 0, 0, vz, [renk[0] * 1.6, renk[1] * 1.6, renk[2] * 1.6], 0.22, b * 1.4, b * 4.2, 0);
    this.bulut(p, 0, 0, vz, [renk[0] * 0.8, renk[1] * 0.8, renk[2] * 0.8], 0.30, b * 5, b * 7, 4);
    this.bulut(p, 0, 0, vz, [renk[0] * 0.16, renk[1] * 0.16, renk[2] * 0.16], 0.4, b * 0.8, b * 4.2, 1);
    for (let i = 0, m = Math.round(clamp(3 + b * 2, 3, 12)); i < m; i++) { rasgeleYon(_a).multiplyScalar(b * rnd(0.4, 2.6)); this.bulut(_b.copy(p).addScaledVector(_a, 0.16), _a.x, _a.y, _a.z + vz, renk, rnd(0.45, 0.95), b * rnd(0.5, 0.9), b * rnd(1.2, 2.2), 2, koyu, 1.6); }
    if (b > 0.9) for (let i = 0; i < 4; i++) { rasgeleYon(_a).multiplyScalar(b * rnd(0.5, 1.6)); this.bulut(_b.copy(p).addScaledVector(_a, 0.3), _a.x, _a.y, _a.z + vz, [0.05, 0.045, 0.05], rnd(1.1, 2.2), b * 0.9, b * rnd(2.2, 3.6), 3, koyu, 1); }
    for (let i = 0; i < n; i++) { rasgeleYon(_a).multiplyScalar(rnd(6, 26) * (0.55 + b * 0.32)); this.kivilcim(p, _a.x, _a.y, _a.z + vz, renk[0] * 1.2, renk[1] * 1.2, renk[2] * 1.2, rnd(0.35, 1.1), rnd(0.05, 0.12) * (0.7 + b * 0.2), 0.035, rnd(1.2, 3)); }
    this.isikPatla(p, renk, 60 * b * b + 60, 0.3 + b * 0.08);
  }
  carpma(p, renk = [1.5, 4, 6], n = 5, h = 14) {
    for (let i = 0; i < n * this.kalite; i++) { rasgeleYon(_a).multiplyScalar(rnd(4, h)); this.kivilcim(p, _a.x, _a.y, Math.abs(_a.z) * 0.8, renk[0], renk[1], renk[2], rnd(0.12, 0.35), 0.06, 0.03, 3); }
    this.bulut(p, 0, 0, 0, renk, 0.12, 0.5, 1.3, 0);
  }

  // --- izler
  izAc(renk, w = 0.2, omur = 0.4) { const z = this.izler.find(k => !k.dolu); if (!z) return null; z.dolu = true; z.canli = true; z.n = 0; z.bas = 0; [z.r, z.g, z.b] = renk; z.w = w; z.omur = omur; z.son = -1; return z; }
  izEkle(z, p, zorla = false) {
    if (!z) return;
    const N = this.IN;
    if (z.n === 0 || zorla || G.t - z.son > z.omur / (N - 2)) { z.bas = (z.bas + N - 1) % N; z.n = Math.min(N, z.n + 1); z.son = G.t; }
    const k = z.p[z.bas]; k.x = p.x; k.y = p.y; k.z = p.z; k.d = G.mesafe; k.t = G.t;
  }
  izBirak(z) { if (z) z.canli = false; }

  guncelle(dt, kamera) {
    ORT.uT.value = G.t; ORT.uD.value = G.mesafe; ORT.uHiz.value = G.hiz * G.zaman;
    for (const s of [this.kiv, this.bul]) if (s.kirli1 >= 0) {
      s.ib.clearUpdateRanges();
      if (!s.tur) s.ib.addUpdateRange(s.kirli0 * s.adim, (s.kirli1 - s.kirli0 + 1) * s.adim);
      s.ib.needsUpdate = true; s.kirli0 = Infinity; s.kirli1 = -1; s.tur = false;
    }
    for (let i = this.simsekler.length - 1; i >= 0; i--) {
      const s = this.simsekler[i]; s.t -= dt; if (s.t <= 0) { this.simsekler.splice(i, 1); continue; }
      const L = s.a.distanceTo(s.b), n = clamp(Math.round(L / 2.2), 3, 9), f = s.t / s.omur; _a.copy(s.a);
      for (let k = 1; k <= n; k++) { _b.lerpVectors(s.a, s.b, k / n); if (k < n) _b.add(rasgeleYon(_c).multiplyScalar(L * 0.07 + 0.15)); this.cizgi(_a, _b, 0.34, s.renk[0], s.renk[1], s.renk[2], 2, f * 1.6); _a.copy(_b); }
    }
    for (const s of [this.isin, this.kure]) { const n = s === this.isin ? this.nIsin : this.nKure; s.g.instanceCount = n; if (n) { s.ib.clearUpdateRanges(); s.ib.addUpdateRange(0, n * s.adim); s.ib.needsUpdate = true; } s.mesh.visible = n > 0; }
    this.nIsin = this.nKure = 0;
    for (const l of this.isiklar) { l.userData.g = Math.max(0, l.userData.g - l.userData.g * dt * 4 * l.userData.k - dt); l.intensity = l.userData.g; l.position.z += G.hiz * dt * 0.5; }
    // şeritleri kameraya dönük kur
    const N = this.IN, P = this.izP, C = this.izC, k = kamera.position; let varMi = false;
    for (const z of this.izler) {
      const o0 = z.i * N * 2;
      if (!z.dolu || z.n === 0) { if (!z.canli) z.dolu = false; if (!z.temiz) { P.fill(0, o0 * 3, (o0 + N * 2) * 3); z.temiz = true; } continue; }
      varMi = true; z.temiz = false; let can = 0;
      for (let i = 0; i < N; i++) {
        const q = z.p[(z.bas + Math.min(i, z.n - 1)) % N], q2 = z.p[(z.bas + Math.min(i + 1, z.n - 1)) % N], q0 = z.p[(z.bas + Math.max(Math.min(i, z.n - 1) - 1, 0)) % N];
        const yas = clamp((G.t - q.t) / z.omur); if (yas < 1) can++;
        const X = q.x, Y = q.y, Z = q.z + (G.mesafe - q.d);
        let tx = q0.x - q2.x, ty = q0.y - q2.y, tz = q0.z + (G.mesafe - q0.d) - q2.z - (G.mesafe - q2.d);
        const gx = k.x - X, gy = k.y - Y, gz = k.z - Z; let sx = ty * gz - tz * gy, sy = tz * gx - tx * gz, sz = tx * gy - ty * gx; const L = Math.hypot(sx, sy, sz) || 1;
        const w = z.w * (1 - yas * 0.75) / L, o = (o0 + i * 2) * 3, c = (o0 + i * 2) * 4, a = (1 - yas) * (1 - yas) * (z.n < 2 ? 0 : 1);
        P[o] = X + sx * w; P[o + 1] = Y + sy * w; P[o + 2] = Z + sz * w; P[o + 3] = X - sx * w; P[o + 4] = Y - sy * w; P[o + 5] = Z - sz * w;
        C[c] = C[c + 4] = z.r * a; C[c + 1] = C[c + 5] = z.g * a; C[c + 2] = C[c + 6] = z.b * a; C[c + 3] = 1; C[c + 7] = -1;
      }
      if (!z.canli && can === 0) z.dolu = false;
    }
    this.izM.visible = varMi;
    if (varMi) { this.izG.attributes.position.needsUpdate = true; this.izG.attributes.aC.needsUpdate = true; }
  }

  temizle() { // ekranda kalan her şeyi söndür
    for (const s of [this.kiv, this.bul]) { s.veri.fill(0); for (let i = 0; i < s.adet; i++) s.veri[i * s.adim + 7] = -999; s.kirli0 = 0; s.kirli1 = s.adet - 1; }
    for (const z of this.izler) { z.dolu = false; z.temiz = false; }
    this.simsekler.length = 0; for (const l of this.isiklar) l.userData.g = 0;
  }
}
