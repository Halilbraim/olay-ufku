// Ekran görüntüsü alır; oyun saati çizim yapılmadan ileri sarılır, böylece beklemek gerekmez.
//   node test/cek.mjs <iş.json>     iş: [{ad, kur, sn:[...], en, boy}]   işler tek Chrome'da sırayla çalışır
import { ac, BOT } from './tarayici.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
mkdirSync('test/cikti', { recursive: true });
const is = JSON.parse(readFileSync(process.argv[2], 'utf8'));
await Promise.all(Array.from({ length: Math.min(3, is.length) }, async (_, w) => {
  for (let i = w; i < is.length; i += 3) {
    const { ad, kur = '', sn = [2], en = 1600, boy = 900 } = is[i], { b, p, hata } = await ac({ en, boy });
    try {
      await p.evaluate(async k => { OYUN.test = { ...(OYUN.test || {}), elle: 1 }; await (0, eval)('(async()=>{' + k + '\n})()'); OYUN.test.elle = 1; }, (kur.includes('BOT;') ? kur.replaceAll('BOT;', BOT + ';') : kur));
      let o = 0; for (const [j, s] of sn.entries()) {
        await p.evaluate(async (n, s) => { const G = OYUN; for (let i = 0; i < n; i++) { G.adim(1 / 60); if (i % 6 === 0) G.ui.guncelle(0.1); if (i % 240 === 239) await 0; } G.hasarEfekt = G.beyaz = 0; /* ileri sararken çizim yok, sönmeyen parlama birikmesin */ for (let i = 0; i < 3; i++) { G.adim(1 / 60); G.resim(1 / 60); G.ui.guncelle(1 / 60); } }, Math.round((s - o) * 60), s); o = s;
        await p.evaluate(() => new Promise(r => { const G = OYUN; G.adim(1 / 60); G.resim(1 / 60); G.ui.guncelle(1 / 60); requestAnimationFrame(() => { G.adim(1 / 60); G.resim(1 / 60); G.ui.guncelle(1 / 60); document.getElementById('yukle').style.display = 'none'; for (const a of document.getAnimations()) { try { a.finish(); } catch { /* sonsuz animasyon */ } } if (!OYUN.test.yazi) document.getElementById('duyuru').style.visibility = 'hidden'; r(); }); }));
        await p.screenshot({ path: `test/cikti/${ad}${j || ''}.jpg`, type: 'jpeg', quality: 84 });
      }
      console.log(ad, JSON.stringify(await p.evaluate(() => ({ kip: OYUN.kip, sv: OYUN.don.seviye, hata: OYUN.hata.slice(0, 2), hedef: OYUN.hedefler.length, mermi: OYUN.mermiler.length, hp: Math.round(OYUN.oyuncu.hp), skor: OYUN.skor, boss: OYUN.boss?.ad }))));
    } catch (e) { console.log(ad, 'HATA', String(e).slice(0, 900)); }
    if (hata.length) console.log(ad, [...new Set(hata)].slice(0, 3).join('\n').slice(0, 2500));
    await b.close();
  }
}));
