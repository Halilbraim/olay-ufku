// Dört boss. Her biri vurulabilir parçalardan kurulur; saldırılar üreteç (generator) olarak yazılır.
import * as THREE from 'three';
import { G } from './g.js';
import { hedef, bak, koni, kaya, sinek, diken, taretAt, zor, KIZIL, MAGENTA, TURUNCU, MOR, BUZ, suru, yol } from './dusman.js';
import { clamp, damp, rnd, rndi, pick, isaret, v3, TAU, rasgeleYon, parcaUzaklik2, smooth, lerp } from './yardimci.js';

const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
const bossCan = () => (1.45 + G.sektor * 0.78) * (1 + G.dongu * 1.5);

class Boss {
  constructor(ad, alt) { this.ad = ad; this.alt = alt; this.p = v3(0, 0, -420); this.q = new THREE.Quaternion(); this.t = 0; this.parca = []; this.bekle = 0; this.isinlar = []; this.olu = false; this.olum = 0; this.kalkan = null; }
  ekle(o) { const h = hedef({ boss: this, agir: true, dogum: 0, kutle: 0.05, temas: 34, skor: 300, xp: 6, ...o, hp: o.hp * bossCan() }); this.parca.push(h); return h; }
  get hp() { let a = 0; for (const h of this.parca) if (!h.olu && !h.yan) a += Math.max(0, h.hp); return a; }
  bitirKur() { this.mhp = this.parca.reduce((a, h) => a + (h.yan ? 0 : h.mhp), 0); }
  // uyarılı ışın: önce ince çizgi, sonra lazer. bas() ve son(f) her kare sorulur
  isin(bas, son, uyari, sure, w, d = 20, renk = [3.6, 0.5, 0.6]) { this.isinlar.push({ bas, son, uyari, sure, w, d, renk, t: 0 }); G.ses.cal('uyari'); }
  isinGuncelle(dt) {
    for (let i = this.isinlar.length - 1; i >= 0; i--) {
      const s = this.isinlar[i]; s.t += dt; const a = s.bas(_a); if (!a || s.t > s.uyari + s.sure) { this.isinlar.splice(i, 1); continue; }
      if (s.t < s.uyari) { const b = s.son(0, _b), f = s.t / s.uyari; G.efekt.cizgi(a, b, 0.12 + f * 0.16, s.renk[0] * (0.3 + f), s.renk[1] * (0.3 + f), s.renk[2] * (0.3 + f), 3); G.efekt.cizgi(a, _c.lerpVectors(a, b, 0.02), s.w * f * 1.4, s.renk[0], s.renk[1], s.renk[2], 0); }
      else { if (!s.acik) { s.acik = true; G.ses.cal('buyukIsin'); } const f = (s.t - s.uyari) / s.sure, b = s.son(f, _b), w = s.w * Math.min(1, (s.t - s.uyari) * 9, (1 - f) * 7); G.efekt.cizgi(a, b, w * 1.9, s.renk[0], s.renk[1], s.renk[2], 1); G.sarsinti = Math.max(G.sarsinti, 0.2); if (parcaUzaklik2(G.oyuncu.p, a, b) < (w + 0.9) ** 2) G.oyuncu.hasar(s.d, _c.copy(G.oyuncu.p).add(_d.set(0, 0, -2)), 'lazer'); if (Math.random() < 0.6) { _c.lerpVectors(a, b, rnd()); G.efekt.kivilcim(_c, rnd(-12, 12), rnd(-12, 12), rnd(10, 40), s.renk[0], s.renk[1], s.renk[2], 0.5, 0.09, 0.04, 1); } }
    }
  }
  guncelle(dt) {
    this.t += dt;
    if (this.olu) { this.olumGuncelle(dt); return; }
    this.hareket(dt); this.isinGuncelle(dt); this.bekle -= dt; let n = 0;
    while (this.bekle <= 0 && n++ < 8) { const r = this.s.next(); if (r.done) { this.s = this.senaryo(); break; } this.bekle += r.value || 0; }
    if (!G.oyuncu.olu && this.bitti()) this.yikil();
  }
  yikil() { this.olu = true; this.olum = 0; this.isinlar.length = 0; G.oyuncu.dokunulmaz = 9; G.yavas = 1.4; G.beyaz = 0.5; G.silah.mermiSil(G.oyuncu.p, 999, true); for (const h of G.hedefler) if (!h.olu && !h.boss && h.tur !== 'halka') { h.xp = 0; if (h.b) { h.b = Math.min(h.b, 1.6); h.cins = 'tas'; } G.silah.oldur(h); } G.ses.cal('bossOlum'); G.ses.boss(false); G.skor += 5000 * (G.sektor + 1); G.oyuncu.dokunulmaz = 9; }
  olumGuncelle(dt) {
    this.olum += dt; this.hareket(dt * 0.3); if (Math.random() < dt * 16) { rasgeleYon(_b).multiplyScalar(this.boy || 14); _a.copy(this.p).add(_b); _a.z += 6; G.efekt.patlama(_a, rnd(1.6, 4), pick([[7, 2.4, 0.5], [6, 1.2, 0.8], [5, 4, 2]])); G.ses.cal('patlaBuyuk', 0, _a.x); G.sarsinti = Math.min(1.1, G.sarsinti + 0.2); }
    if (this.olum > 3.0 && !this.bitis) { this.bitis = true; for (let i = 0; i < 9; i++) { rasgeleYon(_b).multiplyScalar((this.boy || 14) * 0.7); G.efekt.patlama(_a.copy(this.p).add(_b), rnd(5, 9), [8, 3, 0.8]); } G.efekt.bulut(this.p, 0, 0, 0, [5, 3.5, 2], 1.4, 10, 130, 1); G.efekt.bulut(this.p, 0, 0, 0, [3, 2, 1.2], 1.0, 10, 70, 4); G.hat.sok(this.p, 2); G.silah.kirinti(this.p, 90, 9, null, [0.3, 0.25, 0.22]); G.beyaz = 1; G.sarsinti = 1.5; G.yavas = 0.7; G.ses.cal('patlaDev'); for (let i = 0; i < 16 + G.sektor * 5; i++) G.silah.dusur('hurda', this.p, 9); for (let i = 0; i < 14; i++) G.silah.dusur('xp', this.p, 9); G.silah.dusur('can', this.p, 5); for (const e of G.silah.esya) if (e.t < 0.1) { e.cek = true; } for (const h of this.parca) h.sil = true; G.boss = null; }
  }
  ciz() {}
}

// ================================================================== 1. ÖĞÜTÜCÜ
class Ogutucu extends Boss {
  constructor() {
    super('ÖĞÜTÜCÜ', 'Kuşağı yiyen maden makinesi'); this.S = 2.15; this.boy = 18; this.a = 0; this.w = 0.16; this.dis = 0; this.agiz = 0;
    this.kol = [0, 1, 2, 3].map(i => this.ekle({ ad: 'ogutucu_kol', tur: 'parca', hp: 430, r: 3.5, i, ton: [1.2, 0.55, 0.1], ganimet: { hurda: 4 }, oldu: h => { G.efekt.patlama(h.p, 4.5, [7, 2.6, 0.6]); G.silah.kirinti(h.p, 26, 4, null, [0.6, 0.4, 0.15]); G.hat.sok(h.p, 0.8); G.ses.cal('patlaBuyuk'); G.yavas = 0.25; G.sarsinti = 1; }, ciz: () => {} }));
    this.cek = this.ekle({ ad: 'cekirdek', tur: 'cekirdek', hp: 2500, r: 5.2, kapali: true, ton: [1.4, 0.5, 0.08], xp: 0, ciz: () => {}, oldu: () => {} }); this.bitirKur(); this.s = this.senaryo();
  }
  get kalan() { return this.kol.filter(k => !k.olu).length; }
  bitti() { return this.cek.olu; }
  hareket(dt) {
    const f2 = this.kalan === 0; this.p.z = damp(this.p.z, f2 ? -58 : -68, 1.1, dt); this.p.x = Math.sin(this.t * 0.31) * (f2 ? 13 : 8); this.p.y = 1.5 + Math.sin(this.t * 0.47) * 4;
    this.w = damp(this.w, f2 ? 0.7 : 0.16 + (4 - this.kalan) * 0.07, 1, dt); this.a += this.w * dt; this.dis -= dt * (1.2 + this.agiz * 5); this.agiz = damp(this.agiz, f2 ? 1 : this.yut ? 0.8 : 0.1, 3, dt);
    for (const k of this.kol) { const a = this.a + (k.i * TAU) / 4 + TAU / 8, r = 6.7 * this.S; k.ang = a; k.kok = (k.kok || v3()).set(this.p.x + Math.cos(a) * r, this.p.y + Math.sin(a) * r * 0.92, this.p.z); k.p.set(k.kok.x + Math.cos(a) * 4.9 * 1.9, k.kok.y + Math.sin(a) * 4.9 * 1.9, this.p.z + 1.5); }
    this.cek.kapali = !f2; this.cek.p.copy(this.p); this.cek.p.z += f2 ? 5 : 0; if (this.yut && !G.oyuncu.olu) { G.oyuncu.dis.x += (this.p.x - G.oyuncu.p.x) * dt * 1.5; G.oyuncu.dis.y += (this.p.y - G.oyuncu.p.y) * dt * 1.5; if (Math.random() < 0.7) { _a.set(rnd(-20, 20), rnd(-12, 12), rnd(-10, 6)); _b.copy(this.p).sub(_a).normalize().multiplyScalar(70); G.efekt.kivilcim(_a, _b.x, _b.y, _b.z, 1.6, 1, 0.5, 0.8, 0.05, 0.05, 0.1, 0); } }
  }
  *kayaFirlat(n) { for (let i = 0; i < n; i++) { _a.copy(this.p); _a.z += 8; const v = _b.copy(G.oyuncu.p).add(_c.set(rnd(-5, 5), rnd(-4, 4), 0)).sub(_a).normalize().multiplyScalar(48 + G.dongu * 10); kaya({ kopma: true, b: rnd(1.5, 3.2), cins: Math.random() < 0.25 ? 'kor' : 'tas', p: _a, v }); G.efekt.patlama(_a, 1.6, [5, 2, 0.6]); G.ses.cal('dusmanAgir'); yield 0.42; } }
  *senaryo() {
    if (this.t < 2) yield 4.2; const can = this.kol.filter(k => !k.olu);
    if (can.length) {
      for (let j = 0; j < 3; j++) { for (const k of this.kol) if (!k.olu) { for (let i = 0; i < 3; i++) { if (k.olu) break; _a.copy(k.p); _a.z += 5; G.silah.dusmanAt(_a, G.silah.nisanla(_a, 0.02, 0.3), 46, { c: TURUNCU, r: 0.75, d: 10 }); G.ses.cal('dusmanAt', 0, k.p.x); yield 0.12; } yield 0.16; } yield 0.35; }
      yield 0.8; const l = this.kol.filter(k => !k.olu).slice(0, 2); // iki kol lazerle süpürür
      l.forEach((k, i) => { const s = i ? -1 : 1; this.isin(o => (k.olu ? null : o.copy(k.p)), (f, o) => o.set(lerp(-17 * s, 17 * s, smooth(0, 1, f)), G.oyuncu.p.y * 0.0 + (i ? -3 : 4), 6), 1.25, 2.1, 0.85, 20, [3.8, 1.2, 0.25]); }); yield 3.8;
      this.yut = true; G.ses.cal('uyari'); yield 1.2; yield* this.kayaFirlat(5); this.yut = false; yield 1.3;
    } else {
      for (let i = 0; i < 34; i++) { _a.copy(this.p); _a.z += 9; for (let k = 0; k < 3; k++) { const a = i * 0.29 + (k * TAU) / 3; _b.set(Math.cos(a) * 0.24, Math.sin(a) * 0.17, 1); G.silah.dusmanAt(_a, _b, 40, { c: TURUNCU, r: 0.72 }); } if (i % 3 === 0) G.ses.cal('dusmanAt'); yield 0.11; }
      yield 0.8; yield* this.kayaFirlat(6); yield 0.7; this.isin(o => o.copy(this.p), (f, o) => o.set(Math.sin(f * 7) * 16, lerp(-8, 8, f), 6), 1.1, 2.6, 1.3, 24, [4, 1.2, 0.25]); yield 4; for (let i = 0; i < 3; i++) { koni(_a.copy(this.p), G.silah.nisanla(this.p, 0, 0.2), 14, 0.1 + i * 0.05, 42, i * 0.2, { c: MAGENTA, r: 0.75 }); G.ses.cal('dusmanAgir'); yield 0.55; } yield 0.8;
    }
  }
  ciz() {
    const c = G.cizim, s = this.S, fx = [this.cek.fx[0] * 0.5, 1 - this.hp / this.mhp, 0.7 + this.agiz * 1.6, 0]; _q.setFromAxisAngle(Y, Math.PI); this.q.setFromAxisAngle(Z, this.a).multiply(_q); if (this.bitis) return;
    c.ciz('ogutucu', this.p, this.q, s, fx, [1.3, 0.6, 0.1]); _q2.setFromAxisAngle(Z, this.dis).multiply(_q); for (let i = 0; i < 3; i++) { _a.copy(this.p); _a.z += (0.9 - i * 1.15) * s; _q2.setFromAxisAngle(Z, this.dis * (i % 2 ? -1 : 1) + i).multiply(_q); if (i < 2) c.ciz('ogutucu_dis', _a, _q2, s * (1 - i * 0.18), fx, KIZIL); }
    for (const k of this.kol) { if (!k.kok) continue; _q2.setFromAxisAngle(Z, k.ang).multiply(_q.setFromAxisAngle(X, Math.PI)); if (!k.olu) c.ciz('ogutucu_kol', k.kok, _q2, 1.9, [k.fx[0], k.fx[1], 1.2 + Math.sin(this.t * 7 + k.i) * 0.3, 0], k.ton); else if (Math.random() < 0.3) G.efekt.bulut(k.kok, rnd(-3, 3), rnd(-3, 3), 4, [2, 0.7, 0.2], 0.7, 0.8, 2.6, 2); }
    if (!this.cek.olu) { _q2.setFromAxisAngle(Y, this.t * 1.3); c.ciz('cekirdek', this.cek.p, _q2, 2.3, [this.cek.fx[0], 0, this.cek.kapali ? 0.4 : 1.3 + Math.sin(this.t * 8) * 0.4, 0], this.cek.ton); }
  }
}

// ================================================================== 2. LEVİATHAN
class Leviathan extends Boss {
  constructor() {
    super('LEVİATHAN', 'Buzun altında uyuyan'); this.S = 1.7; this.boy = 12; this.N = 17; this.iz = []; this.mod = 'giris'; this.cene = 0; this.p.set(40, 46, -340); this.v = v3(); this.dur = v3();
    this.bas = this.ekle({ ad: 'lev_bas', tur: 'cekirdek', hp: 3300, r: 4.4, ton: [0.25, 1.1, 1.8], zirh: 0.62, temas: 40, xp: 0, ciz: () => {}, oldu: () => {} });
    this.seg = Array.from({ length: this.N }, (_, i) => this.ekle({ ad: 'lev_segman', tur: 'parca', yan: true, hp: 115, r: 3.1, i, ton: [0.25, 1.1, 1.8], temas: 26, xp: 3, skor: 150, kutle: 0.02, ciz: () => {}, ganimet: i % 4 === 0 ? { hurda: 2 } : null, oldu: h => { G.efekt.patlama(h.p, 2.8, [1.2, 3, 5]); G.silah.kirinti(h.p, 12, 2.6, null, [0.5, 0.75, 0.95]); G.ses.cal('patlaBuyuk', 0, h.p.x); if (!this.bas.olu) G.silah.vur(this.bas, 150 * bossCan() / Math.max(0.2, 1 - this.bas.zirh), this.bas.p, { sessiz: true }); } }));
    this.bitirKur(); for (let i = 0; i < 400; i++) this.iz.push(this.p.clone().add(v3(i * 0.35, i * 0.2, -i * 0.6))); this.s = this.senaryo();
  }
  bitti() { return this.bas.olu; }
  hareket(dt) {
    const o = G.oyuncu, t = this.t; if (this.mod === 'giris' || this.mod === 'dolas') _a.set(Math.sin(t * 0.62) * 34, 3 + Math.sin(t * 1.02 + 1) * 13, -64 + Math.sin(t * 0.45) * 20); else if (this.mod === 'nefes') _a.set(Math.sin(t * 0.5) * 7, 5, -52); else if (this.mod === 'hucum') _a.copy(this.hd);
    if (this.olu) _a.set(this.p.x, this.p.y - 4, -70);
    const mx = this.mod === 'hucum' ? 96 : this.mod === 'giris' ? 105 : 46; _b.copy(_a).sub(this.p); const u = _b.length(); _b.normalize().multiplyScalar(Math.min(mx, u * 2.4)); this.v.lerp(_b, 1 - Math.exp(-(this.mod === 'hucum' ? 3.2 : 2.4) * dt)); this.p.addScaledVector(this.v, dt);
    let son = this.iz[0]; while (son.distanceTo(this.p) > 0.6) { const y = son.clone().add(_c.copy(this.p).sub(son).setLength(0.6)); this.iz.unshift(y); son = y; if (this.iz.length > 460) this.iz.pop(); }
    if (this.v.lengthSq() > 4 && this.mod !== 'nefes') _d.copy(this.v).normalize(); else _d.copy(o.p).sub(this.p).normalize(); if (this.mod === 'dolas') _d.lerp(_c.copy(o.p).sub(this.p).normalize(), 0.55).normalize(); bak(_q2, _d); this.q.slerp(_q2, 1 - Math.exp(-6 * dt)); this.bas.p.copy(this.p); this.cene = damp(this.cene, this.ac ? 1 : 0.12 + Math.sin(t * 2) * 0.08, 6, dt); this.bas.zirh = this.ac ? 0 : 0.62;
    const ar = 2.75 * this.S; for (const s of this.seg) { const k = ((s.i + 1.05) * ar) / 0.6, a = Math.min(this.iz.length - 2, Math.floor(k)); _a.lerpVectors(this.iz[a], this.iz[a + 1], k - a); s.p.copy(_a); s.yon = (s.yon || v3()).copy(this.iz[Math.max(0, a - 4)]).sub(_a).normalize(); if (!s.olu && !o.olu && s.p.distanceToSquared(o.p) < 15) o.hasar(24, s.p, 'carpisma'); }
    _a.copy(this.iz[Math.min(this.iz.length - 1, Math.floor(((this.N + 1.05) * ar) / 0.6))]); this.kuy = (this.kuy || v3()).copy(_a); if (!this.olu && this.p.distanceToSquared(o.p) < 26) o.hasar(34, this.p, 'carpisma');
  }
  *senaryo() {
    if (this.mod === 'giris') { yield 5; } this.mod = 'dolas';
    for (let j = 0; j < 2; j++) { for (const s of this.seg) if (!s.olu && s.p.z < -20) { G.silah.dusmanAt(s.p, G.silah.nisanla(s.p, 0.02, 0.2), 42, { c: BUZ, r: 0.72, d: 10 }); if (s.i % 2 === 0) G.ses.cal('dusmanAt', 0, s.p.x); yield 0.10; } yield 0.7; koni(this.p, G.silah.nisanla(this.p, 0, 0.2), 12, 0.12, 44, 0, { c: BUZ, r: 0.8 }); koni(this.p, G.silah.nisanla(this.p, 0, 0.2), 8, 0.05, 38, 0, { c: BUZ, r: 0.8 }); G.ses.cal('dusmanAgir'); yield 1.2; }
    // hücum: oyuncunun yanından geçip arkaya dolanır
    const say = 1 + (this.bas.hp < this.bas.mhp * 0.5 ? 1 : 0); for (let j = 0; j < say; j++) {
      G.ses.cal('kukreme'); G.ui.uyar('HÜCUM'); const h = G.oyuncu.p.clone().add(v3(rnd(-3, 3), rnd(-2, 2), 0)); const bas = v3(isaret() * 20, rnd(0, 12), -150); this.mod = 'hucum'; this.hd = bas; yield 1.3; const yon = h.clone().sub(this.p).normalize(); for (let i = 0; i < 9; i++) { G.efekt.simsek(this.p, h.clone().addScaledVector(yon, 30), [3, 0.4, 0.5], 0.14); if (i === 2) G.ses.cal('uyari'); yield 0.09; }
      this.hd = h.clone().addScaledVector(yon, 130); yield 3.9; const u = v3(isaret() * 60, 50, -330); this.p.copy(u); this.v.set(0, 0, 0); for (let i = 0; i < this.iz.length; i++) this.iz[i] = u.clone().add(v3(i * 0.2, i * 0.35, -i * 0.5)); this.mod = 'dolas'; yield 1.8;
    }
    yield 1.4; this.mod = 'nefes'; yield 1.2; G.ses.cal('kukreme'); this.ac = true; yield 0.7; const n = v3().copy(G.oyuncu.p); this.isin(o => o.set(0, -0.3, -3.4).multiplyScalar(this.S).applyQuaternion(this.q).add(this.p), (f, o) => { n.x = damp(n.x, G.oyuncu.p.x, 1.25, G.dt); n.y = damp(n.y, G.oyuncu.p.y, 1.25, G.dt); return o.copy(n).setZ(5); }, 1.15, 3.2, 1.35, 22, [0.6, 2.2, 4]);
    for (let i = 0; i < 6; i++) { yield 0.72; if (i > 1) koni(this.p, _a.set(0, -0.05, 1), 10, 0.26, 36, i * 0.3, { c: BUZ, r: 0.7 }); } yield 0.9; this.ac = false; this.mod = 'dolas'; yield 0.8;
  }
  ciz() {
    if (this.bitis) return; const c = G.cizim, S = this.S, h = this.bas, t = h.ton; c.ciz('lev_bas', this.p, this.q, S, [h.fx[0], h.fx[1] * 0.6, 0.7 + this.cene * 2, 0], t);
    _a.set(0, -0.75, -0.2).multiplyScalar(S).applyQuaternion(this.q).add(this.p); _q.copy(this.q).multiply(_q2.setFromAxisAngle(X, -this.cene * 0.62)); c.ciz('lev_cene', _a, _q, S, h.fx, t);
    for (const s of this.seg) { if (!s.yon) continue; bak(_q, s.yon, Math.sin(this.t * 1.5 + s.i * 0.5) * 0.35); const b = S * (1.02 - s.i * 0.022); if (s.olu) c.ciz('lev_segman', s.p, _q, b * 0.62, [0, 1, 0.05, 0], [0.2, 0.2, 0.25]); else c.ciz('lev_segman', s.p, _q, b, [s.fx[0], s.fx[1], 0.55 + 0.5 * Math.sin(this.t * 5 - s.i * 0.7), 0], s.ton); }
    if (this.kuy) { bak(_q, _b.copy(this.seg[this.N - 1].p).sub(this.kuy).normalize()); c.ciz('lev_kuyruk', this.kuy, _q, S * 0.8, [0, 0, 1, 0], t); }
  }
}

// ================================================================== 3. AMİRAL GEMİSİ
class Amiral extends Boss {
  constructor() {
    super('KARA SANCAK', 'Yanan filonun amiral gemisi'); this.S = 1.45; this.boy = 34; this.p.set(-150, -4, -210); this.yaw = Math.PI / 2; this.hy = Math.PI / 2; this.faz = 1; this.doldur = 0;
    const T = (l, i) => this.ekle({ ad: 'taret', tur: 'parca', yerel: v3(...l), hp: 150, r: 2.5, s: 2.1, ton: [1.1, 0.15, 0.1], bek: 1 + i * 0.35, xp: 4, ganimet: { hurda: 2 }, i, ciz: h => { if (!this.bitis) G.cizim.ciz('taret', h.p, h.q, h.s, h.fx, h.ton); }, oldu: h => { G.efekt.patlama(h.p, 3, [7, 2.2, 0.5]); G.silah.kirinti(h.p, 14, 2.6, null, [0.25, 0.2, 0.2]); G.ses.cal('patlaBuyuk', 0, h.p.x); G.sarsinti = Math.min(1, G.sarsinti + 0.4); }, guncelle: (h, dt) => { bak(_q, _a.copy(G.oyuncu.p).sub(h.p).normalize()); h.q.slerp(_q, 1 - Math.exp(-5 * dt)); if (!this.olu && this.t > 5 && !this.sus) taretAt(h, dt, 3.1); } });
    this.tar = [[0, 4.1, -18], [0, 4.4, -9], [0, 4.6, 1], [6.1, 1.5, -10], [6.4, 1.5, 0], [6.6, 1.6, 10], [6.2, -2.4, -5], [6.5, -2.4, 6]].map(T);
    this.jen = [[0, 8.5, -4], [0, -7.5, -6], [2, 12.8, 15]].map((l, i) => this.ekle({ ad: 'kapi_dugum', tur: 'parca', yerel: v3(...l), hp: 330, r: 3.4, s: 2.3, i, ton: [0.4, 0.9, 2], xp: 8, ganimet: { hurda: 3 }, oldu: h => { G.efekt.patlama(h.p, 4.5, [2, 3.4, 7]); G.hat.sok(h.p, 0.9); G.ses.cal('patlaBuyuk'); G.yavas = 0.25; } }));
    for (const j of this.jen) j.ciz = h => { if (this.bitis) return; _q.setFromAxisAngle(Y, this.t * 1.4 + h.i); G.cizim.ciz('kapi_dugum', h.p, _q, h.s, h.fx, h.ton); };
    this.top = this.ekle({ ad: 'cekirdek', tur: 'cekirdek', yerel: v3(0, -2, -35.5), hp: 3000, r: 4.6, s: 1.7, kapali: true, ton: [1.6, 0.25, 0.15], xp: 0, oldu: () => {}, ciz: h => { if (this.bitis) return; _q.setFromAxisAngle(Y, this.t * 1.6); G.cizim.ciz('cekirdek', h.p, _q, h.s * (1 + this.doldur * 0.5), [h.fx[0], 0, h.kapali ? 0.15 : 0.7 + this.doldur * 3, 0], h.ton); } });
    this.bitirKur(); this.s = this.senaryo();
  }
  bitti() { return this.top.olu; }
  hareket(dt) {
    if (this.faz === 1 && this.jen.every(j => j.olu)) { this.faz = 2; this.hy = Math.PI; this.top.kapali = false; this.gec = 1; G.ui.duyuru('KALKAN DÜŞTÜ', 'Ana top açıkta: burnuna ateş et', 'uyari'); G.ses.cal('kalkanKir'); this.s = this.senaryo(); this.bekle = 3.2; this.isinlar.length = 0; }
    const f2 = this.faz === 2; _a.set(f2 ? Math.sin(this.t * 0.35) * 11 : Math.sin(this.t * 0.22) * 26, f2 ? 3 + Math.sin(this.t * 0.5) * 4 : -3 + Math.sin(this.t * 0.4) * 3, f2 ? -118 : -104); if (this.olu) _a.set(this.p.x, this.p.y - 12, -120);
    for (const k of ['x', 'y', 'z']) this.p[k] = damp(this.p[k], _a[k], this.t < 6 ? 0.75 : 1.1, dt); this.yaw = damp(this.yaw, this.hy, 0.95, dt); this.q.setFromAxisAngle(Y, this.yaw).multiply(_q.setFromAxisAngle(Z, Math.sin(this.t * 0.5) * 0.05 + (this.olu ? this.olum * 0.12 : 0)));
    for (const h of this.parca) if (h.yerel) h.p.copy(h.yerel).multiplyScalar(this.S).applyQuaternion(this.q).add(this.p); this.doldur = damp(this.doldur, this.yuk ? 1 : 0, 3, dt); this.top.zirh = this.yuk ? 0 : 0.35;
  }
  *senaryo() {
    if (this.t < 2) yield 5.5;
    if (this.faz === 1) {
      yield 2.4; { // sıralı mermi duvarı, bir boşlukla
        const gx = rnd(-10, 10), gy = rnd(-4, 5); G.ui.uyar('YAYLIM ATEŞİ'); G.ses.cal('uyari'); yield 0.9; for (let y = -8; y <= 9; y += 3.6) for (let x = -16; x <= 16; x += 3.7) if (Math.hypot(x - gx, (y - gy) * 1.25) > 5.4) { _a.copy(this.p).add(_b.set(x * 2.2, y * 0.8, 9)); _c.set(x, y, 0).sub(_a); G.silah.dusmanAt(_a, _c, _c.length() / 2.3, { c: TURUNCU, r: 0.7, d: 12 }); } G.ses.cal('buyukIsin'); G.sarsinti = 0.6; }
      yield 2.6; suru(5, pick(['kavis', 'kanca', 'dalga'])); yield 2.2; for (let i = 0; i < 7; i++) { _a.copy(this.p).add(_b.set(rnd(-26, 26), 6, 4)); G.silah.dusmanAt(_a, _b.set(rnd(-0.5, 0.5), 0.9, 0.5), 34, { c: MOR, r: 0.9, gudum: 1.5, d: 13, o: 8 }); G.ses.cal('fuze'); yield 0.16; } yield 2;
    } else {
      this.yuk = true; G.ses.cal('sarjBuyuk'); G.ui.uyar('ANA TOP DOLUYOR'); const n = v3().copy(G.oyuncu.p); yield 0.2; this.isin(o => o.copy(this.top.p), (f, o) => { if (f <= 0) { n.x = damp(n.x, G.oyuncu.p.x, 3, G.dt); n.y = damp(n.y, G.oyuncu.p.y, 3, G.dt); } else { n.x = damp(n.x, G.oyuncu.p.x, 0.55, G.dt); n.y = damp(n.y, G.oyuncu.p.y, 0.55, G.dt); } return o.copy(n).setZ(8); }, 2.0, 2.6, 3.4, 34, [4.2, 0.7, 0.35]); yield 4.9; this.yuk = false; yield 0.5;
      for (let i = 0; i < 5; i++) { koni(this.top.p, G.silah.nisanla(this.top.p, 0, 0.25), 12, 0.07 + i * 0.045, 46, i * 0.26, { c: MAGENTA, r: 0.72 }); G.ses.cal('dusmanAgir'); yield 0.34; } yield 0.8; suru(6, pick(['sarmal', 'kanca'])); yield 1.6; for (let i = 0; i < 8; i++) { _a.copy(this.p).add(_b.set(rnd(-14, 14), 6, 10)); G.silah.dusmanAt(_a, _b.set(rnd(-0.6, 0.6), 0.8, 0.6), 36, { c: MOR, r: 0.9, gudum: 1.6, d: 13 }); yield 0.13; } G.ses.cal('fuze'); yield 1.6;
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
    super('TEKİLLİK GÖZÜ', 'Ufkun ötesinden bakan'); this.S = 2.15; this.boy = 18; this.p.set(0, 5, -460); this.faz = 1; this.hl = [0, 0, 0]; this.kuyu = []; this.titre = 0; this.kap = 1;
    this.goz = this.ekle({ ad: 'goz_kure', tur: 'cekirdek', hp: 5200, r: 7.0, zirh: 0.15, ton: [1.6, 0.85, 0.25], xp: 0, ciz: () => {}, oldu: () => {} }); this.plaka = []; this.plakaKur(8); this.bitirKur(); this.s = this.senaryo();
  }
  plakaKur(n) { for (let i = 0; i < n; i++) this.plaka.push(this.ekle({ ad: 'goz_plaka', tur: 'parca', yan: true, hp: 130, r: 3.6, i, n, ton: [1.6, 0.85, 0.25], xp: 2, skor: 120, ciz: h => { if (!this.bitis) { bak(_q, Z, h.a + Math.PI / 2); G.cizim.ciz('goz_plaka', h.p, _q, 1.5, h.fx, h.ton); } }, oldu: h => { G.efekt.patlama(h.p, 2.6, [6, 3.4, 1]); G.silah.kirinti(h.p, 14, 3, null, [0.12, 0.12, 0.14]); G.ses.cal('patlaBuyuk', 0, h.p.x); } })); }
  bitti() { return this.goz.olu; }
  hareket(dt) {
    const f = this.goz.hp / this.goz.mhp; if (this.faz === 1 && f < 0.66) { this.faz = 2; this.gecis('YERÇEKİMİ KUYULARI'); this.plaka = this.plaka.filter(p => !p.olu); this.plakaKur(6); } if (this.faz === 2 && f < 0.33) { this.faz = 3; this.gecis('ZAMAN PARÇALANIYOR'); }
    _a.set(Math.sin(this.t * 0.33) * 13, 4 + Math.sin(this.t * 0.53) * 4.5, this.faz === 3 ? -64 : -82); if (this.olu) _a.copy(this.p).setZ(-85); for (const k of ['x', 'y', 'z']) this.p[k] = damp(this.p[k], _a[k], 0.9, dt);
    _b.copy(G.oyuncu.p).sub(this.p).normalize(); bak(_q, _b); this.q.slerp(_q, 1 - Math.exp(-4 * dt)); this.goz.p.copy(this.p); this.titre = damp(this.titre, 0, 2, dt); const w = this.faz === 3 ? 2 : 1; this.hl[0] += dt * 0.5 * w; this.hl[1] -= dt * 0.7 * w; this.hl[2] += dt * 0.35 * w;
    for (const p of this.plaka) { p.a = (p.i / p.n) * TAU + this.t * (0.6 + this.faz * 0.12); const R = 11.5 + Math.sin(this.t * 1.1) * 2.5; p.p.set(this.p.x + Math.cos(p.a) * R, this.p.y + Math.sin(p.a) * R * 0.85, this.p.z + 10); }
    for (let i = this.kuyu.length - 1; i >= 0; i--) { const k = this.kuyu[i]; k.t += dt; if (k.t > k.o || this.olu) { this.kuyu.splice(i, 1); continue; } k.p.lerp(k.h, 1 - Math.exp(-1.2 * dt)); const g = Math.min(1, k.t, k.o - k.t); if (Math.random() < 0.8) { const a = rnd(TAU), r = rnd(3, 6); _a.set(k.p.x + Math.cos(a) * r, k.p.y + Math.sin(a) * r, k.p.z); G.efekt.kivilcim(_a, -Math.sin(a) * 22 - Math.cos(a) * 9, Math.cos(a) * 22 - Math.sin(a) * 9, 0, 2.4 * g, 1.1 * g, 3.4 * g, 0.4, 0.08, 0.05, 0.5, 0); } G.efekt.top(k.p, 1.5 * g, [1.3, 0.5, 3], this.t * 4); const o = G.oyuncu; _b.set(k.p.x - o.p.x, k.p.y - o.p.y, 0); const u = Math.max(2, _b.length()); if (Math.abs(k.p.z) < 14) o.dis.addScaledVector(_b.normalize(), (dt * 300 * g) / u); if (u < 2.6 && Math.abs(k.p.z) < 3) o.hasar(16, k.p, 'kuyu'); for (const m of G.mermiler) { _c.copy(k.p).sub(m.p); const d2 = _c.lengthSq(); if (d2 < 500) m.v.addScaledVector(_c.normalize(), (dt * 900) / Math.max(9, d2)); } }
    if (this.faz === 3 && !this.olu) G.zamanBoss = 1 + Math.sin(this.t * 1.15) * 0.42; else G.zamanBoss = 1;
  }
  gecis(y) { G.yavas = 0.6; G.beyaz = 0.6; G.hat.sok(this.p, 1.5); G.silah.mermiSil(this.p, 300, true); G.ui.duyuru(y, '', 'uyari'); G.ses.cal('kukreme'); G.ses.cal('patlaDev'); this.s = this.senaryo(); this.bekle = 2; this.isinlar.length = 0; G.sarsinti = 1.2; }
  *sarmal(n, kol, hz, ac, ara, c) { for (let i = 0; i < n; i++) { for (let k = 0; k < kol; k++) { const a = i * 0.21 + (k * TAU) / kol; _b.set(Math.cos(a) * ac, Math.sin(a) * ac * 0.72, 1); G.silah.dusmanAt(this.p, _b, hz, { c, r: 0.7, d: 11 }); } if (i % 3 === 0) G.ses.cal('dusmanAt'); yield ara; } }
  *senaryo() {
    if (this.t < 2) yield 5; const f = this.faz, C = [2.9, 1.5, 0.35];
    if (f === 1) { yield* this.sarmal(32, 3, 42, 0.23, 0.10, C); yield 0.7; for (let i = 0; i < 4; i++) { koni(this.p, G.silah.nisanla(this.p, 0, 0.25), 16, 0.06 + i * 0.05, 44, i * 0.2, { c: MAGENTA, r: 0.72 }); G.ses.cal('dusmanAgir'); yield 0.42; } yield 0.8; for (const s of [1, -1]) this.isin(o => o.copy(this.p), (q, o) => o.set(lerp(-18, 18, q) * s, s * 4 * Math.cos(q * 6), 6), 1.2, 2.4, 1.0, 20, [4, 2, 0.5]); yield 4.4; }
    else if (f === 2) { for (let i = 0; i < 2; i++) this.kuyu.push({ p: this.p.clone(), h: v3((i ? 1 : -1) * rnd(6, 11), rnd(-4, 5), 0), t: 0, o: 9.5 }); G.ses.cal('tekillik'); yield 1.6; yield* this.sarmal(30, 4, 40, 0.24, 0.12, MOR); yield 0.8; for (let i = 0; i < 5; i++) { diken({ p: this.p.clone().add(v3(rnd(-8, 8), rnd(-6, 6), 6)), hz: 36 }); yield 0.3; } yield 1; this.isin(o => o.copy(this.p), (q, o) => o.set(Math.cos(q * TAU * 1.25) * 13, Math.sin(q * TAU * 1.25) * 7, 6), 1.1, 3.4, 1.15, 22, [2.4, 0.9, 4]); yield 4.8; }
    else { yield* this.sarmal(46, 5, 38, 0.25, 0.10, C); yield 0.5; const gx = rnd(-9, 9), gy = rnd(-3, 4); G.ui.uyar('BOŞLUĞU BUL'); yield 0.7; for (let y = -8; y <= 9; y += 3.4) for (let x = -16; x <= 16; x += 3.5) if (Math.hypot(x - gx, (y - gy) * 1.25) > 5.2) { _a.copy(this.p); _c.set(x, y, 0).sub(_a); G.silah.dusmanAt(_a, _c, _c.length() / 1.9, { c: MAGENTA, r: 0.7 }); } G.ses.cal('buyukIsin'); yield 1.7; for (let k = 0; k < 3; k++) { const h = G.oyuncu.p.clone(); this.isin(o => o.copy(this.p), (q, o) => o.copy(h).setZ(8), 0.75, 0.6, 1.5, 24, [4, 2, 0.6]); yield 0.62; } yield 1.2; this.kuyu.push({ p: this.p.clone(), h: v3(0, 0, 0), t: 0, o: 6 }); yield* this.sarmal(24, 3, 46, 0.2, 0.12, MOR); yield 0.8; }
  }
  ciz() {
    if (this.bitis) return; const c = G.cizim, h = this.goz, k = this.olu ? Math.max(0.05, 1 - this.olum / 3.2) : 1; c.ciz('goz_kure', this.p, this.q, this.S * k, [h.fx[0], h.fx[1] * 0.8, 1.1 + Math.sin(this.t * 3) * 0.3, 0], h.ton);
    const ek = [_a.set(1, 0.2, 0).normalize(), _b.set(0.2, 1, 0.3).normalize(), _c.set(0.5, 0.4, 1).normalize()]; for (let i = 0; i < 3; i++) { _q.setFromAxisAngle(ek[i], this.hl[i] * (1 + i * 0.3)).multiply(_q2.setFromAxisAngle(X, i * 1.1)); c.ciz('goz_halka', this.p, _q, (1.75 + i * 0.5) * k, [0, h.fx[1] * 0.6, 1 + (this.faz - 1) * 0.5, 0], i === 1 ? [1.0, 0.45, 2] : h.ton); }
  }
}

export const BOSSLAR = [Ogutucu, Leviathan, Amiral, Goz];
export function bossBaslat(i) { const b = new BOSSLAR[i](); G.boss = b; return b; }
