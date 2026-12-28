// Düşmanların oynayan parçaları: pençe, çatal, bilezik, kapak, namlu. Yalnız görüntüdür; can, çarpışma ve ateş zamanı dusman.js'te aynen durur.
// Her parça ateş saatine bakar: düşman ateş etmeden az önce açılır, atınca geri teper. Böylece hareket oyuncuya ne geleceğini de söyler.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { G } from './g.js';
import { MAFSAL } from './modeller.gen.js';
import { clamp, damp, rnd, v3, TAU, rasgeleYon } from './yardimci.js';

const M0 = new Matrix4(), M = new Matrix4(), T = new Matrix4(), _q = new Quaternion(), _p = v3(), _a = v3(), _b = v3(), _s = new Vector3(), BIR = v3(1, 1, 1), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
const taban = (h, s) => M0.compose(h.p, h.q, _s.setScalar(s));
const koy = (ad, h, x, y, z, e, aci) => { _q.setFromAxisAngle(e, aci); M.multiplyMatrices(M0, T.compose(_p.set(x, y, z), _q, BIR)); G.cizim.cizM(ad, M, h.fx, h.ton); };
const durum = h => (h.uz ??= { a: 0, g: 0, f: rnd(TAU), son: 0 });

const P = MAFSAL.sinek_pence.p, PENCE = [90, 210, 330].map(d => new Matrix4().makeRotationZ((d * Math.PI) / 180).multiply(new Matrix4().makeTranslation(P[0], P[1], P[2])));
const g = (1 + Math.sqrt(5)) / 2, OK = [[0, g, -1], [0, -g, -1], [0, g, 1], [0, -g, 1], [1, 0, -g], [1, 0, g], [-1, 0, -g], [-1, 0, g], [g, 1, 0], [g, -1, 0], [-g, 1, 0], [-g, -1, 0]].map(k => { const d = v3(...k).normalize(); return new Matrix4().compose(v3().copy(d).multiplyScalar(0.66), new Quaternion().setFromUnitVectors(Y, d), BIR); });

const UZUV = {
  sinek(h, s, dt) { // pençeler: ateşten önce açılır, uçarken hafifçe çırpar
    const u = durum(h), kala = (h.at - h.u) * h.sure; u.a = damp(u.a, kala > 0 && kala < 0.55 && h.p.z < -22 ? 1 : 0, kala > 0 && kala < 0.55 ? 9 : 16, dt); const aci = 0.24 - u.a * 0.72 + Math.sin(G.t * 7 + u.f) * 0.07; taban(h, s);
    for (const K of PENCE) { M.multiplyMatrices(M0, K).multiply(T.makeRotationY(aci)); G.cizim.cizM('sinek_pence', M, h.fx, h.ton); }
  },
  mizrak(h, s, dt) { // çatal dolarken açılır, dişlerin arasında ark gezer; üst kanatlar yana kayışa göre eğilir
    const u = durum(h), dol = h.t > 1.6 && h.seri <= 0 && h.bek < 0.7; if (h.seri > 0 && h.bek > 0.1) u.g = 1; u.g = damp(u.g, 0, 14, dt); u.a = damp(u.a, dol ? 1 : 0, dol ? 5 : 18, dt); taban(h, s);
    for (const [ek, y] of [['R', 1], ['L', -1]]) { let p = MAFSAL['mizrak_catal' + ek].p; koy('mizrak_catal' + ek, h, p[0], p[1], p[2] + u.g * 0.22, Y, y * (0.05 - u.a * 0.27)); p = MAFSAL['mizrak_kanat' + ek].p; koy('mizrak_kanat' + ek, h, p[0], p[1], p[2], Z, y * (0.24 + u.a * 0.22 + clamp(h.v.x * y * 0.012, -0.22, 0.22) + Math.sin(G.t * 2.4 + u.f) * 0.03)); }
    if (u.a > 0.35 && dt > 0 && Math.random() < dt * 26) { _a.set(-1.15, 0, -2.2).multiplyScalar(s).applyQuaternion(h.q).add(h.p); _b.set(1.15, 0, -2.2).multiplyScalar(s).applyQuaternion(h.q).add(h.p); G.efekt.simsek(_a, _b, [2.2, 0.35, 0.6], 0.09); }
  },
  nisanci(h, s, dt) { // bilezikler dolarken namlu boyunca dalgalanıp döner
    const u = durum(h), f = h.t > 1.5 && h.bek < 1.5 ? clamp(1 - h.bek / 1.5) : 0; if (h.isin > 0) u.g = 1; u.g = damp(u.g, 0, 6, dt); u.a = damp(u.a, f, 8, dt); u.f += dt * (0.4 + u.a * 7); taban(h, s);
    for (let i = 0; i < 6; i++) koy('nisanci_halka', h, 0, 0, -(0.7 + i * 0.5) + Math.sin(G.t * 16 - i * 1.15) * 0.10 * u.a + u.g * 0.34 * (1 - i / 6), Z, (i % 2 ? -1 : 1) * u.f * (0.25 + u.a * 0.5));
    for (const [ek, y] of [['R', 1], ['L', -1]]) { const p = MAFSAL['nisanci_kanat' + ek].p; koy('nisanci_kanat' + ek, h, p[0], p[1], p[2], Z, y * (0.34 + u.a * 0.5)); }
  },
  kale(h, s, dt) { const u = durum(h); u.f += dt * (0.7 + (h.ac || 0) * 8); taban(h, s); koy('kale_cark', h, 0, 0, -0.9, Z, u.f); },
  tasiyici(h, s, dt) { // hangar kapakları dron bırakırken açılır, radar hep döner
    const u = durum(h), ac = h.t > 2.4 && (h.bek < 0.8 || h.bek > 3.9); u.a = damp(u.a, ac ? 1 : 0, 5, dt); taban(h, s); koy('tasiyici_radar', h, 0, 3.2, 2.0, Y, G.t * 2.2 + u.f);
    for (const x of [-2.75, 2.75]) for (const alt of [0, Math.PI]) { _q.setFromAxisAngle(Z, alt); M.multiplyMatrices(M0, T.compose(_p.set(x, -0.1, -2.47), _q, BIR)).multiply(T.makeTranslation(0, 0.52, 0)).multiply(T.makeRotationX(u.a * 1.75)).multiply(T.makeTranslation(0, -0.52, 0)); G.cizim.cizM('tasiyici_kapak', M, h.fx, h.ton); }
  },
  taret(h, s, dt) { const u = durum(h); if (h.seri !== u.son) { u.son = h.seri; u.g = 1; } u.g = damp(u.g, 0, 13, dt); taban(h, s); koy('taret_namlu', h, 0, 0.22, -0.4 + u.g * 0.42, X, 0); },
  diken(h, s) { // oklar yaklaştıkça uzar, ışıkla birlikte atar
    const f = clamp(1 - _a.copy(G.oyuncu.p).sub(h.p).length() / 70), y = -0.16 + f * 0.24 + (h.fx[2] > 1 ? 0.12 * (0.4 + f) : 0); taban(h, s); for (const K of OK) { M.multiplyMatrices(M0, K).multiply(T.makeTranslation(0, y, 0)); G.cizim.cizM('diken_ok', M, h.fx, h.ton); }
  },
  kapi_dugum(h, s) { taban(h, s); koy('kapi_cark', h, 0, 0, 0, Z, -h.t * 4.2); },
};

// motor alevleri: [x, y, z, yarıçap] gemi eksenlerinde
const ALEV = { sinek: [[0, 0, 0.62, 0.27]], mizrak: [[0, 0.05, 1.8, 0.27]], nisanci: [[0, 0, 1.88, 0.24]], kale: [[0.45, 0, 2.14, 0.31], [-0.45, 0, 2.14, 0.31]], tasiyici: [[-1, 0.1, 4.5, 0.32], [0, 0.1, 4.5, 0.32], [1, 0.1, 4.5, 0.32]] };
function alev(h, s) {
  const hz = (h.hiz || h.v).length(), g = clamp(0.35 + hz * 0.012, 0.35, 1.5) * (0.92 + 0.08 * Math.sin(G.t * 53 + h.p.x)); if (h.serbest) return; // savrulan geminin motoru söner
  for (const [x, y, z, r] of ALEV[h.ad]) { _a.set(x, y, z - r * 0.2).multiplyScalar(s).applyQuaternion(h.q).add(h.p); _b.set(x, y, z + r * (1.4 + g * 3.4)).multiplyScalar(s).applyQuaternion(h.q).add(h.p); const t = h.elit ? [1.3, 0.7, 0.16] : [1.25, 0.3, 0.14]; G.efekt.cizgi(_a, _b, r * s * 1.05, t[0] * g, t[1] * g, t[2] * g, 0, 0.62); }
}

export function uzuvCiz(h, s) { if (s < 0.02 || h.p.z < -400 || h.tur === 'kontrol') return; const f = UZUV[h.ad]; if (f && h.mhp) f(h, s, G.dt); if (ALEV[h.ad] && h.p.z > -280 && h.dogum < 0.3) alev(h, s); }

// parçalanınca uzuvlar da kopar
const KOPAN = { sinek: [['sinek_pence', 3, 0.8]], mizrak: [['mizrak_catalR', 1, 1], ['mizrak_catalL', 1, 1], ['mizrak_kanatR', 1, 0.8], ['mizrak_kanatL', 1, 0.8]], nisanci: [['nisanci_halka', 5, 0.35], ['nisanci_kanatR', 1, 0.9], ['nisanci_kanatL', 1, 0.9]], kale: [['kale_cark', 1, 1.5], ['kale_plaka', 4, 1]], tasiyici: [['tasiyici_kapak', 4, 0.7], ['tasiyici_radar', 1, 0.8]], taret: [['taret_namlu', 1, 0.7]], diken: [['diken_ok', 9, 0.3]], kapi_dugum: [['kapi_cark', 1, 1.1]] };
export function uzuvKop(h, guc = 12) {
  const L = KOPAN[h.ad]; if (!L) return; const v = h.hiz || h.v;
  for (const [ad, n, r] of L) for (let i = 0; i < n; i++) { const d = rasgeleYon(v3()); G.fizik.ekle({ ad, p: v3().copy(h.p).addScaledVector(d, h.r * 0.45), v: v3().copy(d).multiplyScalar(guc * rnd(0.7, 1.4)).add(v), q: h.q.clone(), av: rasgeleYon(v3()).multiplyScalar(rnd(2, 8)), s: h.s, r: r * h.s * 0.6, m: Math.max(0.03, (r * h.s) ** 3 * 0.4), o: rnd(1.8, 3.6), ton: h.ton, sic: 0.9, isi: 1 }); }
}
