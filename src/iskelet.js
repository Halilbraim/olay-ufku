// Geminin hareketli parçaları. Her parça bir mafsala bağlıdır: M_parça = M_üst · T(mafsal) · R(eksen, açı) · T(kayma)
// Dönme noktaları ve eksenler Blender'dan gelir (MAFSAL); açıları uçuşun kendisi belirler: hız, dönüş, itki, ısı, hasar.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { G } from './g.js';
import { MAFSAL } from './modeller.gen.js';
import { clamp, damp, rnd, v3, TAU } from './yardimci.js';

// lule: [x, y, z, yarıçap] yaprakların mafsal halkası. pervane: hava alığı. panjur: [x, y, z, en, boy, adet]. itici: yön iticileri [konum, yön]
const GOVDE = {
  gemi1: { on: 'g1', kanat: true, kanard: true, lule: [[0.99, 0.03, 2.46, 0.47], [-0.99, 0.03, 2.46, 0.47]], yaprak: 12, pervane: [[0.99, 0.03, -0.45, 0.31], [-0.99, 0.03, -0.45, 0.31]], panjur: [[0.99, 0.545, 0.92, 0.46, 0.66, 5], [-0.99, 0.545, 0.92, 0.46, 0.66, 5]], lamba: [[3.62, -0.42, 0.2], [-3.62, -0.42, 0.2]], supurme: 0.62, tep: 0.34 },
  gemi2: { on: 'g2', kanat: true, kanard: true, lule: [[0, 0.06, 2.99, 0.585]], yaprak: 14, pervane: [], panjur: [[0, 0.63, 1.95, 0.42, 0.42, 3]], lamba: [[3.05, 0.19, 2.66], [-3.05, 0.19, 2.66]], supurme: 0.3, tep: 0.3 },
  gemi3: { on: 'g3', kanat: true, kanard: false, lule: [[1.42, 0.42, 2.26, 0.4], [-1.42, 0.42, 2.26, 0.4], [1.42, -0.42, 2.26, 0.37], [-1.42, -0.42, 2.26, 0.37]], yaprak: 10, pervane: [[1.42, 0.36, -0.52, 0.27], [-1.42, 0.36, -0.52, 0.27], [1.42, -0.36, -0.52, 0.27], [-1.42, -0.36, -0.52, 0.27]], panjur: [[1.42, 0.9, 0.96, 0.5, 0.72, 5], [-1.42, 0.9, 0.96, 0.5, 0.72, 5]], lamba: [[3.18, 0.1, 1.35], [-3.18, 0.1, 1.35]], supurme: 0.2, tep: 0.4 },
};
GOVDE.as_govde = { ...GOVDE.gemi2, on: 'as' };
const ALEV = { mavi: [[0.12, 0.52, 1.0], [0.55, 1.15, 1.7], [0.5, 1.2, 1.9]], kizil: [[1.0, 0.2, 0.1], [1.8, 0.7, 0.4], [2.0, 0.8, 0.4]] };
const LAMBA = [[0.25, 2.6, 0.7], [3, 0.25, 0.18]], KOR = [3.4, 1.05, 0.22];
const M0 = new Matrix4(), M1 = new Matrix4(), M2 = new Matrix4(), _q = new Quaternion(), _q2 = new Quaternion(), _s = new Vector3(), _p = v3(), _e = v3(), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1), BIR = v3(1, 1, 1), _f1 = v3(), _f2 = v3();

export class Iskelet {
  constructor() { this.sifirla(); }
  sifirla() { this.itki = 0.5; this.isi = 0; this.supur = 0; this.yuk = 0; this.yat = 0; this.yunus = 0; this.fren = 0; this.fan = 0; this.tep = [0, 0]; this.sira = 0; this.iv = v3(); this.ov = v3(); this.k = [new Matrix4(), new Matrix4()]; this.puf = 0; this.ucH = [v3(), v3()]; }
  ates() { this.sira ^= 1; this.tep[0] = this.tep[1] = 1; this.isi = Math.min(1, this.isi + 0.028); }

  // uçuş durumundan parça açıları
  guncelle(o, dt) {
    if (dt <= 0) return; const v = o.v, gec = G.kip === 'gecis' || G.kip === 'son' ? clamp((G.hiz - 60) / 300) : 0, dash = o.atil > 0 ? 1 : 0;
    this.iv.copy(v).sub(this.ov).multiplyScalar(1 / Math.max(dt, 1e-3)); this.ov.copy(v);
    this.yat = damp(this.yat, clamp(this.iv.x * 0.012 + v.x * 0.012, -1, 1), 13, dt); this.yunus = damp(this.yunus, clamp(this.iv.y * 0.012 + v.y * 0.016, -1, 1), 13, dt);
    this.itki = damp(this.itki, clamp((G.hiz - 20) / 90 * 0.62 + v.length() * 0.006 + dash * 0.7 + gec, 0, 1.5), dash ? 20 : 5, dt);
    this.supur = damp(this.supur, gec || dash * 0.55, dash ? 16 : 5, dt); this.yuk = damp(this.yuk, clamp(-this.iv.y * 0.0011 - v.y * 0.002, -0.13, 0.13), 10, dt);
    this.fren = damp(this.fren, o.zamanAcik ? 1 : G.kip === 'gecis' && gec < 0.02 ? 0.8 : 0, 8, dt);
    this.isi = Math.max(0, this.isi - dt * 0.17); this.fan += dt * (9 + this.itki * 26); for (let i = 0; i < 2; i++) this.tep[i] = damp(this.tep[i], 0, 15, dt);
  }

  mafsal(ust, ad, cikis, aci = 0, ustAd = null, kay = 0) { // ad: MAFSAL'daki parça. ustAd verilirse mafsal o parçaya göre
    const m = MAFSAL[ad], u = ustAd && MAFSAL[ustAd].p; _p.set(m.p[0] - (u ? u[0] : 0), m.p[1] - (u ? u[1] : 0), m.p[2] - (u ? u[2] : 0));
    if (m.e && aci) _q.setFromAxisAngle(_e.fromArray(m.e), aci); else _q.identity(); M2.compose(_p, _q, BIR); cikis.multiplyMatrices(ust, M2); if (kay) cikis.multiply(M2.makeTranslation(0, 0, kay)); return cikis;
  }

  ciz(o, fx) {
    const c = G.cizim, gv = o.govde || o.tur, t = GOVDE[gv], P = t.on, ton = o.ton, K = M1; M0.compose(o.p, o.q, _s.setScalar(o.olcek || 1));
    if (o.geri > 0.01) M0.multiply(M2.makeTranslation(0, 0, o.geri * 0.10));
    c.cizM(gv, M0, fx, ton);
    for (let i = 0; i < 2; i++) {
      const R = i === 0, s = R ? 1 : -1, ek = R ? 'R' : 'L', kn = P + '_kanat' + ek, m = MAFSAL[kn], W = this.k[i];
      // kanat: Rz esneme (yük altında uçlar yukarı/aşağı), Ry süpürme
      _q.setFromAxisAngle(Y, -s * this.supur * t.supurme); _q2.setFromAxisAngle(Z, s * (this.yuk + Math.sin(G.rt * 2.3 + i) * 0.004)); _q.multiply(_q2);
      W.multiplyMatrices(M0, M2.compose(_p.fromArray(m.p), _q, BIR)); c.cizM(kn, W, fx, ton);
      c.cizM(P + '_kanatcik' + ek, this.mafsal(W, P + '_kanatcik' + ek, K, s * (this.yat * 0.5) + this.yunus * 0.42, kn), fx, ton);
      c.cizM(P + '_top' + ek, this.mafsal(W, P + '_top' + ek, K, 0, kn, this.tep[i] * t.tep), fx, ton);
      this.ucH[i].set(0, 0, -1.25).applyMatrix4(K); // namlu ağzı (dünyada)
      c.cizM(P + '_dumen' + ek, this.mafsal(M0, P + '_dumen' + ek, K, -this.yat * 0.5 + s * this.fren * 0.45), fx, ton);
      c.cizM(P + '_fren' + ek, this.mafsal(M0, P + '_fren' + ek, K, this.fren * 0.95), fx, ton);
      if (t.kanard) c.cizM(P + '_kanard' + ek, this.mafsal(M0, P + '_kanard' + ek, K, -this.yunus * 0.5 + s * this.yat * 0.16), fx, ton);
      // seyir lambaları: çift çakar
      const l = t.lamba[i], f = (G.rt * 0.8 + i * 0.5) % 1, yan = f < 0.06 || (f > 0.14 && f < 0.2) ? 1.6 : 0.12; _p.set(l[0] - m.p[0], l[1] - m.p[1], l[2] - m.p[2]); K.multiplyMatrices(W, M2.compose(_p, _q.identity(), _s.set(0.07, 0.07, 0.07))); c.cizM('g_lamba', K, [0, 0, yan, 0], LAMBA[i]);
    }
    // lüleler: itki artınca yapraklar açılır, türbin döner, yanma odası parlar
    const ac = 0.30 - this.itki * 0.42, yn = [0, 0, 0.42 + this.itki * 0.75 + Math.sin(G.rt * 47) * 0.03, 0];
    t.lule.forEach((L, j) => {
      const [x, y, z, r] = L;
      for (let i = 0; i < t.yaprak; i++) { const a = (i / t.yaprak) * TAU + 0.13; _q.setFromAxisAngle(Z, a - Math.PI / 2); _q2.setFromAxisAngle(X, ac + Math.sin(G.rt * 31 + i * 2.1 + j) * 0.008 * this.itki); _q.multiply(_q2); _p.set(x + Math.cos(a) * r, y + Math.sin(a) * r, z); K.multiplyMatrices(M0, M2.compose(_p, _q, _s.set((r * 12.6) / t.yaprak, r, r * 1.02))); c.cizM('g_yaprak', K, fx, ton); }
      _p.set(x, y, z - r * 0.02); _q.setFromAxisAngle(Z, (j % 2 ? -1 : 1) * this.fan); K.multiplyMatrices(M0, M2.compose(_p, _q, _s.set(r * 0.84, r * 0.84, r * 0.84))); c.cizM('g_turbin', K, fx, ton);
      _p.set(x, y, z - r * 0.30); K.multiplyMatrices(M0, M2.compose(_p, _q.identity(), _s.set(r * 0.82, r * 0.82, r * 0.82))); c.cizM('g_yanma', K, yn, ton);
    });
    t.pervane.forEach((L, j) => { _p.set(L[0], L[1], L[2]); _q.setFromAxisAngle(Z, (j % 2 ? 1 : -1) * this.fan * 0.7); K.multiplyMatrices(M0, M2.compose(_p, _q, _s.set(L[3], L[3], L[3]))); c.cizM('g_pervane', K, fx, ton); });
    // panjurlar: silahlar ısındıkça kalkar, altındaki petek kor gibi yanar
    const pa = 0.06 + this.isi * 0.85, kor = [0, 0, this.isi * this.isi * 1.1, 0];
    for (const [x, y, z, en, boy, n] of t.panjur) {
      K.multiplyMatrices(M0, M2.compose(_p.set(x, y - 0.035, z + boy / 2), _q.identity(), _s.set(en * 0.94, 0.5, boy))); c.cizM('g_kor', K, kor, KOR);
      for (let i = 0; i < n; i++) { _q.setFromAxisAngle(X, pa); K.multiplyMatrices(M0, M2.compose(_p.set(x, y + 0.012, z + (boy / n) * i + 0.01), _q, _s.set(en, 0.5, (boy / n) * 1.06))); c.cizM('g_kanatcik', K, fx, ton); }
    }
  }

  // egzoz: dış alev, çekirdek ve şok elmasları (egzoz basıncı dış ortamı aşınca jette art arda parlak düğümler oluşur, aralıkları itkiyle açılır)
  alev(o, guc, renk = 'mavi') {
    const e = G.efekt, [D, C, S] = ALEV[renk], a = _f1, b = _f2, bk = o.olcek || 1, d = (l, z, h) => h.set(l[0], l[1], z).multiplyScalar(bk).applyQuaternion(o.q).add(o.p);
    for (const m of GOVDE[o.govde || o.tur].lule) {
      const r = m[3], z0 = m[2] + r * 0.2, L = (0.9 + guc * 1.25) * rnd(0.94, 1.06); d(m, z0, a); d(m, z0 + L, b); e.cizgi(a, b, r * bk * 1.15, D[0] * guc, D[1] * guc, D[2] * guc, 1, 0.55);
      d(m, z0 + L * 0.42, b); e.cizgi(a, b, r * bk * 0.62, C[0] * guc, C[1] * guc, C[2] * guc, 0, 0.6);
      const n = 3 + (guc > 1.7 ? 2 : 0), ar = r * (0.62 + guc * 0.36); for (let i = 0; i < n; i++) { const z = z0 + r * 0.9 + ar * (i + 0.5), k = (1 - i / n) * guc; d(m, z - ar * 0.22, a); d(m, z + ar * 0.22, b); e.cizgi(a, b, r * bk * 0.34 * (1 - i * 0.13), S[0] * k, S[1] * k, S[2] * k, 0, 0.75); }
    }
  }

  // yön iticileri: yana ivmelenirken ters taraftan kısa gaz püskürür
  puskurt(o, dt) {
    this.puf -= dt; const a = this.iv, L = Math.hypot(a.x, a.y); if (L < 85 || this.puf > 0) return; this.puf = 0.028; const s = Math.sign(a.x);
    if (Math.abs(a.x) > 60) for (const z of [-2.2, 1.7]) { o.dunyaya([-s * (z < 0 ? 0.5 : 1.55), 0.05, z], _p); G.efekt.bulut(_p, -s * 15 + o.v.x, rnd(-1, 1), 4, [0.55, 0.75, 0.9], 0.17, 0.12, 0.62, 3); }
    if (Math.abs(a.y) > 60) { const u = -Math.sign(a.y); for (const x of [-0.6, 0.6]) { o.dunyaya([x, u * 0.5, -1.6], _p); G.efekt.bulut(_p, rnd(-1, 1), u * 13 + o.v.y, 4, [0.55, 0.75, 0.9], 0.15, 0.1, 0.5, 3); } }
  }

  // gemi parçalanınca hareketli parçalar da mafsalından kopar
  dagit(o, v) {
    const t = GOVDE[o.govde || o.tur]; if (!t) return; for (const ek of ['R', 'L']) for (const ad of ['kanat', 'kanatcik', 'top', 'dumen', 'fren', 'kanard']) { const a = t.on + '_' + ad + ek, m = MAFSAL[a]; if (!m) continue; o.dunyaya(m.p, _p); const y = _p.clone().sub(o.p).normalize(); G.fizik.ekle({ ad: a, p: _p.clone(), v: y.multiplyScalar(rnd(7, 15)).add(v), q: o.q.clone(), av: v3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), s: o.olcek || 1, r: ad === 'kanat' ? 1.1 : 0.4, m: ad === 'kanat' ? 1.2 : 0.1, o: rnd(3.4, 5.6), ton: o.ton, sic: 0.8, isi: 1 }); }
    for (const [x, y, z, r] of t.lule) for (let i = 0; i < 5; i++) { const a = rnd(TAU); o.dunyaya([x + Math.cos(a) * r, y + Math.sin(a) * r, z], _p); G.fizik.ekle({ ad: 'g_yaprak', p: _p.clone(), v: v3(Math.cos(a) * rnd(6, 16), Math.sin(a) * rnd(6, 16), rnd(2, 14)).add(v), q: o.q.clone(), av: v3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), s: r, r: 0.2, m: 0.03, o: rnd(2, 4), sic: 1, isi: 0.3 }); }
  }
}
