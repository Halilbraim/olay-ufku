// Telefon benzetimi: dokunmatik ekran, yavaşlatılmış işlemci, tümleşik ekran kartı. Açılış süresini ve kare süresini ölçer.
// Gerçek telefon yerine geçmez; iki derlemeyi aynı şartta kıyaslamak içindir.
//   node test/mobil.mjs [dosya] [sektörler: 0,2] [işlemci yavaşlatma: 4]
import puppeteer from 'puppeteer-core';
import { BOT } from './tarayici.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [dosya = 'dist/index.html', sek = '0,2', yavas = 4] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_low_power_gpu', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const p = await b.newPage(), hata = []; p.on('pageerror', e => hata.push(e.message)); p.on('console', m => { if (['error', 'warn'].includes(m.type())) hata.push(m.text().slice(0, 300)); });
await p.emulate({ viewport: { width: 852, height: 393, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
await p.emulateCPUThrottling(+yavas);
const t0 = Date.now(); await p.goto(pathToFileURL(resolve(dosya)).href); await p.waitForFunction('window.OYUN?.hazir || window.OYUN?.hata?.length', { timeout: 90000 }); console.log(`${dosya}: açılış ${Date.now() - t0} ms (işlemci ${yavas}x yavaş)`);
const r = await p.evaluate(async (BOT, SEK) => {
  const G = OYUN; (0, eval)(BOT); G.test.olumsuz = 1; G.girdi.dokunAc?.(); G.ses.baslat(); const son = [];
  let js = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => { const n = performance.now(); f(t); js += performance.now() - n; });
  for (const s of SEK) { G.basla(s); const k = [], bas = performance.now(); let o = bas; js = 0; let kn = 0; await new Promise(c => { const f = () => { const n = performance.now(); k.push([n - bas, n - o]); o = n; kn++; n - bas < 13000 ? requestAnimationFrame(f) : c(); }; requestAnimationFrame(f); });
    const y = k.filter(x => x[0] > 7000).map(x => x[1]).sort((a, b) => a - b), q = f => y[Math.floor(f * (y.length - 1))].toFixed(1), t = document.getElementById('tuval'); son.push(`sektör ${s + 1}: ort ${(y.reduce((a, b) => a + b, 0) / y.length).toFixed(1)} ms  %95 ${q(0.95)}  en uzun ${q(1)}  işlemci ${(js / kn).toFixed(1)}  ilk 7 sn ort ${(7000 / k.filter(x => x[0] <= 7000).length).toFixed(1)}  tuval ${t.width}x${t.height} ${JSON.stringify(G.kaliteOku())}`); }
  return [...son, 'oyun hatası: ' + (G.hata[0] || 'yok')];
}, BOT, sek.split(',').map(Number)).catch(e => [String(e).slice(0, 500)]);
console.log(r.join('\n')); if (hata.length) console.log([...new Set(hata)].slice(0, 4).join('\n')); await b.close();
