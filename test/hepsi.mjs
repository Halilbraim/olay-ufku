// BÃ¼tÃ¼n denetimler: npm test. GeliÅŸtirme sunucusu kapalÄ±ysa kendisi aÃ§ar. Birbirinden baÄŸÄ±msÄ±z testler aynÄ± anda koÅŸar.
import { spawn } from 'node:child_process';
const ADRES = 'http://127.0.0.1:5197/', bekle = ms => new Promise(r => setTimeout(r, ms));
const acik = async () => { try { return (await fetch(ADRES)).ok; } catch { return false; } };
let sunucu = null; if (!(await acik())) { sunucu = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5197', '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' }); for (let i = 0; i < 40 && !(await acik()); i++) await bekle(250); }
const kos = (ad, ...a) => new Promise(r => { const c = spawn(process.execPath, ['test/' + ad, ...a]); let y = ''; c.stdout.on('data', d => (y += d)); c.stderr.on('data', d => (y += d)); c.on('close', k => { const kotu = k !== 0 || /KALDI|TypeError|ReferenceError|SAYFA:|cokme|error:/.test(y); console.log(`\n===== ${ad} ${a.join(' ')} : ${kotu ? 'KALDI' : 'GEÃ‡TÄ°'}\n${y.trim()}`); r(kotu); }); });
const s = await Promise.all([kos('akis.mjs'), kos('evrim.mjs'), kos('ses.mjs'), kos('dokun.mjs'), kos('denge.mjs', 'olumsuz', '1', '0', '0.25')]);
sunucu?.kill(); const n = s.filter(Boolean).length; console.log(n ? `\n${n} test kaldÄ±` : '\nBÃ¼tÃ¼n testler geÃ§ti'); process.exit(n ? 1 : 0);
