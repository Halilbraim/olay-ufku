// Silahlar: plazma, kilitli füze, dron, bıçak, lazer, şimşek, tekillik bombası, düşman mermileri, eşyalar
import * as THREE from 'three';
import { G } from './g.js';
import { clamp, damp, rnd, rndi, v3, TAU, rasgeleYon, parcaUzaklik2, rasgeleQuat, lerp } from './yardimci.js';
import { itme } from './fizik.js';

const METAL = ['hurda1', 'hurda2', 'hurda3', 'hurda4'], _i = v3(), _a = v3(), _b = v3(), _c = v3(), _d = v3(), _q = new THREE.Quaternion(), Z = v3(0, 0, -1), Y = v3(0, 1, 0);
const PLAZMA = [0.45, 1.75, 2.7], KRIT = [3.4, 2.1, 0.55], FUZE = [3.2, 1.7, 0.5];
export const ESYA = { oz: { r: [1.7, 3.1, 0.4], s: 1.0 }, xp: { r: [0.95, 1.9, 0.28], s: 0.42 }, hurda: { r: [2.4, 1.35, 0.25], s: 0.5 }, can: { r: [0.35, 2.4, 1.0], s: 0.85 }, enerji: { r: [1.7, 0.7, 2.6], s: 0.85 } };

export class Silah {
  constructor() { this.sifirla(); this.dq = new THREE.Quaternion(); }
  sifirla() {
    this.mermi = []; this.fuze = []; this.kilit = []; this.sira = []; this.esya = []; this.sarj = G.don?.S.kilit || 4; this.atis = 0; this.kilitBekle = 0; this.kilitle = false; this.tekillik = null; this.dronlar = []; this.lazerT = 0; this.lazerA = 0; this.meteorT = 0; this.bicakA = 0; this.sayac = 0; this.oldurSay = 0; this.kuasarT = 0; G.mermiler.length = 0;
  }

  // boss ve mini boss ödülü: toplamı n tam seviye eden iri kristaller. Önce saçılır, sonra sırayla gemiye akarlar
  odul(p, n, r = 4) { const k = 6 + n * 2, xp = G.don.seviyeXp(n) / k; for (let i = 0; i < k; i++) { rasgeleYon(_a).multiplyScalar(r * 0.6 + rnd(0.2, 1)); this.esya.push({ tip: 'oz', n: xp, p: p.clone().add(_a), v: _a.clone().multiplyScalar(rnd(3, 6)), t: 0, gec: 0.7 + i * 0.08, q: rasgeleQuat(), w: rnd(1, 4), cek: true }); } }
  // --------------------------------------------------------------- hasar
  vur(h, d, nokta, o = {}) { // o: krit, alan, sessiz, tur
    if (h.olu || h.dogum > 0.35 || h.kapali) { if (h.kapali && nokta && !o.sessiz) { G.efekt.carpma(nokta, [1.2, 1.4, 1.8], 2, 9); if (Math.random() < 0.3) G.ses.cal('sek', 0, nokta); } return 0; }
    let z = h.zirh || 0; if (o.tur === 'fuze' || o.tur === 'patlama' || o.krit) z *= 0.35; d *= 1 - z;
    h.hp -= d; h.fx[0] = Math.max(h.fx[0], h.boss ? 0.42 : Math.min(0.85, 1.7 / h.r)); h.fx[1] = clamp(1 - h.hp / h.mhp); h.vurulma = G.t; G.ist.verilen += d;
    if (!o.sessiz) { const y = nokta || h.p; if (o.krit) G.ses.cal('krit', 0, y); else G.ses.cal(z > 0.3 ? 'sek' : 'isabet', 0, y); }
    G.ui.sayi(nokta || h.p, d, o.krit); if (h.vuruldu) h.vuruldu(h, d);
    if (h.hp <= 0) this.oldur(h, o); return d;
  }
  oldur(h, o = {}) {
    if (h.olu) return; h.olu = true;
    if (h.sayilir !== false) {
      G.kombo++; G.komboSure = 4; G.enKombo = Math.max(G.enKombo, G.kombo); const k = this.carpan(); G.skor += Math.round((h.skor || 10) * k); G.oldurme++; this.oldurSay++;
      const S = G.don.S; if (S.nano && this.oldurSay % S.nano === 0) G.oyuncu.onar(4);
      G.oyuncu.kutle = Math.min(1, G.oyuncu.kutle + (h.kutle ?? 0.012) * S.kutle);
      if (h.mhp > 90 && h.skor >= 100) G.ui.yaziPatla(h.p, '+' + Math.round(h.skor * k));
    }
    for (let i = 0; i < (h.xp || 0); i++) this.dusur('xp', h.p, h.r); if (h.ganimet) for (const [t, n] of Object.entries(h.ganimet)) for (let i = 0; i < n; i++) this.dusur(t, h.p, h.r);
    if (h.oldu) h.oldu(h, o);
  }
  carpan() { return 1 + Math.min(4, Math.floor(G.kombo / 10) * 0.5); }
  alan(p, r, d, o = {}) { // küresel hasar
    for (const h of G.hedefler) { if (h.olu || h === o.haric || h.vurulmaz) continue; const u = h.p.distanceTo(p) - h.r; if (u < r) this.vur(h, d * (u < 0 ? 1 : 1 - (u / r) * 0.6), null, { sessiz: true, tur: 'patlama', ...o }); }
  }
  dalga(p, r, d) { G.efekt.patlama(p, 5, [1.4, 3.2, 5]); G.efekt.bulut(p, 0, 0, 0, [1, 3, 5], 0.8, 4, r, 1); G.hat.sok(p, 0.9); G.fizik.patlama(p, r, 60); this.alan(p, r, d); this.mermiSil(p, r); G.sarsinti = Math.min(1.3, G.sarsinti + 0.7); G.ses.cal('patlaBuyuk'); }
  mermiSil(p, r, kristal = false) { for (const m of G.mermiler) if (!m.olu && m.p.distanceToSquared(p) < r * r) { m.olu = true; G.efekt.bulut(m.p, 0, 0, 0, [m.c[0] * 0.5, m.c[1] * 0.5, m.c[2] * 0.5], 0.25, 0.4, 1.6, 0); if (kristal) this.dusur('xp', m.p, 0.2); } }
  yakin(p, r, haric, kosul) { let e = null, u = r * r; for (const h of G.hedefler) { if (h.olu || h.vurulmaz || h.kapali || h === haric || haric?.has?.(h) || h.dogum > 0.2 || h.p.z > 6) continue; if (kosul && !kosul(h)) continue; const d = h.p.distanceToSquared(p) * (h.tur === 'kaya' ? 2.6 : 1); if (d < u) { u = d; e = h; } } return e; }

  isabet(h, p, d, krit, yon = null) { // plazma vuruşunun yan etkileri. yon: merminin yönü, vurduğu cismi iter ve döndürür
    const S = G.don.S; if (yon && h.m) { itme(h, p, _i.copy(yon).multiplyScalar(Math.min(40, d * 0.42))); h.firlat = G.t; } this.vur(h, d, p, { krit }); G.efekt.carpma(p, krit ? KRIT : PLAZMA, krit ? 8 : 4);
    if (S.patla && Math.random() < 0.5) { const r = 3 + S.patla * 1.3; this.alan(p, r, d * (0.22 + 0.12 * S.patla), { haric: h }); G.efekt.bulut(p, 0, 0, 0, [1.4, 1.9, 2.6], 0.25, 0.6, r * 0.9, 1); }
    if (S.zincir && Math.random() < S.zincir) this.sicra(h, p, d * 0.7, S.zincirN);
    if (S.supernova && krit && (this.nova || 0) < G.t) { this.nova = G.t + 0.16; G.efekt.patlama(p, 1.8, [4, 2.6, 5]); this.alan(p, 11, d * 1.3, { haric: h, krit: false }); G.hat.sok(p, 0.25); G.ses.cal('patla', 0, p); }
  }
  sicra(h, p, d, n) { const g = new Set([h]); let a = p.clone(); for (let i = 0; i < n; i++) { const y = this.yakin(a, 30, g); if (!y) break; g.add(y); G.efekt.simsek(a, y.p); this.vur(y, d, y.p, { sessiz: i > 0, tur: 'simsek' }); a = y.p.clone(); } if (g.size > 1) G.ses.cal('simsek', 0, h.p); }

  // --------------------------------------------------------------- ateş
  at(dt, basili) {
    const S = G.don.S, o = G.oyuncu; this.atis -= dt; if (!basili || o.olu) { this.kuasarT = Math.max(0, this.kuasarT - dt * 5); return; }
    if (S.kuasar) return this.kuasar(dt, S, o);
    if (this.atis > 0) return; this.atis = Math.max(this.atis + 1 / S.hiz, 0); this.sayac++;
    const uc = o.gemi.uc, n = Math.min(uc.length, S.namlu);
    // nişan altında hedef varsa hıza göre öne nişan al: p + v·t
    const H = 270, hd = G.nisanHedef; _d.copy(G.nisan); if (hd && !hd.olu) { const t = hd.p.distanceTo(o.p) / H; _d.copy(hd.p).addScaledVector(hd.hiz || hd.v, t); }
    for (let i = 0; i < n; i++) {
      o.uc(i, _a); _b.copy(_d).sub(_a).normalize(); const krit = Math.random() < S.krit;
      const y = rnd(0.0035), a = rnd(TAU); _b.x += Math.cos(a) * y; _b.y += Math.sin(a) * y;
      this.mermi.push({ p: _a.clone(), v: _b.clone().multiplyScalar(H), d: S.dmg * (n > 4 ? 0.88 : 1) * (krit ? S.kritX : 1), del: S.delme, krit, o: 1.5, g: null });
      G.efekt.bulut(_a, 0, 0, -10, krit ? KRIT : [0.5, 1.7, 2.6], 0.07, 0.35, 0.9, 0);
    }
    o.geri = 1; o.iskelet.ates(); o.isik.intensity = 26; G.ses.cal('plazma'); G.ist.atis += n;
  }
  kuasar(dt, S, o) { // sürekli ışın evrimi
    this.kuasarT = Math.min(1, this.kuasarT + dt * 4); const uc = o.gemi.uc, bas = o.dunyaya([0, -0.15, -3.4], v3()); _b.copy(G.nisan).sub(bas).normalize(); const son = bas.clone().addScaledVector(_b, 260);
    const w = (0.55 + 0.12 * S.namlu) * this.kuasarT * (1 + Math.sin(G.rt * 60) * 0.07); G.efekt.cizgi(bas, son, w * 1.7, 0.7, 1.5, 2.6, 1); G.efekt.cizgi(bas, son, w * 0.5, 3.5, 3.6, 4, 0);
    for (let i = 0; i < 2; i++) { o.uc(i, _a); G.efekt.cizgi(_a, bas, 0.16, 0.8, 1.9, 3, 2); } o.iskelet.isi = Math.min(1, o.iskelet.isi + dt * 0.5); o.isik.intensity = 34; G.ses.kuasar = 1; G.sarsinti = Math.max(G.sarsinti, 0.12);
    this.atis -= dt; const vurAn = this.atis <= 0; if (vurAn) this.atis = 0.075; if (!vurAn) return;
    const dps = S.dmg * S.hiz * S.namlu * 1.25; for (const h of [...G.hedefler]) { if (h.olu || h.vurulmaz || h.dogum > 0.3) continue; const r = h.r + w + 0.7; if (parcaUzaklik2(h.p, bas, son) < r * r) { const k = Math.random() < S.krit; _c.copy(_b).multiplyScalar(bas.distanceTo(h.p)).add(bas); this.isabet(h, _c.clone(), dps * 0.075 * (k ? S.kritX : 1), k, _d.copy(_b)); } }
  }

  // kilitlenme: sağ tuş basılıyken nişanı üzerinden geçirdiğin her hedef işaretlenir
  kilitGuncelle(dt, basili) {
    const S = G.don.S; this.sarj = Math.min(S.kilit, this.sarj + S.fuzeDol * dt); this.kilitBekle -= dt; this.kilit = this.kilit.filter(k => !k.h.olu && k.h.p.z < 4);
    if (basili && !G.oyuncu.olu) {
      this.kilitle = true;
      if (this.kilitBekle <= 0 && this.kilit.length < Math.floor(this.sarj)) {
        let e = null, u = 0.17; for (const h of G.hedefler) { if (h.olu || h.vurulmaz || h.dogum > 0.2 || h.p.z > -6) continue; const n = this.kilit.reduce((a, k) => a + (k.h === h), 0); if (n >= Math.max(1, Math.ceil(h.hp / S.fuzeD))) continue; const s = G.ekrana(h.p, _a); if (s.z > 1) continue; const d = Math.hypot((s.x - G.fare.x) * G.oran, s.y - G.fare.y) + n * 0.03; if (d < u + G.ekranBoyu(h)) { if (d < u || !e) { u = Math.min(u, d); e = h; } } }
        if (e) { this.kilit.push({ h: e, t: G.rt }); this.kilitBekle = 0.06; G.ses.cal('kilit', this.kilit.length); } else this.kilitBekle = 0.02;
      }
    } else if (this.kilitle) { this.kilitle = false; if (this.kilit.length) { this.sira.push(...this.kilit.map((k, i) => ({ h: k.h, t: i * 0.045, i }))); this.sarj = Math.max(0, this.sarj - this.kilit.length); this.kilit = []; } }
    for (let i = this.sira.length - 1; i >= 0; i--) { const s = this.sira[i]; s.t -= dt; if (s.t <= 0) { this.sira.splice(i, 1); this.fuzeAt(s.h, s.i); } }
  }
  fuzeAt(h, i = 0, kay = null) {
    const o = G.oyuncu, S = G.don.S; o.dunyaya([i % 2 ? 1.3 : -1.3, -0.5, 0.4], _a); if (kay) _a.copy(kay); const a = (i % 2 ? 1 : -1) * rnd(0.5, 1.2);
    this.fuze.push({ p: _a.clone(), v: v3(a * 26 + o.v.x * 0.4, rnd(-14, 18), -26), h, d: S.fuzeD, r: S.fuzeR, t: 0, q: new THREE.Quaternion(), iz: G.efekt.izAc([1.5, 0.75, 0.22], 0.2, 0.5), son: h ? h.p.clone() : v3(rnd(-20, 20), rnd(-10, 10), -140) }); G.ses.cal('fuze');
  }

  tekillikAt() {
    const o = G.oyuncu; if (o.kutle < 1 || this.tekillik || o.olu) return false; o.kutle = 0; const B = G.don.S.kutleB; _a.copy(G.nisan).sub(o.p).normalize(); const u = clamp(G.nisan.distanceTo(o.p), 45, 80);
    this.tekillik = { p: o.p.clone(), hedef: o.p.clone().addScaledVector(_a, u), t: 0, R: 34 * B, B }; G.ses.cal('tekillikAt'); G.ist.tekillik = (G.ist.tekillik || 0) + 1; return true;
  }
  tekillikGuncelle(dt) {
    const k = this.tekillik; G.hat.u.uMercek.value.w = 0; G.cizim.bukum.f = 0; if (!k) { const A = G.anafor; if (A && A.f > 0.02 && A.p.z < 6) { const s = G.ekrana(A.p, _a), d = Math.max(4, A.p.distanceTo(G.kamera.position)); if (s.z < 1) G.hat.u.uMercek.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5, (A.R * A.f) / (d * Math.tan((G.kamera.fov * Math.PI) / 360) * 2), A.f * clamp((6 - A.p.z) / 8)); } return; } k.t += dt; const T = 3.1;
    if (k.t < 0.45) { k.p.lerpVectors(G.oyuncu.p, k.hedef, 1 - Math.pow(1 - k.t / 0.45, 2)); G.efekt.top(k.p, 0.9, [2.5, 1.4, 0.5], 0); return; }
    if (!k.acik) { k.acik = true; G.ses.cal('tekillik', 0, k.p); G.hat.sok(k.p, 0.5); } const f = clamp((k.t - 0.45) / 0.5) * (k.t > T - 0.35 ? clamp((T - k.t) / 0.35) : 1);
    const s = G.ekrana(k.p, _a); const d = k.p.distanceTo(G.kamera.position); G.hat.u.uMercek.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5, (5.2 * k.B * f) / (d * Math.tan((G.kamera.fov * Math.PI) / 360) * 2), f); G.sarsinti = Math.max(G.sarsinti, 0.3 * f);
    Object.assign(G.cizim.bukum, { f, R: 13 * k.B }); G.cizim.bukum.p.copy(k.p); for (const d of G.fizik.enkaz) G.fizik.cek(d, k.p, k.R * 1.2, dt); for (const e of this.esya) if (!e.cek) G.fizik.cek(e, k.p, k.R * 0.9, dt, 0.5);
    for (const h of G.hedefler) { if (h.olu || h.vurulmaz) continue; _b.copy(k.p).sub(h.p); const u = _b.length(); if (u > k.R + h.r) continue; if (!h.boss && !h.agir) { if (h.kinematik) { h.kinematik = h.sabit = false; h.serbest = 1; h.v = (h.hiz || v3()).clone(); h.av = rasgeleYon(v3()).multiplyScalar(4); } if (h.v) { G.fizik.cek(h, k.p, k.R + h.r, dt); if (!h.serbest) h.p.addScaledVector(h.v, dt * 0.7); } h.firlat = G.t; } h._tk = (h._tk || 0) + dt; if (h._tk > 0.12) { h._tk = 0; this.vur(h, (h.boss ? 13 : 20) * G.don.S.genel * k.B, null, { sessiz: true, tur: 'patlama' }); } }
    for (const m of G.mermiler) { _b.copy(k.p).sub(m.p); const u = _b.length(); if (u < k.R * 1.3) { m.v.addScaledVector(_b.normalize(), 260 * dt); if (u < 4) m.olu = true; } }
    if (Math.random() < 0.8) { rasgeleYon(_b).multiplyScalar(rnd(8, k.R * 0.6)); _c.copy(k.p).add(_b); _b.cross(Y).normalize().multiplyScalar(20).addScaledVector(_d.copy(k.p).sub(_c), 2.2); G.efekt.kivilcim(_c, _b.x, _b.y, _b.z, 4, 2.2, 0.8, 0.45, 0.08, 0.06, 0.4, 0); }
    if (k.t > T) { this.tekillik = null; G.hat.u.uMercek.value.w = 0; G.efekt.patlama(k.p, 9 * k.B, [4, 3, 6]); G.efekt.bulut(k.p, 0, 0, 0, [2, 3, 6], 0.9, 6, 60, 1); G.hat.sok(k.p, 1.2); G.fizik.patlama(k.p, k.R * 1.5, 130); this.alan(k.p, k.R * 1.15, 260 * G.don.S.genel * k.B, {}); this.mermiSil(k.p, 80); G.ses.cal('patlaDev'); G.sarsinti = 1.2; G.donma = 0.08; G.beyaz = 0.35; }
  }

  // --------------------------------------------------------------- düşman mermisi
  dusmanAt(p, yon, hiz, o = {}) { if (G.mermiler.length > 620) return null; const m = { p: p.clone(), v: yon.clone().normalize().multiplyScalar(hiz), r: o.r || 0.62, c: o.c || [3.2, 0.35, 0.75], d: o.d || 11, o: o.o || 9, faz: rnd(TAU), gudum: o.gudum || 0, ivme: o.ivme || 0, olu: false }; G.mermiler.push(m); return m; }
  nisanla(p, sapma = 0, onde = 0) { _d.copy(G.oyuncu.p).addScaledVector(G.oyuncu.v, onde).sub(p); if (sapma) { const L = _d.length(); _d.x += rnd(-1, 1) * sapma * L; _d.y += rnd(-1, 1) * sapma * L; } return _d.normalize(); }

  dusur(tip, p, r = 1) { if (this.esya.length > 480) return; rasgeleYon(_a).multiplyScalar(r * 0.6 + rnd(0.2, 1)); this.esya.push({ tip, p: p.clone().add(_a), v: _a.clone().multiplyScalar(rnd(3, 6)), t: 0, q: rasgeleQuat(), w: rnd(1, 4), cek: false }); }
  kirinti(p, n, b, v, ton = null, tur = 'metal') { G.fizik.kirinti(tur === 'metal' ? METAL : tur, p, n, b, { v, ton, sic: tur === 'kristal' ? 0 : 0.8 }); }

  // --------------------------------------------------------------- her kare
  guncelle(dt, dtO) {
    const S = G.don.S, o = G.oyuncu, H = G.hedefler, E = G.efekt;
    // plazma
    for (let i = this.mermi.length - 1; i >= 0; i--) {
      const m = this.mermi[i]; m.o -= dt; if (m.o <= 0 || m.p.z < -330) { this.mermi[i] = this.mermi[this.mermi.length - 1]; this.mermi.pop(); continue; }
      _a.copy(m.p); m.p.addScaledVector(m.v, dt); let en = null, enT = 2;
      for (const h of H) { if (h.olu || h.vurulmaz || h === m.g || h.p.z - h.r > _a.z + 1 || h.p.z + h.r < m.p.z - 1) continue; const r = h.r * (h.isabetK || 1) + 0.42; if (Math.abs(h.p.x - m.p.x) > r + 6 || Math.abs(h.p.y - m.p.y) > r + 6) continue; if (parcaUzaklik2(h.p, _a, m.p) < r * r) { const t = -h.p.z; if (!en || t < enT) { en = h; enT = t; } } }
      if (en) { _b.copy(m.v).normalize(); const t = clamp(_c.copy(en.p).sub(_a).dot(_b) - en.r * 0.8, 0, 9); _c.copy(_a).addScaledVector(_b, t); G.ist.isabet++; this.isabet(en, _c.clone(), m.d, m.krit, _d.copy(_b)); m.g = en; if (m.del-- <= 0) { this.mermi[i] = this.mermi[this.mermi.length - 1]; this.mermi.pop(); continue; } m.d *= 0.85; }
      _b.copy(m.p).addScaledVector(m.v, -0.021); const c = m.krit ? KRIT : PLAZMA; E.cizgi(_b, m.p, m.krit ? 0.32 : 0.24, c[0], c[1], c[2], 0);
    }
    // füze: hedefe doğru hızını kademeli çevirir
    for (let i = this.fuze.length - 1; i >= 0; i--) {
      const m = this.fuze[i]; m.t += dt; if (m.h && m.h.olu) { m.h = this.yakin(m.p, 70); } if (m.h) m.son.copy(m.h.p);
      const hz = Math.min(170, 45 + m.t * 190), dn = clamp(m.t * 9, 0, 14); _a.copy(m.son).sub(m.p); const u = _a.length(); _a.normalize().multiplyScalar(hz); if (m.t > 0.12) m.v.lerp(_a, 1 - Math.exp(-dn * dt)); m.p.addScaledVector(m.v, dt); E.izEkle(m.iz, m.p);
      m.q.setFromUnitVectors(Z, _b.copy(m.v).normalize()); G.cizim.ciz('fuze', m.p, m.q, 1.1, undefined, null); _c.copy(m.p).addScaledVector(_b, -1.5); E.cizgi(m.p, _c, 0.3, 3, 1.4, 0.4, 0);
      if (u < (m.h ? m.h.r : 0) + 2 + hz * dt || m.t > 3.2) { E.izBirak(m.iz); E.patlama(m.p, 1.25 + (m.r - 5) * 0.15, [5, 2.2, 0.6]); G.fizik.patlama(m.p, m.r * 1.9, 15); if (m.h && !m.h.olu) this.vur(m.h, m.d, m.p, { tur: 'fuze' }); this.alan(m.p, m.r, m.d * 0.45, { haric: m.h }); G.ses.cal('patla', 0, m.p); G.sarsinti = Math.min(0.8, G.sarsinti + 0.06); this.fuze.splice(i, 1); }
    }
    if (S.meteor && !o.olu) { this.meteorT += dt; if (this.meteorT > 3 && H.some(h => !h.olu && h.p.z < -10)) { this.meteorT = 0; const n = Math.min(8, 4 + G.don.sv('fuze')); for (let i = 0; i < n; i++) { const h = this.yakin(_a.set(rnd(-30, 30), rnd(-15, 15), -70), 150); if (h) this.fuzeAt(h, i, v3(rnd(-26, 26), 24 + rnd(6), rnd(-6, 8))); } } }
    // dronlar
    while (this.dronlar.length < S.dron) this.dronlar.push({ p: o.p.clone(), t: rnd(0.5) });
    if (!o.olu) this.dronlar.forEach((d, i) => {
      const a = G.rt * 1.1 + (i / S.dron) * TAU; _a.set(Math.cos(a) * 5.4, Math.sin(a) * 2.6 + 1.2, 1 + Math.sin(a) * 1.5).add(o.p); d.p.x = damp(d.p.x, _a.x, 9, dtO); d.p.y = damp(d.p.y, _a.y, 9, dtO); d.p.z = damp(d.p.z, _a.z, 9, dtO); d.t -= dt;
      const h = d.h && !d.h.olu && d.h.p.z < -4 ? d.h : (d.h = this.yakin(d.p, 130)); _b.copy(h ? h.p : G.nisan).sub(d.p).normalize(); this.dq.setFromUnitVectors(Z, _b); G.cizim.ciz('dron', d.p, this.dq, 1, undefined, S.firtina ? [0.8, 1.2, 3.6] : o.ton);
      if (h && d.t <= 0) { if (S.firtina) { d.t = 0.5; if (h.p.distanceTo(d.p) < 110) { E.simsek(d.p, h.p, [0.7, 1, 3.6], 0.2); this.vur(h, S.dmg * 1.6, h.p, { tur: 'simsek' }); this.sicra(h, h.p, S.dmg, 2); } } else { d.t = 0.46; const v = h.p.clone().addScaledVector(h.hiz || h.v, h.p.distanceTo(d.p) / 230).sub(d.p).normalize().multiplyScalar(230); this.mermi.push({ p: d.p.clone(), v, d: S.dmg * 0.62, del: 0, krit: false, o: 1, g: null }); G.ses.cal('dron'); } }
    });
    // yörünge bıçakları
    if (S.bicak && !o.olu) { this.bicakA += dtO * 3.3; for (let i = 0; i < S.bicak; i++) { const a = this.bicakA + (i / S.bicak) * TAU; _a.set(Math.cos(a) * 6.3, Math.sin(a) * 4.2, Math.sin(a * 2) * 2 - 1.5).add(o.p); E.top(_a, 0.62, [0.9, 1.2, 3.8], a); this.mermiSil(_a, 1.9); for (const h of H) if (!h.olu && !h.vurulmaz && (h._bc || 0) < G.t && h.p.distanceTo(_a) < h.r + 1.3) { h._bc = G.t + 0.22; this.vur(h, S.dmg * 2.6, _a, {}); E.carpma(_a, [2, 2, 6], 7); } } }
    // avcı lazer
    if (S.lazer && !o.olu) { this.lazerT -= dt; if (this.lazerT <= 0) { this.lazerH = this.yakin(o.p, 150); if (this.lazerH) { this.lazerA = 0.55; this.lazerT = 2.5 - S.lazer * 0.3; G.ses.cal('lazer'); } else this.lazerT = 0.2; } if (this.lazerA > 0) { this.lazerA -= dt; if (this.lazerH?.olu) this.lazerH = this.yakin(this.lazerH.p, 40); const h = this.lazerH; if (h) { o.dunyaya([0, 0.9, 0.5], _a); E.cizgi(_a, h.p, 0.5, 0.4, 2.8, 1.3, 1); this.lazerV = (this.lazerV || 0) - dt; if (this.lazerV <= 0) { this.lazerV = 0.08; this.vur(h, S.dmg * (0.55 + 0.35 * S.lazer), h.p, { sessiz: true }); E.carpma(h.p, [0.8, 4, 2], 4); } } } }
    this.tekillikGuncelle(dt);
    // düşman mermileri
    for (let i = G.mermiler.length - 1; i >= 0; i--) {
      const m = G.mermiler[i]; m.o -= dt; if (m.gudum && m.p.z < -8) { _a.copy(o.p).sub(m.p).normalize().multiplyScalar(m.v.length()); m.v.lerp(_a, 1 - Math.exp(-m.gudum * dt)); } if (m.ivme) m.v.multiplyScalar(1 + m.ivme * dt);
      _b.copy(m.p); m.p.addScaledVector(m.v, dt); if (m.olu || m.o <= 0 || m.p.z > 13 || Math.abs(m.p.x) > 130 || Math.abs(m.p.y) > 90) { G.mermiler[i] = G.mermiler[G.mermiler.length - 1]; G.mermiler.pop(); continue; }
      E.top(m.p, m.r, m.c, m.faz);
      if (!o.olu && m.p.z > -6) { _c.copy(o.p); const dx = m.p.x - _c.x, dy = (m.p.y - _c.y) * 1.35, zz = clamp(0, Math.min(_b.z, m.p.z), Math.max(_b.z, m.p.z)) * 0.6, R = m.r * 0.75 + 1.05, d2 = dx * dx + dy * dy + zz * zz;
        if (d2 < R * R) { if (o.atil > 0 && S.hayalet) { m.olu = true; this.dusur('xp', m.p, 0.2); G.ses.cal('topla'); } else if (o.dokunulmaz <= 0) { if (S.ayna && Math.random() < S.ayna) { const h = this.yakin(m.p, 160); m.olu = true; const v = h ? h.p.clone().sub(m.p).normalize() : v3(0, 0, -1); this.mermi.push({ p: m.p.clone(), v: v.multiplyScalar(220), d: 40 * S.genel, del: 1, krit: true, o: 1.4, g: null }); G.ses.cal('sek'); } else { o.hasar(m.d, m.p, 'mermi'); m.olu = true; E.carpma(m.p, m.c, 8); } } }
        else if (d2 < 7.5 && !m.siyir && m.p.z > -1) { m.siyir = true; G.ses.cal('vinlama', 0, m.p); G.skor += 5; G.ist.siyir++; o.kutle = Math.min(1, o.kutle + 0.004 * S.kutle); o.zaman = Math.min(S.zamanMax, o.zaman + 0.05); } }
    }
    // eşyalar
    for (let i = this.esya.length - 1; i >= 0; i--) {
      const e = this.esya[i]; e.t += dt; _a.copy(o.p).sub(e.p); const u = _a.length(), C = S.cekim * (e.tip === 'xp' ? 1 : 1.35);
      if (!o.olu && e.t > (e.gec || 0.25) && (u < C || e.cek)) { e.cek = true; e.v.lerp(_a.normalize().multiplyScalar(48 + e.t * 22), 1 - Math.exp(-9 * dtO)); } else { e.v.multiplyScalar(Math.exp(-2.2 * dt)); e.p.z += Math.min(26, 10 + e.t * 12) * dt; if (Math.abs(e.p.x) > G.sinir.x) e.p.x = damp(e.p.x, Math.sign(e.p.x) * (G.sinir.x - 2), 1.6, dt); if (e.p.y > G.sinir.y1 || e.p.y < G.sinir.y0) e.p.y = damp(e.p.y, clamp(e.p.y, G.sinir.y0 + 1, G.sinir.y1 - 1), 1.6, dt); }
      e.p.addScaledVector(e.v, e.cek ? dtO : dt); if (u < 1.9 && e.cek && e.t > (e.gec || 0)) { this.topla(e); this.esya.splice(i, 1); continue; } if (e.p.z > 12 && e.tip !== 'oz') { this.esya.splice(i, 1); continue; }
      const T = ESYA[e.tip]; _q.setFromAxisAngle(_b.set(0, 1, 0), G.t * e.w); _q.multiply(e.q); G.cizim.ciz('kristal', e.p, _q, T.s * (1 + Math.sin(G.t * 5 + e.w) * 0.08), undefined, T.r);
      if (e.tip === 'can' || e.tip === 'enerji' || e.tip === 'oz') { _b.copy(e.p); _b.y += 2.2; _c.copy(e.p); _c.y -= 2.2; E.cizgi(_b, _c, 0.12, T.r[0], T.r[1], T.r[2], 2, 0.8); }
    }
  }
  topla(e) {
    const o = G.oyuncu; if (e.tip === 'xp' || e.tip === 'oz') { G.ses.cal('topla'); if (G.don.xpEkle(e.n || 1)) G.seviyeAtla(); } else if (e.tip === 'hurda') { const n = G.don.S.kazanc; G.hurda += n; G.ses.cal('hurda'); } else if (e.tip === 'can') { o.onar(22); G.ses.cal('can'); G.ui.yaziPatla(o.p, '+22 GÖVDE', 'iyi'); } else { o.kutle = Math.min(1, o.kutle + 0.34); o.zaman = G.don.S.zamanMax; G.ses.cal('can'); G.ui.yaziPatla(o.p, 'ENERJİ', 'enerji'); }
    G.efekt.bulut(o.p, 0, 0, 0, ESYA[e.tip].r.map(x => x * 0.35), 0.2, 0.8, 2, 0);
  }
}
