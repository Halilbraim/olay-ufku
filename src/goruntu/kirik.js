// Modelleri parçalara ayırır.
//  kayaKir : yıldız biçimli kayayı Voronoi hücrelerine böler. Dış kabuk üçgenleri hücre düzlemleriyle kesilir,
//            iç kırık yüzler hücre çokgenlerinden örülür; parçalar yan yana gelince kaya eksiksiz geri oluşur.
//  gemiAyir: Blender modelindeki birbirine değmeyen parçaları (kanat, motor, namlu...) bulup en yakın K kümede toplar.
import * as THREE from 'three';
import { tohumlu, gurultu } from '../yardimci.js';

// çokgeni n·p <= d yarı uzayına kırp (Sutherland-Hodgman). köşe: dizi, ilk 3 bileşen konum, kalanı aradeğerlenir
function kirp(P, n, d) {
  const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = a[0] * n[0] + a[1] * n[1] + a[2] * n[2] - d, fb = b[0] * n[0] + b[1] * n[1] + b[2] * n[2] - d; if (fa <= 0) o.push(a); if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t = fa / (fa - fb), k = new Array(a.length); for (let q = 0; q < a.length; q++) k[q] = a[q] + (b[q] - a[q]) * t; o.push(k); } }
  return o;
}

export function kayaKir(geo, boyFn, K = 8, tohum = 1) { // boyFn(x,y,z birim yön) -> yüzeyin merkeze uzaklığı
  const r = tohumlu(tohum * 991 + 17), N = []; let dene = 0;
  while (N.length < K && dene++ < 900) { const p = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1].map(v => v * 0.86), u = Math.hypot(...p); if (u > 0.86) continue; if (N.every(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > 0.62 - dene * 0.0006)) N.push(p); }
  const ps = geo.attributes.position, ns = geo.attributes.normal, rk = geo.attributes.aRenk, say = ps.count / 3, cik = [];
  const DUZ = (i, j) => { const a = N[i], b = N[j], n = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...n); for (let q = 0; q < 3; q++) n[q] /= L; return [n, n[0] * (a[0] + b[0]) / 2 + n[1] * (a[1] + b[1]) / 2 + n[2] * (a[2] + b[2]) / 2]; };
  const ucgen = []; for (let t = 0; t < say; t++) { const U = []; for (let k = 0; k < 3; k++) { const i = t * 3 + k; U.push([ps.getX(i), ps.getY(i), ps.getZ(i), ns.getX(i), ns.getY(i), ns.getZ(i), rk.getW(i)]); } ucgen.push(U); }
  const f = (x, y, z) => { const u = Math.hypot(x, y, z); return u < 1e-5 ? 1 : boyFn(x / u, y / u, z / u) - u; };
  for (let i = 0; i < N.length; i++) {
    const D = []; for (let j = 0; j < N.length; j++) if (j !== i) D.push([...DUZ(i, j), j]); const V = [];
    const koy = P => { for (let k = 1; k < P.length - 1; k++) V.push(P[0], P[k], P[k + 1]); };
    for (const U of ucgen) { let P = U; for (const [n, d] of D) { P = kirp(P, n, d); if (P.length < 3) break; } if (P.length >= 3) koy(P); }                 // dış kabuk
    for (const [n, d, j] of D) {                                                                                                                       // iç yüzler
      const t1 = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], e1 = [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]], L = Math.hypot(...e1); e1.forEach((v, q) => (e1[q] = v / L)); const e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
      const nk = (a, b) => [n[0] * d + e1[0] * a + e2[0] * b, n[1] * d + e1[1] * a + e2[1] * b, n[2] * d + e1[2] * a + e2[2] * b], M = 15, H = 1.45;
      const deg = new Float32Array((M + 1) * (M + 1)); for (let y = 0; y <= M; y++) for (let x = 0; x <= M; x++) deg[y * (M + 1) + x] = f(...nk((x / M * 2 - 1) * H, (y / M * 2 - 1) * H));
      for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) for (const T of [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]]]) {
        const w = T.map(([a, b]) => deg[(y + b) * (M + 1) + x + a]); if (w[0] <= 0 && w[1] <= 0 && w[2] <= 0) continue; let P = T.map(([a, b], q) => [...nk(((x + a) / M * 2 - 1) * H, ((y + b) / M * 2 - 1) * H), w[q]]);
        if (w.some(v => v < 0)) { const o = []; for (let q = 0; q < P.length; q++) { const a = P[q], b = P[(q + 1) % P.length]; if (a[3] >= 0) o.push(a); if (a[3] * b[3] < 0) { const s = a[3] / (a[3] - b[3]); o.push(a.map((v, z) => v + (b[z] - v) * s)); } } P = o; }
        for (const [n2, d2, j2] of D) { if (j2 === j) continue; P = kirp(P, n2, d2); if (P.length < 3) break; } if (P.length < 3) continue;
        koy(P.map(p => { const s = 5.5, g = 0.55, gx = gurultu(p[0] * s, p[1] * s, p[2] * s + 9) * g, gy = gurultu(p[0] * s + 5, p[1] * s, p[2] * s) * g; return [p[0], p[1], p[2], n[0] + e1[0] * gx + e2[0] * gy, n[1] + e1[1] * gx + e2[1] * gy, n[2] + e1[2] * gx + e2[2] * gy, 0.82]; }));
      }
    }
    if (V.length < 12) continue; const c = [0, 0, 0]; for (const v of V) for (let q = 0; q < 3; q++) c[q] += v[q] / V.length; let R = 0; const n = V.length, Pz = new Float32Array(n * 3), Nr = new Float32Array(n * 3), Rn = new Uint8Array(n * 4), Mt = new Uint8Array(n * 4);
    V.forEach((v, k) => { const x = v[0] - c[0], y = v[1] - c[1], z = v[2] - c[2], L = Math.hypot(v[3], v[4], v[5]) || 1; Pz.set([x, y, z], k * 3); Nr.set([v[3] / L, v[4] / L, v[5] / L], k * 3); Rn.set([255, 255, 255, v[6] * 255], k * 4); Mt.set([5, 225, 0, 0], k * 4); R = Math.max(R, Math.hypot(x, y, z)); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Pz, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nr, 3)); g.setAttribute('aRenk', new THREE.BufferAttribute(Rn, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(Mt, 4, true)); cik.push({ g, c, r: R * 0.82 });
  }
  return cik;
}

export function gemiAyir(geo, K) {
  const p = geo.attributes.position, ix = geo.index.array, n = p.count, ata = new Int32Array(n).map((_, i) => i), bul = i => { while (ata[i] !== i) { ata[i] = ata[ata[i]]; i = ata[i]; } return i; }, yer = new Map();
  for (let i = 0; i < n; i++) { const a = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`, j = yer.get(a); if (j === undefined) yer.set(a, i); else ata[bul(i)] = bul(j); }
  for (let t = 0; t < ix.length; t += 3) { const a = bul(ix[t]); ata[bul(ix[t + 1])] = a; ata[bul(ix[t + 2])] = a; }
  const ada = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); // ada: alan ağırlıklı merkez
  for (let t = 0; t < ix.length; t += 3) { const k = bul(ix[t]); let a = ada.get(k); if (!a) ada.set(k, (a = { alan: 0, c: new THREE.Vector3(), u: [] })); A.fromBufferAttribute(p, ix[t]); B.fromBufferAttribute(p, ix[t + 1]); C.fromBufferAttribute(p, ix[t + 2]); const m = A.clone().add(B).add(C).divideScalar(3), s = B.sub(A).cross(C.sub(A)).length() / 2 + 1e-9; a.alan += s; a.c.addScaledVector(m, s); a.u.push(t); }
  const L = [...ada.values()]; for (const a of L) a.c.divideScalar(a.alan); L.sort((a, b) => b.alan - a.alan); K = Math.min(K, L.length);
  const M = [L[0].c.clone()]; while (M.length < K) { let e = null, y = -1; for (const a of L) { const u = Math.min(...M.map(m => m.distanceToSquared(a.c))) * Math.sqrt(a.alan); if (u > y) { y = u; e = a; } } M.push(e.c.clone()); } // en uzak tohum
  for (let tur = 0; tur < 8; tur++) { for (const a of L) { let y = 1e9; M.forEach((m, i) => { const u = m.distanceToSquared(a.c); if (u < y) { y = u; a.k = i; } }); } M.forEach((m, i) => { let s = 0; const c = new THREE.Vector3(); for (const a of L) if (a.k === i) { c.addScaledVector(a.c, a.alan); s += a.alan; } if (s) m.copy(c.divideScalar(s)); }); }
  const cik = []; for (let i = 0; i < K; i++) {
    const eski = new Map(), yeni = [], id = []; for (const a of L) if (a.k === i) for (const t of a.u) for (let q = 0; q < 3; q++) { const v = ix[t + q]; let j = eski.get(v); if (j === undefined) { j = yeni.length; eski.set(v, j); yeni.push(v); } id.push(j); } if (!id.length) continue;
    const lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = lo.clone().negate(); for (const v of yeni) { A.fromBufferAttribute(p, v); lo.min(A); hi.max(A); } const c = lo.clone().add(hi).multiplyScalar(0.5); let R = 0; const g = new THREE.BufferGeometry();
    for (const [ad, at] of Object.entries(geo.attributes)) { const S = at.itemSize, d = new at.array.constructor(yeni.length * S); yeni.forEach((v, k) => { for (let q = 0; q < S; q++) d[k * S + q] = at.array[v * S + q]; if (ad === 'position') { d[k * 3] -= c.x; d[k * 3 + 1] -= c.y; d[k * 3 + 2] -= c.z; R = Math.max(R, Math.hypot(d[k * 3], d[k * 3 + 1], d[k * 3 + 2])); } }); g.setAttribute(ad, new THREE.BufferAttribute(d, S, at.normalized)); }
    g.setIndex(id); cik.push({ g, c: c.toArray(), r: R * 0.7 });
  }
  return cik;
}
