// Kara kutu: vurulmaz, çarpmaz. Yanından geçen gemi onu çeker ve içindeki yarım cümle telsize düşer. Zorluğu etkilemez.
import * as THREE from 'three';
import { G } from './g.js';
import { hedef } from './dusman.js';
import { clamp, damp, rnd, v3, TAU, rasgeleYon, rasgeleQuat } from './yardimci.js';

const _a = v3(), _b = v3(), _q = new THREE.Quaternion(), KEHRIBAR = [3.2, 1.35, 0.3];
export function karaKutu() {
  const H = G.hikaye; if (!H?.acik) return null; const i = H.kutuSec(); if (i === undefined) return null; const X = G.sinir.x * 0.72, e = rasgeleYon(v3()), h = hedef({ tur: 'kontrol', vurulmaz: true, sayilir: false, temas: 0, r: 0, dogum: 0, kutu: i, sinyal: 0, cek: 0, q: rasgeleQuat(), p: v3(rnd(-X, X), rnd(-4.5, 6), -270), v: v3(0, 0, 78),
    guncelle(h, dt) {
      const o = G.oyuncu, E = G.efekt; h.v.z = damp(h.v.z, h.p.z < -70 ? 78 : 26, 2.2, dt); _q.setFromAxisAngle(e, dt * (0.7 + h.cek * 5)); h.q.premultiply(_q); _a.copy(o.p).sub(h.p); const yan = Math.hypot(_a.x, _a.y), u = _a.length(); if (!h.soz && h.p.z > -230) { h.soz = true; if (!G.kayit.duyuldu?.kutu && !H.sim && !H.kuyruk.length) H.olay('kutu', { onc: 1, omur: 2 }); }
      if (!o.olu && (h.cek || (h.p.z > -30 && yan < 7.5))) { h.cek = Math.min(1, h.cek + dt * 2.4); h.v.lerp(_b.copy(_a).multiplyScalar(1 / (u || 1)).multiplyScalar(30 + 50 * h.cek), 1 - Math.exp(-7 * dt)); } h.p.addScaledVector(h.v, dt);
      if (h.cek && u < 2.4) { h.sil = true; H.kutuAl(i); G.skor += 250; G.ui.yaziPatla(o.p, 'KARA KUTU', ''); G.ses.cal('kutuAl'); G.efekt.bulut(o.p, 0, 0, 0, [1.6, 0.7, 0.15], 0.5, 1.5, 7, 1); for (let k = 0; k < 26; k++) { const a = rnd(TAU), s = rnd(6, 16); E.kivilcim(o.p, Math.cos(a) * s, Math.sin(a) * s, rnd(-6, 10), 4.5, 2, 0.4, rnd(0.4, 0.9), 0.07, 0.05, 1.4, 0); } return; } if (h.p.z > 16) { h.sil = true; return; }
      const yk = clamp(1 - u / 230); if ((h.sinyal -= dt) <= 0) { h.sinyal = 1.15 - yk * 0.75; h.cak = 1; G.ses.cal('sinyal', 0, h.p); } h.cak = damp(h.cak || 0, 0, 5, dt);
      const g = 0.25 + h.cak * 1.5; E.cizgi(_a.copy(h.p).add(_b.set(0, 1.1, 0)), _b.copy(h.p).add(v3(0, 15 + h.cak * 6, 0)), 0.34, KEHRIBAR[0] * g * 0.5, KEHRIBAR[1] * g * 0.5, KEHRIBAR[2] * g * 0.5, 2, 0.8); // yerini uzaktan belli eden ince ışık sütunu
    },
    ciz(h) { G.cizim.ciz('karakutu', h.p, h.q, 0.95, [0, 0, 0.35 + (h.cak || 0) * 2.4, 0], KEHRIBAR); const c = h.cak || 0; if (c > 0.05) { const R = 1.6 + (1 - c) * 4.5; for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU, b = a + TAU / 18; _a.set(h.p.x + Math.cos(a) * R, h.p.y + Math.sin(a) * R, h.p.z); _b.set(h.p.x + Math.cos(b) * R, h.p.y + Math.sin(b) * R, h.p.z); G.efekt.cizgi(_a, _b, 0.09, 2.6 * c, 1.1 * c, 0.25 * c, 0, 0.9); } } } });
  return h;
}
