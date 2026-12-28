// blender/cikti/*.bin -> src/modeller.gen.js (gzip + base64, tek dosyalık oyun için)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
const dizin = join(kok, 'blender', 'cikti');
const liste = [], parca = [];
let of = 0;
for (const f of readdirSync(dizin).filter(f => f.endsWith('.bin')).sort()) {
  const b = readFileSync(join(dizin, f));
  const dolgu = (4 - (b.length % 4)) % 4;
  liste.push([f.slice(0, -4), of, b.length]);
  parca.push(b, Buffer.alloc(dolgu));
  of += b.length + dolgu;
}
const mafsal = JSON.stringify(Object.assign({}, ...readdirSync(dizin).filter(f => /^mafsal_.*\.json$/.test(f)).map(f => JSON.parse(readFileSync(join(dizin, f), 'utf8')))));
const gz = gzipSync(Buffer.concat(parca), { level: 9 });
writeFileSync(join(kok, 'src', 'modeller.gen.js'), `// otomatik üretildi: npm run modeller\nexport const LISTE=${JSON.stringify(liste)};\nexport const MAFSAL=${mafsal};\nexport const VERI="${gz.toString('base64')}";\n`);
console.log(`${liste.length} model, ham ${(of / 1e6).toFixed(2)} MB, gzip ${(gz.length / 1e6).toFixed(2)} MB`);
