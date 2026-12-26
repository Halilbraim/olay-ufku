// Modeller: Blender çıktısını okur, kayaları üretir ve her şeyi örneklemeyle (instancing) çizer.
// Aynı modelden 200 tane bile olsa tek çizim çağrısı yapılır.
import * as THREE from 'three';
import { LISTE, VERI } from '../modeller.gen.js';
import { fbm, gurultu, tohumlu, clamp, smooth } from '../yardimci.js';

const _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1), _q = new THREE.Quaternion();
export const BOS_FX = [0, 0, 1, 0]; // parlama, hasar, ışıma, sıcaklık

function panelDokusu(n = 512) { // döşenebilir gövde panelleri: RG normal, B kir/ton, A pürüz
  const r = tohumlu(42), h = new Float32Array(n * n), ton = new Float32Array(n * n), pz = new Float32Array(n * n);
  const bol = (x, y, w, hh, d) => {
    if (d > 0 && (w > 26 || hh > 26) && (r() < 0.93 || d > 3)) {
      if (w > hh * (0.6 + r() * 0.9)) { const k = Math.round(w * (0.28 + r() * 0.44)); bol(x, y, k, hh, d - 1); bol(x + k, y, w - k, hh, d - 1); } else { const k = Math.round(hh * (0.28 + r() * 0.44)); bol(x, y, w, k, d - 1); bol(x, y + k, w, hh - k, d - 1); }
      return;
    }
    const yk = 0.55 + r() * 0.3, t = r() * 2 - 1, p = r(), per = r() < 0.2, iz = r() < 0.12;
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
      const k = ((y + j) % n) * n + ((x + i) % n), e = Math.min(i, j, w - 1 - i, hh - 1 - j);
      h[k] = e < 1 ? 0 : e < 2 ? yk * 0.7 : yk; ton[k] = t; pz[k] = p;
      if (iz && e > 3 && j % 6 < 2) h[k] = yk * 0.45;
      if (per && ((i === 4 || i === w - 5) && (j - 4) % 9 === 0) && e >= 4) h[k] = yk + 0.35;
    }
  };
  bol(0, 0, n, n, 9);
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, a = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], b = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
    const T = (Math.PI * 2) / n, kir = gurultu(Math.cos(x * T) * 3, Math.sin(x * T) * 3 + Math.cos(y * T) * 3, Math.sin(y * T) * 3) + 0.5 * gurultu(Math.cos(x * T) * 9, Math.sin(x * T) * 9 + Math.cos(y * T) * 9, Math.sin(y * T) * 9);
    d[i * 4] = 128 - a * 90; d[i * 4 + 1] = 128 - b * 90; d[i * 4 + 2] = clamp(128 + ton[i] * 34 + kir * 60 - (h[i] < 0.1 ? 80 : 0), 0, 255); d[i * 4 + 3] = clamp(128 + (pz[i] - 0.5) * 90 + kir * 70, 0, 255);
  }
  return doku(d, n);
}
function kayaDokusu(n = 512) { // RG normal, B çatlak (Voronoi kenarı), A ton
  const r = tohumlu(9), K = 9, nk = Array.from({ length: K * K }, () => [r(), r()]), h = new Float32Array(n * n), cat = new Float32Array(n * n), T = Math.PI * 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x / n) * T, b = (y / n) * T, X = Math.cos(a), Y = Math.sin(a), Z = Math.cos(b), W = Math.sin(b);
    const f = s => gurultu(X * s + W * s * 0.6, Y * s + 3.7, Z * s + W * s * 0.8);
    const n1 = f(1.3), n2 = f(3.1), n3 = f(7.3), n4 = f(15), n5 = f(27);
    h[y * n + x] = n1 * 0.6 + (1 - Math.abs(n2) * 2) * 0.35 + n3 * 0.28 + n4 * 0.16 + n5 * 0.1;
    const u = (x / n + n2 * 0.035 + n3 * 0.015) * K, w = (y / n + n1 * 0.035 + n3 * 0.015) * K, iu = Math.floor(u), iw = Math.floor(w); let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = nk[((iw + j + K) % K) * K + ((iu + i + K) % K)], dx = iu + i + p[0] - u, dy = iw + j + p[1] - w, dd = Math.hypot(dx, dy); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
    cat[y * n + x] = 1 - smooth(0.0, 0.11, d2 - d1);
  }
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, g = (X, Y) => { const k = ((Y + n) % n) * n + ((X + n) % n); return h[k] - cat[k] * 0.12; };
    d[i * 4] = clamp(128 - (g(x + 1, y) - g(x - 1, y)) * 760, 0, 255); d[i * 4 + 1] = clamp(128 - (g(x, y + 1) - g(x, y - 1)) * 760, 0, 255); d[i * 4 + 2] = cat[i] * 255; d[i * 4 + 3] = clamp(110 + h[i] * 150, 0, 255);
  }
  return doku(d, n);
}
function doku(d, n) { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }

// --- kaya geometrisi: küre + gürültü + krater
export function kayaGeo(tohum, detay, sivri = 0) {
  const g0 = new THREE.IcosahedronGeometry(1, detay), poz = g0.attributes.position, n = poz.count, r = tohumlu(tohum * 77 + 5);
  const s = tohum * 13.7, kr = Array.from({ length: 5 + ((r() * 5) | 0) }, () => { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z, 0.18 + r() * 0.38]; });
  const ez = [0.78 + r() * 0.35, 0.72 + r() * 0.35, 0.9 + r() * 0.35];
  const yuk = (x, y, z) => {
    let h = 1.04 + fbm(x * 1.0 + s, y * 1.0, z * 1.0, 3) * 0.62;
    h += (1 - Math.abs(gurultu(x * 2.1 + s, y * 2.1 + 4, z * 2.1)) * 2.4) * 0.07 + fbm(x * 4.2, y * 4.2 + s, z * 4.2, 3) * 0.10;
    if (sivri) { const k = 2.2, a = gurultu(Math.floor(x * k) + s, Math.floor(y * k), Math.floor(z * k) + 0.5); h += a * sivri; }
    for (const c of kr) { const d = Math.acos(clamp(x * c[0] + y * c[1] + z * c[2], -1, 1)) / c[3]; if (d < 1.25) h += (d < 1 ? (d * d - 1) * 0.55 : 0) * c[3] * 0.62 + Math.exp(-(((d - 1) / 0.16) ** 2)) * 0.05; }
    return h;
  };
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), R = new Uint8Array(n * 4), M = new Uint8Array(n * 4), a = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), q = new THREE.Vector3();
  // düz kırık yüzeyler: rasgele düzlemlerle kes
  const kes = Array.from({ length: 9 }, () => { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z, 0.72 + r() * 0.26]; });
  const yuk0 = yuk; const kesik = (x, y, z) => { let h = yuk0(x, y, z); for (const c of kes) { const n = x * c[0] + y * c[1] + z * c[2]; if (n > 0.2) { const L = c[3] / n, f = h - L; if (f > -0.06) h = f > 0.06 ? L + f * 0.12 : h - (f + 0.06) * (f + 0.06) / 0.24 * 0.88; } } return h; };
  const nk = (d, o) => { const h = kesik(d.x, d.y, d.z); return o.set(d.x * h * ez[0], d.y * h * ez[1], d.z * h * ez[2]); };
  let en = 0;
  for (let i = 0; i < n; i++) {
    a.fromBufferAttribute(poz, i).normalize(); t1.set(Math.abs(a.x) < 0.8 ? 1 : 0, Math.abs(a.x) < 0.8 ? 0 : 1, 0).cross(a).normalize(); t2.crossVectors(a, t1);
    const e = 0.035; nk(a, p0); nk(q.copy(a).addScaledVector(t1, e).normalize(), p1); nk(q.copy(a).addScaledVector(t2, e).normalize(), p2);
    p1.sub(p0); p2.sub(p0); q.crossVectors(p1, p2).normalize(); if (q.dot(a) < 0) q.negate();
    P.set([p0.x, p0.y, p0.z], i * 3); N.set([q.x, q.y, q.z], i * 3); en = Math.max(en, p0.length());
    const h = kesik(a.x, a.y, a.z), ao = clamp(0.45 + (h - 0.72) * 1.1, 0.28, 1); R.set([255, 255, 255, ao * 255], i * 4); M.set([5, 225, 0, 0], i * 4);
  }
  for (let i = 0; i < P.length; i++) P[i] /= en * 0.86;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aRenk', new THREE.BufferAttribute(R, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true));
  return g;
}
function kristalGeo() { // altıgen iki uçlu kristal
  const P = [], N = 6, A = [0, 0, 1.0], B = [0, 0, -0.75]; const h = (i, z, r) => [Math.cos((i / N) * 6.2832) * r, Math.sin((i / N) * 6.2832) * r, z];
  for (let i = 0; i < N; i++) { const a = h(i, 0.45, 0.32), b = h(i + 1, 0.45, 0.32), c = h(i, -0.4, 0.36), d = h(i + 1, -0.4, 0.36); P.push(...a, ...b, ...A, ...c, ...d, ...b, ...c, ...b, ...a, ...d, ...c, ...B); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const n = P.length / 3, R = new Uint8Array(n * 4).fill(255), M = new Uint8Array(n * 4); for (let i = 0; i < n; i++) M.set([20, 30, 120, 255], i * 4);
  g.setAttribute('aRenk', new THREE.BufferAttribute(R, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true)); return g;
}

export class Cizim {
  constructor(sahne) {
    this.sahne = sahne; this.kume = new Map(); this.geo = new Map();
    this.panel = panelDokusu(); this.kayaT = kayaDokusu();
    this.ort = { uKenar: { value: new THREE.Vector3(0.3, 0.4, 0.6) }, uSisR: { value: new THREE.Vector3(0.02, 0.02, 0.04) }, uKA: { value: new THREE.Vector3(0.3, 0.25, 0.2) }, uKB: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uBuz: { value: 0 }, uZ: { value: 0 }, uPanel: { value: this.panel }, uKaya: { value: this.kayaT } };
  }

  async yukle() {
    const ham = Uint8Array.from(atob(VERI), c => c.charCodeAt(0));
    const ab = await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const dv = new DataView(ab);
    for (const [ad, of] of LISTE) {
      const nv = dv.getUint32(of, true), ni = dv.getUint32(of + 4, true), ek = dv.getFloat32(of + 8, true); let o = of + 12;
      const p16 = new Int16Array(ab.slice(o, o + nv * 6)); o += nv * 6;
      const nrm = new Int8Array(ab.slice(o, o + nv * 3)); o += nv * 3;
      const rk = new Uint8Array(ab.slice(o, o + nv * 4)); o += nv * 4;
      const mt = new Uint8Array(ab.slice(o, o + nv * 4)); o += nv * 4;
      const genis = nv > 65535, ix = genis ? new Uint32Array(ab.slice(o, o + ni * 4)) : new Uint16Array(ab.slice(o, o + ni * 2));
      const p = new Float32Array(nv * 3); for (let i = 0; i < p.length; i++) p[i] = (p16[i] / 32767) * ek;
      const nf = new Float32Array(nv * 3); for (let i = 0; i < nf.length; i++) nf[i] = nrm[i] / 127;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nf, 3)); g.setAttribute('aRenk', new THREE.BufferAttribute(rk, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(mt, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
      this.geo.set(ad, g);
    }
    const K = { sinek: 60, mizrak: 24, diken: 40, kale: 12, nisanci: 14, tasiyici: 3, taret: 26, fuze: 48, dron: 8, namlu: 8, konteyner: 12, kapi_dugum: 16, gecit: 10, lev_segman: 40, goz_plaka: 20, goz_halka: 6, enkaz1: 10, enkaz2: 14, enkaz3: 10, ogutucu_kol: 6 };
    const D = { amiral: 0.07, ogutucu: 0.12, goz_kure: 0.16, goz_halka: 0.16, tasiyici: 0.16, enkaz1: 0.13, enkaz2: 0.13, enkaz3: 0.13, lev_segman: 0.2, lev_bas: 0.2 };
    for (const [ad] of LISTE) this.ekle(ad, this.geo.get(ad), K[ad] || 3, D[ad] || 0.3, false);
    for (let i = 0; i < 5; i++) { this.ekle('kaya' + i, kayaGeo(i + 1, 11), 70, 0.42, true); this.ekle('uzakkaya' + i, kayaGeo(i + 1, 5), 90, 0.42, true); }
    this.ekle('parca', kayaGeo(9, 2, 0.3), 420, 0.6, true);
    this.ekle('kristal', kristalGeo(), 520, 0.3, false);
  }

  ekle(ad, geo, kap, det, kaya) {
    const g = geo.clone(), fx = new THREE.InstancedBufferAttribute(new Float32Array(kap * 4), 4).setUsage(THREE.DynamicDrawUsage), tn = new THREE.InstancedBufferAttribute(new Float32Array(kap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iFx', fx); g.setAttribute('iTon', tn);
    const m = new THREE.InstancedMesh(g, this.malzeme(det, kaya), kap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = !/uzak|parca|kristal/.test(ad); m.receiveShadow = true;
    this.sahne.add(m); this.kume.set(ad, { m, fx: fx.array, tn: tn.array, mt: m.instanceMatrix.array, afx: fx, atn: tn, kap, n: 0 });
  }

  malzeme(det, kaya) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: 1 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.ort, { uDet: { value: det } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aRenk,aMat,iFx; attribute vec3 iTon; varying vec4 vR,vM,vFx; varying vec3 vTon,vOP,vON,vWP;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vR=aRenk; vM=aMat; vFx=iFx; vTon=iTon; vOP=position${kaya ? '*pow(max(length(instanceMatrix[0].xyz),.6),.72)' : ''}; vON=normal; vWP=(instanceMatrix*vec4(position,1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        ${kaya ? '#define KAYA' : ''}
        varying vec4 vR,vM,vFx; varying vec3 vTon,vOP,vON,vWP; uniform vec3 uKenar,uSisR,uKA,uKB; uniform float uDet,uBuz,uZ; uniform sampler2D uPanel,uKaya; vec4 gDet; vec3 gPert;`)
        .replace('#include <color_fragment>', `
        vec3 bl=pow(abs(vON),vec3(5.)); bl/=bl.x+bl.y+bl.z;
        #ifdef KAYA
          vec4 dx=texture2D(uKaya,vOP.zy*uDet),dy=texture2D(uKaya,vOP.xz*uDet),dz=texture2D(uKaya,vOP.xy*uDet);
        #else
          vec4 dx=texture2D(uPanel,vOP.zy*uDet),dy=texture2D(uPanel,vOP.xz*uDet),dz=texture2D(uPanel,vOP.xy*uDet);
        #endif
        gDet=dx*bl.x+dy*bl.y+dz*bl.z;
        vec2 px=dx.xy*2.-1.,py=dy.xy*2.-1.,pz=dz.xy*2.-1.;
        gPert=vec3(0.,px.y,px.x)*bl.x+vec3(py.x,0.,py.y)*bl.y+vec3(pz.x,pz.y,0.)*bl.z;
        float ao=vR.a;
        #ifdef KAYA
          vec3 tb=mix(uKB,uKA,smoothstep(.25,.75,gDet.a+(ao-.6)*.5))*vTon; tb*=.45+.75*ao; tb*=1.-gDet.b*.5;
        #else
          vec3 tb=pow(vR.rgb,vec3(2.2)); if(vM.a>.5&&vM.z<.05) tb*=vTon; tb*=.72+gDet.b*.56; float kurum=smoothstep(.35,.9,gDet.b+vFx.y*.9-.25)*vFx.y; tb*=1.-kurum*.8;
        #endif
        diffuseColor.rgb*=tb;`)
        .replace('#include <roughnessmap_fragment>', `
        #ifdef KAYA
          float roughnessFactor=mix(.92,.22+gDet.a*.35,uBuz);
        #else
          float roughnessFactor=clamp(vM.y+(gDet.a-.5)*.45*step(.12,vM.y),.05,1.);
        #endif`)
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor=vM.x;`)
        .replace('#include <normal_fragment_maps>', `
        #ifdef KAYA
          vec3 pn=normalize(vON+gPert*.62);
        #else
          vec3 pn=normalize(vON+gPert*.55*step(vM.z,.1));
        #endif
        normal=normalize(normal+normalize((viewMatrix*vec4(gN2W(pn),0.)).xyz)-normalize((viewMatrix*vec4(gN2W(normalize(vON)),0.)).xyz));`)
        .replace('#include <emissivemap_fragment>', `
        vec3 isi=vec3(0.);
        #ifdef KAYA
          float sic=clamp(vFx.y*1.15+vFx.w,0.,1.6); float cat=pow(gDet.b,1.5);
          isi+=mix(vec3(2.6,.5,.06),vec3(6.,2.6,.7),cat)*cat*sic*1.5+vec3(.9,.12,.01)*sic*sic*.12;
          float fr0=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.5); isi+=uBuz*uKA*(fr0*.5+.05+cat*.14)*min(vTon.g*vTon.g,1.);
        #else
          isi+=vTon*vM.z*vFx.z*4.5*(vM.z>.9?1.:1.35);
          isi+=vec3(3.,.7,.1)*smoothstep(.55,.95,gDet.a+vFx.y*.55-.3)*vFx.y*vFx.y*.8*step(vM.z,.1);
        #endif
        totalEmissiveRadiance+=isi;`)
        .replace('#include <aomap_fragment>', `
          reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=mix(.55,1.,ao); reflectedLight.directSpecular*=mix(.4,1.,ao);`)
        .replace('#include <opaque_fragment>', `
          float fr=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.); outgoingLight+=uKenar*fr*(.35+.65*ao)
          #ifdef KAYA
            *min(vTon.g*vTon.g*1.1,1.5)
          #endif
          ;
          outgoingLight=mix(outgoingLight,vec3(2.6,2.2,2.),clamp(vFx.x,0.,1.)*(.35+.65*fr));
          outgoingLight=mix(outgoingLight,uSisR,smoothstep(150.,430.,-vWP.z)*.92);
          #include <opaque_fragment>`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', `varying mat3 vN2W; vec3 gN2W(vec3 n){ return normalize(vN2W*n); }\nvoid main() {`);
      s.vertexShader = s.vertexShader.replace('void main() {', `varying mat3 vN2W;\nvoid main() { vN2W=mat3(instanceMatrix[0].xyz/max(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),1e-6),instanceMatrix[1].xyz/max(dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),1e-6),instanceMatrix[2].xyz/max(dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz),1e-6));`);
    };
    m.customProgramCacheKey = () => 'ou' + (kaya ? 1 : 0);
    return m;
  }

  basla() { for (const k of this.kume.values()) k.n = 0; }
  // ölçek: sayı ya da Vector3
  ciz(ad, p, q, s = 1, fx = BOS_FX, ton = null) {
    const k = this.kume.get(ad); if (!k || k.n >= k.kap) return;
    if (typeof s === 'number') _s.set(s, s, s); else _s.copy(s);
    const i = k.n++; _m.compose(p, q || _q.identity(), _s).toArray(k.mt, i * 16); this._ek(k, i, fx, ton);
  }
  cizM(ad, mat, fx = BOS_FX, ton = null) { const k = this.kume.get(ad); if (!k || k.n >= k.kap) return; const i = k.n++; mat.toArray(k.mt, i * 16); this._ek(k, i, fx, ton); }
  _ek(k, i, fx, ton) {
    k.fx[i * 4] = fx[0]; k.fx[i * 4 + 1] = fx[1]; k.fx[i * 4 + 2] = fx[2]; k.fx[i * 4 + 3] = fx[3];
    if (ton) { k.tn[i * 3] = ton[0]; k.tn[i * 3 + 1] = ton[1]; k.tn[i * 3 + 2] = ton[2]; } else k.tn[i * 3] = k.tn[i * 3 + 1] = k.tn[i * 3 + 2] = 1;
  }
  bitir() {
    for (const k of this.kume.values()) {
      k.m.count = k.n; k.m.visible = k.n > 0; if (!k.n) continue;
      for (const [a, b] of [[k.m.instanceMatrix, 16], [k.afx, 4], [k.atn, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, k.n * b); a.needsUpdate = true; }
    }
  }
}
