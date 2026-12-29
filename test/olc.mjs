// node test/olc.mjs <wav ...>   düzey (dBFS, A ağırlıklı değil), bant payları, tepe, tıklama
import { readFileSync } from 'node:fs';
const oku = y => { const b = readFileSync(y), sr = b.readUInt32LE(24), n = (b.length - 44) >> 2, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = b.readInt16LE(44 + i * 4) / 32768; R[i] = b.readInt16LE(46 + i * 4) / 32768; } return { sr, L, R }; };
const db = x => (20 * Math.log10(Math.max(1e-6, x))).toFixed(0);
for (const y of process.argv.slice(2)) {
  const { sr, L, R } = oku(y), n = L.length, sn = []; let tepe = 0, tik = [];
  const kut = [120, 400, 1600, 5000], a = kut.map(f => 1 - Math.exp(-2 * Math.PI * f / sr)), s = kut.map(() => 0), en = [0, 0, 0, 0, 0]; let w = 0;
  for (let i = 0; i < n; i++) { const m = (L[i] + R[i]) / 2; tepe = Math.max(tepe, Math.abs(L[i]), Math.abs(R[i])); let o = 0; for (let k = 0; k < 4; k++) { s[k] += (m - s[k]) * a[k]; en[k] += (s[k] - o) ** 2; o = s[k]; } en[4] += (m - o) ** 2; w += (L[i] ** 2 + R[i] ** 2) / 2; if (i > 1 && Math.abs(L[i] - 2 * L[i - 1] + L[i - 2]) > 0.55) { const t = (i / sr).toFixed(1); if (tik.at(-1) !== t) tik.push(t); } if ((i + 1) % sr === 0) { sn.push(db(Math.sqrt(w / sr))); w = 0; } }
  const T = en.reduce((p, q) => p + q); console.log(y.split(/[\\/]/).slice(-2).join('/'), `${(n / sr).toFixed(0)} sn tepe ${db(tepe)} dB | <120 ${(en[0] / T * 100).toFixed(0)}% <400 ${(en[1] / T * 100).toFixed(0)}% <1.6k ${(en[2] / T * 100).toFixed(0)}% <5k ${(en[3] / T * 100).toFixed(0)}% üst ${(en[4] / T * 100).toFixed(0)}% | tık ${tik.length} ${tik.slice(0, 6)}\n  ${sn.join(' ')}`);
}