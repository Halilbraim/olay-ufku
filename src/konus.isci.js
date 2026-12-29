// Konuşmaları ayrı iş parçacığında üretir: bir cümle 10-40 ms sürer, oyun döngüsü takılmaz.
import { uretKonus } from './konusma.js';
self.onmessage = e => { const [id, ...a] = e.data, k = uretKonus(id, ...a); self.postMessage([id, k], k.R ? [k.L.buffer, k.R.buffer] : [k.L.buffer]); };
