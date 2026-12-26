// Ses: bütün efektler örnek örnek hesaplanır, müzik canlı sıralanır. Hazır ses dosyası yoktur.
import { G } from './g.js';
import { clamp, damp, rnd, lerp } from './yardimci.js';

const TAU = Math.PI * 2, mf = m => 440 * Math.pow(2, (m - 69) / 12);
const uss = (t, k) => Math.exp(-t * k);
function gur() { return Math.random() * 2 - 1; }
function ag(k0) { let y = 0; return (x, k = k0) => (y += (x - y) * k); }         // alçak geçiren
const yumusat = x => Math.tanh(x);

// süre, örnek üreteci -> her çağrıda taze durum
const TARIF = {
  plazma: [0.13, () => { let f = 0; const l = ag(0.3); return t => { f += (lerp(290, 1250, uss(t, 34)) * TAU) / 44100; return l(Math.sin(f + 1.6 * Math.sin(f * 2.01) * uss(t, 30))) * uss(t, 26) * 0.55 + gur() * uss(t, 260) * 0.2; }; }],
  dron: [0.08, () => { let f = 0; return t => { f += (lerp(700, 2100, uss(t, 50)) * TAU) / 44100; return Math.sin(f) * uss(t, 50) * 0.4; }; }],
  isabet: [0.06, () => { const l = ag(0.35); return t => l(gur()) * uss(t, 85) * 0.75 + Math.sin(t * 5200) * uss(t, 120) * 0.25; }],
  sek: [0.16, () => t => (Math.sin(t * TAU * 2350) + 0.7 * Math.sin(t * TAU * 3710) + 0.4 * Math.sin(t * TAU * 5230)) * uss(t, 34) * 0.3],
  krit: [0.2, () => t => (Math.sin(t * TAU * 1480) * 0.5 + Math.sin(t * TAU * 2220) * 0.4) * uss(t, 24) * 0.55 + gur() * uss(t, 90) * 0.4],
  patla: [0.75, () => { const l = ag(0.2), l2 = ag(0.02); let f = 0; return t => { f += (lerp(38, 150, uss(t, 13)) * TAU) / 44100; return yumusat((l(gur(), 0.03 + 0.34 * uss(t, 9)) * 1.9 * uss(t, 7) + Math.sin(f) * uss(t, 8) * 1.1 + l2(gur()) * 2 * uss(t, 5)) * 1.3) * 0.75; }; }],
  patlaBuyuk: [1.5, () => { const l = ag(0.2), l2 = ag(0.015); let f = 0; return t => { f += (lerp(30, 120, uss(t, 7)) * TAU) / 44100; return yumusat((l(gur(), 0.02 + 0.3 * uss(t, 5)) * 2.2 * uss(t, 3.6) + Math.sin(f) * uss(t, 4) * 1.4 + l2(gur()) * 3 * uss(t, 3)) * 1.4) * 0.85; }; }],
  patlaDev: [3.6, () => { const l = ag(0.2), l2 = ag(0.01); let f = 0; return t => { f += (lerp(24, 95, uss(t, 3)) * TAU) / 44100; return yumusat((l(gur(), 0.012 + 0.3 * uss(t, 2.4)) * 2.6 * uss(t, 1.5) + Math.sin(f) * uss(t, 1.6) * 1.6 + l2(gur()) * 4 * uss(t, 1.2)) * 1.5) * 0.95 * clamp(t * 200); }; }],
  fuze: [0.5, () => { const l = ag(0.1), h = ag(0.05); return t => { const x = gur(), a = l(x, 0.06 + t * 0.7); return (a - h(a)) * clamp(t * 40) * uss(t, 6) * 1.5; }; }],
  kilit: [0.09, () => t => (Math.sin(t * TAU * 880) + 0.35 * Math.sin(t * TAU * 2640)) * uss(t, 48) * 0.42],
  topla: [0.22, () => t => (Math.sin(t * TAU * 1046.5) + 0.3 * Math.sin(t * TAU * 2093) + 0.12 * Math.sin(t * TAU * 4186)) * uss(t, 20) * clamp(t * 900) * 0.3],
  hurda: [0.32, () => t => (Math.sin(t * TAU * 1568) * uss(t, 16) + (t > 0.055 ? Math.sin((t - 0.055) * TAU * 2093) * uss(t - 0.055, 14) : 0)) * 0.28],
  can: [0.8, () => t => [523.25, 659.25, 783.99, 1046.5].reduce((a, f, i) => a + (t > i * 0.06 ? Math.sin((t - i * 0.06) * TAU * f) * uss(t - i * 0.06, 6) : 0), 0) * 0.2],
  halka: [0.5, () => t => (Math.sin(t * TAU * 784) + 0.6 * Math.sin(t * TAU * 1176) + 0.3 * Math.sin(t * TAU * 1568)) * uss(t, 8) * 0.26],
  kalkan: [0.4, () => t => Math.sin(t * TAU * 340 + 5 * uss(t, 9) * Math.sin(t * TAU * 517)) * uss(t, 11) * 0.6 + gur() * uss(t, 60) * 0.25],
  kalkanKir: [1.1, () => { const l = ag(0.6); return t => (l(gur()) * uss(t, 7) * (0.5 + 0.5 * Math.sin(t * 190 * uss(t, 2))) + Math.sin(t * TAU * lerp(180, 1500, uss(t, 6))) * uss(t, 5) * 0.55) * 0.75; }],
  kalkanDol: [0.6, () => { let f = 0; return t => { f += (lerp(300, 900, t / 0.6) * TAU) / 44100; return Math.sin(f + Math.sin(f * 1.5)) * Math.sin((t / 0.6) * Math.PI) * 0.22; }; }],
  govde: [0.55, () => { const l = ag(0.12); let f = 0; return t => { f += (lerp(45, 210, uss(t, 16)) * TAU) / 44100; return yumusat((Math.sin(f) * 1.6 + l(gur()) * 2) * uss(t, 8) * 1.8) * 0.8; }; }],
  atil: [0.42, () => { const l = ag(0.1), h = ag(0.02); return t => { const a = l(gur(), 0.05 + 0.4 * Math.sin((t / 0.42) * Math.PI)); return (a - h(a)) * Math.sin((t / 0.42) * Math.PI) * 1.0; }; }],
  zamanAc: [0.9, () => { let f = 0; return t => { f += (lerp(70, 520, uss(t, 4)) * TAU) / 44100; return Math.sin(f + 0.8 * Math.sin(f * 0.5)) * Math.sin(clamp(t / 0.9) * Math.PI) * 0.6; }; }],
  zamanKapa: [0.5, () => { let f = 0; return t => { f += (lerp(90, 640, t / 0.5) * TAU) / 44100; return Math.sin(f) * Math.sin(clamp(t / 0.5) * Math.PI) * 0.35; }; }],
  tekillikAt: [0.7, () => { let f = 0; return t => { f += (lerp(60, 420, uss(t, 5)) * TAU) / 44100; return yumusat(Math.sin(f) * 2) * uss(t, 4) * 0.55; }; }],
  tekillik: [3.0, () => { const l = ag(0.02); let f = 0; return t => { const e = t / 3; f += (lerp(34, 92, e * e) * TAU) / 44100; return yumusat((Math.sin(f) + 0.6 * Math.sin(f * 1.5 + 3 * Math.sin(t * 6)) + l(gur(), 0.01 + e * 0.12) * 1.6) * (0.35 + e)) * clamp(t * 4) * 0.7; }; }],
  simsek: [0.3, () => { const l = ag(0.5); let s = 0; return t => { if (Math.random() < 0.02) s = Math.random(); return l(gur()) * s * uss(t, 9) * 0.9 + Math.sin(t * TAU * 110) * uss(t, 14) * 0.2; }; }],
  lazer: [0.55, () => { let f = 0; return t => { f += ((420 + 40 * Math.sin(t * 90)) * TAU) / 44100; return yumusat(Math.sin(f) * 2 + Math.sin(f * 2.01)) * Math.sin(clamp(t / 0.55) * Math.PI) * 0.22; }; }],
  dusmanAt: [0.17, () => { let f = 0; return t => { f += (lerp(150, 720, uss(t, 20)) * TAU) / 44100; return yumusat(Math.sin(f) * 1.8) * uss(t, 18) * 0.38; }; }],
  dusmanAgir: [0.4, () => { let f = 0; const l = ag(0.1); return t => { f += (lerp(70, 380, uss(t, 11)) * TAU) / 44100; return yumusat(Math.sin(f) * 2.2 + l(gur())) * uss(t, 9) * 0.5; }; }],
  uyari: [0.62, () => t => { const p = t % 0.31, f = p < 0.155 ? 740 : 554; return yumusat(Math.sin(t * TAU * f) * 2.2) * 0.26 * clamp((0.62 - t) * 20); }],
  uyariKisa: [0.12, () => t => yumusat(Math.sin(t * TAU * 1320) * 2) * uss(t, 14) * 0.32],
  ray: [0.6, () => { const l = ag(0.4); let f = 0; return t => { f += (lerp(90, 2600, uss(t, 26)) * TAU) / 44100; return yumusat(Math.sin(f) * 1.6 * uss(t, 8) + l(gur()) * uss(t, 12) * 1.4) * 0.7; }; }],
  buyukIsin: [2.1, () => { const l = ag(0.1); let f = 0; return t => { f += (lerp(52, 160, uss(t, 3)) * TAU) / 44100; return yumusat(Math.sin(f) * 1.4 + Math.sin(f * 2.02 + 2 * Math.sin(t * 40)) + l(gur(), 0.12) * 1.8) * clamp(t * 30) * uss(t, 1.3) * 0.62; }; }],
  sarjBuyuk: [2.0, () => { let f = 0; return t => { const e = t / 2; f += (lerp(60, 660, e * e * e) * TAU) / 44100; return yumusat(Math.sin(f) + 0.6 * Math.sin(f * 1.505)) * e * 0.5; }; }],
  bossOlum: [2.6, () => { let f = 0; const l = ag(0.05); return t => { f += (lerp(26, 300, uss(t, 1.8)) * TAU) / 44100; return yumusat((Math.sin(f + 3 * Math.sin(f * 0.51)) + l(gur()) * 2) * 1.6) * uss(t, 1.1) * 0.8; }; }],
  kukreme: [1.7, () => { let f = 0; const l = ag(0.08); return t => { f += ((58 + 26 * Math.sin(t * 2.4) + 9 * Math.sin(t * 47)) * TAU) / 44100; return yumusat((Math.sin(f) + 0.8 * Math.sin(f * 2.98) + 0.5 * Math.sin(f * 5.03) + l(gur()) * 1.3) * 1.7) * Math.sin(clamp(t / 1.7) * Math.PI) * 0.65; }; }],
  seviye: [1.3, () => t => [587.33, 698.46, 880, 1174.66, 1396.91].reduce((a, f, i) => { const u = t - i * 0.075; return a + (u > 0 ? (Math.sin(u * TAU * f) + 0.3 * Math.sin(u * TAU * f * 2)) * uss(u, 4) * clamp(u * 300) : 0); }, 0) * 0.17],
  kart: [0.5, () => t => (Math.sin(t * TAU * 440) + Math.sin(t * TAU * 659.25) + Math.sin(t * TAU * 880)) * uss(t, 8) * 0.18 + gur() * uss(t, 120) * 0.2],
  evrim: [3.0, () => { const l = ag(0.1); return t => { let a = 0; for (const [f, g] of [[146.83, 0], [220, 0.05], [293.66, 0.1], [440, 0.18], [587.33, 0.26], [880, 0.34]]) { const u = t - g; if (u > 0) a += (Math.sin(u * TAU * f) + 0.5 * Math.sin(u * TAU * f * 1.006) + 0.25 * Math.sin(u * TAU * f * 2)) * uss(u, 1.5) * clamp(u * 60); } return yumusat(a * 0.42 + l(gur()) * uss(t, 5)) * 0.6; }; }],
  tik: [0.05, () => t => Math.sin(t * TAU * 1900) * uss(t, 110) * 0.22],
  sec: [0.16, () => t => (Math.sin(t * TAU * 660) + 0.5 * Math.sin(t * TAU * 1320)) * uss(t, 26) * 0.32],
  gecis: [3.4, () => { const l = ag(0.05), h = ag(0.004); let f = 0; return t => { const e = Math.min(1, t / 2.2); f += (lerp(40, 420, e * e * e) * TAU) / 44100; const a = l(gur(), 0.02 + e * e * 0.5); return yumusat((Math.sin(f) * 0.7 + (a - h(a)) * 2.2) * e * 1.3) * (t > 2.2 ? uss(t - 2.2, 3.4) : 1) * 0.7; }; }],
  olum: [3.0, () => { let f = 0; const l = ag(0.04); return t => { f += (lerp(28, 340, uss(t, 1.6)) * TAU) / 44100; return yumusat(Math.sin(f + 2 * Math.sin(f * 0.99)) * 1.2 + l(gur()) * 1.5) * uss(t, 1.2) * 0.75; }; }],
  // davul
  _kick: [0.34, () => { let f = 0; return t => { f += (lerp(44, 190, uss(t, 32)) * TAU) / 44100; return yumusat(Math.sin(f) * 1.7) * uss(t, 10) * 0.95 + gur() * uss(t, 400) * 0.3; }; }],
  _trampet: [0.26, () => { const h = ag(0.15); return t => { const x = gur(); return ((x - h(x)) * uss(t, 17) * 0.8 + Math.sin(t * TAU * 196) * uss(t, 28) * 0.55) * 0.75; }; }],
  _zil: [0.06, () => { const h = ag(0.5); return t => { const x = gur(); return (x - h(x)) * uss(t, 75) * 0.6; }; }],
  _zilA: [0.28, () => { const h = ag(0.5); return t => { const x = gur(); return (x - h(x)) * uss(t, 14) * 0.45; }; }],
  _saat: [0.05, () => t => (Math.sin(t * TAU * 2600) * 0.6 + gur() * 0.4) * uss(t, 150) * 0.5],
  _dom: [0.9, () => { let f = 0; const l = ag(0.05); return t => { f += (lerp(48, 120, uss(t, 9)) * TAU) / 44100; return yumusat(Math.sin(f) * 1.5 + l(gur()) * uss(t, 20) * 3) * uss(t, 4.2) * 0.9; }; }],
};
// ses: [kazanç, en kısa aralık (sn), perde oynaması, yankı]
const AYAR = { plazma: [0.20, 0.05, 0.06, 0.03], dron: [0.10, 0.05, 0.1, 0.02], isabet: [0.16, 0.035, 0.15, 0], sek: [0.16, 0.06, 0.12, 0.06], krit: [0.26, 0.05, 0.05, 0.08], patla: [0.42, 0.045, 0.18, 0.18], patlaBuyuk: [0.58, 0.07, 0.12, 0.3], patlaDev: [0.85, 0.3, 0.03, 0.5], fuze: [0.26, 0.035, 0.15, 0.08], topla: [0.20, 0.03, 0, 0.12], hurda: [0.24, 0.05, 0.03, 0.12], kalkan: [0.5, 0.06, 0.06, 0.2], govde: [0.7, 0.1, 0.05, 0.15], dusmanAt: [0.15, 0.06, 0.1, 0.05], dusmanAgir: [0.28, 0.08, 0.08, 0.15], simsek: [0.32, 0.07, 0.15, 0.12], lazer: [0.4, 0.2, 0.03, 0.1], uyari: [0.36, 0.5, 0, 0.1], ray: [0.42, 0.1, 0.06, 0.25], buyukIsin: [0.55, 0.4, 0.03, 0.3], kukreme: [0.7, 0.5, 0.05, 0.4], evrim: [0.85, 0.5, 0, 0.5], seviye: [0.6, 0.3, 0, 0.35], gecis: [0.7, 1, 0, 0.3], tik: [0.4, 0.03, 0, 0], sec: [0.5, 0.05, 0, 0.1] };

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
  constructor() { this.hazir = false; this.son = {}; this.kuasar = 0; this.yog = 0; this.yogH = 1; this.boglma = 0; this.zincir = 0; }

  baslat() {
    if (this.hazir) { if (this.c.state === 'suspended') this.c.resume().catch(() => {}); return; }
    let c; try { c = this.c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; }
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    this.ana = g(0.9); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 12; k.ratio.value = 5; k.attack.value = 0.003; k.release.value = 0.18; this.ana.connect(k); this.cikis = g(0.95); k.connect(this.cikis); this.cikis.connect(c.destination);
    this.efB = g(1); this.efB.connect(this.ana); this.muB = g(1); this.muF = c.createBiquadFilter(); this.muF.type = 'lowpass'; this.muF.frequency.value = 18000; this.muF.Q.value = 0.4; this.muDuck = g(1); this.muB.connect(this.muF); this.muF.connect(this.muDuck); this.muDuck.connect(this.ana);
    // yankı: üstel sönen gürültüden oda tepkisi
    const n = (c.sampleRate * 2.8) | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; y += (gur() - y) * (0.7 * uss(t, 1.6) + 0.05); d[i] = y * uss(t, 2.1) * clamp(t * 90); } }
    this.yan = c.createConvolver(); this.yan.buffer = ir; const yg = g(0.55); this.yan.connect(yg); yg.connect(this.ana);
    this.gecik = c.createDelay(1); this.gecik.delayTime.value = 0.4; const gb = g(0.38), gf = c.createBiquadFilter(); gf.type = 'lowpass'; gf.frequency.value = 2600; this.gecik.connect(gf); gf.connect(gb); gb.connect(this.gecik); gf.connect(this.muB);
    this.buf = {}; this.kuyruk = Object.keys(TARIF); // tarifleri kare kare hazırla ki oyun takılmasın
    for (const a of ['tik', 'sec', 'plazma', 'isabet', 'patla', '_kick', '_trampet', '_zil', '_zilA', '_saat', '_dom']) this.uret(a);
    // motor uğultusu
    const mb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), md = mb.getChannelData(0); let y = 0, y2 = 0; for (let i = 0; i < md.length; i++) { y += (gur() - y) * 0.02; y2 += (y - y2) * 0.05; md[i] = y2 * 9; } for (let i = 0; i < 4000; i++) { const f = i / 4000; md[i] = md[i] * f + md[md.length - 4000 + i] * (1 - f); }
    this.motS = c.createBufferSource(); this.motS.buffer = mb; this.motS.loop = true; this.motS.loopEnd = (md.length - 4000) / c.sampleRate; this.motG = g(0); this.motS.connect(this.motG); this.motG.connect(this.efB); this.motS.start();
    // sürekli ışın
    this.kuO = c.createOscillator(); this.kuO.type = 'sawtooth'; this.kuO.frequency.value = 82; const k2 = c.createOscillator(); k2.type = 'sawtooth'; k2.frequency.value = 123.7; const kf = c.createBiquadFilter(); kf.type = 'lowpass'; kf.frequency.value = 900; kf.Q.value = 3; this.kuG = g(0); this.kuO.connect(kf); k2.connect(kf); kf.connect(this.kuG); this.kuG.connect(this.efB); this.kuO.start(); k2.start();
    this.hazir = true; this.sesAyar(); this.adim = 0; this.sonraki = c.currentTime + 0.1; this.tz = 1; clearInterval(this.za); this.za = setInterval(() => this.sirala(), 25); if (!this.iz) this.muzik('baslik');
  }
  uret(ad) {
    if (this.buf[ad] || !TARIF[ad]) return this.buf[ad]; const [s, f] = TARIF[ad], c = this.c, n = Math.ceil(s * 44100), b = c.createBuffer(1, n, 44100), d = b.getChannelData(0), fn = f(); let en = 0;
    for (let i = 0; i < n; i++) { const v = fn(i / 44100); d[i] = v; en += v; } en /= n; for (let i = 0; i < n; i++) d[i] = (d[i] - en) * clamp((n - i) / 220); return (this.buf[ad] = b);
  }
  sesAyar() { if (!this.hazir) return; const a = G.ayar, t = this.c.currentTime; this.cikis.gain.setTargetAtTime(a.ses, t, 0.05); this.efB.gain.setTargetAtTime(a.efekt, t, 0.05); this.muB.gain.setTargetAtTime(a.muzik * 0.8, t, 0.05); }

  cal(ad, n = 0, x = 0) {
    if (!this.hazir || this.c.state !== 'running') return; const A = AYAR[ad] || [0.5, 0.05, 0.03, 0.15], c = this.c, t = c.currentTime; if (t - (this.son[ad] || 0) < A[1]) return; this.son[ad] = t;
    let hz = 1 + rnd(-A[2], A[2]); const P = [0, 3, 5, 7, 10];
    if (ad === 'topla') { this.zincir = t - (this.zT || 0) < 0.9 ? Math.min(14, this.zincir + 1) : 0; this.zT = t; hz = Math.pow(2, (P[this.zincir % 5] + 12 * Math.floor(this.zincir / 5) + (this.iz ? (this.iz.kok % 12) - 12 : 0)) / 12); } else if (ad === 'kilit') hz = Math.pow(2, (P[(n - 1) % 5] + 12 * Math.floor((n - 1) / 5)) / 12); else if (ad === 'halka') hz = Math.pow(2, P[(n - 1) % 5] / 12);
    const z = clamp(G.zaman, 0.3, 1); hz *= 0.55 + 0.45 * z; this._oynat(this.uret(ad), t, A[0], hz, this.efB, A[3], x);
  }
  _oynat(b, t, g, hz, hedef, yan = 0, x = 0) { const c = this.c, s = c.createBufferSource(), k = c.createGain(); s.buffer = b; s.playbackRate.value = hz; k.gain.value = g; s.connect(k); let u = k; if (x) { u = c.createStereoPanner(); u.pan.value = clamp(x / 38, -0.85, 0.85); k.connect(u); } u.connect(hedef); if (yan) { const y = c.createGain(); y.gain.value = yan; u.connect(y); y.connect(this.yan); } s.start(t); }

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
  davul(ad, t, g, hz = 1, yan = 0) { this._oynat(this.buf[ad], t, g, hz * (0.6 + 0.4 * this.tz), this.muB, yan); }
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
    if (!this.hazir) return; if (this.kuyruk.length) this.uret(this.kuyruk.pop()); const c = this.c, t = c.currentTime; this.yog = damp(this.yog, this.yogH, 0.6, dt); this.tz = damp(this.tz, G.oyuncu?.zamanAcik && G.kip === 'oyun' ? 0.35 : 1, 6, dt);
    const bog = G.kip === 'seviye' || G.kip === 'duraklat' ? 520 : G.oyuncu?.zamanAcik ? 1300 : G.kip === 'oyun' && G.oyuncu?.hp / (G.don?.S.hp || 1) < 0.25 ? 3400 : 18000; this.muF.frequency.setTargetAtTime(bog, t, 0.12);
    this.motG.gain.setTargetAtTime(G.kip === 'oyun' || G.kip === 'gecis' ? 0.10 + clamp(G.hiz / 260) * 0.16 : 0.03, t, 0.15); this.motS.playbackRate.setTargetAtTime((0.7 + G.hiz / 130) * (0.5 + 0.5 * this.tz), t, 0.1); this.kuG.gain.setTargetAtTime(this.kuasar ? 0.10 : 0, t, 0.03); this.kuasar = 0;
  }
}
