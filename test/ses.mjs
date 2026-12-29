// Ses testi: efektlerin tepe/ortalama düzeyi ve her parçanın çevrimdışı (OfflineAudioContext) yazılmış müziği ölçülür.
//   node test/ses.mjs [0|1]     sekiz parçanın yarısı; iki yarı aynı anda koşabilir
import { ac } from './tarayici.mjs';
const { b, p, hata } = await ac({ en: 640, boy: 360 });
const r = await p.evaluate(async PAY => {
  const G = OYUN; G.test = { elle: 1 }; const son = [], Asil = window.AudioContext, db = x => (20 * Math.log10(Math.max(1e-6, x))).toFixed(1);
  const olc = d => { let t = 0, e = 0, nan = 0; for (const v of d) { if (!(v === v)) nan++; t = Math.max(t, Math.abs(v)); e += v * v; } return { t, rms: Math.sqrt(e / d.length), nan }; };
  const Ses = G.ses.constructor; let bir = 1;
  for (const [ad, yog, boss] of [['baslik', 0], ['s0', 1], ['s0', 2.2], ['s1', 2.2], ['s2', 2.2], ['s3', 2.2], ['boss', 2.6], ['son', 0]].filter((_, i) => i % 2 === PAY)) {
    const oc = new OfflineAudioContext(2, 44100 * 20, 44100); Object.defineProperty(oc, 'state', { get: () => 'running' }); window.AudioContext = function () { return oc; };
    const s = new Ses(); clearInterval(s.za); s.isci?.terminate(); s.isci = null; while (s.bek.length) s.birUret(); s.yog = yog; s.muzik(ad); s.baslat(); clearInterval(s.za); s.yog = yog; s.adim = 0; s.sonraki = 0.1; if (bir) { bir = 0; const kotu = [], L = Object.keys(s.ham); for (const a of L) { const o = olc(s.tampon(a).getChannelData(0)); if (o.nan || o.t > 1.6 || o.t < 0.03) kotu.push(`${a} tepe ${o.t.toFixed(2)} nan ${o.nan}`); } son.push('efekt ' + L.length + ' tür, sorunlu: ' + (kotu.join('; ') || 'yok')); }
    while (s.sonraki < 19.5) { s.vur(s.adim, s.sonraki); s.sonraki += 60 / s.iz.bpm / 4; s.adim++; }
    if (yog > 1) for (let t = 2; t < 19; t += 0.115) { s._oynat(s.tampon('plazma'), t, 0.4, 1, s.efS, 0.05); if (Math.random() < 0.2) s._oynat(s.tampon('patla'), t, 0.58, 1, s.efB, 0.26, Math.random() - 0.5, 9000); if (Math.random() < 0.06) s._oynat(s.tampon('patlaBuyuk'), t, 0.72, 1, s.efB, 0.36); }
    const a = await oc.startRendering(), L = olc(a.getChannelData(0)), R = olc(a.getChannelData(1)); const d = a.getChannelData(0); let kirp = 0; for (const v of d) if (Math.abs(v) >= 1) kirp++; son.push(`${ad.padEnd(7)} yoğunluk ${yog} tepe ${db(Math.max(L.t, R.t))} dB  rms ${db(L.rms)} dB  kırpılan ${kirp}  nan ${L.nan}`);
  }
  window.AudioContext = Asil; return son;
}, +(process.argv[2] || 0)).catch(e => [String(e).slice(0, 1500)]);
console.log(r.join('\n')); if (hata.length) console.log([...new Set(hata)].slice(0, 4).join('\n')); await b.close();
