// Ortak test yardımcıları: Chrome'u ekran kartıyla açar, oyunu yükler.
import puppeteer from 'puppeteer-core';
export const ADRES = process.env.ADRES || 'http://127.0.0.1:5197/';
export async function ac({ en = 1600, boy = 900, adres = ADRES } = {}) {
  const b = await puppeteer.launch({ protocolTimeout: 600000, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, defaultViewport: { width: en, height: boy }, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const p = await b.newPage(); const hata = [];
  p.on('pageerror', e => hata.push('SAYFA: ' + e.message)); p.on('console', m => { if (['error', 'warn'].includes(m.type())) hata.push(m.type() + ': ' + m.text().slice(0, 1500)); });
  await p.goto(adres, { waitUntil: 'domcontentloaded' });
  try { await p.waitForFunction('window.OYUN?.hazir || window.OYUN?.hata?.length', { timeout: 90000 }); } catch (e) { hata.push('ZAMAN AŞIMI: ' + e.message); }
  return { b, p, hata };
}
// Başlıktan uçuşa: ilk oyunda açılış sahnesi araya girer, oyuncu gibi "Geç" düğmesiyle atlanır. Açılış görüldüyse true döner.
export async function ucur(p, dokun = false) {
  const bas = s => (dokun ? p.tap(s) : p.click(s)), bk = (f, ms) => p.waitForFunction(f, { timeout: ms }); await bas('[data-is=uc]'); await bk("OYUN.kip==='acilis'||OYUN.kip==='oyun'", 30000);
  const a = await p.evaluate(() => OYUN.kip === 'acilis'); if (a) { await new Promise(r => setTimeout(r, 400)); await bas('#gec'); } await bk("OYUN.kip==='oyun'", 30000); return a;
}
// Oyunu oynayan basit bot: mermiden kaçar, kristale gider, en yakın hedefe ateş eder.
export const BOT = `(() => { const G = OYUN; G.test = { sessiz: true, kartSec: l => { const o = { kuasar: 9, supernova: 9, firtina: 9, meteor: 9, ufuk: 9, namlu: 5, hasar: 4, tetik: 4, dron: 3, zirh: 3, kalkan: 3 }; return [...l].sort((a, b) => (o[b] || 1) - (o[a] || 1) + (Math.random() - .5) * 3)[0]; },
  bot(g, d) { const o = G.oyuncu, s = G.sinir, sk = G.test.sakar; let fx = 0, fy = 0; if (sk) { G._kt = (G._kt || 0) - d; if (G._kt > 0) { g.x = G._gx; g.y = G._gy; g.ates = true; g.fuze = G._gf; const t = G._gh; if (t && !t.olu) { const n = G.ekrana(t.p, o.p.clone()); G.fare.x += (n.x + G._ex - G.fare.x) * Math.min(1, d * 5); G.fare.y += (n.y + G._ey - G.fare.y) * Math.min(1, d * 5); } return; } G._kt = .16 + Math.random() * sk; G._ex = (Math.random() - .5) * .14; G._ey = (Math.random() - .5) * .14; } const it = (p, v, R, w) => { const T = Math.max(0, Math.min(1.1, -p.z / Math.max(8, v.z))); if (p.z > 3 || -p.z > v.z * 1.1 + 2) return; const X = p.x + v.x * T - o.p.x, Y = p.y + v.y * T - o.p.y, u = Math.hypot(X, Y) || .1; if (u < R) { const k = w * (1 - u / R) * (1.3 - T); fx -= X / u * k; fy -= Y / u * k; if (T < .22 && u < R * .45 && o.atilBekle <= 0) g.atil = true; } };
    for (const m of G.mermiler) it(m.p, m.v, 4.2, 3); for (const h of G.hedefler) if (!h.olu && h.v && h.temas) it(h.p, h.v.z ? h.v : { x: 0, y: 0, z: 30 }, h.r + 4.5, 5);
    let e = null, u = 1e9; for (const x of G.silah.esya) { const q = Math.hypot(x.p.x - o.p.x, x.p.y - o.p.y) + Math.abs(x.p.z) * .15; if (q < u && x.p.z < 6) { u = q; e = x; } } if (e) { fx += Math.max(-1, Math.min(1, (e.p.x - o.p.x) / 5)) * .8; fy += Math.max(-1, Math.min(1, (e.p.y - o.p.y) / 5)) * .8; } fx -= o.p.x / s.x * .35; fy -= (o.p.y - .5) / 8 * .35;
    g.x = Math.max(-1, Math.min(1, fx)); g.y = Math.max(-1, Math.min(1, fy)); g.ates = true; const t = G.silah.yakin(o.p, 170, null, h => h.p.z < -8); if (t) { const n = G.ekrana(t.p, o.p.clone()); G.fare.x += (n.x - G.fare.x) * Math.min(1, d * 7); G.fare.y += (n.y - G.fare.y) * Math.min(1, d * 7); }
    G._ft = (G._ft || 0) + d; g.fuze = (G._ft % 2.2) < 1.3; g.bomba = o.kutle >= 1 && (G.mermiler.length > 14 || !!G.boss); g.zaman = G.mermiler.length > 26 && o.zaman > .8; if (sk) { g.x = G._gx = Math.max(-1, Math.min(1, g.x + (Math.random() - .5) * .9)); g.y = G._gy = Math.max(-1, Math.min(1, g.y + (Math.random() - .5) * .9)); G._gh = t; G._gf = g.fuze; if (Math.random() < .45) g.atil = false; } } }; })()`;
