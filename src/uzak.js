// Uzaktaki büyükler: her sektörün boss'u, dövüşten çok önce ufukta kendi işini yaparken görülür. Yalnız görüntü; vurulmaz, çarpmaz.
//   0 Çatlak gezegen: Öğütücü'nün yediği dünya, sonra kayaları öğütmeye devam eden Öğütücü   1 Leviathan: buzların arkasından geçen gölge
//   2 Kara Sancak: yanımızda süzülür, sonra öne geçip bekler                          3 Göz: karanlıkta açılır, gemiyi izler
import * as THREE from 'three';
import { G } from './g.js';
import { bak } from './dusman.js';
import { clamp, damp, lerp, rnd, smooth, v3, TAU, rasgeleYon, rasgeleQuat, tohumlu } from './yardimci.js';

const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _p = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e = new THREE.Euler(), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
const SARI = [1.3, 0.6, 0.1], KIZIL = [1.3, 0.22, 0.12], MAVI = [0.3, 0.95, 1.6], KOR = [2.6, 0.75, 0.16], ALTIN = [1.6, 0.85, 0.25], ISIRIK = v3(-0.45, 0.5, 0.75).normalize();
const N = 22, BOY = Array.from({ length: N }, (_, i) => { const t = i / N; return lerp(0.92, 0.30, t ** 1.25) + 0.16 * Math.sin(Math.PI * clamp(t * 1.8)); }), ARALIK = []; { let s = 3.4; for (const b of BOY) { ARALIK.push(s); s += b * 1.95; } ARALIK.push(s); }

export class Uzak {
  constructor() { const r = tohumlu(41); this.t = 0; this.uO = 0; this.an = new Set(); this.kap = 0; this.kirp = 4; this.gq = new THREE.Quaternion(); this.lev = null; this.parca = Array.from({ length: 40 }, () => ({ f: r(), a: r() * TAU, y: r(), s: 0.5 + r() * r() * 3.4, q: rasgeleQuat(), ad: r() < 0.5 ? 'kaya1' : 'kaya3' })); }
  // u eşiğini ilk geçişte bir kez doğru döner
  _ilk(ad, u, e) { if (u < e || u > e + 0.12 || this.an.has(ad)) return false; this.an.add(ad); return true; }
  ciz(dt) {
    this.t += dt; const M = G.yonetmen; if (!M || (G.kip !== 'oyun' && G.kip !== 'seviye' && G.kip !== 'duraklat')) return; const u = M.asama === 'yol' ? G.ilerleme || 0 : 1; if (u < this.uO - 0.02) { this.an.clear(); this.lev = null; this.kap = 0; } this.uO = u; [this.umut, this.leviathan, this.sancak, this.goz][G.gorunum]?.call(this, dt, u);
  }
  _isilti(p, b, c, k = 1) { G.efekt.cizgi(_c.copy(p).addScaledVector(X, -0.01), _d.copy(p).addScaledVector(X, 0.01), b, c[0] * k, c[1] * k, c[2] * k, 0, 0.8); }

  // ------------------------------------------------------------------ 0
  umut(dt, u) {
    const C = G.cizim, E = G.efekt, t = this.t, dur = -G.hiz;
    if (u > 0.12 && u < 0.72) {
      const w = (u - 0.12) / 0.60, S = 4.6 * smooth(0.12, 0.17, u), R = 10 * S; _p.set(lerp(78, 172, w ** 1.5), lerp(-54, -92, w ** 1.4), lerp(-600, -110, w)); _q.setFromEuler(_e.set(0.06, Math.sin(t * 0.035) * 0.22, -0.12 + t * 0.002)); C.ciz('umut', _p, _q, S, [0, 0, 0.52 + 0.08 * Math.sin(t * 0.7), -1], KOR);
      _a.copy(ISIRIK).applyQuaternion(_q); _b.copy(_p).addScaledVector(_a, R * 0.42); this._isilti(_b, R * 0.75, [1.1, 0.32, 0.07], 0.22); _q2.setFromUnitVectors(Z, _a);
      for (const k of this.parca) { // çukurdan kopup uzaya savrulan parçalar
        const f = (k.f + t * 0.006) % 1, g = smooth(0, 0.1, f) * (1 - smooth(0.82, 1, f)), yay = R * (0.18 + f * 0.75) * (0.35 + k.y); _b.set(Math.cos(k.a + f * 1.4) * yay, Math.sin(k.a + f * 1.4) * yay, R * (0.75 + f * 1.9)).applyQuaternion(_q2).add(_p); _q3.setFromAxisAngle(Y, t * 0.1 + k.a).multiply(k.q); C.ciz(k.ad, _b, _q3, k.s * g * S * 0.42, [0, 0, 0, -1], [0.74, 0.62, 0.5]);
      }
      if (dt > 0 && Math.random() < dt * 9) { rasgeleYon(_c).multiplyScalar(R * 0.3); _b.copy(_p).addScaledVector(_a, R * 0.5).add(_c); E.kivilcim(_b, _a.x * 9 + _c.x * 0.2, _a.y * 9 + _c.y * 0.2, _a.z * 9 + dur, 3.4, 1.1, 0.2, rnd(1.4, 3), 0.42, 0.06, 0.05, 1); }
    }
    if (u > 0.46 && u < 0.90) { // Öğütücü: önündeki kayayı dişleriyle küçültür, bitince yenisi gelir
      const w = (u - 0.46) / 0.44, s = 3.3 * smooth(0.46, 0.50, u) * (1 - smooth(0.87, 0.90, u)); if (s < 0.05) return; _p.set(lerp(-6, -66, w), 58 + Math.sin(t * 0.21) * 3, lerp(-400, -290, w)); const yon = _a.set(-0.86, -0.16, 0.42).normalize(), d = (t * 0.075) % 1, gel = smooth(0, 0.16, d), c = 0.24 + 0.2 * Math.sin(t * 5.2), kr = s * 3.5 * (1 - smooth(0.16, 1, d) * 0.86) * smooth(0, 0.05, d);
      bak(_q, yon, Math.sin(t * 0.3) * 0.12); C.ciz('ogutucu', _p, _q, s, [0, 0.12, 1.15, -0.8], SARI); for (let i = 0; i < 2; i++) { _q2.copy(_q).multiply(_q3.setFromAxisAngle(Z, t * (i ? -2.6 : 2.6) + i)); _b.copy(_p).addScaledVector(yon, (-0.9 + i * 1.15) * s * -1); C.ciz('ogutucu_dis', _b, _q2, s * (1 - i * 0.18), [0, 0, 1.4, -0.8], KIZIL); }
      for (let i = 0; i < 4; i++) { _q2.setFromAxisAngle(Z, (i * TAU) / 4 + TAU / 8); _b.set(0, 5.25, -2.75).multiplyScalar(s).applyQuaternion(_q2).applyQuaternion(_q).add(_p); _q3.setFromAxisAngle(X, c * 2); _q2.premultiply(_q).multiply(_q3); C.ciz('ogutucu_cene', _b, _q2, s, [0, 0, 1, -0.8], SARI); }
      const uz = s * 6.2 + kr * 0.55 + (1 - gel) * 70; _b.copy(_p).addScaledVector(yon, uz); _q3.setFromEuler(_e.set(t * 0.3, t * 0.21, Math.floor(t * 0.075) * 1.7)); C.ciz('kaya3', _b, _q3, kr, [0, 0, 0, -0.8], [0.85, 0.74, 0.62]);
      if (dt > 0 && gel > 0.98 && d < 0.96) { _c.copy(_p).addScaledVector(yon, s * 5.4); if (Math.random() < dt * 22) { rasgeleYon(_d).multiplyScalar(rnd(8, 26)); E.kivilcim(_c, _d.x, _d.y, _d.z + dur, 5, 2.2, 0.5, rnd(0.6, 1.5), 0.36, 0.06, 0.5, 1); } if (Math.random() < dt * 7) { rasgeleYon(_d).multiplyScalar(5); E.bulut(_c, _d.x - yon.x * 7, _d.y + 3, _d.z + dur, [0.20, 0.14, 0.09], rnd(2.4, 4.4), 4, rnd(14, 24), 3, undefined, 0.02); } }
    }
  }

  // ------------------------------------------------------------------ 1
  leviathan(dt, u) {
    if (this._ilk('l1', u, 0.42)) this.lev = { t: 0, y: 1, by: -44, bz: -235, f: 0.6, o: 17 }; if (this._ilk('l2', u, 0.725)) this.lev = { t: 0, y: -1, by: -30, bz: -190, f: 2.4, o: 15 }; const L = this.lev; if (!L) return; L.t += dt; const w = L.t / L.o; if (w >= 1) { this.lev = null; return; } if (w > 0.16 && !L.ses) { L.ses = 1; G.ses.cal('kukreme', 0, _a.set(L.y * -60, L.by, L.bz + 60)); }
    const C = G.cizim, S = 2.7, bas = lerp(-215, 330, w) * L.y, yer = (x, o) => o.set(x, L.by + 15 * Math.sin(x * 0.030 * L.y + L.f + L.t * 0.25), L.bz + 34 * Math.cos(x * 0.019 + L.f)), koy = (x, o, q) => { yer(x, o); yer(x + 2 * L.y, _b); return bak(q, _b.sub(o).normalize(), Math.sin(x * 0.02 + L.t * 0.6) * 0.35); };
    koy(bas, _p, _q); C.ciz('lev_bas', _p, _q, S, [0, 0, 0.5, 0], MAVI); C.ciz('lev_goz', _p, _q, S, [0, 0, 1.4, 0], [2.4, 1.2, 0.3]); _a.set(0, -0.32, 0.1).multiplyScalar(S).applyQuaternion(_q).add(_p); _q2.copy(_q).multiply(_q3.setFromAxisAngle(X, -0.06 - 0.10 * Math.max(0, Math.sin(L.t * 0.9)))); for (const ad of ['lev_ceneR', 'lev_ceneL']) C.ciz(ad, _a, _q2, S, [0, 0, 0.3, 0], MAVI);
    for (let i = 0; i < N; i++) { // ışığı baştan kuyruğa dalga dalga akar
      const b = BOY[i] * S, nb = 0.10 + 0.95 * Math.pow(Math.max(0, Math.sin(L.t * 2.4 - i * 0.42)), 5); koy(bas - ARALIK[i] * S * L.y, _p, _q); C.ciz('lev_segman', _p, _q, b, [0, 0, nb, 0], MAVI); _a.set(0, 1.3 * b, 0.15 * b).applyQuaternion(_q).add(_p); C.ciz('lev_diken', _a, _q, b * 0.6, [0, 0, nb * 0.4, 0], MAVI);
      const y = i === 3 ? 0.86 : i === 9 ? 0.62 : i === 15 ? 0.42 : 0; if (y) { const cp = Math.sin(L.t * 2.1 - i * 0.35) * 0.45 + 0.1; for (const [ad, s] of [['lev_yuzgecR', 1], ['lev_yuzgecL', -1]]) { _a.set(1.22 * s * b, 0.1 * b, 0).applyQuaternion(_q).add(_p); _q2.copy(_q).multiply(_q3.setFromAxisAngle(Z, cp * s)); C.ciz(ad, _a, _q2, S * y, [0, 0, 0.12 + nb * 0.3, 0], MAVI); } }
      if (dt > 0 && Math.random() < dt * 0.9) { rasgeleYon(_c).multiplyScalar(b); _c.add(_p); G.efekt.kivilcim(_c, 0, rnd(-1, 1), -G.hiz, 0.3, 1.2, 1.7, rnd(1.2, 2.6), 0.30, 0, 0.02, 1); }
    }
    koy(bas - ARALIK[N] * S * L.y, _p, _q); C.ciz('lev_kuyruk', _p, _q, S * 0.5, [0, 0, 0.3, 0], MAVI);
  }

  // ------------------------------------------------------------------ 2
  sancak(dt, u) {
    if (u < 0.28 || u > 0.80) return; const C = G.cizim, E = G.efekt, t = this.t, g = smooth(0.70, 0.80, u), k = g * g * g, s = 2.1 * smooth(0.28, 0.33, u); _p.set(lerp(196, 148, smooth(0.28, 0.6, u)) - k * 60, 33 + Math.sin(t * 0.17) * 3, lerp(-470, -285, smooth(0.28, 0.6, u)) - k * 900); bak(_q, _a.set(lerp(0.32, 0, g) * -1, -0.02, -1).normalize(), Math.sin(t * 0.23) * 0.05 + 0.10); const sis = 1 - smooth(0.6, 1, k);
    C.ciz('amiral', _p, _q, s * sis, [0, 0.35, 1.25, -0.6], KIZIL); for (const [x, y] of [[-3.2, 0.4], [0, 0.8], [3.2, 0.4]]) { _a.set(x, y, 20.5).multiplyScalar(s * sis).applyQuaternion(_q).add(_p); _b.set(x, y, 23 + g * 26 + Math.sin(t * 29 + x) * 0.6).multiplyScalar(s * sis).applyQuaternion(_q).add(_p); E.cizgi(_a, _b, 2.1 * s, 1.7 * sis, 0.42 * sis, 0.2 * sis, 2, 0.8); }
    const f = (t * 0.45) % 1; if (f < 0.1) { _a.set(0, 5.6, 4).multiplyScalar(s).applyQuaternion(_q).add(_p); this._isilti(_a, 5 * Math.sin((f / 0.1) * Math.PI), [2.6, 0.35, 0.25]); } if (this._ilk('git', u, 0.71)) G.ses.cal('gecisUgultu', 0, _p);
  }

  // ------------------------------------------------------------------ 3
  goz(dt, u) {
    if (u < 0.36 || u > 0.90) { this.kap = 0; return; } const C = G.cizim, t = this.t, g = smooth(0.36, 0.40, u) * (1 - smooth(0.87, 0.90, u)), acik = u > 0.43 && u < 0.85; this.kirp -= dt; if (this.kirp < 0) this.kirp = rnd(2.5, 6); this.kap = damp(this.kap, !acik ? 0 : this.kirp < 0.15 ? 0.05 : 0.8 + 0.06 * Math.sin(t * 1.3), this.kirp < 0.3 ? 24 : 1.6, dt); if (this._ilk('goz', u, 0.43)) { G.ses.cal('kukreme', 0, _a.set(-60, -20, -230)); G.hat.sok(_a.set(-92, -34, -290), 0.8); }
    _p.set(-92 + Math.sin(t * 0.14) * 7, -33 + Math.sin(t * 0.19) * 4, -290); _a.copy(G.oyuncu.p).sub(_p).normalize(); bak(_q, _a); this.gq.slerp(_q, 1 - Math.exp(-2.2 * dt)); const S = 3.1 * g, k = this.kap; C.ciz('goz_kure', _p, this.gq, S, [0, 0, 0.12 + k * 1.25, -0.6], ALTIN); for (let i = 0; i < 2; i++) { _q.copy(this.gq); if (i) _q.multiply(_q2.setFromAxisAngle(Z, Math.PI)); _q.multiply(_q2.setFromAxisAngle(X, k * 0.82 - 0.14)); C.ciz('goz_kapak', _p, _q, S, [0, 0, 0.2 + k, -0.6], ALTIN); }
    for (let i = 0; i < 3; i++) { _a.set(i === 0 ? 1 : i === 1 ? 0.2 : 0.5, i === 0 ? 0.2 : i === 1 ? 1 : 0.4, i === 0 ? 0 : i === 1 ? 0.3 : 1).normalize(); _q.setFromAxisAngle(_a, t * (i === 1 ? -0.4 : 0.3) * (1 + i * 0.3)).multiply(_q2.setFromAxisAngle(X, i * 1.1)); C.ciz('goz_halka', _p, _q, (1.75 + i * 0.5) * 1.44 * g, [0, 0, 0.15 + k * 0.6, 0], i === 1 ? [1.0, 0.45, 2] : ALTIN); } if (k > 0.1) { _b.copy(G.kamera.position).sub(_p).normalize().multiplyScalar(S * 4.4).add(_p); this._isilti(_b, S * 6.5, [1.5, 0.85, 0.28], 0.30 * k); }
  }
}
