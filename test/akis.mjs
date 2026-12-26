// Akış testi: gerçek fare/klavye olaylarıyla menü -> uçuş -> kart -> duraklat -> ölüm -> hangar -> yeniden uçuş, kayıt ve Yeni Döngü.
//   node test/akis.mjs      hata varsa çıkış kodu 1
import { ac, BOT } from './tarayici.mjs';
const { b, p, hata } = await ac({ en: 1280, boy: 720 }); let kotu = 0;
const bak = (ad, d, ek = '') => { console.log((d ? 'GEÇTİ ' : 'KALDI ') + ad + (ek !== '' ? '  (' + ek + ')' : '')); if (!d) kotu++; };
const G = f => p.evaluate(f), bekle = ms => new Promise(r => setTimeout(r, ms)), tik = s => p.click(s);
const kadar = async (f, ms = 8000) => { try { await p.waitForFunction(f, { timeout: ms }); return true; } catch { return false; } };
try {
  await p.evaluate(() => localStorage.clear()); await p.reload(); await kadar('window.OYUN?.hazir', 20000);
  bak('başlık ekranı', (await G(() => OYUN.kip)) === 'baslik'); await tik('[data-is=uc]'); bak('uçuş başladı', await kadar("OYUN.kip==='oyun'")); await bekle(300); bak('ses açıldı', await G(() => OYUN.ses.hazir && OYUN.ses.c.state === 'running'));
  const x0 = await G(() => OYUN.oyuncu.p.x); await p.keyboard.down('KeyD'); await bekle(600); await p.keyboard.up('KeyD'); const x1 = await G(() => OYUN.oyuncu.p.x); bak('D sağa götürür', x1 > x0 + 2, `${x0.toFixed(1)} -> ${x1.toFixed(1)}`);
  await p.keyboard.down('KeyW'); await bekle(500); await p.keyboard.up('KeyW'); bak('W yukarı götürür', (await G(() => OYUN.oyuncu.p.y)) > 1);
  await p.mouse.move(400, 300); await p.mouse.down(); await bekle(500); await p.mouse.up(); const f = await G(() => [OYUN.ist.atis, OYUN.fare.x, OYUN.fare.y]); bak('sol tık ateş eder', f[0] > 3, f[0] + ' atış'); bak('nişan fareyi izler', f[1] < -0.2 && f[2] > 0.05, f.slice(1).map(v => v.toFixed(2)).join(', '));
  await p.keyboard.press('Space'); await bekle(60); bak('Boşluk atılır', await G(() => OYUN.oyuncu.atilBekle > 0)); await p.keyboard.down('ShiftLeft'); await bekle(250); bak('Shift zamanı büker', await G(() => OYUN.zaman < 0.75)); await p.keyboard.up('ShiftLeft');
  await G(() => { OYUN.oyuncu.kutle = 1; }); await p.keyboard.press('KeyE'); await bekle(150); bak('E tekillik atar', await G(() => !!OYUN.silah.tekillik));
  await G(() => { let h = OYUN.hedefler.find(h => !h.olu && h.p.z < -20); OYUN.test0 = !!h; }); await p.mouse.move(640, 330); await p.mouse.down({ button: 'right' }); await bekle(900); const kl = await G(() => OYUN.silah.kilitle); await p.mouse.up({ button: 'right' }); bak('sağ tık kilitlenir', kl);
  await p.keyboard.press('Escape'); bak('Esc duraklatır', await kadar("OYUN.kip==='duraklat'")); const t0 = await G(() => OYUN.ist.sure); await bekle(300); bak('duraklatınca süre akmaz', (await G(() => OYUN.ist.sure)) === t0); await p.keyboard.press('Escape'); bak('Esc devam eder', await kadar("OYUN.kip==='oyun'"));
  await G(() => { OYUN.oyuncu.dokunulmaz = 99; OYUN.don.xpEkle(OYUN.don.gereken() - OYUN.don.xp); OYUN.don.bekleyen = 1; OYUN.seviyeAtla(); }); bak('kart ekranı açılır', await kadar("OYUN.kip==='seviye'")); await p.keyboard.press('KeyR'); await bekle(150); await p.keyboard.press('Digit2'); bak('2 tuşu kart seçer', await kadar("OYUN.kip==='oyun' && Object.keys(OYUN.don.kart).length===1"));
  // seviye atlama donması sürerken ölmek: kart ekranı ölü geminin üstüne açılmamalı
  await G(() => { OYUN.hurda = 400; OYUN.don.bekleyen = 1; OYUN.seviyeAtla(); OYUN.oyuncu.dokunulmaz = 0; OYUN.oyuncu.sh = 0; OYUN.oyuncu.hp = 1; OYUN.oyuncu.hasar(999, OYUN.oyuncu.p, 'test'); }); bak('ölüm sonuç ekranını açar', await kadar("OYUN.kip==='oldu'")); const hur = await G(() => OYUN.kayit.hurda); bak('hurda kaydedilir', hur >= 400, hur);
  await tik('[data-is=hangar]'); await kadar("OYUN.kip==='hangar'"); await tik('[data-v=govde]'); await bekle(150); bak('hangarda satın alınır', await G(() => OYUN.kayit.hangar.govde === 1)); await tik('[data-v=gemi2]'); await bekle(200); await tik('[data-is=ac]').catch(() => {}); await bekle(100);
  await p.reload(); await kadar('window.OYUN?.hazir', 20000); bak('kayıt yeniden açılışta durur', await G(() => OYUN.kayit.hangar.govde === 1 && OYUN.kayit.kosu >= 1), await G(() => JSON.stringify([OYUN.kayit.hurda, OYUN.kayit.hangar, OYUN.kayit.acik])));
  await tik('[data-is=uc]'); await kadar("OYUN.kip==='oyun'"); bak('hangar gövdesi koşuya işler', await G(() => OYUN.don.S.hp === OYUN.oyuncu.gemi.hp + 10 || OYUN.don.S.hp > 100), await G(() => OYUN.don.S.hp));
  // Yeni Döngü: bitiş sahnesinden ikinci tura, hızlandırılmış
  const d = await p.evaluate(async BOT => { const G = OYUN; (0, eval)(BOT); G.test.elle = 1; G.test.olumsuz = 1; G.basla(3); G.don.kart = { namlu: 3, hasar: 4 }; G.don.S = G.don.hesapla(); G.sektorBitti(); for (let i = 0; i < 1300 && G.kip === 'son'; i++) G.adim(1 / 60); const k1 = G.kip; document.querySelector('[data-is=dongu]')?.click(); const k2 = G.kip; let i = 0; for (; i < 60 * 400 && G.sektor === 0 && !G.hata.length; i++) { G.adim(1 / 60); if (i % 600 === 0) await new Promise(r => setTimeout(r)); } return { k1, k2, dongu: G.dongu, sektor: G.sektor, namlu: G.don.kart.namlu, sn: (i / 60) | 0, hata: G.hata[0] }; }, BOT);
  bak('Yeni Döngü çalışır', d.k1 === 'oldu' && d.k2 === 'oyun' && d.dongu === 1 && d.sektor === 1 && d.namlu >= 3 && !d.hata, JSON.stringify(d));
} catch (e) { bak('beklenmeyen hata', false, String(e.stack).slice(0, 700)); }
bak('tarayıcı hatası yok', !hata.length && !(await G(() => OYUN.hata.length)), [...new Set(hata)].slice(0, 3).join(' | ')); await b.close(); console.log(kotu ? `${kotu} denetim kaldı` : 'hepsi geçti'); process.exitCode = kotu ? 1 : 0;
