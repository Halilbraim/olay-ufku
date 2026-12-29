// Hikâye denetimi: bot her sektörü baştan boss'un sonuna kadar uçar; söylenen her replik sırasıyla yazılır.
//   node test/hikaye.mjs [sektör] [-v]   sektör verilmezse dördü birden (ayrı sekmelerde); -v bütün replikleri döker
// Bakılan: üst üste binen replik yok, her sahne en az bir kez duyuluyor, replik ekranda okunacak kadar kalıyor, kuyruk birikmiyor.
import { ac, BOT } from './tarayici.mjs';
const say = process.argv.slice(2).filter(a => a[0] !== '-'), sec = say.length ? say.map(Number) : [0, 1, 2, 3], yaz = process.argv.includes('-v'); let kaldi = 0;
const tek = async s => {
  const { b, p, hata } = await ac({ en: 640, boy: 360 }), r = await p.evaluate(async (BOT, s) => {
    const G = OYUN; (0, eval)(BOT); G.test.hikaye = 1; G.test.yazi = 1; G.test.olumsuz = 1; G.test.iz2 = []; G.kayit.duyuldu = {}; G.kayit.kutu = {}; G.kayit.kosu = 0; G.test.tohum = 11 + s; G.basla(s);
    const L = [], U = G.ui, eski = U.telsiz.bind(U); let t = 0, son = null, enKuyruk = 0; U.telsiz = (ad, y, tur, sn, ...x) => { L.push({ t: +t.toFixed(1), u: +G.ilerleme.toFixed(2), a: G.yonetmen.asama, ad, y, sn: +sn.toFixed(1), bin: son && t < son ? +(son - t).toFixed(1) : 0 }); son = t + sn; return eski(ad, y, tur, sn, ...x); };
    const t0 = performance.now(); while (G.kip !== 'gecis' && G.kip !== 'son' && t < 420 && performance.now() - t0 < 80000) { for (let i = 0; i < 60; i++) { G.adim(1 / 60); t += 1 / 60; } enKuyruk = Math.max(enKuyruk, G.hikaye.kuyruk.length); if (Math.floor(t) % 20 === 0) await new Promise(r => setTimeout(r, 0)); }
    return { L, t: Math.round(t), kip: G.kip, enKuyruk, soz: G.test.iz2.length, kalan: G.hikaye.kuyruk.map(q => q.y) };
  }, BOT, s); await b.close();
  const D = r.L, sor = []; if (r.kip !== 'gecis' && r.kip !== 'son') sor.push('sektör bitmedi: ' + r.kip); for (const l of D) { if (l.bin > 0.2) sor.push(`üst üste: ${l.t} sn "${l.y.slice(0, 40)}" (${l.bin} sn erken)`); if (l.y.length / l.sn > 24) sor.push(`hızlı: "${l.y.slice(0, 40)}" ${(l.y.length / l.sn).toFixed(0)} harf/sn`); if (/[áéíóúýőű]|undefined|NaN|\[object/.test(l.y)) sor.push(`bozuk yazı: "${l.y}"`); } if (D.length < 8) sor.push('az replik: ' + D.length); if (r.enKuyruk > 5) sor.push('kuyruk birikti: ' + r.enKuyruk); sor.push(...hata);
  const top = D.reduce((a, l) => a + l.sn, 0); console.log(`\nsektör ${s}: ${r.t} sn, ${D.length}/${r.soz} replik söylendi, konuşma payı %${(100 * top / r.t).toFixed(0)}, en uzun kuyruk ${r.enKuyruk} ${sor.length ? '\n  ' + sor.join('\n  ') : '-> tamam'}`); if (yaz) for (const l of D) console.log(`  ${String(l.t).padStart(6)} ${l.a.padEnd(8)} ${l.u}  ${l.ad}: ${l.y}  [${l.sn}]`); if (sor.length) kaldi++;
};
await Promise.all(sec.map(tek)); console.log(kaldi ? 'Hikâye: KALDI' : 'Hikâye: GEÇTİ'); process.exit(kaldi ? 1 : 0);
