// Ses sentezi denetimi (tarayıcısız): her efektin bütün çeşitleri üretilir, ölçülür.
//   node test/sentez.mjs            denetim
//   node test/sentez.mjs tablo      + ölçüm tablosu
//   node test/sentez.mjs wav        + dinlemek için test/cikti/ses/*.wav
import { TARIF, uret, SR } from '../src/sentez.js';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const kip = process.argv[2], hata = [], sat = []; let toplam = 0, sure = 0, enYavas = [0, ''], adet = 0;
function tayf(x) { // 2048'lik pencerelerin ortalama güç tayfı -> ağırlık merkezi ve alt (<150 Hz) / üst (>4 kHz) payı
  const N = 2048, G = new Float64Array(N / 2), c = new Float64Array(N), d = new Float64Array(N); let say = 0;
  for (let b = 0; b + 256 < x.length && say < 40; b += Math.max(N, ((x.length - N) / 40) | 0)) { for (let i = 0; i < N; i++) { c[i] = (x[b + i] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); d[i] = 0; } fft(c, d); for (let i = 1; i < N / 2; i++) G[i] += c[i] ** 2 + d[i] ** 2; say++; }
  // A ağırlığı: kulağın duyduğu denge. Paylar: <150, 150-700, 700-2500, >2500 Hz
  const A = f => { const q = f * f; return ((12194 ** 2 * q * q) / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2))) ** 2; };
  let t = 0, m = 0, a = 0, o = 0, u = 0; for (let i = 1; i < N / 2; i++) { const f = (i * SR) / N, g = G[i] * A(f); t += g; m += g * f; if (f < 150) a += g; else if (f < 700) o += g; else if (f > 2500) u += g; } return { merkez: m / t, alt: a / t, orta: o / t, ust: u / t };
}
function fft(a, b) { const n = a.length; for (let i = 1, j = 0; i < n; i++) { let k = n >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) { [a[i], a[j]] = [a[j], a[i]]; [b[i], b[j]] = [b[j], b[i]]; } } for (let L = 2; L <= n; L <<= 1) { const w = (-2 * Math.PI) / L; for (let i = 0; i < n; i += L) for (let k = 0; k < L / 2; k++) { const c = Math.cos(w * k), s = Math.sin(w * k), p = i + k, q = p + L / 2, x = a[q] * c - b[q] * s, y = a[q] * s + b[q] * c; a[q] = a[p] - x; b[q] = b[p] - y; a[p] += x; b[p] += y; } } }
const wav = (ad, L, R) => { const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-1, Math.min(1, L[i])) * 32767, 44 + i * 4); b.writeInt16LE(Math.max(-1, Math.min(1, R[i])) * 32767, 46 + i * 4); } mkdirSync('test/cikti/ses', { recursive: true }); writeFileSync(`test/cikti/ses/${ad}.wav`, b); };
for (const ad in TARIF) {
  const once = []; for (let v = 0; v < TARIF[ad][0]; v++) {
    const t0 = performance.now(), [L, R] = uret(ad, v), ms = performance.now() - t0; toplam += ms; adet++; if (ms > enYavas[0]) enYavas = [ms, ad]; sure += (L.length / SR) * (L === R ? 1 : 2);
    let tepe = 0, nan = 0, dc = 0, son = 0, iliski = 0, l2 = 0, r2 = 0; for (let i = 0; i < L.length; i++) { if (!Number.isFinite(L[i]) || !Number.isFinite(R[i])) nan++; tepe = Math.max(tepe, Math.abs(L[i]), Math.abs(R[i])); dc += L[i]; iliski += L[i] * R[i]; l2 += L[i] ** 2; r2 += R[i] ** 2; } const m = Math.min(L.length, 64); for (let i = 0; i < m; i++) son = Math.max(son, Math.abs(L[L.length - 1 - i])); dc /= L.length; let adim = 0; for (let i = 1; i < L.length; i++) adim = Math.max(adim, Math.abs(L[i] - L[i - 1]));
    const don = ad[0] === '~', sorun = [nan && `nan ${nan}`, tepe > 1.3 && `tepe ${tepe.toFixed(2)}`, tepe < 0.03 && 'sessiz', Math.abs(dc) > 0.01 && `dc ${dc.toFixed(3)}`, !don && son > 0.02 && `sonda tıklama ${son.toFixed(3)}`, don && Math.abs(L[0] - L[L.length - 1]) > adim * 1.1 && 'döngü dikişi'].filter(Boolean); if (sorun.length) hata.push(`${ad}#${v}: ${sorun.join(', ')}`);
    const T = tayf(L); once.push(Math.round(T.merkez)); if (v === 0) sat.push([ad, TARIF[ad][0], (L.length / SR).toFixed(2), tepe.toFixed(2), Math.round(T.merkez), (T.alt * 100).toFixed(0), (T.orta * 100).toFixed(0), ((1 - T.alt - T.orta - T.ust) * 100).toFixed(0), (T.ust * 100).toFixed(0), (iliski / Math.sqrt(l2 * r2 || 1)).toFixed(2), ms.toFixed(0)]); if (kip === 'wav') wav(ad + (v || ''), L, R);
  }
}
// oyunun çaldığı her ses tanımlı mı?
for (const f of readdirSync('src').filter(f => f.endsWith('.js'))) for (const m of readFileSync('src/' + f, 'utf8').matchAll(/ses\.cal\(([^,)]*\?[^,)]*|'\w+')/g)) for (const [, a] of m[1].matchAll(/'(\w+)'/g)) if (!TARIF[a] && !/=== *$/.test(m[1].slice(0, m[1].indexOf(`'${a}'`)))) hata.push(`${f}: tanımsız ses '${a}'`);
if (kip === 'tablo') { console.log('A ağırlıklı    çeşit  süre  tepe  merkez  <150  <700 <2500 >2500  L/R   ms'); for (const s of sat) console.log(s[0].padEnd(14) + s.slice(1).map((x, i) => String(x).padStart([5, 6, 6, 8, 6, 6, 6, 6, 6, 5][i])).join('')); }
console.log(`${adet} ses, bellekte ${((sure * SR * 4) / 1e6).toFixed(0)} MB, üretim ${toplam.toFixed(0)} ms (en yavaş ${enYavas[1]} ${enYavas[0].toFixed(0)} ms)`); console.log(hata.length ? 'KALDI\n' + hata.join('\n') : 'Ses sentezi: GEÇTİ'); process.exit(hata.length ? 1 : 0);
