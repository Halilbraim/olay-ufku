// Dört boss. Her biri vurulabilir parçalardan kurulur; saldırılar üreteç (generator) olarak yazılır.
import * as THREE from 'three';
import { G } from './g.js';
import { Boss, bossCan } from './bosstaban.js';
import { Leviathan } from './leviathan.js';
import { hedef, bak, koni, kaya, sinek, diken, taretAt, zor, KIZIL, MAGENTA, TURUNCU, MOR, BUZ, suru, yol } from './dusman.js';
import { clamp, damp, rnd, rndi, pick, isaret, v3, TAU, rasgeleYon, parcaUzaklik2, smooth, lerp } from './yardimci.js';

const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);

const _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4(), KS = 1.9;
// ================================================================== 1. ÖĞÜTÜCÜ
class Ogutucu extends Boss {
  constructor() {
    super('ÖĞÜTÜCÜ', 'Kuşağı yiyen maden makinesi'); this.S = 2.15; this.boy = 18; this.a = 0; this.w = 0.16; this.dis = 0; this.agiz = 0;
    this.ceneA = 0; this.kol = [0, 1, 2, 3].map(i => this.ekle({ ad: 'ogutucu_alt', tur: 'parca', hp: 430, r: 3.5, i, ton: [1.2, 0.55, 0.1], ganimet: { hurda: 4 }, kok: v3(), dir: v3(), bas: v3(), bv: v3(), q1: new THREE.Quaternion(), q2: new THREE.Quaternion(), tep: 0, vuruldu: (h, d) => h.bv.add(rasgeleYon(_d).multiplyScalar(Math.min(22, d * 0.12))), oldu: h => { G.efekt.patlama(h.p, 4.5, [7, 2.6, 0.6]); G.silah.kirinti(h.p, 26, 4); G.fizik.dagit('ogutucu_alt', h.dir, h.q2, KS, { v: h.bv, guc: 12, ton: h.ton, sic: 1.2, omur: 1.5, patla: h.p }); G.fizik.dagit('ogutucu_ust', h.kok, h.q1, KS, { guc: 9, ton: h.ton, sic: 0.8, omur: 1.4 }); G.ses.cal('metalKop', 0, h.p); G.hat.sok(h.p, 0.8); G.ses.cal('patlaBuyuk', 0, h.p); G.yavas = 0.25; G.sarsinti = 1; }, ciz: () => {} }));
    this.cek = this.ekle({ ad: 'cekirdek', tur: 'cekirdek', hp: 2500, r: 5.2, kapali: true, ton: [1.4, 0.5, 0.08], xp: 0, ciz: () => {}, oldu: () => {} }); this.bitirKur(); this.s = this.senaryo();
  }
  get kalan() { return this.kol.filter(k => !k.olu).length; }
  bitti() { return this.cek.olu; }
  dagil() { G.fizik.dagit('ogutucu', this.p, this.q, this.S, { guc: 15, ton: [1.3, 0.6, 0.1], sic: 1.6, isi: 1, omur: 2.2 }); for (let i = 0; i < 4; i++) { rasgeleYon(_b); G.fizik.ekle({ ad: 'ogutucu_cene', p: this.p.clone().addScaledVector(_b, 9), v: v3().copy(_b).multiplyScalar(rnd(14, 24)), av: rasgeleYon(v3()).multiplyScalar(2), s: this.S, r: 4, m: 40, o: 6, ton: [1.3, 0.6, 0.1], sic: 1 }); } }
  hareket(dt) {
    const f2 = this.kalan === 0; this.p.z = damp(this.p.z, f2 ? -58 : -68, 1.1, dt); this.p.x = Math.sin(this.t * 0.31) * (f2 ? 13 : 8); this.p.y = 1.5 + Math.sin(this.t * 0.47) * 4;
    this.w = damp(this.w, f2 ? 0.7 : 0.16 + (4 - this.kalan) * 0.07, 1, dt); this.a += this.w * dt; this.dis -= dt * (1.2 + this.agiz * 5); this.agiz = damp(this.agiz, f2 ? 1 : this.yut ? 0.8 : 0.1, 3, dt);
    this.ceneA = damp(this.ceneA, f2 ? 1.12 + Math.sin(this.t * 2.3) * 0.12 : this.yut ? 1 : 0.06 + 0.05 * Math.sin(this.t * 3), this.yut || f2 ? 4 : 2.6, dt);
    for (const k of this.kol) this.kolCoz(k, dt);
    this.cek.kapali = !f2; this.cek.p.copy(this.p); this.cek.p.z += f2 ? 5 : 0; if (this.yut && !G.oyuncu.olu) { G.oyuncu.dis.x += (this.p.x - G.oyuncu.p.x) * dt * 1.5; G.oyuncu.dis.y += (this.p.y - G.oyuncu.p.y) * dt * 1.5; if (Math.random() < 0.7) { _a.set(rnd(-20, 20), rnd(-12, 12), rnd(-10, 6)); _b.copy(this.p).sub(_a).normalize().multiplyScalar(70); G.efekt.kivilcim(_a, _b.x, _b.y, _b.z, 1.6, 1, 0.5, 0.8, 0.05, 0.05, 0.1, 0); } }
  }
  // iki eklemli kol: başlık yaylı bir hedefi izler, dirsek kosinüs teoreminden çözülür
  kolCoz(k, dt) {
    const a = this.a + (k.i * TAU) / 4, c = Math.cos(a), s = Math.sin(a), R = 7.7 * this.S, L1 = 5 * KS, L2 = 4.2 * KS; k.kok.set(this.p.x + c * R, this.p.y + s * R, this.p.z - 1.6 * this.S);
    const u = 9.5 + Math.sin(this.t * 0.9 + k.i * 1.7) * 3.2, w = Math.sin(this.t * 0.7 + k.i * 2.4) * 4.5; _a.set(k.kok.x + c * u - s * w, k.kok.y + s * u * 0.8 + c * w, this.p.z + 9 + Math.sin(this.t * 1.3 + k.i) * 3 - k.tep * 6); k.tep = damp(k.tep, 0, 6, dt); if (k.bas.lengthSq() === 0 || k.bas.distanceToSquared(_a) > 2500) k.bas.copy(_a);
    const d1 = Math.min(dt, 0.03); _b.copy(_a).sub(k.bas).multiplyScalar(34).addScaledVector(k.bv, -7); k.bv.addScaledVector(_b, d1); k.bas.addScaledVector(k.bv, d1);
    _c.copy(k.bas).sub(k.kok); const D = clamp(_c.length(), 3, (L1 + L2) * 0.985); _c.normalize(); k.p.copy(k.kok).addScaledVector(_c, D); const x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)); _d.set(c, s, -0.7).addScaledVector(_c, -_c.dot(_d)).normalize(); k.dir.copy(k.kok).addScaledVector(_c, x).addScaledVector(_d, y);
    const yonel = (q, A, B, on) => { _a.copy(B).sub(A).normalize(); _b.copy(on).addScaledVector(_a, -on.dot(_a)).normalize().negate(); _m.makeBasis(_a, _c.crossVectors(_b, _a), _b); q.setFromRotationMatrix(_m); }; yonel(k.q1, k.kok, k.dir, Z); yonel(k.q2, k.dir, k.p, _d.copy(G.oyuncu.p).sub(k.p).normalize());
  }
  *kayaFirlat(n) { for (let i = 0; i < n; i++) { _a.copy(this.p); _a.z += 8; const v = _b.copy(G.oyuncu.p).add(_c.set(rnd(-5, 5), rnd(-4, 4), 0)).sub(_a).normalize().multiplyScalar(48 + G.dongu * 10); kaya({ kopma: true, b: rnd(1.5, 3.2), cins: Math.random() < 0.25 ? 'kor' : 'tas', p: _a, v }); G.efekt.patlama(_a, 1.6, [5, 2, 0.6]); G.ses.cal('dusmanAgir', 0, _a); yield 0.42; } }
  *senaryo() {
    if (this.t < 2) yield 4.2; const can = this.kol.filter(k => !k.olu);
    if (can.length) {
      for (let j = 0; j < 3; j++) { for (const k of this.kol) if (!k.olu) { for (let i = 0; i < 3; i++) { if (k.olu) break; _a.copy(k.p); _a.z += 7; k.tep = 1; G.silah.dusmanAt(_a, G.silah.nisanla(_a, 0.02, 0.3), 46, { c: TURUNCU, r: 0.75, d: 10 }); G.ses.cal('dusmanAt', 0, k.p); yield 0.12; } yield 0.16; } yield 0.35; }
      yield 0.8; const l = this.kol.filter(k => !k.olu).slice(0, 2); // iki kol lazerle süpürür
      l.forEach((k, i) => { const s = i ? -1 : 1; this.isin(o => (k.olu ? null : o.copy(k.p)), (f, o) => o.set(lerp(-17 * s, 17 * s, smooth(0, 1, f)), G.oyuncu.p.y * 0.0 + (i ? -3 : 4), 6), 1.25, 2.1, 0.85, 20, [3.8, 1.2, 0.25]); }); yield 3.8;
      this.yut = true; G.ses.cal('uyari'); yield 1.2; yield* this.kayaFirlat(5); this.yut = false; yield 1.3;
    } else {
      for (let i = 0; i < 34; i++) { _a.copy(this.p); _a.z += 9; for (let k = 0; k < 3; k++) { const a = i * 0.29 + (k * TAU) / 3; _b.set(Math.cos(a) * 0.24, Math.sin(a) * 0.17, 1); G.silah.dusmanAt(_a, _b, 40, { c: TURUNCU, r: 0.72 }); } if (i % 3 === 0) G.ses.cal('dusmanAt', 0, this.p); yield 0.11; }
      yield 0.8; yield* this.kayaFirlat(6); yield 0.7; this.isin(o => o.copy(this.p), (f, o) => o.set(Math.sin(f * 7) * 16, lerp(-8, 8, f), 6), 1.1, 2.6, 1.3, 24, [4, 1.2, 0.25]); yield 4; for (let i = 0; i < 3; i++) { koni(_a.copy(this.p), G.silah.nisanla(this.p, 0, 0.2), 14, 0.1 + i * 0.05, 42, i * 0.2, { c: MAGENTA, r: 0.75 }); G.ses.cal('dusmanAgir', 0, this.p); yield 0.55; } yield 0.8;
    }
  }
  ciz() {
    const c = G.cizim, s = this.S, fx = [this.cek.fx[0] * 0.5, 1 - this.hp / this.mhp, 0.7 + this.agiz * 1.6, 0]; _q.setFromAxisAngle(Y, Math.PI); this.q.setFromAxisAngle(Z, this.a).multiply(_q); if (this.bitis) return;
    c.ciz('ogutucu', this.p, this.q, s, fx, [1.3, 0.6, 0.1]); _q2.setFromAxisAngle(Z, this.dis).multiply(_q); for (let i = 0; i < 3; i++) { _a.copy(this.p); _a.z += (0.9 - i * 1.15) * s; _q2.setFromAxisAngle(Z, this.dis * (i % 2 ? -1 : 1) + i).multiply(_q); if (i < 2) c.ciz('ogutucu_dis', _a, _q2, s * (1 - i * 0.18), fx, KIZIL); }
    for (let i = 0; i < 4; i++) { _q2.setFromAxisAngle(Z, (i * TAU) / 4 + TAU / 8); _a.set(0, 5.25, -2.75).multiplyScalar(s).applyQuaternion(_q2).applyQuaternion(this.q).add(this.p); _q.copy(this.q).multiply(_q2).multiply(_q3.setFromAxisAngle(X, this.ceneA * 2.0)); c.ciz('ogutucu_cene', _a, _q, s, fx, [1.3, 0.6, 0.1]); }
    for (const k of this.kol) { const f = [k.fx[0], k.fx[1], 1.2 + Math.sin(this.t * 7 + k.i) * 0.3 + k.tep * 2, 0]; if (!k.olu) { c.ciz('ogutucu_ust', k.kok, k.q1, KS, f, k.ton); c.ciz('ogutucu_alt', k.dir, k.q2, KS, f, k.ton); } else if (Math.random() < 0.3) G.efekt.bulut(k.kok, rnd(-3, 3), rnd(-3, 3), 4, [2, 0.7, 0.2], 0.7, 0.8, 2.6, 2); }
    if (!this.cek.olu) { _q2.setFromAxisAngle(Y, this.t * 1.3); c.ciz('cekirdek', this.cek.p, _q2, 2.3, [this.cek.fx[0], 0, this.cek.kapali ? 0.4 : 1.3 + Math.sin(this.t * 8) * 0.4, 0], this.cek.ton); }
  }
}

// ================================================================== 3. AMİRAL GEMİSİ
class Amiral extends Boss {
  constructor() {
    super('KARA SANCAK', 'Yanan filonun amiral gemisi'); this.S = 1.45; this.boy = 34; this.p.set(-150, -4, -210); this.yaw = Math.PI / 2; this.hy = Math.PI / 2; this.faz = 1; this.doldur = 0;
    const T = (l, i) => this.ekle({ ad: 'taret', tur: 'parca', yan: true /* taretler can çubuğuna girmez: gemi onlar dururken de yenilir */, yerel: v3(...l), hp: 150, r: 2.5, s: 2.1, ton: [1.1, 0.15, 0.1], bek: 1 + i * 0.35, xp: 4, ganimet: { hurda: 2 }, i, ciz: h => { if (this.bitis) return false; G.cizim.ciz('taret', h.p, h.q, h.s, h.fx, h.ton); }, oldu: h => { G.efekt.patlama(h.p, 3, [7, 2.2, 0.5]); G.silah.kirinti(h.p, 14, 2.6, null, [0.25, 0.2, 0.2]); G.ses.cal('patlaBuyuk', 0, h.p); G.sarsinti = Math.min(1, G.sarsinti + 0.4); }, guncelle: (h, dt) => { bak(_q, _a.copy(G.oyuncu.p).sub(h.p).normalize()); h.q.slerp(_q, 1 - Math.exp(-5 * dt)); if (!this.olu && this.t > 5 && !this.sus) taretAt(h, dt, 3.1); } });
    this.tar = [[0, 4.1, -18], [0, 4.4, -9], [0, 4.6, 1], [6.1, 1.5, -10], [6.4, 1.5, 0], [6.6, 1.6, 10], [6.2, -2.4, -5], [6.5, -2.4, 6]].map(T);
    this.jen = [[0, 8.5, -4], [0, -7.5, -6], [2, 12.8, 15]].map((l, i) => this.ekle({ ad: 'kapi_dugum', tur: 'parca', yerel: v3(...l), hp: 330, r: 3.4, s: 2.3, i, ton: [0.4, 0.9, 2], xp: 8, ganimet: { hurda: 3 }, oldu: h => { G.efekt.patlama(h.p, 4.5, [2, 3.4, 7]); G.hat.sok(h.p, 0.9); G.ses.cal('patlaBuyuk', 0, h.p); G.yavas = 0.25; } }));
    for (const j of this.jen) j.ciz = h => { if (this.bitis) return false; _q.setFromAxisAngle(Y, this.t * 1.4 + h.i); G.cizim.ciz('kapi_dugum', h.p, _q, h.s, h.fx, h.ton); };
    this.top = this.ekle({ ad: 'cekirdek', tur: 'cekirdek', yerel: v3(0, -2, -35.5), hp: 3000, r: 4.6, s: 1.7, kapali: true, ton: [1.6, 0.25, 0.15], xp: 0, oldu: () => {}, ciz: h => { if (this.bitis) return; _q.setFromAxisAngle(Y, this.t * 1.6); G.cizim.ciz('cekirdek', h.p, _q, h.s * (1 + this.doldur * 0.5), [h.fx[0], 0, h.kapali ? 0.15 : 0.7 + this.doldur * 3, 0], h.ton); } });
    this.bitirKur(); this.s = this.senaryo();
  }
  bitti() { return this.top.olu; }
  dagil() { _a.set(0, 0, 4).applyQuaternion(this.q).add(this.p); G.fizik.dagit('amiral', this.p, this.q, this.S, { guc: 13, ton: [1.3, 0.22, 0.12], sic: 1.6, isi: 1, omur: 2.4, patla: _a.clone() }); }
  hareket(dt) {
    if (this.faz === 1 && this.jen.every(j => j.olu)) { this.faz = 2; this.hy = Math.PI; this.top.kapali = false; this.gec = 1; G.hikaye.olay('faz2'); G.ui.duyuru('KALKAN DÜŞTÜ', 'Ana top açıkta: burnuna ateş et', 'uyari'); G.ses.cal('kalkanKir', 0, this.p); this.s = this.senaryo(); this.bekle = 3.2; this.isinlar.length = 0; }
    const f2 = this.faz === 2; _a.set(f2 ? Math.sin(this.t * 0.35) * 11 : Math.sin(this.t * 0.22) * 26, f2 ? 3 + Math.sin(this.t * 0.5) * 4 : -3 + Math.sin(this.t * 0.4) * 3, f2 ? -118 : -104); if (this.olu) _a.set(this.p.x, this.p.y - 12, -120);
    for (const k of ['x', 'y', 'z']) this.p[k] = damp(this.p[k], _a[k], this.t < 6 ? 0.75 : 1.1, dt); this.yaw = damp(this.yaw, this.hy, 0.95, dt); this.q.setFromAxisAngle(Y, this.yaw).multiply(_q.setFromAxisAngle(Z, Math.sin(this.t * 0.5) * 0.05 + (this.olu ? this.olum * 0.12 : 0)));
    for (const h of this.parca) if (h.yerel) h.p.copy(h.yerel).multiplyScalar(this.S).applyQuaternion(this.q).add(this.p); this.doldur = damp(this.doldur, this.yuk ? 1 : 0, 3, dt); this.top.zirh = this.yuk ? 0 : 0.35;
  }
  *senaryo() {
    if (this.t < 2) yield 5.5;
    if (this.faz === 1) {
      yield 2.4; { // sıralı mermi duvarı, bir boşlukla
        const gx = rnd(-10, 10), gy = rnd(-4, 5); G.ui.uyar('YAYLIM ATEŞİ'); G.ses.cal('uyari'); yield 0.9; for (let y = -8; y <= 9; y += 3.6) for (let x = -16; x <= 16; x += 3.7) if (Math.hypot(x - gx, (y - gy) * 1.25) > 5.4) { _a.copy(this.p).add(_b.set(x * 2.2, y * 0.8, 9)); _c.set(x, y, 0).sub(_a); G.silah.dusmanAt(_a, _c, _c.length() / 2.3, { c: TURUNCU, r: 0.7, d: 12 }); } G.ses.cal('buyukIsin', 0, this.p); G.sarsinti = 0.6; }
      yield 2.6; suru(5, pick(['kavis', 'kanca', 'dalga'])); yield 2.2; for (let i = 0; i < 7; i++) { _a.copy(this.p).add(_b.set(rnd(-26, 26), 6, 4)); G.silah.dusmanAt(_a, _b.set(rnd(-0.5, 0.5), 0.9, 0.5), 34, { c: MOR, r: 0.9, gudum: 1.5, d: 13, o: 8 }); G.ses.cal('fuze', 0, this.p); yield 0.16; } yield 2;
    } else {
      this.yuk = true; G.ses.cal('sarjBuyuk', 0, this.p); G.ui.uyar('ANA TOP DOLUYOR'); const n = v3().copy(G.oyuncu.p); yield 0.2; this.isin(o => o.copy(this.top.p), (f, o) => { if (f <= 0) { n.x = damp(n.x, G.oyuncu.p.x, 3, G.dt); n.y = damp(n.y, G.oyuncu.p.y, 3, G.dt); } else { n.x = damp(n.x, G.oyuncu.p.x, 0.55, G.dt); n.y = damp(n.y, G.oyuncu.p.y, 0.55, G.dt); } return o.copy(n).setZ(8); }, 2.0, 2.6, 3.4, 34, [4.2, 0.7, 0.35]); yield 4.9; this.yuk = false; yield 0.5;
      for (let i = 0; i < 5; i++) { koni(this.top.p, G.silah.nisanla(this.top.p, 0, 0.25), 12, 0.07 + i * 0.045, 46, i * 0.26, { c: MAGENTA, r: 0.72 }); G.ses.cal('dusmanAgir', 0, this.p); yield 0.34; } yield 0.8; suru(6, pick(['sarmal', 'kanca'])); yield 1.6; for (let i = 0; i < 8; i++) { _a.copy(this.p).add(_b.set(rnd(-14, 14), 6, 10)); G.silah.dusmanAt(_a, _b.set(rnd(-0.6, 0.6), 0.8, 0.6), 36, { c: MOR, r: 0.9, gudum: 1.6, d: 13 }); yield 0.13; } G.ses.cal('fuze', 0, this.p); yield 1.6;
    }
  }
  ciz() {
    if (this.bitis) return; const c = G.cizim, f = 1 - this.hp / this.mhp; c.ciz('amiral', this.p, this.q, this.S, [0, f * 0.9, 1.1, 0], [1.3, 0.22, 0.12]); if (this.faz === 1) for (const j of this.jen) if (!j.olu) G.efekt.cizgi(j.p, this.top.p, 0.35, 0.4, 0.9, 2.4, 1, 0.8);
    if (f > 0.3 && Math.random() < f) { _a.set(rnd(-4, 4), 3, rnd(-26, 26)).multiplyScalar(this.S).applyQuaternion(this.q).add(this.p); G.efekt.bulut(_a, rnd(-2, 2), 6, 6, [3, 1, 0.25], rnd(0.6, 1.4), 1.5, 5, 2); }
  }
}

// ================================================================== 4. TEKİLLİK GÖZÜ
class Goz extends Boss {
  constructor() {
    super('TEKİLLİK GÖZÜ', 'İlk Işık\'ın gözcüsü'); this.S = 2.15; this.boy = 18; this.p.set(0, 5, -460); this.faz = 1; this.hl = [0, 0, 0]; this.kuyu = []; this.titre = 0; this.kap = 0; this.kirp = 6;
    this.goz = this.ekle({ ad: 'goz_kure', tur: 'cekirdek', hp: 5200, r: 7.0, zirh: 0.15, ton: [1.6, 0.85, 0.25], xp: 0, ciz: () => {}, oldu: () => {} }); this.plaka = []; this.plakaKur(8); this.bitirKur(); this.s = this.senaryo();
  }
  plakaKur(n) { for (let i = 0; i < n; i++) this.plaka.push(this.ekle({ ad: 'goz_plaka', tur: 'parca', yan: true, hp: 130, r: 3.6, i, n, ton: [1.6, 0.85, 0.25], xp: 2, skor: 120, ciz: h => { if (!this.bitis) { bak(_q, Z, h.a + Math.PI / 2); G.cizim.ciz('goz_plaka', h.p, _q, 1.5, h.fx, h.ton); } }, oldu: h => { G.efekt.patlama(h.p, 2.6, [6, 3.4, 1]); G.silah.kirinti(h.p, 14, 3, null, [0.12, 0.12, 0.14]); G.ses.cal('patlaBuyuk', 0, h.p); } })); }
  bitti() { return this.goz.olu; }
  dagil() { G.fizik.dagit('goz_kure', this.p, this.q, this.S * 0.6, { guc: 20, ton: this.goz.ton, sic: 1.8, isi: 1, omur: 2 }); G.fizik.dagit('goz_halka', this.p, this.q, 2.2, { guc: 22, ton: [1, 0.45, 2], sic: 1, isi: 1, omur: 2.2 }); }
  hareket(dt) {
    const f = this.goz.hp / this.goz.mhp; if (this.faz === 1 && f < 0.66) { this.faz = 2; this.gecis('YERÇEKİMİ KUYULARI'); this.plaka = this.plaka.filter(p => !p.olu); this.plakaKur(6); } if (this.faz === 2 && f < 0.33) { this.faz = 3; this.gecis('ZAMAN PARÇALANIYOR'); }
    _a.set(Math.sin(this.t * 0.33) * 13, 4 + Math.sin(this.t * 0.53) * 4.5, this.faz === 3 ? -64 : -82); if (this.olu) _a.copy(this.p).setZ(-85); for (const k of ['x', 'y', 'z']) this.p[k] = damp(this.p[k], _a[k], 0.9, dt);
    _b.copy(G.oyuncu.p).sub(this.p).normalize(); bak(_q, _b); this.q.slerp(_q, 1 - Math.exp(-4 * dt)); this.goz.p.copy(this.p); this.kirp -= dt; if (this.kirp < 0) this.kirp = rnd(2.2, 5); const isn = this.isinlar.length > 0; this.kap = damp(this.kap, this.t < 3.6 || this.olu || this.kapali > this.t ? 0 : this.kirp < 0.14 ? 0.05 : isn ? 1.12 : 0.74 + 0.08 * Math.sin(this.t * 1.3), this.kirp < 0.3 ? 26 : 7, dt); this.titre = damp(this.titre, 0, 2, dt); const w = this.faz === 3 ? 2 : 1; this.hl[0] += dt * 0.5 * w; this.hl[1] -= dt * 0.7 * w; this.hl[2] += dt * 0.35 * w;
    for (const p of this.plaka) { p.a = (p.i / p.n) * TAU + this.t * (0.6 + this.faz * 0.12); const R = 11.5 + Math.sin(this.t * 1.1) * 2.5; p.p.set(this.p.x + Math.cos(p.a) * R, this.p.y + Math.sin(p.a) * R * 0.85, this.p.z + 10); }
    for (let i = this.kuyu.length - 1; i >= 0; i--) { const k = this.kuyu[i]; k.t += dt; if (k.t > k.o || this.olu) { this.kuyu.splice(i, 1); continue; } k.p.lerp(k.h, 1 - Math.exp(-1.2 * dt)); const g = Math.min(1, k.t, k.o - k.t); if (Math.random() < 0.8) { const a = rnd(TAU), r = rnd(3, 6); _a.set(k.p.x + Math.cos(a) * r, k.p.y + Math.sin(a) * r, k.p.z); G.efekt.kivilcim(_a, -Math.sin(a) * 22 - Math.cos(a) * 9, Math.cos(a) * 22 - Math.sin(a) * 9, 0, 2.4 * g, 1.1 * g, 3.4 * g, 0.4, 0.08, 0.05, 0.5, 0); } G.efekt.top(k.p, 1.5 * g, [1.3, 0.5, 3], this.t * 4); const o = G.oyuncu; _b.set(k.p.x - o.p.x, k.p.y - o.p.y, 0); const u = Math.max(2, _b.length()); if (Math.abs(k.p.z) < 14) o.dis.addScaledVector(_b.normalize(), (dt * 300 * g) / u); if (u < 2.6 && Math.abs(k.p.z) < 3) o.hasar(16, k.p, 'kuyu'); for (const m of G.mermiler) { _c.copy(k.p).sub(m.p); const d2 = _c.lengthSq(); if (d2 < 500) m.v.addScaledVector(_c.normalize(), (dt * 900) / Math.max(9, d2)); } }
    if (this.faz === 3 && !this.olu) G.zamanBoss = 1 + Math.sin(this.t * 1.15) * 0.42; else G.zamanBoss = 1;
  }
  gecis(y) { this.kapali = this.t + 1.6; G.yavas = 0.6; G.beyaz = 0.6; G.hat.sok(this.p, 1.5); G.silah.mermiSil(this.p, 300, true); G.ui.duyuru(y, '', 'uyari'); G.ses.cal('kukreme', 0, this.p); G.ses.cal('patlaDev'); this.s = this.senaryo(); this.bekle = 2; this.isinlar.length = 0; G.sarsinti = 1.2; }
  *sarmal(n, kol, hz, ac, ara, c) { for (let i = 0; i < n; i++) { for (let k = 0; k < kol; k++) { const a = i * 0.21 + (k * TAU) / kol; _b.set(Math.cos(a) * ac, Math.sin(a) * ac * 0.72, 1); G.silah.dusmanAt(this.p, _b, hz, { c, r: 0.7, d: 11 }); } if (i % 3 === 0) G.ses.cal('dusmanAt', 0, this.p); yield ara; } }
  *senaryo() {
    if (this.t < 2) yield 5; const f = this.faz, C = [2.9, 1.5, 0.35];
    if (f === 1) { yield* this.sarmal(32, 3, 42, 0.23, 0.10, C); yield 0.7; for (let i = 0; i < 4; i++) { koni(this.p, G.silah.nisanla(this.p, 0, 0.25), 16, 0.06 + i * 0.05, 44, i * 0.2, { c: MAGENTA, r: 0.72 }); G.ses.cal('dusmanAgir', 0, this.p); yield 0.42; } yield 0.8; for (const s of [1, -1]) this.isin(o => o.copy(this.p), (q, o) => o.set(lerp(-18, 18, q) * s, s * 4 * Math.cos(q * 6), 6), 1.2, 2.4, 1.0, 20, [4, 2, 0.5]); yield 4.4; }
    else if (f === 2) { for (let i = 0; i < 2; i++) this.kuyu.push({ p: this.p.clone(), h: v3((i ? 1 : -1) * rnd(6, 11), rnd(-4, 5), 0), t: 0, o: 9.5 }); G.ses.cal('tekillik'); yield 1.6; yield* this.sarmal(30, 4, 40, 0.24, 0.12, MOR); yield 0.8; for (let i = 0; i < 5; i++) { diken({ p: this.p.clone().add(v3(rnd(-8, 8), rnd(-6, 6), 6)), hz: 36 }); yield 0.3; } yield 1; this.isin(o => o.copy(this.p), (q, o) => o.set(Math.cos(q * TAU * 1.25) * 13, Math.sin(q * TAU * 1.25) * 7, 6), 1.1, 3.4, 1.15, 22, [2.4, 0.9, 4]); yield 4.8; }
    else { yield* this.sarmal(46, 5, 38, 0.25, 0.10, C); yield 0.5; const gx = rnd(-9, 9), gy = rnd(-3, 4); G.ui.uyar('BOŞLUĞU BUL'); yield 0.7; for (let y = -8; y <= 9; y += 3.4) for (let x = -16; x <= 16; x += 3.5) if (Math.hypot(x - gx, (y - gy) * 1.25) > 5.2) { _a.copy(this.p); _c.set(x, y, 0).sub(_a); G.silah.dusmanAt(_a, _c, _c.length() / 1.9, { c: MAGENTA, r: 0.7 }); } G.ses.cal('buyukIsin', 0, this.p); yield 1.7; for (let k = 0; k < 3; k++) { const h = G.oyuncu.p.clone(); this.isin(o => o.copy(this.p), (q, o) => o.copy(h).setZ(8), 0.75, 0.6, 1.5, 24, [4, 2, 0.6]); yield 0.62; } yield 1.2; this.kuyu.push({ p: this.p.clone(), h: v3(0, 0, 0), t: 0, o: 6 }); yield* this.sarmal(24, 3, 46, 0.2, 0.12, MOR); yield 0.8; }
  }
  ciz() {
    if (this.bitis) return; const c = G.cizim, h = this.goz, k = this.olu ? Math.max(0.05, 1 - this.olum / 3.2) : 1; c.ciz('goz_kure', this.p, this.q, this.S * k, [h.fx[0], h.fx[1] * 0.8, 1.1 + Math.sin(this.t * 3) * 0.3 + Math.max(0, this.kap - 0.9) * 3, 0], h.ton);
    for (let i = 0; i < 2; i++) { _q.copy(this.q); if (i) _q.multiply(_q2.setFromAxisAngle(Z, Math.PI)); _q.multiply(_q2.setFromAxisAngle(X, this.kap * 0.82 - 0.14)); c.ciz('goz_kapak', this.p, _q, this.S * k, [h.fx[0] * 0.6, h.fx[1] * 0.6, 1, 0], h.ton); }
    const ek = [_a.set(1, 0.2, 0).normalize(), _b.set(0.2, 1, 0.3).normalize(), _c.set(0.5, 0.4, 1).normalize()]; for (let i = 0; i < 3; i++) { _q.setFromAxisAngle(ek[i], this.hl[i] * (1 + i * 0.3)).multiply(_q2.setFromAxisAngle(X, i * 1.1)); c.ciz('goz_halka', this.p, _q, (1.75 + i * 0.5) * k, [0, h.fx[1] * 0.6, 0.6 + (this.faz - 1) * 0.35, 0], i === 1 ? [1.0, 0.45, 2] : h.ton); }
  }
}

export const BOSSLAR = [Ogutucu, Leviathan, Amiral, Goz];
export function bossBaslat(i) { const b = new BOSSLAR[i](); G.boss = b; return b; }
