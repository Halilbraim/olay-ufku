// Oyuncu gemisi: hareket, nişan, atılma, kalkan, zaman genleşmesi
import * as THREE from 'three';
import { G } from './g.js';
import { GUC } from './dusman.js';
import { GEMILER } from './yukseltme.js';
import { Iskelet } from './iskelet.js';
import { clamp, damp, rnd, v3, TAU, lerp } from './yardimci.js';

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _a = v3(), _b = v3(), _c = v3(), _q = new THREE.Quaternion();

const KABUK = [3.5, 2, 3.4]; // kalkanın yarı eksenleri
export class Oyuncu {
  constructor(sahne) {
    this.p = v3(); this.v = v3(); this.q = new THREE.Quaternion(); this.fx = [0, 0, 1, 0]; this.ton = [0.55, 1.9, 2.6]; this.izler = [];
    // Kalkan görünmez; yalnız darbe alan yerde küçük bir parçası cam gibi çatlar ve söner.
    // Üç darbelik üç kare: uV darbenin yönü (gemiye göre) ve yaşı, uB çatlağın yarıçapı. Kare yarı yarıya kameraya döner, yoksa yandan çizgi gibi görünür
    const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2].flatMap(i => [-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i]), 3)); kg.setIndex([0, 4, 8].flatMap(i => [i, i + 1, i + 2, i, i + 2, i + 3]));
    this.kabuk = new THREE.Mesh(kg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uV: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 9)) }, uB: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: `uniform vec4 uV[3]; uniform vec3 uB; varying vec2 p; flat varying float b,t,z; void main(){ int i=int(position.z+.5); vec4 V=uV[i]; b=uB[i]; t=V.w; z=floor(V.x*41.+V.y*67.+V.z*23.); p=position.xy*b; const vec3 O=vec3(${KABUK.map(x => x.toFixed(2))});
        vec3 C=(modelMatrix*vec4(V.xyz*O,1.)).xyz,n=normalize(mix(normalize(mat3(modelMatrix)*(V.xyz/O)),normalize(cameraPosition-C),.6)),T=normalize(cross(vec3(0,1,0),n)); gl_Position=t>.8?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(C+T*p.x+cross(n,T)*p.y,1.); }`,
      fragmentShader: `varying vec2 p; flat varying float b,t,z;
        float h(float x){ return fract(sin(x*127.1+3.7)*43758.55); }
        float kirik(float x){ float i=floor(x); return mix(h(i),h(i+1.),x-i)-.5; } // köşeli sapma
        // darbe noktasından çıkan N kırık; her biri kendi boyunda, uca doğru incelir
        float isin(float N,float s,float b,float bas,float w){ float r=length(p),u=(atan(p.y,p.x)/6.28319+.5)*N,m=0.; for(int j=-1;j<=1;j++){ float k=floor(u)+float(j),i=mod(k,N),L=b*mix(.4,1.,h(i*3.1+s)); if(r>L||r<bas*b*(.6+.8*h(i+s*2.))) continue;
          float d=abs((u-k-.5-(h(i+s)-.5)*.5)/N*6.28319*r-kirik(r*2.6/b+i*7.+s)*.13*b*min(1.,r/b*2.5)),e=w*(1.2-.95*r/L); m=max(m,1.-smoothstep(e*.4,e,d)); } return m; }
        // kırıkları birbirine bağlayan düz parçalar: aralarındaki cam üçgenlere ayrılır
        float bag(float N,float s,float w){ float r=length(p),u=(atan(p.y,p.x)/6.28319+.5)*N+.5,i=mod(floor(u),N),f=fract(u)-.5,m=0.; for(int j=0;j<2;j++){ float q=i*5.3+s+float(j)*17.; if(h(q)<.12+.24*float(j)) continue; float R=b*(.17+.2*float(j)+.12*h(q+1.)),d=abs(r*cos(f/N*6.28319)-R-f*(h(q+2.)-.5)*.45*b); m=max(m,(1.-smoothstep(w*.35,w*.85,d))*(.95-.2*float(j))); } return m; }
        void main(){ float r=length(p),px=length(fwidth(p)); if(r>b*(1.-exp(-t*30.))) discard; float w=max(.03,px*1.15),c=max(max(isin(9.,z,b,0.,w*1.25),isin(14.,z+31.,b*.85,.5,w*.85)*.6),bag(9.,z,w));
          float s=c*pow(max(0.,1.-t/.8),1.4)*(1.+1.6*exp(-t*12.))*(1.1-.7*r/b); if(s<.004) discard; gl_FragColor=vec4(vec3(.8,1.8,2.4)*s,1.); }`,
    }));
    this.kabuk.renderOrder = 45; this.kabuk.frustumCulled = false; sahne.add(this.kabuk); this.darbeN = 0;
    this.isik = new THREE.PointLight(0x66ddff, 0, 26, 1.8); sahne.add(this.isik); this.iskelet = new Iskelet();
    this.sifirla();
  }

  get gemi() { return GEMILER[this.tur]; }
  get S() { return G.don.S; }

  sifirla() {
    this.tur = G.kayit?.gemi || 'gemi1'; this.p.set(0, -1, 0); this.v.set(0, 0, 0); this.yaw = this.pitch = this.roll = 0;
    this.hp = G.don?.S.hp || 100; this.sh = G.don?.S.sh || 50; this.shBekle = 0; this.atil = 0; this.atilBekle = 0; this.dokunulmaz = 0; this.zaman = G.don?.S.zamanMax || 2.6; this.zamanAcik = false; this.zamanYorgun = false; this.kutle = 0; this.vurus = 9; this.olu = false; this.donus = 0; this.dirildi = false; this.geri = 0; this.dis = v3(); this.yalpa = { ax: 0, ay: 0, x: 0, y: 0 };
    for (const z of this.izler) G.efekt?.izBirak(z); this.izler = []; this.iskelet?.sifirla();
  }

  // dt: oyuncunun kendi zamanı (zaman genleşmesinde dünyadan hızlı akar)
  guncelle(dt, gir) {
    const S = this.S, H = 25 * S.gemiHiz, sn = G.sinir;
    this.dokunulmaz = Math.max(0, this.dokunulmaz - dt); this.vurus += dt; this.atilBekle = Math.max(0, this.atilBekle - dt); this.geri = damp(this.geri, 0, 14, dt);
    let ix = gir.x, iy = gir.y;
    if (gir.hedef) { ix = clamp((gir.hedef.x - this.p.x) / 3.2, -1, 1); iy = clamp((gir.hedef.y - this.p.y) / 3.2, -1, 1); }
    const L = Math.hypot(ix, iy); if (L > 1) { ix /= L; iy /= L; }
    // atılma
    if (gir.atil && this.atilBekle <= 0 && !this.olu) {
      this.atil = 0.34; this.atilBekle = S.atilma; this.dokunulmaz = Math.max(this.dokunulmaz, 0.42);
      const l = Math.hypot(ix, iy); this.ax = l > 0.1 ? ix / l : (this.v.x >= 0 ? 1 : -1); this.ay = l > 0.1 ? iy / l : 0; this.donusY = this.ax >= 0 ? -1 : 1; this.donus = 1; G.ses.cal('atil'); G.ist.atil = (G.ist.atil || 0) + 1;
    }
    if (this.atil > 0) {
      this.atil -= dt; const k = clamp(this.atil / 0.34); this.v.x = this.ax * (H + 48 * k); this.v.y = this.ay * (H * 0.85 + 40 * k);
      if (Math.random() < dt * 90) G.efekt.kivilcim(_a.copy(this.p).add(_b.set(rnd(-3, 3), rnd(-0.6, 0.6), rnd(0, 3))), -this.ax * 12, -this.ay * 12, 20, 0.6, 2.2, 3.2, 0.4, 0.07, 0.05, 2, 0);
    } else { this.v.x = damp(this.v.x, ix * H, 8.5, dt); this.v.y = damp(this.v.y, iy * H * 0.86, 8.5, dt); }
    this.donus = Math.max(0, this.donus - dt / 0.42);
    this.p.x += (this.v.x + this.dis.x) * dt; this.p.y += (this.v.y + this.dis.y) * dt; this.dis.multiplyScalar(Math.exp(-3 * dt));
    if (this.p.x > sn.x) { this.p.x = sn.x; this.v.x = Math.min(0, this.v.x); } if (this.p.x < -sn.x) { this.p.x = -sn.x; this.v.x = Math.max(0, this.v.x); }
    if (this.p.y > sn.y1) { this.p.y = sn.y1; this.v.y = Math.min(0, this.v.y); } if (this.p.y < sn.y0) { this.p.y = sn.y0; this.v.y = Math.max(0, this.v.y); }
    // yönelim: burun nişana bakar, gövde yana yatar
    const dx = G.nisan.x - this.p.x, dy = G.nisan.y - this.p.y, dz = Math.max(20, -G.nisan.z);
    this.yaw = damp(this.yaw, Math.atan2(-dx, dz) * 0.75, 12, dt); this.pitch = damp(this.pitch, Math.atan2(dy, dz) * 0.7 + this.v.y * 0.006, 12, dt); this.roll = damp(this.roll, -this.v.x * 0.026, 9, dt);
    const Q = this.yalpa, d1 = Math.min(dt, 0.03); Q.x += (-150 * Q.ax - 9 * Q.x) * d1; Q.y += (-120 * Q.ay - 7 * Q.y) * d1; Q.ax += Q.x * d1; Q.ay += Q.y * d1; // sönümlü yay: darbeden sonra gövde sallanıp durulur
    const t = G.rt; _e.set(this.pitch + Q.ax + Math.sin(t * 1.7) * 0.012, this.yaw, this.roll + Q.ay + Math.sin(t * 1.1) * 0.02 + this.donus * TAU * (this.donusY || 1) * (this.donus > 0 ? 1 : 0)); this.q.setFromEuler(_e);
    // kalkan
    this.shBekle -= dt; if (this.shBekle <= 0 && this.sh < S.sh) { if (this.sh <= 0) G.ses.cal('kalkanDol'); this.sh = Math.min(S.sh, this.sh + S.shHiz * dt); }
    // zaman genleşmesi
    if (gir.zaman && !this.zamanYorgun && this.zaman > 0.05 && !this.olu) { if (!this.zamanAcik) { this.zamanAcik = true; G.ses.cal('zamanAc'); } this.zaman -= dt * 1.0; if (this.zaman <= 0.05) { this.zamanYorgun = true; } } else { if (this.zamanAcik) G.ses.cal('zamanKapa'); this.zamanAcik = false; this.zaman = Math.min(S.zamanMax, this.zaman + S.zamanDol * dt); if (this.zaman > S.zamanMax * 0.25 && !gir.zaman) this.zamanYorgun = false; }
  }

  hasar(m, yon, tur = '') { // true: hasar işledi
    if (this.olu || this.dokunulmaz > 0 || G.kip !== 'oyun') return false;
    m *= (1 + G.dongu * 0.35) * GUC.vur[G.sektor];
    if (G.test?.olumsuz) { const a = (G.test.alinan ??= {}); a[tur] = (a[tur] || 0) + m; this.dokunulmaz = 0.55; return false; }
    G.ist.hasar += m; this.shBekle = this.S.shBekle; this.vurus = 0; G.hasarEfekt = Math.min(1, 0.35 + m / 45); G.sarsinti = Math.min(1.2, G.sarsinti + 0.28 + m / 60);
    if (yon && this.sh > 0) this.catla(yon, this.sh <= m ? 2.3 : 1.45); // kırılırken çatlak büyür
    G.kombo = Math.floor(G.kombo * 0.5);
    if (this.sh > 0) {
      const e = Math.min(this.sh, m); this.sh -= e; m -= e; G.ses.cal('kalkan');
      if (this.sh <= 0) { this.sh = 0; G.ses.cal('kalkanKir'); this.dokunulmaz = 0.5; if (this.S.ufuk) G.silah.dalga(this.p, 46, 240 * this.S.genel); }
    }
    if (yon) { this.yalpa.y += clamp(yon.x - this.p.x, -1, 1) * -(1.5 + m * 0.10); this.yalpa.x += clamp(yon.y - this.p.y, -1, 1) * (0.8 + m * 0.05); }
    if (m > 0) { this.hp -= m; this.dokunulmaz = Math.max(this.dokunulmaz, 0.55); G.ses.cal('govde'); G.efekt.carpma(this.p, [6, 2, 0.6], 14, 22); G.donma = Math.max(G.donma, 0.05); }
    if (this.hp <= 0) {
      if (G.kayit.hangar.dirilis && !this.dirildi) { this.dirildi = true; this.hp = this.S.hp * 0.5; this.sh = this.S.sh; this.dokunulmaz = 2.5; G.silah.dalga(this.p, 90, 500); G.ui.duyuru('YEDEK REAKTÖR', 'Bir daha olmaz', 'iyi'); G.ses.cal('evrim'); return true; }
      this.hp = 0; this.olu = true; G.olum(tur);
    }
    return true;
  }
  catla(yon, b) { // çatlak darbenin geldiği yandadır
    _a.copy(yon).sub(this.p).applyQuaternion(_q.copy(this.q).invert()); _a.set(_a.x / KABUK[0], _a.y / KABUK[1], _a.z / KABUK[2]).normalize(); const yn = Math.hypot(_a.x, _a.y); if (yn < 0.05) { const a = rnd(0, TAU); _a.x = Math.cos(a); _a.y = Math.sin(a); } else { _a.x /= yn; _a.y /= yn; } _a.z = clamp(_a.z, 0, 0.6); _a.normalize();
    const u = this.kabuk.material.uniforms, i = this.darbeN++ % 3; u.uV.value[i].set(_a.x, _a.y, _a.z, 0); u.uB.value.setComponent(i, b);
  }
  // çarpma: gemi temas noktasından uzağa savrulur, kol (r × J) kadar da yalpalar
  savur(p, g) { _a.set(this.p.x - p.x, this.p.y - p.y, 0); if (_a.lengthSq() < 0.01) _a.set(rnd(-1, 1), rnd(-1, 1), 0); _a.normalize(); this.dis.x = _a.x * g; this.dis.y = _a.y * g; this.yalpa.y += -_a.x * g * 0.22; this.yalpa.x += _a.y * g * 0.10; }
  onar(n) { this.hp = Math.min(this.S.hp, this.hp + n); }

  uc(i, out) { return i < 2 && !this.olu ? out.copy(this.iskelet.ucH[i]) : this.dunyaya(this.gemi.uc[i], out); } // ilk iki namlu kanatla birlikte hareket eder
  dunyaya(l, out) { return out.set(l[0], l[1], l[2]).applyQuaternion(this.q).add(this.p); }

  ciz(dt) {
    const c = G.cizim, S = this.S, g = this.gemi, e = G.efekt, sah = 1 - clamp(this.hp / S.hp);
    this.fx[0] = this.vurus < 0.12 ? 0.8 : 0; this.fx[1] = sah * 0.85; this.fx[2] = 0.9 + Math.sin(G.rt * 6) * 0.08 + (this.zamanAcik ? 0.8 : 0);
    if (this.dokunulmaz > 0 && this.atil <= 0 && this.vurus < 3 && Math.sin(G.rt * 46) > 0.45) this.fx[0] = 0.45;
    if (!this.olu) {
      const is = this.iskelet; is.guncelle(this, dt); is.ciz(this, this.fx); is.puskurt(this, dt);
      const nk = Math.min(2, G.don.sv('namlu')); for (let i = 0; i < nk; i++) { this.dunyaya(g.ek[i], _a); c.ciz('namlu', _a, this.q, 1.15, this.fx, this.ton); }
      // motor alevi
      const guc = 0.75 + G.hiz / 130 + (this.atil > 0 ? 0.9 : 0) + this.v.length() * 0.008; is.alev(this, guc);
      if (!this.izler.length) this.izler = g.kanat.map(() => e.izAc([0.10, 0.34, 0.52], 0.035, 0.2));
      g.kanat.forEach((k, i) => { this.dunyaya(k, _a); e.izEkle(this.izler[i], _a); });
      if (sah > 0.55 && Math.random() < dt * 14 * sah) e.bulut(_a.copy(this.p).add(_b.set(rnd(-1, 1), 0.4, 1.5)), rnd(-1, 1), rnd(0, 2), 8, [0.09, 0.08, 0.09], 0.9, 0.4, 1.6, 3);
      if (sah > 0.7 && Math.random() < dt * 10) e.kivilcim(_a.copy(this.p).add(_b.set(rnd(-1.5, 1.5), 0.3, rnd(-1, 2))), rnd(-6, 6), rnd(2, 8), 12, 6, 2.6, 0.8, 0.5, 0.05, 0.04, 1.5, 0);
    }
    const k = this.kabuk; let gor = false; for (const v of k.material.uniforms.uV.value) { v.w += dt; if (v.w < 0.8) gor = true; } k.position.copy(this.p); k.quaternion.copy(this.q); k.visible = gor && !this.olu;
    this.isik.position.copy(this.p).add(_a.set(0, 0.8, -4)); this.isik.intensity = damp(this.isik.intensity, 0, 16, dt);
  }
}
