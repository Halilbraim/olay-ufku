// Yönetmen: dört sektörün görünümü ve olay akışı. Akış bir üreteçtir; her yield "şu kadar saniye bekle" demektir.
import { G } from './g.js';
import { kaya, suru, sinek, yol, mizrak, diken, kale, nisanci, tasiyici, enkaz, kapi, sandik, halkalar } from './dusman.js';
import { bossBaslat } from './boss.js';
import { rnd, rndi, pick, isaret, clamp, v3 } from './yardimci.js';

export const BOLUMLER = [
  { ad: 'DEMİR KUŞAK', alt: 'Yörüngeden kopmuş bir dünyanın enkazı', iz: 's0', kaya: ['#8a7460', '#2b2522'], kenar: '#c98a4e', sis: '#120c0a', isik: ['#ffd9a8', 3.1], dolgu: ['#3f6d86', 0.7], sisR: ['#5a3a24', '#2f5560'], golge: [0.97, 0.98, 1.06], parlak: [1.05, 1.0, 0.94], kivilcim: [5, 2.3, 0.8], cevre: 0.85,
    gok: { c0: '#070608', c1: '#1d3a40', c2: '#b0683a', c3: '#ffd9a0', tohum: [3.1, 7.7, 1.2], eksen: [0.35, 1, 0.25], yogun: 0.85, toz: 1.0, delik: [0.34, 0.27, -1], uzak: 92, egim: 0.2, yatis: -0.42, diskS: '#fff0d0', diskK: '#ff7a28', disk: 1.1, isikYon: [-0.75, 0.55, 0.5], gez: { yon: [-0.62, 0.12, -1], r: 0.235, tip: 1, a: '#6b4a34', b: '#d8b48a', c: '#8fc0d8' } } },
  { ad: 'BUZ MEZARLIĞI', alt: 'Kuyruklu yıldızların donup kaldığı yer', iz: 's1', buz: 1, kaya: ['#9cc4d8', '#27465c'], kenar: '#8fd4ff', sis: '#060d14', isik: ['#d8ecff', 2.9], dolgu: ['#2f8f86', 0.8], sisR: ['#1f4f66', '#4a7f8f'], golge: [0.93, 1.0, 1.1], parlak: [0.98, 1.01, 1.04], kivilcim: [1.6, 3.4, 5], cevre: 1,
    gok: { c0: '#04080c', c1: '#0f3a4a', c2: '#3f9a9a', c3: '#d8fff0', tohum: [11.3, 2.4, 8.8], eksen: [-0.5, 1, 0.1], yogun: 0.9, toz: 0.9, delik: [-0.24, 0.29, -1], uzak: 58, egim: 0.17, yatis: 0.34, diskS: '#fff4e0', diskK: '#ff8a40', disk: 1.05, isikYon: [0.7, 0.6, 0.55], gez: { yon: [0.62, -0.10, -1], r: 0.30, tip: 2, a: '#8fb8c8', b: '#2f5a70', c: '#a8ecff' } } },
  { ad: 'YANAN FİLO', alt: 'Buraya kadar gelebilen son donanma', iz: 's2', kaya: ['#6e4a44', '#1d1214'], kenar: '#ff6a3c', sis: '#120506', isik: ['#ffb890', 3.0], dolgu: ['#7a2440', 0.9], sisR: ['#6e2014', '#7a3a1c'], golge: [1.03, 0.95, 0.99], parlak: [1.06, 0.98, 0.9], kivilcim: [6, 2, 0.6], cevre: 0.95,
    gok: { c0: '#080304', c1: '#4a0f14', c2: '#b8341a', c3: '#ffb45a', tohum: [5.9, 14.2, 3.3], eksen: [0.2, 1, -0.4], yogun: 1.0, toz: 1.15, delik: [0.16, 0.34, -1], uzak: 36, egim: 0.15, yatis: -0.26, diskS: '#fff2d8', diskK: '#ff7020', disk: 1.0, isikYon: [-0.6, 0.35, 0.6], gez: { yon: [-0.78, -0.16, -1], r: 0.33, tip: 3, a: '#3a2020', b: '#120a0c', c: '#ff6a20' } } },
  { ad: 'OLAY UFKU', alt: 'Buradan sonra yalnız ileri var', iz: 's3', kaya: ['#57504a', '#15120f'], kenar: '#ffc88a', sis: '#060403', isik: ['#ffe2b8', 3.3], dolgu: ['#40405c', 0.6], sisR: ['#4a3420', '#2c2834'], golge: [0.98, 0.98, 1.03], parlak: [1.04, 1.0, 0.95], kivilcim: [5, 3, 1.2], cevre: 0.9,
    gok: { c0: '#030303', c1: '#17130f', c2: '#4a3828', c3: '#ffe0b0', tohum: [21.7, 6.1, 9.4], eksen: [0.1, 1, 0.1], yogun: 0.6, toz: 1.0, delik: [0, 0.23, -1], uzak: 22, egim: 0.12, yatis: -0.2, diskS: '#fff6e6', diskK: '#ff8a34', disk: 0.85, isikYon: [-0.35, 0.7, 0.62], gez: null } },
];

const say = () => G.hedefler.reduce((a, h) => a + (h.tur === 'dusman' && !h.olu), 0);
function* temiz(en = 14, az = 2.5) { yield az; let t = az; while (say() > 0 && t < en) { yield 0.35; t += 0.35; } yield 0.6; }

function* yagmur(sn, ara, bs, cinsler = ['tas']) { let t = 0; while (t < sn) { kaya({ b: pick(bs), cins: pick(cinsler), hz: G.hiz * rnd(0.85, 1.25) }); const d = ara * rnd(0.5, 1.4); t += d; yield d; } }

function* sektor0(Y) {
  Y.kaya = 0.9; Y.boylar = [1.3, 1.5, 2.2, 2.6, 3.4]; Y.cins = ['tas', 'tas', 'tas', 'tas', 'kristal'];
  yield 1.0; G.ui.ipucu('hareket'); yield 7; G.ui.ipucu('ates'); sandik({ ganimet: { hurda: 6, enerji: 1 } }); yield 6;
  suru(5, 'kavis', { at: 0.1 }); yield 4; suru(5, 'kavis', { s: -1, at: 0.15 }); yield* temiz(9); G.ui.ipucu('atil');
  Y.kaya = 0.5; Y.boylar = [2.2, 3.4, 4.8, 5.6]; yield 5; G.ui.ipucu('fuze'); suru(8, 'dalga'); yield* temiz(10);
  halkalar(5); yield 6; Y.kaya = 1.3; mizrak({ x: -14 }); yield 1.2; mizrak({ x: 14 }); G.ui.ipucu('zaman'); yield* temiz(15);
  for (let i = 0; i < 6; i++) { diken(); yield 0.6; } yield 3.5; sandik(); G.ui.uyar('GÖKTAŞI FIRTINASI'); G.ses.cal('uyari'); yield 1.2; Y.kaya = 99; yield* yagmur(13, 0.17, [1.3, 1.5, 2.2, 3.4, 5], ['tas', 'tas', 'tas', 'kor', 'kristal']); Y.kaya = 1.6; Y.cins = ['tas', 'tas', 'kor', 'kristal'];
  suru(6, 'kanca'); mizrak({ x: 0 }); yield 5; suru(6, 'sarmal', { sure: 7 }); mizrak({ x: rnd(-18, 18) }); yield* temiz(14); G.ui.ipucu('bomba'); kapi(2, { faz: 0 }); yield 3.5; kapi(3); yield 6; sandik(); kale({ x: 0 }); yield 3; suru(5, 'kavis'); yield* temiz(22);
}
function* sektor1(Y) {
  Y.kaya = 0.8; Y.boylar = [1.5, 2.2, 3.4, 4.8]; Y.cins = ['tas', 'tas', 'tas', 'kristal']; yield 2.5; suru(6, 'dalis'); yield 3; suru(6, 'kanca'); mizrak({}); yield* temiz(12);
  nisanci(); yield 2; mizrak({ x: 12 }); mizrak({ x: -12 }); yield* temiz(16); halkalar(6); Y.kaya = 0.42; yield 8; kapi(4); yield 4; kapi(4, { w: 0.8, R: 10 }); yield 6; sandik(); Y.kaya = 1.1;
  kale({ x: -8 }); suru(6, 'dalga'); yield 5; nisanci(); yield* temiz(22); G.ui.uyar('KUYRUKLU YILDIZ YAĞMURU'); G.ses.cal('uyari'); yield 1; Y.kaya = 99; yield* yagmur(12, 0.15, [1.3, 1.5, 2.2, 3, 4.5], ['tas', 'tas', 'tas', 'tas', 'kristal']); Y.kaya = 1.4;
  for (let i = 0; i < 10; i++) { diken(); if (i % 5 === 4) mizrak({}); yield 0.45; } yield* temiz(13); sandik({ ganimet: { can: 1, hurda: 4 } }); mizrak({ x: 0, elit: true }); suru(8, 'sarmal'); yield* temiz(20); nisanci({ x: -34 }); nisanci({ x: 34 }); yield 2; kale({ x: 6 }); suru(6, 'kavis'); yield* temiz(26);
}
function* sektor2(Y) {
  Y.kaya = 1.7; Y.boylar = [1.3, 2.2, 3.4]; Y.cins = ['tas', 'kor', 'kor', 'kristal']; Y.enkaz = 5.5; yield 2.5; suru(7, 'kanca'); yield 2; suru(7, 'dalis'); yield 3; enkaz({ taret: 1 }); mizrak({}); yield* temiz(12);
  for (let i = 0; i < 3; i++) { enkaz({ taret: 1, x: (i - 1) * 12, y: rnd(-6, 5) }); yield 2.4; } nisanci(); mizrak({ x: 16 }); mizrak({ x: -16 }); yield* temiz(18); halkalar(6); yield 7; sandik(); Y.enkaz = 3.2; G.ui.uyar('ENKAZ KORİDORU'); G.ses.cal('uyari'); yield 9; kapi(3); yield 4; kapi(4, { w: 1 }); yield 5; Y.enkaz = 7;
  tasiyici({ x: 0 }); yield 8; mizrak({}); yield 6; mizrak({}); yield* temiz(36); sandik({ ganimet: { can: 1, enerji: 1 } }); kale({ x: -10 }); kale({ x: 10 }); yield 5; suru(8, 'dalga'); yield* temiz(26); for (let i = 0; i < 12; i++) { diken(); yield 0.32; } mizrak({ elit: true, x: -10 }); mizrak({ elit: true, x: 10 }); yield 3; nisanci(); yield* temiz(24);
}
function* sektor3(Y) {
  Y.kaya = 0.8; Y.boylar = [1.3, 2.2, 3.4, 5]; Y.cins = ['tas', 'tas', 'kor', 'kristal']; Y.enkaz = 11; yield 3; suru(8, 'sarmal'); yield 2; suru(8, 'dalis'); mizrak({}); mizrak({}); yield* temiz(14);
  nisanci({ x: -30 }); nisanci({ x: 30 }); kale({ x: 0 }); yield 5; suru(8, 'kanca'); yield* temiz(24); kapi(4, { w: 1.1 }); yield 3; kapi(4, { w: -1.1 }); yield 3; kapi(3, { w: 0.7 }); yield 6; halkalar(7); yield 8; sandik();
  tasiyici({ x: -14 }); yield 7; kale({ x: 14 }); yield 6; nisanci(); yield* temiz(38); G.ui.uyar('GELGİT KIRILMASI'); G.ses.cal('uyari'); yield 1; Y.kaya = 99; yield* yagmur(14, 0.12, [1.3, 1.5, 2.2, 3.4, 5.4], ['tas', 'tas', 'kor', 'kristal']); Y.kaya = 1.2; sandik({ ganimet: { can: 2 } });
  mizrak({ elit: true, x: -14 }); mizrak({ elit: true, x: 14 }); kale({ elit: true, x: 0 }); yield 4; suru(10, 'sarmal'); yield* temiz(34); for (let i = 0; i < 14; i++) { diken(); yield 0.25; } yield 3; sandik({ ganimet: { can: 1, enerji: 1 } }); yield 3;
}
const SENARYO = [sektor0, sektor1, sektor2, sektor3];
export const SURE = [118, 118, 138, 150]; // yaklaşık süreler, ilerleme çubuğu için

export class Yonetmen {
  basla(i) { this.i = i; this.t = 0; this.bekle = 0; this.kaya = 1; this.kayaT = 1; this.boylar = [1.5, 2.6]; this.cins = ['tas']; this.enkaz = 0; this.enT = 4; this.s = SENARYO[i](this); this.asama = 'yol'; G.ilerleme = 0; }
  guncelle(dt) {
    this.t += dt;
    if (this.asama === 'yol') {
      G.ilerleme = clamp(this.t / SURE[this.i], 0, 0.97); this.bekle -= dt; let n = 0;
      while (this.bekle <= 0 && n++ < 6) { const r = this.s.next(); if (r.done) { this.asama = 'bossOnce'; this.bekle = 3.4; this.kaya = 99; this.enkaz = 0; G.ui.bossUyari(); G.ses.cal('uyari'); G.ses.yogH = 0.3; break; } this.bekle += r.value || 0; }
      if (G.test?.bossaGec) { this.asama = 'bossOnce'; this.bekle = 0.5; this.kaya = 99; this.enkaz = 0; }
      G.ses.yogH = Math.min(2.4, 1.05 + say() * 0.11 + (this.kaya === 99 ? 0.8 : 0) + this.i * 0.12);
    } else if (this.asama === 'bossOnce') { this.bekle -= dt; if (this.bekle <= 0) { this.asama = 'boss'; G.ilerleme = 1; const b = bossBaslat(this.i); G.ses.boss(true); G.ses.yogH = 2.4; G.ui.duyuru(b.ad, b.alt, 'boss'); G.hizHedef = 42; } }
    else if (this.asama === 'boss') { G.boss?.guncelle(dt); if (!G.boss) { this.asama = 'bitti'; this.bekle = 4.6; G.ses.yogH = 0.5; } }
    else if (this.asama === 'bitti') { this.bekle -= dt; for (const e of G.silah.esya) if (e.t > 0.9) e.cek = true; if (this.bekle <= 0 && !G.don.bekleyen) { this.asama = 'son'; G.sektorBitti(); } }
    // sürekli göktaşı ve enkaz akışı
    if (this.asama === 'yol' && this.kaya < 50) { this.kayaT -= dt; if (this.kayaT <= 0) { this.kayaT = this.kaya * rnd(0.6, 1.4) * (G.dongu ? 0.75 : 1); kaya({ b: pick(this.boylar), cins: pick(this.cins) }); } }
    if (this.enkaz > 0) { this.enT -= dt; if (this.enT <= 0) { this.enT = this.enkaz * rnd(0.7, 1.3); enkaz({ taret: Math.random() < 0.45 }); } }
  }
}
