// Güçlenme: oyun içi kartlar, evrimler, hangar yükseltmeleri, gemiler
import { G } from './g.js';
import { karistir } from './yardimci.js';

export const GEMILER = {
  gemi1: { ad: 'Kırlangıç', ac: 0, aciklama: 'Dengeli av gemisi. Her işin altından kalkar.', hp: 100, sh: 50, hiz: 1, dmg: 1, namlu: 2, kilit: 4, krit: 0.05, atilma: 1, ozellik: 'Kart çekilişinde 1 ek yenileme',
    uc: [[3.62, -0.38, -2.4], [-3.62, -0.38, -2.4], [0, -0.2, -3.6], [1.95, -0.62, -1.5], [-1.95, -0.62, -1.5], [0.5, -0.3, -2.9], [-0.5, -0.3, -2.9]], motor: [[0.98, 0.03, 3.0, 0.4], [-0.98, 0.03, 3.0, 0.4]], kanat: [[3.66, 0.0, 0.0], [-3.66, 0.0, 0.0]], ek: [[1.95, -0.62, 0], [-1.95, -0.62, 0]] },
  gemi2: { ad: 'Atmaca', ac: 500, aciklama: 'İnce ve çok hızlı. Az dayanır, çok vurur.', hp: 70, sh: 40, hiz: 1.28, dmg: 1.05, namlu: 2, kilit: 4, krit: 0.17, atilma: 0.6, ozellik: 'Atılma %40 hızlı dolar, kritik +%12',
    uc: [[1.35, -0.13, -2.3], [-1.35, -0.13, -2.3], [0, -0.1, -4.3], [2.0, -0.35, -0.6], [-2.0, -0.35, -0.6], [0.4, -0.2, -3.2], [-0.4, -0.2, -3.2]], motor: [[0, 0.06, 3.65, 0.52]], kanat: [[3.0, 0.2, 2.4], [-3.0, 0.2, 2.4]], ek: [[2.0, -0.35, 0.8], [-2.0, -0.35, 0.8]] },
  gemi3: { ad: 'Balyoz', ac: 900, aciklama: 'Dört motorlu zırhlı. Ağır döner, zor ölür.', hp: 160, sh: 65, hiz: 0.84, dmg: 1, namlu: 4, kilit: 6, krit: 0.05, atilma: 1.15, ozellik: '4 namlu ve 6 kilitle başlar',
    uc: [[3.15, 0.13, -2.4], [-3.15, 0.13, -2.4], [3.15, -0.13, -2.4], [-3.15, -0.13, -2.4], [0, -0.2, -2.7], [2.2, -0.7, -1.4], [-2.2, -0.7, -1.4]], motor: [[1.42, 0.42, 2.85, 0.38], [-1.42, 0.42, 2.85, 0.38], [1.42, -0.42, 2.85, 0.35], [-1.42, -0.42, 2.85, 0.35]], kanat: [[3.3, 0, 1.2], [-3.3, 0, 1.2]], ek: [[2.2, -0.72, 0], [-2.2, -0.72, 0]] },
};

// n: nadirlik (1 sıradan, 2 nadir, 3 efsane)
export const KARTLAR = {
  hasar: { ad: 'Yoğun Plazma', max: 5, n: 1, renk: 'ates', yazi: s => `Plazma hasarı +%22`, ik: 'M12 2c3 5 6 7 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 2 3 3 1-3 0-5 0-8z' },
  tetik: { ad: 'Hızlı Tetik', max: 5, n: 1, renk: 'ates', yazi: () => 'Atış hızı +%16', ik: 'M3 7h9M3 12h13M3 17h9M15 5l6 7-6 7' },
  namlu: { ad: 'Çoklu Namlu', max: 4, n: 2, renk: 'ates', yazi: () => '+1 namlu, gövdeye top eklenir', ik: 'M5 21V8l2-5 2 5v13M15 21V8l2-5 2 5v13M3 21h18' },
  delici: { ad: 'Delici Çekirdek', max: 3, n: 2, renk: 'ates', yazi: () => 'Mermi +1 hedefi daha deler', ik: 'M2 12h20M16 6l6 6-6 6M8 5v14M12 7v10' },
  patlayici: { ad: 'Plazma Patlaması', max: 3, n: 2, renk: 'ates', yazi: s => 'Vuruşlar çevreye de hasar verir', ik: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.500 15.500L19 19M19 5l-3.500 3.500M8.500 15.500L5 19' },
  zincir: { ad: 'Zincir Şimşek', max: 4, n: 2, renk: 'enerji', yazi: s => `Vuruşlar %${s * 9} olasılıkla şimşek sıçratır`, ik: 'M13 2L5 13h6l-1 9 9-13h-6z' },
  kritik: { ad: 'Zayıf Nokta', max: 5, n: 1, renk: 'ates', yazi: () => 'Kritik olasılığı +%8 (kritik ×2,5)', ik: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 1v6M12 17v6M1 12h6M17 12h6' },
  fuze: { ad: 'Füze Rafı', max: 4, n: 1, renk: 'fuze', yazi: () => 'Füze kilidi +2', ik: 'M12 2c3 3 3 7 3 11l3 4v3l-4-2h-4l-4 2v-3l3-4c0-4 0-8 3-11z' },
  baslik: { ad: 'Ağır Başlık', max: 3, n: 2, renk: 'fuze', yazi: () => 'Füze hasarı +%40, patlama çapı +%25', ik: 'M12 3a7 7 0 0 1 7 7H5a7 7 0 0 1 7-7zM5 10v6l3 5h8l3-5v-6M9 14h6' },
  dron: { ad: 'Nöbetçi Dron', max: 4, n: 2, renk: 'enerji', yazi: () => '+1 dron: kendi başına ateş eder', ik: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM8 12H2M16 12h6M3 9v6M21 9v6' },
  bicak: { ad: 'Yörünge Bıçağı', max: 3, n: 2, renk: 'enerji', yazi: () => '+2 plazma küresi çevrende döner, mermi siler', ik: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM21 12a9 9 0 0 1-9 9M3 12a9 9 0 0 1 9-9M12 3l3-1M12 21l-3 1' },
  lazer: { ad: 'Avcı Lazer', max: 4, n: 2, renk: 'enerji', yazi: () => 'En yakın hedefe kendiliğinden ışın atar', ik: 'M4 20L20 4M14 4h6v6M4 14v6h6' },
  zirh: { ad: 'Zırh Plakası', max: 5, n: 1, renk: 'savunma', yazi: () => 'Gövde +25 ve 35 onarım', ik: 'M12 2l8 3v7c0 5-3 8-8 10-5-2-8-5-8-10V5z' },
  kalkan: { ad: 'Kalkan Jeneratörü', max: 4, n: 1, renk: 'savunma', yazi: () => 'Kalkan +22, dolumu %25 hızlanır', ik: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6l5 3v6l-5 3-5-3V9z' },
  nano: { ad: 'Nano Onarım', max: 3, n: 2, renk: 'savunma', yazi: s => `Her ${[0, 14, 9, 6][s]} yok edişte 4 gövde onarır`, ik: 'M12 4v16M4 12h16M7 7l10 10M17 7L7 17' },
  hayalet: { ad: 'Hayalet Manevra', max: 3, n: 2, renk: 'savunma', yazi: () => 'Atılma %20 hızlı dolar, içinden geçtiğin mermiyi kristale çevirir', ik: 'M4 20V10a8 8 0 0 1 16 0v10l-3-2-2 2-3-2-3 2-2-2zM9 10v1M15 10v1' },
  ayna: { ad: 'Ayna Kalkan', max: 3, n: 2, renk: 'savunma', yazi: s => `Gelen mermiyi %${s * 14} olasılıkla geri yollar`, ik: 'M12 3v18M8 7l-5 5 5 5M16 7l5 5-5 5' },
  miknatis: { ad: 'Kütleçekim Çekirdeği', max: 3, n: 1, renk: 'yardim', yazi: () => 'Kristal toplama alanı +%55', ik: 'M6 3v8a6 6 0 0 0 12 0V3h-4v8a2 2 0 0 1-4 0V3zM6 7h4M14 7h4' },
  zaman: { ad: 'Zaman Genleşmesi', max: 3, n: 1, renk: 'yardim', yazi: () => 'Zamanı bükme süresi +%40, daha hızlı dolar', ik: 'M6 2h12M6 22h12M7 2c0 6 10 7 10 10S7 16 7 22M17 2c0 6-10 7-10 10s10 4 10 10' },
  kutle: { ad: 'Kritik Kütle', max: 3, n: 2, renk: 'yardim', yazi: () => 'Tekillik bombası %30 hızlı dolar, %18 büyür', ik: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 12c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5z' },
  // evrimler
  kuasar: { ad: 'KUASAR IŞINI', max: 1, n: 4, renk: 'evrim', ister: { tetik: 3, delici: 2 }, yazi: () => 'Toplar durdurulamaz, sürekli bir ışına dönüşür', ik: 'M12 2v20M9 6l3-4 3 4M9 18l3 4 3-4M4 12a8 3 0 1 0 16 0 8 3 0 1 0-16 0' },
  supernova: { ad: 'SÜPERNOVA', max: 1, n: 4, renk: 'evrim', ister: { patlayici: 2, kritik: 2 }, yazi: () => 'Kritik vuruşlar zincirleme patlama başlatır', ik: 'M12 1l2.500 8L22 7l-6 5 6 5-7.500-2L12 23l-2.500-8L2 17l6-5-6-5 7.500 2z' },
  firtina: { ad: 'FIRTINA ÇEKİRDEĞİ', max: 1, n: 4, renk: 'evrim', ister: { zincir: 2, dron: 2 }, yazi: () => 'Dronlar mermi yerine şimşek yağdırır', ik: 'M12 2L6 11h5l-2 7 8-10h-5l2-6zM3 20h18' },
  meteor: { ad: 'METEOR YAĞMURU', max: 1, n: 4, renk: 'evrim', ister: { fuze: 2, baslik: 2 }, yazi: () => 'Her 3 saniyede bir füzeler kendiliğinden yağar', ik: 'M20 4L10 14M14 4L6 12M20 10l-6 6M7 14a3.500 3.500 0 1 0 3 3' },
  ufuk: { ad: 'UFUK ZIRHI', max: 1, n: 4, renk: 'evrim', ister: { kalkan: 2, hayalet: 2 }, yazi: () => 'Kalkan kırılınca çevrendeki her şeyi silen bir dalga yayar', ik: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2a10 10 0 0 1 10 10M12 22A10 10 0 0 1 2 12' },
};

export const HANGAR = {
  govde: { ad: 'Güçlendirilmiş gövde', yazi: 'Başlangıç gövdesi +10', max: 5, fiyat: 60 },
  kalkan: { ad: 'Kalkan kondansatörü', yazi: 'Başlangıç kalkanı +8', max: 5, fiyat: 60 },
  hasar: { ad: 'Plazma odası', yazi: 'Bütün hasar +%6', max: 5, fiyat: 90 },
  atis: { ad: 'Soğutma kanalı', yazi: 'Atış hızı +%4', max: 5, fiyat: 80 },
  miknatis: { ad: 'Çekim bobini', yazi: 'Toplama alanı +%15', max: 4, fiyat: 40 },
  kazanc: { ad: 'Hurda işleyici', yazi: 'Toplanan hurda +%12', max: 5, fiyat: 70 },
  zar: { ad: 'Kart yenileme', yazi: 'Uçuş başına +1 yenileme hakkı', max: 3, fiyat: 110 },
  hazir: { ad: 'Ön donanım', yazi: 'Uçuşa +1 kartla başla', max: 2, fiyat: 240 },
  dirilis: { ad: 'Yedek reaktör', yazi: 'Uçuşta bir kez yarım gövdeyle dirilirsin', max: 1, fiyat: 450 },
};
export const fiyat = (k, sv) => Math.round((HANGAR[k].fiyat * Math.pow(sv + 1, 1.45)) / 5) * 5;

// Son seviye. Dört boss dörder, mini boss'lar ve Kızıl As birer tam seviye verir; hepsini yenip yolda da iyi toplayan 40'a yaklaşır
export const SON_SEVIYE = 40;
export class Donanim {
  constructor() { this.sifirla(); }
  sifirla() { this.kart = {}; this.seviye = 1; this.xp = 0; this.bekleyen = 0; this.zar = 0; this.tam = false; this.S = this.hesapla(); }
  gereken(s = this.seviye) { const e = Math.min(s, 12); return Math.round(7 + e * 4.8 + e * e * 0.34 + (s - e) * 5); } // 12. seviyeden sonra düz artar
  kalanSeviye(n) { return Math.min(n, SON_SEVIYE - this.seviye); }
  seviyeXp(n) { let t = 0; for (let i = 0; i < n; i++) t += this.gereken(Math.min(SON_SEVIYE, this.seviye + i)); return t; } // n tam seviyenin puanı
  sv(k) { return this.kart[k] || 0; }
  xpEkle(n) {
    this.xp += n; let a = 0; while (this.xp >= this.gereken() - 1e-6) { this.xp = Math.max(0, this.xp - this.gereken()); if (this.seviye >= SON_SEVIYE) { G.skor += 2500; G.oyuncu.onar(20); G.ui.yaziPatla(G.oyuncu.p, 'TAM GÜÇ +2500', 'iyi'); continue; } this.seviye++; this.bekleyen++; a++; } return a; // son seviyede dolan çubuk skor ve onarım verir
  }
  al(k) {
    this.kart[k] = this.sv(k) + 1; const e = this.S; this.S = this.hesapla(); const o = G.oyuncu;
    if (o) { o.hp += Math.max(0, this.S.hp - e.hp); if (k === 'zirh') o.hp += 10; o.hp = Math.min(o.hp, this.S.hp); o.sh += Math.max(0, this.S.sh - e.sh); }
  }
  hesapla() {
    const k = a => this.kart?.[a] || 0, h = a => G.kayit?.hangar?.[a] || 0, g = GEMILER[G.kayit?.gemi || 'gemi1'];
    const genel = (1 + h('hasar') * 0.06) * g.dmg;
    return {
      dmg: 10 * genel * (1 + 0.22 * k('hasar')), genel, hiz: 6.4 * (1 + 0.16 * k('tetik')) * (1 + 0.04 * h('atis')), namlu: g.namlu + k('namlu'), delme: k('delici'), patla: k('patlayici'), zincir: 0.09 * k('zincir'), zincirN: 1 + k('zincir'),
      krit: g.krit + 0.08 * k('kritik'), kritX: 2.5, kilit: g.kilit + 2 * k('fuze'), fuzeD: 42 * genel * (1 + 0.4 * k('baslik')), fuzeR: 5 * (1 + 0.25 * k('baslik')), fuzeDol: 1.1 + 0.35 * k('fuze'),
      dron: k('dron'), bicak: k('bicak') * 2, lazer: k('lazer'), hp: g.hp + 10 * h('govde') + 25 * k('zirh'), sh: g.sh + 8 * h('kalkan') + 22 * k('kalkan'), shHiz: 9 * (1 + 0.25 * k('kalkan')), shBekle: 3.6 - 0.3 * k('kalkan'),
      nano: [0, 14, 9, 6][k('nano')], atilma: 1.5 * g.atilma * Math.pow(0.8, k('hayalet')), hayalet: k('hayalet'), ayna: 0.14 * k('ayna'), cekim: 7.5 * (1 + 0.55 * k('miknatis')) * (1 + 0.15 * h('miknatis')),
      zamanMax: 2.6 * (1 + 0.4 * k('zaman')), zamanDol: 0.22 * (1 + 0.3 * k('zaman')), kutle: 1 + 0.3 * k('kutle'), kutleB: 1 + 0.18 * k('kutle'), gemiHiz: g.hiz, kazanc: 1 + 0.12 * h('kazanc'),
      kuasar: k('kuasar'), supernova: k('supernova'), firtina: k('firtina'), meteor: k('meteor'), ufuk: k('ufuk'),
    };
  }
  uygunMu(k) {
    const c = KARTLAR[k]; if (this.sv(k) >= c.max) return false;
    if (c.ister) return Object.entries(c.ister).every(([a, n]) => this.sv(a) >= n);
    if ((k === 'namlu' || k === 'delici') && this.sv('kuasar')) return false; // ışın zaten her şeyi deler
    return true;
  }
  cek(n = 3) { // ağırlıklı çekiliş; hazır evrim varsa mutlaka gelir
    const uy = Object.keys(KARTLAR).filter(k => this.uygunMu(k)), sec = karistir(uy.filter(k => KARTLAR[k].n === 4)).slice(0, 1);
    let hv = uy.filter(k => KARTLAR[k].n < 4);
    while (sec.length < n && hv.length) {
      const w = hv.map(k => (KARTLAR[k].n === 1 ? 10 : 6.5) * (this.sv(k) ? 1.45 : 1) * (this._yaklasan(k) ? 1.9 : 1)); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < hv.length - 1) i++;
      sec.push(hv[i]); hv.splice(i, 1);
    }
    return sec;
  }
  _yaklasan(k) { return Object.values(KARTLAR).some(c => c.ister?.[k] && this.sv(k) < c.ister[k] && Object.keys(c.ister).some(a => a !== k && this.sv(a) > 0)); }
}
