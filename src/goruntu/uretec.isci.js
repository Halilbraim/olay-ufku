// Doku ve kayaları ayrı iş parçacığında üretir (çağıran: hazirla.js)
import { uret } from './uretec.js';
const tampon = x => !x || typeof x !== 'object' ? [] : ArrayBuffer.isView(x) ? [x.buffer] : Object.values(x).flatMap(tampon);
self.onmessage = e => { for (const ad of e.data) { const d = uret(ad); self.postMessage([ad, d], tampon(d)); } };
