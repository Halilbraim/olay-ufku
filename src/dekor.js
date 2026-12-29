// Arka plan hayatı: her sektörün kendi canlı sahnesi. Hiçbiri vurulmaz, çarpmaz, ses çıkarmaz; uçuş koridorunun (|x| < 30, |y| < 20) dışında durur.
//   0 Demir Kuşak: çalışan maden istasyonu, kaya kesen dronlar, gezegene düşen göktaşları
//   1 Buz Mezarlığı: kanat çırpan buz vatozları, püsküren buz gayzerleri
//   2 Yanan Filo: uzakta süren donanma savaşı, yanan enkazlar
//   3 Olay Ufku: kara deliğe sarmal çizerek akan taşlar, yazıları sırayla yanan dikilitaş halkası
import * as THREE from 'three';
import { G } from './g.js';
import { Uzak } from './uzak.js';
import { clamp, damp, lerp, rnd, rndi, pick, smooth, v3, TAU, rasgeleYon, rasgeleQuat, tohumlu } from './yardimci.js';

const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _e = v3(), _s = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1), SIFIR = v3();
const SARI = [2.2, 1.3, 0.35], MAVI = [0.35, 1.1, 2.0], KIZIL = [2.4, 0.3, 0.22], RUN = [1.9, 1.15, 0.5];
const _eu = new THREE.Euler(), yonel = (q, d) => { _m.lookAt(SIFIR, d, Y); return q.setFromRotationMatrix(_m); };
// dünyayla k oranında kayan bir şeyin üstünde duran parçacık: efektler hep tam hızla kaydığı için farkı geri verir
const yer = k => -G.hiz * (1 - k);

export class Dekor {
  constructor(dev, hurdalik) {
    this.dev = dev; this.hurdalik = hurdalik; this.t = 0; this.uzak = new Uzak(); const r = tohumlu(17);
    // 0: istasyon ve dronlar
    this.ist = { q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.95, 0.15)), kayalar: [[v3(-30, 26, -34), 8, 'kaya1'], [v3(26, -32, -18), 10, 'kaya3']].map(([p, s, ad]) => ({ p, s, ad, q: rasgeleQuat() })) };
    this.dron = Array.from({ length: 9 }, (_, i) => ({ k: i % 2, f: r() * TAU, w: 0.16 + r() * 0.14, y: r() * 2 - 1, tur: i < 6 ? 'kes' : 'tasi', q: new THREE.Quaternion(), p: v3(), i }));
    this.meteor = []; this.mT = 1;
    // 1: vatoz sürüsü
    this.vatoz = Array.from({ length: 7 }, (_, i) => ({ i, yan: i % 2 ? 1 : -1, sira: (i + 1) >> 1, f: r() * TAU, s: i ? 2.0 + r() * 0.9 : 3.3, p: v3(), o: v3(), q: new THREE.Quaternion() })); this.kac = 0;
    // 2: iki savaş hattı
    this.gemi = Array.from({ length: 7 }, (_, i) => { const dost = i % 2 === 0; return { dost, ev: v3((dost ? -1 : 1) * (62 + r() * 85), (i % 3 === 1 ? -1 : 1) * (26 + r() * 34), -165 - r() * 130), f: r() * TAU, s: 1.7 + r() * 1.1, p: v3(), q: new THREE.Quaternion(), can: 1 + r(), gel: 0, ates: r() * 2 }; });
    this.atis = []; this.avci = Array.from({ length: 14 }, (_, i) => ({ dost: i % 2, a: 24 + r() * 60, b: 10 + r() * 22, c: 20 + r() * 40, x: (r() - 0.5) * 190, y: (r() < 0.5 ? -1 : 1) * (28 + r() * 26), z: -150 - r() * 120, w: 0.7 + r() * 0.8, f: r() * TAU, n: 1 + rndi(1, 2) }));
    // 3: akan taşlar ve dikilitaşlar
    this.akan = Array.from({ length: 84 }, (_, i) => ({ u: r(), kol: i % 3, w: 0.022 + r() * 0.012, sap: r() * 2 - 1, sap2: r() * 2 - 1, s: 0.8 + r() * r() * 3.2, q: rasgeleQuat() })); this.halka = 12; this.gor = 1;
    this.kayan = null; this.kT = 3; this.fenerP = v3(58, -6, -96); this.fenerA = 0; this.fenerK = 0;
    // önceki koşuların gemileri: dışarıdan bakınca hepsi hâlâ düşüyor
    this.asili = Array.from({ length: 9 }, (_, i) => { const a = i * 2.39996 + 0.6, R = 34 + (i % 3) * 15 + r() * 8; return { p: v3(Math.cos(a) * R * 1.35, 8 + Math.sin(a) * R * 0.62, -120 - r() * 95), e: rasgeleYon(v3()), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5 + r(), r() * 2 - 1, r() * TAU)), f: r() * TAU, s: 1.7 + r() * 0.8 }; }); this.isikP = v3();
  }
  // Fener: dönen lambasının ışığı iki yana uzanan bir demettir. Kaptan Suna'yı bekleyen istasyon
  fener(dt) {
    const k = G.kip, bas = k === 'baslik' || k === 'acilis' || k === 'hangar', yol = (k === 'oyun' || k === 'seviye' || k === 'duraklat') && G.gorunum === 0 && !G.dongu; if (bas) this.fenerP.set(58, -6, -96); else if (!yol) return; else if (this.kipO === 'baslik' || this.kipO === 'acilis' || this.kipO === 'hangar') { this.fenerM = G.mesafe; this.fenerP.set(34, -9, -120); } this.kipO = k; const p = _e.copy(this.fenerP); if (!bas) { p.z += (G.mesafe - (this.fenerM ?? -1e9)) * 0.62; if (p.z > 60) return; }
    this.fenerA += dt * 0.7; const E = G.efekt, C = G.cizim, S = 2.6, a = this.fenerA; _q.setFromAxisAngle(X, 0.10); _q2.setFromAxisAngle(Z, -0.06); _q.multiply(_q2); C.ciz('fener', p, _q, S, [0, 0, 1, 0], SARI); _q2.setFromAxisAngle(Y, a); _q2.premultiply(_q); C.ciz('fener_lamba', p, _q2, S, [0, 0, 1.5, 0], [3, 1.9, 0.8]); _a.set(0, 8.35, 0).multiplyScalar(S).applyQuaternion(_q).add(p); this.isilti(_a, 5.5, [2.2, 1.45, 0.65]);
    for (const s of [-1, 1]) { _b.set(Math.sin(a) * s, 0, Math.cos(a) * s).applyQuaternion(_q); const yk = Math.pow(Math.max(0, _c.copy(G.kamera.position).sub(_a).normalize().dot(_b)), 24); for (let i = 0; i < 6; i++) { const z0 = i * 13, z1 = z0 + 13.5, g = Math.pow(1 - i / 6, 1.6) * 0.34; _c.copy(_a).addScaledVector(_b, z0); _d.copy(_a).addScaledVector(_b, z1); E.cizgi(_c, _d, 1.0 + i * 1.5, 1.9 * g, 1.25 * g, 0.55 * g, 2, 1); } if (yk > 0.02) this.isilti(_a, 9 + 26 * yk, [2.6 * yk, 1.8 * yk, 0.9 * yk]); }
  }
  // İlk Işık: Kaptan Suna'nın gemisi. Dibe yakın olduğu için ışığı kızıl ve sönük; yaklaştıkça beyazlaşır
  ilkIsik(dt) {
    if (G.kip !== 'son') return; const t = G.sahne2.bitis.t; if (t < 5) return; const u = smooth(5, 17, t), son = smooth(45.5, 48.6, t), P = this.isikP.set(lerp(-3, 7.5, u) , lerp(9, 3.2, u) + Math.sin(this.t * 0.4) * 0.25, lerp(-360, -31, 1 - Math.pow(1 - u, 2.2)) - son * 70), b = smooth(8, 16, t), E = G.efekt; _q.setFromEuler(_eu.set(0.05 + Math.sin(this.t * 0.31) * 0.02, lerp(0.2, -0.55, u), Math.sin(this.t * 0.23) * 0.04 - 0.05)); const ton = [lerp(1.9, 2.6, b), lerp(0.16, 1.9, b), lerp(0.05, 1.1, b)], don = lerp(0.12, 1, b);
    G.cizim.ciz('ilk_isik', P, _q, 1.55, [0, 0, 0.5 + b * (0.9 + 0.15 * Math.sin(this.t * 2)), 0], ton); _q2.setFromAxisAngle(Z, this.t * 0.35 * don); _q2.premultiply(_q); G.cizim.ciz('ilk_halka', P, _q2, 1.55, [0, 0, 0.4 + b, 0], ton);
    _a.set(0, 0.3, 9.2).multiplyScalar(1.55).applyQuaternion(_q).add(P); _b.set(0, 0.3, 9.2 + 5 + Math.sin(this.t * 23) * 0.4).multiplyScalar(1.55).applyQuaternion(_q).add(P); E.cizgi(_a, _b, 1.8, ton[0] * 0.7, ton[1] * 0.7, ton[2] * 0.7, 1, 0.75); for (let i = 0; i < 3; i++) { const R = 9 + i * 7 + ((this.t * 5) % 7), g = 0.35 * b * (1 - R / 30) * (0.3 + G.ui.dz * 1.6); if (g > 0.01) for (let j = 0; j < 30; j++) { const a = (j / 30) * TAU, c = a + TAU / 30; _a.set(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, P.z - 3); _b.set(P.x + Math.cos(c) * R, P.y + Math.sin(c) * R, P.z - 3); E.cizgi(_a, _b, 0.16, 2.2 * g, 1.7 * g, 1.1 * g, 0, 0.9); } } // sesi yayılan halkalar
  }
  asiliCiz() {
    const L = G.kayit.dusen || [], n = Math.min(this.asili.length, L.length); if (!n || G.kip === 'son' || this.gor < 0.05) return; for (let i = 0; i < n; i++) { const u = this.asili[i]; _q.setFromAxisAngle(u.e, Math.sin(this.t * 0.05 + u.f) * 0.10); _q2.copy(_q).multiply(u.q); _a.copy(u.p); _a.y += Math.sin(this.t * 0.11 + u.f) * 0.5; G.cizim.ciz(L[L.length - 1 - i], _a, _q2, u.s * this.gor, [0, 0.25, 0.35, 0], [1.5, 0.16, 0.06]); _b.copy(_a).add(_c.set(0, 0, 0.01)); G.efekt.cizgi(_a, _b, 5.2 * u.s * this.gor, 0.20, 0.022, 0.008, 0, 0.7); }
  }

  ciz(dt) { this.t += dt; const az = G.efekt.kalite < 1; this.fener(dt); this.ilkIsik(dt); if (G.gorunum === 3) this.asiliCiz(); [this.demir, this.buz, this.filo, this.ufuk][G.gorunum]?.call(this, dt, az); this.uzak.ciz(dt); this.yildizKay(dt); }

  // seyrek kayan yıldız: gökte ince, kısa bir çizgi
  yildizKay(dt) {
    this.kT -= dt; if (this.kT <= 0) { this.kT = rnd(3.5, 9); const a = rnd(TAU), d = v3(Math.cos(a), Math.sin(a) * 0.6, 0); this.kayan = { p: v3(rnd(-330, 330), rnd(60, 280), -620), d, t: 0, o: rnd(0.6, 1.1) }; }
    const k = this.kayan; if (!k) return; k.t += dt; const u = k.t / k.o; if (u >= 1) { this.kayan = null; return; } const g = Math.sin(u * Math.PI) * 1.5; _a.copy(k.p).addScaledVector(k.d, u * 210); _b.copy(_a).addScaledVector(k.d, -70 * Math.sin(u * Math.PI)); G.efekt.cizgi(_a, _b, 1.0, 1.0 * g, 1.1 * g, 1.3 * g, 2, 0.8);
  }

  // ------------------------------------------------------------------ 0
  demir(dt, az) {
    const L = 1350, k = 0.3, z = ((760 + G.mesafe * k) % L) - L + 40, C = G.cizim, E = G.efekt, t = this.t;
    if (z > -440) {
      const B = _e.set(94, -12, z), g = smooth(-440, -360, z), I = this.ist, fx = [0, 0, 0.8, 0]; C.ciz('ist_govde', B, I.q, 2.5 * g, fx, SARI); _q.copy(I.q).multiply(_q2.setFromAxisAngle(Z, t * 0.22)); C.ciz('ist_halka', B, _q, 2.5 * g, [0, 0, 0.55, 0], SARI);
      const f = (t * 0.75) % 1; if (f < 0.12) { _a.set(0, 4.6, -2).multiplyScalar(2.5).applyQuaternion(I.q).add(B); this.isilti(_a, 3.2 * Math.sin((f / 0.12) * Math.PI), KIZIL); }
      for (const r of I.kayalar) { r.q.premultiply(_q.setFromAxisAngle(Y, dt * 0.05)); C.ciz(r.ad, _a.copy(r.p).add(B), r.q, r.s * g, undefined, [0.8, 0.78, 0.74]); }
      for (const d of this.dron) {
        const r = I.kayalar[d.k]; _d.copy(d.p);
        if (d.tur === 'kes') { const a = d.f + t * d.w; d.p.set(Math.cos(a) * (r.s + 5), d.y * 5 + Math.sin(t * 0.6 + d.f) * 1.5, Math.sin(a) * (r.s + 5)).add(r.p).add(B); _a.copy(r.p).add(B); yonel(_q, _b.copy(_a).sub(d.p)); d.q.slerp(_q, 0.2); }
        else { const u = 0.5 - 0.5 * Math.cos(t * 0.35 + d.f), gid = Math.sin(t * 0.35 + d.f) > 0; _a.copy(r.p).multiplyScalar(0.72); _b.set(6, 8, -8); d.p.copy(_a).lerp(_b, u).add(B); d.p.y += Math.sin(u * Math.PI) * 7; _a.sub(_b).multiplyScalar(gid ? -1 : 1); yonel(_q, _a); d.q.slerp(_q, 0.05); }
        C.ciz('maden', d.p, d.q, 1.25 * g, [0, 0, 1, 0], SARI);
        if (d.tur === 'kes' && z > -330 && Math.sin(t * 0.9 + d.f * 3) > -0.2) { // kesici ışın
          _a.copy(r.p).add(B); _c.copy(_a).sub(d.p).normalize(); _b.copy(_a).addScaledVector(_c, -r.s * 0.86).addScaledVector(Y, Math.sin(t * 2.3 + d.f) * 2.4); for (const s of [-1, 1]) { _d.set(s * 1.0, -0.45, -1.8).applyQuaternion(d.q).add(d.p); E.cizgi(_d, _b, 0.14, 2.6, 1.1, 0.3, 2, 0.9); }
          if (dt > 0 && Math.random() < dt * 14) { rasgeleYon(_d).multiplyScalar(9); E.kivilcim(_b, _d.x - _c.x * 9, _d.y - _c.y * 9, _d.z + yer(k), 4, 1.8, 0.5, rnd(0.4, 0.9), 0.10, 0.04, 0.8, 1); if (!az && Math.random() < 0.3) E.bulut(_b, -_c.x * 4, -_c.y * 4, yer(k), [0.16, 0.12, 0.09], 1.6, 0.8, 3.4, 3, undefined, 0.02); }
        }
      }
    }
    // gezegenin atmosferinde yanan göktaşları
    const g = G.bolum.gok.gez; this.mT -= dt; if (this.mT <= 0 && this.meteor.length < 4) { this.mT = rnd(0.7, 2.6); const a = rnd(TAU), R = rnd(0.1, 0.72); this.meteor.push({ x: Math.cos(a) * R, y: Math.sin(a) * R, d: rnd(-0.6, 0.6), t: 0, o: rnd(0.9, 1.7) }); }
    if (g) { const D = 640; _e.set(...g.yon).normalize(); _c.crossVectors(_e, Y).normalize(); _d.crossVectors(_c, _e); const R = Math.tan(g.r) * D; for (let i = this.meteor.length - 1; i >= 0; i--) { const m = this.meteor[i]; m.t += dt; const u = m.t / m.o; if (u >= 1) { this.meteor.splice(i, 1); continue; } const w = Math.sin(u * Math.PI), x = m.x + Math.sin(m.d) * u * 0.22, y = m.y - Math.cos(m.d) * u * 0.22; _a.copy(_e).multiplyScalar(D).addScaledVector(_c, x * R).addScaledVector(_d, y * R).add(G.kamera.position); _b.copy(_a).addScaledVector(_c, -Math.sin(m.d) * 24 * w).addScaledVector(_d, Math.cos(m.d) * 24 * w); E.cizgi(_a, _b, 1.0, 2.4 * w, 1.2 * w, 0.45 * w, 2, 0.9); } }
  }
  isilti(p, b, c) { G.efekt.cizgi(_c.copy(p).addScaledVector(X, -0.01), _d.copy(p).addScaledVector(X, 0.01), b, c[0], c[1], c[2], 0, 0.8); }

  // ------------------------------------------------------------------ 1
  buz(dt, az) {
    const t = this.t, C = G.cizim, E = G.efekt, a = G.yonetmen.asama, kac = G.kip === 'oyun' && a !== 'yol' ? 1 : 0; this.kac = damp(this.kac, kac, kac ? 0.8 : 0.5, dt); // Leviathan gelirken sürü kaçar
    const mrk = (t, o) => o.set(Math.sin(t * 0.115) * 80, 37 + Math.sin(t * 0.19) * 10 + this.kac * 95, -128 + Math.cos(t * 0.083) * 34 - this.kac * 210);
    if (this.kac < 0.97) for (const v of this.vatoz) {
      if (az && v.i > 3) continue; const g = t - v.sira * 0.75; mrk(g, _a); mrk(g + 0.2, _b); _b.sub(_a); if (_b.lengthSq() < 1e-6) _b.set(1, 0, 0); _b.normalize(); _c.crossVectors(Y, _b).normalize(); v.p.copy(_a).addScaledVector(_c, v.yan * v.sira * 14); v.p.y += Math.sin(t * 0.9 + v.f) * 1.8 - v.sira * 2.2;
      yonel(_q, _b); _q.multiply(_q2.setFromAxisAngle(Z, Math.sin(t * 0.42 + v.f) * 0.22 + (_b.x > 0 ? 1 : -1) * 0.3 /* sırtını kameraya yatır */)); v.q.copy(_q); C.ciz('vatoz', v.p, v.q, v.s * (1 - this.kac), [0, 0, 0.85 + 0.5 * Math.sin(t * 1.7 - v.sira * 1.1), v.f], MAVI);
      if (dt > 0 && Math.random() < dt * 5) { _a.set(rnd(-3, 3), 0, 1.5).multiplyScalar(v.s).applyQuaternion(v.q).add(v.p); E.kivilcim(_a, rnd(-1, 1), rnd(-2, 0.5), yer(0), 0.35, 1.3, 1.8, rnd(1, 2.4), 0.16, 0, 0.01, 1); } // geride kalan ışıklı buz tozu
    }
    // gayzerler: yakın dev kayalar sırayla püskürür
    if (dt > 0) for (let i = 0; i < this.dev.length; i++) { const d = this.dev[i], z = d.pz ?? -999; if (z > -30 || z < -300) continue; const f = (t * 0.21 + i * 0.37) % 1; if (f > 0.42) continue; const n = _a.set(-Math.sign(d.x) * 0.55, 0.8, 0.25).normalize(), guc = Math.sin((f / 0.42) * Math.PI); if (Math.random() < dt * 26 * guc) { _b.set(d.x, d.y, z).addScaledVector(n, d.s * 0.92); rasgeleYon(_c).multiplyScalar(4); E.bulut(_b, n.x * 26 * guc + _c.x, n.y * 26 * guc + _c.y, n.z * 26 * guc + _c.z + yer(d.k), [0.16, 0.30, 0.38], rnd(1.4, 2.4), d.s * 0.10, d.s * rnd(0.35, 0.6), 3, undefined, 0.35); for (let j = 0; j < 2; j++) { rasgeleYon(_c).multiplyScalar(7); E.kivilcim(_b, n.x * 40 * guc + _c.x, n.y * 40 * guc + _c.y, n.z * 40 + _c.z + yer(d.k), 0.8, 1.9, 2.4, rnd(0.9, 1.8), 0.13, 0.03, 0.3, 1); } } }
    if (dt > 0 && Math.random() < dt * 3.5) { const s = Math.random() < 0.5 ? -1 : 1; _a.set(s * rnd(26, 90), rnd(-40, 50), rnd(-170, -60)); E.bulut(_a, 0, 0, 0, [0.5, 1.1, 1.3], rnd(0.4, 0.8), 0.6, rnd(1.6, 3), 4); } // kırılan buz parıltısı
  }

  // ------------------------------------------------------------------ 2
  filo(dt, az) {
    const t = this.t, C = G.cizim, E = G.efekt, sus = G.kip === 'oyun' && G.yonetmen.asama !== 'yol' ? 0.4 : 1; // boss dövüşürken arka plan geri çekilir: göz boss'un mermisinde kalsın
    for (const g of this.gemi) {
      if (g.can > 0) g.gel = Math.min(1, g.gel + dt * 0.45); const u = 1 - g.gel, e = u * u * u; g.p.copy(g.ev); g.p.x += Math.sin(t * 0.05 + g.f) * 22 + (g.dost ? -1 : 1) * e * 260; g.p.y += Math.sin(t * 0.11 + g.f * 2) * 5; g.p.z += Math.sin(t * 0.04 + g.f) * 18 - e * 220;
      if (g.can <= 0) { g.gel -= dt; if (g.gel <= 0) { g.gel = 0; g.can = rnd(1, 2.2); g.ev.x = (g.dost ? -1 : 1) * rnd(62, 150); g.ev.y = pick([-1, 1, 1]) * rnd(26, 60); g.ev.z = rnd(-290, -165); } continue; } // yok olanın yerine geriden yenisi gelir
      _a.set(g.dost ? 0.8 : -0.8, 0, -0.62); yonel(g.q, _a); g.q.multiply(_q2.setFromAxisAngle(Z, Math.sin(t * 0.13 + g.f) * 0.12)); C.ciz('kruvazor', g.p, g.q, g.s, [0, clamp(0.7 - g.can * 0.6), 0.75, 0], g.dost ? MAVI : KIZIL);
      _a.set(0, 0.1, 10).multiplyScalar(g.s).applyQuaternion(g.q).add(g.p); _b.set(0, 0.1, 14 + Math.sin(t * 31 + g.f) * 0.5).multiplyScalar(g.s).applyQuaternion(g.q).add(g.p); const c = g.dost ? MAVI : KIZIL; E.cizgi(_a, _b, 1.3 * g.s, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 0, 0.7);
      if (dt > 0 && g.can < 0.7 && Math.random() < dt * 7) { _a.set(rnd(-1, 1), 1.4, rnd(-4, 6)).multiplyScalar(g.s).applyQuaternion(g.q).add(g.p); E.bulut(_a, rnd(-2, 2), 4, yer(0) + 10, [1.1, 0.34, 0.08], rnd(0.8, 1.4), 1.6, rnd(3, 6), 2, undefined, 0.02); E.bulut(_a, rnd(-2, 2), 5, yer(0) + 14, [0.06, 0.05, 0.05], rnd(1.8, 3), 2, rnd(6, 11), 3, undefined, 0.02); }
      g.ates -= dt; if (g.ates <= 0 && g.gel > 0.95) { g.ates = rnd(0.5, 2.4) / sus; const H = this.gemi.filter(x => x.dost !== g.dost && x.can > 0 && x.gel > 0.9 && x.ev.y * g.ev.y > 0); /* ışınlar nişangâhın önünden geçmesin: yalnız aynı yarıdakiler dövüşür */ if (H.length) { const h = pick(H), n = rndi(1, 3); for (let i = 0; i < n; i++) this.atis.push({ g, h, t: -i * 0.13, o: 0.34, da: v3(rnd(-1, 1), 1, rnd(-6, 3)), db: v3(rnd(-1.4, 1.4), rnd(-1, 1), rnd(-6, 7)) }); } }
    }
    for (let i = this.atis.length - 1; i >= 0; i--) { // ışın topları: ucu ilerleyen kısa çizgi
      const a = this.atis[i]; a.t += dt; if (a.t < 0) continue; const u = a.t / a.o; if (u >= 1 || a.g.can <= 0) { if (u >= 1 && a.h.can > 0) { _b.copy(a.db).multiplyScalar(a.h.s).applyQuaternion(a.h.q).add(a.h.p); E.bulut(_b, 0, 0, yer(0), [3, 1.3, 0.4], 0.28, 1.2, 4.5, 0, undefined, 0.01); a.h.can -= rnd(0.02, 0.09); if (a.h.can <= 0) this.gemiPatla(a.h); } this.atis.splice(i, 1); continue; }
      _a.copy(a.da).multiplyScalar(a.g.s).applyQuaternion(a.g.q).add(a.g.p); _b.copy(a.db).multiplyScalar(a.h.s).applyQuaternion(a.h.q).add(a.h.p); _c.lerpVectors(_a, _b, clamp(u * 1.25 - 0.25)); _d.lerpVectors(_a, _b, Math.min(1, u * 1.25)); const c = a.g.dost ? MAVI : KIZIL; E.cizgi(_c, _d, 0.7, c[0] * sus, c[1] * sus, c[2] * sus, 0, 0.75);
    }
    const av = (k, t, o) => o.set(k.x + Math.sin(t * k.w + k.f) * k.a, k.y + Math.sin(t * k.w * k.n + k.f * 2) * k.b, k.z + Math.cos(t * k.w * 0.8 + k.f) * k.c);
    for (const k of this.avci) { if (az && k.f > 3) continue; const c = k.dost ? MAVI : KIZIL; av(k, t, _a); for (let i = 1; i <= 3; i++) { av(k, t - i * 0.11, _b); const g = (1 - i / 4) * 0.9 * sus; E.cizgi(_a, _b, 0.55 * (1 - i * 0.2), c[0] * g, c[1] * g, c[2] * g, 0, 0.8); _a.copy(_b); } }
    // yanan enkazlar: alev, kıvılcım, kısa devre arkları
    if (dt > 0) for (let i = 0; i < this.hurdalik.length; i++) { const u = this.hurdalik[i], z = u.pz ?? -999; if (z > 4 || z < -260) continue; const n = dt * (az ? 4 : 9); if (Math.random() < n) { rasgeleYon(_a).multiplyScalar(u.s * 2.6); _b.set(u.x, u.y, z).add(_a); E.bulut(_b, _a.x * 0.3, 2 + _a.y * 0.3, yer(u.k), [1.5, 0.45, 0.1], rnd(0.6, 1.2), u.s * 0.35, u.s * rnd(0.8, 1.5), 2, undefined, 0.1); if (Math.random() < 0.6) E.bulut(_b, _a.x * 0.3, 4, yer(u.k) + 6, [0.07, 0.055, 0.05], rnd(1.6, 2.8), u.s * 0.6, u.s * rnd(1.8, 3), 3, undefined, 0.1); } if (Math.random() < dt * 0.7) { rasgeleYon(_a).multiplyScalar(u.s * 2.4); rasgeleYon(_c).multiplyScalar(u.s * 1.6); _b.set(u.x, u.y, z).add(_a); _c.add(_b); E.simsek(_b, _c, [0.7, 1.2, 2.6], 0.14); for (let j = 0; j < 8; j++) { rasgeleYon(_d).multiplyScalar(rnd(6, 16)); E.kivilcim(_c, _d.x, _d.y, _d.z + yer(u.k), 4, 2, 0.7, rnd(0.4, 1), 0.10, 0.04, 0.9, 1); } } }
  }
  gemiPatla(g) { const E = G.efekt, s = g.s; g.can = 0; g.gel = 3.5; E.bulut(g.p, 0, 0, yer(0), [6, 3, 1], 0.5, 4 * s, 20 * s, 0, undefined, 0.01); E.bulut(g.p, 0, 0, yer(0), [1.3, 0.55, 0.2], 1.1, 3 * s, 19 * s, 1, undefined, 0.01); for (let i = 0; i < 12; i++) { rasgeleYon(_a).multiplyScalar(rnd(3, 13)); _b.copy(g.p).addScaledVector(_a, 0.6); E.bulut(_b, _a.x, _a.y, _a.z + yer(0), [4, 1.3, 0.3], rnd(0.8, 1.8), 3 * s, rnd(5, 9) * s, 2, undefined, 0.02); } for (let i = 0; i < 5; i++) { rasgeleYon(_a).multiplyScalar(rnd(2, 7)); E.bulut(g.p, _a.x, _a.y, _a.z + yer(0), [0.07, 0.055, 0.05], rnd(2, 3.4), 4 * s, 12 * s, 3, undefined, 0.02); } for (let i = 0; i < 40; i++) { rasgeleYon(_a).multiplyScalar(rnd(10, 46)); E.kivilcim(g.p, _a.x, _a.y, _a.z + yer(0), 5, 2, 0.6, rnd(0.8, 2.2), 0.22, 0.05, 0.4, 1); } }

  // ------------------------------------------------------------------ 3
  ufuk(dt, az) {
    this.gor = damp(this.gor, G.kip === 'son' ? 0 : 1, 0.9, dt); const gor = this.gor; if (gor < 0.03) return; // ufka düşerken sahne yalnız kara deliğe kalır
    const t = this.t, C = G.cizim, E = G.efekt; _e.copy(G.gok.bh).normalize(); _c.crossVectors(_e, Y).normalize(); _d.crossVectors(_c, _e); const f = _b, yol = (u, a, sp, sq, o) => { const R = 150 * Math.pow(1 - u, 0.85) + 5, g = a + u * u * 7.5 + u * 1.2; return o.copy(_e).multiplyScalar(30 + u * 560).addScaledVector(_c, Math.cos(g) * R * 1.25 + sp * 9 * (1 - u)).addScaledVector(_d, Math.sin(g) * R * 0.7 + sq * 9 * (1 - u)); };
    // gelgit: ufka yaklaştıkça taş hem hızlanır (u' ~ 1/r^½) hem gidiş yönünde uzar hem kızarır
    for (let i = 0; i < this.akan.length; i++) { const k = this.akan[i]; if (az && i % 2) continue; k.u += dt * k.w * (0.7 + 2.6 * k.u * k.u); if (k.u >= 1) k.u -= 1; const a = (k.kol / 3) * TAU + t * 0.012; yol(k.u, a, k.sap, k.sap2, _a); yol(Math.min(1, k.u + 0.012), a, k.sap, k.sap2, f); f.sub(_a).normalize(); _q.setFromUnitVectors(Z, f); const uz = 1 + k.u * k.u * 5, g = smooth(0, 0.08, k.u) * (1 - smooth(0.9, 1, k.u)) * gor; _s.set(k.s / Math.sqrt(uz), k.s / Math.sqrt(uz), k.s * uz).multiplyScalar(g); if (k.u < 0.3) { _q2.copy(k.q).slerp(_q, smooth(0.1, 0.3, k.u)); _q.copy(_q2); } C.ciz('akinti', _a, _q, _s, [0, 0, 1, smooth(0.25, 0.85, k.u) * 1.25], [0.8, 0.74, 0.7]); }
    // dikilitaş halkası: yazılar sırayla yanar, yanan taş komşusuna ışık uzatır
    const R = 104, D = 235, n = this.halka; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.018, p = v => v.copy(_e).multiplyScalar(D).addScaledVector(_c, Math.cos(a) * R * 1.2).addScaledVector(_d, Math.sin(a) * R * 0.86); p(_a); _s.copy(_c).multiplyScalar(Math.cos(a)).addScaledVector(_d, Math.sin(a)); _q.setFromUnitVectors(Y, _s); _q.multiply(_q2.setFromAxisAngle(Y, t * 0.12 + i)); const y = Math.pow(Math.max(0, Math.sin(t * 0.9 - (i / n) * TAU)), 6); C.ciz('dikit', _a, _q, 2.3 * gor, [0, 0, 0.12 + y * 1.5, 0], RUN); if (y > 0.25) { const b = ((i + 1) / n) * TAU + t * 0.018; f.copy(_e).multiplyScalar(D).addScaledVector(_c, Math.cos(b) * R * 1.2).addScaledVector(_d, Math.sin(b) * R * 0.86); const w = (y - 0.25) * 0.5 * gor; E.cizgi(_a, f, 0.8, RUN[0] * w, RUN[1] * w, RUN[2] * w, 1, 0.6); } }
  }
}
