// Rota testi: her yol, her sürpriz olay ve her karşılaşma, izin verildiği bütün sektörlerde hatasız çalışıp bitiyor mu? Ayrımlar her koşuda farklı mı?
//   node test/rota.mjs      hata varsa çıkış kodu 1
import { ac, BOT } from './tarayici.mjs';
let kotu = 0; const bak = (ad, d, ek = '') => { console.log((d ? 'GEÇTİ ' : 'KALDI ') + ad + (ek !== '' ? '  (' + ek + ')' : '')); if (!d) kotu++; };
const kos = async (ad, f, ...a) => { const { b, p, hata } = await ac({ en: 640, boy: 360 }); try { return { r: await p.evaluate(f, BOT, ...a), hata: [...new Set(hata)] }; } catch (e) { return { r: null, hata: [ad + ': ' + String(e).slice(0, 700)] }; } finally { await b.close(); } };

// planı doğrudan dene: çizim yok, yalnız mantık
const plan = kos('plan', async () => {
  const { Plan, YOLLAR, BUTCE } = await import('/src/rota.js'); const say = new Set(), yol = {}; let hafifYok = 0, tekrar = 0, bos = 0;
  for (let t = 0; t < 400; t++) { const p = new Plan(t * 7919 + 1); const iz = []; for (let s = 0; s < 4; s++) for (let k = 0; k < 2; k++) { const once = p.yol.at(-1), l = p.sun(s, 3 - (t % 5 === 0)); if (l.length !== 3 - (t % 5 === 0) || new Set(l).size !== l.length || l.some(a => !YOLLAR[a])) bos++; if (!l.some(a => YOLLAR[a].teh === 1)) hafifYok++; if (l.includes(once)) tekrar++; p.yol.push(l[(t + s + k) % l.length]); for (const a of l) { yol[a] = (yol[a] || 0) + 1; if ((YOLLAR[a].en || 0) > s) bos++; } iz.push(l.join()); } say.add(iz.join('|') + p.olay.join()); }
  const a = new Plan(42), b = new Plan(42); const ayni = JSON.stringify([a.olay, a.sun(0, 3), a.karsi(0, 700, null)]) === JSON.stringify([b.olay, b.sun(0, 3), b.karsi(0, 700, null)]); return { farkli: say.size, hafifYok, tekrar, bos, yol, ayni };
});
// bir yolu ya da olayı verilen sektörde baştan sona oynat
const oynat = (BOT, isler) => { (0, eval)(BOT); const G = OYUN, cikis = []; G.test.elle = 1; G.test.olumsuz = 1; return (async () => {
  const { parca, YOLLAR, KARSI, ayrim } = await import('/src/rota.js'), { olay } = await import('/src/olay.js');
  for (const [tur, ad, s] of isler) {
    G.test.sessiz = true; G.basla(s); G.test.olumsuz = 1; G.don.kart = { namlu: 2, hasar: 2 + s, tetik: 1 + s }; G.don.S = G.don.hesapla(); const Y = G.yonetmen, P = G.plan; let bitti = false; G.test.olay = tur === 'olay' ? ad : null; G.test.yol = tur === 'ayrim' ? ad : null; G.test.iz = [];
    Y.s = (function* () { yield 1; if (tur === 'yol') yield* parca(Y, s, P, ad, 700 + s * 500); else if (tur === 'olay') yield* olay(Y, s, P); else if (tur === 'karsi') yield* P.oyna(ad, s); else { const k = yield* ayrim(Y, s, P); G.test.iz.push(k); } bitti = true; yield 9999; })(); let i = 0, nan = 0, kare = 0;
    for (; i < 60 * 150 && !bitti && !G.hata.length; i++) { G.adim(1 / 60); if (i % 7 === 0) G.ui.guncelle(0.1); if (i % 40 === 0) { G.resim(1 / 60); kare = Math.max(kare, G.hedefler.length); for (const h of G.hedefler) if (!Number.isFinite(h.p.x + h.p.y + h.p.z + h.q.w + h.ton[0] + h.ton[1] + h.ton[2] + (h.ton2?.[0] || 0))) nan++; if (!Number.isFinite(G.oyuncu.p.x + G.oyuncu.hp)) nan++; } if (i % 300 === 0) await new Promise(r => setTimeout(r)); }
    cikis.push({ tur, ad, s, sn: Math.round(i / 60), bitti, nan, kare, iz: G.test.iz.join(' '), hata: G.hata.splice(0).slice(0, 1) });
  } return cikis; })(); };
const Y = { damar: 0, av: 0, mezarlik: 0, firtina: 0, labirent: 0, sessiz: 0, filo: 0, anafor: 1 }, O = ['konvoy', 'kuyruklu', 'altin', 'as1', 'as2'], K = { cift: 0, perde: 0, makas: 0, avci: 0, mayin: 0, mayinSuru: 0, sarmal: 0, kapilar: 0, kusatma: 0, elit0: 0, pusu: 1, taretler: 1, nisanciHat: 1, elitler: 1, ikizKale: 2, tasiyici: 2, kaleElit: 3 };
const is = []; for (const [a, m] of Object.entries(Y)) for (const s of [m, 3]) is.push(['yol', a, s]); for (const a of O) for (const s of [0, 3]) is.push(['olay', a, s]); for (const [a, m] of Object.entries(K)) for (const s of new Set([m, 3])) is.push(['karsi', a, s]); for (const s of [0, 2]) is.push(['ayrim', 'damar', s]);
const N = 4, parcalar = await Promise.all([plan, ...Array.from({ length: N }, (_, i) => kos('oynat' + i, oynat, is.filter((_, j) => j % N === i)))]);
const pl = parcalar[0].r; bak('koşular birbirinden farklı', pl?.farkli >= 398, pl?.farkli + ' / 400'); bak('her ayrımda bir hafif yol var', pl?.hafifYok === 0, pl?.hafifYok); bak('uçulan yol hemen ardından sunulmaz', pl?.tekrar === 0, pl?.tekrar); bak('sunulan yollar ayrı ve izinli', pl?.bos === 0, pl?.bos); bak('sekiz yolun hepsi çıkar', Object.keys(pl?.yol || {}).length === 8, JSON.stringify(pl?.yol)); bak('aynı tohum aynı plan', !!pl?.ayni);
for (const { r, hata } of parcalar.slice(1)) { for (const c of r || []) bak(`${c.tur} ${c.ad} S${c.s + 1}`, c.bitti && !c.nan && !c.hata.length, `${c.sn} sn, en çok ${c.kare} cisim${c.iz ? ', ' + c.iz : ''}${c.hata.length ? ' ' + c.hata[0].slice(0, 500) : ''}`); if (!r || hata.length) bak('tarayıcı', false, hata.join(' | ').slice(0, 1200)); }
console.log(kotu ? `${kotu} denetim kaldı` : 'hepsi geçti'); process.exitCode = kotu ? 1 : 0;
