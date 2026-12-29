// Açılışta hesaplanan dokular ve kayalar. Hepsi tohumludur, her açılışta aynı çıkar.
import * as THREE from 'three';
import { fbm, gurultu, tohumlu, clamp, smooth, TAU } from '../yardimci.js';
import { kayaKir } from './kirik.js';

function panelDokusu(n = 512) { // döşenebilir gövde panelleri: RG normal, B kir/ton, A pürüz
  const r = tohumlu(42), h = new Float32Array(n * n), ton = new Float32Array(n * n), pz = new Float32Array(n * n);
  const bol = (x, y, w, hh, d) => {
    if (d > 0 && (w > 26 || hh > 26) && (r() < 0.93 || d > 3)) {
      if (w > hh * (0.6 + r() * 0.9)) { const k = Math.round(w * (0.28 + r() * 0.44)); bol(x, y, k, hh, d - 1); bol(x + k, y, w - k, hh, d - 1); } else { const k = Math.round(hh * (0.28 + r() * 0.44)); bol(x, y, w, k, d - 1); bol(x, y + k, w, hh - k, d - 1); }
      return;
    }
    const yk = 0.55 + r() * 0.3, t = r() * 2 - 1, p = r(), per = r() < 0.2, iz = r() < 0.12;
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
      const k = ((y + j) % n) * n + ((x + i) % n), e = Math.min(i, j, w - 1 - i, hh - 1 - j);
      h[k] = e < 1 ? 0 : e < 2 ? yk * 0.7 : yk; ton[k] = t; pz[k] = p;
      if (iz && e > 3 && j % 6 < 2) h[k] = yk * 0.45;
      if (per && ((i === 4 || i === w - 5) && (j - 4) % 9 === 0) && e >= 4) h[k] = yk + 0.35;
    }
  };
  bol(0, 0, n, n, 9);
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, a = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], b = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
    const T = (Math.PI * 2) / n, kir = gurultu(Math.cos(x * T) * 3, Math.sin(x * T) * 3 + Math.cos(y * T) * 3, Math.sin(y * T) * 3) + 0.5 * gurultu(Math.cos(x * T) * 9, Math.sin(x * T) * 9 + Math.cos(y * T) * 9, Math.sin(y * T) * 9);
    d[i * 4] = 128 - a * 90; d[i * 4 + 1] = 128 - b * 90; d[i * 4 + 2] = clamp(128 + ton[i] * 34 + kir * 60 - (h[i] < 0.1 ? 80 : 0), 0, 255); d[i * 4 + 3] = clamp(128 + (pz[i] - 0.5) * 90 + kir * 70, 0, 255);
  }
  return d;
}
function kayaDokusu(n = 512) { // RG normal, B çatlak (Voronoi kenarı), A ton
  const r = tohumlu(9), K = 9, nk = Array.from({ length: K * K }, () => [r(), r()]), h = new Float32Array(n * n), cat = new Float32Array(n * n), T = Math.PI * 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x / n) * T, b = (y / n) * T, X = Math.cos(a), Y = Math.sin(a), Z = Math.cos(b), W = Math.sin(b);
    const f = s => gurultu(X * s + W * s * 0.6, Y * s + 3.7, Z * s + W * s * 0.8);
    const n1 = f(1.3), n2 = f(3.1), n3 = f(7.3), n4 = f(15), n5 = f(27);
    h[y * n + x] = n1 * 0.6 + (1 - Math.abs(n2) * 2) * 0.35 + n3 * 0.28 + n4 * 0.16 + n5 * 0.1;
    const u = (x / n + n2 * 0.035 + n3 * 0.015) * K, w = (y / n + n1 * 0.035 + n3 * 0.015) * K, iu = Math.floor(u), iw = Math.floor(w); let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = nk[((iw + j + K) % K) * K + ((iu + i + K) % K)], dx = iu + i + p[0] - u, dy = iw + j + p[1] - w, dd = Math.hypot(dx, dy); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
    cat[y * n + x] = 1 - smooth(0.0, 0.11, d2 - d1);
  }
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, g = (X, Y) => { const k = ((Y + n) % n) * n + ((X + n) % n); return h[k] - cat[k] * 0.12; };
    d[i * 4] = clamp(128 - (g(x + 1, y) - g(x - 1, y)) * 760, 0, 255); d[i * 4 + 1] = clamp(128 - (g(x, y + 1) - g(x, y - 1)) * 760, 0, 255); d[i * 4 + 2] = cat[i] * 255; d[i * 4 + 3] = clamp(110 + h[i] * 150, 0, 255);
  }
  return d;
}
function pulDokusu(n = 512, K = 13) { // sürüngen derisi: üst üste binen, ucu sivri pullar. RG normal, B ton, A pürüz
  const r = tohumlu(77), h = new Float32Array(n * n), kim = new Float32Array(n * n), ton = Array.from({ length: K * K }, () => r() * 2 - 1);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x / n) * K, v = (y / n) * K; let en = 0, t = 0;
    for (let s = Math.floor(v) + 1; s >= Math.floor(v) - 1; s--) { const kay = ((s % 2) + 2) % 2 ? 0.5 : 0, c = Math.round(u - kay), dx = u - kay - c, dy = v - s, g = 0.60 * Math.sqrt(Math.max(0, 1 - Math.max(0, dy - 0.25) * 0.78)); if (dy < -0.15 || Math.abs(dx) > g) continue; en = 0.35 + dy * 0.42 + 0.30 * (1 - (dx / g) ** 2) - 0.10 * Math.max(0, 0.10 - Math.abs(dx)) / 0.10 * 0.0; t = ton[(((s + K) % K) * K + ((c + K) % K)) | 0]; break; }
    h[y * n + x] = en; kim[y * n + x] = t;
  }
  const d = new Uint8Array(n * n * 4), g = (X, Y) => h[((Y + n) % n) * n + ((X + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; d[i * 4] = clamp(128 - (g(x + 1, y) - g(x - 1, y)) * 420, 0, 255); d[i * 4 + 1] = clamp(128 - (g(x, y + 1) - g(x, y - 1)) * 420, 0, 255); d[i * 4 + 2] = clamp(100 + kim[i] * 26 + (h[i] - 0.45) * 150, 0, 255); d[i * 4 + 3] = clamp(118 - kim[i] * 30 + (h[i] < 0.3 ? 40 : 0), 0, 255); }
  return d;
}
// Oyuncu gemisi sacı: u gövde boyunca uzanır. İnce ek yerleri, perçin dizileri, kapaklar ve akış yönünde hafif is
function sacDokusu(n = 512) {
  const r = tohumlu(7), h = new Float32Array(n * n).fill(0.6), ton = new Float32Array(n * n), pz = new Float32Array(n * n), P = [];
  const bol = (x, y, w, hh, d) => { if (d > 0 && (w > 118 || hh > 58)) { if (w / 118 > hh / 58) { const k = Math.round(w * (0.3 + r() * 0.4)); bol(x, y, k, hh, d - 1); bol(x + k, y, w - k, hh, d - 1); } else { const k = Math.round(hh * (0.3 + r() * 0.4)); bol(x, y, w, k, d - 1); bol(x, y + k, w, hh - k, d - 1); } } else P.push([x, y, w, hh]); };
  bol(0, 0, n, n, 12);
  for (const [x, y, w, hh] of P) {
    const t = r() * 2 - 1, p = r(), per = r() < 0.55, tip = r(), koy = (i, j, f) => { h[((y + j) % n) * n + ((x + i) % n)] = f; };
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const k = ((y + j) % n) * n + ((x + i) % n), e = Math.min(i, j); ton[k] = t; pz[k] = p; if (e < 1) h[k] = 0.1; else if (per && ((j === 4 || j === hh - 4) && i % 7 === 3 || (i === 4 || i === w - 4) && j % 7 === 3)) h[k] = 0.95; }
    if (w > 44 && hh > 26 && tip < 0.62) { // kapak, ızgara ya da oluk
      const kw = Math.round(w * (0.25 + r() * 0.3)), kh = Math.round(hh * (0.3 + r() * 0.25)), kx = Math.round((w - kw) * (0.2 + r() * 0.6)), ky = Math.round((hh - kh) * (0.3 + r() * 0.4));
      for (let j = 0; j <= kh; j++) for (let i = 0; i <= kw; i++) { const e = Math.min(i, j, kw - i, kh - j); if (tip < 0.3) { if (e === 0) koy(kx + i, ky + j, 0.15); else if (e === 3 && (i % 6 === 3 || j % 6 === 3)) koy(kx + i, ky + j, 0.9); } else if (tip < 0.48) { if (e > 0 && i % 5 < 2) koy(kx + i, ky + j, 0.12); } else if (j === 0 || j === kh) koy(kx + i, ky + j, 0.2); }
    }
  }
  const d = new Uint8Array(n * n * 4), T = TAU / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, a = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], b = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
    const ca = Math.cos(x * T), sa = Math.sin(x * T), cb = Math.cos(y * T), sb = Math.sin(y * T), is = gurultu(ca * 0.9, sa * 0.9 + cb * 9, sb * 9) + 0.6 * gurultu(ca * 2.2 + 4, sa * 2.2 + cb * 24, sb * 24), leke = gurultu(ca * 3, sa * 3 + cb * 3, sb * 3);
    d[i * 4] = 128 - a * 74; d[i * 4 + 1] = 128 - b * 74; d[i * 4 + 2] = clamp(132 + ton[i] * 11 + is * 26 + leke * 16 - (h[i] < 0.2 ? 62 : 0), 0, 255); d[i * 4 + 3] = clamp(128 + (pz[i] - 0.5) * 50 + is * 60, 0, 255);
  }
  return d;
}
function gurultuDokusu(n = 256) { // döşenebilir 4 kanallı gürültü
  const d = new Uint8Array(n * n * 4), T = Math.PI * 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x / n) * T, b = (y / n) * T, R1 = 0.9, i = (y * n + x) * 4;
    const cx = Math.cos(a) * R1, sx = Math.sin(a) * R1, cy = Math.cos(b) * R1, sy = Math.sin(b) * R1;
    // 4B simidi 3B'ye katlayarak döşeme
    const f = (k, s) => { let t = 0, am = 0.5, fr = k; for (let o = 0; o < 4; o++) { t += am * gurultu(cx * fr + s + sy * fr * 0.7, sx * fr + s * 2.1, cy * fr + sy * fr * 0.35 + s * 0.7); fr *= 2; am *= 0.5; } return t; };
    d[i] = 128 + f(1.6, 3.3) * 210; d[i + 1] = 128 + f(3.1, 17.1) * 210; d[i + 2] = 128 + f(6.2, 31.7) * 210; d[i + 3] = 128 + f(1.1, 47.9) * 210;
  }
  return d;
}


// --- kaya geometrisi: küre + gürültü + krater
export function kayaGeo(tohum, detay, sivri = 0) {
  const g0 = new THREE.IcosahedronGeometry(1, detay), poz = g0.attributes.position, n = poz.count, r = tohumlu(tohum * 77 + 5);
  const s = tohum * 13.7, kr = Array.from({ length: 5 + ((r() * 5) | 0) }, () => { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z, 0.18 + r() * 0.38]; });
  const ez = [0.78 + r() * 0.35, 0.72 + r() * 0.35, 0.9 + r() * 0.35];
  const yuk = (x, y, z) => {
    let h = 1.04 + fbm(x * 1.0 + s, y * 1.0, z * 1.0, 3) * 0.62;
    h += (1 - Math.abs(gurultu(x * 2.1 + s, y * 2.1 + 4, z * 2.1)) * 2.4) * 0.07 + fbm(x * 4.2, y * 4.2 + s, z * 4.2, 3) * 0.10;
    if (sivri) { const k = 2.2, a = gurultu(Math.floor(x * k) + s, Math.floor(y * k), Math.floor(z * k) + 0.5); h += a * sivri; }
    for (const c of kr) { const d = Math.acos(clamp(x * c[0] + y * c[1] + z * c[2], -1, 1)) / c[3]; if (d < 1.25) h += (d < 1 ? (d * d - 1) * 0.55 : 0) * c[3] * 0.62 + Math.exp(-(((d - 1) / 0.16) ** 2)) * 0.05; }
    return h;
  };
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), R = new Uint8Array(n * 4), M = new Uint8Array(n * 4), a = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), q = new THREE.Vector3();
  // düz kırık yüzeyler: rasgele düzlemlerle kes
  const kes = Array.from({ length: 9 }, () => { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z, 0.72 + r() * 0.26]; });
  const yuk0 = yuk; const kesik = (x, y, z) => { let h = yuk0(x, y, z); for (const c of kes) { const n = x * c[0] + y * c[1] + z * c[2]; if (n > 0.2) { const L = c[3] / n, f = h - L; if (f > -0.06) h = f > 0.06 ? L + f * 0.12 : h - (f + 0.06) * (f + 0.06) / 0.24 * 0.88; } } return h; };
  const nk = (d, o) => { const h = kesik(d.x, d.y, d.z); return o.set(d.x * h * ez[0], d.y * h * ez[1], d.z * h * ez[2]); };
  let en = 0;
  for (let i = 0; i < n; i++) {
    a.fromBufferAttribute(poz, i).normalize(); t1.set(Math.abs(a.x) < 0.8 ? 1 : 0, Math.abs(a.x) < 0.8 ? 0 : 1, 0).cross(a).normalize(); t2.crossVectors(a, t1);
    const e = 0.035; nk(a, p0); nk(q.copy(a).addScaledVector(t1, e).normalize(), p1); nk(q.copy(a).addScaledVector(t2, e).normalize(), p2);
    p1.sub(p0); p2.sub(p0); q.crossVectors(p1, p2).normalize(); if (q.dot(a) < 0) q.negate();
    P.set([p0.x, p0.y, p0.z], i * 3); N.set([q.x, q.y, q.z], i * 3); en = Math.max(en, p0.length());
    const h = kesik(a.x, a.y, a.z), ao = clamp(0.45 + (h - 0.72) * 1.1, 0.28, 1); R.set([255, 255, 255, ao * 255], i * 4); M.set([5, 225, 0, 0], i * 4);
  }
  for (let i = 0; i < P.length; i++) P[i] /= en * 0.86;
  const g = new THREE.BufferGeometry(), ol = 1 / (en * 0.86); // yüzeyin w yönündeki uzaklığı (kırma için): d ∝ w/ez
  g.userData.boy = (x, y, z) => { let a = x / ez[0], b = y / ez[1], c = z / ez[2]; const L = Math.hypot(a, b, c); a /= L; b /= L; c /= L; return kesik(a, b, c) * Math.hypot(a * ez[0], b * ez[1], c * ez[2]) * ol; };
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aRenk', new THREE.BufferAttribute(R, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true));
  return g;
}
// Worker sınırından yalnız düz diziler geçer
const duz = g => Object.fromEntries(Object.entries(g.attributes).map(([ad, a]) => [ad, a.array]));
const URET = { panel: panelDokusu, kaya: kayaDokusu, pul: pulDokusu, sac: sacDokusu, gur: gurultuDokusu, parca: () => duz(kayaGeo(9, 2, 0.3)), akinti: () => duz(kayaGeo(4, 4)) };
for (let i = 0; i < 5; i++) { URET['tas' + i] = () => { const g = kayaGeo(i + 1, 11); return { g: duz(g), k: kayaKir(g, g.userData.boy, 8, i + 1).map(p => ({ d: duz(p.g), c: p.c, r: p.r })) }; }; URET['uzak' + i] = () => duz(kayaGeo(i + 1, 5)); URET['uzaz' + i] = () => duz(kayaGeo(i + 1, 3)); }
export const uret = ad => URET[ad]();
