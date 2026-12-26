// 2. boss: LEVİATHAN. Kafa bir yol çizer, gövde o yolu yay uzunluğuna göre izler; üstüne iki hareket biner:
//   1) yüzme dalgası   A(s)·sin(ks - ωt)   (kuyruğa doğru büyür)
//   2) darbe dalgası   ẍᵢ = k(xᵢ₋₁ - 2xᵢ + xᵢ₊₁) - k₀xᵢ - cẋᵢ   (yaylarla bağlı halkalar = ayrık dalga denklemi)
// İkincisi sayesinde bir halkaya vurunca sarsıntı gövde boyunca iki yana yayılır.
import * as THREE from 'three';
import { G } from './g.js';
import { Boss, bossCan } from './bosstaban.js';
import { bak, koni, bez, BUZ } from './dusman.js';
import { clamp, damp, rnd, isaret, v3, smooth, lerp, TAU, rasgeleYon } from './yardimci.js';

const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _e = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
const ARA = 0.6, profil = t => (t < 0.18 ? lerp(1.12, 1.34, t / 0.18) : t < 0.5 ? lerp(1.34, 1.14, (t - 0.18) / 0.32) : lerp(1.14, 0.5, (t - 0.5) / 0.5));
const YELE = [-138, -100, -62, -25, 25, 62, 100, 138].map(a => (a * Math.PI) / 180), KEHRIBAR = [2.6, 1.15, 0.16], OFKE = [3.6, 0.28, 0.14];

export class Leviathan extends Boss {
  constructor() {
    super('LEVİATHAN', 'Buzun altında uyuyan'); const S = (this.S = 1.7), N = (this.N = 24); this.boy = 16; this.iz = []; this.mod = 'giris'; this.cene = 0; this.yele = 0.15; this.ofke = 0; this.gen = 5.5; this.faz = 0; this.don = 0; this.p.set(75, 32, -290); this.v = v3(); this.geri = 0; this.ust = v3(0, 1, 0);
    this.bas = this.ekle({ ad: 'lev_bas', tur: 'cekirdek', hp: 3300, r: 4.5, ton: [0.25, 1.1, 1.8], zirh: 0.62, temas: 40, xp: 0, ciz: () => {}, oldu: () => {}, vuruldu: (h, d) => { this.geri = Math.min(1, this.geri + d * 0.004); } });
    let s = 4.0 * S; this.seg = Array.from({ length: N }, (_, i) => {
      const b = profil(i / (N - 1)), h = this.ekle({ ad: 'lev_segman', tur: 'parca', yan: true, hp: 88, r: 1.55 * S * b, i, b, ton: [0.25, 1.1, 1.8], temas: 26, xp: 2, skor: 120, kutle: 0.02, ciz: () => {}, ganimet: i % 5 === 0 ? { hurda: 2 } : null, oldu: h => this.koptu(h), vuruldu: (h, d) => { const g = Math.min(26, 3 + d * 0.16); h.hv.add(rasgeleYon(_e).multiplyScalar(g * 0.6)); h.hv.z -= g; } });
      h.ton = [0.16, 0.85, 1.5]; Object.assign(h, { s, kay: v3(), hv: v3(), taban: v3(), bq: new THREE.Quaternion() }); s += 1.22 * S * (b + profil((i + 1) / (N - 1))); return h;
    });
    this.sk = s; this.bitirKur(); this.enIz = Math.ceil((s + 16) / ARA); for (let i = 0; i < this.enIz; i++) this.iz.push(this.p.clone().add(v3(i * 0.42, i * 0.12, -i * 0.41))); this.kuy = { p: v3(), q: new THREE.Quaternion() }; this.s = this.senaryo();
  }
  bitti() { return this.bas.olu; }
  // zırh halkası kırıldı: pullar ve diken kopar, altından iskelet çıkar, sarsıntı gövdeye yayılır
  koptu(h) {
    const b = this.S * h.b; G.efekt.patlama(h.p, 2.6, [1.2, 3, 5]); G.ses.cal('buzKir', 0, h.p.x, h.p.z); h.hv.add(rasgeleYon(_e).multiplyScalar(30)); G.hat.sok(h.p, 0.35);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + rnd(0.4); _a.set(Math.sin(a) * 1.35 * b, Math.cos(a) * 1.35 * b, 0).applyQuaternion(h.bq); G.fizik.ekle({ ad: 'lev_pul', p: v3().copy(h.p).add(_a), v: v3().copy(_a).normalize().multiplyScalar(rnd(9, 19)).add(this.v.clone().multiplyScalar(0.25)), q: h.bq.clone().multiply(_q.setFromAxisAngle(Z, -a)), av: rasgeleYon(v3()).multiplyScalar(rnd(2, 6)), s: b * rnd(0.7, 1), r: b * 0.7, m: b, o: rnd(2.5, 4.5), ton: h.ton }); }
    G.fizik.kirinti('kristal', h.p, 12, 2.4, { ton: [0.25, 0.5, 0.65], guc: 16, sic: 0, boy: [0.1, 0.3] }); this.yuzgecKopar(h);
    if (!this.bas.olu) G.silah.vur(this.bas, (105 * bossCan()) / Math.max(0.2, 1 - this.bas.zirh), this.bas.p, { sessiz: true });
  }
  yuzgecKopar(h) { const y = YUZGEC[h.i]; if (!y) return; for (const [ad, x] of [['lev_yuzgecR', 1], ['lev_yuzgecL', -1]]) { _a.set(1.3 * x * h.b * this.S, 0, 0).applyQuaternion(h.bq).add(h.p); G.fizik.ekle({ ad, p: _a.clone(), v: v3(x * 7, 3, 0).applyQuaternion(h.bq).add(this.v.clone().multiplyScalar(0.2)), q: h.bq.clone(), av: rasgeleYon(v3()).multiplyScalar(1.6), s: this.S * y, r: 2.5 * y, m: 9, o: 5, ton: h.ton, isi: 0.5 }); } }

  hareket(dt) {
    const o = G.oyuncu, t = this.t, S = this.S; let mx = 48, hiz = 2.4; const onceki = _e.copy(this.p);
    if (this.mod === 'giris' && t < 3.3) { GIRIS(smooth(0, 1, t / 3.3) * 0.35 + (t / 3.3) * 0.65, this.p); if (dt > 0) this.v.copy(this.p).sub(onceki).divideScalar(dt).clampLength(0, 130); }
    else {
      if (this.mod === 'giris') { _a.set(0, 6.5, -58); mx = 70; hiz = 2; }
      else if (this.mod === 'dolas') _a.set(Math.sin(t * 0.62) * 35, 3 + Math.sin(t * 1.02 + 1) * 13, -66 + Math.sin(t * 0.45) * 18);
      else if (this.mod === 'nefes') { _a.set(Math.sin(t * 0.5) * 8, 7 + Math.sin(t * 0.9) * 1.5, -50); mx = 40; }
      else if (this.mod === 'hucum') { _a.copy(this.hd); if (this.p.z > -5) this.hd.y = Math.min(this.hd.y, -170); /* sıyırdıktan sonra kameranın altına dalar */ mx = 98; hiz = 3.2; }
      else if (this.mod === 'cember') { this.don += dt * 2.55; const a = this.don + 0.42; _a.set(this.cm.x + Math.cos(a) * 17.5, this.cm.y + Math.sin(a) * 13.5, -56 + Math.sin(this.don * 0.5) * 5); mx = 62; hiz = 6; }
      if (this.olu) { _a.set(this.p.x + Math.sin(t * 5) * 3, this.p.y - 5, -72); mx = 9; hiz = 1.2; }
      _b.copy(_a).sub(this.p); const u = _b.length(); _b.normalize().multiplyScalar(Math.min(mx, u * 2.6)); this.v.lerp(_b, 1 - Math.exp(-hiz * dt)); this.p.addScaledVector(this.v, dt);
    }
    // yol: 0,6 birim aralıklı noktalar
    let son = this.iz[0]; while (son.distanceTo(this.p) > ARA) { const y = this.iz.length >= this.enIz ? this.iz.pop() : v3(); y.copy(son).add(_c.copy(this.p).sub(son).setLength(ARA)); this.iz.unshift(y); son = y; }
    // kafa yönelimi: yüzerken gittiği yöne, saldırırken oyuncuya
    const baksin = this.mod === 'nefes' || (this.mod === 'giris' && t > 3.6) ? 1 : this.mod === 'dolas' ? 0.5 : this.mod === 'cember' ? 0.35 : 0; _d.copy(this.v); if (_d.lengthSq() < 4) _d.copy(o.p).sub(this.p); _d.normalize().lerp(_c.copy(o.p).sub(this.p).normalize(), baksin).normalize(); if (this.olu) _d.set(Math.sin(t), -0.5, 1).normalize();
    bak(_q2, _d, clamp(-this.v.x * 0.006, -0.5, 0.5)); this.q.slerp(_q2, 1 - Math.exp(-6.5 * dt)); this.bas.p.set(0, 0, -1.6).applyQuaternion(this.q).add(this.p); this.geri = damp(this.geri, 0, 7, dt);
    const ac = this.ac ? 1 : this.mod === 'hucum' ? 0.55 : 0.14 + Math.sin(t * 2) * 0.09; this.cene = damp(this.cene, ac + this.geri * 0.4, this.ac ? 9 : 6, dt); this.yele = damp(this.yele, this.ac ? 1 : this.mod === 'hucum' ? -0.05 : this.mod === 'nefes' ? 0.75 : 0.32 + 0.1 * Math.sin(t * 1.7), 5, dt); this.ofke = damp(this.ofke, this.ac || this.mod === 'hucum' || this.bas.hp < this.bas.mhp * 0.35 ? 1 : 0, 4, dt); this.bas.zirh = this.ac ? 0 : 0.62;
    // gövde
    this.gen = damp(this.gen, this.olu ? 1.5 : this.mod === 'cember' ? 1.1 : this.mod === 'hucum' ? 0.4 : 6.2, this.mod === 'hucum' ? 3 : 1.6, dt); this.faz += dt * (this.olu ? 0.7 : 2.0 + this.v.length() * 0.028); const L = this.seg, n = L.length, K = 210, K0 = 24, C = 3.0, d1 = Math.min(dt, 0.03);
    for (let i = 0; i < n; i++) { const h = L[i], on = i ? L[i - 1].kay : null, ar = i < n - 1 ? L[i + 1].kay : null; _c.copy(h.kay).multiplyScalar(-K0 - (on ? K : 0) - (ar ? K : 0)); if (on) _c.addScaledVector(on, K); if (ar) _c.addScaledVector(ar, K); h.hv.addScaledVector(_c, d1).multiplyScalar(Math.exp(-C * d1)); }
    for (const h of L) { h.kay.addScaledVector(h.hv, d1); h.kay.clampLength(0, 5); }
    _d.set(0, 1, 0).applyQuaternion(this.q); let ob = this.p; for (let i = 0; i <= n; i++) {                        // çerçeveyi kafadan kuyruğa paralel taşı
      const h = i < n ? L[i] : this.kuy, s = i < n ? h.s : this.sk; this.yolda(s, _a); this.yolda(s + 2, _b); _c.copy(this.yolda(Math.max(0, s - 2), _e)).sub(_b).normalize(); _d.addScaledVector(_c, -_d.dot(_c)).lerp(Y, 0.05).normalize(); _d.addScaledVector(_c, -_d.dot(_c)).normalize(); const sag = _b.crossVectors(_c, _d), A = this.gen * smooth(3, 46, s);
      const bw = smooth(1.5 * this.S, 9.5 * this.S, s); if (bw < 1) _a.lerp(_e.set(0, -0.06 * s, s).applyQuaternion(this.q).add(this.p), 1 - bw); // boyun: kafanın baktığı yöne kıvrılarak bağlanır
      h.p.copy(_a).addScaledVector(sag, A * Math.sin(s * 0.165 - this.faz)).addScaledVector(_d, A * 0.62 * Math.sin(s * 0.118 - this.faz * 0.8 + 1.3)); if (i < n) h.p.add(h.kay);
    }
    _d.set(0, 1, 0).applyQuaternion(this.q); for (let i = 0; i <= n; i++) { const h = i < n ? L[i] : this.kuy, a = i ? L[i - 1].p : ob, b = i < n - 1 ? L[i + 1].p : i < n ? this.kuy.p : h.p; _c.copy(a).sub(b).normalize(); _d.addScaledVector(_c, -_d.dot(_c)).normalize(); const sag = _b.crossVectors(_c, _d); _m.makeBasis(sag, _d, _a.copy(_c).negate()); (i < n ? h.bq : h.q).setFromRotationMatrix(_m); }
    if (this.olu || o.olu) return; for (const h of L) if (!h.olu && h.p.distanceToSquared(o.p) < (h.r + 1.0) ** 2) { if (o.hasar(24, h.p, 'carpisma')) o.savur(h.p, 30); } if (this.bas.p.distanceToSquared(o.p) < 30) { if (o.hasar(34, this.p, 'carpisma')) o.savur(this.p, 40); }
  }
  yolda(s, c) { const k = s / ARA, a = Math.min(this.iz.length - 2, Math.floor(k)); return c.lerpVectors(this.iz[a], this.iz[a + 1], Math.min(1, k - a)); }
  kukre(g = 1) { G.ses.cal('kukreme', 0, this.p.x, this.p.z); G.sarsinti = Math.min(1.1, G.sarsinti + 0.7 * g); this.agiz(_a); G.hat.sok(_a, 1.1 * g); for (let i = 0; i < 26; i++) { rasgeleYon(_b).multiplyScalar(9); _b.add(_c.set(0, 0, -1).applyQuaternion(this.q).multiplyScalar(rnd(14, 38))); G.efekt.bulut(_a, _b.x, _b.y, _b.z, [0.22, 0.34, 0.42], rnd(0.8, 1.7), 0.8, rnd(3, 6.5), 3); } G.fizik.patlama(this.p, 60, 12); }
  agiz(c) { return c.set(0, -0.45, -4.1).multiplyScalar(this.S).applyQuaternion(this.q).add(this.p); }

  *senaryo() {
    if (this.mod === 'giris') { yield 4.0; this.ac = true; this.kukre(1.2); yield 1.5; this.ac = false; yield 0.5; } this.mod = 'dolas'; const az = this.bas.hp < this.bas.mhp * 0.5;
    for (let j = 0; j < 2; j++) { for (const s of this.seg) if (!s.olu && s.p.z < -20 && s.i % 3 !== j) { G.silah.dusmanAt(s.p, G.silah.nisanla(s.p, 0.02, 0.2), 42, { c: BUZ, r: 0.72, d: 10 }); if (s.i % 2 === 0) G.ses.cal('dusmanAt', 0, s.p.x, s.p.z); yield 0.10; } yield 0.6; this.ac = true; yield 0.25; koni(this.agiz(_a), G.silah.nisanla(this.p, 0, 0.2), 12, 0.12, 44, 0, { c: BUZ, r: 0.8 }); koni(_a, G.silah.nisanla(this.p, 0, 0.2), 8, 0.05, 38, 0, { c: BUZ, r: 0.8 }); G.ses.cal('dusmanAgir', 0, this.p.x, this.p.z); this.geri = 0.6; yield 0.3; this.ac = false; yield 0.9; }
    yield* this.hucumEt(az ? 2 : 1);
    // çember: gövdesiyle halka kurar, içinden sarmal bir ateş tüneli geçer
    this.cm = v3(G.oyuncu.p.x * 0.3, 2.2, 0); this.don = Math.atan2(this.p.y - this.cm.y, this.p.x - this.cm.x); this.mod = 'cember'; yield 2.6; G.ses.cal('uyari'); for (let k = 0; k < 54; k++) { const s = this.seg[(k * 5) % this.N]; if (!s.olu && s.p.z < -22) { const f = 0.5 + 0.44 * Math.sin(k * 0.31); _b.set(lerp(this.cm.x, s.p.x, f), lerp(this.cm.y, s.p.y, f), 0).sub(s.p); G.silah.dusmanAt(s.p, _b, 44, { c: BUZ, r: 0.72, d: 10 }); if (k % 2 === 0) G.ses.cal('dusmanAt', 0, s.p.x, s.p.z); } yield 0.085; } yield 0.6;
    // nefes: kobra gibi dikilir, çenesi ikiye ayrılır
    this.mod = 'nefes'; yield 1.3; this.ac = true; this.kukre(0.8); yield 0.8; const n = v3().copy(G.oyuncu.p); this.isin(o => this.agiz(o), (f, o) => { n.x = damp(n.x, G.oyuncu.p.x, 1.25, G.dt); n.y = damp(n.y, G.oyuncu.p.y, 1.25, G.dt); return o.copy(n).setZ(5); }, 1.15, 3.2, 1.5, 22, [0.6, 2.2, 4]);
    for (let i = 0; i < 6; i++) { yield 0.72; if (i > 1) koni(this.agiz(_a), _b.set(0, -0.05, 1), 10, 0.26, 36, i * 0.3, { c: BUZ, r: 0.7 }); } yield 0.9; this.ac = false; this.mod = 'dolas'; yield 1.2;
  }
  *hucumEt(say) { // oyuncunun yanından geçip arkaya dolanır
    for (let j = 0; j < say; j++) {
      this.kukre(0.7); G.ui.uyar('HÜCUM'); const h = G.oyuncu.p.clone().add(v3(rnd(-3, 3), rnd(-2, 2), 0)); this.hd = v3(isaret() * rnd(18, 34), 58, -112); this.mod = 'hucum'; yield 1.45; const yon = h.clone().sub(this.p).normalize(); for (let i = 0; i < 9; i++) { G.efekt.simsek(this.p, h.clone().addScaledVector(yon, 30), [3, 0.4, 0.5], 0.14); if (i === 2) G.ses.cal('uyari'); yield 0.09; }
      this.hd = h.clone().addScaledVector(yon, 150); G.ses.cal('gecisUgultu', 0, this.p.x); yield 4.6; const u = v3(isaret() * 62, 46, -300); this.p.copy(u); this.v.set(0, 0, 0); for (let i = 0; i < this.iz.length; i++) this.iz[i].set(u.x + Math.sign(u.x) * i * 0.4, u.y + i * 0.2, u.z - i * 0.4); this.mod = 'dolas'; yield 2.2;
    }
  }
  // ölüm: patlama kuyruktan kafaya yürür
  olumGuncelle(dt) {
    const k = Math.floor((this.olum + dt) / 0.115); if (this.pk === undefined) this.pk = 0; while (this.pk < k && this.pk < this.N) { const h = this.seg[this.N - 1 - this.pk++]; if (!h.olu) { h.olu = true; this.koptu(h); } else { G.efekt.patlama(h.p, 2, [1.2, 3, 5]); } G.sarsinti = Math.min(0.9, G.sarsinti + 0.15); }
    if (this.olum + dt > 3.0 && !this.bitis) { G.fizik.ekle({ ad: 'lev_ceneR', p: this.p.clone(), v: v3(9, -6, 6), q: this.q.clone(), av: v3(1, 2, 1), s: this.S, r: 3, m: 12, o: 5, ton: this.bas.ton }); G.fizik.ekle({ ad: 'lev_ceneL', p: this.p.clone(), v: v3(-9, -6, 6), q: this.q.clone(), av: v3(1, -2, -1), s: this.S, r: 3, m: 12, o: 5, ton: this.bas.ton }); G.fizik.ekle({ ad: 'lev_bas', p: this.p.clone(), v: v3(0, 3, 9), q: this.q.clone(), av: v3(0.9, 0.3, 0.5), s: this.S, r: 5, m: 40, o: 5.5, ton: [0.1, 0.3, 0.5], isi: 0.7 }); }
    super.olumGuncelle(dt);
  }
  ciz() {
    if (this.bitis) return; const c = G.cizim, S = this.S, h = this.bas, t = h.ton, w = this.t, sar = _e.set(0, 0, 1).applyQuaternion(this.q).multiplyScalar(this.geri * 1.3), P = _d.copy(this.p).add(sar), hs = h.fx[1] * 0.6, can = this.olu ? 0.3 + 0.7 * (Math.sin(w * 40) > 0) : 1;
    c.ciz('lev_bas', P, this.q, S, [h.fx[0], hs, (0.75 + this.cene * 1.6) * can, 0], t); const g = this.ofke; c.ciz('lev_goz', P, this.q, S, [0, 0, (1 + g * 0.9) * can, 0], [lerp(KEHRIBAR[0], OFKE[0], g), lerp(KEHRIBAR[1], OFKE[1], g), lerp(KEHRIBAR[2], OFKE[2], g)]);
    _a.set(0, -0.32, 0.1).multiplyScalar(S).applyQuaternion(this.q).add(P); const ac = clamp(this.cene, 0, 1.3), yan = Math.max(0, ac - 0.35) * 0.42; for (const [ad, x] of [['lev_ceneR', -1], ['lev_ceneL', 1]]) { _q.copy(this.q).multiply(_q2.setFromAxisAngle(Y, x * yan)).multiply(_q2.setFromAxisAngle(X, -ac * 0.60 - 0.02)); c.ciz(ad, _a, _q, S, [h.fx[0], hs, 0.4 + ac * 0.7, 0], t); }
    for (const f of YELE) { const k = Math.cos(f) > 0.3 ? 1 : 0.8; _a.set(Math.sin(f) * 1.15, Math.cos(f) * 1.1 - 0.05, 2.0).multiplyScalar(S).applyQuaternion(this.q).add(P); _q.copy(this.q).multiply(_q2.setFromAxisAngle(Z, -f)).multiply(_q2.setFromAxisAngle(X, -(0.16 + this.yele * 0.92 + Math.sin(w * 3 + f * 2) * 0.05))); c.ciz('lev_yele', _a, _q, S * k * 0.92, [h.fx[0] * 0.6, hs, (0.10 + this.yele * 0.36 + g * 0.1) * can, 0], t); }
    for (const s of this.seg) {
      if (s.p.distanceToSquared(G.kamera.position) < (s.r + 2.5) ** 2) continue; // merceğin içine giren halka çizilmez
      const b = S * s.b, nb = 0.62 + 0.5 * Math.sin(w * 5 - s.i * 0.6) + g * 0.4; if (s.olu) { c.ciz('lev_kemik', s.p, s.bq, b, [0, 0.5, (0.9 + 0.5 * Math.sin(w * 9 - s.i)) * can, 0], [1.7, 0.42, 0.5]); continue; }
      c.ciz('lev_segman', s.p, s.bq, b, [s.fx[0], s.fx[1], nb * can, 0], s.ton); const t1 = s.i / this.N, dk = b * (0.62 + 0.55 * Math.sin(Math.PI * clamp(t1 * 1.5 + 0.12))); _a.set(0, 1.3 * b, 0.15 * b).applyQuaternion(s.bq).add(s.p); c.ciz('lev_diken', _a, s.bq, dk * 0.62, [s.fx[0], s.fx[1], 0.25 + nb * 0.25, 0], s.ton);
      const y = YUZGEC[s.i]; if (y) { const cp = Math.sin(this.faz * 1.25 - s.i * 0.35) * 0.42 + (this.mod === 'hucum' ? -0.35 : this.ac ? 0.5 : 0.12); for (const [ad, x] of [['lev_yuzgecR', 1], ['lev_yuzgecL', -1]]) { _a.set(1.22 * x * b, 0.1 * b, 0).applyQuaternion(s.bq).add(s.p); _q.copy(s.bq).multiply(_q2.setFromAxisAngle(Z, cp * x)).multiply(_q2.setFromAxisAngle(Y, (this.mod === 'hucum' ? -0.55 : 0.05) * x)); c.ciz(ad, _a, _q, S * y, [s.fx[0], s.fx[1], 0.16 + nb * 0.22, 0], s.ton); } }
    }
    c.ciz('lev_kuyruk', this.kuy.p, this.kuy.q, S * 0.56, [0, 0, 0.35 * can, 0], t); if (this.ac && Math.random() < 0.6) { this.agiz(_a); G.efekt.bulut(_a, rnd(-3, 3), rnd(-4, 1), 14, [0.25, 0.7, 1.1], 0.7, 0.5, 2.6, 3); }
  }
}
const YUZGEC = { 3: 0.86, 9: 0.62, 15: 0.42 }, GIRIS = bez([v3(75, 32, -290), v3(46, -22, -40), v3(-40, -10, -26), v3(-34, 16, -78)]);
