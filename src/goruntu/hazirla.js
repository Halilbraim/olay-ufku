// Açılış işlerini iki Worker'a böler; Worker kurulamaz ya da susarsa kalan işler ana iş parçacığında yapılır.
import * as THREE from 'three';
import { G } from '../g.js';
import { uret } from './uretec.js';
import Isci from './uretec.isci.js?worker&inline';

const PAY = [['kaya', 'tas0', 'tas1', 'panel', 'uzak0', 'uzak1', 'uzak2', 'parca'], ['gur', 'tas2', 'tas3', 'tas4', 'sac', 'pul', 'uzak3', 'uzak4', 'akinti']], sozler = {}, UZ = G.tel ? 'uzaz' : 'uzak'; // telefonda uzak kayalar 720 yerine 320 üçgen
export function hazirla() {
  for (const is of PAY) {
    const kalan = new Map(); for (const ad of is) sozler[ad] = new Promise(c => kalan.set(ad, c)); let w = null, z = 0;
    const kendin = () => { clearTimeout(z); w?.terminate(); for (const [ad, c] of kalan) c(uret(ad.replace('uzak', UZ))); kalan.clear(); };
    try { w = new Isci(); w.onmessage = e => { const ad = e.data[0].replace(UZ, 'uzak'), d = e.data[1]; if (!kalan.has(ad)) return; kalan.get(ad)(d); kalan.delete(ad); clearTimeout(z); if (kalan.size) z = setTimeout(kendin, 9000); else w.terminate(); }; w.onerror = kendin; w.postMessage(is.map(ad => ad.replace('uzak', UZ))); } catch { w = null; }
    z = setTimeout(kendin, w ? 9000 : 0);
  }
}
export const al = ad => sozler[ad]; // ürünün sözü (promise)
export const geoKur = D => { const g = new THREE.BufferGeometry(); for (const [ad, d] of Object.entries(D)) g.setAttribute(ad, new THREE.BufferAttribute(d, ad[0] === 'a' ? 4 : 3, ad[0] === 'a')); return g; };
// boş doku; içeriği üreteçten gelince dolar
export function doku(n, ani = G.tel ? 2 : 8) { const t = new THREE.DataTexture(null, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = ani; return t; }
export const doldur = async (t, ad) => { t.image.data = await al(ad); t.needsUpdate = true; };
