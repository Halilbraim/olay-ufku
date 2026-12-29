// Hız testi: derlenmiş dosyayı file:// ile açar, botla gerçek zamanlı oynatır, kare sürelerini ölçer.
//   node test/hiz.mjs [yuksek|dusuk] [dosya] [sektörler: 0,1,2,3] [ileri sn]    ileri: ölçmeden önce oyunu o kadar sar (kalabalık anı ölçmek için); yuksek: RTX, dusuk: tümleşik ekran kartı; dosya: başka bir derleme (eskiyle kıyas için)
import puppeteer from 'puppeteer-core';
import { BOT } from './tarayici.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
for (const kart of process.argv[2] ? [process.argv[2]] : ['yuksek', 'dusuk']) {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, defaultViewport: { width: 1920, height: 1080 }, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', kart === 'yuksek' ? '--force_high_performance_gpu' : '--force_low_power_gpu', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const p = await b.newPage(), hata = [], ag = []; p.on('pageerror', e => hata.push(e.message)); p.on('console', m => { if (['error', 'warn'].includes(m.type())) hata.push(m.text().slice(0, 300)); }); p.on('request', r => { if (/^https?:/.test(r.url())) ag.push(r.url()); });
  const t0 = Date.now(); await p.goto(pathToFileURL(resolve(process.argv[3] || 'dist/index.html')).href); await p.waitForFunction('window.OYUN?.hazir || window.OYUN?.hata?.length', { timeout: 40000 }); const ac = Date.now() - t0;
  const r = await p.evaluate(async (BOT, SEK, ILERI) => {
    const G = OYUN, c = document.createElement('canvas').getContext('webgl2'), x = c.getExtension('WEBGL_debug_renderer_info'), son = [c.getParameter(x.UNMASKED_RENDERER_WEBGL).slice(0, 70)]; (0, eval)(BOT); G.test.olumsuz = 1; G.ses.baslat();
    let js = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => { const n = performance.now(); f(t); js += performance.now() - n; }); for (const s of SEK) { G.basla(s); for (let i = 0; i < ILERI * 60; i++) { G.oyuncu.dokunulmaz = 9; G.adim(1 / 60); } const k = []; js = 0; let o = performance.now(); await new Promise(b => { const f = t => { const n = performance.now(); k.push(n - o); o = n; performance.now() - bas < 5500 ? requestAnimationFrame(f) : b(); }; const bas = performance.now(); requestAnimationFrame(f); }); const y = k.slice(60).sort((a, b) => a - b), q = f => y[Math.floor(f * (y.length - 1))].toFixed(1); son.push(`sektör ${s + 1}: ort ${(y.reduce((a, b) => a + b, 0) / y.length).toFixed(1)} ms (işlemci ${(js / k.length).toFixed(1)})  %95 ${q(0.95)}  %99 ${q(0.99)}  en uzun ${q(1)}  tuval ${document.getElementById('tuval').width}x${document.getElementById('tuval').height}`); }
    return [...son, 'oyun hatası: ' + (G.hata[0] || 'yok')];
  }, BOT, (process.argv[4] || '0,1,2,3').split(',').map(Number), +(process.argv[5] || 0)).catch(e => [String(e).slice(0, 500)]);
  console.log(`== ${kart}, açılış ${ac} ms, ağ isteği ${ag.length}\n` + r.join('\n')); if (hata.length) console.log([...new Set(hata)].slice(0, 4).join('\n')); await b.close();
}
