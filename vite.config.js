import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Tek dosya: dist/index.html sunucu olmadan, çift tıklamayla açılır.
// Oyun kodu (megabaytlarca) gövdenin sonuna alınır: yükleme ekranı dosyanın tamamı inmeden görünür.
const sonaAl = { name: 'sona-al', enforce: 'post', generateBundle(_, d) { const h = d['index.html'], t = String(h.source), a = t.indexOf('<script type="module"'), b = t.lastIndexOf('</script>') + 9; if (a < 0 || a > t.indexOf('<body')) throw Error('betik beklenen yerde değil'); h.source = t.slice(0, a) + t.slice(b).replace('</body>', () => t.slice(a, b) + '\n</body>'); } };
export default defineConfig({
  base: './',
  // kökteki index.html'in derlenmiş oyuna yönlendiren parçası yalnız ham açılışta işe yarar; dist'e girerse sonsuz döngü olur
  plugins: [{ name: 'ham-sil', transformIndexHtml: { order: 'pre', handler: h => h.replace(/<!--ham[\s\S]*?<!--\/ham-->\n/, '') } }, viteSingleFile(), sonaAl],
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 9000 },
});
