// Modeller: Blender çıktısını okur, kayaları üretir ve her şeyi örneklemeyle (instancing) çizer.
// Aynı modelden 200 tane bile olsa tek çizim çağrısı yapılır.
import * as THREE from 'three';
import { LISTE, VERI, MAFSAL } from '../modeller.gen.js';
import { G } from '../g.js';
import { gemiAyir } from './kirik.js';
import { al, doku, doldur, geoKur } from './hazirla.js';

const _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1), _q = new THREE.Quaternion();
const GEMI = /^(gemi\d|g\d?_|namlu|as_|mekik|yol_)/; // oyuncu gemisinin parçaları
export const BOS_FX = [0, 0, 1, 0]; // parlama, hasar, ışıma, sıcaklık

function kristalGeo() { // altıgen iki uçlu kristal
  const P = [], N = 6, A = [0, 0, 1.0], B = [0, 0, -0.75]; const h = (i, z, r) => [Math.cos((i / N) * 6.2832) * r, Math.sin((i / N) * 6.2832) * r, z];
  for (let i = 0; i < N; i++) { const a = h(i, 0.45, 0.32), b = h(i + 1, 0.45, 0.32), c = h(i, -0.4, 0.36), d = h(i + 1, -0.4, 0.36); P.push(...a, ...b, ...A, ...c, ...d, ...b, ...c, ...b, ...a, ...d, ...c, ...B); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const n = P.length / 3, R = new Uint8Array(n * 4).fill(255), M = new Uint8Array(n * 4); for (let i = 0; i < n; i++) M.set([20, 30, 120, 255], i * 4);
  g.setAttribute('aRenk', new THREE.BufferAttribute(R, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true)); return g;
}

// base64 + gzip çözümü ve akışların geri toplanması (yazan: araclar/paketle.mjs)
function bayt(s) { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const h = atob(s), n = h.length, d = new Uint8Array(n); for (let i = 0; i < n; i++) d[i] = h.charCodeAt(i); return d; }
export async function modelAc() {
  const b = new Uint8Array(await new Response(new Blob([bayt(VERI)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), V = LISTE.reduce((t, k) => t + k[1], 0), I = LISTE.reduce((t, k) => t + k[2], 0);
  let ust = 0, alt = V * 3, nr = V * 6, rn = V * 9, ml = V * 13, d0 = V * 17; const cik = new Map();
  for (const [ad, nv, ni, ek] of LISTE) {
    const p = new Float32Array(nv * 3), nf = new Float32Array(nv * 3), rk = new Uint8Array(nv * 4), mt = new Uint8Array(nv * 4), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), kp = ek / 32767;
    for (let c = 0; c < 3; c++) for (let i = c, e = 0; i < p.length; i += 3) { const z = (b[ust++] << 8) | b[alt++]; e = ((e + ((z >>> 1) ^ -(z & 1))) << 16) >> 16; p[i] = e * kp; }
    for (let c = 0; c < 3; c++) for (let i = c, e = 0; i < nf.length; i += 3) { e = ((e + b[nr++]) << 24) >> 24; nf[i] = e / 127; }
    for (let c = 0; c < 4; c++) for (let i = c, e = 0; i < rk.length; i += 4) rk[i] = e = (e + b[rn++]) & 255;
    for (let c = 0; c < 4; c++) for (let i = c, e = 0; i < mt.length; i += 4) mt[i] = e = (e + b[ml++]) & 255;
    for (let i = 0, en = 0; i < ni; i++, d0++) { const z = b[d0] | (b[d0 + I] << 8) | (b[d0 + 2 * I] << 16), x = en - ((z >>> 1) ^ -(z & 1)); ix[i] = x; if (x >= en) en = x + 1; }
    cik.set(ad, { p, nf, rk, mt, ix });
  }
  return cik;
}

export class Cizim {
  constructor(sahne) {
    this.sahne = sahne; this.kume = new Map(); this.geo = new Map(); this.parcalar = new Map(); this.malz = new Map(); this.bukum = { f: 0, p: new THREE.Vector3(), R: 1 }; this.golge = { p: new THREE.Vector3(), y: new THREE.Vector3(0, 1, 0) }; // golge: geminin yeri ve ışığın yönü (ana.js verir)
    this.panel = doku(512); this.kayaT = doku(512); this.pul = doku(512); this.sac = doku(512);
    this.ort = { uKenar: { value: new THREE.Vector3(0.3, 0.4, 0.6) }, uSisR: { value: new THREE.Vector3(0.02, 0.02, 0.04) }, uKA: { value: new THREE.Vector3(0.3, 0.25, 0.2) }, uKB: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uBuz: { value: 0 }, uZ: { value: 0 }, uPanel: { value: this.panel }, uKaya: { value: this.kayaT } };
  }

  async yukle() {
    for (const [ad, { p, nf, rk, mt, ix }] of await modelAc()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nf, 3)); g.setAttribute('aRenk', new THREE.BufferAttribute(rk, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(mt, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
      this.geo.set(ad, g);
    }
    const K = { hurda1: 130, hurda2: 130, hurda3: 130, hurda4: 130, kale_plaka: 48, ogutucu_cene: 4, ogutucu_ust: 8, ogutucu_alt: 8, sinek: 60, mizrak: 24, diken: 40, kale: 12, nisanci: 14, tasiyici: 3, taret: 26, sinek_pence: 230, nisanci_halka: 100, kale_cark: 14, tasiyici_kapak: 16, tasiyici_radar: 4, taret_namlu: 30, diken_ok: 520, kapi_cark: 18, ist_halka: 1, ist_govde: 1, maden: 9, vatoz: 7, kruvazor: 7, dikit: 12, fuze: 48, dron: 8, namlu: 8, konteyner: 12, kapi_dugum: 16, gecit: 10, lev_segman: 30, lev_kemik: 30, lev_diken: 60, lev_pul: 90, lev_yele: 14, lev_yuzgecL: 5, lev_yuzgecR: 5, goz_plaka: 20, goz_halka: 6, enkaz1: 10, enkaz2: 14, enkaz3: 10 };
    for (const a of Object.keys(MAFSAL)) K[a] ??= /^(mizrak|nisanci)/.test(a) ? 28 : 3; Object.assign(K, { yol_halka: 6, yol_pence: 24, mekik: 4, mekik_canak: 4, as_govde: 2, g_yaprak: 120, g_turbin: 8, g_pervane: 6, g_yanma: 6, g_lamba: 4, g_kanatcik: 12, g_kor: 4 });
    const D = { amiral: 0.07, ogutucu: 0.12, goz_kure: 0.16, goz_halka: 0.16, tasiyici: 0.16, enkaz1: 0.13, enkaz2: 0.13, enkaz3: 0.13 };
    for (const [ad] of LISTE) this.ekle(ad, this.geo.get(ad), K[ad] || 3, /^lev_/.test(ad) ? 0.21 : GEMI.test(ad) ? 0.42 : D[ad] || 0.3, /^lev_/.test(ad) ? 'deri' : GEMI.test(ad) ? 'gemi' : ad === 'vatoz' ? 'canli' : false);
    const P = { sinek: 4, mizrak: 5, kale: 7, nisanci: 5, tasiyici: 9, taret: 4, konteyner: 5, kapi_dugum: 5, diken: 5, enkaz1: 8, enkaz2: 5, enkaz3: 8, ogutucu_ust: 4, ogutucu_alt: 5, ogutucu: 14, goz_halka: 6, goz_kure: 9, gemi1: 9, gemi2: 8, gemi3: 9, as_govde: 8, mekik: 9, amiral: 16, goz_plaka: 3 };
    for (const [ad, k] of Object.entries(P)) if (this.geo.has(ad)) this.parcaEkle(ad, gemiAyir(this.geo.get(ad), k), { sinek: 26, mizrak: 12, diken: 14, goz_plaka: 10 }[ad] || 6, GEMI.test(ad) ? 0.42 : D[ad] || 0.3, GEMI.test(ad) ? 'gemi' : false);
    for (let i = 0; i < 5; i++) { const { g, k } = await al('tas' + i); this.ekle('kaya' + i, geoKur(g), 70, 0.42, true); this.parcaEkle('kaya' + i, k.map(p => ({ g: geoKur(p.d), c: p.c, r: p.r })), 22, 0.42, true); this.ekle('uzakkaya' + i, geoKur(await al('uzak' + i)), 90, 0.42, true); if (G.tel) this.kume.get('kaya' + i).uz = this.kume.get('uzakkaya' + i); }
    this.ekle('parca', geoKur(await al('parca')), 420, 0.6, true);
    this.ekle('kristal', kristalGeo(), 520, 0.3, false); this.ekle('akinti', geoKur(await al('akinti')), 84, 0.42, true);
    await Promise.all([[this.panel, 'panel'], [this.kayaT, 'kaya'], [this.pul, 'pul'], [this.sac, 'sac']].map(k => doldur(...k)));
  }

  parcaEkle(ad, L, kap, det, tur) { this.parcalar.set(ad, L.map((k, i) => { const a = ad + '#' + i; this.ekle(a, k.g, kap, det, tur); this.kume.get(a).m.castShadow = false; return { ad: a, c: k.c, r: k.r }; })); }

  ekle(ad, geo, kap, det, kaya) {
    const g = geo.clone(), fx = new THREE.InstancedBufferAttribute(new Float32Array(kap * 4), 4).setUsage(THREE.DynamicDrawUsage), tn = new THREE.InstancedBufferAttribute(new Float32Array(kap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iFx', fx); g.setAttribute('iTon', tn);
    const m = new THREE.InstancedMesh(g, this.malzeme(det, kaya), kap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = /^(gemi\d$|g\d_|namlu|dron|kaya\d$|enkaz\d$|lev_)/.test(ad); /* gölge kutusu yalnız geminin çevresidir: uzaktaki düşmanı oraya çizmek boşa iş */ m.receiveShadow = true;
    const k = { m, fx: fx.array, tn: tn.array, mt: m.instanceMatrix.array, afx: fx, atn: tn, kap, n: 0, g: 0, yar: 0, uz: null }; this.sahne.add(m); this.kume.set(ad, k);
    if (m.castShadow) { g.computeBoundingSphere(); k.yar = g.boundingSphere.center.length() + g.boundingSphere.radius; m.onBeforeShadow = () => { m.count = k.g; }; m.onAfterShadow = () => { m.count = k.n; }; }
  }

  malzeme(det, tur) { // aynı ayrıntı ölçeğini kullanan bütün modeller tek malzemeyi paylaşır
    const an = det + '|' + tur, kaya = tur === true; if (this.malz.has(an)) return this.malz.get(an);
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: 1 }); this.malz.set(an, m);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.ort, { uDet: { value: det } }, tur === 'deri' ? { uPanel: { value: this.pul } } : tur === 'gemi' ? { uPanel: { value: this.sac } } : {});
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aRenk,aMat,iFx; attribute vec3 iTon; varying vec4 vR,vM,vFx; varying vec3 vTon,vOP,vON,vWP; ${tur === 'canli' ? 'uniform float uZ;' : ''}`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        ${tur === 'canli' ? `{ float x=abs(position.x),g=uZ*2.1+iFx.w-x*.62; objectNormal.x-=(sin(g)*.11*x-cos(g)*.034*x*x)*sign(position.x)*objectNormal.y; objectNormal=normalize(objectNormal); }` : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${tur === 'canli' ? `float cx=abs(position.x),cf=uZ*2.1+iFx.w,cg=cf-cx*.62,ca=.055*cx*cx,ck=max(0.,position.z-1.1); transformed.y+=sin(cg)*ca-cos(cf)*.12+sin(cf-2.-ck*.8)*ck*.10; transformed.x+=sin(cf*.5-ck*.7)*ck*.09;` : ''}
        vR=aRenk; vM=aMat; vFx=iFx; vTon=iTon; vOP=position${kaya ? '*pow(max(length(instanceMatrix[0].xyz),.6),.72)' : ''}; vON=normal; vWP=(instanceMatrix*vec4(position,1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        ${kaya ? '#define KAYA' : tur === 'gemi' ? '#define GEMI' : ''}
        varying vec4 vR,vM,vFx; varying vec3 vTon,vOP,vON,vWP; uniform vec3 uKenar,uSisR,uKA,uKB; uniform float uDet,uBuz,uZ; uniform sampler2D uPanel,uKaya; vec4 gDet; vec3 gPert;`)
        .replace('#include <color_fragment>', `
        vec3 bl=pow(abs(vON),vec3(5.)); bl/=bl.x+bl.y+bl.z;
        #ifdef KAYA
          vec4 dx=texture2D(uKaya,vOP.zy*uDet),dy=texture2D(uKaya,vOP.xz*uDet),dz=texture2D(uKaya,vOP.xy*uDet);
        #elif defined(GEMI)
          vec4 dx=texture2D(uPanel,vOP.zy*uDet),dy=texture2D(uPanel,vOP.zx*uDet).yxzw,dz=texture2D(uPanel,vOP.xy*uDet);
        #else
          vec4 dx=texture2D(uPanel,vOP.zy*uDet),dy=texture2D(uPanel,vOP.xz*uDet),dz=texture2D(uPanel,vOP.xy*uDet);
        #endif
        gDet=dx*bl.x+dy*bl.y+dz*bl.z;
        vec2 px=dx.xy*2.-1.,py=dy.xy*2.-1.,pz=dz.xy*2.-1.;
        gPert=vec3(0.,px.y,px.x)*bl.x+vec3(py.x,0.,py.y)*bl.y+vec3(pz.x,pz.y,0.)*bl.z;
        float ao=clamp(vR.a,0.,1.);
        #ifdef KAYA
          vec3 tb=mix(uKB,uKA,smoothstep(.25,.75,gDet.a+(ao-.6)*.5))*vTon; tb*=.45+.75*ao; tb*=1.-gDet.b*.5;
        #else
          vec3 tb=pow(max(vR.rgb,vec3(0.)),vec3(2.2)); if(vM.a>.5&&vM.z<.05) tb*=vTon; tb*=.72+gDet.b*.56; float kurum=smoothstep(.35,.9,gDet.b+vFx.y*.9-.25)*vFx.y; tb*=1.-kurum*.8;
        #endif
        diffuseColor.rgb*=tb;`)
        .replace('#include <roughnessmap_fragment>', `
        #ifdef KAYA
          float roughnessFactor=mix(.92,.22+gDet.a*.35,uBuz);
        #else
          float roughnessFactor=clamp(vM.y+(gDet.a-.5)*.45*step(.12,vM.y),.05,1.);
        #endif`)
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor=clamp(vM.x,0.,1.);`)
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
          isi+=vTon*max(vM.z,0.)*vFx.z*4.5*(vM.z>.9?1.:1.35);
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
          outgoingLight=mix(outgoingLight,uSisR,smoothstep(150.,430.,-vWP.z)*.92*(1.-.8*clamp(-vFx.w,0.,1.))); // fx.w < 0: çok büyük ve uzak cisim, siste kaybolmaz
          #include <opaque_fragment>`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', `varying mat3 vN2W; vec3 gN2W(vec3 n){ return normalize(vN2W*n); }\nvoid main() {`);
      s.vertexShader = s.vertexShader.replace('void main() {', `varying mat3 vN2W;\nvoid main() { vN2W=mat3(instanceMatrix[0].xyz/max(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),1e-6),instanceMatrix[1].xyz/max(dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),1e-6),instanceMatrix[2].xyz/max(dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz),1e-6));`);
    };
    m.customProgramCacheKey = () => 'ou' + (kaya ? 1 : tur === 'gemi' ? 2 : tur === 'canli' ? 3 : 0);
    return m;
  }

  basla() { for (const k of this.kume.values()) k.n = k.g = 0; }
  // ölçek: sayı ya da Vector3
  ciz(ad, p, q, s = 1, fx = BOS_FX, ton = null) {
    let k = this.kume.get(ad); if (k?.uz && s < (14 - p.z) * 0.03 && k.uz.n < k.uz.kap) k = k.uz; /* telefonda ekranda ~20 pikselden küçük kaya */ if (!k || k.n >= k.kap) return;
    if (typeof s === 'number') _s.set(s, s, s); else _s.copy(s);
    const i = k.n++; _m.compose(p, q || _q.identity(), _s); if (this.bukum.f > 0) this._gelgit(p); _m.toArray(k.mt, i * 16); this._ek(k, i, fx, ton); if (k.yar) this._golge(k, i);
  }
  // Gölge kutusu yalnız geminin çevresidir. Oraya düşebilecek örnekler dizinin başında toplanır, gölge geçişi yalnız ilk k.g taneyi çizer.
  _golge(k, i) {
    const { p, y } = this.golge, m = k.mt, o = i * 16, X = m[o + 12] - p.x, Y = m[o + 13] - p.y, Z = m[o + 14] - p.z, t = X * y.x + Y * y.y + Z * y.z, R = k.yar * Math.sqrt(Math.max(m[o] ** 2 + m[o + 1] ** 2 + m[o + 2] ** 2, m[o + 4] ** 2 + m[o + 5] ** 2 + m[o + 6] ** 2, m[o + 8] ** 2 + m[o + 9] ** 2 + m[o + 10] ** 2)), u = 14.5 + R;
    if (X * X + Y * Y + Z * Z - t * t > u * u || t > 27 + R || t < -36 - R) return; const j = k.g++; if (j === i) return;
    for (const [d, n] of [[m, 16], [k.fx, 4], [k.tn, 3]]) for (let q = 0; q < n; q++) { const e = d[j * n + q]; d[j * n + q] = d[i * n + q]; d[i * n + q] = e; }
  }
  // gelgit: karadeliğe bakan doğrultuda uzama, dik doğrultularda incelme (e·c² = 1, hacim korunur).  sütun' = c·s + (e-c)·d·(d·s)
  _gelgit(p) { const b = this.bukum, x = b.p.x - p.x, y = b.p.y - p.y, z = b.p.z - p.z, u = Math.hypot(x, y, z); if (u > b.R || u < 0.05) return; const w = 1 - u / b.R, e = 1 + b.f * 3.4 * w * w * w, c = 1 / Math.sqrt(e), a = _m.elements, X = x / u, Y = y / u, Z = z / u; for (let i = 0; i < 12; i += 4) { const k = (e - c) * (X * a[i] + Y * a[i + 1] + Z * a[i + 2]); a[i] = c * a[i] + k * X; a[i + 1] = c * a[i + 1] + k * Y; a[i + 2] = c * a[i + 2] + k * Z; } }
  cizM(ad, mat, fx = BOS_FX, ton = null) { const k = this.kume.get(ad); if (!k || k.n >= k.kap) return; const i = k.n++; mat.toArray(k.mt, i * 16); this._ek(k, i, fx, ton); if (k.yar) this._golge(k, i); }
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
