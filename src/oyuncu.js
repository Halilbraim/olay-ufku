// Oyuncu gemisi: hareket, nişan, atılma, kalkan, zaman genleşmesi
import * as THREE from 'three';
import { G } from './g.js';
import { GEMILER } from './yukseltme.js';
import { clamp, damp, rnd, v3, TAU, lerp } from './yardimci.js';

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _a = v3(), _b = v3(), _c = v3(), _q = new THREE.Quaternion();

export class Oyuncu {
  constructor(sahne) {
    this.p = v3(); this.v = v3(); this.q = new THREE.Quaternion(); this.fx = [0, 0, 1, 0]; this.ton = [0.55, 1.9, 2.6]; this.izler = [];
    this.kabuk = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uG: { value: 0 }, uV: { value: new THREE.Vector4(0, 0, 1, 9) }, uR: { value: new THREE.Vector3(0.35, 0.95, 1.4) } },
      vertexShader: `varying vec3 n,o,w; void main(){ n=normalize(mat3(modelMatrix)*normal); o=position; vec4 p=modelMatrix*vec4(position,1.); w=normalize(cameraPosition-p.xyz); gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader: `uniform float uT,uG; uniform vec4 uV; uniform vec3 uR; varying vec3 n,o,w;
        float hex(vec2 p){ p.x*=1.1547; p.y+=mod(floor(p.x),2.)*.5; p=abs(mod(p,1.)-.5); return abs(max(p.x*1.5+p.y,p.y*2.)-1.); }
        void main(){ float f=pow(1.-abs(dot(normalize(n),w)),2.2); vec3 a=abs(o); vec2 u=a.x>a.y&&a.x>a.z?o.yz:a.y>a.z?o.xz:o.xy; float h=smoothstep(.09,.0,hex(u*5.));
          float d=distance(normalize(o),uV.xyz); float dl=exp(-pow((d-uV.w*3.2)*3.4,2.))*exp(-uV.w*3.); float ic=exp(-d*d*3.)*exp(-uV.w*5.);
          float s=uG*(f*1.1+h*f*.7)+(dl*1.7+ic*1.6)*(.35+h*1.5); gl_FragColor=vec4(uR*s,1.); }`,
    }));
    this.kabuk.scale.set(4.6, 2.5, 4.6); this.kabuk.renderOrder = 45; this.kabuk.frustumCulled = false; sahne.add(this.kabuk);
    this.isik = new THREE.PointLight(0x66ddff, 0, 26, 1.8); sahne.add(this.isik);
    this.sifirla();
  }

  get gemi() { return GEMILER[this.tur]; }
  get S() { return G.don.S; }

  sifirla() {
    this.tur = G.kayit?.gemi || 'gemi1'; this.p.set(0, -1, 0); this.v.set(0, 0, 0); this.yaw = this.pitch = this.roll = 0;
    this.hp = G.don?.S.hp || 100; this.sh = G.don?.S.sh || 50; this.shBekle = 0; this.atil = 0; this.atilBekle = 0; this.dokunulmaz = 0; this.zaman = G.don?.S.zamanMax || 2.6; this.zamanAcik = false; this.zamanYorgun = false; this.kutle = 0; this.vurus = 9; this.olu = false; this.donus = 0; this.dirildi = false; this.geri = 0; this.dis = v3(); this.yalpa = { ax: 0, ay: 0, x: 0, y: 0 };
    for (const z of this.izler) G.efekt?.izBirak(z); this.izler = [];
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
    if (G.test?.olumsuz) { const a = (G.test.alinan ??= {}); a[tur] = (a[tur] || 0) + m; this.dokunulmaz = 0.55; return false; }
    m *= 1 + G.dongu * 0.35; G.ist.hasar += m; this.shBekle = this.S.shBekle; this.vurus = 0; G.hasarEfekt = Math.min(1, 0.35 + m / 45); G.sarsinti = Math.min(1.2, G.sarsinti + 0.28 + m / 60);
    if (yon) { _a.copy(yon).sub(this.p); _a.set(_a.x / 4.6, _a.y / 2.5, _a.z / 4.6).normalize(); this.kabuk.material.uniforms.uV.value.set(_a.x, _a.y, _a.z, 0); }
    G.kombo = Math.floor(G.kombo * 0.5);
    if (this.sh > 0) {
      const e = Math.min(this.sh, m); this.sh -= e; m -= e; G.ses.cal('kalkan');
      if (this.sh <= 0) { this.sh = 0; G.ses.cal('kalkanKir'); this.dokunulmaz = 0.5; G.efekt.bulut(this.p, 0, 0, 0, [0.7, 2.4, 3.4], 0.5, 2, 9, 1); if (this.S.ufuk) G.silah.dalga(this.p, 46, 240 * this.S.genel); }
    }
    if (yon) { this.yalpa.y += clamp(yon.x - this.p.x, -1, 1) * -(1.5 + m * 0.10); this.yalpa.x += clamp(yon.y - this.p.y, -1, 1) * (0.8 + m * 0.05); }
    if (m > 0) { this.hp -= m; this.dokunulmaz = Math.max(this.dokunulmaz, 0.55); G.ses.cal('govde'); G.efekt.carpma(this.p, [6, 2, 0.6], 14, 22); G.donma = Math.max(G.donma, 0.05); }
    if (this.hp <= 0) {
      if (G.kayit.hangar.dirilis && !this.dirildi) { this.dirildi = true; this.hp = this.S.hp * 0.5; this.sh = this.S.sh; this.dokunulmaz = 2.5; G.silah.dalga(this.p, 90, 500); G.ui.duyuru('YEDEK REAKTÖR', 'Bir daha olmaz', 'iyi'); G.ses.cal('evrim'); return true; }
      this.hp = 0; this.olu = true; G.olum(tur);
    }
    return true;
  }
  // çarpma: gemi temas noktasından uzağa savrulur, kol (r × J) kadar da yalpalar
  savur(p, g) { _a.set(this.p.x - p.x, this.p.y - p.y, 0); if (_a.lengthSq() < 0.01) _a.set(rnd(-1, 1), rnd(-1, 1), 0); _a.normalize(); this.dis.x = _a.x * g; this.dis.y = _a.y * g; this.yalpa.y += -_a.x * g * 0.22; this.yalpa.x += _a.y * g * 0.10; }
  onar(n) { this.hp = Math.min(this.S.hp, this.hp + n); }

  dunyaya(l, out) { return out.set(l[0], l[1], l[2]).applyQuaternion(this.q).add(this.p); }

  ciz(dt) {
    const c = G.cizim, S = this.S, g = this.gemi, e = G.efekt, sah = 1 - clamp(this.hp / S.hp);
    this.fx[0] = this.vurus < 0.12 ? 0.8 : 0; this.fx[1] = sah * 0.85; this.fx[2] = 0.9 + Math.sin(G.rt * 6) * 0.08 + (this.zamanAcik ? 0.8 : 0);
    if (this.dokunulmaz > 0 && this.atil <= 0 && this.vurus < 3 && Math.sin(G.rt * 46) > 0.45) this.fx[0] = 0.45;
    if (!this.olu) {
      c.ciz(this.tur, _a.copy(this.p).addScaledVector(_b.set(0, 0, 1).applyQuaternion(this.q), this.geri * 0.22), this.q, 1, this.fx, this.ton);
      const nk = Math.min(2, G.don.sv('namlu')); for (let i = 0; i < nk; i++) { this.dunyaya(g.ek[i], _a); c.ciz('namlu', _a, this.q, 1.15, this.fx, this.ton); }
      // motor alevi
      const guc = 0.75 + G.hiz / 130 + (this.atil > 0 ? 0.9 : 0) + this.v.length() * 0.008;
      for (const m of g.motor) {
        this.dunyaya(m, _a); const L = (0.7 + guc * 1.0) * rnd(0.88, 1.12); _b.set(m[0], m[1], m[2] + L).applyQuaternion(this.q).add(this.p); e.cizgi(_a, _b, m[3] * 0.85, 0.12 * guc, 0.55 * guc, 1.05 * guc, 1, 0.55);
        _c.lerpVectors(_a, _b, 0.35); e.cizgi(_a, _c, m[3] * 0.5, 0.9 * guc, 1.5 * guc, 2 * guc, 0, 0.7);
      }
      if (!this.izler.length) this.izler = g.kanat.map(() => e.izAc([0.10, 0.34, 0.52], 0.035, 0.2));
      g.kanat.forEach((k, i) => { this.dunyaya(k, _a); e.izEkle(this.izler[i], _a); });
      if (sah > 0.55 && Math.random() < dt * 14 * sah) e.bulut(_a.copy(this.p).add(_b.set(rnd(-1, 1), 0.4, 1.5)), rnd(-1, 1), rnd(0, 2), 8, [0.09, 0.08, 0.09], 0.9, 0.4, 1.6, 3);
      if (sah > 0.7 && Math.random() < dt * 10) e.kivilcim(_a.copy(this.p).add(_b.set(rnd(-1.5, 1.5), 0.3, rnd(-1, 2))), rnd(-6, 6), rnd(2, 8), 12, 6, 2.6, 0.8, 0.5, 0.05, 0.04, 1.5, 0);
    }
    const k = this.kabuk, u = k.material.uniforms; k.position.copy(this.p); k.quaternion.copy(this.q); u.uT.value = G.rt; u.uV.value.w += dt; u.uG.value = damp(u.uG.value, this.sh > 0 && this.shBekle <= 0 && this.sh < S.sh ? 0.42 : this.atil > 0 ? 0.5 : 0, 7, dt); k.visible = !this.olu && (u.uV.value.w < 1.2 || u.uG.value > 0.01);
    this.isik.position.copy(this.p).add(_a.set(0, 0.8, -4)); this.isik.intensity = damp(this.isik.intensity, 0, 16, dt);
  }
}
