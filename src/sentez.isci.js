// Sesleri ayrı iş parçacığında üretir; oyun yüklenirken ana döngü takılmaz.
import { uret, SIRA, TARIF } from './sentez.js';
const gonder = (ad, v) => { const [L, R] = uret(ad, v), tek = L === R; self.postMessage([ad, v, L, tek ? null : R], tek ? [L.buffer] : [L.buffer, R.buffer]); };
self.onmessage = () => { for (const ad of SIRA) gonder(ad, 0); for (const ad of SIRA) for (let v = 1; v < TARIF[ad][0]; v++) gonder(ad, v); self.postMessage(0); };
