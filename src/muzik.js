// Müzik: ağır, seyrek, katman katman. Çalgılar sentez.js'te üretilir ('_' ile başlayanlar), burada perdeye ve zamana oturtulur.
// İki fikir üstüne kurulu:
//   1. Annenin kelimesi bir ezgidir: GEL (La) - ME (Fa) - SEY (Mi) - DİN (Re). Her sektörde bir hecesi daha duyulur; ezgi yalnız son sahnede çözülür.
//   2. İndikçe her şey kızıla kayar: her sektörde bütün müzik yarım ses aşağı iner. Kelime bitince ilk tona döner.
import { clamp } from './yardimci.js';

// çalgıların kaydedildiği perde (MIDI)
const KOK = { _pedal: 26, _yayli: 50, _yayliU: 62, _bakir: 38, _org: 62, _cam: 74 }, NOTA = [57, 65, 65, 64, 62];
// akor: Re'ye göre yarım sesler, her ölçü bir akor. ost: org ezgisinin akor içindeki sırası. dav: 16 adımlık davul. hece: [hangi hece, hangi ölçüde]
export const IZ = {
  baslik: { bpm: 56, kok: 0, akor: [[0, 7, 14, 15], [-4, 3, 7, 12], [-5, 2, 7, 10], [-7, 0, 3, 5]], sabit: 0.55, motif: 1 },
  acilis: { bpm: 56, kok: 0, akor: [[0, 7, 14], [0, 7, 15], [-4, 3, 7], [-5, 2, 7]], sabit: 0.3 },
  s0: { bpm: 68, kok: 0, akor: [[0, 7, 14, 15], [-4, 3, 7, 14], [0, 7, 12, 15], [-2, 5, 10, 14]], ost: [0, 2, 1, 3, 2, 1, 3, 2], dav: 'x.........o.....', hece: [[0, 0]] },
  s1: { bpm: 64, kok: -1, akor: [[0, 7, 14, 15], [3, 7, 10, 14], [-4, 3, 7, 12], [-5, 2, 7, 10]], ost: [3, 1, 2, 0, 3, 2, 1, 2], dav: 'x.......o...o...', hece: [[0, 0], [1, 1]], cam: 1 },
  s2: { bpm: 62, kok: -2, akor: [[0, 3, 7, 12], [-2, 2, 5, 10], [-4, 0, 3, 8], [-5, -1, 2, 7]], ost: [0, 1, 2, 1, 3, 2, 1, 2], dav: 'x..x............', hece: [[0, 0], [2, 2]], agit: 1 }, // inen dörtlü bas: ağıtların en eski kalıbı
  s3: { bpm: 72, kok: -3, akor: [[0, 3, 7, 14], [-4, 0, 3, 7], [-5, -2, 2, 7], [-7, -4, 0, 5]], ost: [0, 2, 1, 3, 2, 3, 1, 2], dav: 'x.....x...o.....', hece: [[0, 0], [2, 1], [3, 2]], saat: 1 },
  boss: { bpm: 86, kok: 0, akor: [[0, 3, 7, 12], [0, 3, 8, 12], [-2, 1, 5, 10], [-1, 2, 7, 11]], ost: [0, 3, 1, 3, 2, 3, 1, 3], dav: 'x..o..x...x.o...', tr: '....t.......t..t', sert: 1 },
  son: { bpm: 54, kok: 0, akor: [[0, 3, 7, 14], [-4, 0, 3, 7], [-5, 3, 7, 12], [-7, 0, 3, 7]], sabit: 0.75 }, // her akor annenin dört notasını da taşır; ezgiyi sahnenin kendisi çalar (kelimeSoyle, anne)
};
const EZGI = [69, 77, 76, 74]; // La Fa Mi Re

export function calgi(S, ad, m, t, sure, g, { atak = 0.01, birak = 0.2, kes = 0, yan = 0.3, pan = 0 } = {}) {
  const b = S.tampon(ad); if (!b) return; const c = S.c, s = c.createBufferSource(), k = c.createGain(), hz = Math.pow(2, (m - KOK[ad]) / 12) * (0.72 + 0.28 * S.tz), son = Math.min(sure, b.duration / hz - 0.02); s.buffer = b; s.playbackRate.value = hz;
  atak = Math.min(atak, son * 0.45); birak = Math.min(birak, son * 0.5); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + atak); k.gain.setValueAtTime(g, t + son - birak); k.gain.linearRampToValueAtTime(0, t + son); let u = s;
  if (kes) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kes; f.Q.value = 0.5; u.connect(f); u = f; } u.connect(k); u = k; if (pan) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); u.connect(p); u = p; } u.connect(S.muB); if (yan) { const y = c.createGain(); y.gain.value = yan; u.connect(y); y.connect(S.muY); } s.start(t); s.stop(t + son + 0.05); return k;
}
// Kelimenin tamamı: geride kalan yıllar bitince hızlanır ve normal hızına kavuşur. Zamanlar ana.js'teki harflerle aynı
export const KELIME_T = [0, 2.5, 4.1, 5.4];
export function kelimeSoyle(S, t) { [0, 2, 3, 4].forEach((n, i) => { hece(S, n, t + KELIME_T[i], 0.95, 0.8, i === 3 ? 9 : KELIME_T[i + 1] - KELIME_T[i] - 0.05); calgi(S, '_yayli', EZGI[i] - 12, t + KELIME_T[i], i === 3 ? 6 : (KELIME_T[i + 1] - KELIME_T[i]) * 1.5, 0.4, { atak: 0.5, birak: i === 3 ? 3 : 0.9, kes: 1500, yan: 0.5 }); }); calgi(S, '_cam', 74, t + KELIME_T[3], 5, 0.5, { atak: 0.1, birak: 3, yan: 0.9 }); }
// Annenin sözleri. Sesi yıllara yayıldığı için söz olarak değil ezgi olarak duyulur: [hece, perde, saniye]. Hepsi dört notadan kurulur; soru yukarıda kalır
// 'kayit': Deniz'in cevabı. Aynı notalar, bir oktav aşağıda, yalnız çelloyla
const SOZ = [[[2, 69, 0], [1, 65, 1.1], [2, 64, 2.2]], [[1, 62, 0], [2, 64, 1.5], [2, 65, 3.0], [2, 69, 4.6]], [[1, 65, 0], [2, 69, 1.1]], [[2, 69, 0], [4, 62, 1.3]]], CEVAP = [[57, 0], [53, 1.3], [52, 2.5], [50, 3.6], [53, 5.0]];
export function anne(S, n, t) {
  if (n === 'kayit') { for (const [m, u] of CEVAP) { calgi(S, '_yayli', m, t + u, 3.2, 0.9, { atak: 0.16, birak: 1.6, kes: 2200, yan: 0.5, pan: 0.15 }); calgi(S, '_yayli', m - 12, t + u, 3, 0.34, { atak: 0.5, birak: 1.6, kes: 900, yan: 0.4, pan: -0.15 }); } return; } for (const [h, m, u] of SOZ[n]) { calgi(S, '_yayliU', m, t + u, 4.2, n === 3 ? 0.92 : 0.62, { atak: 0.12, birak: 2.4, kes: n === 3 ? 5200 : 3800, yan: 0.8, pan: -0.1 }); calgi(S, '_yayli', m - 12, t + u, 3.4, 0.26, { atak: 0.5, birak: 1.8, kes: 1400, yan: 0.5, pan: 0.2 }); } }
export const hece = (S, n, t, g, yan = 0.9, sure = 9) => { const m = NOTA[n] + (S.iz?.kok || 0); calgi(S, '_yayliU', m, t, Math.min(sure, 5), g * 0.6, { atak: 0.1, birak: sure < 9 ? 0.3 : 2, kes: 3200, yan }); calgi(S, '_cam', m + 12, t, Math.min(sure, 5), g * 0.4, { atak: 0.02, birak: sure < 9 ? 0.3 : 2, yan }); }; // kelimenin bir hecesi: yaylı ve cam

export function vur(S, a, t) { // a: kaçıncı on altılık
  const z = S.iz, s16 = 60 / z.bpm / 4, L = s16 * 16, i = a % 16, br = Math.floor(a / 16), tur = Math.floor(br / 4), K = z.kok, y = z.sabit ?? S.yog, A = z.akor[br % z.akor.length], C = (...x) => calgi(S, ...x);
  const sus = y < 1.15 && !z.motif && tur % 2 === 1 && br % 4 > 1; // sakin anlarda iki ölçü yalnız pedal kalır
  if (i === 0) {
    if (br % 2 === 0) C('_pedal', 26 + K, t, L * 2 + 2.4, 0.42 + 0.1 * Math.min(1.5, y), { atak: 1, birak: 2.2, yan: 0.1 });
    if (!sus) { const g = 0.30 * (0.55 + 0.22 * Math.min(2, y)); A.forEach((n, j) => C(50 + K + n < 57 ? '_yayli' : '_yayliU', 50 + K + n, t + j * 0.07, L * 1.3, g, { atak: L * 0.3, birak: L * 0.4, kes: 480 + 620 * y, yan: 0.45, pan: (j - 1.5) * 0.3 })); if (y > 0.8 || z.motif) C('_yayli', 38 + K + A[0], t, L * 1.15, 0.34 * clamp(y * 0.7), { atak: L * 0.12, birak: L * 0.3, kes: 420 + 200 * y, yan: 0.2 }); }
    // kelime bir kez bittiyse başlık müziği dördüncü notayı da çalar
    if (z.motif) { const n = br % 4, tam = z.motif === 1 && S.bitti?.(); if (n < 3 || tam) { C('_cam', EZGI[n] + K, t + s16 * 2, L * 1.5, 0.42, { atak: 0.2, birak: L * 0.6, yan: 0.9 }); } }
    if (z.hece && y < 2.35) for (const [n, b] of z.hece) if (br % 8 === b) hece(S, n, t + s16 * 2, y < 1.3 ? 0.62 : 0.4);
    // bakır: yoğunken, ağıtta daha erken
    if (!z.sabit && y > (z.agit ? 1.2 : 1.8) && br % 2 === (z.agit ? 1 : 0)) { const g = 0.34 * clamp(y - 0.85); C('_bakir', 38 + K + (A[0] < -4 ? A[0] + 12 : A[0]), t, L * 1.7, g, { atak: 0.3, birak: 1.2, yan: 0.4, pan: -0.25 }); C('_bakir', 38 + K + A[2], t + 0.12, L * 1.7, g * 0.7, { atak: 0.3, birak: 1.2, yan: 0.4, pan: 0.25 }); }
  }
  // org: çatışma büyüdükçe sekizlikten on altılığa sıklaşır, süzgeci açılır
  const o = z.sabit ? 0 : clamp((y - 0.95) * 1.25), sik = y > 1.75 || z.sert ? 1 : 2;
  if (o > 0.05 && i % sik === 0) { const n = A[z.ost[Math.floor(a / sik) % 8]], v = i % 8 === 0 ? 1.25 : i % 4 === 0 ? 1.05 : 0.8, ust = tur % 2 && i > 7 ? 12 : 0; if (!z.cam || sik === 1) C('_org', 62 + K + n + ust, t, 3.2, 0.24 * o * v, { atak: 0.004, birak: 1.2, kes: 800 + 900 * y, yan: 0.25, pan: Math.sin(a * 0.37) * 0.35 }); if (z.cam && i % 4 === 0) C('_cam', 74 + K + n, t, s16 * 12, 0.30 * o, { atak: 0.02, birak: s16 * 8, yan: 0.9, pan: Math.sin(a * 0.8) * 0.5 }); }
  if (z.saat && y > 0.7 && i % 4 === 0) S.davul('_saat', t, i % 8 === 0 ? 0.8 : 0.5, 0.35);
  if (z.sabit) return; const g = clamp(y - 0.65);
  if (y > 1.2) { const d = z.dav[i]; if (d !== '.') S.davul('_dom', t, (d === 'x' ? 0.62 : 0.4) * g, 0.4); if (y > 2 && i === 14 && br % 2) S.davul('_dom', t, 0.3 * g, 0.4); if ((z.tr && z.tr[i] === 't') || (!z.tr && y > 1.9 && i === 8 && br % 2)) S.davul('_trampet', t, 0.42 * g, 0.4); if ((y > 1.7 || z.sert) && i % 4 === 2) S.davul('_zilA', t, (z.sert ? 0.5 : 0.34) * g, 0.3); if (br % 8 === 7 && i > 11) S.davul(i % 2 ? '_dom' : '_trampet', t, 0.24 + (i - 12) * 0.08, 0.3); }
  else if (y > 0.75 && br % 2 === 0 && (i === 0 || i === 3)) S.davul('_kalp', t, i ? 0.4 : 0.6, 0.2); // uzakta bir kalp
}
