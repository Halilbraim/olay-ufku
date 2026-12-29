// Türkçe konuşma sentezi: karakterlerin sesi de hesaplanır, kayıt yoktur. Hem Worker'da hem Node'da çalışır.
// Yöntem (Klatt, 1980): gırtlak darbeleri ve nefes gürültüsü, ağız boşluğunun öz titreşimlerinden (biçimlendirici, F1..F5) art arda geçer.
// Türkçe yazıldığı gibi okunduğundan her harf doğrudan bir ses hedefidir; hedeflerin arası yumuşatılınca harfler birbirine bağlanır.
export const KSR = 24000;
const TAU = Math.PI * 2, kis = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t;
function rast(s) { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const UNLU = { a: [740, 1230, 2580], e: [540, 1830, 2580], ı: [390, 1370, 2480], i: [300, 2230, 2980], o: [490, 870, 2520], ö: [440, 1500, 2280], u: [340, 830, 2420], ü: [300, 1760, 2230] };
const ON = 'eiöü', VURGU = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ý: 'ı', ő: 'ö', ű: 'ü' };
// sürtünme: [merkez, bant, düzey, ikinci merkez, bant, düzey]
const SURT = { s: [5300, 1900, 0.33, 7400, 2800, 0.21], z: [5200, 1900, 0.30, 7300, 2800, 0.18], ş: [2600, 700, 0.31, 3700, 1000, 0.23], j: [2700, 700, 0.34, 5000, 1800, 0.18], f: [1500, 2600, 0.16, 7000, 4200, 0.26], ç: [2800, 800, 0.38, 4000, 1200, 0.28], c: [2700, 800, 0.26, 3900, 1200, 0.17] };
const PATLAK = { p: [900, 900, 0.5], b: [700, 700, 0.3], t: [4300, 1700, 0.85], d: [4000, 1600, 0.45], k: [0, 500, 0.95], g: [0, 500, 0.5] };

// soluk: ses telinin yerini alan nefesin payı. Hesaplanmış sesi robot yapan şey gırtlağın vızıltısıdır; herkes biraz alçak sesle konuşunca kaybolur.
export const SESLER = {
  deniz: { f0: 184, boy: 1.13, hiz: 0.98, nefes: 0.10, tit: 0.013, oyna: 1.25, soluk: 0.55 },
  kerem: { f0: 108, boy: 1.0, hiz: 1.0, nefes: 0.06, tit: 0.014, oyna: 1.3, soluk: 0.5 },
  amiral: { f0: 97, boy: 0.92, hiz: 0.84, nefes: 0.10, tit: 0.022, oyna: 0.9, soluk: 0.62 },
  ada: { f0: 226, boy: 1.19, hiz: 1.04, nefes: 0.08, tit: 0.012, oyna: 1.4, soluk: 0.55 },
  suna: { f0: 190, boy: 1.14, hiz: 0.84, nefes: 0.20, tit: 0.010, oyna: 1.05, soluk: 0.85 },
  konvoy: { f0: 136, boy: 1.04, hiz: 1.06, nefes: 0.08, tit: 0.016, oyna: 1.45, soluk: 0.5 },
  tarayici: { f0: 165, boy: 1.08, hiz: 1.05, nefes: 0.02, tit: 0, oyna: 0, soluk: 0.1 },
  cocuk: { f0: 290, boy: 1.32, hiz: 0.93, nefes: 0.12, tit: 0.012, oyna: 1.3, soluk: 0.65 },
};

const BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ONL = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
export function sayiYaz(n) { n = Math.round(n); if (n === 0) return 'sıfır'; const y = Math.floor(n / 100) % 10, b = Math.floor(n / 1000), L = []; if (b) L.push(b > 1 ? sayiYaz(b) : '', 'bin'); if (y) L.push(y > 1 ? BIR[y] : '', 'yüz'); L.push(ONL[Math.floor(n / 10) % 10], BIR[n % 10]); return L.filter(Boolean).join(' '); }

// metin -> parça listesi. Her parça: süre (ms), F1..F3 hedefi, ses/nefes/sürtünme düzeyi
function parcala(metin, S) {
  const y = metin.toLocaleLowerCase('tr').replace(/[âîû]/g, h => ({ â: 'a', î: 'i', û: 'u' })[h]).replace(/\d+/g, n => sayiYaz(+n)).replace(/[–—-]/g, '-').replace(/…/g, '...'), P = [], hz = 1 / S.hiz;
  // cümlecikler: noktalama ezgiyi belirler
  const cum = [...y.matchAll(/([^,.;:?!]+)([,.;:?!]*)/g)].map(m => [m[1].trim(), m[2]]).filter(m => m[0]); let krk = 0; // krk: ekrandaki harf sırası
  const yer = []; { let i = 0; for (const [c] of cum) { const k = y.indexOf(c, i); yer.push(k); i = k + c.length; } }
  cum.forEach(([c, nok], ci) => {
    const soz = c.split(/\s+/), soru = nok.includes('?'), son = /[.!?]/.test(nok) || ci === cum.length - 1, uc = nok.startsWith('...'), kes = c.endsWith('-'); let hec = 0; const oz = soz.map((_, i) => Math.sin(i * 2.7 + c.length * 1.3) * 0.045), topla = [...c].filter(h => UNLU[h] || VURGU[h]).length; let kx = yer[ci];
    soz.forEach((w0, wi) => {
      const kb = y.indexOf(w0, kx); kx = kb + w0.length; const w = [...w0].filter(h => UNLU[h] || VURGU[h] || /[bcçdfgğhjklmnprsştvyzwxq]/.test(h)), un = w.map((h, i) => (UNLU[h] || VURGU[h] ? i : -1)).filter(i => i >= 0); if (!un.length) return; const ozel = w.findIndex(h => VURGU[h]);
      const mi = /^(m[ıiuü])(y|s|d|$)/.test(w0) && wi > 0, vur = ozel >= 0 ? ozel : mi ? -1 : un[un.length - 1], sonS = wi === soz.length - 1, oncMi = soru && soz[wi + 1] && /^m[ıiuü]/.test(soz[wi + 1]);
      for (let i = 0; i < w.length; i++) {
        let h = w[i]; if (h === 'w') h = 'v'; if (h === 'x') h = 's'; if (h === 'q') h = 'k'; const o = VURGU[w[i - 1]] || w[i - 1], n = VURGU[w[i + 1]] || w[i + 1], kar = kb + [...w0].indexOf(w[i], 0) * 0 + i, ek = p => P.push({ kar, ...p });
        if (UNLU[h] || VURGU[h]) {
          h = VURGU[h] || h; const v = i === vur, p = hec / Math.max(1, topla - 1); hec++; const sonU = sonS && i === un[un.length - 1]; let d = ('ıiuü'.includes(h) ? 62 : 'ae'.includes(h) ? 84 : 76) * (v ? 1.22 : i === un[0] ? 0.98 : 0.88) * (sonU ? (son ? 1.7 : 1.5) : 1) * (w.length < 3 ? 1.1 : 1) * (kes && sonU ? 2.2 : 1); let F = UNLU[h].slice(); if (h === 'e' && n && /[rlnm]/.test(n) && !UNLU[w[i + 2]]) F = [600, 1720, 2540]; // kapalı hecede açık e
          // ezgi: düşen taban çizgisi, vurgulu hecede tepe, cümle sonunda iniş (soruda çıkış)
          let q = 1.07 - 0.17 * p + (v ? (ozel >= 0 ? 0.25 : sonS && son && !soru ? 0.02 : 0.16) : 0); if (sonU && son && !soru && !uc && !kes) q = v && ozel >= 0 ? 0.98 : 0.76; else if (sonS && son && !soru && !uc) q -= 0.05; if (sonU && !son) q += 0.10; if (soru) { if (oncMi && v) q += 0.26; else if (mi) q -= 0.02; else if (sonU) q += 0.14; }
          q += oz[wi]; ek({ t: 'v', d, F, av: (v ? 1.06 : 0.9) * (sonU && son ? 0.72 : 1) * (1 - 0.16 * p), ez: q });
        } else {
          const on = ON.includes(n) || (!UNLU[n] && ON.includes(o)), cv = UNLU[n] || UNLU[o] || UNLU.ı, cift = o === h, sonH = i === w.length - 1, mx = (L, k = 0.42) => L.map((f, j) => (j ? lerp(f, cv[j], k) : f));
          if ('pbtdkg'.includes(h)) {
            const ot = 'bdg'.includes(h), L = 'pb'.includes(h) ? [210, 850, 2250] : 'td'.includes(h) ? [210, 1780, 2750] : on ? [210, 2350, 2850] : [210, 1150, 2350], F = mx(L, 'kg'.includes(h) ? 0.5 : 0.3), [bf, bb, ba] = PATLAK[h], f = bf || (on ? 2700 : cv[1] * 1.15 + 150);
            if (cift) { ek({ t: 'k', d: 45, F, av: 0 }); continue; } if (n === h) { ek({ t: 'k', d: 60, F, av: ot ? 0.10 : 0 }); continue; }
            ek({ t: 'k', d: ot ? 48 : 58, F, av: ot ? 0.16 : 0, ezd: ot ? -0.03 : 0 }); ek({ t: 'p', d: ot ? 9 : 13, F, av: ot ? 0.25 : 0, af: ba * (sonH ? 0.7 : 1), S: [f, bb, 1, 0, 0, 0] }); if (!ot) ek({ t: 'h', d: sonH ? 38 : UNLU[n] ? ({ p: 28, t: 32, k: 42 })[h] : 18, F: UNLU[n] ? UNLU[n] : cv, av: 0, ah: 0.42 });
          } else if ('çc'.includes(h)) { const F = [230, 1950, 2700]; if (!cift) ek({ t: 'k', d: h === 'ç' ? 48 : 36, F, av: h === 'c' ? 0.13 : 0 }); ek({ t: 's', d: h === 'ç' ? 72 : 48, F, av: h === 'c' ? 0.22 : 0, af: 1, S: SURT[h] }); }
          else if (SURT[h]) { const F = h === 'f' ? mx([250, 1000, 2200]) : 'sz'.includes(h) ? mx([260, 1700, 2650], 0.3) : [260, 1900, 2500]; ek({ t: 's', d: (h === 'f' ? 78 : 'zj'.includes(h) ? 68 : 92) * (sonH ? 1.15 : 1) * (cift ? 0.6 : 1), F, av: 'zj'.includes(h) ? 0.42 : 0, af: 1, S: SURT[h] }); }
          else if (h === 'h') ek({ t: 'h', d: sonH || !UNLU[n] ? 70 : 60, F: UNLU[n] || cv, av: UNLU[o] && UNLU[n] ? 0.22 : 0.04, ah: 0.8, gen: 1.6 });
          else if (h === 'ğ') { const F = UNLU[o] || cv; ek({ t: 'v', d: UNLU[n] ? 72 : 96, F: ON.includes(o) ? [lerp(F[0], 320, 0.6), lerp(F[1], 2150, 0.7), 2750] : [F[0] * 0.92, F[1] * 0.97, F[2]], av: 0.8 }); }
          else if (h === 'v') ek({ t: 'l', d: 54, F: mx([290, 950, 2250], 0.35), av: 0.44, af: 0.34, S: SURT.f });
          else if (h === 'y') ek({ t: 'l', d: sonH ? 74 : 56, F: [290, 2180, 2950], av: 0.70 });
          else if (h === 'l') ek({ t: 'l', d: sonH ? 80 : 56, F: on ? [340, 1650, 2700] : [390, 1020, 2650], av: 0.52, gen: 1.5 });
          else if (h === 'r') { const F = mx([430, 1480, 2050], 0.35); if (sonH || !UNLU[n]) { ek({ t: 'l', d: 26, F, av: 0.62 }); ek({ t: 'l', d: 20, F, av: 0.16, af: 0.10, S: SURT.ş }); ek({ t: 'l', d: 40, F, av: 0.34, af: 0.20, S: SURT.ş }); } else if (UNLU[o]) { ek({ t: 'l', d: 22, F, av: 0.12 }); } else { ek({ t: 'l', d: 16, F, av: 0.5 }); ek({ t: 'l', d: 18, F, av: 0.14 }); ek({ t: 'l', d: 14, F, av: 0.6 }); } }
          else if (h === 'm' || h === 'n') ek({ t: 'n', d: (sonH ? 88 : 62) * (cift ? 0.7 : 1) * (kes && sonH ? 2.5 : 1), F: h === 'm' ? [270, 1000, 2250] : [270, 1620, 2600], av: 0.50, gen: 2.2, burun: 1 });
        }
      }
      if (wi < soz.length - 1) P.push({ t: '_', d: 14, kar: kx, F: null, av: 0.55, bag: 1 });
    });
    P.push({ t: '_', d: uc ? 520 : son ? 360 : 215, kar: kx, F: null, av: 0, sus: 1 });
  });
  for (const p of P) p.d *= p.sus ? Math.sqrt(hz) : hz; return P;
}

// -> { x: Float32Array (KSR), iz: [[saniye, harf sırası], ...] }
export function konus(metin, ses = 'deniz', ek = {}) {
  const S = { ...SESLER[ses], ...ek }, P = parcala(metin, S), r = rast((ek.tohum || 7) * 101 + metin.length * 31), ADIM = KSR / 500; // 2 ms'lik kareler
  let T = 0.03; const iz = []; for (const p of P) { p.b = T; iz.push([T, p.kar]); T += p.d / 1000; } T += 0.06; const n = Math.ceil(T * 500), K = { f1: [], f2: [], f3: [], av: [], ah: [], af: [], gen: [], bur: [], ez: [] }, sr = new Array(n); let j = 0, ez = 1, oF = P.find(p => p.F)?.F || UNLU.e;
  for (let i = 0; i < n; i++) { // hedefler
    const t = i / 500; while (j < P.length - 1 && t >= P[j + 1].b) j++; const p = P[j]; if (p.F) oF = p.F; let F = p.F || oF; if (!p.F && p.bag) F = P[j + 1]?.F || oF; K.f1.push(F[0]); K.f2.push(F[1]); K.f3.push(F[2]); K.av.push(t < P[0].b ? 0 : p.av || 0); K.ah.push(p.ah || 0); K.af.push(p.af || 0); K.gen.push(p.gen || 1); K.bur.push(p.burun || 0); if (p.ez) ez = p.ez; K.ez.push(p.ez || ez); sr[i] = p.S;
  }
  const yum = (x, ms) => { const a = 1 - Math.exp(-2 / ms); let y = x[0]; for (let i = 0; i < n; i++) x[i] = y += (x[i] - y) * a; y = x[n - 1]; for (let i = n - 1; i >= 0; i--) x[i] = y += (x[i] - y) * a; }; // iki yönlü: hem önceki hem sonraki harfe hazırlanır
  yum(K.f1, 12); yum(K.f2, 17); yum(K.f3, 17); yum(K.av, 8); yum(K.ah, 7); yum(K.af, 6.5); yum(K.gen, 10); yum(K.bur, 9); yum(K.ez, 46);
  const N = n * ADIM, x = new Float32Array(N), rz = () => ({ a: 0, b: 0, c: 0, y1: 0, y2: 0 }), R = Array.from({ length: 6 }, rz), Q = [rz(), rz()], kur = (q, f, bw) => { const e = Math.exp((-Math.PI * bw) / KSR); q.c = -e * e; q.b = 2 * e * Math.cos((TAU * Math.min(f, KSR * 0.47)) / KSR); q.a = 1 - q.b - q.c; }, gec = (q, v) => { const y = q.a * v + q.b * q.y1 + q.c * q.y2; q.y2 = q.y1; q.y1 = y; return y; };
  let ph = 0, per = 1, gen = 1, lp = 0, lp2 = 0, nl = 0, i2 = 0, dc = 0, dy = 0; const B = S.boy, kay = r() * 9, SO = S.soluk ?? 0.5, gS = Math.sqrt(1 - SO), gN = Math.sqrt(SO) * 0.62;
  for (let i = 0; i < n; i++) {
    const t = i / 500, g = K.gen[i], b = K.bur[i]; kur(R[0], K.f1[i] * B, (84 + 40 * b) * g + (S.nefes || 0) * 120 + 60 * SO); kur(R[1], K.f2[i] * B, 116 * g + 30 * b); kur(R[2], K.f3[i] * B, 172 * g); kur(R[3], 3650 * B, 210); kur(R[4], 4600 * B, 280); kur(R[5], 270 * B, 110);
    const s = sr[i]; if (s) { kur(Q[0], s[0], s[1]); if (s[3]) kur(Q[1], s[3], s[4]); } const f0 = S.f0 * lerp(1, K.ez[i], S.oyna) * (1 + 0.010 * Math.sin(t * 5.1 + kay) + 0.014 * Math.sin(t * 2.3 + kay * 2) + 0.008 * Math.sin(t * 11.3 + kay * 3) + (S.titrek || 0) * Math.sin(t * 34)), av = K.av[i], ah = K.ah[i], af = K.af[i], ac = 0.58 + 0.25 * (S.nefes || 0), eg = 0.62, eg2 = 0.16 + 0.10 * av;
    for (let k = 0; k < ADIM; k++) {
      ph += (f0 * per) / KSR; if (ph >= 1) { ph -= 1; per = 1 + (r() - 0.5) * 2 * (S.tit + 0.004); gen = 1 + (r() - 0.5) * (6 * S.tit + 0.05); }
      // gırtlak akışının türevi: açılırken yumuşak, kapanırken keskin eksi tepe
      let u; if (ph < ac) { const q = ph / ac; u = 2 * q - 3 * q * q; } else u = 0; u *= gen; lp += (u - lp) * eg; lp2 += (lp - lp2) * eg2; const gk = lerp(lp, lp2, S.yum ?? 0.55); const w = r() * 2 - 1; nl += (w - nl) * 0.55;
      const kay2 = gk * av * gS + nl * (av * (S.nefes || 0) * (ph < ac ? 1.1 : 0.35) * 0.55 + av * gN * (ph < ac ? 1.12 : 0.8) + ah * 0.42); let y = kay2; const bu = gec(R[5], kay2) * b * 0.9; for (let q = 0; q < 5; q++) y = gec(R[q], y); y = y * (1 - 0.35 * b) + bu;
      if (af > 0.004 && s) y += (gec(Q[0], w) * s[2] + (s[3] ? gec(Q[1], w) * s[5] : 0)) * af * 1.05; dy = y - dc + 0.995 * dy; dc = y; x[i2++] = dy;
    }
  }
  let e = 0; const son = new Float32Array(N); for (let i = 0; i < N; i++) { son[i] = x[i]; e = Math.max(e, Math.abs(x[i])); } let g = 0, c = 0; for (let i = 0; i < N; i++) { const a = Math.abs(son[i]) / e; if (a > 0.05) { g += a * a; c++; } } const k = 0.16 / Math.sqrt(g / Math.max(1, c)) / e; for (let i = 0; i < N; i++) son[i] = Math.tanh(son[i] * k * 1.1) / 1.1; return { x: son, iz, sure: N / KSR };
}

// ---------------------------------------------------------------- telsiz ve mekân
function iki(x, tip, f, q) { // ikinci dereceden süzgeç (RBJ)
  const w = (TAU * f) / KSR, c = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a; let b0, b1, b2; if (tip === 'a') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (tip === 'y') { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else { b0 = 1 + a * tip; b1 = -2 * c; b2 = 1 - a * tip; }
  const pk = typeof tip === 'number', A1 = -2 * c, A2 = 1 - a, k = pk ? 1 + a / tip : a0, a2 = pk ? 1 - a / tip : A2; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = (b0 * v + b1 * x1 + b2 * x2 - A1 * y1 - a2 * y2) / k; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } return x;
}
// telsiz: dar bant, hafif doygunluk, sesle birlikte açılan cızırtı, bas-konuş tıkı. par: parazit (0..1)
// kes: üst sınır. 1450 Hz'te sözcükler zor seçilir, uzaktan gelen bir insan konuşması kalır. Hesaplanmış ses açıkta bırakılınca robot gibi duyuluyor; sözü altyazı taşır, ses yalnız orada biri olduğunu söyler.
export function telsizle(x, { par = 0.25, tohum = 3, kes = 1450 } = {}) {
  const r = rast(tohum * 7919), B = Math.round(0.07 * KSR), S = Math.round(0.10 * KSR), y = new Float32Array(x.length + B + S); y.set(x, B); iki(y, 'y', 285, 0.7); iki(y, 'y', 210, 0.7); iki(y, 0.66, 1000, 1.8); iki(y, 'a', kes, 0.6); iki(y, 'a', kes * 1.15, 0.8); let so = 0.8, sh = 0.8; for (let i = 0; i < y.length; i++) { if (i % 6000 === 0) sh = 0.55 + r() * 0.6; so += (sh - so) * 0.00016; y[i] *= so * 1.5; } // sinyal solar ve geri gelir
  let z = 0, bz = 0; const giz = new Float32Array(y.length); for (let i = 0; i < y.length; i++) { z += (Math.abs(y[i]) - z) * 0.0012; if (r() < 0.00045 * par * 4) bz = 0.5 + r() * 0.6; bz *= 0.985; giz[i] = (r() * 2 - 1) * (0.003 + 0.010 * par + 0.010 * z + bz * 0.035 * par) * Math.min(1, i / 720, (y.length - i) / 720); } iki(giz, 'y', 420, 0.7); iki(giz, 'a', 2400, 0.7); iki(giz, 'a', 2600, 0.7);
  for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * 1.15) * 0.72 + Math.tanh(y[i] * 3) * 0.10 + giz[i] * Math.min(1, i / 300, (y.length - i) / 1500);
  const tik = (b, g, f) => { for (let i = 0; i < 0.05 * KSR && b + i < y.length; i++) { const e = Math.min(1, i / 40) * Math.exp(-i / (0.009 * KSR)); y[b + i] += ((r() * 2 - 1) * 0.5 + Math.sin((TAU * f * i) / KSR) * 0.5) * e * g; } }; tik(20, 0.018 + r() * 0.01, 480 + r() * 260); tik(y.length - S + 200, 0.014 + r() * 0.008, 380 + r() * 200); return { x: y, on: 0.07 };
}
// bir replik: tel doğruysa telsizden, değilse yakın mekândan
export function uretKonus(id, soz, ses, ek, tel) { const k = konus(soz, ses, { ...ek, tohum: 3 + (id % 50) }); if (tel) { const t = telsizle(k.x, { tohum: 1 + (id % 90), par: ek?.par ?? 0.22, kes: ek?.kes }); return { L: t.x, on: t.on, iz: k.iz, sure: t.x.length / KSR }; } const [L, R] = mekan(k.x, ek?.yanki ?? 3.2); return { L, R, on: 0, iz: k.iz, sure: k.sure }; }
// yakın mekân (son sahne): telsiz yok, geniş ve yumuşak yankı -> [sol, sağ]
export function mekan(x, sure = 3.2, g = 0.32) {
  const n = x.length + Math.round(sure * KSR), L = new Float32Array(n), R = new Float32Array(n); L.set(x); R.set(x); const kuru = iki(Float32Array.from(x), 'y', 140, 0.7);
  [[1687, 1.0], [1931, 0.9], [2243, 0.95], [2659, 0.85], [3001, 0.9], [3539, 0.8]].forEach(([d, a], k) => { const o = k % 2 ? R : L, b = new Float32Array(d), gb = Math.pow(10, (-3 * d) / (KSR * sure)); let lp = 0, i2 = 0; for (let i = 0; i < n; i++) { const v = b[i2]; lp += (v - lp) * 0.36; b[i2] = (i < kuru.length ? kuru[i] : 0) + lp * gb; i2 = (i2 + 1) % d; o[i] += v * a * g; } });
  for (const o of [L, R]) for (let i = 0; i < n; i++) o[i] *= 0.8 * Math.min(1, (n - i) / 4000); return [L, R];
}