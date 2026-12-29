// OLAY UFKU: ana döngü ve oyun akışı
import * as THREE from 'three';
import { G } from './g.js';
import { Hat } from './goruntu/hat.js';
import { Gok, renk } from './goruntu/gok.js';
import { Efekt } from './goruntu/efekt.js';
import { Cizim } from './goruntu/model.js';
import { Oyuncu } from './oyuncu.js';
import { Silah } from './silah.js';
import { Fizik } from './fizik.js';
import { Donanim, HANGAR, GEMILER, fiyat } from './yukseltme.js';
import { Yonetmen, BOLUMLER } from './sahne.js';
import { Plan } from './rota.js';
import { Dekor } from './dekor.js';
import { hedefleriGuncelle, hedefleriCiz } from './dusman.js';
import { Ses } from './ses.js';
import { Girdi } from './girdi.js';
import { Arayuz } from './arayuz.js';
import { Hikaye, ACILIS, SON, YIL, HARF, KISI } from './hikaye.js';
import { clamp, damp, lerp, rnd, rndi, pick, smooth, v3, TAU, rasgeleYon, rasgeleQuat } from './yardimci.js';

const ANAHTAR = 'olay-ufku-v1', q = new URLSearchParams(location.search);
const VARS = { hurda: 0, hangar: {}, gemi: 'gemi1', acik: ['gemi1'], enSkor: 0, enSektor: 0, bitis: 0, kosu: 0, gorulen: {}, kutu: {}, duyuldu: {}, dusen: [], sonSektor: 0, ayar: { ses: 0.8, muzik: 0.75, efekt: 0.85, telsiz: 0.8, kontrol: 'klavye', oto: false, sarsinti: true, sayilar: true, tersY: false, kalite: 'oto' } };
{ let k = {}; try { k = JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch { /* kayıt yoksa sıfırdan */ } G.kayit = { ...structuredClone(VARS), ...k, ayar: { ...VARS.ayar, ...k.ayar } }; if (!GEMILER[G.kayit.gemi]) G.kayit.gemi = 'gemi1'; G.ayar = G.kayit.ayar; }
G.kaydet = () => { if (G.test) return; try { localStorage.setItem(ANAHTAR, JSON.stringify(G.kayit)); } catch { /* gizli pencere */ } };
addEventListener('error', e => G.hata.push(String(e.message))); addEventListener('unhandledrejection', e => G.hata.push(String(e.reason?.stack || e.reason)));

const tuval = document.getElementById('tuval');
const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
r.autoClear = true; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(1); r.toneMapping = THREE.NoToneMapping;
const sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(62, 1, 0.1, 2000); G.kamera = kam; G.sahne = sahne;
const isik = new THREE.DirectionalLight(0xffffff, 3), dolgu = new THREE.DirectionalLight(0xffffff, 0.7); isik.castShadow = true; isik.shadow.mapSize.set(1024, 1024); Object.assign(isik.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); isik.shadow.bias = -0.0008; isik.shadow.normalBias = 0.04; sahne.add(isik, isik.target, dolgu);

const hat = (G.hat = new Hat(r)), gok = (G.gok = new Gok(r)); sahne.add(gok.arka);
const efekt = (G.efekt = new Efekt(sahne, gok.gur)), cizim = (G.cizim = new Cizim(sahne));
G.ses = new Ses(); G.ist = {}; G.don = new Donanim(); G.oyuncu = new Oyuncu(sahne); G.fizik = new Fizik(); G.silah = new Silah(); G.yonetmen = new Yonetmen(); G.girdi = new Girdi(tuval); G.fare = G.girdi.fare; G.ui = new Arayuz(); G.hikaye = new Hikaye(); G.odakGez = y => G.ui.odakGez(y);

const _a = v3(), _b = v3(), _c = v3(), _q = new THREE.Quaternion(), isin = new THREE.Ray();
G.ekrana = (p, o) => o.copy(p).project(kam); G.ekranBoyu = h => h.r / (Math.max(4, h.p.distanceTo(kam.position)) * Math.tan((kam.fov * Math.PI) / 360));
// ekranda yayılan şok dalgası (görüntü bükülmesi)
const soklar = []; hat.sok = (p, g) => { soklar.push({ p: p.clone(), g, t: 0 }); if (soklar.length > 6) soklar.shift(); };

// ------------------------------------------------------------------ boyut ve kalite
let olcek = 1, enOlcek = 1, sonKalite;
function boyut() { const w = innerWidth, h = innerHeight; G.oran = w / h; kam.aspect = w / h; const d = Math.min(devicePixelRatio || 1, 1.5) * olcek; r.setSize(Math.round(w * d), Math.round(h * d), false); hat.boyut(w * d, h * d); gok.boyut(w * d, h * d); G.sinir.x = clamp(8.6 * G.oran, 6, 15); G.ui.boyut(); }
// çözünürlükle birlikte inip çıkan ayarlar: kenar yumuşatma, gökyüzü adımı, gölge
function kademe() { const k = olcek >= 0.8 ? 0 : olcek >= 0.62 ? 1 : 2; hat.ornek = [4, 2, 0][k]; gok.u.uAdim.value = k ? 64 : 90; gok.olcek = k > 1 ? 0.75 : 1; isik.castShadow = k < 2; }
G.kaliteUygula = () => { const k = G.ayar.kalite, hizli = k === 'dusuk'; enOlcek = hizli ? 0.72 : 1; if (k !== sonKalite) { sonKalite = k; olcek = enOlcek; Object.assign(olcum, { L: [], T: 16.9, bek: 0, kez: 0, yon: 0, bos: 0, once: 0 }); } efekt.kalite = hizli ? 0.55 : 1; if (hizli) { hat.ornek = 0; gok.olcek = 0.6; gok.u.uAdim.value = 52; isik.castShadow = false; } else kademe(); boyut(); };
addEventListener('resize', boyut);
// "Otomatik": kare aralığı uzarsa çözünürlüğü düşürür, yer açılınca geri yükseltir. Aralık ekranın tazeleme süresinden (T) kısa olamaz: 60 Hz ekranda 16,7 ms
// yük belirtisi değil, en iyi değerdir. Bu yüzden eşikler ölçülen T'ye göre kurulur. Üst üste iki düşürme boşa gittiyse sınır ekrandır: T düzeltilir, boşa giden düşürmeler geri alınır.
const olcum = { L: [], T: 16.9, bek: 0, kez: 0, yon: 0, bos: 0, once: 0, geriO: 1 };
function kaliteIzle(ms) {
  if (G.ayar.kalite !== 'oto' || document.hidden || ms > 200) return; const m = olcum; m.L.push(ms); if (m.L.length < 45) return; const L = m.L.sort((a, b) => a - b), o = L.reduce((a, b) => a + b, 0) / L.length, c = L[9]; m.L = []; G.kareMs = o; m.bek--; m.T = Math.min(m.T, c);
  if (m.once) { m.bos = o > m.once * 0.96 ? m.bos + 1 : 0; m.once = 0; if (m.bos > 1 && c > m.T * 1.1) { m.T = Math.min(16.9, c); m.bos = 0; if (o < m.T * 1.17) { olcek = m.geriO; kademe(); boyut(); return; } } }
  const dus = Math.max(14.5, m.T * 1.17), cik = Math.max(9, m.T * 1.04);
  if (o > dus) { if (olcek <= 0.5) return; m.once = o; if (!m.bos) m.geriO = olcek; if (m.yon > 0) m.kez = Math.min(3, m.kez + 1); m.yon = -1; olcek = Math.max(0.5, olcek * (o > 24 ? 0.8 : 0.9)); m.bek = 14 << m.kez; /* yükseltmek her tutmadığında daha uzun bekler */ }
  else { if (o > cik || olcek >= enOlcek || m.bek >= 0) return; olcek = Math.min(enOlcek, olcek * 1.06); m.yon = 1; m.bek = 8; }
  kademe(); boyut();
}
G.kaliteIzle = kaliteIzle; G.kaliteOku = () => ({ olcek, ornek: hat.ornek, golge: isik.castShadow, T: olcum.T });

// ------------------------------------------------------------------ sektör görünümü
const uzak = Array.from({ length: 250 }, () => { const a = rnd(TAU), R = 36 + Math.pow(Math.random(), 1.3) * 125; return { ad: 'uzakkaya' + rndi(0, 4), x: Math.cos(a) * R, y: Math.sin(a) * R * 0.75, z: rnd(450), s: rnd(0.5, 1) * (0.8 + R * 0.045), q: rasgeleQuat(), e: rasgeleYon(v3()), w: rnd(0.1, 0.7), k: 0.75, t: (b => [b * rnd(0.95, 1.08), b, b * rnd(0.9, 1.08)])(rnd(0.22, 0.5)) }; });
const dev = Array.from({ length: 7 }, (_, i) => { const s = i % 2 ? 1 : -1; return { ad: 'kaya' + (i % 5), x: s * rnd(70, 170), y: rnd(-80, 70), z: i * 90 + rnd(40), s: rnd(16, 38), q: rasgeleQuat(), e: rasgeleYon(v3()), w: rnd(0.02, 0.07), k: 0.42, L: 640, t: [0.42, 0.42, 0.44] }; });
const hurdalik = Array.from({ length: 9 }, (_, i) => { const s = i % 2 ? 1 : -1; return { ad: 'enkaz' + ((i % 3) + 1), x: s * rnd(32, 95), y: rnd(-45, 48), z: i * 66 + rnd(30), s: rnd(2.2, 5.5), q: rasgeleQuat(), e: rasgeleYon(v3()), w: rnd(0.02, 0.12), k: 0.5, L: 600, t: [1.6, 0.4, 0.1] }; });
const dekor = new Dekor(dev, hurdalik);
function cevreCiz(dt) {
  const y = G.gorunum, L0 = 450; let n = y === 3 ? 110 : y === 2 ? 90 : 165; if (efekt.kalite < 1) n >>= 1;
  const ciz = (u, L) => { const z = ((u.z + G.mesafe * u.k) % L) - L + 24; u.pz = z; _a.set(u.x, u.y, z); _q.setFromAxisAngle(u.e, u.w * dt); u.q.premultiply(_q); cizim.ciz(u.ad, _a, u.q, u.s * smooth(-L + 24, -L + 70, z), undefined, u.t); };
  for (let i = 0; i < n; i++) ciz(uzak[i], L0); for (let i = 0; i < (y === 2 ? 3 : 7); i++) ciz(dev[i], 640); if (y === 2) for (const u of hurdalik) ciz(u, 600); dekor.ciz(dt);
}
function gorunumKur(i) {
  const b = BOLUMLER[i]; G.gorunum = i; G.bolum = b; sahne.environment = gok.kur(b.gok); sahne.environmentIntensity = b.cevre * 2.1;
  const o = cizim.ort, s = (u, h, k = 1) => u.value.copy(renk(h)).multiplyScalar(k); s(o.uKA, b.kaya[0]); s(o.uKB, b.kaya[1]); s(o.uKenar, b.kenar, 0.85); s(o.uSisR, b.sis); o.uBuz.value = b.buz || 0;
  isik.color.set(b.isik[0]); isik.intensity = b.isik[1]; dolgu.color.set(b.dolgu[0]); dolgu.intensity = b.dolgu[1] * 1.6; isikYon.set(...b.gok.isikYon).normalize(); dolgu.position.copy(isikYon).multiplyScalar(-10).setY(-4).add(_a.set(0, 0, 3));
  s(efekt.sis.m.uniforms.uS1, b.sisR[0], 0.16); s(efekt.sis.m.uniforms.uS2, b.sisR[1], 0.22); s(efekt.toz.m.uniforms.uRenk, b.gok.c3, 0.9); hat.u.uGolge.value.set(...b.golge); hat.u.uParlak.value.set(...b.parlak);
}
const isikYon = v3(-0.6, 0.6, 0.5);

// ------------------------------------------------------------------ koşu akışı
function istSifir() { G.ist = { hasar: 0, verilen: 0, atis: 0, isabet: 0, siyir: 0, sure: 0, atil: 0 }; }
function temizle() { G.ayrim = G.anafor = null; G.hedefler.length = 0; G.silah.sifirla(); G.fizik.sifirla(); cizim.bukum.f = 0; G.boss = null; G.zamanBoss = 1; efekt.temizle(); G.oyuncu.izler = []; /* eski iz yuvaları artık başkasının olabilir */ hat.u.uMercek.value.w = 0; soklar.length = 0; }
G.basla = (sektor = 0) => {
  G.skor = G.kombo = G.komboSure = G.enKombo = G.hurda = G.oldurme = G.dongu = G.kazanilan = 0; G.plan = new Plan(G.test?.tohum); G.yeniRekor = false; G.ui.skG = 0; istSifir(); G.don.sifirla(); G.don.zar = 1 + (G.kayit.hangar.zar || 0) + (G.kayit.gemi === 'gemi1' ? 1 : 0); temizle(); G.oyuncu.sifirla(); G.kayit.kosu++; G.hikaye.basla(); G.kaydet(); G.ui.kapat(); G.ui.kip('oyun'); sektorBasla(sektor); if (G.kayit.hangar.hazir) { G.don.bekleyen += G.kayit.hangar.hazir; G.don.seviye += G.kayit.hangar.hazir; } G.hazirT = G.don.bekleyen ? 2.2 : 0; // hangardan gelen kartlar uçuş başladıktan biraz sonra açılır
};
function sektorBasla(i) { G.sektor = i; if (G.gorunum !== i) gorunumKur(i); G.hizHedef = 60; G.hizEk = 0; G.yonetmen.basla(i); G.hikaye.sektor(i); G.ses.muzik(BOLUMLER[i].iz); G.ses.yogH = 1; const b = BOLUMLER[i]; G.ui.duyuru(b.ad, b.alt); G.oyuncu.dokunulmaz = 2; if (i > G.kayit.enSektor) { G.kayit.enSektor = i; G.kaydet(); } }
G.sektorBitti = () => { if (G.sektor >= 3) return bitisBasla(); G.ui.kip('gecis'); const H = G.hikaye, s = G.sektor, ilk = !(G.kayit.duyuldu['gecis' + s] > 0), veda = s === 2 && H.acik; H.kuyruk = []; const l = H.tamamla(s);
  Object.assign(gecis, { t: 0, kuruldu: false, s, l, evre: 0, yil: H.yil, harf: veda ? (ilk ? 12.6 : 9) : 1.7, T: H.acik ? (veda ? (ilk ? 20 : 15.5) : ilk ? 9.5 : 8) + l.length * 2.1 : 4.4 }); G.ses.cal('gecis'); G.oyuncu.onar(G.don.S.hp * 0.35); G.ui.kapat(); if (!H.acik) G.ui.duyuru('SEKTÖR TEMİZ', 'Atlama hazır', 'iyi'); };
const sesDalga = g => hat.sok(_a.copy(gok.bh).normalize().multiplyScalar(260).add(kam.position), g); // yeni harf uzayı kara delikten başlayarak büker
const gecis = { t: 0, kuruldu: false }, bitis = { t: 0 }, acilis = { t: 0 };
// Sektörler arası atlama. Yolda kelimenin yeni harfi duyulur, Fener'de geçen yıllar sayılır, bulunan kara kutuların cümleleri tamamlanır.
function gecisGuncelle(d) {
  const E = gecis, T = E.T, son = T - 4.4, t = (E.t += d), a = t - son, tut = son > 0.1 ? smooth(0.3, 2.3, t) * 0.5 * (1 - smooth(2.5, 4.4, a)) : 0, k = Math.max(tut, smooth(0.3, 2.3, a) * (1 - smooth(2.5, 4.4, a))); G.hiz = 60 + k * 620; G.fovEk = k * 46; hat.u.uBulanik.value = k * 1.5; hat.u.uKarar.value = tut * 0.9; G.sarsinti = Math.max(G.sarsinti, k > 0.52 ? k * 0.55 : k * 0.2); hat.u.uBeyaz.value = Math.max(hat.u.uBeyaz.value, smooth(1.95, 2.35, a) * (1 - smooth(2.45, 3.2, a))); if (a < 2.3) gok.konum(gok.bh, gok.uzak * (1 - d * 0.25 * k * k), gok.egim, gok.yatis);
  if (G.hikaye.acik) {
    if (E.evre === 0 && t > 0.5) { E.evre = 1; G.ui.kelime(E.s, false); G.ui.yilSay(E.yil, E.yil, 0.1); G.hikaye.olay('gecis' + E.s); G.ses.kelime?.(E.s, 0); }
    if (E.evre === 1 && t > E.harf) { E.evre = 2; if (E.s === 2) { G.hikaye.kes(); G.hikaye.kuyruk = []; } G.ui.yilSay(E.yil, YIL[E.s + 1][0], E.s === 2 ? 3.4 : 2.2); G.hikaye.yil = YIL[E.s + 1][0]; G.ses.cal('yillar'); }
    if (E.evre === 2 && t > E.harf + (E.s === 2 ? 3.2 : 1.6)) { E.evre = 3; G.ui.kelime(E.s + 1, true); sesDalga(2.0); G.ses.cal('harf'); G.ses.kelime?.(E.s + 1, 1); if (E.l.length) G.ui.kutuSatir(E.l); }
    if (a > 1.5 && E.evre < 4) { E.evre = 4; G.ui.kelimeKapat(); }
  }
  if (a > 2.4 && !E.kuruldu) { E.kuruldu = true; temizle(); G.hikaye.sus(); sektorBasla(G.sektor + 1); G.yonetmen.bekle = 2; } if (t > T) { G.fovEk = 0; hat.u.uBulanik.value = 0; G.ui.kip('oyun'); }
}
// ------------------------------------------------------------------ açılış: Fener, kelime, iniş (yalnız ilk koşuda; arşivden yeniden izlenir)
const ACT = 30.4;
function acilisBasla(sonra) { G.ui.kapat(); G.ui.kip('acilis'); acilis.t = 0; acilis.n = 0; acilis.sonra = sonra; G.kayit.duyuldu.acilis = 1; G.kaydet(); G.ses.muzik('acilis'); acilis.soz = ACILIS.map(a => G.ses.konusUret(a.y, 'deniz', { hiz: 0.94, nefes: 0.12, par: 0.08 }, true)); }
function acilisGuncelle(d) {
  const E = acilis, t = (E.t += d); if (E.t - d <= 0) E.dud = 0; if (t > 7.4 && !E.dud) { E.dud = 1; G.ses.cal('duduk'); } while (E.n < ACILIS.length && t > ACILIS[E.n].t) { const a = ACILIS[E.n]; G.ui.altyazi('deniz', a.y, a.sn); G.ses.konusCal(E.soz[E.n]); if (a.harf !== undefined) { G.ui.kelime(a.harf, true); G.ses.cal('harf'); G.ses.kelime?.(0, 1); } E.n++; }
  if (t > 24.4 && E.n) G.ui.kelimeKapat(); hat.u.uKarar.value = 1 - smooth(0, 2.2, t); G.hiz = damp(G.hiz, t > 25 ? 120 : 8, 1, d); if (t > 27.4 && !E.mot) { E.mot = true; G.ses.cal('evrim'); } if (t > ACT) { E.mot = false; hat.u.uKarar.value = 0; G.ui.altyaziKapat(); E.sonra(); }
}
const ucus = () => { const f = () => G.basla(+(q.get('sektor') || 0)); G.ses.baslat(); if (G.kayit.duyuldu.acilis || q.get('sektor') || !G.hikaye.acik) { G.ses.cal('evrim'); f(); } else acilisBasla(f); };
// "Geç" düğmesi: bulunduğu sahnenin son ânına atlar
G.gec = () => { if (G.kip === 'acilis') { acilis.t = Math.max(acilis.t, ACT); acilis.n = 99; G.ses.konusSus(); } else if (G.kip === 'gecis' && gecis.t < gecis.T - 2.6) { gecis.t = gecis.T - 2.6; gecis.evre = 4; G.hikaye.sus(); G.hikaye.yil = YIL[gecis.s + 1][0]; G.ui.kelimeKapat(); } else if (G.kip === 'son' && bitis.t < BT - 1.1) { bitis.t = BT - 1.1; bitis.n = 99; bitis.harf = 11; G.ses.konusSus(); G.ui.altyaziKapat(); G.ui.kelimeKapat(); } };

// ------------------------------------------------------------------ son: ufka düşüş ve kelimenin tamamı
// 0-16 sn: kara deliğe iniş, İlk Işık belirir. 7,5-14 sn: kelimenin kalanı normal hızına kavuşur. 17-46: konuşma. 46-49: ufuk. 49-66: Fener.
const BT = 71.5, KT = 7.5, HARF_T = [4.35, 4.8, 5.4, 5.6, 6.5]; // kelimenin başladığı an ve son beş harfin (E Y D İ N) zamanları
function bitisBasla() { G.ui.kip('son'); G.hikaye.sus(); G.ui.kapat(); Object.assign(bitis, { t: 0, n: 0, harf: 6, kel: 0, ses: 0, sa: 0, d0: gok.uzak, bh: gok.bh.clone(), kutu: G.hikaye.tamamla(3) }); bitis.anne = 0; bitis.soz = SON.map(a => (a.kim === 'ada' && !a.kara ? G.ses.konusUret(a.y, KISI[a.kim].ses, { ...KISI[a.kim].ek, par: 1 }) : null)); G.ses.muzik('son'); G.ses.cal('tekillik'); G.kayit.bitis++; G.hikaye.yil = YIL[4][0]; kazancYaz(); }
function bitisGuncelle(d) {
  const E = bitis, t = (E.t += d), k = smooth(0, 15, t), dus = smooth(45.5, 49, t), o = G.oyuncu, kisa = !G.hikaye.acik; if (kisa && t < BT - 6 && t > 6) E.t = BT - 6;
  G.hiz = 60 + 150 * k * (1 - smooth(14, 19, t) * 0.75) + 420 * dus; G.fovEk = 20 * k * (1 - smooth(14, 19, t)) + 46 * dus; hat.u.uBulanik.value = k * 0.6 * (1 - smooth(14, 19, t)) + 1.3 * dus; G.sarsinti = Math.max(G.sarsinti, 0.10 + 0.25 * k * (1 - smooth(14, 19, t)) + 0.4 * dus * (1 - smooth(48.6, 49, t)));
  const u = lerp(lerp(E.d0, 5.4, 1 - Math.pow(1 - clamp(t / 16), 2.1)), 1.32, dus * dus); gok.konum(_a.copy(E.bh).lerp(_b.set(lerp(0.34 * smooth(12, 19, t), 0, dus), 0.10 - 0.08 * dus, -1), smooth(0, 9, t)).normalize(), u, lerp(0.12, 0.05, k), gok.yatis + d * 0.012); o.p.x = damp(o.p.x, 0, 0.6, d); o.p.y = damp(o.p.y, 0, 0.6, d); o.p.z = -dus * dus * 90;
  // kelime: koro dört heceyi giderek hızlanarak söyler (muzik.js, KELIME_T); harfler hecelerin yerinde görünür
  if (!E.kel && t > KT) { E.kel = 1; G.ui.kelime(3, false); G.ses.kelimeSoyle(); }
  if (E.kel && E.harf < 11) { let n = E.harf; while (n < 11 && t - KT >= HARF_T[n - 6]) n++; if (n > E.harf) { E.harf = n; G.ui.kelime(4, true, n); if (n === 7 || n === 9) { sesDalga(1.2); G.ses.cal('harf', 1); } } }
  if (t > 16.2 && E.kel === 1) { E.kel = 2; G.ui.kelimeUst(); } if (t > 45 && E.kel === 2) { E.kel = 3; G.ui.kelimeKapat(); }
  while (E.n < SON.length && t > SON[E.n].t) { const a = SON[E.n]; if (!kisa) { G.ui.altyazi(a.kim, a.y, a.sn, a.kara); if (a.kim === 'suna') G.ses.anne(E.anne++); else if (a.kim === 'kayit') G.ses.anne('kayit'); else if (E.soz[E.n]) G.ses.konusCal(E.soz[E.n]); } E.n++; }
  if (t > 41.6 && !E.ses) { E.ses = 1; G.ses.cal('ufuk'); } if (t > 48.7 && E.ses === 1) { E.ses = 2; G.ses.sustur(true, 0.25); } if (E.ses === 2 && !kisa && t > 53.6 + E.sa) { E.sa++; G.ses.saat(E.sa); } if (t > 64.2 && E.ses === 2) { E.ses = 3; if (!kisa) G.ses.sonNota(); } hat.u.uKarar.value = smooth(48.2, 49, t) * (1 - smooth(BT - 0.9, BT - 0.86, t)); hat.u.uBeyaz.value = Math.max(hat.u.uBeyaz.value, smooth(BT - 0.9, BT - 0.8, t));
  if (t > BT) { G.ses.muzik('baslik'); o.p.z = 0; G.fovEk = 0; hat.u.uBulanik.value = 0; hat.u.uKarar.value = 0; G.ses.sustur(false); G.ui.altyaziKapat(); G.ui.kelimeKapat(); gorunumKur(0); sonucGoster(true); }
}
G.sahne2 = { acilis, gecis, bitis };
function kazancYaz() { const s = Math.round(G.hurda + G.skor / 900); const y = s - (G.yazilan || 0); G.kazanilan = s; G.kayit.hurda += y; G.yazilan = s; if (G.skor > G.kayit.enSkor) { G.yeniRekor = G.kayit.enSkor > 0; G.kayit.enSkor = Math.round(G.skor); } G.kaydet(); }
function sonucGoster(kaz, cikti = false) { const k = G.kayit; if (!kaz) { k.sonSektor = G.sektor; k.dusen = [...(k.dusen || []), G.oyuncu.tur].slice(-9); } G.hikaye.sus(); kazancYaz(); G.ui.sonuc(kaz, cikti, { uc: () => { G.yazilan = 0; G.basla(+(q.get('sektor') || 0)); }, hangar: hangarAc, menu: menuAc, dongu: () => { G.dongu++; G.plan = new Plan(); temizle(); G.oyuncu.hp = G.don.S.hp; G.hikaye.basla(); G.ui.kapat(); G.ui.kip('oyun'); sektorBasla(0); G.ui.duyuru('YENİ DÖNGÜ ' + (G.dongu + 1), 'Aşağıda cümlesi yarım başkaları da var', 'uyari'); } }); }
let olumT = 0;
G.olum = () => { const o = G.oyuncu; efekt.patlama(o.p, 3, [2, 2.8, 4]); efekt.patlama(o.p, 2, [6, 2.2, 0.6]); hat.sok(o.p, 1.6); G.fizik.dagit(o.tur, o.p, o.q, 1, { v: _a.set(o.v.x * 0.6, o.v.y * 0.6, 0), guc: 11, ton: o.ton, sic: 0.9, isi: 1, omur: 1.5 }); o.iskelet.dagit(o, _a.set(o.v.x * 0.6, o.v.y * 0.6, 0)); G.silah.kirinti(o.p, 22, 2.2, null, null, 'metal'); G.ses.cal('patlaDev'); G.ses.cal('olum'); G.sarsinti = 1.5; G.yavas = 2.2; G.beyaz = 0.3; olumT = 2.6; G.ses.yogH = 0.1; for (const z of o.izler) efekt.izBirak(z); o.izler = []; };

// ------------------------------------------------------------------ seviye atlama
// Kural: bekleyen seviye sayısı kadar kart ekranı açılır, ne eksik ne fazla. `dondur` yalnız ekran açılmadan önceki kısa ağır çekimdir.
G.seviyeAtla = () => { if (G.kip !== 'oyun' || !(G.don.bekleyen > 0) || G.oyuncu.olu || G.ui.dondur > 0) return; G.ses.cal('seviye'); efekt.bulut(G.oyuncu.p, 0, 0, 0, [1.2, 2.4, 0.4], 0.8, 2, 22, 1); if (G.test?.kartSec) { while (G.don.bekleyen) { const l = G.don.cek(3); G.don.bekleyen--; if (l.length) G.don.al(G.test.kartSec(l)); } return; } G.ui.dondur = 0.22; };
function kartAc() { G.ui.dondur = 0; if (G.oyuncu.olu || !(G.don.bekleyen > 0)) return; G.kartZ = performance.now(); const erken = () => G.kip !== 'seviye' || performance.now() - G.kartZ < 350; // çift tık bir sonraki ekranın kartını da seçmesin. Gerçek saat: kare hızı düşükken de tıklama yok sayılmasın
  const l = G.don.cek(3); if (!l.length) { G.don.bekleyen = 0; G.oyuncu.onar(30); return; } G.ui.kartlar(l, G.don.zar, k => { if (erken()) return; G.don.bekleyen = Math.max(0, G.don.bekleyen - 1); G.don.al(k); const ev = G.don.sv(k) && ['kuasar', 'supernova', 'firtina', 'meteor', 'ufuk'].includes(k); G.ses.cal(ev ? 'evrim' : 'kart'); if (ev) { G.beyaz = 0.6; G.silah.dalga(G.oyuncu.p, 70, 200); } if (G.don.bekleyen > 0) return kartAc(); G.ui.kapat(); G.ui.kip('oyun'); G.oyuncu.dokunulmaz = Math.max(G.oyuncu.dokunulmaz, 1.1); if (ev) setTimeout(() => G.ui.duyuru('EVRİM', '', 'iyi'), 60); }, () => { if (erken() || !(G.don.zar > 0)) return; G.don.zar--; G.ses.cal('sec'); kartAc(); }); }

// ------------------------------------------------------------------ menüler
const tam = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); };
function menuAc() { G.yazilan = 0; temizle(); G.oyuncu.sifirla(); G.oyuncu.olu = false; G.dongu = 0; if (G.gorunum !== 0) gorunumKur(0); G.ses.muzik('baslik'); G.ses.yogH = 0; hat.u.uGri.value = 0; G.hikaye.sus(); G.ui.baslik({ uc: ucus, hangar: hangarAc, arsiv: () => G.ui.arsiv({ geri: menuAc, izle: () => acilisBasla(menuAc) }), ayar: () => G.ui.ayarlar(menuAc), tam }); }
function hangarAc() { if (G.kip !== 'hangar') { G.yazilan = 0; temizle(); G.oyuncu.sifirla(); G.oyuncu.olu = false; G.dongu = 0; G.hangarGemi = G.kayit.gemi; if (G.gorunum !== 0) gorunumKur(0); G.ses.muzik('baslik'); G.ses.yogH = 0; } G.oyuncu.tur = G.hangarGemi; const k = G.kayit, y = () => { G.kaydet(); hangarAc(); };
  G.ui.hangar({ al: i => { const f = fiyat(i, k.hangar[i] || 0); if (k.hurda >= f && (k.hangar[i] || 0) < HANGAR[i].max) { k.hurda -= f; k.hangar[i] = (k.hangar[i] || 0) + 1; G.ses.cal('kart'); y(); } }, gemi: i => { G.hangarGemi = i; if (k.acik.includes(i)) k.gemi = i; G.ses.cal('sec'); y(); }, ac: () => { const g = GEMILER[G.hangarGemi]; if (k.hurda >= g.ac) { k.hurda -= g.ac; k.acik.push(G.hangarGemi); k.gemi = G.hangarGemi; G.ses.cal('evrim'); y(); } }, uc: () => { k.gemi = G.hangarGemi; ucus(); }, geri: () => { G.ses.cal('sec'); menuAc(); } }); }
G.duraklat = () => { if (G.kip !== 'oyun' || G.oyuncu.olu) return; G.ses.cal('sec'); const ey = { devam: () => { G.ui.kapat(); G.ui.kip('oyun'); }, ayar: () => G.ui.ayarlar(() => { G.ui.duraklat(ey); }), tam, cik: () => { sonucGoster(false, true); } }; G.ui.duraklat(ey); };
G.tusOlay = e => { const c = e.code; if (['acilis', 'gecis', 'son'].includes(G.kip) && ['Escape', 'Enter'].includes(c)) { G.gec(); return true; } if (G.kip === 'oyun') { if (c === 'Escape' || c === 'KeyP') { G.duraklat(); return true; } return false; } if (G.kip === 'seviye') { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c) >= 0 ? ['Digit1', 'Digit2', 'Digit3'].indexOf(c) : ['Numpad1', 'Numpad2', 'Numpad3'].indexOf(c); if (i >= 0 && G.ui.kl[i]) { G.ui.is.k(G.ui.kl[i]); return true; } if (c === 'KeyR' && G.don.zar > 0) { G.ui.is.y(); return true; } } if (G.kip === 'duraklat' && (c === 'Escape' || c === 'KeyP')) { (G.ui.is.devam || G.ui.is.geri)?.(); return true; } if (['ArrowRight', 'ArrowDown'].includes(c) && document.activeElement?.type !== 'range') { G.odakGez(1); return true; } if (['ArrowLeft', 'ArrowUp'].includes(c) && document.activeElement?.type !== 'range') { G.odakGez(-1); return true; } if (c === 'Escape' && G.ui.is?.geri) { G.ui.is.geri(); return true; } return false; };

// ------------------------------------------------------------------ nişan ve kamera
function nisanAl() {
  const o = G.oyuncu, g = G.girdi; if (g.dokunmatik) { const h = G.silah.yakin(o.p, 150, null, h => h.p.z < -10 && Math.abs(h.p.x - o.p.x) < 26); _a.set(o.p.x * 0.9, o.p.y * 0.9, -120); if (h) _a.copy(h.p); G.ekrana(_a, _b); G.fare.x = damp(G.fare.x, clamp(_b.x, -0.95, 0.95), 14, 0.016); G.fare.y = damp(G.fare.y, clamp(_b.y, -0.95, 0.95), 14, 0.016); }
  _a.set(G.fare.x, G.fare.y, 0.5).unproject(kam).sub(kam.position).normalize(); isin.set(kam.position, _a); let en = null, enP = 1e9, enT = 150;
  for (const h of G.hedefler) { if (h.olu || h.vurulmaz || h.kapali || h.p.z > -5 || h.dogum > 0.4) continue; _b.copy(h.p).sub(isin.origin); const t = _b.dot(isin.direction); if (t < 10) continue; const d = Math.sqrt(Math.max(0, _b.lengthSq() - t * t)), R = h.r * (h.boss ? 0.95 : 1.05) + 0.7 + t * 0.013; if (d < R) { const p = t * 0.35 + (d / R) * 40 - (h.tur === 'kaya' ? 0 : 14); if (p < enP) { enP = p; en = h; enT = t; } } }
  G.nisanHedef = en; G.nisanU = en ? enT : damp(G.nisanU || 150, 150, 6, 0.016); isin.at(G.nisanU, G.nisan);
}
const kp = v3(0, 2, 13), kb = v3(0, 0, -40); let kroll = 0;
function kameraGuncelle(d) {
  const o = G.oyuncu, t = G.rt; let fov = 62; if (G.oran < 1) fov = 62 + (1 - G.oran) * 34;
  if (G.kip === 'baslik' || G.kip === 'yukleniyor') { const a = -0.62 + Math.sin(t * 0.09) * 0.22; _a.set(o.p.x + Math.sin(a) * 13.5, o.p.y + 2.6 + Math.sin(t * 0.13) * 0.7, o.p.z + Math.cos(a) * 13.5); const s = G.oran > 1.1 ? 4.7 : 0; _b.set(o.p.x - Math.cos(a) * s, o.p.y + (s ? 1.9 : 5), o.p.z + Math.sin(a) * s); fov = 48; kroll = damp(kroll, 0.05, 2, d); }
  else if (G.kip === 'hangar') { const a = t * 0.32; _a.set(o.p.x + Math.sin(a) * 9.6, o.p.y + 3.0 + Math.sin(t * 0.21) * 1.4, o.p.z + Math.cos(a) * 9.6); const s = G.oran > 1.1 ? 3.6 : 0; _b.set(o.p.x - Math.cos(a) * s, o.p.y + 0.2, o.p.z + Math.sin(a) * s); fov = 48; kroll = 0; }
  else if (G.kip === 'acilis') { // Fener'in yanından başlar, kara deliğe döner, geminin arkasına iner
    const F = dekor.fenerP, w = acilis.t, k1 = smooth(7, 17, w), k2 = smooth(22, 29.6, w), a = 0.42 + w * 0.03, R = lerp(86, 40, smooth(0, 11, w)); _a.set(F.x - Math.sin(a) * R, F.y + lerp(-6, 17, smooth(0, 11, w)), F.z + Math.cos(a) * R); _b.copy(F).add(_c.set(-12, lerp(8, 17, smooth(0, 11, w)), 0)); _c.copy(gok.bh).multiplyScalar(300); _b.lerp(_c, k1); _a.lerp(_c.set(0, 2.9, 14.6), k2); _b.lerp(_c.set(0, 1, -44), k2); fov = lerp(44, 62, k2); kroll = damp(kroll, 0.03 * (1 - k2), 2, d); }
  else if (G.kip === 'son' && bitis.t > 12) { const w = smooth(12, 19, bitis.t) * (1 - smooth(45, 47.5, bitis.t)); _a.set(lerp(0, -8.5, w), lerp(2.9, 3.4, w), lerp(14.6, 13, w)); _b.set(lerp(0, 5, w), lerp(1, 2.2, w), lerp(-44, -34, w)); fov = lerp(fov, 50, w); kroll = damp(kroll, 0.02 * w, 2, d); }
  else { const g = (G.hizEk || 0) * 0.03 + (o.atil > 0 ? 1.4 : 0); _a.set(o.p.x * 0.66, o.p.y * 0.62 + 2.9, 14.6 + g); _b.set(o.p.x * 0.8 + G.fare.x * 5, o.p.y * 0.72 + 1.0 + G.fare.y * 3, -44); kroll = damp(kroll, -o.v.x * 0.0032, 5, d); fov += (G.hizEk || 0) * 0.35 + (o.zamanAcik ? 9 : 0) + (o.atil > 0 ? 5 : 0); }
  const sert = G.kip === 'baslik' || G.kip === 'hangar' ? 4 : 11; if (G.kip === 'acilis' && acilis.t < 0.1) { kp.copy(_a); kb.copy(_b); } kp.lerp(_a, 1 - Math.exp(-sert * d)); kb.lerp(_b, 1 - Math.exp(-sert * d)); kam.position.copy(kp); kam.up.set(Math.sin(kroll), Math.cos(kroll), 0); kam.lookAt(kb); G.sarsinti = Math.max(0, G.sarsinti - d * 1.5); const s = G.ayar.sarsinti ? G.sarsinti * G.sarsinti : 0;
  if (s > 0.001) { const n = (k, f) => Math.sin(t * f + k * 13.7) * Math.cos(t * f * 0.73 + k * 5.1); kam.position.x += n(1, 71) * s * 0.55; kam.position.y += n(2, 83) * s * 0.55; kam.rotateZ(n(3, 57) * s * 0.035); }
  G.fovA = damp(G.fovA || fov, fov + (G.fovEk || 0), 6, d); kam.fov = Math.min(125, G.fovA); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
}

// ------------------------------------------------------------------ bir adım
export function adim(d) {
  G.rt += d; const o = G.oyuncu, gir = G.girdi; gir.guncelle(d); if (G.test?.bot) G.test.bot(gir, d); cizim.basla(); cizim.ort.uZ.value = G.t;
  const canli = G.kip === 'oyun', dg = G.kip === 'seviye' || G.kip === 'duraklat' ? 0 : d; /* ağır çekim ve donma, oyun dururken harcanmaz */ let hz = 1; if (o.zamanAcik) hz = 0.32; hz *= G.zamanBoss || 1; if (G.yavas > 0) { G.yavas -= dg; hz *= 0.28; } G.zaman = damp(G.zaman, hz, 16, d); let k = G.zaman; if (G.donma > 0) { G.donma -= dg; k = 0.03; }
  let dt = d * k; let dO = d * (G.donma > 0 ? 0.05 : o.zamanAcik ? 0.85 : k); if (G.ui.dondur > 0 && canli) { G.ui.dondur -= d; dt *= 0.15; dO *= 0.15; if (G.ui.dondur <= 0) kartAc(); }
  if (G.kip === 'seviye' || G.kip === 'duraklat') dt = dO = 0; if (G.kip === 'acilis' || G.kip === 'baslik' || G.kip === 'hangar' || G.kip === 'oldu') { dt = dO = d; G.zaman = 1; } G.dt = dt; G.t += dt;
  if (canli) { G.hizEk = Math.max(0, (G.hizEk || 0) - dt * 14); G.hiz = damp(G.hiz, G.hizHedef + G.hizEk, 1.6, dt); G.ist.sure += dt; } else if (G.kip === 'baslik' || G.kip === 'hangar') G.hiz = damp(G.hiz, 34, 2, d); G.mesafe += G.hiz * dt;
  if (canli && !o.olu) { o.guncelle(dO, gir); if (gir.bomba) G.silah.tekillikAt(); } else if (G.kip === 'baslik' || G.kip === 'hangar' || G.kip === 'acilis') { o.p.set(0, 0, 0); G.nisan.set(Math.sin(G.rt * 0.4) * 12, Math.sin(G.rt * 0.53) * 7, -120); o.v.set(Math.sin(G.rt * 0.37) * 5, 0, 0); o.guncelle(dO, { x: 0, y: 0 }); o.p.set(0, Math.sin(G.rt * 0.8) * 0.16, 0); } else if (G.kip === 'gecis' || G.kip === 'son') { const z = o.p.z; G.nisan.set(o.p.x, o.p.y, -120); o.guncelle(dO, { x: G.kip === 'gecis' ? -o.p.x * 0.1 : 0, y: G.kip === 'gecis' ? -o.p.y * 0.1 : 0 }); o.p.z = z; }
  if (G.kip === 'gecis') gecisGuncelle(d); else if (G.kip === 'son') bitisGuncelle(d); else if (G.kip === 'acilis') acilisGuncelle(d); G.hikaye.guncelle(d); kameraGuncelle(d);
  if (canli) nisanAl(); if (canli && !o.olu) { G.silah.at(dO, gir.ates); G.silah.kilitGuncelle(dO, gir.fuze); }
  if (canli && !(o.olu && olumT <= 0)) G.yonetmen.guncelle(dt); if (G.hedefler.length) hedefleriGuncelle(dt); G.fizik.adim(dt); if (G.kip !== 'oldu' || G.hedefler.length || G.silah.esya.length) G.silah.guncelle(dt, dO);
  if (canli) { G.komboSure -= dt; if (G.komboSure <= 0 && G.kombo) { G.kombo = 0; G.komboSure = 0; } if (G.hazirT > 0) { G.hazirT -= d; if (G.hazirT <= 0) G.seviyeAtla(); } else if (G.kip === 'oyun' && G.don.bekleyen > 0 && !(G.ui.dondur > 0) && !o.olu && !G.test?.kartSec) G.ui.dondur = 0.05; }
  if (o.olu && canli) { olumT -= d; if (olumT <= 0) { hat.u.uGri.value = 0; sonucGoster(false); } }
  hedefleriCiz(); G.boss?.ciz(); G.fizik.ciz(); if (G.kip !== 'oldu' || !o.olu) o.ciz(dt); cevreCiz(dt); cizim.bitir(); efekt.guncelle(dt, kam);
}
function resim(d) {
  const o = G.oyuncu, u = hat.u; for (let i = 0; i < 6; i++) { const s = soklar[i], w = hat.soklar[i]; if (!s) { w.w = 0; continue; } s.t += d * Math.max(0.3, G.zaman); G.ekrana(s.p, _a); const f = 1 - s.t / 0.75, R = 55 / Math.max(10, s.p.distanceTo(kam.position)); if (f <= 0 || _a.z > 1) { w.w = 0; if (f <= 0) { soklar.splice(i, 1); i--; } continue; } w.set(_a.x * 0.5 + 0.5, _a.y * 0.5 + 0.5, (s.t / 0.75) * (0.25 + R * 0.35) * Math.min(1.6, 0.5 + s.g), 0.05 * s.g * f * f); }
  u.uT.value = G.rt; G.hasarEfekt = damp(G.hasarEfekt || 0, 0, 3.4, d); const az = G.kip === 'oyun' && o.hp / G.don.S.hp < 0.28 ? 0.22 + 0.1 * Math.sin(G.rt * 5) : 0; u.uHasar.value = Math.max(G.hasarEfekt, az); u.uYavas.value = damp(u.uYavas.value, o.zamanAcik && G.kip === 'oyun' ? 1 : 0, 9, d); G.beyaz = damp(G.beyaz || 0, 0, 5, d); if (G.kip !== 'gecis' && G.kip !== 'son' && G.kip !== 'acilis') { u.uBeyaz.value = G.beyaz * 0.55; u.uBulanik.value = damp(u.uBulanik.value, clamp((G.hizEk || 0) / 46) * 0.7 + (o.atil > 0 ? 0.35 : 0), 7, d); } else u.uBeyaz.value = damp(u.uBeyaz.value, 0, 4, d);
  u.uGri.value = damp(u.uGri.value, G.kip === 'duraklat' ? 0.75 : G.kip === 'seviye' ? 0.45 : o.olu && G.kip === 'oyun' ? 0.7 : 0, 6, d); isik.position.copy(o.p).addScaledVector(isikYon, 26); isik.target.position.copy(o.p); isik.target.updateMatrixWorld();
  if (G.kip === 'oyun' && G.yonetmen.asama === 'yol' && G.gorunum === G.sektor) { const b = BOLUMLER[G.sektor].gok, s = BOLUMLER[G.sektor + 1]?.gok.uzak || 16; gok.konum(gok.bh, lerp(b.uzak, lerp(b.uzak, s, 0.35), G.ilerleme || 0), b.egim, b.yatis); }
  gok.ciz(kam, G.rt); hat.ciz(sahne, kam, innerWidth, innerHeight);
}
G.adim = adim; G.resim = resim;

// ------------------------------------------------------------------ açılış
const cubuk = document.querySelector('#yukle u'); const bekle = () => new Promise(c => { let b = false; const f = () => { if (!b) { b = true; c(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
let son = 0;
function kare(t) { requestAnimationFrame(kare); if (G.test?.elle) return; const ms = t - son; son = t; if (!(ms > 0)) return; const d = Math.min(0.045, ms / 1000); G.sonMs = ms; kaliteIzle(ms); try { adim(d); resim(d); G.ui.guncelle(d); G.ses.guncelle(d); } catch (e) { G.hata.push(e.stack || String(e)); if (G.hata.length < 4) console.error(e); } }
(async () => {
  cubuk.style.width = '12%'; await bekle(); await cizim.yukle(); cubuk.style.width = '55%'; await bekle(); G.kaliteUygula(); gorunumKur(0); cubuk.style.width = '75%'; await bekle(); G.oyuncu.sifirla();
  // bütün gölgelendiricileri önden derle ki oyunda takılma olmasın
  cizim.basla(); for (const ad of cizim.kume.keys()) cizim.ciz(ad, _a.set(0, 0, -200), null, 0.01); cizim.bitir(); for (const s of [efekt.isin, efekt.kure]) { s.g.instanceCount = 1; s.mesh.visible = true; } efekt.izM.visible = true; G.oyuncu.kabuk.visible = true; kameraGuncelle(0.016); try { await r.compileAsync(sahne, kam); } catch { /* eski tarayıcı */ } resim(0.016); cubuk.style.width = '100%'; await document.fonts?.ready; await bekle();
  menuAc(); son = performance.now(); requestAnimationFrame(kare); document.getElementById('yukle').classList.add('git'); G.hazir = true;
})().catch(e => { G.hata.push(e.stack || String(e)); console.error(e); document.querySelector('#yukle p').textContent = 'Açılamadı: tarayıcında WebGL 2 gerekli'; });
window.OYUN = G;
