// Mini boss, ödül ve son seviye testi: her mini boss izin verildiği ilk ve son sektörde yenilebiliyor mu, bir tam seviye veriyor mu; boss dört seviye veriyor mu; seviye 40'ta duruyor mu?
//   node test/mini.mjs      hata varsa çıkış kodu 1
import { ac, BOT } from './tarayici.mjs';
let kotu = 0; const bak = (ad, d, ek = '') => { console.log((d ? 'GEÇTİ ' : 'KALDI ') + ad + (ek !== '' ? '  (' + ek + ')' : '')); if (!d) kotu++; };
const kos = async (ad, f, ...a) => { const { b, p, hata } = await ac({ en: 640, boy: 360 }); try { return { r: await p.evaluate(f, BOT, ...a), hata: [...new Set(hata)] }; } catch (e) { return { r: null, hata: [ad + ': ' + String(e).slice(0, 700)] }; } finally { await b.close(); } };

const oynat = (BOT, isler) => { (0, eval)(BOT); const G = OYUN, cikis = [], TIP = { kuasar: 0 }; G.test.elle = 1; return (async () => {
  const { mini } = await import('/src/mini.js'), { olay } = await import('/src/olay.js'), bot = G.test.bot;
  // sektörün ortasındaki sıradan bir uçuşun donanımı
  const hazirla = s => { G.test.sessiz = true; G.basla(s); G.test.olumsuz = 1; G.don.seviye = 3 + s * 8; G.don.kart = { namlu: Math.min(4, 1 + s), hasar: 1 + s, tetik: 1 + s, dron: s }; G.don.S = G.don.hesapla(); G.test.iz = []; };
  for (const [tur, ad, s] of isler) {
    hazirla(s); const Y = G.yonetmen; let bitti = false, sv0 = 0, sus = tur === 'kacan', gorundu = 0; G.test.bot = (g, d) => { bot(g, d); if (sus) { g.ates = g.fuze = g.bomba = false; } }; if (sus) { G.don.kart = {}; G.don.S = G.don.hesapla(); } G.test.olay = tur === 'as' ? ad : null;
    if (tur === 'boss') G.test.bossaGec = 1; else Y.s = (function* () { yield 1; sv0 = G.don.seviye; if (tur === 'as') yield* olay(Y, s, G.plan); else yield* mini(Y, s, ad); bitti = true; yield 9999; })();
    let i = 0, nan = 0, kart0 = 0, t0 = 0, sure = 0, bosta = 0; const kartS = () => Object.values(G.don.kart).reduce((a, b) => a + b, 0);
    for (; i < 60 * 260 && !bitti && !G.hata.length; i++) {
      G.adim(1 / 60); if (i % 7 === 0) G.ui.guncelle(0.1); if (G.mini || G.boss) { if (!gorundu) { gorundu = 1; t0 = i; sv0 = G.don.seviye; } sure = (i - t0) / 60; }
      if (tur === 'boss' && gorundu && G.boss?.olu && !kart0) { kart0 = 1; sv0 = G.don.seviye; } if (tur === 'boss' && kart0 && !G.boss && ++bosta > 200) bitti = true;
      if (i % 40 === 0) { G.resim(1 / 60); for (const h of G.hedefler) if (!Number.isFinite(h.p.x + h.p.y + h.p.z + h.q.w + h.ton[0])) nan++; if (!Number.isFinite(G.don.xp)) nan++; } if (i % 300 === 0) await new Promise(r => setTimeout(r));
    }
    for (let k = 0; k < 240; k++) G.adim(1 / 60); cikis.push({ tur, ad, s, sure: Math.round(sure), bitti, gorundu, nan, kazanc: G.don.seviye - sv0, kalan: !!G.mini, hasar: Math.round(Object.values(G.test.alinan || {}).reduce((a, b) => a + b, 0)), hata: G.hata.splice(0).slice(0, 1) }); G.test.alinan = {}; G.test.bossaGec = 0; G.boss = null;
  } return cikis; })(); };
const mantik = async BOT => { (0, eval)(BOT); const G = OYUN, { Plan } = await import('/src/rota.js'), { MINI } = await import('/src/mini.js'), { KARTLAR, SON_SEVIYE } = await import('/src/yukseltme.js'); G.test.elle = 1; G.basla(0); const d = G.don, o = {};
  let tekrar = 0, erken = 0; const cik = new Set(); for (let t = 0; t < 300; t++) { const m = new Plan(t * 7919 + 1).mini; if (m.length !== 8) erken++; m.forEach((k, i) => { cik.add(k); if (MINI[k].en > i >> 1) erken++; if (i && m[i - 1] === k) tekrar++; }); } Object.assign(o, { tekrar, erken, cik: cik.size, hepsi: Object.keys(MINI).length });
  d.sifirla(); d.xpEkle(1e5); o.sv = d.seviye; o.bek = d.bekleyen; const b0 = d.bekleyen; d.xpEkle(d.gereken()); o.sonra = [d.seviye, d.bekleyen - b0]; o.son = SON_SEVIYE;
  d.sifirla(); let n = 0; while (d.cek(3).length && n < 200) { d.al(d.cek(3)[0]); n++; } o.kart = n; // toplanabilecek kart sayısı
  d.sifirla(); d.seviye = 9; d.xp = 5; o.tam = []; for (const k of [1, 4]) { const s = d.seviye; d.xpEkle(d.seviyeXp(k)); o.tam.push(d.seviye - s); } return o; };
const M = { devKaya: 0, ikiz: 0, mayinAna: 0, demirKale: 0, keskinGoz: 1, kovan: 1 }, is = [];
for (const [a, m] of Object.entries(M)) for (const s of [m, 3]) is.push(['mini', a, s]); for (const [a, s] of [['as1', 0], ['as2', 3]]) is.push(['as', a, s]); for (let s = 0; s < 4; s++) is.push(['boss', 'boss', s]); is.push(['kacan', 'devKaya', 3], ['kacan', 'demirKale', 0]);
const N = 4, [m, ...p] = await Promise.all([kos('mantık', mantik), ...Array.from({ length: N }, (_, i) => kos('oynat' + i, oynat, is.filter((_, j) => j % N === i)))]), r = m.r || {};
bak('mini boss sırası kurallı', r.tekrar === 0 && r.erken === 0 && r.cik === r.hepsi, JSON.stringify([r.tekrar, r.erken, r.cik])); bak('seviye sonda durur', r.sv === r.son && r.bek === r.son - 1 && r.sonra?.[0] === r.son && r.sonra?.[1] === 0, `${r.sv} / ${r.son}, sonra ${r.sonra}`); bak('son seviyeye yetecek kart var', r.kart >= r.son + 1, r.kart); bak('ödül tam seviye eder', r.tam?.[0] === 1 && r.tam?.[1] === 4, r.tam);
if (m.hata.length) bak('tarayıcı', false, m.hata.join(' | ').slice(0, 900));
for (const { r, hata } of p) { for (const c of r || []) { const en = { mini: 1, as: 1, boss: 4, kacan: 0 }[c.tur]; bak(`${c.tur} ${c.ad} S${c.s + 1}`, c.bitti && c.gorundu && !c.nan && !c.kalan && !c.hata.length && c.kazanc >= en, `${c.sure} sn, +${c.kazanc} seviye, hasar ${c.hasar}${c.hata.length ? ' ' + c.hata[0].slice(0, 500) : ''}`); } if (!r || hata.length) bak('tarayıcı', false, hata.join(' | ').slice(0, 1200)); }
console.log(kotu ? `${kotu} denetim kaldı` : 'hepsi geçti'); process.exitCode = kotu ? 1 : 0;
