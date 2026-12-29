// Mini boss'lar: her sektörde iki tane (birinci yoldan ve ikinci yoldan sonra). Her birinin adı, can çubuğu ve kendi numarası vardır; ölünce bir tam seviyelik kristal bırakır.
import * as THREE from 'three';
import { G } from './g.js';
import { hedef, kaya, diken, mizrak, kale, nisanci, tasiyici, patla, zor, GUC } from './dusman.js';
import { ortamKur } from './rota.js';
import { clamp, damp, pick, rnd, isaret, v3, TAU, rasgeleYon } from './yardimci.js';

const _a = v3(), _b = v3(), _c = v3(), _q = new THREE.Quaternion(), Z = v3(0, 0, 1), SABIR = 80; // SABIR: bu kadar saniyede yenilmezse çekip gider
const can = (h, t) => { h.hp = h.mhp = t * zor() * GUC.mini[G.sektor]; return h; };
const dar = () => Math.min(1, G.sinir.x / 14); // dik telefonda koridor dar, cisimler ona göre toplanır

// L içindekilerin hepsi ölünce ödül verilir. Üstteki can çubuğu G.mini'yi okur (arayuz.js)
export function takip(ad, L, seviye = 1) {
  const mhp = L.reduce((a, h) => a + h.mhp, 0); let kalan = L.length;
  for (const h of L) {
    h.xp = 0; h.agir = true; h.mini = true; h.skor = Math.round((4000 * (G.sektor + 1)) / L.length); const o = h.oldu;
    h.oldu = (a, b) => { o?.(a, b); if (--kalan) return; const n = G.don.kalanSeviye(seviye); G.silah.odul(a.p, seviye, a.r); G.yavas = Math.max(G.yavas || 0, 0.5); G.ui.yaziPatla(a.p, n ? `${ad} YOK EDİLDİ, +${n} SEVİYE` : `${ad} YOK EDİLDİ`, 'iyi'); G.mini = null; };
  }
  return (G.mini = { ad, L, mhp, get olu() { return kalan <= 0; }, get hp() { let a = 0; for (const h of L) if (!h.olu) a += Math.max(0, h.hp); return a; } });
}
// yumuşak süzülme: hedef noktaya hız sınırıyla gider
const sureten = (h, dt, hiz, l = 2.4) => { _a.copy(h.hd).sub(h.p).multiplyScalar(1.4).clampLength(0, h.t < 3 ? 130 : hiz); h.v.lerp(_a, 1 - Math.exp(-l * dt)); h.p.addScaledVector(h.v, dt); };

export const MINI = {
  // Dev kristal kaya: sarmal çizerek döner, üstünden kopardığı taşları gemiye fırlatır. Kırılınca üç büyük parçaya ayrılır
  devKaya: { en: 0, ad: 'DEV KAYA', alt: 'Fırlattığı taşlardan kaç, gövdesini kır', kur(s) {
    const h = kaya({ b: 8.2, cins: 'kristal', p: v3(isaret() * 60, 26, -320), v: v3(0, 0, 60), ton: [1.15, 0.95, 0.8] }), w = rasgeleYon(v3()); h.serbest = 0; h.kutle = 0.2; h.temas = 40; h.ganimet = { hurda: 10, can: 1 }; h.bek = 1.4; h.hd = v3(0, 4, -80); h.sayac = 0;
    h.guncelle = (h, dt) => {
      const of = 1 - h.hp / h.mhp; h.hd.set(Math.sin(h.t * 0.45) * 15 * dar(), 4 + Math.sin(h.t * 0.7) * 6, -80 + Math.sin(h.t * 0.3) * 9); sureten(h, dt, 26); _q.setFromAxisAngle(w, dt * (0.35 + of * 1.1)); h.q.premultiply(_q); h.fx[3] = of * 0.5; h.bek -= dt;
      if (h.t > 2.6 && h.bek <= 0) { h.sayac++; h.bek = (of > 0.5 ? 0.85 : 1.2) - s * 0.08; const n = h.sayac % 4 === 0 ? 3 : 1; for (let i = 0; i < n; i++) { rasgeleYon(_b).setZ(Math.abs(_b.z) * 0.6 + 0.4).normalize().multiplyScalar(h.r * 0.85).add(h.p); _c.set(G.oyuncu.p.x + (i - (n - 1) / 2) * 7, G.oyuncu.p.y, 0).sub(_b).normalize().multiplyScalar(46 + s * 5); kaya({ b: pick([1.5, 2.2, 2.6]), cins: Math.random() < 0.25 ? 'kristal' : 'tas', p: _b, v: _c.clone(), ton: [1, 0.9, 0.8] }); G.efekt.carpma(_b, [3, 2, 0.8], 7, 14); } G.ses.cal('tasTas', 0, h.p); }
    }; return [can(h, 760)]; } },
  // İki seçkin avcı: aynı anda iki yandan saldırır
  ikiz: { en: 0, ad: 'İKİZ AVCILAR', alt: 'İki yandan saldırırlar, birini hemen düşür', kur() {
    return [-1, 1].map(y => { const h = mizrak({ elit: true, x: 14 * y * dar(), omur: 1e9 }); h.s *= 1.9; h.r *= 1.8; h.ton = y > 0 ? [2.6, 0.5, 0.2] : [0.3, 1.0, 2.4]; h.ganimet = y > 0 ? { can: 1, hurda: 5 } : { enerji: 1, hurda: 5 }; return can(h, 460); }); } },
  // Mayın anası: çevresine mayın salar. Mayınları yanındayken patlatmak ona da hasar verir
  mayinAna: { en: 0, ad: 'MAYIN ANASI', alt: 'Mayınlarını yanındayken patlat', kur(s) {
    const h = hedef({ ad: 'diken', r: 7, s: 5.4, hp: 1, temas: 40, kutle: 0.2, agir: true, dogum: 1, ton: [2.4, 0.35, 0.5], ganimet: { hurda: 10, enerji: 1 }, p: v3(0, 34, -320), hd: v3(0, 3, -56), bek: 2.6, e: rasgeleYon(v3()),
      guncelle(h, dt) {
        const of = 1 - h.hp / h.mhp; h.hd.set(Math.sin(h.t * 0.5) * 17 * dar(), 3 + Math.sin(h.t * 0.83) * 7, -56); sureten(h, dt, 24); _q.setFromAxisAngle(h.e, dt * (0.5 + of * 1.6)); h.q.premultiply(_q); h.bek -= dt; const f = clamp(1 - h.bek / 0.9); h.fx[2] = 0.7 + f * 2.2 * (Math.sin(h.t * 26) > 0 ? 1 : 0.4);
        if (h.t > 2.4 && h.bek <= 0) { h.bek = of > 0.5 ? 1.7 : 2.3; const n = 3 + (s > 1), k = rnd(TAU); if (G.hedefler.filter(x => x.tur === 'mayin' && !x.olu).length < 14) for (let i = 0; i < n; i++) { const a = k + (i / n) * TAU; const d = diken({ p: v3(h.p.x + Math.cos(a) * 9.5, h.p.y + Math.sin(a) * 9.5, h.p.z + 3), hz: 34 }); d.dogum = 0.4; d.v.set(Math.cos(a) * 13, Math.sin(a) * 13, 30); } G.ses.cal('dusmanAgir', 0, h.p); }
      },
      oldu(h) { for (let i = 0; i < 4; i++) G.efekt.patlama(_a.copy(h.p).add(rasgeleYon(_b).multiplyScalar(4)), rnd(2.5, 4.5), [7, 1.6, 0.9]); G.fizik.dagit('diken', h.p, h.q, h.s, { v: h.v, guc: 26, ton: h.ton, sic: 1.2, omur: 1.6 }); G.fizik.patlama(h.p, 40, 70); G.hat.sok(h.p, 1); G.sarsinti = 1.1; G.ses.cal('patlaDev'); } }); return [can(h, 780)]; } },
  // Üç düğüm dönerken kale dokunulmazdır: önce düğümler, sonra gövde
  demirKale: { en: 0, ad: 'DEMİR KALE', alt: 'Önce çevresindeki üç düğümü kır', kur() {
    const h = kale({ elit: true, x: 0, omur: 1e9 }), g0 = h.guncelle, D = []; h.s *= 1.5; h.r *= 1.45; h.ganimet = { hurda: 10, can: 1 }; h.kapali = true;
    for (let i = 0; i < 3; i++) D.push(hedef({ tur: 'dugum', ad: 'kapi_dugum', kinematik: true, sabit: true, r: 2.2, s: 1.5, hp: 95 * zor(), skor: 150, xp: 3, temas: 24, ton: [0.4, 0.9, 2.4], v: h.v, a: (i / 3) * TAU, oldu: patla(1.7, [2, 3.4, 7]),
      guncelle(k, dt) { k.a += dt * 0.9; const R = 12.5 * Math.max(0.75, dar()); k.p.set(h.p.x + Math.cos(k.a) * R, h.p.y + Math.sin(k.a) * R * 0.8, h.p.z + 4); k.q.setFromAxisAngle(Z, k.t * 1.5); G.efekt.cizgi(k.p, h.p, 0.28 + Math.sin(k.t * 30) * 0.05, 0.5, 1.2, 2.8, 2, 0.8); } }));
    h.guncelle = (h, dt) => { if (h.kapali && D.every(d => d.olu)) { h.kapali = false; h.t0 = h.t; G.ui.uyar('KALE AÇILDI'); G.ses.cal('kalkanKir', 0, h.p); G.hat.sok(h.p, 0.7); } g0(h, dt); }; return [can(h, 620)]; } },
  // Seri ışın atan nişancı: her diziden sonra yer değiştirir
  keskinGoz: { en: 1, ad: 'KESKİN GÖZ', alt: 'Kırmızı çizgi incelince yana kaç', kur(s) {
    const h = nisanci({ x: isaret() * 20 * dar(), y: 6 }), g0 = h.guncelle; h.s *= 3; h.r *= 2.8; h.omur = 1e9; h.ganimet = { hurda: 10, enerji: 1 }; h.ton = [2.8, 0.5, 0.9]; h.dizi = 0; h.hd.z = -70;
    h.guncelle = (h, dt) => { const b0 = h.bek; g0(h, dt); if (h.bek > b0) { h.dizi++; if (h.dizi % 3) h.bek = 0.95; else { h.bek = 2.5 - s * 0.15; h.hd.set(rnd(-24, 24) * dar(), rnd(-6, 14), rnd(-82, -62)); } } }; return [can(h, 560)]; } },
  // Kovan: durmadan sürü çıkaran taşıyıcı
  kovan: { en: 1, ad: 'KOVAN', alt: 'Sürü çıkarmaya devam eder, gövdeye yüklen', kur() {
    const h = tasiyici({ x: 0 }); h.omur = 1e9; h.s *= 1.7; h.r *= 1.65; h.hd.y = 8; h.hd.z = -74; h.ton = [1.5, 0.75, 0.12]; h.ganimet = { hurda: 12, can: 1 }; h.bek = 2.4; return [can(h, 960)]; } },
};

// uçuşun mini boss sırası: sektörün izin verdikleri, peş peşe aynısı gelmeden
export function miniPlan(r) { const l = [], K = Object.keys(MINI); for (let i = 0; i < 8; i++) { const s = i >> 1, uy = K.filter(k => MINI[k].en <= s && !l.slice(-3).includes(k)); l.push(uy[(r() * uy.length) | 0]); } return l; }
export function* mini(Y, s, k) {
  const M = MINI[k], t0 = G.ist.sure; ortamKur(Y, s); Y.kaya = 2.6; Y.enkaz = 0; Y.saganak = null; yield 0.7; G.ses.cal('uyari'); G.ui.duyuru(M.ad, M.alt, 'uyari'); yield 0.5; const m = takip(M.ad, M.kur(s)); let t = 0;
  while (!m.olu && t < SABIR) { yield 0.3; t += 0.3; }
  if (!m.olu) { G.mini = null; G.ui.uyar(M.ad + ' KAÇTI'); for (const h of m.L) if (!h.olu) { h.kapali = true; h.serbest = 0; h.guncelle = (h, dt) => { h.v.y = damp(h.v.y, 70, 1.4, dt); h.v.z = damp(h.v.z, -60, 1, dt); h.p.addScaledVector(h.v, dt); if (h.p.y > 90) h.sil = true; }; } }
  yield 2.6; G.test?.iz?.push('!' + k + Math.round(G.ist.sure - t0));
}
