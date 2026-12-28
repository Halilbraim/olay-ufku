// Denge testi: botlar oyunu baştan sona hızlandırılmış oynar, süre/seviye/hasar dökümü verir.
//   node test/denge.mjs [olumsuz|olumlu] [koşu sayısı] [sektör]     (aynı anda en çok 4 Chrome)
import { ac, BOT } from './tarayici.mjs';
const [kipi = 'olumsuz', n = '3', bas = '0', sakar = '0', hangar = '{}'] = process.argv.slice(2);
const kos = async i => {
  const { b, p, hata } = await ac({ en: 640, boy: 360 }); const t0 = Date.now(); let r;
  try {
    r = await p.evaluate(async (BOT, ol, bas, sakar, hangar) => {
      (0, eval)(BOT); const G = OYUN; G.test.sakar = sakar; G.kayit.hangar = JSON.parse(hangar); G.test.elle = 1; G.test.olumsuz = ol ? 1 : 0; G.basla(bas); G.test.iz = []; const kayit = []; let e = { s: bas, a: '' }, t = 0, son = 0, adimMs = 0, enUzun = 0; const t0 = performance.now(); let once = 0, tur = {};
      while (performance.now() - t0 < 50000) {
        const k0 = performance.now(); G.adim(1 / 60); const k = performance.now() - k0; if (k > enUzun && G.kip === 'oyun') enUzun = k; t += 1 / 60; const a = G.yonetmen.asama;
        if (a !== e.a || G.sektor !== e.s) { const top = Object.values(G.test.alinan || {}).reduce((x, y) => x + y, 0) + (G.ist.hasar || 0); if (e.a) kayit.push(`S${e.s + 1} ${e.a}: ${(G.ist.sure - son).toFixed(0)}sn sv${G.don.seviye} hasar${Math.round(top - once)} hp${Math.round(G.oyuncu.hp)}${G.test.iz?.length ? '  [' + G.test.iz.splice(0).join(' ') + ']' : ''}`); son = G.ist.sure; once = top; e = { s: G.sektor, a }; }
        if (G.kip === 'oldu' || G.kip === 'son' || G.hata.length) break; if (((t * 60) | 0) % 400 === 0) await new Promise(r => setTimeout(r));
      }
      return { kayit, kip: G.kip, yer: `S${G.sektor + 1} ${G.yonetmen.asama} ${G.boss ? G.boss.ad + ' %' + Math.round((100 * G.boss.hp) / G.boss.mhp) : ''}`, sure: Math.round(G.ist.sure), sv: G.don.seviye, skor: G.skor, hurda: Math.round(G.hurda), tur: Object.fromEntries(Object.entries(G.test.alinan || {}).map(([a, b]) => [a, Math.round(b)])), kart: G.don.kart, isabet: Math.round((100 * G.ist.isabet) / Math.max(1, G.ist.atis)) + '%', ortMs: ((performance.now() - t0) / (t * 60)).toFixed(2), enUzun: enUzun.toFixed(0), hata: G.hata.slice(0, 2) };
    }, BOT, kipi === 'olumsuz', +bas, +sakar, hangar);
  } catch (e) { r = { cokme: String(e).slice(0, 600) }; }
  await b.close(); console.log(`--- koşu ${i + 1} (${((Date.now() - t0) / 1000).toFixed(0)} sn)\n` + (r.kayit || []).join('\n')); delete r.kayit; console.log(JSON.stringify(r)); if (hata.length) console.log([...new Set(hata)].slice(0, 2).join('\n').slice(0, 1500));
};
await Promise.all(Array.from({ length: Math.min(4, +n) }, (_, i) => kos(i)));
