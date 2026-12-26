// Canlı linki (GitHub Pages) gerçek tarayıcıda açar, oyunu düğmesinden başlatır, sesleri ve hataları denetler.
//   node test/canli.mjs [adres]      görüntüler: test/cikti/canli_*.jpg
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const ADRES = process.argv[2] || 'https://halilbraim.github.io/olay-ufku/'; mkdirSync('test/cikti', { recursive: true });
const HAM = /\/src\/(stil\.css|ana\.js)/; // kökteki ham sayfa dist'e geçerken bunları boşuna ister; oyun açılmazsa test yine kalır
let kotu = false;
for (const [ad, ekran] of [['bilgisayar', { width: 1600, height: 900 }], ['telefon', { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true, isLandscape: true }]]) {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, defaultViewport: ekran, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'] });
  const p = await b.newPage(), hata = []; p.on('pageerror', e => hata.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !HAM.test(m.text() + m.location()?.url)) hata.push(m.text().slice(0, 200)); }); p.on('requestfailed', r => { if (!HAM.test(r.url())) hata.push('istek: ' + r.url().slice(0, 120)); });
  const t = Date.now(), y = await p.goto(ADRES, { timeout: 40000 }); const hazir = await p.waitForFunction('window.OYUN?.hazir', { timeout: 40000 }).then(() => true, () => false), sn = ((Date.now() - t) / 1000).toFixed(1); let r = {};
  if (hazir) {
    await new Promise(r => setTimeout(r, 1500)); await p.screenshot({ path: `test/cikti/canli_${ad}_menu.jpg`, type: 'jpeg', quality: 85 });
    const d = await p.evaluateHandle(() => [...document.querySelectorAll('button')].find(x => /Uçuşa başla/.test(x.textContent))); ekran.hasTouch ? await d.asElement().tap() : await d.asElement().click();
    await new Promise(r => setTimeout(r, 7000)); await p.screenshot({ path: `test/cikti/canli_${ad}_oyun.jpg`, type: 'jpeg', quality: 85 });
    r = await p.evaluate(() => ({ kip: OYUN.kip, ses: Object.values(OYUN.ses.ham).reduce((a, x) => a + x.filter(Boolean).length, 0), hata: OYUN.hata }));
  }
  const iyi = (y.status() === 200 || ADRES.startsWith("file:")) && hazir && r.kip === 'oyun' && r.ses > 150 && !r.hata.length && !hata.length; kotu ||= !iyi; console.log(`${iyi ? 'GEÇTİ' : 'KALDI'} ${ad}: HTTP ${y.status()}, açılış ${sn} sn, kip ${r.kip}, ${r.ses} ses`, [...(r.hata || []), ...hata].slice(0, 3).join(' | ')); await b.close();
}
process.exit(kotu ? 1 : 0);
