// Fizik motoru: katı cisimler (konum + yönelim), itme temelli çarpışma, patlama ve kütleçekim.
//
//  Çarpışma: n doğrultusunda  j = -(1+e)·vₙ / (1/m₁ + 1/m₂),  teğet doğrultuda Coulomb sürtünmesi |jₜ| <= μ·j.
//  Teğet itme cismi döndürür: Δω = (r × J)/I,  I = ⅖·m·r² (dolu küre). İki cisme eşit ve ters J uygulandığı için
//  çizgisel ve açısal momentum tam korunur; e < 1 iken kinetik enerji azalır (test/fizik.mjs bunu ölçer).
//  Uzayda sürtünme yoktur: enkaz, koptuğu cismin hızını taşımaya devam eder.
import * as THREE from 'three';
import { G } from './g.js';
import { clamp, rnd, rndi, v3, rasgeleYon, rasgeleQuat } from './yardimci.js';

const _n = v3(), _ra = v3(), _rb = v3(), _vr = v3(), _J = v3(), _t = v3(), _k = v3(), _a = v3(), _b = v3(), _c = v3(), _q = new THREE.Quaternion();
export const atalet = b => 0.4 * b.m * b.r * b.r;

// a ve b küre gibi çarpışır. a.p,a.v,a.av,a.m,a.r. Dönen: normal itme büyüklüğü (temas yoksa 0)
export function carpis(a, b, e = 0.45, mu = 0.35, duzelt = true) {
  _n.copy(b.p).sub(a.p); const u2 = _n.lengthSq(), R = a.r + b.r; if (u2 >= R * R || u2 < 1e-9) return 0;
  const u = Math.sqrt(u2), gir = R - u; _n.multiplyScalar(1 / u);
  _ra.copy(_n).multiplyScalar(a.r - gir / 2); _rb.copy(_ra).add(a.p).sub(b.p);         // ortak temas noktasına kollar
  _vr.copy(b.v).sub(a.v); if (b.av) _vr.add(_k.crossVectors(b.av, _rb)); if (a.av) _vr.sub(_k.crossVectors(a.av, _ra));
  const vn = _vr.dot(_n), ia = a.sabit ? 0 : 1 / a.m, ib = b.sabit ? 0 : 1 / b.m; if (ia + ib === 0) return 0;
  if (duzelt) { const k = (gir * 0.25) / (ia + ib); if (ia) a.p.addScaledVector(_n, -k * ia); if (ib) b.p.addScaledVector(_n, k * ib); }
  if (vn >= 0) return 0;
  const j = (-(1 + e) * vn) / (ia + ib); _J.copy(_n).multiplyScalar(j);
  _t.copy(_vr).addScaledVector(_n, -vn); const vt = _t.length();
  if (vt > 1e-4) { _t.multiplyScalar(1 / vt); const Ia = a.av && ia ? _ra.lengthSq() / atalet(a) : 0, Ib = b.av && ib ? _rb.lengthSq() / atalet(b) : 0; _J.addScaledVector(_t, -Math.min(mu * j, vt / (ia + ib + Ia + Ib))); }
  if (ia) { a.v.addScaledVector(_J, -ia); a.av?.addScaledVector(_k.crossVectors(_ra, _J), -1 / atalet(a)); }
  if (ib) { b.v.addScaledVector(_J, ib); b.av?.addScaledVector(_k.crossVectors(_rb, _J), 1 / atalet(b)); }
  return j;
}
// J itmesini cismin p noktasına uygula: hem iter hem döndürür
export function itme(h, p, J) { if (!h.m || h.sabit) return; h.v.addScaledVector(J, 1 / h.m); if (h.av) { _ra.copy(p).sub(h.p).clampLength(0, h.r); h.av.addScaledVector(_k.crossVectors(_ra, J), 1 / atalet(h)); h.av.clampLength(0, 14); } }
// q' = ½·ω·q  (küçük adımda eksen-açı ile)
export function dondur(q, av, dt) { const w = av.length(); if (w < 1e-4) return q; return q.premultiply(_q.setFromAxisAngle(_k.copy(av).multiplyScalar(1 / w), w * dt)).normalize(); }
// ışınımla soğuma: dT/dt = -k·T⁴  =>  T(t) = (1 + 3kt)^(-1/3)
export const soguma = (t, k = 3.2) => Math.pow(1 + 3 * k * t, -1 / 3);

const ENCOK = 460;
export class Fizik {
  constructor() { this.enkaz = []; this.dizi = []; this.temas = 0; }
  sifirla() { this.enkaz.length = 0; this.dizi.length = 0; }

  ekle(o) { // serbest enkaz parçası
    if (this.enkaz.length >= ENCOK * (G.efekt.kalite < 1 ? 0.5 : 1)) { let i = 0, y = -1; for (let k = 0; k < 24; k++) { const j = rndi(0, this.enkaz.length - 1), f = this.enkaz[j].t / this.enkaz[j].o; if (f > y) { y = f; i = j; } } this.enkaz[i] = this.enkaz[this.enkaz.length - 1]; this.enkaz.pop(); }
    const d = { ad: 'parca', p: v3(), v: v3(), q: new THREE.Quaternion(), av: v3(), s: 1, r: 0.3, m: 0.05, t: 0, o: 3, ton: null, sic: 0, isi: 0, enkaz: true, ...o }; this.enkaz.push(d); return d;
  }
  // Modeli gerçek parçalarına ayır. Her parça, bütünün o noktadaki hızını miras alır: v = v₀ + ω × r, üstüne patlamanın ittiği hız.
  dagit(ad, p, q, s, { v = null, av = null, guc = 10, ton = null, sic = 0.5, isi = 0.6, omur = 1, patla = null, atla = null, yogun = 1 } = {}) {
    const P = G.cizim.parcalar.get(ad); if (!P) return []; const L = [], B = v3(); let M = 0; // B: patlamanın parçalara verdiği toplam momentum
    for (let i = 0; i < P.length; i++) {
      const k = P[i]; if (atla?.has(i)) continue; _c.set(k.c[0], k.c[1], k.c[2]).multiplyScalar(s).applyQuaternion(q); const r = k.r * s, d = v3().copy(p).add(_c), m = Math.max(0.02, r * r * r * yogun);
      const h = v3(); if (v) h.copy(v); if (av) h.add(_k.crossVectors(av, _c)); _a.copy(d).sub(patla || p); const u = _a.length(); if (u < 0.05) rasgeleYon(_a); else _a.multiplyScalar(1 / u); _a.add(rasgeleYon(_b).multiplyScalar(0.45)).multiplyScalar((guc * rnd(0.6, 1.25)) / Math.pow(Math.max(r, 0.35), 0.45)); h.add(_a); B.addScaledVector(_a, m); M += m;
      const w = v3(); if (av) w.copy(av); w.add(rasgeleYon(_b).multiplyScalar(rnd(0.4, 1) * guc * 0.32 / Math.max(0.5, r)));
      L.push(this.ekle({ ad: k.ad, p: d, v: h, q: q.clone(), av: w.clampLength(0, 11), s, r: r * 0.72, m, o: rnd(2.6, 4.6) * omur, ton, sic, isi }));
    }
    if (!atla && M > 0) { B.multiplyScalar(1 / M); for (const d of L) d.v.sub(B); } // iç patlama ağırlık merkezini hızlandıramaz
    return L;
  }
  kirinti(ad, p, n, b, { v = null, ton = null, guc = 12, sic = 0.8, boy = [0.08, 0.26] } = {}) { // küçük kıymıklar
    for (let i = 0; i < n * G.efekt.kalite; i++) { rasgeleYon(_a); const s = b * rnd(boy[0], boy[1]), d = v3().copy(p).addScaledVector(_a, b * 0.5), h = v3().copy(_a).multiplyScalar(rnd(0.35, 1.4) * guc); if (v) h.add(v); this.ekle({ ad: typeof ad === 'string' ? ad : ad[(Math.random() * ad.length) | 0], p: d, v: h, q: rasgeleQuat(), av: rasgeleYon(v3()).multiplyScalar(rnd(2, 9)), s, r: s * 0.7, m: Math.max(0.01, s * s * s), o: rnd(1, 2.6), ton, sic, isi: 0.5 }); }
  }
  // patlama: basınç uzaklıkla azalır, itme cismin kesit alanıyla (r²) artar => hafif cisimler çok, ağırlar az savrulur
  patlama(p, R, guc, haric = null) {
    const it = (h, m) => { _a.copy(h.p).sub(p); const u = Math.max(0.1, _a.length() - h.r); if (u > R) return; const f = 1 - u / R, J = guc * f * f * h.r * h.r; _a.normalize(); _t.copy(_a).multiplyScalar(Math.min(J / m, 46) * m); _b.copy(h.p).addScaledVector(_a, -h.r * 0.8).add(rasgeleYon(_c).multiplyScalar(h.r * 0.5)); itme(h, _b, _t); };
    for (const h of G.hedefler) if (h.m && !h.olu && !h.boss && h !== haric && h.dogum <= 0) { it(h, h.m); h.firlat = G.t; }
    for (const d of this.enkaz) it(d, d.m); for (const e of G.silah.esya) if (!e.cek) { _a.copy(e.p).sub(p); const u = _a.length(); if (u < R) e.v.addScaledVector(_a.multiplyScalar(1 / Math.max(u, 0.5)), guc * 0.35 * (1 - u / R)); }
  }
  // karadelik: içe doğru hız + girdap; ağır cisimler geç kapılır. Dönen değer: çekim alanında mı
  cek(b, k, R, dt, hiz = 1) { _a.copy(k).sub(b.p); const u = _a.length(); if (u > R) return false; _a.multiplyScalar(1 / Math.max(u, 0.01)); const g = (34 + 150 * (1 - u / R)) * hiz; _b.set(-_a.y, _a.x, 0).multiplyScalar(g * 0.55 * clamp(u / 9)); _t.copy(_a).multiplyScalar(Math.min(g, u * 7)).add(_b); b.v.lerp(_t, 1 - Math.exp(-5.5 * dt)); if (b.av) b.av.addScaledVector(rasgeleYon(_c), dt * 7); return true; }

  adim(dt) {
    if (dt <= 0) return; const D = this.enkaz, A = this.dizi, ak = G.hiz * 0.6, o = G.oyuncu, kk = 1 - Math.exp(-0.55 * dt); A.length = 0; this.temas = 0;
    for (const h of G.hedefler) { if (h.olu || !h.m) continue; if (h.serbest) h.p.addScaledVector(h.v, dt); if (h.av && h.serbest !== 0) dondur(h.q, h.av, dt); if (h.dogum <= 0 && !h.boss && h.p.z > -300) A.push(h); }
    for (let i = D.length - 1; i >= 0; i--) {
      const d = D[i]; d.t += dt; if (d.t > d.o || d.p.z > 15 || d.p.z < -420) { D[i] = D[D.length - 1]; D.pop(); continue; }
      d.p.addScaledVector(d.v, dt); d.v.z += (ak - d.v.z) * kk; dondur(d.q, d.av, dt);      // uzay sisi enkazı yavaşça geriye taşır
      if (d.r > 0.32 && d.t > 0.12) A.push(d);
      if (!o.olu && d.p.z > -4 && d.p.z < 4) { const R = d.r + 1.7; if (d.p.distanceToSquared(o.p) < R * R && !(d.vz > G.t)) { d.vz = G.t + 0.4; _a.copy(d.p).sub(o.p).setZ(0).normalize(); const vn = d.v.dot(_a); d.v.addScaledVector(_a, Math.max(0, -1.5 * vn) + 9); d.av.addScaledVector(rasgeleYon(_b), 4); if (d.r > 0.4) { G.efekt.carpma(_b.copy(o.p).addScaledVector(_a, 1.6), [0.8, 2, 3], 3, 9); G.ses.cal('tikirti', 0, _a.x * 10); } } }
    }
    // geniş faz: z boyunca sırala ve süpür; yalnız z aralığı kesişen çiftler bakılır
    A.sort((a, b) => a.p.z - a.r - (b.p.z - b.r));
    for (let i = 0; i < A.length; i++) { const a = A[i], za = a.p.z + a.r; for (let j = i + 1; j < A.length; j++) { const b = A[j]; if (b.p.z - b.r > za) break; const R = a.r + b.r; if (Math.abs(a.p.x - b.p.x) > R || Math.abs(a.p.y - b.p.y) > R) continue; this._cift(a, b); } }
  }
  _cift(a, b) {
    if (a.bagli === b || b.bagli === a) return; // taret kendi enkazına vidalı: ikisi çarpışırsa enkaz ekrandan kaçar
    if (a.enkaz && b.enkaz) { if (a.r + b.r > 1.1) carpis(a, b, 0.4, 0.4); return; }
    const da = a.tur === 'dusman' || a.tur === 'mayin', db = b.tur === 'dusman' || b.tur === 'mayin'; if (da && db) return;
    if ((da || db) && !(a.enkaz || b.enkaz)) { const k = da ? b : a; if (!(k.firlat > G.t - 4)) return; }          // gemiler kendi hâlindeki kayalardan kaçınmayı bilir; senin savurduğundan kaçamaz
    if (da && a.kinematik) a.sabit = true; if (db && b.kinematik) b.sabit = true; const j = carpis(a, b, a.tur === 'kaya' && b.tur === 'kaya' ? 0.5 : 0.35, 0.4); if (!j) return; this.temas++;
    const buyuk = Math.min(a.m, b.m), E = (j * j) / (2 * buyuk) * 0.5; if (E < 6) return; const u = a.r / (a.r + b.r); _c.lerpVectors(a.p, b.p, u); const iri = !a.enkaz && !b.enkaz;
    if (E > 25) { G.efekt.bulut(_c, 0, 0, 0, G.bolum?.buz ? [0.3, 0.42, 0.52] : [0.15, 0.12, 0.1], 0.7, 0.4, clamp(0.8 + E * 0.004, 1, 3.2), 3); G.efekt.carpma(_c, G.bolum?.kivilcim || [5, 2.3, 0.8], iri ? 5 : 2, 12); G.ses.cal(a.tur === 'kaya' && b.tur === 'kaya' ? 'tasTas' : 'metalCarp', 0, _c); }
    if (!iri) return; const fi = a.firlat > G.t - 4 || b.firlat > G.t - 4; if (!fi) return; a.firlat = b.firlat = G.t;                        // savrulan kaya değdiğini de savurur: zincirleme bilardo
    for (const [h, e] of [[a, b], [b, a]]) { const d = Math.min(420, E * 0.11 * (h.kirilgan ? 1.6 : 1)); if (d < 3) continue; const once = h.olu; G.silah.vur(h, d, _c.clone(), { sessiz: true, tur: 'patlama' }); if (h.olu && !once && (h.tur === 'dusman' || h.tur === 'mayin') && e.tur === 'kaya') { G.skor += 150; G.ui.yaziPatla(h.p, 'BİLARDO +150', 'iyi'); G.ist.bilardo = (G.ist.bilardo || 0) + 1; } }
  }
  ciz() { const c = G.cizim, fx = [0, 0, 1, 0]; for (const d of this.enkaz) { const f = 1 - d.t / d.o; fx[0] = Math.max(0, 0.5 - d.t * 5); fx[1] = d.isi; const T = d.sic ? d.sic * Math.max(0, soguma(d.t) * 1.35 - 0.38) : 0; fx[3] = T; fx[2] = d.isi ? Math.max(0, f - 0.35) * (Math.sin(d.t * 31 + d.o * 9) > -0.2 ? 1 : 0.1) : 1; c.ciz(d.ad, d.p, d.q, d.s * Math.min(1, f * 3.2), fx, d.ton); } }
}
