// Rotalar: her koşuyu farklı yapan kısım. Bir tohumdan (seed) koşunun planı çıkar: hangi ayrımda hangi yollar, hangi karşılaşmalar, hangi olaylar.
// Zorluk bütçeyle sabit tutulur: her sektörün toplam düşman canı BUTCE kadardır, yollar bunu paylaştırır. t(s) = karşılaşmanın zor()=1 iken toplam canı.
import * as THREE from 'three';
import { G } from './g.js';
import { hedef, kaya, suru, mizrak, diken, kale, nisanci, tasiyici, enkaz, kapi, sandik, halkalar } from './dusman.js';
import { clamp, damp, rnd, pick, isaret, smooth, tohumlu, v3, TAU, rasgeleYon } from './yardimci.js';
import { karaKutu } from './karakutu.js';

const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), Z = v3(0, 0, 1), BIR = v3(1, 1, 1), M0 = new THREE.Matrix4();
const daire = (r, n = 14, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r]);

export const BUTCE = [2080, 3430, 4500, 4700];   // sektör başına düşman canı (eski sabit senaryoların toplamı)
const ORTAM = [
  { kaya: 0.6, boylar: [1.3, 1.5, 2.2, 2.6, 3.4, 4.8], cins: ['tas', 'tas', 'tas', 'tas', 'kristal'], enkaz: 0 },
  { kaya: 0.58, boylar: [1.5, 2.2, 3.4, 4.8], cins: ['tas', 'tas', 'tas', 'kristal'], enkaz: 0 },
  { kaya: 1.1, boylar: [1.3, 2.2, 3.4], cins: ['tas', 'kor', 'kor', 'kristal'], enkaz: 5.4 },
  { kaya: 0.46, boylar: [1.3, 2.2, 3.4, 5], cins: ['tas', 'tas', 'tas', 'kor', 'kristal'], enkaz: 9 },
];
const FIRTINA = ['GÖKTAŞI FIRTINASI', 'KUYRUKLU YILDIZ YAĞMURU', 'YANAN ENKAZ YAĞMURU', 'GELGİT KIRILMASI'];

export const say = () => G.hedefler.reduce((a, h) => a + (h.tur === 'dusman' && !h.olu && !h.cik), 0);
export function* temiz(en = 14, az = 2.5) { yield az; let t = az; while (say() > 0 && t < en) { yield 0.35; t += 0.35; } yield 0.6; }
function* yagmur(sn, ara, bs, cinsler) { let t = 0; while (t < sn) { kaya({ b: pick(bs), cins: pick(cinsler), hz: G.hiz * rnd(0.85, 1.25) }); const d = ara * rnd(0.5, 1.4); t += d; yield d; } }

// ------------------------------------------------------------------ karşılaşmalar
const S = 26, MZ = 88, EL = 282, D = 30, KL = 330, NS = 105, TS = 1300, EN = 285, DG = 62;
const HAFIF = ['kavis', 'kanca', 'dalga', 'sarmal', 'dalis', 'sekiz', 'makas', 'perde'], sec = (r, a) => a[(r() * a.length) | 0];
const iki = (r, a = HAFIF) => { const x = sec(r, a); let y = sec(r, a); while (y === x) y = sec(r, a); return [x, y]; };
const KARSI = {
  cift: { t: s => (10 + 2 * s) * S, *f(s, r) { const [a, b] = iki(r), y = r() < 0.5 ? 1 : -1; suru(5 + s, a, { s: y, at: 0.15 + s * 0.07 }); yield 3.6; suru(5 + s, b, { s: -y, at: 0.15 + s * 0.07 }); yield* temiz(11); } },
  perde: { t: s => (11 + 2 * s) * S, *f(s, r) { suru(6 + s, 'perde'); yield 4; suru(5 + s, sec(r, ['kavis', 'kanca', 'sekiz'])); yield* temiz(11); } },
  makas: { t: s => (10 + 2 * s) * S, *f(s, r) { suru(10 + 2 * s, 'makas', { ara: 0.3 }); yield* temiz(11, 4); } },
  avci: { t: s => 2 * MZ + (4 + s) * S, *f(s, r) { mizrak({ x: -14 }); yield 1.2; mizrak({ x: 14 }); suru(4 + s, sec(r, HAFIF)); yield* temiz(15); } },
  mayin: { t: s => (5 + 2 * s) * D + (s ? MZ : 0), *f(s, r) { const n = 5 + 2 * s; for (let i = 0; i < n; i++) { diken(); yield 0.62 - s * 0.1; } if (s) mizrak({}); yield* temiz(12, 3.5); } },
  mayinSuru: { t: s => 4 * D + (6 + s) * S, *f(s, r) { suru(6 + s, sec(r, ['dalga', 'sekiz', 'sarmal']), { sure: 7.5 }); for (let i = 0; i < 4; i++) { yield 0.9; diken(); } yield* temiz(12); } },
  sarmal: { t: s => (6 + s) * S + MZ, *f(s, r) { suru(6 + s, 'sarmal', { sure: 7 }); yield 2.5; mizrak({ x: (r() * 2 - 1) * 18 }); yield* temiz(14); } },
  kapilar: { t: s => (5 + (s > 1 ? 2 : 0)) * DG, *f(s, r) { const w = r() < 0.5 ? 1 : -1; kapi(s ? 3 : 2, { w: w * (0.3 + s * 0.2) }); yield 3.6; kapi(s ? 4 : 3, { w: -w * (0.3 + s * 0.22) }); yield 7; } },
  pusu: { en: 1, t: s => NS * (s > 2 ? 2 : 1) + MZ * 2, *f(s, r) { nisanci(); if (s > 2) nisanci(); yield 2; mizrak({ x: 12 }); mizrak({ x: -12 }); yield* temiz(17); } },
  taretler: { en: 1, t: s => EN * (1 + (s > 1)) + S * 5, *f(s, r) { for (let i = 0; i < 1 + (s > 1); i++) { enkaz({ taret: 1, x: (r() * 2 - 1) * 12, y: rnd(-6, 5) }); yield 2.2; } suru(5, sec(r, HAFIF)); yield* temiz(15); } },
  kusatma: { t: s => KL + (4 + s) * S, *f(s, r) { kale({ x: (r() * 2 - 1) * 9 }); yield 3; suru(4 + s, sec(r, HAFIF)); yield* temiz(22); } },
  nisanciHat: { en: 1, t: s => 2 * NS + KL, *f(s, r) { nisanci({ x: -32 }); nisanci({ x: 32 }); yield 2.5; kale({ x: (r() * 2 - 1) * 8 }); yield* temiz(24); } },
  elitler: { en: 1, t: s => EL * (s > 1 ? 2 : 1) + (6 + s) * S, *f(s, r) { if (s > 1) { mizrak({ elit: true, x: -13 }); mizrak({ elit: true, x: 13 }); } else mizrak({ elit: true, x: 0 }); yield 3; suru(6 + s, sec(r, HAFIF)); yield* temiz(23); } },
  ikizKale: { en: 2, t: s => 2 * KL + 7 * S, *f(s, r) { kale({ x: -11 }); kale({ x: 11 }); yield 4.5; suru(7, sec(r, HAFIF)); yield* temiz(26); } },
  tasiyici: { en: 2, t: () => TS + MZ, *f(s, r) { tasiyici({ x: (r() * 2 - 1) * 12 }); yield 8; mizrak({}); yield* temiz(36); } },
};
const DORUK = [['kusatma', 'avci', 'elit0'], ['nisanciHat', 'elitler', 'kusatma'], ['tasiyici', 'ikizKale', 'elitler'], ['kaleElit', 'tasiyici', 'elitler']]; // boss'tan önceki son karşılaşma
KARSI.elit0 = { t: () => EL + 4 * S, *f(s, r) { mizrak({ elit: true, x: 0 }); yield 3; suru(4, sec(r, HAFIF)); yield* temiz(18); } };
KARSI.kaleElit = { t: () => 3.2 * KL + 8 * S, *f(s, r) { kale({ elit: true, x: 0 }); yield 4; suru(8, sec(r, HAFIF)); yield* temiz(28); } };

// ------------------------------------------------------------------ yollar
// sim: kapıda dönen simge (birim çizgiler). ozel: yola özgü sahne, ozelT: onun bütçedeki yeri
export const YOLLAR = {
  damar: { ad: 'Kristal Damarı', odul: 'Bol kristal', soz: 'Kayalar yeşil yeşil parlıyor. Kır ve topla.', teh: 1, renk: [0.75, 1.7, 0.24], hex: '#c5f04a', butce: 0.72, tercih: ['cift', 'makas', 'perde'],
    sim: [[[0, 1], [0.55, 0.25], [0.35, -0.95], [-0.35, -0.95], [-0.55, 0.25], [0, 1]], [[-0.55, 0.25], [0.55, 0.25]], [[-0.18, 0.25], [-0.12, -0.95]], [[0.18, 0.25], [0.12, -0.95]]],
    ortam(Y) { Y.kaya *= 0.72; Y.cins = ['kristal', 'kristal', 'tas', 'tas', 'tas']; }, *ozel(Y, s) { for (const x of [-9, 8, 0]) { kaya({ b: 4.6, cins: 'kristal', p: v3(x + rnd(-2, 2), rnd(-4, 5), -330), v: v3(0, 0, G.hiz * 0.62) }); yield 1.5; } yield 2; } },
  av: { ad: 'Av Sahası', odul: 'Kart yenileme hakkı', soz: 'Seçkin avcılar seni bekliyor.', teh: 3, renk: [3, 0.42, 0.30], hex: '#ff6f61', butce: 1.18, tercih: ['avci', 'pusu', 'elitler', 'elit0'],
    sim: [daire(0.72), [[0, 1.05], [0, 0.42]], [[0, -1.05], [0, -0.42]], [[1.05, 0], [0.42, 0]], [[-1.05, 0], [-0.42, 0]]],
    son(o) { G.don.zar++; G.ui.yaziPatla(o.p, '+1 KART YENİLEME', 'iyi'); G.ses.cal('kart'); } },
  mezarlik: { ad: 'Enkaz Mezarlığı', odul: 'Çok hurda', soz: 'Ölü gemilerin topları hâlâ nöbette.', teh: 2, renk: [2.7, 1.25, 0.25], hex: '#ffb25e', butce: 0.95, tercih: ['taretler', 'mayin', 'mayinSuru'],
    sim: [daire(0.95, 6), daire(0.42, 6), [[-0.95, 0], [-0.42, 0]], [[0.95, 0], [0.42, 0]]],
    ortam(Y) { Y.kaya *= 1.25; Y.enkaz = 4.2; }, ozelT: s => (s ? EN : 190), *ozel(Y, s) { sandik({ x: -8, ganimet: { hurda: 7 } }); enkaz({ taret: s > 0, x: 9 }); yield 1.6; sandik({ x: 6, ganimet: { hurda: 7 } }); yield 1.4; sandik({ x: -2, y: 5, ganimet: { hurda: 6, can: 1 } }); yield 3; } },
  firtina: { ad: 'Fırtına Hattı', odul: 'Bol skor', soz: 'Taş yağıyor. Aralarından süzül.', teh: 2, renk: [0.5, 1.5, 2.9], hex: '#7fdcff', butce: 0.62, tercih: ['cift', 'sarmal', 'mayinSuru'],
    sim: [[[0.9, 0.9], [0.2, 0.2]], [[0.35, 0.95], [-0.45, 0.15]], [[0.95, 0.3], [0.0, -0.65]], daire(0.2, 6, 0.08, 0.08), daire(0.24, 6, -0.62, -0.02), daire(0.28, 6, -0.18, -0.84)],
    *ozel(Y, s) { G.ui.uyar(FIRTINA[s]); G.ses.cal('uyari'); yield 1.2; const k = Y.kaya, h0 = G.ist.hasar; Y.kaya = 99; yield* yagmur(12 + s * 0.5, [0.17, 0.15, 0.17, 0.125][s], [1.3, 1.5, 2.2, 3.4, 5], s === 1 ? ['tas', 'tas', 'tas', 'tas', 'kristal'] : ['tas', 'tas', 'tas', 'kor', 'kristal']); Y.kaya = k; yield 4.5; if (G.ist.hasar === h0 && !G.test) { G.skor += 1500; G.ui.yaziPatla(G.oyuncu.p, 'ÇİZİK YOK +1500', 'iyi'); } }, son(o) { G.skor += 2200; G.ui.yaziPatla(o.p, 'FIRTINA GEÇİLDİ +2200', 'iyi'); } },
  labirent: { ad: 'Işın Labirenti', odul: 'Bomba enerjisi', soz: 'Işınların arasından geç ya da düğümleri vur.', teh: 2, renk: [1.6, 0.6, 3], hex: '#b99bff', butce: 0.86, tercih: ['kapilar', 'cift', 'sarmal'],
    sim: [[[-0.9, 0.9], [0.9, -0.9]], [[0.9, 0.9], [-0.9, -0.9]], daire(0.2, 6, 0.9, 0.9), daire(0.2, 6, -0.9, 0.9), daire(0.2, 6, 0.9, -0.9), daire(0.2, 6, -0.9, -0.9)],
    ortam(Y) { Y.kaya *= 1.3; }, ozelT: s => (5 + s) * DG, *ozel(Y, s, r) { const w = r() < 0.5 ? 1 : -1; halkalar(5 + (s > 1)); yield 4; kapi(2 + (s > 1), { faz: 0, w: 0.4 * w }); yield 3.4; kapi(3 + (s > 0 && s !== 2), { w: -0.7 * w }); yield 7; }, son() { sandik({ ganimet: { enerji: 2 } }); } },
  sessiz: { ad: 'Sessiz Hat', odul: 'Gövde onarımı', soz: 'Telsiz susuyor. Soluklan.', teh: 1, renk: [0.4, 2.2, 1.0], hex: '#6fe8a8', butce: 0.42, tercih: ['cift', 'makas'],
    sim: [daire(0.95), [[-0.5, 0], [0.5, 0]], [[0, -0.5], [0, 0.5]]],
    ortam(Y) { Y.kaya *= 1.5; }, *ozel() { sandik({ x: -6, ganimet: { can: 1 } }); yield 3; halkalar(4); yield 3; sandik({ x: 7, ganimet: { can: 1, hurda: 3 } }); yield 6; } },
  filo: { ad: 'Filo Hattı', odul: 'En çok hurda', soz: 'Ağır zırhlılar yolu tutmuş.', teh: 3, renk: [3.1, 0.9, 0.18], hex: '#ff8a4a', butce: 1.18, tercih: ['kusatma', 'ikizKale', 'tasiyici', 'nisanciHat'],
    sim: [[[-0.8, -0.1], [0, 0.95], [0.8, -0.1]], [[-0.8, -0.5], [0, 0.5], [0.8, -0.5]], [[-0.8, -0.95], [0, 0.05], [0.8, -0.95]]],
    ortam(Y) { Y.kaya *= 1.15; }, son() { sandik({ ganimet: { hurda: 10 } }); } },
  anafor: { ad: 'Gelgit Anaforu', odul: 'Sapanla bomba dolar', soz: 'Küçük bir delik her şeyi çeviriyor. Yakınından geç, içine düşme.', teh: 2, en: 1, renk: [2.6, 1.5, 0.6], hex: '#ffd08a', butce: 0.86, tercih: ['mayin', 'cift', 'pusu'],
    sim: [Array.from({ length: 26 }, (_, i) => { const a = i * 0.52, r = 0.12 + i * 0.034; return [Math.cos(a) * r, Math.sin(a) * r]; })],
    *ozel(Y, s, r) { const x = r() < 0.5 ? 1 : -1; Y.kaya *= 1.2; anafor({ x: x * 7, y: 2 }); yield 9.5; anafor({ x: -x * 6, y: -1 }); yield 10.5; } },
};

// ------------------------------------------------------------------ koşu planı
export class Plan {
  constructor(tohum = (Math.random() * 1e9) | 0) { this.tohum = tohum; this.r = tohumlu(tohum); this.sonYol = []; this.sonKarsi = []; this.yol = []; const r = this.r, o = ['konvoy', 'kuyruklu', 'altin'].sort(() => r() - 0.5), a = r() < 0.5 ? 0 : 1, b = r() < 0.5 ? 2 : 3; this.olay = [0, 1, 2, 3].map(i => (i === a ? 'as1' : i === b ? 'as2' : o.pop())); this.as = { kacti: false, yendi: false }; }
  // ayrımda sunulacak yollar: biri hafif, biri tehlikeli, gerisi arada. Son uçulan yol hemen sunulmaz, son görülenler seyrek gelir
  sun(s, n) {
    const r = this.r, son = this.yol.at(-1), uy = Object.keys(YOLLAR).filter(k => (YOLLAR[k].en || 0) <= s && k !== son), cek = f => { let l = uy.filter(k => f(YOLLAR[k].teh)); const y = l.filter(k => !this.sonYol.includes(k)); if (y.length && r() < 0.7) l = y; const k = l[(r() * l.length) | 0]; uy.splice(uy.indexOf(k), 1); return k; };
    const l = [cek(t => t === 1), cek(t => (n > 2 ? t === 3 : t > 1))]; while (l.length < n) l.push(cek(t => t > 1)); this.sonYol = l; for (let i = l.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l;
  }
  karsi(s, kalan, yol) { // bütçeye sığan, son kullanılmayan, yolun sevdiği karşılaşma
    const r = this.r, l = Object.keys(KARSI).filter(k => (KARSI[k].en || 0) <= s && k !== 'elit0' && k !== 'kaleElit' && KARSI[k].t(s) <= kalan * 1.15 && !this.sonKarsi.slice(-2).includes(k)); if (!l.length) return null;
    const w = l.map(k => (yol?.tercih.includes(k) ? 3.2 : 1) * (this.sonKarsi.includes(k) ? 0.3 : 1) * (0.35 + KARSI[k].t(s) / kalan)); let x = r() * w.reduce((a, b) => a + b, 0), i = 0; while ((x -= w[i]) > 0 && i < l.length - 1) i++; this.sonKarsi.push(l[i]); if (this.sonKarsi.length > 6) this.sonKarsi.shift(); return l[i];
  }
  *oyna(k, s) { const t = G.ist.sure; yield* KARSI[k].f(s, this.r); G.test?.iz?.push(k + Math.round(G.ist.sure - t)); }
}
export function ortamKur(Y, s) { const o = ORTAM[s]; Y.kaya = o.kaya; Y.boylar = o.boylar; Y.cins = o.cins; Y.enkaz = o.enkaz; }

// karşılaşmanın üstüne binen kısa öbekler: her yolda bir ya da iki tane, beklemeden
const ARA = {
  saganak(Y, s) { Y.saganak = { t: 6.5, ara: [0.24, 0.2, 0.3, 0.19][s] }; },
  halka() { halkalar(5); }, isin(Y, s, r) { kapi(s > 1 ? 4 : 3, { w: (r() < 0.5 ? 1 : -1) * (0.3 + s * 0.2) }); },
  sandiklar() { sandik({ x: -9 }); sandik({ x: 8 }); }, mayin(Y, s) { for (let i = 0; i < 3 + s; i++) diken({ p: v3(rnd(-26, 26), rnd(-14, 16), -300 - i * 26) }); },
};
function araKat(Y, s, plan) { const r = plan.r, l = ['saganak', 'saganak', 'halka', 'isin', 'sandiklar', 'mayin'].filter(k => k !== plan.sonAra), k = l[(r() * l.length) | 0]; plan.sonAra = k; ARA[k](Y, s, r); }
// bir yol parçası: ortam + yola özgü sahne + bütçe bitene kadar karşılaşma + ödül
export function* parca(Y, s, plan, ad, butce) {
  const y = YOLLAR[ad]; ortamKur(Y, s); y.ortam?.(Y); let kalan = butce * y.butce; const ozelce = plan.r() < 0.5; let ozel = !!y.ozel; const t0 = Y.t; if (ozel) kalan -= y.ozelT?.(s) || 0;
  if (ozel && ozelce) { yield* y.ozel(Y, s, plan.r); ozel = false; }
  for (let i = 0; i < 4 && kalan > butce * 0.14 && Y.t - t0 < 40; i++) { if (i < 2 && ad !== 'sessiz') araKat(Y, s, plan); const k = plan.karsi(s, kalan, y); if (!k) break; kalan -= KARSI[k].t(s); yield* plan.oyna(k, s); if (i === 0) { sandik(); karaKutu(); } if (ozel) { yield* y.ozel(Y, s, plan.r); ozel = false; } }
  if (ozel) yield* y.ozel(Y, s, plan.r); if (y.son && !G.oyuncu.olu) y.son(G.oyuncu); yield 1.5;
}
export function* doruk(Y, s, plan, butce) { ortamKur(Y, s); Y.kaya *= 1.2; const l = DORUK[s].filter(k => !plan.sonKarsi.slice(-2).includes(k)), k = l[(plan.r() * l.length) | 0]; const kalan = butce - KARSI[k].t(s); if (kalan > butce * 0.3) { const x = plan.karsi(s, kalan, null); if (x) yield* plan.oyna(x, s); } sandik({ ganimet: s > 1 ? { can: 1, enerji: 1 } : { can: 1, hurda: 3 } }); yield* plan.oyna(k, s); }

// ------------------------------------------------------------------ yol ayrımı: uçarken içinden geçilen kapılar
export function* ayrim(Y, s, plan) {
  Y.kaya = 99; Y.enkaz = 0; yield 1.2; const n = G.sinir.x < 9 ? 2 : 3, L = G.test?.yol ? [G.test.yol, ...plan.sun(s, n).filter(k => k !== G.test.yol)].slice(0, n) : plan.sun(s, n);
  const X = G.sinir.x, ara = n === 3 ? Math.min(10.4, X * 0.7) : Math.min(11, X * 1.3), olc = Math.min(0.95, ara / 10.9), d = (G.ayrim = { t: 0, z: -330, hz: 170, odak: -1, secim: null, kapilar: [] }); G.ses.cal('uyariKisa'); G.ui.ipucu('yol');
  L.forEach((k, i) => {
    const y = YOLLAR[k], h = hedef({ tur: 'kontrol', vurulmaz: true, sayilir: false, temas: 0, r: 0, dogum: 0, yol: k, i, ac: 0, p: v3((i - (n - 1) / 2) * ara, 0.4, d.z), ton: y.renk, parla: 0.5,
      guncelle(h, dt) {
        if (i === 0) { d.t += dt; const hd = d.secim ? 95 : d.z < -105 ? 170 : d.z < -26 ? 25 : 60; d.hz = damp(d.hz, hd, d.z < -105 ? 3 : 5, dt); d.z += d.hz * dt; const o = G.oyuncu; if (!d.secim) { let e = 1e9; d.kapilar.forEach((g, j) => { const u = Math.abs(g.p.x - o.p.x); if (u < e) { e = u; d.odak = j; } }); if (d.z >= 0) gecti(d); } }
        h.p.z = d.z; const od = d.odak === i; h.ac = damp(h.ac, d.secim ? (d.secim === k ? 1 : 0) : od ? 1 : 0.35, 6, dt); h.parla = damp(h.parla, d.secim ? (d.secim === k ? 3 : 0.05) : od ? 1.5 : 0.45, 7, dt);
      }, ciz(h) { kapiCiz(h, olc); } });
    d.kapilar.push(h);
  });
  while (!d.secim) yield 0.1; plan.yol.push(d.secim); G.test?.iz?.push('>' + d.secim); return d.secim;
}
function gecti(d) {
  const h = d.kapilar[d.odak], y = YOLLAR[h.yol], o = G.oyuncu; d.secim = h.yol; d.secT = G.rt; G.hizEk = Math.min(46, (G.hizEk || 0) + 34); G.ses.cal('halka', 5); G.ses.cal('atil'); G.sarsinti = Math.max(G.sarsinti, 0.35); G.beyaz = Math.max(G.beyaz || 0, 0.12);
  G.efekt.bulut(h.p, 0, 0, 30, y.renk, 0.6, 4, 13, 1); for (let i = 0; i < 46; i++) { const a = rnd(TAU); G.efekt.kivilcim(_a.set(h.p.x + Math.cos(a) * 4, h.p.y + Math.sin(a) * 4, 0), Math.cos(a) * rnd(-9, 5), Math.sin(a) * rnd(-9, 5), rnd(10, 60), y.renk[0] * 1.5, y.renk[1] * 1.5, y.renk[2] * 1.5, rnd(0.4, 0.9), 0.07, 0.05, 1.2, 0); }
  G.ui.duyuru(y.ad.toLocaleUpperCase('tr'), y.soz, 'yolad'); G.ui.yolYaz?.(y);
}
function kapiCiz(h, s) {
  const c = G.cizim, t = G.t, f = [0, 0, h.parla, 0], gir = smooth(-330, -260, h.p.z); s *= gir; if (s < 0.01) return; const yon = h.i % 2 ? -1 : 1;
  _q.setFromAxisAngle(Z, yon * t * 0.25); c.ciz('yol_halka', h.p, _q, s, f, h.ton);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + yon * t * 0.25 + TAU / 12; _a.set(h.p.x + Math.cos(a) * 4.0 * s, h.p.y + Math.sin(a) * 4.0 * s, h.p.z); _q2.setFromAxisAngle(Z, a + Math.PI + (0.12 + h.ac * 1.5) * yon); c.ciz('yol_pence', _a, _q2, s, f, h.ton); }
  // simge: ışıktan çizgiler, dikey eksende döner
  const k = 1.9 * s * (0.8 + h.ac * 0.25), ca = Math.cos(t * 1.1 + h.i), sa = Math.sin(t * 1.1 + h.i), g = 0.35 + h.parla * 0.45, w = 0.13 * s, r = h.ton; for (const L of YOLLAR[h.yol].sim) for (let i = 1; i < L.length; i++) { _a.set(h.p.x + L[i - 1][0] * k * ca, h.p.y + L[i - 1][1] * k, h.p.z + L[i - 1][0] * k * sa); _b.set(h.p.x + L[i][0] * k * ca, h.p.y + L[i][1] * k, h.p.z + L[i][0] * k * sa); G.efekt.cizgi(_a, _b, w, r[0] * g, r[1] * g, r[2] * g, 0, 0.9); }
}

// ------------------------------------------------------------------ gelgit anaforu: çevresinde kayalar dönen küçük bir delik
// Kayalar Kepler hızıyla döner: ω = √(GM/r³). Gemi yakınından geçerse çekimi hıza çevirir (sapan manevrası).
export function anafor(k = {}) {
  const M = v3(k.x || 0, k.y || 0, -330), GM = 2.6 * 11 ** 3, n = v3(rnd(-0.5, 0.5), 1, rnd(-0.6, 0.6)).normalize(), e1 = v3(1, 0, 0).cross(n).normalize(), e2 = v3().crossVectors(n, e1), K = []; let hz = 130, sapan = false;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, R = rnd(8.5, 15); K.push({ R, h: kaya({ b: pick([1.3, 1.5, 1.9, 2.4]), cins: i % 4 === 0 ? 'kristal' : 'tas', p: v3().copy(M).addScaledVector(e1, Math.cos(a) * R).addScaledVector(e2, Math.sin(a) * R), v: v3(0, 0, hz) }) }); }
  const h = hedef({ tur: 'kontrol', vurulmaz: true, sayilir: false, temas: 0, r: 6, dogum: 0, p: M,
    guncelle(h, dt) {
      hz = damp(hz, M.z < -150 ? 130 : 31, 2.2, dt); M.z += hz * dt; const f = smooth(-330, -230, M.z), o = G.oyuncu; G.anafor = { p: M, f, R: 3.1 };
      for (const q of K) { const h = q.h; if (h.olu || h.firlat > G.t - 0.7) continue; _a.copy(h.p).sub(M); const u = _a.length(), w = Math.sqrt(GM / q.R ** 3) * 0.55; _b.crossVectors(n, _a).multiplyScalar(w); _b.addScaledVector(_a, ((q.R - u) / u) * 1.8).addScaledVector(n, -_a.dot(n) * 1.5); _b.z += hz; h.v.lerp(_b, 1 - Math.exp(-6 * dt)); }
      for (const m of G.mermiler) { _a.copy(M).sub(m.p); const u = _a.length(); if (u < 24) m.v.addScaledVector(_a.multiplyScalar(1 / u), 120 * dt); } for (const d of G.fizik.enkaz) if (d.p.distanceToSquared(M) < 500) G.fizik.cek(d, M, 22, dt, 0.5);
      if (o.olu) return; _a.set(M.x - o.p.x, M.y - o.p.y, 0); const u = _a.length() || 0.1, yk = clamp(1 - Math.abs(M.z) / 34); if (yk > 0) { o.dis.addScaledVector(_a.multiplyScalar(1 / u), (48 * yk * dt) / (1 + (u / 8) ** 2)); G.sarsinti = Math.max(G.sarsinti, 0.28 * yk * clamp(1 - u / 16)); }
      if (Math.abs(M.z) < 3 && u < 3.1) o.hasar(24, _c.copy(M), 'anafor'); if (M.z > 0 && !sapan) { sapan = true; if (u > 3.1 && u < 9.5) { G.hizEk = 46; o.kutle = Math.min(1, o.kutle + 0.34); G.skor += 400; G.ui.yaziPatla(o.p, 'SAPAN MANEVRASI +400', 'enerji'); G.ses.cal('halka', 4); } } if (M.z > 14) { h.sil = true; G.anafor = null; }
    },
    ciz() { // toplanma diski: içi hızlı, dışı yavaş dönen ışık halkaları
      const f = G.anafor?.f || 0; if (f < 0.02) return; for (let j = 0; j < 4; j++) { const R = 3.7 + j * 1.15, N = 20, w = Math.sqrt(GM / R ** 3) * 0.35 * G.t, g = f * (1.5 - j * 0.28); for (let i = 0; i < N; i++) { const a = (i / N) * TAU + w, b = a + (TAU / N) * 0.8, p = 0.55 + 0.45 * Math.sin(i * 2.4 + j * 1.7); _a.copy(M).addScaledVector(e1, Math.cos(a) * R).addScaledVector(e2, Math.sin(a) * R); _b.copy(M).addScaledVector(e1, Math.cos(b) * R).addScaledVector(e2, Math.sin(b) * R); G.efekt.cizgi(_a, _b, 0.34 - j * 0.04, 2.4 * g * p, (1.25 - j * 0.2) * g * p, (0.55 - j * 0.12) * g * p, 1, 0.8); } }
      if (Math.random() < 0.7) { const a = rnd(TAU), R = rnd(9, 15); _a.copy(e1).multiplyScalar(Math.cos(a) * R).addScaledVector(e2, Math.sin(a) * R); _b.crossVectors(n, _a).multiplyScalar(1.5).addScaledVector(_a, -1.3); G.efekt.kivilcim(_c.copy(M).add(_a), _b.x, _b.y, _b.z + hz, 3, 1.6, 0.6, 0.6, 0.06, 0.05, 0.2, 0); }
    } });
  return h;
}
