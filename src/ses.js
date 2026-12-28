// Ses motoru: sentez.js'in ürettiği efektleri uzaya yerleştirip çalar, müziği canlı sıralar. Hazır ses dosyası yoktur.
import { G } from './g.js';
import { clamp, damp, rnd } from './yardimci.js';
import { TARIF, SIRA, SR, uret } from './sentez.js';
import Isci from './sentez.isci.js?worker&inline';

const mf = m => 440 * Math.pow(2, (m - 69) / 12), uss = (t, k) => Math.exp(-t * k), gur = () => Math.random() * 2 - 1;

// ses: [kazanç, en kısa aralık (sn), perde oynaması, yankı]
const AYAR = { plazma: [0.20, 0.05, 0.04, 0.03], dron: [0.10, 0.05, 0.08, 0.02], isabet: [0.17, 0.035, 0.14, 0.02], sek: [0.17, 0.06, 0.12, 0.10], krit: [0.27, 0.05, 0.05, 0.10], patla: [0.46, 0.045, 0.14, 0.18], patlaBuyuk: [0.62, 0.07, 0.10, 0.30], patlaDev: [0.90, 0.3, 0.03, 0.5], kayaKir: [0.46, 0.05, 0.14, 0.16], kayaBuyuk: [0.68, 0.1, 0.08, 0.32], buzKir: [0.46, 0.05, 0.12, 0.30], tasTas: [0.26, 0.05, 0.16, 0.14], metalCarp: [0.22, 0.05, 0.14, 0.18], metalKop: [0.44, 0.1, 0.10, 0.30], tikirti: [0.30, 0.045, 0.2, 0.04],
  fuze: [0.30, 0.035, 0.12, 0.08], topla: [0.20, 0.03, 0, 0.12], hurda: [0.24, 0.05, 0.03, 0.12], kalkan: [0.5, 0.06, 0.05, 0.2], govde: [0.72, 0.1, 0.05, 0.18], dusmanAt: [0.17, 0.06, 0.08, 0.06], dusmanAgir: [0.32, 0.08, 0.08, 0.16], simsek: [0.32, 0.07, 0.12, 0.12], lazer: [0.4, 0.2, 0.03, 0.1], uyari: [0.36, 0.5, 0, 0.1], ray: [0.44, 0.1, 0.05, 0.28], buyukIsin: [0.55, 0.4, 0.03, 0.3], kukreme: [0.85, 0.5, 0.04, 0.45], gecisUgultu: [0.7, 0.8, 0.04, 0.25], kayaGecis: [0.42, 0.14, 0.12, 0.06], vinlama: [0.34, 0.07, 0.1, 0.05], evrim: [0.85, 0.5, 0, 0.5], seviye: [0.6, 0.3, 0, 0.35], gecis: [0.7, 1, 0, 0.3], tik: [0.4, 0.03, 0, 0], sec: [0.5, 0.05, 0, 0.1] };
const KIS = { patlaDev: 0.62, bossOlum: 0.6, olum: 0.7, kukreme: 0.5, buyukIsin: 0.32, kayaBuyuk: 0.25, patlaBuyuk: 0.25, evrim: 0.4, gecisUgultu: 0.35, govde: 0.3 }; // büyük ses gelince müzik geri çekilir
const ENCOK = 44; // aynı anda çalan ses sınırı

// müzik: kök nota, akorlar (köke göre yarım ses), bas ve arpej desenleri
const BAS1 = '0..0..0.0..0..7.', BAS2 = '0.00.00.0.00.07.', BAS3 = '0000000000007777', BAS4 = '0...0...0...0.7.';
const IZ = {
  baslik: { bpm: 74, kok: 45, akor: [[-4, 0, 3, 7], [-2, 2, 5, 10], [0, 3, 7, 12], [3, 7, 10, 14]], arp: [0, 2, 1, 3, 2, 3, 1, 2], bas: BAS4, org: 1, kat: [1, 0.55, 0, 0] },
  s0: { bpm: 112, kok: 50, akor: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]], arp: [0, 1, 2, 3, 2, 1, 2, 3], bas: BAS1 },
  s1: { bpm: 104, kok: 52, akor: [[0, 3, 7, 14], [5, 8, 12, 15], [-4, 0, 3, 7], [-5, -1, 2, 7]], arp: [3, 1, 2, 0, 3, 2, 1, 2], bas: BAS4, cam: 1 },
  s2: { bpm: 124, kok: 48, akor: [[0, 3, 7, 12], [1, 5, 8, 13], [0, 3, 7, 10], [-2, 1, 5, 10]], arp: [0, 0, 2, 1, 0, 3, 2, 1], bas: BAS2 },
  s3: { bpm: 100, kok: 45, akor: [[-4, 0, 3, 7], [-2, 2, 5, 10], [0, 3, 7, 12], [3, 7, 10, 14]], arp: [0, 2, 1, 3, 2, 3, 1, 2], bas: BAS1, org: 1, saat: 1 },
  boss: { bpm: 136, kok: 50, akor: [[0, 3, 7, 12], [0, 3, 8, 12], [-2, 1, 5, 10], [-1, 2, 7, 11]], arp: [0, 3, 1, 3, 2, 3, 1, 3], bas: BAS3, sert: 1 },
  son: { bpm: 66, kok: 45, akor: [[-4, 0, 3, 7], [-2, 2, 5, 10], [0, 4, 7, 12], [0, 4, 7, 16]], arp: [0, 1, 2, 3, 2, 1, 3, 2], bas: BAS4, org: 1, kat: [1, 0.6, 0, 0] },
};

export class Ses {
  constructor() { this.hazir = false; this.son = {}; this.kuasar = 0; this.yog = 0; this.yogH = 1; this.zincir = 0; this.canli = 0; this.ham = {}; this.sonV = {}; this.hazirla(); }

  baslat() {
    if (this.hazir) { if (this.c.state === 'suspended') this.c.resume().catch(() => {}); return; }
    let c; try { c = this.c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; }
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    this.ana = g(0.9); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 12; k.ratio.value = 5; k.attack.value = 0.003; k.release.value = 0.18; this.ana.connect(k); this.cikis = g(0.95); const l = c.createDynamicsCompressor(); l.threshold.value = -4; l.knee.value = 0; l.ratio.value = 20; l.attack.value = 0.001; l.release.value = 0.07; k.connect(l); l.connect(this.cikis); this.cikis.connect(c.destination);
    this.efB = g(1); this.efF = c.createBiquadFilter(); this.efF.type = 'lowpass'; this.efF.frequency.value = 20000; this.efF.Q.value = 0.5; this.efB.connect(this.efF); this.efF.connect(this.ana); this.muB = g(1); this.muF = c.createBiquadFilter(); this.muF.type = 'lowpass'; this.muF.frequency.value = 18000; this.muF.Q.value = 0.4; this.muDuck = g(1); this.muB.connect(this.muF); this.muF.connect(this.muDuck); this.muKis = g(1); this.muDuck.connect(this.muKis); this.muKis.connect(this.ana);
    // yankı: üstel sönen gürültüden oda tepkisi
    const n = (c.sampleRate * 2.8) | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; y += (gur() - y) * (0.7 * uss(t, 1.6) + 0.05); d[i] = y * uss(t, 2.1) * clamp(t * 90); } }
    this.yan = c.createConvolver(); this.yan.buffer = ir; const yg = g(0.55); this.yan.connect(yg); yg.connect(this.ana);
    this.gecik = c.createDelay(1); this.gecik.delayTime.value = 0.4; const gb = g(0.38), gf = c.createBiquadFilter(); gf.type = 'lowpass'; gf.frequency.value = 2600; this.gecik.connect(gf); gf.connect(gb); gb.connect(this.gecik); gf.connect(this.muB);
    // sürekli sesler: motor (hızla süzgeci açılır, yana kayınca yana kayar) ve kuasar ışını
    this.motG = g(0); this.motF = c.createBiquadFilter(); this.motF.type = 'lowpass'; this.motF.frequency.value = 400; this.motF.Q.value = 0.5; this.motP = c.createStereoPanner(); this.motF.connect(this.motG); this.motG.connect(this.motP); this.motP.connect(this.efB); this.kuG = g(0); this.kuG.connect(this.efB); this.dongu = {};
    this.hazir = true; this.sesAyar(); this.adim = 0; this.sonraki = c.currentTime + 0.1; this.tz = 1; clearInterval(this.za); this.za = setInterval(() => this.sirala(), 25); if (!this.iz) this.muzik('baslik');
  }
  // sesler açılışta Worker'da üretilir; Worker kurulamazsa kare kare ana iş parçacığında
  hazirla() {
    this.bek = SIRA.map(a => [a, 0]); for (const a of SIRA) for (let v = 1; v < TARIF[a][0]; v++) this.bek.push([a, v]);
    try { const w = (this.isci = new Isci()); w.onmessage = e => { this.canliIsci = true; if (e.data) this.koy(...e.data); else { w.terminate(); this.isci = null; } }; w.onerror = () => { this.isci = null; }; w.postMessage(1); setTimeout(() => { if (!this.canliIsci) this.isci = null; }, 5000); } catch { this.isci = null; }
  }
  koy(ad, v, L, R) { (this.ham[ad] ||= [])[v] ||= [L, R || L]; }
  birUret() { while (this.bek.length) { const [a, v] = this.bek.shift(); if (!this.ham[a]?.[v]) { this.koy(a, v, ...uret(a, v)); return; } } }
  tampon(ad) { // her çalışta başka bir çeşit; AudioBuffer ilk kullanımda kurulur
    const H = this.ham[ad]; if (!H) return null; const n = H.length; let v = n > 1 ? ((this.sonV[ad] || 0) + 1 + ((Math.random() * (n - 1)) | 0)) % n : 0; while (!H[v]) v = (v + 1) % n; this.sonV[ad] = v; let b = H[v];
    if (Array.isArray(b)) { const [L, R] = b, k = L === R ? 1 : 2; b = this.c.createBuffer(k, L.length, SR); b.copyToChannel(L, 0); if (k > 1) b.copyToChannel(R, 1); H[v] = b; } return b;
  }
  _dongu(ad, hedef) { const b = !this.dongu[ad] && this.tampon(ad); if (!b) return this.dongu[ad]; const s = this.c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(hedef); s.start(); return (this.dongu[ad] = s); }
  sesAyar() { if (!this.hazir) return; const a = G.ayar, t = this.c.currentTime; this.cikis.gain.setTargetAtTime(a.ses, t, 0.05); this.efB.gain.setTargetAtTime(a.efekt, t, 0.05); this.muB.gain.setTargetAtTime(a.muzik * 0.8, t, 0.05); }

  // x, z (ya da konum vektörü) verilirse ses uzaya yerleşir: yön → sağ/sol, uzaklık → kısılma, tizlerin sönmesi ve daha çok yankı
  cal(ad, n = 0, x = 0, z) {
    if (!this.hazir || this.c.state !== 'running') return; if (typeof x === 'object') { z = x.z; x = x.x; } const A = AYAR[ad] || [0.5, 0.05, 0.03, 0.15], c = this.c, t = c.currentTime; if (t - (this.son[ad] || 0) < A[1] || (this.canli > ENCOK && A[0] < 0.4)) return; const b = this.tampon(ad); if (!b) return; this.son[ad] = t;
    let hz = 1 + rnd(-A[2], A[2]); const P = [0, 3, 5, 7, 10];
    if (ad === 'topla') { this.zincir = t - (this.zT || 0) < 0.9 ? Math.min(14, this.zincir + 1) : 0; this.zT = t; hz = Math.pow(2, (P[this.zincir % 5] + 12 * Math.floor(this.zincir / 5) + (this.iz ? (this.iz.kok % 12) - 12 : 0)) / 12); } else if (ad === 'kilit') hz = Math.pow(2, (P[(n - 1) % 5] + 12 * Math.floor((n - 1) / 5)) / 12); else if (ad === 'halka') hz = Math.pow(2, P[(n - 1) % 5] / 12);
    const k = G.kamera?.position, dx = x - (z === undefined || !k ? 0 : k.x), dz = z === undefined || !k ? 34 : k.z - z, u = Math.max(0, Math.hypot(dx, dz) - 24), uz = z === undefined ? 0 : u; let kes = 20000 * uss(uz, 1 / 95); if (dz < 0) kes = Math.min(kes, 5200); // arkada kalan ses boğuklaşır
    hz *= 0.55 + 0.45 * clamp(G.zaman, 0.3, 1); this._oynat(b, t, A[0] / (1 + uz / 105), hz, this.efB, A[3] * (1 + uz / 90), clamp(dx / (12 + Math.abs(dz) * 0.62), -1, 1) * 0.85, Math.max(700, kes)); if (KIS[ad]) this.kis(KIS[ad] / (1 + uz / 160));
  }
  kis(g) { const p = this.muKis.gain, t = this.c.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(1 - g, t, 0.02); p.setTargetAtTime(1, t + 0.12 + g * 0.5, 0.4); }
  _oynat(b, t, g, hz, hedef, yan = 0, pan = 0, kes = 20000) {
    if (!b) return; const c = this.c, s = c.createBufferSource(), k = c.createGain(); s.buffer = b; s.playbackRate.value = hz; k.gain.value = g; let u = s; if (kes < 15000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kes; f.Q.value = 0.5; u.connect(f); u = f; } u.connect(k); u = k; if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; u.connect(p); u = p; }
    u.connect(hedef); if (yan) { const y = c.createGain(); y.gain.value = Math.min(0.7, yan); u.connect(y); y.connect(this.yan); } this.canli++; s.onended = () => { this.canli--; }; s.start(t);
  }

  muzik(ad) { const iz = IZ[ad]; if (this.izAd === ad) return; this.izAd = ad; this.iz = iz; this.adim = 0; if (this.hazir) this.sonraki = Math.max(this.sonraki, this.c.currentTime + 0.15); }
  boss(v) { this.bossMu = v; if (v) { this.bossOnce = this.izAd; IZ.boss.kok = (this.iz?.kok || 50) + (this.iz?.kok > 50 ? -2 : 0); this.muzik('boss'); } else this.muzik(this.bossOnce || 's0'); }

  sirala() {
    if (!this.hazir || !this.iz || this.c.state !== 'running') return; const c = this.c; if (this.sonraki < c.currentTime - 0.5) this.sonraki = c.currentTime + 0.05;
    let n = 0; while (this.sonraki < c.currentTime + 0.14 && n++ < 8) { this.vur(this.adim, this.sonraki); this.sonraki += 60 / (this.iz.bpm * (0.45 + 0.55 * this.tz)) / 4; this.adim++; }
  }
  // ---- çalgılar
  nota(m, t, sure, g, tip, kes, Q = 0.7, atak = 0.004, yan = 0.2, gec = 0, akort = 0) {
    const c = this.c, o = c.createOscillator(), f = c.createBiquadFilter(), k = c.createGain(); o.type = tip; const pd = 0.72 + 0.28 * this.tz; o.frequency.value = mf(m) * (this.tz < 0.95 ? pd : 1); o.detune.value = akort; f.type = 'lowpass'; f.Q.value = Q; f.frequency.setValueAtTime(kes[0], t); f.frequency.exponentialRampToValueAtTime(Math.max(60, kes[1]), t + Math.max(0.03, sure * (kes[2] || 0.7)));
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + atak); k.gain.setValueAtTime(g, t + Math.max(atak, sure * 0.35)); k.gain.exponentialRampToValueAtTime(0.0004, t + sure); o.connect(f); f.connect(k); k.connect(this.muB); if (yan) { const y = c.createGain(); y.gain.value = yan; k.connect(y); y.connect(this.yan); } if (gec) { const y = c.createGain(); y.gain.value = gec; k.connect(y); y.connect(this.gecik); } o.start(t); o.stop(t + sure + 0.03);
  }
  davul(ad, t, g, hz = 1, yan = 0) { this._oynat(this.tampon(ad), t, g, hz * (0.6 + 0.4 * this.tz), this.muB, yan); }
  vur(a, t) {
    const z = this.iz, s16 = 60 / z.bpm / 4, i = a % 16, br = Math.floor(a / 16), A = z.akor[br % 4], K = z.kok, y = z.kat ? 0 : this.yog, tur = Math.floor(br / 4);
    this.gecik.delayTime.setTargetAtTime(Math.min(0.9, s16 * 3), t, 0.2);
    const pad = z.kat ? z.kat[0] : 0.7 - y * 0.08, arp = z.kat ? z.kat[1] : clamp(0.35 + y * 0.25);
    if (i === 0) { const L = s16 * 16; A.forEach((n, j) => { this.nota(K + 12 + n, t, L * 1.15, 0.045 * pad, 'sawtooth', [340 + y * 260, 900 + y * 500, 0.5], 0.5, L * 0.22, 0.5, 0, j * 5 - 8); if (z.org) this.nota(K + 24 + n, t, L * 1.1, 0.032 * pad, 'triangle', [2400, 1800], 0.3, L * 0.1, 0.6, 0, 6 - j * 3); }); this.nota(K - 12 + A[0], t, L, 0.10 * pad, 'sine', [400, 200], 0.3, 0.2, 0.1); }
    if (z.saat && i % 4 === 0) this.davul('_saat', t, i % 8 === 0 ? 0.30 : 0.18, 1, 0.25);
    // arpej
    if (arp > 0.05 && (z.org || i % 2 === 0 || y > 1.4)) { const n = A[z.arp[(z.org ? a : a >> (y > 1.4 ? 0 : 1)) % 8]], ok = (z.org ? 24 : 24) + (tur % 2 && i > 7 ? 12 : 0); if (z.org) this.nota(K + ok + n, t, s16 * 2.4, 0.052 * arp * (i % 4 === 0 ? 1.25 : 0.85), 'triangle', [3200, 1400], 0.4, 0.012, 0.45, 0.22); else if (z.cam) this.nota(K + ok + 12 + n, t, s16 * 5, 0.045 * arp, 'sine', [6000, 3000], 0.3, 0.003, 0.5, 0.4); else this.nota(K + ok + n, t, s16 * 1.7, 0.036 * arp * (i % 4 === 0 ? 1.3 : 0.9), 'sawtooth', [900 + y * 1100, 500], 3, 0.003, 0.2, 0.3); }
    // bas
    if (y > 0.6 || z.kat) { const d = z.bas[i]; if (d !== '.') { const g = z.kat ? 0.05 : 0.13 * clamp(y); this.nota(K - 12 + A[0] + +d, t, s16 * (z.sert ? 1.1 : 1.7), g, 'sawtooth', [z.sert ? 1100 : 700 + y * 180, 150], 4, 0.003, 0.02); this.nota(K - 24 + A[0] + +d + 12, t, s16 * 1.5, g * 0.8, 'square', [220, 90], 0.5, 0.003, 0); } }
    // davullar
    if (y > 1.1) { const g = clamp(y - 0.6); if (i % 4 === 0 && (z.sert || z.bpm > 108 || i % 8 === 0 || y > 2)) { this.davul('_kick', t, 0.62 * g); this.muDuck.gain.setValueAtTime(0.72, t); this.muDuck.gain.linearRampToValueAtTime(1, t + s16 * 2.6); } if (i === 10 && tur % 2) this.davul('_kick', t, 0.45 * g); if (i % 8 === 4) this.davul('_trampet', t, 0.36 * g, 1, 0.2); if (br % 8 === 7 && i > 11) this.davul('_trampet', t, 0.16 + (i - 11) * 0.06, 1 + (i - 11) * 0.05, 0.1); }
    if (y > 0.8) { this.davul(i % 4 === 2 ? '_zilA' : '_zil', t, (i % 4 === 2 ? 0.17 : i % 2 ? 0.07 : 0.11) * clamp(y - 0.2), rnd(0.96, 1.04)); }
    if ((z.sert || y > 1.8) && br % 2 === 0 && i === 0) this.davul('_dom', t, 0.5, 1, 0.35);
    // ezgi: yoğunken dörtlük aralıklarla akor sesleri üstünde gezinir
    if ((y > 1.7 || z.sert) && tur % 2 === 1 && [0, 3, 6, 10, 12].includes(i)) { const m = [3, 2, 3, 1, 2][[0, 3, 6, 10, 12].indexOf(i)], n = A[(m + br) % 4]; this.nota(K + 36 + n, t, s16 * 3.2, 0.034, z.sert ? 'square' : 'sawtooth', [2600, 1100], 1.5, 0.012, 0.4, 0.35); }
  }
  guncelle(dt) {
    if (!this.isci && this.bek.length) this.birUret(); if (!this.hazir) return; const c = this.c, t = c.currentTime; this.yog = damp(this.yog, this.yogH, 0.6, dt); this.tz = damp(this.tz, G.oyuncu?.zamanAcik && G.kip === 'oyun' ? 0.35 : 1, 6, dt);
    const bog = G.kip === 'seviye' || G.kip === 'duraklat' ? 520 : G.oyuncu?.zamanAcik ? 1300 : G.kip === 'oyun' && G.oyuncu?.hp / (G.don?.S.hp || 1) < 0.25 ? 3400 : 18000; this.muF.frequency.setTargetAtTime(bog, t, 0.12);
    const o = G.oyuncu, ucus = G.kip === 'oyun' || G.kip === 'gecis', atil = o?.atil > 0 ? 1 : 0, hz = clamp(G.hiz / 260), m = this._dongu('~motor', this.motF), q = this._dongu('~isin', this.kuG); this.efF.frequency.setTargetAtTime(o?.zamanAcik && G.kip === 'oyun' ? 2400 : 20000, t, 0.1); // zaman yavaşlayınca dünya boğuklaşır
    this.motG.gain.setTargetAtTime(o?.olu || ['seviye', 'duraklat', 'oldu'].includes(G.kip) ? 0 : ucus ? 0.34 + hz * 0.4 + atil * 0.4 : 0.10, t, 0.12); this.motF.frequency.setTargetAtTime(240 + hz * 1500 + atil * 2600, t, 0.08); this.motP.pan.setTargetAtTime(clamp((o?.p.x || 0) / 40, -0.5, 0.5), t, 0.1); if (m) m.playbackRate.setTargetAtTime((0.75 + G.hiz / 210 + Math.hypot(o?.v.x || 0, o?.v.y || 0) * 0.004 + atil * 0.3) * (0.5 + 0.5 * this.tz), t, 0.1); if (q) q.playbackRate.setTargetAtTime(0.5 + 0.5 * this.tz, t, 0.1); this.kuG.gain.setTargetAtTime(this.kuasar ? 0.42 : 0, t, 0.03); this.kuasar = 0;
  }
}
