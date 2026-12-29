// Modeller: Blender çıktısını okur, kayaları üretir ve her şeyi örneklemeyle (instancing) çizer.
// Aynı modelden 200 tane bile olsa tek çizim çağrısı yapılır.
import * as THREE from 'three';
import { LISTE, VERI, MAFSAL } from '../modeller.gen.js';
import { fbm, gurultu, tohumlu, clamp, smooth, TAU } from '../yardimci.js';
import { kayaKir, gemiAyir } from './kirik.js';

const _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1), _q = new THREE.Quaternion();
const GEMI = /^(gemi\d|g\d?_|namlu|as_|mekik|yol_)/; // oyuncu gemisinin parçaları
export const BOS_FX = [0, 0, 1, 0]; // parlama, hasar, ışıma, sıcaklık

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
  return doku(d, n);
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
  return doku(d, n);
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
  return doku(d, n);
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
  return doku(d, n);
}
function doku(d, n) { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }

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
function kristalGeo() { // altıgen iki uçlu kristal
  const P = [], N = 6, A = [0, 0, 1.0], B = [0, 0, -0.75]; const h = (i, z, r) => [Math.cos((i / N) * 6.2832) * r, Math.sin((i / N) * 6.2832) * r, z];
  for (let i = 0; i < N; i++) { const a = h(i, 0.45, 0.32), b = h(i + 1, 0.45, 0.32), c = h(i, -0.4, 0.36), d = h(i + 1, -0.4, 0.36); P.push(...a, ...b, ...A, ...c, ...d, ...b, ...c, ...b, ...a, ...d, ...c, ...B); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const n = P.length / 3, R = new Uint8Array(n * 4).fill(255), M = new Uint8Array(n * 4); for (let i = 0; i < n; i++) M.set([20, 30, 120, 255], i * 4);
  g.setAttribute('aRenk', new THREE.BufferAttribute(R, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true)); return g;
}

export class Cizim {
  constructor(sahne) {
    this.sahne = sahne; this.kume = new Map(); this.geo = new Map(); this.parcalar = new Map(); this.malz = new Map(); this.bukum = { f: 0, p: new THREE.Vector3(), R: 1 };
    this.panel = panelDokusu(); this.kayaT = kayaDokusu(); this.pul = pulDokusu(); this.sac = sacDokusu();
    this.ort = { uKenar: { value: new THREE.Vector3(0.3, 0.4, 0.6) }, uSisR: { value: new THREE.Vector3(0.02, 0.02, 0.04) }, uKA: { value: new THREE.Vector3(0.3, 0.25, 0.2) }, uKB: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uBuz: { value: 0 }, uZ: { value: 0 }, uPanel: { value: this.panel }, uKaya: { value: this.kayaT } };
  }

  async yukle() {
    const ham = Uint8Array.from(atob(VERI), c => c.charCodeAt(0));
    const ab = await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const dv = new DataView(ab);
    for (const [ad, of] of LISTE) {
      const nv = dv.getUint32(of, true), ni = dv.getUint32(of + 4, true), ek = dv.getFloat32(of + 8, true); let o = of + 12;
      const p16 = new Int16Array(ab.slice(o, o + nv * 6)); o += nv * 6;
      const nrm = new Int8Array(ab.slice(o, o + nv * 3)); o += nv * 3;
      const rk = new Uint8Array(ab.slice(o, o + nv * 4)); o += nv * 4;
      const mt = new Uint8Array(ab.slice(o, o + nv * 4)); o += nv * 4;
      const genis = nv > 65535, ix = genis ? new Uint32Array(ab.slice(o, o + ni * 4)) : new Uint16Array(ab.slice(o, o + ni * 2));
      const p = new Float32Array(nv * 3); for (let i = 0; i < p.length; i++) p[i] = (p16[i] / 32767) * ek;
      const nf = new Float32Array(nv * 3); for (let i = 0; i < nf.length; i++) nf[i] = nrm[i] / 127;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nf, 3)); g.setAttribute('aRenk', new THREE.BufferAttribute(rk, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(mt, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
      this.geo.set(ad, g);
    }
    const K = { hurda1: 130, hurda2: 130, hurda3: 130, hurda4: 130, kale_plaka: 48, ogutucu_cene: 4, ogutucu_ust: 8, ogutucu_alt: 8, sinek: 60, mizrak: 24, diken: 40, kale: 12, nisanci: 14, tasiyici: 3, taret: 26, sinek_pence: 230, nisanci_halka: 100, kale_cark: 14, tasiyici_kapak: 16, tasiyici_radar: 4, taret_namlu: 30, diken_ok: 520, kapi_cark: 18, ist_halka: 1, ist_govde: 1, maden: 9, vatoz: 7, kruvazor: 7, dikit: 12, fuze: 48, dron: 8, namlu: 8, konteyner: 12, kapi_dugum: 16, gecit: 10, lev_segman: 30, lev_kemik: 30, lev_diken: 60, lev_pul: 90, lev_yele: 14, lev_yuzgecL: 5, lev_yuzgecR: 5, goz_plaka: 20, goz_halka: 6, enkaz1: 10, enkaz2: 14, enkaz3: 10 };
    for (const a of Object.keys(MAFSAL)) K[a] ??= /^(mizrak|nisanci)/.test(a) ? 28 : 3; Object.assign(K, { yol_halka: 6, yol_pence: 24, mekik: 4, mekik_canak: 4, as_govde: 2, g_yaprak: 120, g_turbin: 8, g_pervane: 6, g_yanma: 6, g_lamba: 4, g_kanatcik: 12, g_kor: 4 });
    const D = { amiral: 0.07, ogutucu: 0.12, goz_kure: 0.16, goz_halka: 0.16, tasiyici: 0.16, enkaz1: 0.13, enkaz2: 0.13, enkaz3: 0.13 };
    for (const [ad] of LISTE) this.ekle(ad, this.geo.get(ad), K[ad] || 3, /^lev_/.test(ad) ? 0.21 : GEMI.test(ad) ? 0.42 : D[ad] || 0.3, /^lev_/.test(ad) ? 'deri' : GEMI.test(ad) ? 'gemi' : ad === 'vatoz' ? 'canli' : false);
    const P = { sinek: 4, mizrak: 5, kale: 7, nisanci: 5, tasiyici: 9, taret: 4, konteyner: 5, kapi_dugum: 5, diken: 5, enkaz1: 8, enkaz2: 5, enkaz3: 8, ogutucu_ust: 4, ogutucu_alt: 5, ogutucu: 14, goz_halka: 6, goz_kure: 9, gemi1: 9, gemi2: 8, gemi3: 9, as_govde: 8, mekik: 9, amiral: 16, goz_plaka: 3 };
    for (const [ad, k] of Object.entries(P)) if (this.geo.has(ad)) this.parcaEkle(ad, gemiAyir(this.geo.get(ad), k), { sinek: 26, mizrak: 12, diken: 14, goz_plaka: 10 }[ad] || 6, GEMI.test(ad) ? 0.42 : D[ad] || 0.3, GEMI.test(ad) ? 'gemi' : false);
    for (let i = 0; i < 5; i++) { const kg = kayaGeo(i + 1, 11); this.ekle('kaya' + i, kg, 70, 0.42, true); this.parcaEkle('kaya' + i, kayaKir(kg, kg.userData.boy, 8, i + 1), 22, 0.42, true); await 0; this.ekle('uzakkaya' + i, kayaGeo(i + 1, 5), 90, 0.42, true); }
    this.ekle('parca', kayaGeo(9, 2, 0.3), 420, 0.6, true);
    this.ekle('kristal', kristalGeo(), 520, 0.3, false); this.ekle('akinti', kayaGeo(4, 4), 84, 0.42, true);
  }

  parcaEkle(ad, L, kap, det, tur) { this.parcalar.set(ad, L.map((k, i) => { const a = ad + '#' + i; this.ekle(a, k.g, kap, det, tur); this.kume.get(a).m.castShadow = false; return { ad: a, c: k.c, r: k.r }; })); }

  ekle(ad, geo, kap, det, kaya) {
    const g = geo.clone(), fx = new THREE.InstancedBufferAttribute(new Float32Array(kap * 4), 4).setUsage(THREE.DynamicDrawUsage), tn = new THREE.InstancedBufferAttribute(new Float32Array(kap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iFx', fx); g.setAttribute('iTon', tn);
    const m = new THREE.InstancedMesh(g, this.malzeme(det, kaya), kap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = /^(gemi\d$|g\d_|namlu|dron|kaya\d$|enkaz\d$|lev_)/.test(ad); /* gölge kutusu yalnız geminin çevresidir: uzaktaki düşmanı oraya çizmek boşa iş */ m.receiveShadow = true;
    this.sahne.add(m); this.kume.set(ad, { m, fx: fx.array, tn: tn.array, mt: m.instanceMatrix.array, afx: fx, atn: tn, kap, n: 0 });
  }

  malzeme(det, tur) { // aynı ayrıntı ölçeğini kullanan bütün modeller tek malzemeyi paylaşır
    const an = det + '|' + tur, kaya = tur === true; if (this.malz.has(an)) return this.malz.get(an);
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: 1 }); this.malz.set(an, m);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.ort, { uDet: { value: det } }, tur === 'deri' ? { uPanel: { value: this.pul } } : tur === 'gemi' ? { uPanel: { value: this.sac } } : {});
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aRenk,aMat,iFx; attribute vec3 iTon; varying vec4 vR,vM,vFx; varying vec3 vTon,vOP,vON,vWP; ${tur === 'canli' ? 'uniform float uZ;' : ''}`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        ${tur === 'canli' ? `{ float x=abs(position.x),g=uZ*2.1+iFx.w-x*.62; objectNormal.x-=(sin(g)*.11*x-cos(g)*.034*x*x)*sign(position.x)*objectNormal.y; objectNormal=normalize(objectNormal); }` : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${tur === 'canli' ? `float cx=abs(position.x),cf=uZ*2.1+iFx.w,cg=cf-cx*.62,ca=.055*cx*cx,ck=max(0.,position.z-1.1); transformed.y+=sin(cg)*ca-cos(cf)*.12+sin(cf-2.-ck*.8)*ck*.10; transformed.x+=sin(cf*.5-ck*.7)*ck*.09;` : ''}
        vR=aRenk; vM=aMat; vFx=iFx; vTon=iTon; vOP=position${kaya ? '*pow(max(length(instanceMatrix[0].xyz),.6),.72)' : ''}; vON=normal; vWP=(instanceMatrix*vec4(position,1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        ${kaya ? '#define KAYA' : tur === 'gemi' ? '#define GEMI' : ''}
        varying vec4 vR,vM,vFx; varying vec3 vTon,vOP,vON,vWP; uniform vec3 uKenar,uSisR,uKA,uKB; uniform float uDet,uBuz,uZ; uniform sampler2D uPanel,uKaya; vec4 gDet; vec3 gPert;`)
        .replace('#include <color_fragment>', `
        vec3 bl=pow(abs(vON),vec3(5.)); bl/=bl.x+bl.y+bl.z;
        #ifdef KAYA
          vec4 dx=texture2D(uKaya,vOP.zy*uDet),dy=texture2D(uKaya,vOP.xz*uDet),dz=texture2D(uKaya,vOP.xy*uDet);
        #elif defined(GEMI)
          vec4 dx=texture2D(uPanel,vOP.zy*uDet),dy=texture2D(uPanel,vOP.zx*uDet).yxzw,dz=texture2D(uPanel,vOP.xy*uDet);
        #else
          vec4 dx=texture2D(uPanel,vOP.zy*uDet),dy=texture2D(uPanel,vOP.xz*uDet),dz=texture2D(uPanel,vOP.xy*uDet);
        #endif
        gDet=dx*bl.x+dy*bl.y+dz*bl.z;
        vec2 px=dx.xy*2.-1.,py=dy.xy*2.-1.,pz=dz.xy*2.-1.;
        gPert=vec3(0.,px.y,px.x)*bl.x+vec3(py.x,0.,py.y)*bl.y+vec3(pz.x,pz.y,0.)*bl.z;
        float ao=clamp(vR.a,0.,1.);
        #ifdef KAYA
          vec3 tb=mix(uKB,uKA,smoothstep(.25,.75,gDet.a+(ao-.6)*.5))*vTon; tb*=.45+.75*ao; tb*=1.-gDet.b*.5;
        #else
          vec3 tb=pow(max(vR.rgb,vec3(0.)),vec3(2.2)); if(vM.a>.5&&vM.z<.05) tb*=vTon; tb*=.72+gDet.b*.56; float kurum=smoothstep(.35,.9,gDet.b+vFx.y*.9-.25)*vFx.y; tb*=1.-kurum*.8;
        #endif
        diffuseColor.rgb*=tb;`)
        .replace('#include <roughnessmap_fragment>', `
        #ifdef KAYA
          float roughnessFactor=mix(.92,.22+gDet.a*.35,uBuz);
        #else
          float roughnessFactor=clamp(vM.y+(gDet.a-.5)*.45*step(.12,vM.y),.05,1.);
        #endif`)
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor=clamp(vM.x,0.,1.);`)
        .replace('#include <normal_fragment_maps>', `
        #ifdef KAYA
          vec3 pn=normalize(vON+gPert*.62);
        #else
          vec3 pn=normalize(vON+gPert*.55*step(vM.z,.1));
        #endif
        normal=normalize(normal+normalize((viewMatrix*vec4(gN2W(pn),0.)).xyz)-normalize((viewMatrix*vec4(gN2W(normalize(vON)),0.)).xyz));`)
        .replace('#include <emissivemap_fragment>', `
        vec3 isi=vec3(0.);
        #ifdef KAYA
          float sic=clamp(vFx.y*1.15+vFx.w,0.,1.6); float cat=pow(gDet.b,1.5);
          isi+=mix(vec3(2.6,.5,.06),vec3(6.,2.6,.7),cat)*cat*sic*1.5+vec3(.9,.12,.01)*sic*sic*.12;
          float fr0=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.5); isi+=uBuz*uKA*(fr0*.5+.05+cat*.14)*min(vTon.g*vTon.g,1.);
        #else
          isi+=vTon*max(vM.z,0.)*vFx.z*4.5*(vM.z>.9?1.:1.35);
          isi+=vec3(3.,.7,.1)*smoothstep(.55,.95,gDet.a+vFx.y*.55-.3)*vFx.y*vFx.y*.8*step(vM.z,.1);
        #endif
        totalEmissiveRadiance+=isi;`)
        .replace('#include <aomap_fragment>', `
          reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=mix(.55,1.,ao); reflectedLight.directSpecular*=mix(.4,1.,ao);`)
        .replace('#include <opaque_fragment>', `
          float fr=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.); outgoingLight+=uKenar*fr*(.35+.65*ao)
          #ifdef KAYA
            *min(vTon.g*vTon.g*1.1,1.5)
          #endif
          ;
          outgoingLight=mix(outgoingLight,vec3(2.6,2.2,2.),clamp(vFx.x,0.,1.)*(.35+.65*fr));
          outgoingLight=mix(outgoingLight,uSisR,smoothstep(150.,430.,-vWP.z)*.92*(1.-.8*clamp(-vFx.w,0.,1.))); // fx.w < 0: çok büyük ve uzak cisim, siste kaybolmaz
          #include <opaque_fragment>`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', `varying mat3 vN2W; vec3 gN2W(vec3 n){ return normalize(vN2W*n); }\nvoid main() {`);
      s.vertexShader = s.vertexShader.replace('void main() {', `varying mat3 vN2W;\nvoid main() { vN2W=mat3(instanceMatrix[0].xyz/max(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),1e-6),instanceMatrix[1].xyz/max(dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),1e-6),instanceMatrix[2].xyz/max(dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz),1e-6));`);
    };
    m.customProgramCacheKey = () => 'ou' + (kaya ? 1 : tur === 'gemi' ? 2 : tur === 'canli' ? 3 : 0);
    return m;
  }

  basla() { for (const k of this.kume.values()) k.n = 0; }
  // ölçek: sayı ya da Vector3
  ciz(ad, p, q, s = 1, fx = BOS_FX, ton = null) {
    const k = this.kume.get(ad); if (!k || k.n >= k.kap) return;
    if (typeof s === 'number') _s.set(s, s, s); else _s.copy(s);
    const i = k.n++; _m.compose(p, q || _q.identity(), _s); if (this.bukum.f > 0) this._gelgit(p); _m.toArray(k.mt, i * 16); this._ek(k, i, fx, ton);
  }
  // gelgit: karadeliğe bakan doğrultuda uzama, dik doğrultularda incelme (e·c² = 1, hacim korunur).  sütun' = c·s + (e-c)·d·(d·s)
  _gelgit(p) { const b = this.bukum, x = b.p.x - p.x, y = b.p.y - p.y, z = b.p.z - p.z, u = Math.hypot(x, y, z); if (u > b.R || u < 0.05) return; const w = 1 - u / b.R, e = 1 + b.f * 3.4 * w * w * w, c = 1 / Math.sqrt(e), a = _m.elements, X = x / u, Y = y / u, Z = z / u; for (let i = 0; i < 12; i += 4) { const k = (e - c) * (X * a[i] + Y * a[i + 1] + Z * a[i + 2]); a[i] = c * a[i] + k * X; a[i + 1] = c * a[i + 1] + k * Y; a[i + 2] = c * a[i + 2] + k * Z; } }
  cizM(ad, mat, fx = BOS_FX, ton = null) { const k = this.kume.get(ad); if (!k || k.n >= k.kap) return; const i = k.n++; mat.toArray(k.mt, i * 16); this._ek(k, i, fx, ton); }
  _ek(k, i, fx, ton) {
    k.fx[i * 4] = fx[0]; k.fx[i * 4 + 1] = fx[1]; k.fx[i * 4 + 2] = fx[2]; k.fx[i * 4 + 3] = fx[3];
    if (ton) { k.tn[i * 3] = ton[0]; k.tn[i * 3 + 1] = ton[1]; k.tn[i * 3 + 2] = ton[2]; } else k.tn[i * 3] = k.tn[i * 3 + 1] = k.tn[i * 3 + 2] = 1;
  }
  bitir() {
    for (const k of this.kume.values()) {
      k.m.count = k.n; k.m.visible = k.n > 0; if (!k.n) continue;
      for (const [a, b] of [[k.m.instanceMatrix, 16], [k.afx, 4], [k.atn, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, k.n * b); a.needsUpdate = true; }
    }
  }
}
