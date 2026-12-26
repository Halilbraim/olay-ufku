// Evrim ve kart testi: her kart en üst düzeyde, her evrim ve her gemi ayrı ayrı 45 oyun saniyesi denenir.
//   node test/evrim.mjs
import { ac, BOT } from './tarayici.mjs';
const { b, p, hata } = await ac({ en: 640, boy: 360 });
const r = await p.evaluate(async BOT => {
  const G = OYUN, son = []; (0, eval)(BOT); G.test.elle = 1; G.test.olumsuz = 1;
  const E = { kuasar: { tetik: 4, delici: 2, namlu: 4, kuasar: 1 }, supernova: { patlayici: 3, kritik: 3, supernova: 1, namlu: 4 }, firtina: { zincir: 3, dron: 3, firtina: 1 }, meteor: { fuze: 4, baslik: 2, meteor: 1 }, ufuk: { kalkan: 4, hayalet: 2, ufuk: 1 } };
  E.hepsi = Object.assign({}, ...Object.values(E), { bicak: 3, lazer: 3, ayna: 2, nano: 3, zaman: 3, kutle: 3 }); delete E.hepsi.kuasar; E.hepsiKuasar = { ...E.hepsi, kuasar: 1 };
  let g = 0; const gemi = ['gemi1', 'gemi2', 'gemi3'];
  for (const [ad, kart] of Object.entries(E)) for (const s of [0, 2]) for (const boss of [0, 1]) {
    G.kayit.gemi = gemi[g++ % 3]; G.oyuncu.tur = G.kayit.gemi; G.hata.length = 0; G.test.bossaGec = boss; G.basla(s); G.don.kart = { ...kart }; G.don.S = G.don.hesapla(); G.test.olumsuz = 1; let t = 0, en = 0, kare = 0;
    try { for (; t < 45 && G.kip !== 'son'; t += 1 / 60) { const a = performance.now(); G.adim(1 / 60); if (++kare % 20 === 0) G.resim(1 / 60); en = Math.max(en, performance.now() - a); if (kare % 600 === 0) await new Promise(r => setTimeout(r)); } } catch (e) { son.push(`${ad} S${s + 1} boss${boss} t=${t.toFixed(1)}: ${e.stack.split('\n').slice(0, 4).join(' | ')}`); }
    son.push(`${ad.padEnd(12)} S${s + 1} boss${boss} ${G.kayit.gemi} skor ${String(G.skor).padStart(7)} yok ${G.oldurme} iz ${G.efekt.izler.filter(z => z.dolu).length} enUzun ${en.toFixed(0)}ms ${G.hata[0] || ''}`);
  }
  return son;
}, BOT).catch(e => [String(e).slice(0, 1500)]);
console.log(r.join('\n')); if (hata.length) console.log([...new Set(hata)].slice(0, 4).join('\n')); await b.close();
