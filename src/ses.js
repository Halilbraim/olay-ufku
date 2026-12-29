// Ses motoru: sentez.js'in ürettiği efektleri uzaya yerleştirip çalar, müziği (muzik.js) canlı sıralar. Hazır ses dosyası yoktur.
//   silah (HP 125 Hz)─┐
//   efekt ────────────┴─ süzgeç ─┐
//   müzik ─ süzgeç ─ kısma ──────┼─ kulak ─ toplayıcı ─ yumuşak doygunluk ─ sınırlayıcı ─ çıkış
//   konuşma ─────────────────────┴───────────┘            (konuşurken efekt ve müzik geri çekilir)
import { G } from './g.js';
import { clamp, damp, rnd } from './yardimci.js';
import { TARIF, SIRA, SR, uret } from './sentez.js';
import { IZ, calgi, hece, vur, kelimeSoyle, anne } from './muzik.js';
import Isci from './sentez.isci.js?worker&inline';
import KonusIsci from './konus.isci.js?worker&inline';
import { uretKonus, KSR } from './konusma.js';

const uss = (t, k) => Math.exp(-t * k), gur = () => Math.random() * 2 - 1;

// ses: [kazanç, en kısa aralık (sn), perde oynaması, yankı]. Sıra: büyük patlama 0 dB, öldürme -4, ilk atış -6, sürekli ateş -11, isabet -13, kokpit -14
const AYAR = { plazmaIlk: [0.34, 0.2, 0.05, 0.12], plazma: [0.20, 0.05, 0.07, 0.07], dron: [0.16, 0.09, 0.08, 0.05], isabet: [0.86, 0.09, 0.09, 0.06], sek: [0.34, 0.13, 0.12, 0.16], krit: [0.50, 0.15, 0.05, 0.16], patla: [0.48, 0.05, 0.13, 0.22], patlaBuyuk: [0.64, 0.08, 0.09, 0.30], patlaDev: [0.82, 0.3, 0.03, 0.45], bossOlum: [1.0, 1, 0, 0.5], olum: [0.95, 1, 0, 0.3], kayaKir: [0.46, 0.06, 0.13, 0.22], kayaBuyuk: [0.66, 0.1, 0.08, 0.36], buzKir: [0.48, 0.06, 0.12, 0.34], tasTas: [0.30, 0.07, 0.16, 0.2], metalCarp: [0.34, 0.07, 0.14, 0.24], metalKop: [0.56, 0.1, 0.10, 0.36], tikirti: [0.40, 0.06, 0.2, 0.1],
  fuze: [0.46, 0.05, 0.12, 0.14], topla: [0.36, 0.05, 0, 0.18], hurda: [0.46, 0.12, 0.03, 0.18], can: [0.55, 0.2, 0, 0.25], halka: [0.60, 0.1, 0, 0.3], kilit: [0.42, 0.05, 0, 0.1], kalkan: [0.60, 0.08, 0.06, 0.24], kalkanKir: [0.85, 0.3, 0.03, 0.35], kalkanDol: [0.55, 0.5, 0, 0.25], govde: [0.80, 0.1, 0.05, 0.24], atil: [0.55, 0.1, 0.05, 0.16], zamanAc: [0.70, 0.2, 0, 0.35], zamanKapa: [0.60, 0.2, 0, 0.3], tekillikAt: [0.70, 0.2, 0, 0.3], tekillik: [0.80, 0.5, 0, 0.35], dusmanAt: [0.36, 0.07, 0.08, 0.14], dusmanAgir: [0.50, 0.08, 0.08, 0.24], simsek: [0.46, 0.09, 0.12, 0.2], lazer: [0.46, 0.2, 0.03, 0.18], uyari: [0.62, 0.5, 0, 0.3], uyariKisa: [0.40, 0.2, 0, 0.12], ray: [0.60, 0.1, 0.05, 0.36], buyukIsin: [0.75, 0.4, 0.03, 0.34], sarjBuyuk: [0.70, 0.4, 0, 0.25], kukreme: [0.90, 0.5, 0.04, 0.5], gecisUgultu: [0.78, 0.8, 0.04, 0.3], kayaGecis: [0.50, 0.14, 0.12, 0.12], vinlama: [0.42, 0.08, 0.1, 0.1],
  evrim: [0.85, 0.5, 0, 0.45], seviye: [0.62, 0.3, 0, 0.4], gecis: [0.85, 1, 0, 0.35], kart: [0.55, 0.1, 0, 0.25], tik: [0.55, 0.03, 0.04, 0], sec: [0.60, 0.05, 0, 0.12], sinyal: [0.75, 0.2, 0, 0.6], kutuAl: [0.80, 0.3, 0, 0.3], yillar: [0.75, 1, 0, 0.35], harf: [0.85, 0.5, 0, 0.6], harfKisa: [0.70, 0.1, 0, 0.5], ufuk: [0.82, 1, 0, 0.1], duduk: [0.62, 1, 0, 0.9] };
const KIS = { patlaDev: 0.34, bossOlum: 0.5, olum: 0.75, kukreme: 0.26, buyukIsin: 0.2, patlaBuyuk: 0.12, evrim: 0.3, gecisUgultu: 0.2, govde: 0.2, kalkanKir: 0.22 }; // büyük ses gelince müzik ve silah geri çekilir
const SILAH = new Set(['plazma', 'plazmaIlk', 'dron', 'lazer', 'fuze']), PATLAMA = new Set(['patla', 'patlaBuyuk', 'patlaDev', 'kayaBuyuk', 'metalKop']), TON = new Set(['seviye', 'kart', 'evrim', 'can', 'halka', 'sec', 'kilit', 'topla', 'harf', 'harfKisa', 'zamanAc']);
const YIGIN = new Set(['isabet', 'dusmanAt', 'sek', 'metalCarp', 'tasTas', 'krit', 'kilit']); // sık gelince her biri biraz daha kısık çalar: saniyede 10 vuruş yaklaşık -4,5 dB
const ENCOK = 40, PES = [0, 3, 5, 7, 10]; // aynı anda çalan ses sınırı; beş sesli dizi
const YATAK = [[900, 0.20], [1500, 0.20], [560, 0.32], [380, 0.42]]; // sektörün ortam yatağı: süzgeç, düzey

export class Ses {
  constructor() { this.hazir = false; this.son = {}; this.kuasar = 0; this.yog = 0; this.yogH = 1; this.zincir = 0; this.canli = 0; this.ham = {}; this.sonV = {}; this.yig = {}; this.pat = []; this.ates = { son: -9, dar: -9, bas: 0, yan: 1 }; this.ortT = 5; this.hazirla(); }

  baslat() {
    if (this.hazir) { if (this.c.state === 'suspended') this.c.resume().catch(() => {}); return; }
    let c; try { c = this.c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; }
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; }, suz = (tip, f, q = 0.5) => { const n = c.createBiquadFilter(); n.type = tip; n.frequency.value = f; n.Q.value = q; return n; }, bag = (...L) => { for (let i = 1; i < L.length; i++) L[i - 1].connect(L[i]); };
    const sik = (es, diz, or, at, bi) => { const k = c.createDynamicsCompressor(); k.threshold.value = es; k.knee.value = diz; k.ratio.value = or; k.attack.value = at; k.release.value = bi; return k; };
    const can = (f, db, q) => { const n = suz('peaking', f, q); n.gain.value = db; return n; };
    // çıkış: hafif toplayıcı, tanh doygunluğu (sert kırpma yok), tavan
    const eg = c.createWaveShaper(), E = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2; E[i] = Math.tanh(x); } eg.curve = E; eg.oversample = '2x'; const on = g(0.5);
    this.ana = g(0.62); this.cikis = g(0.95); bag(this.ana, sik(-11, 20, 1.7, 0.025, 0.35), on, eg, sik(-4, 5, 12, 0.002, 0.2), this.cikis, c.destination);
    this.kulF = suz('lowpass', 20000); this.kulF.connect(this.ana); this.efB = g(1); this.efF = suz('lowpass', 20000); this.efK = g(1); this.efH = suz('highpass', 40, 0.7); bag(this.efB, this.efH, can(230, -3, 0.9), can(2700, -1.5, 0.7), this.efF, this.efK, sik(-12, 10, 2.5, 0.004, 0.16), g(0.62), this.kulF); // efektlerin kendi toplayıcısı: üst üste binince müziği değil birbirlerini bastırırlar
    this.efS = g(1); bag(this.efS, suz('highpass', 125, 0.54), suz('highpass', 125, 1.3), can(2500, -4, 1.4), this.efB);
    this.muB = g(1); this.muF = suz('lowpass', 18000, 0.4); this.muDuck = g(1); this.muKis = g(1); this.muK = g(1); bag(this.muB, suz('highpass', 34, 0.6), can(62, -3, 0.7), this.muF, this.muDuck, this.muKis, this.muK, this.kulF);
    // ortak koyu yankı: üstel sönen gürültüden oda tepkisi, dönüşte tizi kesik. Efekt ve müzik gönderimleri kendi ses ayarlarına uyar
    const n = (c.sampleRate * 3.4) | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; y += (gur() - y) * (0.6 * uss(t, 1.8) + 0.05); d[i] = y * uss(t, 1.75) * clamp(t * 45); } }
    this.yan = c.createConvolver(); this.yan.buffer = ir; this.yanG = g(0.62); bag(this.yan, suz('lowpass', 2300, 0.5), suz('highpass', 90), this.yanG, this.kulF); this.efY = g(1); this.muY = g(1); this.efY.connect(this.yan); this.muY.connect(this.yan);
    // sürekli sesler: motor, silahın gövdesi, kuasar ışını, sektörün ortam yatağı
    this.motG = g(0); this.motF = suz('lowpass', 400); this.motP = c.createStereoPanner(); bag(this.motF, this.motG, this.motP, this.efB); this.atF = suz('lowpass', 2400, 0.6); this.atG = g(0); bag(this.atF, this.atG, this.efS); this.kuG = g(0); this.kuG.connect(this.efS); this.yaF = suz('lowpass', 900); this.yaG = g(0); bag(this.yaF, this.yaG, this.efB); this.dongu = {};
    // konuşma kanalı; ölçer, telsiz göstergesindeki çubukları oynatır
    this.teB = g(1); this.teO = c.createAnalyser(); this.teO.fftSize = 512; this.teV = new Float32Array(512); this.teB.connect(this.teO); this.teB.connect(this.ana);
    this.hazir = true; this.sesAyar(); this.adim = 0; this.sonraki = c.currentTime + 0.1; this.tz = 1; clearInterval(this.za); this.za = setInterval(() => this.sirala(), 25); if (!this.iz) this.muzik('baslik');
  }
  // ---- konuşma: istek hemen işçiye gider, söz sırası gelince hazır olur. Dönen nesne {x: ses} dolunca çalınabilir; {yok} ise yalnız yazı çıkar
  konusUret(soz, ses, ek, tel = true) {
    const h = { yok: !this.hazir || !(G.ayar.telsiz > 0) }; if (h.yok) return h; const id = (this.kNo = (this.kNo || 0) + 1);
    if (this.kIsci === undefined) try { this.kBek = new Map(); const w = (this.kIsci = new KonusIsci()); w.onmessage = e => { const [i, k] = e.data, q = this.kBek.get(i); this.kBek.delete(i); if (q) q.x = k; }; w.onerror = () => { this.kIsci = null; for (const q of this.kBek.values()) q.yok = true; this.kBek.clear(); }; } catch { this.kIsci = null; }
    if (this.kIsci) { this.kBek.set(id, h); this.kIsci.postMessage([id, soz, ses, ek, tel]); } else h.x = uretKonus(id, soz, ses, ek, tel); return h;
  }
  konusCal(h) {
    if (!h?.x || !this.hazir || this.c.state !== 'running') return 0; const c = this.c, { L, R, sure } = h.x, b = c.createBuffer(R ? 2 : 1, L.length, KSR); b.copyToChannel(L, 0); if (R) b.copyToChannel(R, 1); this.konusSus(); const s = c.createBufferSource(), k = c.createGain(); s.buffer = b; k.gain.value = 0.62; s.connect(k); k.connect(this.teB); s.start(); this.kon = { s, k }; this._geri(true); s.onended = () => { if (this.kon?.s === s) { this.kon = null; this._geri(false); } }; return sure;
  }
  _geri(v) { const t = this.c.currentTime; this.muK.gain.setTargetAtTime(v ? 0.58 : 1, t, v ? 0.08 : 0.4); this.efK.gain.setTargetAtTime(v ? 0.70 : 1, t, v ? 0.08 : 0.4); }
  konusSus() { const k = this.kon; if (!k) return; this.kon = null; this._geri(false); const t = this.c.currentTime; k.k.gain.setTargetAtTime(0, t, 0.03); try { k.s.stop(t + 0.15); } catch { /* bitmişti */ } }
  konusDuzey() { if (!this.kon) return 0; this.teO.getFloatTimeDomainData(this.teV); let e = 0; for (const v of this.teV) e += v * v; return clamp(Math.sqrt(e / 512) * 5.5); }
  // mutlak sessizlik (son sahne): konuşma dışında her şey, yankının kuyruğu bile susar
  sustur(v, sn = 1.2) { this.susk = v; if (!this.hazir) return; const t = this.c.currentTime; for (const p of [this.efB, this.muB, this.efY, this.muY, this.yanG]) if (v) p.gain.setTargetAtTime(0, t, sn / 3); if (!v) this.sesAyar(); }
  // ezginin son notası: kelimenin DİN hecesi, Re majör, uzakta Fener'in düdüğü. Oyunda yalnız burada duyulur
  sonNota() { if (!this.hazir) return; this.iz = { ...IZ.son }; this.izAd = 'bitti'; this.iz.sus = true; this.sustur(false); const t = this.c.currentTime + 0.25; hece(this, 4, t, 0.9); for (const [ad, m, g] of [['_pedal', 26, 0.5], ['_yayli', 50, 0.5], ['_yayliU', 57, 0.4], ['_yayliU', 62, 0.4], ['_yayliU', 66, 0.36], ['_cam', 74, 0.5]]) calgi(this, ad, m, t, 8, g, { atak: 1.1, birak: 4, kes: 2200, yan: 0.7 }); this._oynat(this.tampon('duduk'), t + 1.6, 0.34, 1, this.efB, 0.9, 0.3, 900); }
  kelimeSoyle() { if (this.hazir && this.c.state === 'running') kelimeSoyle(this, this.c.currentTime + 0.05); }
  anne(n) { if (this.hazir && this.c.state === 'running') anne(this, n, this.c.currentTime + 0.1); }
  bitti() { return G.kayit?.bitis > 0; }
  // Fener lambasının saat mekanizması: mutlak sessizlikte bile duyulur, konuşma kanalından geçer
  saat(n) { if (this.hazir && this.c.state === 'running') for (const [u, g, kes, pan] of [[0, 1, 2600, -0.12], [0.031, 0.36, 1300, 0.3], [0.074, 0.22, 950, -0.4], [0.139, 0.13, 700, 0.2]]) this._oynat(this.tampon('_saat'), this.c.currentTime + u, (n % 2 ? 0.10 : 0.13) * g, n % 2 ? 0.8 : 0.9, this.teB, 0, pan, kes); } // ortak yankı o sırada susturulmuş; odayı üç yansıma verir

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
  sesAyar() { if (!this.hazir) return; const a = G.ayar, t = this.c.currentTime, k = (p, v) => p.gain.setTargetAtTime(v, t, 0.05); k(this.cikis, a.ses * 1.4); k(this.efB, a.efekt); k(this.efY, a.efekt); k(this.muB, a.muzik); k(this.muY, a.muzik); k(this.yanG, 0.62); k(this.teB, a.telsiz * 1.1); if (this.susk) this.sustur(true, 0.1); }

  // x, z (ya da konum vektörü) verilirse ses uzaya yerleşir: yön → sağ/sol, uzaklık → kısılma, tizlerin sönmesi ve daha çok yankı
  cal(ad, n = 0, x = 0, z) {
    if (!this.hazir || this.c.state !== 'running') return; if (ad === 'plazma') return this._ates(); if (typeof x === 'object') { z = x.z; x = x.x; } if (ad === 'harf' && n) ad = 'harfKisa'; const A = AYAR[ad] || [0.5, 0.05, 0.03, 0.15], c = this.c, t = c.currentTime; if (t - (this.son[ad] ?? -9) < A[1] || (this.canli > ENCOK && A[0] < 0.55)) return; const b = this.tampon(ad); if (!b) return; this.son[ad] = t; let yk = 1; if (YIGIN.has(ad)) { const q = (this.yig[ad] ||= { n: 0, t }); q.n = q.n * uss(t - q.t, 2) + 1; q.t = t; yk = 1 / (1 + 0.15 * (q.n - 1)); }
    let hz = 1 + rnd(-A[2], A[2]); if (ad === 'topla') { this.zincir = t - (this.zT || 0) < 0.9 ? Math.min(9, this.zincir + 1) : 0; this.zT = t; n = this.zincir + 1; } if (n > 0 && (ad === 'topla' || ad === 'kilit' || ad === 'halka' || ad === 'harfKisa')) hz = Math.pow(2, (PES[(n - 1) % 5] + 12 * Math.floor((n - 1) / 5) - (ad === 'topla' ? 5 : 0)) / 12); if (TON.has(ad)) hz *= Math.pow(2, (this.iz?.kok || 0) / 12); // tonlu sesler müziğin perdesine uyar
    const k = G.kamera?.position, dx = x - (z === undefined || !k ? 0 : k.x), dz = z === undefined || !k ? 34 : k.z - z, u = Math.max(0, Math.hypot(dx, dz) - 24), uz = z === undefined ? 0 : u; let kes = 20000 * uss(uz, 1 / 80); if (dz < 0) kes = Math.min(kes, 4200); // arkada kalan ses boğuklaşır
    hz *= 0.55 + 0.45 * clamp(G.zaman, 0.3, 1); const kg = this._oynat(b, t, (yk * A[0]) / (1 + uz / 105), hz, SILAH.has(ad) ? this.efS : this.efB, A[3] * (1 + uz / 70), clamp(dx / (12 + Math.abs(dz) * 0.62), -1, 1) * 0.72, Math.max(700, kes));
    if (PATLAMA.has(ad)) { const P = this.pat = this.pat.filter(p => t - p.t < p.s); if (P.length && t - P.at(-1).t < 0.25) kg.gain.value *= P.length > 1 ? 0.45 : 0.62; if (P.length > 2) { const e = P.shift(); e.k.gain.cancelScheduledValues(t); e.k.gain.setTargetAtTime(e.g * 0.22, t, 0.03); } P.push({ k: kg, g: kg.gain.value, t, s: Math.min(1.6, b.duration * 0.6) }); } // aynı anda en çok üç patlama
    if (KIS[ad]) this.kis(KIS[ad] / (1 + uz / 120)); if (ad === 'govde') this.kulak(700, 0.3); else if (ad === 'kalkanKir') this.kulak(1100, 0.24); else if (ad === 'olum') this.kulak(320, 1.9);
  }
  // silah: ilk atış tam ses; ardından sürekli akan gövde + seyreltilmiş darbeler. Saniyede 13 ayrı vuruş, silah değil tıraş makinesi gibi duyulur
  _ates() {
    const A = this.ates, t = this.c.currentTime, ara = t - A.son; A.son = t; if (ara > 0.26) { A.bas = t; A.dar = t; this._tek('plazmaIlk', t, 0); } else if (t - A.dar > 0.112) { A.dar = t; A.yan = -A.yan; this._tek('plazma', t, A.yan * 0.14, 1 - 0.3 * clamp((t - A.bas - 0.4) / 1.6)); }
    if (ara > 0.26) return; this._dongu('~ates', this.atF); const g = this.atG.gain, isi = clamp((t - A.bas - 1.2) / 2.5); g.cancelScheduledValues(t); g.setTargetAtTime(0.30 - 0.08 * isi, t, 0.012); g.setTargetAtTime(0.18 - 0.05 * isi, t + 0.03, 0.05); g.setTargetAtTime(0, t + 0.16, 0.06); this.atF.frequency.setTargetAtTime(2500 - 900 * isi, t, 0.2); this.dongu['~ates']?.playbackRate.setTargetAtTime((1 + 0.06 * isi) * (0.55 + 0.45 * clamp(G.zaman, 0.3, 1)), t, 0.1);
  }
  _tek(ad, t, pan, kz = 1) { const A = AYAR[ad], b = this.tampon(ad); if (b) this._oynat(b, t, A[0] * kz * rnd(0.88, 1.06), (1 + rnd(-A[2], A[2])) * (0.55 + 0.45 * clamp(G.zaman, 0.3, 1)), this.efS, A[3], pan, rnd(4200, 9000)); }
  kis(g) { const t = this.c.currentTime; for (const [p, a] of [[this.muKis.gain, 1], [this.efS.gain, 0.75]]) { p.cancelScheduledValues(t); p.setTargetAtTime(1 - g * a, t, 0.018); p.setTargetAtTime(1, t + 0.07 + g * 0.4, 0.35 + g * 0.5); } }
  kulak(f, sn) { const p = this.kulF.frequency, t = this.c.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(f, t + 0.05, 0.02); p.setTargetAtTime(20000, t + 0.05 + sn, sn * 0.9); } // ağır darbede kulak tıkanır
  _oynat(b, t, g, hz, hedef, yan = 0, pan = 0, kes = 20000) {
    if (!b) return; const c = this.c, s = c.createBufferSource(), k = c.createGain(); s.buffer = b; s.playbackRate.value = hz; k.gain.value = g; let u = s; if (kes < 15000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kes; f.Q.value = 0.5; u.connect(f); u = f; } u.connect(k); u = k; if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; u.connect(p); u = p; }
    u.connect(hedef); if (yan) { const y = c.createGain(); y.gain.value = Math.min(0.8, yan); u.connect(y); y.connect(hedef === this.muB ? this.muY : this.efY); } this.canli++; s.onended = () => { this.canli--; }; s.start(t); return k;
  }

  muzik(ad) { const iz = IZ[ad]; if (this.izAd === ad) return; this.izAd = ad; this.iz = iz; this.adim = 0; if (this.hazir) this.sonraki = Math.max(this.sonraki, this.c.currentTime + 0.15); }
  boss(v) { this.bossMu = v; if (v) { this.bossOnce = this.izAd; IZ.boss.kok = this.iz?.kok || 0; this.muzik('boss'); } else this.muzik(this.bossOnce || 's0'); }
  // kelimenin s. hâline eklenen hece. yeni: harf şimdi geldi, tam sesle; değilse uzaktan
  kelime(s, yeni) { if (this.hazir && this.c.state === 'running') hece(this, Math.min(3, s), this.c.currentTime + (yeni ? 0.4 : 0.1), yeni ? 0.95 : 0.5); }
  sirala() {
    if (!this.hazir || !this.iz || this.c.state !== 'running') return; const c = this.c; if (this.sonraki < c.currentTime - 0.5) this.sonraki = c.currentTime + 0.05;
    let n = 0; while (this.sonraki < c.currentTime + 0.14 && n++ < 8) { if (!this.iz.sus) this.vur(this.adim, this.sonraki); this.sonraki += 60 / (this.iz.bpm * (0.45 + 0.55 * this.tz)) / 4; this.adim++; }
  }
  vur(a, t) { vur(this, a, t); }
  davul(ad, t, g, yan = 0) { this._oynat(this.tampon(ad), t, g, (0.6 + 0.4 * this.tz) * rnd(0.985, 1.015), this.muB, yan); }
  guncelle(dt) {
    if (!this.isci && this.bek.length) this.birUret(); if (!this.hazir) return; const c = this.c, t = c.currentTime, o = G.oyuncu, oyun = G.kip === 'oyun', zy = o?.zamanAcik && oyun, ig = (p, v, s) => p.setTargetAtTime(v, t, s); this.yog = damp(this.yog, this.yogH, 0.6, dt); this.tz = damp(this.tz, zy ? 0.35 : 1, 6, dt);
    ig(this.muF.frequency, G.kip === 'seviye' || G.kip === 'duraklat' ? 520 : zy ? 1300 : oyun && o?.hp / (G.don?.S.hp || 1) < 0.25 ? 2600 : 18000, 0.12); ig(this.efF.frequency, zy ? 2400 : 20000, 0.1); // zaman yavaşlayınca dünya boğuklaşır
    ig(this.muDuck.gain, (t - this.ates.son < 0.3 && t - this.ates.bas > 0.4 ? 0.88 : 1) * (this.bossMu ? 0.76 : 1), 0.2); ig(this.efH.frequency, this.bossMu ? 48 : 40, 0.4); // sürekli ateşte müzik yavaşça 1 dB iner; boss'ta efektin en altı müziğin basına yer açar
    const ucus = oyun || G.kip === 'gecis', atil = o?.atil > 0 ? 1 : 0, hz = clamp(G.hiz / 260), m = this._dongu('~motor', this.motF), q = this._dongu('~isin', this.kuG), y = this._dongu('~yatak', this.yaF), S = YATAK[G.sektor || 0] || YATAK[0];
    ig(this.motG.gain, o?.olu || ['seviye', 'duraklat', 'oldu'].includes(G.kip) ? 0 : ucus ? 0.30 + hz * 0.34 + atil * 0.4 : G.kip === 'son' ? 0.12 : 0.06, 0.12); ig(this.motF.frequency, 260 + hz * 1300 + atil * 2400, 0.08); ig(this.motP.pan, clamp((o?.p.x || 0) / 40, -0.5, 0.5), 0.1); if (m) ig(m.playbackRate, (0.75 + G.hiz / 230 + Math.hypot(o?.v.x || 0, o?.v.y || 0) * 0.004 + atil * 0.3) * (0.5 + 0.5 * this.tz), 0.1); if (q) ig(q.playbackRate, 0.5 + 0.5 * this.tz, 0.1); ig(this.kuG.gain, this.kuasar ? 0.5 : 0, 0.03); this.kuasar = 0;
    if (y) { ig(this.yaF.frequency, S[0], 0.8); ig(this.yaG.gain, G.kip === 'seviye' || G.kip === 'duraklat' ? 0.05 : oyun ? S[1] : 0.16, 0.6); }
    if (oyun && !o?.olu && (this.ortT -= dt) <= 0) { this.ortT = rnd(6, 14); this._oynat(this.tampon('_ort' + (G.sektor || 0)), t, rnd(0.5, 0.9), rnd(0.84, 1.16) * (0.6 + 0.4 * this.tz), this.efB, 0.7, rnd(-0.8, 0.8), 2600); } // uzaktan, sektörün kendi sesi
  }
}
