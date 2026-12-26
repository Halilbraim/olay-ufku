// Göktaşları, düşmanlar, engeller ve hedefler
import * as THREE from 'three';
import { G } from './g.js';
import { clamp, damp, rnd, rndi, pick, isaret, v3, TAU, rasgeleYon, rasgeleQuat, parcaUzaklik2, smooth, lerp } from './yardimci.js';

const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), SIFIR = v3(), Y = v3(0, 1, 0), ZP = v3(0, 0, 1);
export const KIZIL = [1, 0.13, 0.10], MAGENTA = [3.2, 0.35, 0.75], TURUNCU = [3.4, 1.05, 0.2], MOR = [1.7, 0.5, 3.4], BUZ = [0.5, 1.7, 3.4];

// q: modelin burnunu (-Z) dir yönüne çevir
export function bak(q, dir, yatis = 0) { _m.lookAt(SIFIR, dir, Y); q.setFromRotationMatrix(_m); if (yatis) q.multiply(_q.setFromAxisAngle(ZP, yatis)); return q; }
const oyuncuyaBak = (h, dt, l = 5, yatis = 0) => { _a.copy(G.oyuncu.p).sub(h.p).normalize(); bak(_q2, _a, yatis); h.q.slerp(_q2, 1 - Math.exp(-l * dt)); };
const _q2 = new THREE.Quaternion();
export const zor = () => 1 + G.sektor * 0.5 + G.dongu * 1.3 + (G.ilerleme || 0) * 0.35;

export function hedef(o) {
  const h = { tur: 'dusman', ad: 'sinek', p: v3(), v: v3(), q: new THREE.Quaternion(), r: 1, hp: 10, s: 1, fx: [0, 0, 1, 0], ton: KIZIL, skor: 10, xp: 1, dogum: 1, temas: 20, t: 0, olu: false, ...o };
  h.mhp = h.hp; G.hedefler.push(h); return h;
}

// ------------------------------------------------------------------ göktaşı
const KRY = Array.from({ length: 7 }, () => { const d = rasgeleYon(v3()); return { d, q: new THREE.Quaternion().setFromUnitVectors(ZP, _a.copy(d).add(rasgeleYon(v3()).multiplyScalar(0.35)).normalize()), s: rnd(0.35, 0.75) }; });
export function kaya(o = {}) {
  const b = o.b || pick([1.3, 1.5, 2.2, 2.6, 3.4, 4.8]), cins = o.cins || 'tas', tn = rnd(0.75, 1.25), sn = G.sinir;
  const p = o.p ? o.p.clone() : null, hz = o.hz ?? G.hiz * rnd(0.72, 1.05); let v = o.v;
  if (!v) { const on = Math.random() < 0.4, hx = on ? G.oyuncu.p.x + rnd(-4, 4) : rnd(-sn.x * 1.5, sn.x * 1.5), hy = on ? G.oyuncu.p.y + rnd(-3, 3) : rnd(sn.y0 * 1.5, sn.y1 * 1.5), z = p ? p.z : -330, T = -z / hz, X = p ? p.x : hx + rnd(-60, 60), Yy = p ? p.y : hy + rnd(-34, 34); v = v3((hx - X) / T, (hy - Yy) / T, hz); if (!p) o.p = v3(X, Yy, z); }
  return hedef({
    tur: 'kaya', ad: 'kaya' + rndi(0, 4), cins, b, p: (p || o.p).clone(), v: v.clone(), q: rasgeleQuat(), e: rasgeleYon(v3()), w: rnd(0.15, 1.1) / Math.sqrt(b), r: b, s: b, hp: 10 * Math.pow(b, 1.55) * (1 + (zor() - 1) * 0.55) * (cins === 'kristal' ? 1.5 : 1), ton: cins === 'kristal' ? [tn * 0.7, tn * 0.75, tn] : [tn, tn * rnd(0.93, 1.05), tn * rnd(0.9, 1.08)],
    skor: Math.round(6 + b * 9), xp: cins === 'kristal' ? 5 + Math.round(b * 1.6) : b > 3 ? 3 : b > 1.9 ? 2 : Math.random() < 0.6 ? 1 : 0, kutle: 0.006 + b * 0.003, temas: Math.min(42, 12 + b * 7), kirilgan: b < 2.4, dogum: o.p && o.kopma ? 0 : 1, ganimet: Math.random() < 0.10 + b * 0.02 ? { hurda: rndi(1, 2) } : null,
    guncelle(h, dt) { h.p.addScaledVector(h.v, dt); _q.setFromAxisAngle(h.e, h.w * dt); h.q.premultiply(_q); if (h.cins === 'kor') h.fx[3] = 0.42 + Math.sin(h.t * 6 + h.w * 40) * 0.16 + h.fx[1] * 0.5; },
    ciz(h, s) { G.cizim.ciz(h.ad, h.p, h.q, s, h.fx, h.ton); if (h.cins === 'kristal') for (const k of KRY) { _a.copy(k.d).applyQuaternion(h.q).multiplyScalar(s * 0.82).add(h.p); _q.copy(h.q).multiply(k.q); G.cizim.ciz('kristal', _a, _q, s * k.s, [h.fx[0], 0, 0.6 + Math.sin(h.t * 3) * 0.2, 0], [0.75, 1.5, 0.22]); } },
    oldu(h) {
      const buz = G.bolum?.buz, kr = G.bolum?.kivilcim || [5, 2.2, 0.8]; G.silah.kirinti(h.p, clamp(3 + h.b * 2.5, 4, 18), h.b, _c.copy(h.v).multiplyScalar(0.5), h.ton); G.efekt.patlama(h.p, h.b * 0.5, h.cins === 'kristal' ? [1.8, 3.6, 0.7] : kr, h.v.z * 0.4);
      for (let i = 0; i < 3 + h.b; i++) { rasgeleYon(_a).multiplyScalar(h.b * 2); G.efekt.bulut(h.p, _a.x, _a.y, _a.z + h.v.z * 0.4, buz ? [0.35, 0.45, 0.55] : [0.14, 0.11, 0.09], rnd(0.6, 1.3), h.b * 0.6, h.b * rnd(1.6, 2.8), 3); }
      G.ses.cal(h.b > 3 ? 'patlaBuyuk' : 'patla', 0, h.p.x); if (h.b > 3) { G.sarsinti = Math.min(1, G.sarsinti + 0.22); G.hat.sok(h.p, 0.3); }
      if (h.cins === 'kor') { G.efekt.patlama(h.p, h.b * 1.8, [7, 2.4, 0.5]); G.hat.sok(h.p, 0.7); G.silah.alan(h.p, 13 + h.b * 3, 150 * zor(), {}); G.silah.mermiSil(h.p, 16); if (h.p.distanceTo(G.oyuncu.p) < 6 + h.b) G.oyuncu.hasar(22, h.p, 'patlama'); G.sarsinti = Math.min(1.2, G.sarsinti + 0.4); G.ses.cal('patlaBuyuk'); return; }
      if (h.b > 1.9) { const n = h.b > 4 ? 3 : 2; for (let i = 0; i < n; i++) { const a = rnd(TAU); kaya({ kopma: true, b: h.b * rnd(0.42, 0.56), cins: h.cins === 'kristal' ? 'tas' : h.cins, p: _b.copy(h.p).add(_a.set(Math.cos(a) * h.b * 0.6, Math.sin(a) * h.b * 0.6, rnd(-1, 1))), v: _d.copy(h.v).multiplyScalar(0.8).add(_a.set(Math.cos(a) * 9, Math.sin(a) * 9, rnd(-6, 2))) }); } }
    },
  });
}

// ------------------------------------------------------------------ yok olma ortak
function patla(b, renk = [6, 1.6, 0.5], ad = 'patla') { return h => { G.efekt.patlama(h.p, b, renk, 8); G.silah.kirinti(h.p, 5 + b * 4, b * 1.1, null, [0.25, 0.22, 0.24]); G.ses.cal(ad, 0, h.p.x); if (b > 1.6) { G.hat.sok(h.p, 0.25 + b * 0.12); G.sarsinti = Math.min(1.1, G.sarsinti + 0.15 * b); } }; }
const elitle = (h, elit) => { if (!elit) return h; h.hp *= 3.2; h.mhp = h.hp; h.s *= 1.45; h.r *= 1.4; h.skor *= 4; h.xp = h.xp * 3 + 2; h.ton = [1.3, 0.75, 0.1]; h.ganimet = { [Math.random() < 0.5 ? 'can' : 'enerji']: 1, hurda: 4 }; h.elit = true; return h; };
const mermiHiz = () => 40 + G.sektor * 4 + G.dongu * 8;

// ------------------------------------------------------------------ sinek sürüsü
export function yol(tip, k = {}) {
  const s = k.s || isaret(), y = k.y ?? rnd(-6, 8);
  if (tip === 'sarmal') { const R = k.R || rnd(9, 13), f = rnd(TAU); return (u, o) => o.set(Math.cos(f + u * 11 * s) * R * (1 - u * 0.35), Math.sin(f + u * 11 * s) * R * 0.62 + 1, lerp(-260, 16, u)); }
  if (tip === 'dalga') return (u, o) => o.set(lerp(-75, 75, u) * s, y + Math.sin(u * 12) * 7, -58 - Math.sin(u * Math.PI) * 22);
  if (tip === 'kanca') { const P = [v3(85 * s, 26, -210), v3(20 * s, -14, -60), v3(-26 * s, 2, -26), v3(-95 * s, 34, -90)]; return bez(P); }
  if (tip === 'dalis') { const X = rnd(-14, 14); const P = [v3(X * 2, 58, -190), v3(X, 22, -90), v3(X * 0.5, -10, -50), v3(-X * 2, -4, 18)]; return bez(P); }
  const P = [v3(-80 * s, y + 18, -170), v3(-10 * s, y, -30), v3(24 * s, y - 6, -44), v3(90 * s, y + 20, -170)]; return bez(P);
}
const bez = P => (u, o) => { const w = 1 - u; return o.set(0, 0, 0).addScaledVector(P[0], w * w * w).addScaledVector(P[1], 3 * w * w * u).addScaledVector(P[2], 3 * w * u * u).addScaledVector(P[3], u * u * u); };

export function sinek(yolF, gec = 0, sure = 7, elit = false, at = 0.35) {
  const h = elitle(hedef({ ad: 'sinek', r: 1.35, s: 1.15, hp: 26 * zor(), skor: 25, xp: 1, temas: 18, kirilgan: true, u: -gec / sure, sure, at: Math.random() < at || elit ? rnd(0.25, 0.5) : 9, dogum: 1, hiz: v3(), oldu: patla(1.0),
    guncelle(h, dt) { h.u += dt / h.sure; if (h.u < 0) { h.p.set(0, 0, -500); h.dogum = 1; return; } _d.copy(h.p); yolF(clamp(h.u), h.p); if (_d.z > -490 && dt > 0) h.hiz.copy(h.p).sub(_d).divideScalar(dt); if (h.u >= 1) { h.sil = true; return; }
      if (h.hiz.lengthSq() > 1) { _a.copy(h.hiz).normalize().multiplyScalar(0.7).add(_b.copy(G.oyuncu.p).sub(h.p).normalize()).normalize(); bak(_q2, _a, h.t * 3); h.q.slerp(_q2, 1 - Math.exp(-8 * dt)); }
      if (h.u > h.at && h.p.z < -22) { h.at += elit ? 0.09 : 0.4; G.silah.dusmanAt(h.p, G.silah.nisanla(h.p, 0.03, 0.15), mermiHiz(), {}); G.ses.cal('dusmanAt', 0, h.p.x); } } }), elit);
  h.p.set(0, 0, -500); return h;
}
export function suru(n, tip = pick(['kavis', 'kanca', 'dalga', 'sarmal', 'dalis']), k = {}) { const f = yol(tip, k), l = []; for (let i = 0; i < n; i++) l.push(sinek(tip === 'sarmal' && i % 2 ? yol(tip, { ...k }) : f, i * (k.ara || 0.34), k.sure || rnd(5.5, 7.5), false, k.at ?? 0.35)); return l; }

// ------------------------------------------------------------------ avcı
export function mizrak(k = {}) {
  const X = k.x ?? rnd(-24, 24), h = elitle(hedef({ ad: 'mizrak', r: 2.2, s: 1.25, hp: 88 * zor(), skor: 90, xp: 3, kutle: 0.03, temas: 26, ganimet: Math.random() < 0.45 ? { hurda: rndi(1, 3) } : null, p: v3(X * 2.4, rnd(-12, 24), -300), hd: v3(X, rnd(-7, 12), rnd(-78, -50)), bek: rnd(1.4, 2.4), seri: 0, omur: k.omur || 15, oldu: patla(1.7),
    guncelle(h, dt) {
      if (h.t > h.omur) { h.v.z = damp(h.v.z, 90, 1.5, dt); h.v.y = damp(h.v.y, 18, 1, dt); h.p.addScaledVector(h.v, dt); oyuncuyaBak(h, dt, 2); return; }
      h.yen = (h.yen || 0) - dt; if (h.yen <= 0 && h.t > 2) { h.yen = rnd(1.8, 3.2); h.hd.set(clamp(G.oyuncu.p.x * 0.5 + rnd(-24, 24), -30, 30), rnd(-8, 13), rnd(-80, -46)); }
      _a.copy(h.hd).sub(h.p).multiplyScalar(1.5); _a.clampLength(0, h.t < 2 ? 190 : 38); h.v.lerp(_a, 1 - Math.exp(-3 * dt)); h.p.addScaledVector(h.v, dt); oyuncuyaBak(h, dt, 6, clamp(-h.v.x * 0.03, -1, 1));
      h.bek -= dt; if (h.t > 1.6 && h.bek <= 0) { if (h.seri <= 0) h.seri = elit(h) ? 6 : 3; h.seri--; h.bek = h.seri > 0 ? 0.13 : rnd(1.7, 2.7); for (const s of [-1, 1]) { _b.set(0.95 * s * h.s, 0, -2.3 * h.s).applyQuaternion(h.q).add(h.p); G.silah.dusmanAt(_b, G.silah.nisanla(_b, 0.012, 0.35), mermiHiz() * 1.25, { c: MAGENTA, d: 9, r: 0.52 }); } G.ses.cal('dusmanAt', 0, h.p.x); }
    } }), k.elit); h.hiz = h.v; return h;
}
const elit = h => h.elit;

// ------------------------------------------------------------------ mayın
export function diken(k = {}) {
  return hedef({ tur: 'mayin', ad: 'diken', r: 1.5, s: 1.1, hp: 30 * zor(), skor: 40, xp: 1, temas: 30, kirilgan: true, p: k.p || v3(rnd(-30, 30), rnd(-16, 18), -300), v: v3(0, 0, k.hz || 42), e: rasgeleYon(v3()),
    guncelle(h, dt) { _a.copy(G.oyuncu.p).sub(h.p); const u = _a.length(); if (h.p.z < -4) { _a.normalize().multiplyScalar(h.v.length()); h.v.lerp(_a, 1 - Math.exp(-(0.7 + G.sektor * 0.12) * dt)); } h.v.z = Math.max(h.v.z, 26); h.p.addScaledVector(h.v, dt); _q.setFromAxisAngle(h.e, dt * (1.5 + 60 / Math.max(u, 8))); h.q.premultiply(_q); const f = clamp(1 - u / 70); h.fx[2] = 0.5 + (Math.sin(h.t * (6 + f * 34)) > 0 ? 1.6 * (0.3 + f) : 0); },
    oldu(h) { G.efekt.patlama(h.p, 2.2, [7, 1.4, 0.7]); G.hat.sok(h.p, 0.4); G.silah.kirinti(h.p, 8, 1.4, null, [0.3, 0.08, 0.08]); G.ses.cal('patla', 0, h.p.x); G.silah.alan(h.p, 11, 95 * zor(), { haric: h }); } });
}

// ------------------------------------------------------------------ zırhlı kale
export function kale(k = {}) {
  const X = k.x ?? rnd(-14, 14), h = elitle(hedef({ ad: 'kale', r: 3.6, s: 1.75, hp: 330 * zor(), zirh: 0.6, agir: true, skor: 260, xp: 8, kutle: 0.08, temas: 40, ganimet: { hurda: rndi(3, 5), ...(Math.random() < 0.35 ? { can: 1 } : {}) }, p: v3(X * 3, rnd(-5, 20), -330), hd: v3(X, rnd(-3, 8), rnd(-74, -58)), bek: 2.4, omur: k.omur || 26, oldu: patla(3.2, [6, 2, 0.5], 'patlaBuyuk'),
    guncelle(h, dt) {
      if (h.t > h.omur) { h.v.y = damp(h.v.y, -30, 1, dt); h.v.z = damp(h.v.z, 50, 1, dt); h.p.addScaledVector(h.v, dt); return; }
      h.hd.x = X + Math.sin(h.t * 0.5) * 12; _a.copy(h.hd).sub(h.p).clampLength(0, h.t < 2.5 ? 150 : 16); h.v.lerp(_a, 1 - Math.exp(-2.5 * dt)); h.p.addScaledVector(h.v, dt); oyuncuyaBak(h, dt, 3); h.bek -= dt;
      const ac = h.bek < 1.0 && h.t > 2; h.zirh = ac ? 0.05 : 0.6; h.fx[2] = damp(h.fx[2], ac ? 2.6 : 0.35, 9, dt);
      if (h.bek <= 0) { h.bek = 3.6; h.dizi = 3; h.dT = 0; } if (h.dizi > 0) { h.dT -= dt; if (h.dT <= 0) { h.dT = 0.22; h.dizi--; _c.copy(G.silah.nisanla(h.p, 0, 0.25)); koni(h.p, _c, h.elit ? 9 : 6, 0.13 + h.dizi * 0.07, mermiHiz(), h.t * 3, { c: TURUNCU, d: 12, r: 0.8 }); G.ses.cal('dusmanAgir', 0, h.p.x); } }
    } }), k.elit); return h;
}
// koni: eksen etrafında halka halinde mermi
export function koni(p, eksen, n, aci, hiz, faz = 0, o = {}) { const e = _k0.copy(eksen).normalize(), x = _k1.crossVectors(Y, e).normalize(), y = _k2.crossVectors(e, x); for (let i = 0; i < n; i++) { const a = faz + (i / n) * TAU; _k3.copy(e).addScaledVector(x, Math.cos(a) * aci).addScaledVector(y, Math.sin(a) * aci); G.silah.dusmanAt(p, _k3, hiz, o); } }
const _k0 = v3(), _k1 = v3(), _k2 = v3(), _k3 = v3();

// ------------------------------------------------------------------ keskin nişancı
export function nisanci(k = {}) {
  const s = isaret(); return hedef({ ad: 'nisanci', r: 2.3, s: 1.5, hp: 105 * zor(), skor: 140, xp: 4, kutle: 0.03, temas: 25, ganimet: { hurda: rndi(1, 3) }, p: v3(110 * s, rnd(5, 40), -230), hd: v3(k.x ?? rnd(-46, 46), k.y ?? rnd(-14, 24), rnd(-130, -100)), bek: rnd(1.5, 3), nis: v3(), oldu: patla(1.8), omur: 22,
    guncelle(h, dt) {
      if (h.t > h.omur) { h.v.y = damp(h.v.y, 60, 1, dt); h.p.addScaledVector(h.v, dt); if (h.p.y > 90) h.sil = true; return; }
      _a.copy(h.hd).sub(h.p).multiplyScalar(1.6).clampLength(0, 90); h.v.lerp(_a, 1 - Math.exp(-3 * dt)); h.p.addScaledVector(h.v, dt); oyuncuyaBak(h, dt, 8); h.bek -= dt; h.fx[2] = 0.6; if (h.t < 1.5) return;
      if (h.bek < 1.5 && h.bek > 0) { if (h.bek > 0.4) h.nis.copy(G.oyuncu.p); else if (!h.kilitli) { h.kilitli = true; G.ses.cal('uyariKisa', 0, h.p.x); } _b.copy(h.nis).sub(h.p).normalize(); _c.copy(h.p).addScaledVector(_b, 220); h.fx[2] = 1 + (1.5 - h.bek) * 2.4; const f = 1 - h.bek / 1.5; G.efekt.cizgi(h.p, _c, h.bek > 0.4 ? 0.10 + f * 0.1 : 0.22, 2.4 * f + 0.4, 0.15, 0.25, h.bek > 0.4 ? 3 : 2, 0.9); }
      if (h.bek <= 0) { h.bek = rnd(2.6, 3.8); h.kilitli = false; h.isin = 0.16; _b.copy(h.nis).sub(h.p).normalize(); h.son = h.p.clone().addScaledVector(_b, 230); G.ses.cal('ray', 0, h.p.x); if (parcaUzaklik2(G.oyuncu.p, h.p, h.son) < 1.7) G.oyuncu.hasar(24, G.oyuncu.p.clone().sub(_b), 'ray'); G.sarsinti = Math.min(1, G.sarsinti + 0.12); }
      if (h.isin > 0) { h.isin -= dt; G.efekt.cizgi(h.p, h.son, 0.7 * (h.isin / 0.16), 4.2, 0.5, 0.9, 1); }
    } });
}

// ------------------------------------------------------------------ taşıyıcı
export function tasiyici(k = {}) {
  const h = hedef({ ad: 'tasiyici', r: 6.2, s: 1.5, hp: 1050 * zor(), zirh: 0.15, agir: true, skor: 900, xp: 20, kutle: 0.25, temas: 60, dogum: 1, ganimet: { hurda: 9, can: 1 }, p: v3(k.x ?? rnd(-30, 30), 34, -420), hd: v3(k.x ?? 0, 9, -105), bek: 3.5, omur: 50,
    oldu(h) { for (let i = 0; i < 5; i++) { _a.copy(h.p).add(rasgeleYon(_b).multiplyScalar(8)); G.efekt.patlama(_a, rnd(2.5, 4.5), [7, 2.2, 0.5]); } G.silah.kirinti(h.p, 40, 5, null, [0.25, 0.2, 0.2]); G.hat.sok(h.p, 1); G.sarsinti = 1.2; G.yavas = 0.5; G.ses.cal('patlaDev'); },
    guncelle(h, dt) {
      if (h.t > h.omur) { h.v.y = damp(h.v.y, 30, 0.6, dt); h.p.addScaledVector(h.v, dt); if (h.p.y > 80) h.sil = true; return; }
      h.hd.x = (k.x ?? 0) + Math.sin(h.t * 0.25) * 16; _a.copy(h.hd).sub(h.p).multiplyScalar(0.8).clampLength(0, 90); h.v.lerp(_a, 1 - Math.exp(-2 * dt)); h.p.addScaledVector(h.v, dt); oyuncuyaBak(h, dt, 1.2); h.bek -= dt; if (h.t < 3) return;
      if (h.bek <= 0) { h.bek = 5.2; const n = G.hedefler.reduce((a, x) => a + (x.ad === 'sinek' && !x.olu), 0); if (n < 14) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const b = _b.set(2.8 * s * h.s, 0, -3).applyQuaternion(h.q).add(h.p).clone(), e = v3(rnd(-26, 26), rnd(-8, 12), rnd(-40, -28)), f = v3(-90 * s, rnd(0, 40), -80), c = b.clone().add(v3(26 * s, rnd(-6, 12), 20)); sinek(bez([b, c, e, f]), i * 0.3, 6.5, false, 0.6); } G.ses.cal('dusmanAgir'); }
      h.ates = (h.ates ?? 1) - dt; if (h.ates <= 0) { h.ates = 1.5; koni(_c.set(0, -0.2, -5.6).multiplyScalar(h.s).applyQuaternion(h.q).add(h.p), G.silah.nisanla(h.p, 0, 0.2), 8, 0.09 + Math.random() * 0.08, mermiHiz(), rnd(TAU), { c: TURUNCU, r: 0.75 }); G.ses.cal('dusmanAgir', 0, h.p.x); }
    } }); return h;
}

// ------------------------------------------------------------------ enkaz (taretli)
export function enkaz(k = {}) {
  const ad = k.ad || pick(['enkaz1', 'enkaz2', 'enkaz3']), S = { enkaz1: 0.9, enkaz2: 1.15, enkaz3: 0.95 }[ad] * (k.b || 1), p = v3(k.x ?? rnd(-17, 17), k.y ?? rnd(-8, 9), -340);
  const h = hedef({ tur: 'enkaz', ad, r: 4.4 * S, s: S, hp: 190 * zor(), agir: true, skor: 80, xp: 4, temas: 38, ton: [1.2, 0.4, 0.12], ganimet: { hurda: rndi(3, 6) }, p, v: v3(0, 0, G.hiz * 0.62), q: rasgeleQuat(), e: rasgeleYon(v3()), w: rnd(0.05, 0.25), kapsul: ad === 'enkaz1' ? 7 * S : 0, oldu: patla(3.4, [6, 2.4, 0.6], 'patlaBuyuk'),
    guncelle(h, dt) { h.p.addScaledVector(h.v, dt); _q.setFromAxisAngle(h.e, h.w * dt); h.q.premultiply(_q); if (Math.random() < dt * 9) { _a.copy(h.p).add(rasgeleYon(_b).multiplyScalar(h.r * 0.6)); G.efekt.bulut(_a, 0, 2, h.v.z, [1.6, 0.5, 0.12], rnd(0.4, 0.9), 0.6, 2.2, 2); } if (Math.random() < dt * 5) G.efekt.kivilcim(_a, rnd(-8, 8), rnd(-8, 8), h.v.z, 5, 2.4, 0.8, 0.7, 0.06, 0.03, 0.6, 0); } });
  if (k.taret) { const t = hedef({ ad: 'taret', r: 1.7, s: 1.35, hp: 95 * zor(), skor: 110, xp: 3, temas: 20, ganimet: { hurda: 2 }, bek: rnd(1, 2), v: h.v, oldu: patla(1.6), guncelle(t, dt) { if (!h.olu) t.p.copy(h.p).add(_a.set(0, h.r * 0.75, 0)); else t.p.addScaledVector(t.v, dt); oyuncuyaBak(t, dt, 5); taretAt(t, dt); } }); t.p.copy(p); }
  return h;
}
export function taretAt(t, dt, ara = 2.1, c = MAGENTA) { t.bek -= dt; if (t.p.z > -18 || t.p.z < -190) return; if (t.bek <= 0) { t.seri = (t.seri || 0) + 1; t.bek = t.seri % 3 ? 0.16 : ara; for (const s of [-1, 1]) { _b.set(0.3 * s * t.s, 0.2 * t.s, -1.9 * t.s).applyQuaternion(t.q).add(t.p); G.silah.dusmanAt(_b, G.silah.nisanla(_b, 0.015, 0.3), mermiHiz() * 1.15, { c, d: 9, r: 0.55 }); } G.ses.cal('dusmanAt', 0, t.p.x); } }

// ------------------------------------------------------------------ lazer kapısı
export function kapi(n = 4, k = {}) {
  const R = k.R || 11, M = v3(k.x || 0, k.y ?? 0.5, -340), w = k.w ?? rnd(-0.5, 0.5), hz = G.hiz * 0.58, D = [];
  for (let i = 0; i < n; i++) D.push(hedef({ tur: 'dugum', ad: 'kapi_dugum', r: 1.9, s: 1.25, hp: 62 * zor(), skor: 60, xp: 2, temas: 24, ton: [1.2, 0.2, 0.35], a: (i / n) * TAU + (k.faz ?? TAU / 8), v: v3(0, 0, hz), oldu: patla(1.5, [5, 1.2, 2]), guncelle(h, dt) { h.a += w * dt; h.p.set(M.x + Math.cos(h.a) * R * 1.25, M.y + Math.sin(h.a) * R * 0.75, M.z); _q.setFromAxisAngle(ZP, h.t * 1.5); h.q.copy(_q); } }));
  const bag = k.bag || (n === 2 ? [[0, 1]] : n === 3 ? [[0, 1], [1, 2], [2, 0]] : [[0, 2], [1, 3]]);
  hedef({ tur: 'kontrol', vurulmaz: true, sayilir: false, temas: 0, r: 0, dogum: 0, guncelle(h, dt) { M.z += hz * dt; h.p.z = M.z; if (D.every(d => d.olu)) h.sil = true; const o = G.oyuncu; for (const [a, b] of bag) if (!D[a].olu && !D[b].olu && D[a].p.z > -330) { const ti = 0.75 + Math.sin(h.t * 40) * 0.12; G.efekt.cizgi(D[a].p, D[b].p, 0.7 * ti, 3.4, 0.35, 0.8, 1); if (Math.abs(M.z) < 2.2 && parcaUzaklik2(o.p, D[a].p, D[b].p) < 2.4) o.hasar(24, _a.copy(o.p).add(_b.set(0, 1, -1)), 'lazer'); } }, ciz() {} });
  return D;
}

// ------------------------------------------------------------------ yük sandığı ve hız halkası
export function sandik(k = {}) { const t = Math.random(); return hedef({ tur: 'sandik', ad: 'konteyner', r: 1.8, s: 1.15, hp: 45 * zor(), skor: 50, xp: 2, temas: 14, kirilgan: true, ton: [1.4, 0.8, 0.15], p: v3(k.x ?? rnd(-13, 13), k.y ?? rnd(-6, 7), -330), v: v3(0, 0, G.hiz * 0.6), q: rasgeleQuat(), e: rasgeleYon(v3()), ganimet: k.ganimet || (t < 0.36 ? { can: 1, hurda: 2 } : t < 0.6 ? { enerji: 1, hurda: 2 } : { hurda: 8 }), oldu: patla(1.5, [5, 3, 0.8]), guncelle(h, dt) { h.p.addScaledVector(h.v, dt); _q.setFromAxisAngle(h.e, dt * 0.8); h.q.premultiply(_q); } }); }
export function halkalar(n = 5) {
  const s = isaret(), d = { gec: 0, kac: 0 }, f = rnd(TAU);
  for (let i = 0; i < n; i++) hedef({ tur: 'halka', ad: 'gecit', vurulmaz: true, sayilir: false, r: 4.2, temas: 0, ton: [0.35, 1.3, 1.6], p: v3(Math.sin(f + i * 0.75) * 10.5 * s, Math.cos(f + i * 0.9) * 5.5, -330 - i * 34), v: v3(0, 0, G.hiz * 0.8),
    guncelle(h, dt) { const z0 = h.p.z; h.p.addScaledVector(h.v, dt); _q.setFromAxisAngle(ZP, dt * 0.8); h.q.premultiply(_q); if (h.gecti) { h.s = damp(h.s, 2.2, 6, dt); h.fx[2] = damp(h.fx[2], 0, 5, dt); return; } h.fx[2] = 1.1 + Math.sin(h.t * 5) * 0.3;
      if (z0 < 0 && h.p.z >= 0) { const u = Math.hypot(h.p.x - G.oyuncu.p.x, h.p.y - G.oyuncu.p.y); h.gecti = true; if (u < 4.6) { d.gec++; h.fx[2] = 5; G.skor += 60 * d.gec; G.hizEk = Math.min(46, (G.hizEk || 0) + 24); G.don.xpEkle(2) && G.seviyeAtla(); G.oyuncu.zaman = Math.min(G.don.S.zamanMax, G.oyuncu.zaman + 0.8); G.ses.cal('halka', d.gec); G.efekt.bulut(h.p, 0, 0, 30, [0.6, 2, 2.6], 0.5, 3, 9, 1); if (d.gec === n) { G.ui.yaziPatla(G.oyuncu.p, 'KUSURSUZ GEÇİŞ', 'iyi'); G.skor += 500; for (let i = 0; i < 8; i++) G.silah.dusur('hurda', _a.set(G.oyuncu.p.x, G.oyuncu.p.y, -12), 2); } } else h.fx[2] = 0.1; } } });
}

// ------------------------------------------------------------------ her kare
export function hedefleriGuncelle(dt) {
  const L = G.hedefler, o = G.oyuncu;
  for (let i = L.length - 1; i >= 0; i--) {
    const h = L[i]; if (!h.olu) {
      h.t += dt; if (h.dogum > 0) h.dogum = Math.max(0, h.dogum - dt / 0.5); h.fx[0] = damp(h.fx[0], 0, 16, dt); h.guncelle?.(h, dt);
      if (!h.vurulmaz && !h.boss && h.dogum <= 0 && Math.abs(h.p.z) < h.r + 3 && !o.olu) { let q = h.p; if (h.kapsul) { _a.set(0, 0, 1).applyQuaternion(h.q).multiplyScalar(clamp(_b.copy(o.p).sub(h.p).dot(_a.clone()), -h.kapsul, h.kapsul)).add(h.p); q = _a; } const dx = q.x - o.p.x, dy = (q.y - o.p.y) * 1.2, dz = q.z - o.p.z, R = (h.kapsul ? h.r * 0.6 : h.r * 0.86) + 1.15; if (dx * dx + dy * dy + dz * dz < R * R && !h.carpti) { if (o.atil > 0 || o.dokunulmaz > 0) { /* içinden süzülür */ } else { h.carpti = true; o.hasar(h.temas, h.p, 'carpisma'); if (h.kirilgan) { h.sayilir = false; h.xp = 0; h.ganimet = null; G.silah.oldur(h); } else { o.dis.set(-dx, -dy, 0).normalize().multiplyScalar(26); G.silah.vur(h, 60, h.p, {}); h.carpti = false; } } } }
    }
    if (h.olu || h.sil || (h.p.z > 18 + h.r && !h.boss)) { L[i] = L[L.length - 1]; L.pop(); }
  }
}
export function hedefleriCiz() { const c = G.cizim; for (const h of G.hedefler) { if (h.p.z < -480) continue; const s = h.s * (1 - h.dogum * h.dogum); if (h.ciz) h.ciz(h, s); else c.ciz(h.ad, h.p, h.q, s, h.fx, h.ton); } }
