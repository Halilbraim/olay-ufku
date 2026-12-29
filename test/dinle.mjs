// Sesleri kulakla (ya da ses dinleyebilen bir yapay zekâyla) değerlendirmek için WAV dosyaları yazar.
//   node test/dinle.mjs sayfa <klasör> [ad ad ...]     efektler art arda, oyundaki kazançlarıyla; yanında hangi saniyede ne çaldığını yazan .txt
//   node test/dinle.mjs oyun <klasör> [sektör] [sn]    botla gerçek zamanlı oynanıştan hoparlör çıkışı
//   node test/dinle.mjs boss <klasör> [sektör] [sn]    aynısı, doğrudan boss dövüşü; sona "muzik" ya da "efekt" yazılırsa yalnız o kanal (dengeyi ölçmek için)
//   node test/dinle.mjs acilis|gecis|son <klasör> [sektör]   hikâye sahnesi, konuşmalarıyla
import { mkdirSync, writeFileSync } from 'node:fs';
import { TARIF, uret, SR } from '../src/sentez.js';
const [kip = 'sayfa', kl = 'test/cikti/dinle', ...ek] = process.argv.slice(2); mkdirSync(kl, { recursive: true });
export function wav(yol, L, R, sr = SR) { const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); const s = v => Math.round(Math.max(-1, Math.min(1, v)) * 32767); for (let i = 0; i < n; i++) { b.writeInt16LE(s(L[i]), 44 + i * 4); b.writeInt16LE(s(R[i]), 46 + i * 4); } writeFileSync(yol, b); }

if (kip === 'sayfa') {
  // ad:çeşit yazılırsa yalnız o çeşit; yoksa çok çeşitli seslerin ilk ikisi çalınır
  const L = ek.length ? ek : Object.keys(TARIF).filter(a => a[0] !== '~'), grup = ek.length ? [['secme', L]] : Object.entries(L.reduce((o, a, i) => { (o['sayfa' + (1 + Math.floor(i / 12))] ||= []).push(a); return o; }, {}));
  for (const [g, adlar] of grup) {
    const P = []; let t = 0.3; const not = []; for (const x of adlar) { const [a, c] = x.split(':'), V = c !== undefined ? [+c] : TARIF[a][0] > 1 ? [0, 1] : [0]; for (const v of V) { const [l, r] = uret(a, v); not.push(`${t.toFixed(1)} sn  ${a} (çeşit ${v})`); P.push([Math.round(t * SR), l, r]); t += l.length / SR + 0.45; } }
    const n = Math.ceil(t * SR), A = new Float32Array(n), B = new Float32Array(n); for (const [b, l, r] of P) for (let i = 0; i < l.length && b + i < n; i++) { A[b + i] += l[i] * 0.8; B[b + i] += r[i] * 0.8; } wav(`${kl}/${g}.wav`, A, B); writeFileSync(`${kl}/${g}.txt`, not.join('\n')); console.log(`${kl}/${g}.wav ${t.toFixed(0)} sn, ${adlar.length} ses`);
  }
} else {
  const { ac, BOT } = await import('./tarayici.mjs'), [s = '0', sn = { acilis: 33, gecis: 17, son: 82 }[kip] || '30', yalniz = ''] = ek, { b, p, hata } = await ac({ en: 960, boy: 540 });
  const r = await p.evaluate(async (BOT, kip, s, sn, yalniz) => {
    const G = OYUN, bek = t => new Promise(r => setTimeout(r, t)); if (kip === 'oyun' || kip === 'boss') { (0, eval)(BOT); const eb = G.test.bot; G.test.bot = (g, d) => { eb(g, d); g.zaman = false; }; } else G.test = { hikaye: 1, yazi: 1 }; G.test.olumsuz = 1; G.test.kartSec = l => l.find(k => k !== 'kuasar') || l[0]; G.ses.baslat(); while (G.ses.bek.length) await bek(200); // bütün sesler hazır olsun
    // kayıt ses iş parçacığında yapılır: oyun takılsa da kayıtta delik olmaz
    if (yalniz) { G.ayar[yalniz === 'muzik' ? 'efekt' : 'muzik'] = 0; G.ses.sesAyar(); }
    const c = G.ses.c, A = [], B = []; await c.audioWorklet.addModule(URL.createObjectURL(new Blob([`registerProcessor('yaz', class extends AudioWorkletProcessor { constructor() { super(); this.n = 0; this.a = new Float32Array(4096); this.b = new Float32Array(4096); } process([g]) { const L = g[0], R = g[1] || g[0]; if (L) { this.a.set(L, this.n); this.b.set(R, this.n); } this.n += 128; if (this.n === 4096) { this.port.postMessage([this.a, this.b]); this.a = new Float32Array(4096); this.b = new Float32Array(4096); this.n = 0; } return true; } });`], { type: 'text/javascript' })));
    const w = new AudioWorkletNode(c, 'yaz', { channelCount: 2, channelCountMode: 'explicit' }); w.port.onmessage = e => { A.push(e.data[0]); B.push(e.data[1]); };
    const cal = {}, eski = G.ses.cal.bind(G.ses); G.ses.cal = (a, ...x) => { cal[a] = (cal[a] || 0) + 1; return eski(a, ...x); };
    if (kip === 'acilis') { G.kayit.duyuldu = {}; document.querySelector('[data-is=uc]').click(); } else { G.basla(kip === 'son' ? 3 : s); if (kip === 'boss') G.test.bossaGec = 1; if (kip === 'oyun') await bek(6000); if (kip === 'boss') await bek(4000); if (kip === 'gecis' || kip === 'son') { G.ses.konusSus(); G.sektorBitti(); } }
    G.ses.cikis.connect(w); await bek(sn * 1000); G.ses.cikis.disconnect(w);
    const cev = L => { const n = L.length * 4096, o = new Int16Array(n); L.forEach((x, i) => { for (let j = 0; j < 4096; j++) o[i * 4096 + j] = Math.max(-1, Math.min(1, x[j])) * 32767; }); let t = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); };
    return { A: cev(A), B: cev(B), sr: c.sampleRate, cal, yer: G.yonetmen.asama };
  }, BOT, kip, +s, +sn, yalniz);
  const coz = x => { const u = Buffer.from(x, 'base64'), o = new Int16Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); return Float32Array.from(o, v => v / 32767); }; wav(`${kl}/${kip}${s}${yalniz}.wav`, coz(r.A), coz(r.B), r.sr); console.log(`${kl}/${kip}${s}${yalniz}.wav`, r.sr, JSON.stringify(r.cal), r.yer, hata.slice(0, 3)); await b.close();
}
