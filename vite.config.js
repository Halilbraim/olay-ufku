import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Tek dosya: dist/index.html sunucu olmadan, çift tıklamayla açılır.
export default defineConfig({
  base: './',
  // kökteki index.html'in derlenmiş oyuna yönlendiren parçası yalnız ham açılışta işe yarar; dist'e girerse sonsuz döngü olur
  plugins: [{ name: 'ham-sil', transformIndexHtml: { order: 'pre', handler: h => h.replace(/<!--ham[\s\S]*?<!--\/ham-->\n/, '') } }, viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 9000 },
});
