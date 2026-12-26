// Küçük metin yamaları: node araclar/yama.mjs <yama.json>   [{f, a, b}]  her "a" tam bir kez geçmeli
import { readFileSync, writeFileSync } from 'node:fs';
const y = JSON.parse(readFileSync(process.argv[2], 'utf8')), d = {}; let k = 0;
for (const { f, a, b } of y) { d[f] ??= readFileSync(f, 'utf8'); const n = d[f].split(a).length - 1; if (n !== 1) { console.log(`ATLANDI (${n} eşleşme) ${f}: ${a.slice(0, 80)}`); k = 1; continue; } d[f] = d[f].replace(a, () => b); }
for (const [f, m] of Object.entries(d)) writeFileSync(f, m); console.log(k ? 'eksikli bitti' : 'tamam', y.length); process.exit(k);
