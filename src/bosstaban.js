// Bosların ortak tabanı: vurulabilir parçalar, uyarılı ışınlar, üreteç senaryosu, ölüm gösterisi
import * as THREE from 'three';
import { G } from './g.js';
import { hedef, GUC } from './dusman.js';
import { rnd, pick, v3, rasgeleYon, parcaUzaklik2 } from './yardimci.js';

const _a = v3(), _b = v3(), _c = v3(), _d = v3();
export const bossCan = () => (1.45 + G.sektor * 0.78) * (1 + G.dongu * 1.5) * GUC.boss[G.sektor];

export const BOSS_SEVIYE = 4; // yenilen boss kaç tam seviye kazandırır
export class Boss {
  constructor(ad, alt) { this.ad = ad; this.alt = alt; this.p = v3(0, 0, -420); this.q = new THREE.Quaternion(); this.t = 0; this.parca = []; this.bekle = 0; this.isinlar = []; this.olu = false; this.olum = 0; this.kalkan = null; }
  ekle(o) { const h = hedef({ boss: this, agir: true, dogum: 0, kutle: 0.05, temas: 34, skor: 300, xp: 6, ...o, hp: o.hp * bossCan() }); this.parca.push(h); return h; }
  get hp() { let a = 0; for (const h of this.parca) if (!h.olu && !h.yan) a += Math.max(0, h.hp); return a; }
  bitirKur() { this.mhp = this.parca.reduce((a, h) => a + (h.yan ? 0 : h.mhp), 0); }
  // uyarılı ışın: önce ince çizgi, sonra lazer. bas() ve son(f) her kare sorulur
  isin(bas, son, uyari, sure, w, d = 20, renk = [3.6, 0.5, 0.6]) { this.isinlar.push({ bas, son, uyari, sure, w, d, renk, t: 0 }); G.ses.cal('uyari'); }
  isinGuncelle(dt) {
    for (let i = this.isinlar.length - 1; i >= 0; i--) {
      const s = this.isinlar[i]; s.t += dt; const a = s.bas(_a); if (!a || s.t > s.uyari + s.sure) { this.isinlar.splice(i, 1); continue; }
      if (s.t < s.uyari) { const b = s.son(0, _b), f = s.t / s.uyari; G.efekt.cizgi(a, b, 0.12 + f * 0.16, s.renk[0] * (0.3 + f), s.renk[1] * (0.3 + f), s.renk[2] * (0.3 + f), 3); G.efekt.cizgi(a, _c.lerpVectors(a, b, 0.02), s.w * f * 1.4, s.renk[0], s.renk[1], s.renk[2], 0); }
      else { if (!s.acik) { s.acik = true; G.ses.cal('buyukIsin'); } const f = (s.t - s.uyari) / s.sure, b = s.son(f, _b), w = s.w * Math.min(1, (s.t - s.uyari) * 9, (1 - f) * 7); G.efekt.cizgi(a, b, w * 1.9, s.renk[0], s.renk[1], s.renk[2], 1); G.sarsinti = Math.max(G.sarsinti, 0.2); if (parcaUzaklik2(G.oyuncu.p, a, b) < (w + 0.9) ** 2) G.oyuncu.hasar(s.d, _c.copy(G.oyuncu.p).add(_d.set(0, 0, -2)), 'lazer'); if (Math.random() < 0.6) { _c.lerpVectors(a, b, rnd()); G.efekt.kivilcim(_c, rnd(-12, 12), rnd(-12, 12), rnd(10, 40), s.renk[0], s.renk[1], s.renk[2], 0.5, 0.09, 0.04, 1); } }
    }
  }
  guncelle(dt) {
    this.t += dt;
    if (this.olu) { this.olumGuncelle(dt); return; }
    this.hareket(dt); this.isinGuncelle(dt); this.bekle -= dt; let n = 0;
    while (this.bekle <= 0 && n++ < 8) { const r = this.s.next(); if (r.done) { this.s = this.senaryo(); break; } this.bekle += r.value || 0; }
    if (!G.oyuncu.olu && this.bitti()) this.yikil();
  }
  yikil() { this.olu = true; this.olum = 0; this.isinlar.length = 0; G.ui.duyuruSil(); G.oyuncu.dokunulmaz = 9; G.yavas = 1.4; G.beyaz = 0.5; G.silah.mermiSil(G.oyuncu.p, 999, true); for (const h of G.hedefler) if (!h.olu && !h.boss && h.tur !== 'halka') { h.xp = 0; if (h.b) { h.b = Math.min(h.b, 1.6); h.cins = 'tas'; } G.silah.oldur(h); } G.ses.cal('bossOlum'); G.ses.boss(false); G.skor += 15000 * (G.sektor + 1); G.oyuncu.dokunulmaz = 9; }
  olumGuncelle(dt) {
    this.olum += dt; this.hareket(dt * 0.3); if (Math.random() < dt * 16) { rasgeleYon(_b).multiplyScalar(this.boy || 14); _a.copy(this.p).add(_b); _a.z += 6; G.efekt.patlama(_a, rnd(1.6, 4), pick([[7, 2.4, 0.5], [6, 1.2, 0.8], [5, 4, 2]])); G.ses.cal('patlaBuyuk', 0, _a); G.sarsinti = Math.min(1.1, G.sarsinti + 0.2); }
    if (this.olum > 3.0 && !this.bitis) { this.bitis = true; for (let i = 0; i < 9; i++) { rasgeleYon(_b).multiplyScalar((this.boy || 14) * 0.7); G.efekt.patlama(_a.copy(this.p).add(_b), rnd(5, 9), [8, 3, 0.8]); } G.efekt.bulut(this.p, 0, 0, 0, [5, 3.5, 2], 1.4, 10, 130, 1); G.efekt.bulut(this.p, 0, 0, 0, [3, 2, 1.2], 1.0, 10, 70, 4); G.hat.sok(this.p, 2); this.dagil?.(); G.fizik.patlama(this.p, 90, 160); G.fizik.kirinti(['hurda1', 'hurda2', 'hurda3', 'hurda4'], this.p, 70, 9, { sic: 1.6, guc: 34 }); G.beyaz = 1; G.sarsinti = 1.5; G.yavas = 0.7; G.ses.cal('patlaDev'); for (let i = 0; i < 26 + G.sektor * 8; i++) G.silah.dusur('hurda', this.p, 9); const sv = G.don.kalanSeviye(BOSS_SEVIYE); G.silah.odul(this.p, BOSS_SEVIYE, 9); G.ui.duyuru(this.ad + ' YOK EDİLDİ', sv ? `+${sv} seviye` : 'Son seviyedesin', 'iyi'); G.silah.dusur('can', this.p, 5); for (const e of G.silah.esya) if (e.t < 0.1) e.cek = true; for (const h of this.parca) h.sil = true; G.boss = null; }
  }
  ciz() {}
}
