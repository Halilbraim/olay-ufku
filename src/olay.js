// Sürpriz olaylar: her sektörde bir tane, koşudan koşuya yeri değişir. Kızıl As iki kez çıkar: ilkinde kaçar, ikincisinde sonuna kadar dövüşür.
import * as THREE from 'three';
import { G } from './g.js';
import { hedef, kaya, suru, mizrak, bak, zor, KRY } from './dusman.js';
import { Iskelet } from './iskelet.js';
import { renk } from './goruntu/gok.js';
import { temiz, ortamKur } from './rota.js';
import { clamp, damp, rnd, pick, isaret, lerp, smooth, v3, TAU, rasgeleYon } from './yardimci.js';

// istenen renk için kaya tonu: her bölümün taşı ve ışığı başka renkte, onu geri böler
const tas = (r, g, b) => { const c = renk(G.bolum.kaya[0]); return [r / c.x, g / c.y, b / c.z]; };
const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), X = v3(1, 0, 0), Y1 = v3(0, 1, 0), Z = v3(0, 0, 1);

// ------------------------------------------------------------------ kayıp konvoy: saldırganlar bitene kadar dayanan yük gemileri
function* konvoy(Y, s) {
  Y.kaya = 2.6; Y.enkaz = 0; G.hikaye.olay('konvoy'); const M = [], avci = [];
  for (let i = 0; i < 3; i++) M.push(mekik([-15.5, 15, -4][i] * Math.min(1, G.sinir.x / 12), [1, 3.5, 11.5][i], -34 - i * 8, i, avci)); yield 2.6;
  avci.push(...suru(5 + s, pick(['kavis', 'sekiz', 'kanca']), { at: 0.15 })); yield 3.4; avci.push(...suru(5 + s, pick(['dalga', 'makas', 'sarmal']), { at: 0.15 })); if (s) avci.push(mizrak({})); yield* temiz(16);
  const sag = M.filter(m => !m.bitti); if (sag.length) { G.hikaye.olay(sag.length === 3 ? 'konvoyTam' : 'konvoyAz'); sag.forEach((m, i) => { for (const [t, n] of [[['can', 'enerji', 'hurda'][i % 3], i % 3 === 2 ? 5 : 1], ['xp', 3], ['hurda', 1]]) for (let k = 0; k < n; k++) { G.silah.dusur(t, m.p, 2); } m.git = true; }); for (const e of G.silah.esya) e.cek = true; G.skor += 500 * sag.length; G.ses.cal('kart'); } else G.hikaye.olay('konvoyYok');
  yield 3.2;
}
function mekik(x, y, z, i, avci) {
  return hedef({ tur: 'dost', ad: 'mekik', vurulmaz: true, sayilir: false, temas: 0, r: 0.1, s: 1.25, dogum: 0, ton: [0.6, 1.5, 1.9], p: v3(x * 1.25, y + 2, 16.5 - i * 0.4), v: v3(0, 0, -55), can: 100, f: rnd(TAU),
    guncelle(h, dt) {
      if (h.bitti) return; _a.set(x + Math.sin(h.t * 0.5 + h.f) * 1.2, y + Math.sin(h.t * 0.7 + h.f) * 0.8, z); if (h.git) _a.z = -900; _a.sub(h.p).multiplyScalar(0.9).clampLength(0, h.git ? 150 : 44); const vx = h.v.x; h.v.lerp(_a, 1 - Math.exp(-(h.git ? 1.2 : 2.4) * dt)); h.p.addScaledVector(h.v, dt); _q2.setFromEuler(new THREE.Euler(h.v.y * 0.01, -h.v.x * 0.02, clamp((vx - h.v.x) * 2 - h.v.x * 0.05, -0.4, 0.4))); h.q.slerp(_q2, 1 - Math.exp(-3 * dt)); if (h.p.z < -420) { h.sil = true; return; }
      const L = avci.filter(a => !a.olu && !a.sil && !a.cik && a.p.z > -190); if (L.length && !h.git) { h.can -= L.length * dt * 0.95; h.at = (h.at || 0) - dt; if (h.at <= 0) { h.at = rnd(0.35, 0.9); const a = pick(L); G.efekt.cizgi(a.p, _b.copy(h.p).add(rasgeleYon(_c).multiplyScalar(1.4)), 0.26, 3.2, 0.5, 0.9, 1, 0.9); G.efekt.carpma(_b, [4, 1.2, 0.8], 5, 12); h.fx[0] = 0.4; } }
      h.fx[1] = clamp(1 - h.can / 100); if (h.fx[1] > 0.4 && Math.random() < dt * 12) G.efekt.bulut(_b.copy(h.p).add(_c.set(rnd(-1, 1), 0.6, 2)), 0, 1, 9, [0.1, 0.09, 0.09], 1.1, 0.5, 2, 3);
      if (h.can <= 0) { h.bitti = h.sil = true; G.efekt.patlama(h.p, 3.4, [6, 2.2, 0.6]); G.fizik.dagit('mekik', h.p, h.q, h.s, { v: h.v, guc: 13, sic: 1, isi: 1, omur: 1.5 }); G.ses.cal('patlaBuyuk', 0, h.p); if (avci.some(a => !a.olu && !a.sil)) G.hikaye.olay('konvoyKayip', { omur: 2 }); }
      const g = 0.8 + (h.git ? 1.2 : 0); for (const [mx, my] of [[0.42, 0.38], [-0.42, 0.38], [0.42, -0.26], [-0.42, -0.26]]) { _b.set(mx, my, 4.0).multiplyScalar(h.s).applyQuaternion(h.q).add(h.p); _c.set(mx, my, 4.0 + 1.7 * g * rnd(0.9, 1.1)).multiplyScalar(h.s).applyQuaternion(h.q).add(h.p); G.efekt.cizgi(_b, _c, 0.30, 0.9 * g, 0.75 * g, 0.4 * g, 1, 0.7); }
    }, ciz(h, s) { G.cizim.ciz('mekik', h.p, h.q, s, h.fx, h.ton); _a.set(0, 1.2, -2).multiplyScalar(s).applyQuaternion(h.q).add(h.p); _q.copy(h.q).multiply(_q2.setFromAxisAngle(Y1, G.t * 1.6 + h.f)); G.cizim.ciz('mekik_canak', _a, _q, s, h.fx, h.ton); } });
}

// ------------------------------------------------------------------ dev kuyruklu yıldız: ekranı boydan boya geçer, ardında kristal bırakır
function* kuyruklu(Y, s) {
  Y.kaya = 3; Y.enkaz = 0; G.ui.uyar('DEV KUYRUKLU YILDIZ'); G.hikaye.olay('kuyruklu'); G.ses.cal('uyari'); yield 1.4; const y = isaret(), A = v3(-215 * y, 96, -300), B = v3(105 * y, -44, -4), T = 9, yon = v3().copy(B).sub(A).normalize(), w = rasgeleYon(v3()).multiplyScalar(0.25), e1 = v3(0, 1, 0).cross(yon).normalize(), e2 = v3().crossVectors(yon, e1);
  hedef({ tur: 'kontrol', vurulmaz: true, sayilir: false, temas: 0, r: 30, dogum: 0, p: A.clone(), v: v3(),
    guncelle(h, dt) {
      const u = (h.u = h.t / T); h.p.lerpVectors(A, B, u); h.v.copy(B).sub(A).multiplyScalar(1 / T); _q.setFromAxisAngle(_a.copy(w).normalize(), dt * 0.25); h.q.premultiply(_q); if (u >= 1.16) h.sil = true; if (u >= 1) return; /* çekirdek ekrandan çıktı, kuyruğu solarak ardından gelir */ const yk = clamp(1 - h.p.distanceTo(G.oyuncu.p) / 130); G.sarsinti = Math.max(G.sarsinti, yk * 0.75); h.gur = (h.gur || 0) - dt; if (h.gur <= 0) { h.gur = 0.55; G.ses.cal('kayaGecis', 0, h.p); }
      if (Math.random() < dt * 22) { rasgeleYon(_a).multiplyScalar(rnd(4, 11)); _b.copy(h.p).add(_a); G.efekt.bulut(_b, h.v.x * 0.35 + _a.x * 0.4, h.v.y * 0.35 + _a.y * 0.4, h.v.z * 0.35, [0.07, 0.19, 0.27], rnd(1.2, 2.2), 6, rnd(12, 20), 0); }
      if (dt > 0) for (let i = 0; i < 3; i++) { rasgeleYon(_a).multiplyScalar(12); _b.copy(h.p).add(_a); G.efekt.kivilcim(_b, h.v.x * 0.4 + _a.x, h.v.y * 0.4 + _a.y, h.v.z * 0.4, 1.2, 2.8, 3.6, rnd(0.8, 1.8), 0.13, 0.05, 0.4, 0); }
      h.dok = (h.dok || 0) - dt; if (h.dok <= 0 && h.p.z > -260 && u < 0.92) { h.dok = 0.34; _b.copy(h.p).addScaledVector(rasgeleYon(_a), 9); const tk = (4 + rnd(6)) / 1, vz = clamp(-_b.z / tk, 16, 60); kaya({ b: pick([1.3, 1.5, 2.2]), cins: Math.random() < 0.45 ? 'kristal' : 'tas', p: _b.clone(), v: v3((rnd(-G.sinir.x, G.sinir.x) - _b.x) * (vz / Math.max(20, -_b.z)), (rnd(-6, 7) - _b.y) * (vz / Math.max(20, -_b.z)), vz) }); }
    }, ciz(h) { kuyrukCiz(h, yon, e1, e2); } });
  yield T + 0.5; for (let i = 0; i < 6; i++) G.silah.dusur('xp', _a.set(rnd(-12, 12), rnd(-5, 6), -60 - i * 5), 3); if (Math.random() < 0.6) suru(5 + s, 'sekiz'); yield* temiz(10);
}

// çekirdek, koma ve iki kuyruk: mavi iyon kuyruğu düz gider ve dalgalanır, altın toz kuyruğu yana kıvrılır (ağır tozu ışık basıncı daha yavaş iter)
function kuyrukCiz(h, yon, e1, e2) {
  const t = G.t, E = G.efekt, gir = clamp(h.t / 0.8) * (1 - smooth(0.98, 1.15, h.u || 0)), bz = [0, 0, 0.26 + Math.sin(t * 2.4) * 0.08, 0], ton = [0.25, 0.85, 1.5];
  G.cizim.ciz('kaya2', h.p, h.q, 12, [0, 0, 1, 0], (h.ton2 ??= tas(0.3, 0.46, 0.6))); for (let j = 0; j < 2; j++) for (const k of KRY) { _a.copy(k.d); if (j) _a.set(-_a.y, _a.z, -_a.x); _q2.setFromUnitVectors(Z, _a); _a.applyQuaternion(h.q).multiplyScalar(10.2).add(h.p); _q.copy(h.q).multiply(_q2); G.cizim.ciz('kristal', _a, _q, 12 * k.s * (j ? 0.6 : 0.95), bz, ton); }
  _a.copy(h.p).addScaledVector(yon, 6); _b.copy(h.p).addScaledVector(yon, -26); E.cizgi(_a, _b, 27, 0.12 * gir, 0.34 * gir, 0.5 * gir, 2, 0.9);
  const S = 8; for (let k = 0; k < 20; k++) { const toz = k > 11, a = (k / (toz ? 8 : 12)) * TAU, R = toz ? 10 : 7, L = (toz ? 120 : 200) * (0.8 + 0.2 * Math.sin(k * 2.7)), n = (u, o) => { const f = Math.sin(t * (toz ? 1.6 : 3.4) - u * (toz ? 4 : 9) + k * 1.9) * u * (toz ? 4 : 6); o.copy(h.p).addScaledVector(yon, -u * L - 2).addScaledVector(e1, Math.cos(a) * R * (0.7 + u * 1.7) + f).addScaledVector(e2, Math.sin(a) * R * (0.7 + u * 1.7) + (toz ? u * u * 62 : 0)); return o; };
    n(0, _a); for (let i = 1; i <= S; i++) { const u = i / S; n(u, _b); const g = gir * Math.pow(1 - u + 1 / S, 1.5) * (0.75 + 0.25 * Math.sin(t * 7 + k * 3 - i)) * (toz ? 0.24 : 0.3); if (toz) E.cizgi(_a, _b, 4 + u * 15, 1.5 * g, 1.0 * g, 0.55 * g, 2, 1); else E.cizgi(_a, _b, 2.4 + u * 9, 0.35 * g, 1.1 * g, 1.9 * g, 2, 1); _a.copy(_b); } }
}

// ------------------------------------------------------------------ altın göktaşı: kaçar, yakalarsan zengin olursun
function* altin(Y, s) {
  Y.kaya = 1.8; G.hikaye.olay('altin'); G.ses.cal('kart'); const SURE = 15;
  const h = kaya({ b: 3.8, cins: 'tas', p: v3(isaret() * 40, 18, -210), v: v3(0, 0, 60), ton: tas(0.95, 0.5, 0.05) }); h.tur = 'kaya'; h.hp = h.mhp = 340 * zor(); h.skor = 1500; h.xp = 8; h.ganimet = { hurda: 18 }; h.temas = 14; h.serbest = 0; h.agir = true; h.yen = 0; h.hd = v3(0, 3, -62); h.ciz = (h, s) => { G.cizim.ciz(h.ad, h.p, h.q, s, h.fx, h.ton); for (const k of KRY) { _a.copy(k.d).applyQuaternion(h.q).multiplyScalar(s * 0.82).add(h.p); _q.copy(h.q).multiply(k.q); G.cizim.ciz('kristal', _a, _q, s * k.s * 1.1, [h.fx[0], 0, 0.42 + Math.sin(G.t * 5 + k.s * 9) * 0.2, 0], [2.2, 0.95, 0.05]); } }; const oldu = h.oldu;
  h.oldu = a => { oldu(a); for (let i = 0; i < 60; i++) { rasgeleYon(_a).multiplyScalar(rnd(8, 34)); G.efekt.kivilcim(h.p, _a.x, _a.y, _a.z, 5, 3, 0.6, rnd(0.6, 1.5), 0.09, 0.05, 1.2, 0); } G.ui.yaziPatla(h.p, 'ALTIN DAMAR +1500', ''); G.ses.cal('evrim'); };
  h.guncelle = (h, dt) => { h.fx[3] = 0; if (h.t > SURE) { h.v.y = damp(h.v.y, 60, 1.6, dt); h.v.z = damp(h.v.z, -70, 1.2, dt); h.p.addScaledVector(h.v, dt); if (h.p.y > 90) { h.sil = true; G.hikaye.olay('altinKac'); } return; } h.yen -= dt; if (h.yen <= 0 || (h.vurulma > G.t - 0.05 && h.yen < 0.9)) { h.yen = rnd(1.1, 1.9); h.hd.set(rnd(-24, 24), rnd(-9, 13), rnd(-78, -44)); } _a.copy(h.hd).sub(h.p).multiplyScalar(1.7).clampLength(0, 46); h.v.lerp(_a, 1 - Math.exp(-3.2 * dt)); h.p.addScaledVector(h.v, dt); h.av.lerp(_b.set(h.v.y, h.v.x, 0).multiplyScalar(0.06), 0.05); _q.setFromAxisAngle(_b.copy(h.av).normalize(), h.av.length() * dt); h.q.premultiply(_q); if (Math.random() < dt * 40) { _a.copy(h.p).addScaledVector(rasgeleYon(_b), h.r); G.efekt.kivilcim(_a, -h.v.x * 0.2, -h.v.y * 0.2, 6, 4.5, 2.8, 0.5, 0.7, 0.07, 0.03, 0.6, 0); } };
  yield 3; suru(4 + s, pick(['kavis', 'dalga'])); let t = 0; while (!h.olu && !h.sil && t < SURE + 4) { yield 0.4; t += 0.4; } yield* temiz(8, 1);
}

// ------------------------------------------------------------------ Kızıl As: Kerem, Deniz'in babası. "Gel" sandığı kelimenin peşinden indi; onun için daha bir saat geçti (hikaye.js)
const KIR = [3.6, 0.55, 0.32];
function* kizilAs(Y, s, plan, son) {
  Y.kaya = 2.4; Y.enkaz = 0; yield 0.8; G.ses.cal('gecis'); G.ui.duyuru('KIZIL AS', son ? 'Akşam yemeğine geç kaldı' : 'Bir sesin peşinde', 'uyari'); const h = asGemi(son), H = G.hikaye; yield 1.6; H.olay(!son ? 'asIlk' : plan.as.yendi ? 'asYedek' : plan.as.kacti ? 'asDon' : 'asIlk'); if (son) H.sonra(6.5, () => !h.olu && !h.sil && h.evre !== 'kac' && H.olay('asKonus' + s)); while (!h.olu && !h.sil) yield 0.4; if (h.olu) plan.as.yendi = true; else plan.as.kacti = true; if (!son) H.sonra(3.2, () => H.olay('asTani', { onc: 1 })); yield 2.5;
}
export function asGemi(son) {
  const yan = isaret(), olcek = 1.5, can = (son ? 1050 : 620) * zor(), isk = new Iskelet();
  const h = hedef({ ad: 'as_govde', govde: 'as_govde', unvan: 'KIZIL AS', r: 3.6, s: olcek, olcek, hp: can, skor: son ? 2500 : 900, xp: son ? 14 : 7, kutle: 0.2, temas: 30, agir: true, dogum: 0, ton: [3.2, 0.34, 0.24], ganimet: { hurda: son ? 14 : 6, can: 1 }, p: v3(13 * yan, 8, 19), v: v3(0, 0, -150), hd: v3(-11 * yan, 5, -52), evre: 'giris', bek: 1.4, seri: 0, ozel: 5, yatis: 0, atil: 0, atB: 1.5, geri: 0, omur: son ? 46 : 30, isk,
    dunyaya(l, o) { return o.set(l[0], l[1], l[2]).multiplyScalar(olcek).applyQuaternion(h.q).add(h.p); },
    guncelle(h, dt) {
      const o = G.oyuncu, E = G.efekt; h.geri = damp(h.geri, 0, 14, dt); h.atil = Math.max(0, h.atil - dt); h.atB -= dt; h.kapali = h.atil > 0; /* atılırken o da dokunulmaz */ isk.guncelle(h, dt); let hiz = 40, l = 2.6, don = 7;
      if (h.evre === 'giris') { hiz = 170; l = 3.2; _d.set(0, 0, -1); if (h.p.z < -46) { h.evre = 'duello'; h.t0 = h.t; } }
      else if (h.evre === 'kac') { h.kapali = true; h.hd.set(h.p.x * 1.4, 34, -900); hiz = 260; l = 1.4; _d.copy(h.v).normalize(); if (h.p.z < -430) { h.sil = true; h.birak(h); return; } }
      else if (h.evre === 'dalis') { _d.copy(h.v).normalize(); hiz = 175; l = 4; if (h.p.z > 12) { h.birak(h); h.p.set(-h.p.x * 0.6, 9, 12); h.v.set(0, 0, -150); h.hd.set(rnd(-14, 14), rnd(0, 9), -54); h.evre = 'giris'; h.carpti = false; G.ses.cal('gecis'); } }
      else {
        _d.copy(o.p).sub(h.p).normalize(); h.yen = (h.yen || 0) - dt; if (h.yen <= 0) { h.yen = rnd(1.1, 2.1); h.hd.set(clamp(o.p.x * 0.6 + rnd(-19, 19), -22, 22), rnd(-6, 11), rnd(-60, -36)); }
        if (!h.kacti && h.vurulma > G.t - 0.1 && h.atB <= 0) { h.atB = son ? 2.2 : 3; h.atil = 0.42; h.donY = isaret(); h.don = 1; h.hd.set(clamp(h.p.x + h.donY * 17, -23, 23), h.p.y + rnd(-5, 5), h.p.z); h.yen = 0.7; G.ses.cal('vinlama', 0, h.p); } if (h.atil > 0) { hiz = 95; l = 9; }
        // ateş: çift namlulu kısa diziler, arada güdümlü dörtlü ya da üstüne dalış
        h.bek -= dt; h.ozel -= dt; if (h.bek <= 0) { if (h.seri <= 0) h.seri = son ? 5 : 4; h.seri--; h.bek = h.seri > 0 ? 0.12 : rnd(1.3, 2.0); h.geri = 1; isk.ates(); for (let i = 0; i < 2; i++) G.silah.dusmanAt(isk.ucH[i], G.silah.nisanla(isk.ucH[i], 0.012, 0.3), 52 + G.sektor * 4 + G.dongu * 8, { c: KIR, d: 9, r: 0.52 }); G.ses.cal('dusmanAt', 0, h.p); }
        if (h.ozel <= 0) { h.ozel = son ? 5.5 : 7; if (Math.random() < 0.55) { for (let i = 0; i < 4; i++) { _a.set((i % 2 ? 1 : -1) * 0.8, i < 2 ? 0.5 : -0.4, 0.2).applyQuaternion(h.q); G.silah.dusmanAt(_b.copy(h.p).addScaledVector(_a, 2), _a.add(_d), 30, { c: [3.4, 1.4, 0.3], d: 12, r: 0.72, gudum: 1.5, o: 6 }); } G.ses.cal('dusmanAgir', 0, h.p); } else { h.evre = 'nisan'; h.nT = 0.75; h.nis = o.p.clone(); G.ses.cal('uyariKisa', 0, h.p); } }
        if (h.evre === 'nisan') { h.nT -= dt; hiz = 4; if (h.nT > 0.25) h.nis.copy(o.p); _a.copy(h.nis).sub(h.p).normalize(); E.cizgi(h.p, _b.copy(h.p).addScaledVector(_a, 150), 0.24, 3, 0.4, 0.3, 3, 0.9); if (h.nT <= 0) { h.evre = 'dalis'; h.hd.copy(h.nis).addScaledVector(_a, 60); G.ses.cal('atil', 0, h.p); } }
        if ((!son && h.hp < h.mhp * 0.28) || h.t > h.omur) { h.kacti = true; h.evre = 'kac'; h.kapali = true; const v = h.hp < h.mhp * 0.28; G.hikaye.olay(son ? 'asSon' + G.sektor : v ? 'asKac' : 'asSure'); if (v && !son) { G.skor += 900; for (let i = 0; i < 6; i++) G.silah.dusur('hurda', h.p, 2); for (let i = 0; i < 7; i++) G.silah.dusur('xp', h.p, 2); G.silah.kirinti(h.p, 12, 2, h.v); } G.ses.cal('gecis', 0, h.p); }
      }
      _a.copy(h.hd).sub(h.p).multiplyScalar(2.4).clampLength(0, hiz); const vx = h.v.x; h.v.lerp(_a, 1 - Math.exp(-l * dt)); h.p.addScaledVector(h.v, dt); h.don = Math.max(0, (h.don || 0) - dt / 0.42); const ters = _d.z > 0 ? -1 : 1;
      h.yatis = damp(h.yatis, clamp(-h.v.x * 0.03 * ters, -1.1, 1.1), 6, dt); bak(_q2, _d, 0); h.yon = h.yon || _q2.clone(); h.yon.slerp(_q2, 1 - Math.exp(-don * dt)); h.q.copy(h.yon).multiply(_q.setFromAxisAngle(Z, h.yatis + h.don * TAU * (h.donY || 1)));
      isk.alev(h, h.evre === 'kac' || h.evre === 'dalis' || h.evre === 'giris' ? 2.2 : 1.15, 'kizil'); isk.puskurt(h, dt); if (!h.iz) h.iz = [0, 1].map(() => E.izAc([1.7, 0.14, 0.09], 0.10, 0.5)); h.iz.forEach((z, i) => { h.dunyaya([i ? -3 : 3, 0.2, 2.4], _a); E.izEkle(z, _a); });
      if (h.hp < h.mhp * 0.5 && Math.random() < dt * 16) E.bulut(_a.copy(h.p).add(rasgeleYon(_b)), 0, 1, 8, [0.12, 0.08, 0.08], 0.9, 0.5, 1.9, 3);
    },
    ciz(h) { isk.ciz(h, h.fx); },
    oldu(h) { G.efekt.patlama(h.p, 4.4, [7, 1.6, 0.6]); G.efekt.patlama(h.p, 2.4, [6, 3, 1]); G.hat.sok(h.p, 1); G.fizik.dagit('as_govde', h.p, h.q, olcek, { v: h.v, guc: 15, sic: 1.2, isi: 1, omur: 1.8, ton: h.ton }); isk.dagit(h, h.v); G.fizik.patlama(h.p, 34, 60); G.sarsinti = 1.1; G.yavas = 0.7; G.ses.cal('patlaDev'); if (son) G.don.zar++; G.hikaye.kuyruk = []; G.hikaye.olay(son ? 'asSon' + G.sektor : 'asDustu'); if (son) kapsul(h); G.ui.yaziPatla(h.p, son ? 'KIZIL AS DÜŞTÜ, +1 KART YENİLEME' : 'KIZIL AS DÜŞTÜ', 'iyi'); birak(h); } });
  const birak = h => { for (const z of h.iz || []) G.efekt.izBirak(z); h.iz = null; }; h.birak = birak; h.yon = null; return h;
}

// As'ın kurtarma kapsülü: patlamadan çıkar, kısa bir an süzülür, sonra yukarıya, Fener'e doğru uzaklaşır
export function kapsul(a) {
  const p = a.p.clone(), v = a.v.clone().multiplyScalar(0.25).add(v3(0, 5, 6)); return hedef({ tur: 'dost', vurulmaz: true, sayilir: false, temas: 0, r: 0.1, dogum: 0, p, v,
    guncelle(h, dt) { const m = smooth(1.4, 2.6, h.t); h.v.lerp(_a.set(h.p.x > 0 ? 9 : -9, 26 * m + 3, 14 + 70 * m * m), 1 - Math.exp(-1.6 * dt)); h.p.addScaledVector(h.v, dt); bak(_q2, _b.copy(h.v).normalize(), 0); h.q.slerp(_q2, 1 - Math.exp(-3 * dt)); if (m > 0.05) { _b.copy(h.v).normalize(); _c.copy(h.p).addScaledVector(_b, -1.6); _d.copy(h.p).addScaledVector(_b, -1.6 - (2 + 4 * m) * rnd(0.85, 1.1)); G.efekt.cizgi(_c, _d, 0.55, 3 * m, 1.6 * m, 0.7 * m, 1, 0.75); } if (Math.random() < dt * 14) G.efekt.kivilcim(h.p, rnd(-4, 4), rnd(-4, 4), rnd(-4, 4), 4, 1.6, 0.5, 0.6, 0.07, 0.04, 1, 0); if (h.p.y > 60 || h.p.z > 30 || h.t > 12) h.sil = true; },
    ciz(h) { G.cizim.ciz('kapsul', h.p, h.q, 1.25, [0, 0, 1 + Math.sin(G.t * 9) * 0.6, 0], [3.2, 0.5, 0.3]); } });
}

const OLAY = { konvoy, kuyruklu, altin, as1: (Y, s, p) => kizilAs(Y, s, p, false), as2: (Y, s, p) => kizilAs(Y, s, p, true) };
export function* olay(Y, s, plan) { const ad = G.test?.olay || plan.olay[s]; const t = G.ist.sure; ortamKur(Y, s); yield* OLAY[ad](Y, s, plan); G.test?.iz?.push('*' + ad + Math.round(G.ist.sure - t)); }
