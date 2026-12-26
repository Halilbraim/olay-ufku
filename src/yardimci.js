// Küçük matematik yardımcıları
import { Vector3, Quaternion } from 'three';

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
// kare hızından bağımsız yumuşatma: x(t) = b + (a-b)·e^(-λt)
export const damp = (a, b, l, dt) => b + (a - b) * Math.exp(-l * dt);
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const rndi = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[(Math.random() * a.length) | 0];
export const isaret = () => (Math.random() < 0.5 ? -1 : 1);
export const TAU = Math.PI * 2;
export const v3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const karistir = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function rasgeleYon(out = new Vector3()) {
  const z = rnd(-1, 1), a = rnd(TAU), r = Math.sqrt(1 - z * z);
  return out.set(r * Math.cos(a), r * Math.sin(a), z);
}
export function rasgeleQuat(q = new Quaternion()) {
  return q.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
}

// p noktasının a->b doğru parçasına uzaklığının karesi
export function parcaUzaklik2(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const l2 = dx * dx + dy * dy + dz * dz || 1e-9;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / l2);
  const x = a.x + dx * t - p.x, y = a.y + dy * t - p.y, z = a.z + dz * t - p.z;
  return x * x + y * y + z * z;
}

// tohumlu rasgele sayı üreteci (aynı tohum -> aynı kaya)
export function tohumlu(s) {
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// 3B gradyan gürültüsü (Perlin)
const P = new Uint8Array(512);
{ const r = tohumlu(1337), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const gr = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
const fd = t => t * t * t * (t * (t * 6 - 15) + 10);
export function gurultu(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  x -= X; y -= Y; z -= Z;
  const xi = X & 255, yi = Y & 255, zi = Z & 255, u = fd(x), v = fd(y), w = fd(z);
  const A = P[xi] + yi, AA = P[A & 255 | 0] + zi, AB = P[(A + 1) & 255] + zi, B = P[xi + 1] + yi, BA = P[B & 255] + zi, BB = P[(B + 1) & 255] + zi;
  return lerp(
    lerp(lerp(gr(P[AA & 511], x, y, z), gr(P[BA & 511], x - 1, y, z), u), lerp(gr(P[AB & 511], x, y - 1, z), gr(P[BB & 511], x - 1, y - 1, z), u), v),
    lerp(lerp(gr(P[(AA + 1) & 511], x, y, z - 1), gr(P[(BA + 1) & 511], x - 1, y, z - 1), u), lerp(gr(P[(AB + 1) & 511], x, y - 1, z - 1), gr(P[(BB + 1) & 511], x - 1, y - 1, z - 1), u), v), w);
}
export function fbm(x, y, z, n = 4) { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * gurultu(x, y, z); x = x * 2.03 + 11.7; y = y * 2.03 + 5.3; z = z * 2.03 + 7.1; a *= 0.5; } return s; }
