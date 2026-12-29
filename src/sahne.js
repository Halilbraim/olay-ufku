// Yönetmen: dört sektörün görünümü ve akışı. Akış bir üreteçtir; her yield "şu kadar saniye bekle" demektir. İçeriği rota.js seçer.
import { G } from './g.js';
import { kaya, suru, enkaz, sandik } from './dusman.js';
import { bossBaslat } from './boss.js';
import { ayrim, parca, doruk, ortamKur, temiz, say, BUTCE } from './rota.js';
import { olay } from './olay.js';
import { rnd, pick, clamp } from './yardimci.js';

export const BOLUMLER = [
  { ad: 'DEMİR KUŞAK', alt: 'Çağrıya cevap için öğütülen dünya', iz: 's0', kaya: ['#8a7460', '#2b2522'], kenar: '#c98a4e', sis: '#120c0a', isik: ['#ffd9a8', 3.1], dolgu: ['#3f6d86', 0.7], sisR: ['#5a3a24', '#2f5560'], golge: [0.97, 0.98, 1.06], parlak: [1.05, 1.0, 0.94], kivilcim: [5, 2.3, 0.8], cevre: 0.85,
    gok: { c0: '#070608', c1: '#1d3a40', c2: '#b0683a', c3: '#ffd9a0', tohum: [3.1, 7.7, 1.2], eksen: [0.35, 1, 0.25], yogun: 0.85, toz: 1.0, delik: [0.34, 0.27, -1], uzak: 92, egim: 0.2, yatis: -0.42, diskS: '#fff0d0', diskK: '#ff7a28', disk: 1.1, isikYon: [-0.75, 0.55, 0.5], gez: { yon: [-0.62, 0.12, -1], r: 0.235, tip: 1, a: '#6b4a34', b: '#d8b48a', c: '#8fc0d8' } } },
  { ad: 'BUZ MEZARLIĞI', alt: 'Kuyruklu yıldızların asılı kaldığı yer', iz: 's1', buz: 1, kaya: ['#9cc4d8', '#27465c'], kenar: '#8fd4ff', sis: '#060d14', isik: ['#d8ecff', 2.9], dolgu: ['#2f8f86', 0.8], sisR: ['#1f4f66', '#4a7f8f'], golge: [0.93, 1.0, 1.1], parlak: [0.98, 1.01, 1.04], kivilcim: [1.6, 3.4, 5], cevre: 1,
    gok: { c0: '#04080c', c1: '#0f3a4a', c2: '#3f9a9a', c3: '#d8fff0', tohum: [11.3, 2.4, 8.8], eksen: [-0.5, 1, 0.1], yogun: 0.9, toz: 0.9, delik: [-0.24, 0.29, -1], uzak: 58, egim: 0.17, yatis: 0.34, diskS: '#fff4e0', diskK: '#ff8a40', disk: 1.05, isikYon: [0.7, 0.6, 0.55], gez: { yon: [0.62, -0.10, -1], r: 0.30, tip: 2, a: '#8fb8c8', b: '#2f5a70', c: '#a8ecff' } } },
  { ad: 'YANAN FİLO', alt: 'Yarım bir kelimeye gelen sekiz bin kişi', iz: 's2', kaya: ['#6e4a44', '#1d1214'], kenar: '#ff6a3c', sis: '#120506', isik: ['#ffb890', 3.0], dolgu: ['#7a2440', 0.9], sisR: ['#6e2014', '#7a3a1c'], golge: [1.03, 0.95, 0.99], parlak: [1.06, 0.98, 0.9], kivilcim: [6, 2, 0.6], cevre: 0.95,
    gok: { c0: '#080304', c1: '#4a0f14', c2: '#b8341a', c3: '#ffb45a', tohum: [5.9, 14.2, 3.3], eksen: [0.2, 1, -0.4], yogun: 1.0, toz: 1.15, delik: [0.16, 0.34, -1], uzak: 36, egim: 0.15, yatis: -0.26, diskS: '#fff2d8', diskK: '#ff7020', disk: 1.0, isikYon: [-0.6, 0.35, 0.6], gez: { yon: [-0.78, -0.16, -1], r: 0.33, tip: 3, a: '#3a2020', b: '#120a0c', c: '#ff6a20' } } },
  { ad: 'OLAY UFKU', alt: 'Kelimenin bittiği yer', iz: 's3', kaya: ['#57504a', '#15120f'], kenar: '#ffc88a', sis: '#060403', isik: ['#ffe2b8', 3.3], dolgu: ['#40405c', 0.6], sisR: ['#4a3420', '#2c2834'], golge: [0.98, 0.98, 1.03], parlak: [1.04, 1.0, 0.95], kivilcim: [5, 3, 1.2], cevre: 0.9,
    gok: { c0: '#030303', c1: '#17130f', c2: '#4a3828', c3: '#ffe0b0', tohum: [21.7, 6.1, 9.4], eksen: [0.1, 1, 0.1], yogun: 0.6, toz: 1.0, delik: [0, 0.23, -1], uzak: 22, egim: 0.12, yatis: -0.2, diskS: '#fff6e6', diskK: '#ff8a34', disk: 0.85, isikYon: [-0.35, 0.7, 0.62], gez: null } },
];

// Her sektör: giriş, yol ayrımı, seçilen yol, sürpriz olay, ikinci ayrım, ikinci yol, doruk, boss.
// bolum(a, b, sn): bu parçada ilerleme çubuğu a'dan b'ye yaklaşık sn saniyede gider (düşman gücü de ilerlemeye bağlıdır).
const PAY = { a: 0.31, b: 0.36, doruk: 0.17 }; // sektör bütçesinin paylaşımı; kalanı giriş ve olay
function* giris(Y, s, plan) {
  ortamKur(Y, s); if (s) { yield 2.5; yield* plan.oyna(s > 1 ? 'cift' : plan.r() < 0.5 ? 'cift' : 'makas', s); return; }
  Y.boylar = [1.3, 1.5, 2.2, 2.6, 3.4]; const yeni = G.kayit.kosu < 3, sec = () => (yeni ? 'kavis' : ['kavis', 'kanca', 'dalga', 'dalis'][(plan.r() * 4) | 0]); yield 1.0; G.ui.ipucu('hareket'); yield yeni ? 6 : 3.5; G.ui.ipucu('ates'); sandik({ ganimet: { hurda: 6, enerji: 1 } }); yield yeni ? 5 : 3;
  suru(5, sec(), { s: 1, at: 0.1 }); yield 4; suru(5, sec(), { s: -1, at: 0.15 }); yield* temiz(9); G.ui.ipucu('atil');
}
function* akis(Y) {
  const s = Y.i, plan = G.plan, B = BUTCE[s];
  Y.bolum(0, 0.14, s ? 14 : 22); yield* giris(Y, s, plan);
  Y.bolum(0.14, 0.2, 7); const a = yield* ayrim(Y, s, plan); yield 1.4; G.ayrim = null; Y.ipucu('fuze', 4); Y.bolum(0.2, 0.48, 38 + s * 3); yield* parca(Y, s, plan, a, B * PAY.a);
  Y.ipucu('zaman', 6); Y.bolum(0.48, 0.64, 24); yield* olay(Y, s, plan);
  Y.bolum(0.64, 0.68, 7); const b = yield* ayrim(Y, s, plan); yield 1.4; G.ayrim = null; Y.ipucu('bomba', 4); Y.bolum(0.68, 0.87, 40 + s * 3); yield* parca(Y, s, plan, b, B * PAY.b);
  G.ui.yolYaz(null); Y.bolum(0.87, 0.97, 22); yield* doruk(Y, s, plan, B * PAY.doruk);
}

export class Yonetmen {
  basla(i) { this.i = i; this.t = 0; this.bekle = 0; this.kaya = 1; this.kayaT = 1; this.boylar = [1.5, 2.6]; this.cins = ['tas']; this.enkaz = 0; this.enT = 4; this.ip = this.saganak = null; G.ui.yolYaz(null); this.bolum(0, 0.14, 20); this.s = akis(this); this.asama = 'yol'; G.ilerleme = 0; }
  bolum(a, b, sn) { this.b = { a, b, sn, t: this.t }; }
  ipucu(k, sn) { if (!this.i) this.ip = [this.t + sn, k]; }
  guncelle(dt) {
    this.t += dt;
    if (this.asama === 'yol') {
      const b = this.b; G.ilerleme = Math.max(G.ilerleme, b.a + (b.b - b.a) * clamp((this.t - b.t) / b.sn)); if (this.ip && this.t > this.ip[0]) { G.ui.ipucu(this.ip[1]); this.ip = null; } this.bekle -= dt; let n = 0;
      while (this.bekle <= 0 && n++ < 6) { const r = this.s.next(); if (r.done) { this.asama = 'bossOnce'; this.bekle = 3.4; this.kaya = 99; this.enkaz = 0; G.ui.bossUyari(); G.ses.cal('uyari'); G.ses.yogH = 0.3; G.hikaye.olay('boss' + this.i); break; } this.bekle += r.value || 0; }
      if (G.test?.bossaGec) { this.asama = 'bossOnce'; this.bekle = 0.5; this.kaya = 99; this.enkaz = 0; }
      G.ses.yogH = Math.min(2.4, 1.05 + say() * 0.11 + (this.kaya === 99 ? 0.8 : 0) + this.i * 0.12);
    } else if (this.asama === 'bossOnce') { this.bekle -= dt; if (this.bekle <= 0) { this.asama = 'boss'; G.ilerleme = 1; const b = bossBaslat(this.i); G.ses.boss(true); G.ses.yogH = 2.4; G.ui.duyuru(b.ad, b.alt, 'boss'); G.hizHedef = 42; G.hikaye.sonra(11, () => G.boss && !G.boss.olu && G.hikaye.olay('orta' + this.i)); } }
    else if (this.asama === 'boss') { G.boss?.guncelle(dt); if (!G.boss) { this.asama = 'bitti'; this.bekle = G.hikaye.acik ? 6.4 : 4.6; G.ses.yogH = 0.5; G.hikaye.olay('son' + this.i); } }
    else if (this.asama === 'bitti') { this.bekle -= dt; for (const e of G.silah.esya) if (e.t > 0.9) e.cek = true; if (this.bekle <= 0 && !G.don.bekleyen) { this.asama = 'son'; G.sektorBitti(); } }
    // sürekli göktaşı ve enkaz akışı
    if (this.asama === 'yol' && this.kaya < 50) { this.kayaT -= dt; if (this.kayaT <= 0) { const y = this.saganak; this.kayaT = Math.min(this.kaya, y ? y.ara : 99) * rnd(0.6, 1.4) * (G.dongu ? 0.75 : 1); if (y && (y.t -= this.kayaT) <= 0) this.saganak = null; kaya({ b: pick(this.boylar), cins: pick(this.cins) }); } }
    if (this.enkaz > 0) { this.enT -= dt; if (this.enT <= 0) { this.enT = this.enkaz * rnd(0.7, 1.3); enkaz({ taret: Math.random() < 0.45 }); } }
  }
}
