// Açılış profili: derlenmiş dosya açılırken ana iş parçacığında en çok süre alan işlevler ve ses işçisinin durumu.
//   node test/acilis.mjs
import puppeteer from 'puppeteer-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, defaultViewport: { width: 1920, height: 1080 }, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage(), hata = []; p.on('pageerror', e => hata.push(e.message)); const c = await p.createCDPSession(); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start');
const t0 = Date.now(); await p.goto(pathToFileURL(resolve('dist/index.html')).href); const t1 = Date.now(); await p.waitForFunction('window.OYUN?.hazir || window.OYUN?.hata?.length', { timeout: 40000 }); const t2 = Date.now();
const { profile: P } = await c.send('Profiler.stop'), ad = new Map(P.nodes.map(n => [n.id, n])), ust = new Map(); for (const n of P.nodes) for (const k of n.children || []) ust.set(k, n.id); const oz = new Map(), top = new Map();
P.samples.forEach((s, i) => { const d = P.timeDeltas[i] / 1000, isim = n => `${n.callFrame.functionName || '(adsız)'}:${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber}`; const n = ad.get(s); oz.set(isim(n), (oz.get(isim(n)) || 0) + d); const g = new Set(); for (let k = s; k; k = ust.get(k)) { const y = isim(ad.get(k)); if (!g.has(y)) { g.add(y); top.set(y, (top.get(y) || 0) + d); } } });
const yaz = (b, m, n) => console.log(b + '\n' + [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([a, t]) => `  ${t.toFixed(0).padStart(6)} ms  ${a}`).join('\n')); console.log(`sayfa ${t1 - t0} ms, hazır ${t2 - t0} ms`); yaz('kendi süresi', oz, 14); yaz('toplam süre', top, 26);
await new Promise(r => setTimeout(r, 5000)); console.log('ses:', await p.evaluate(() => { const s = OYUN.ses; return JSON.stringify({ isciCalisti: !!s.canliIsci, isciBitti: s.isci === null, tur: Object.keys(s.ham).length, cesit: Object.values(s.ham).reduce((a, x) => a + x.filter(Boolean).length, 0), hata: OYUN.hata }); })); if (hata.length) console.log(hata.slice(0, 3)); await b.close();
