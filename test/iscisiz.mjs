// Worker'a izin vermeyen ortamlarda (bazı gömülü sayfalar) sesler ana iş parçacığında üretilebiliyor mu?
//   node test/iscisiz.mjs
import puppeteer from 'puppeteer-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, defaultViewport: { width: 1280, height: 720 }, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage(), hata = []; p.on('pageerror', e => hata.push(e.message)); await p.evaluateOnNewDocument(() => { window.Worker = function () { throw new Error('engelli'); }; });
await p.goto(pathToFileURL(resolve('dist/index.html')).href); await p.waitForFunction('window.OYUN?.hazir', { timeout: 40000 }); const t0 = Date.now(); const oldu = await p.waitForFunction('OYUN.ses.bek.length === 0', { timeout: 30000 }).then(() => true, () => false);
const r = await p.evaluate(() => { const s = OYUN.ses; s.baslat(); return { cesit: Object.values(s.ham).reduce((a, x) => a + x.filter(Boolean).length, 0), hata: OYUN.hata }; }); await b.close();
const iyi = oldu && r.cesit > 150 && !r.hata.length && !hata.length; console.log(`${iyi ? 'GEÇTİ' : 'KALDI'} işçisiz üretim: ${r.cesit} ses, ${((Date.now() - t0) / 1000).toFixed(1)} sn`, r.hata[0] || hata[0] || ''); process.exit(iyi ? 0 : 1);
