// Arayüz: göstergeler, nişangâh, menüler, kart seçimi, hangar
import { G } from './g.js';
import { KARTLAR, HANGAR, GEMILER, fiyat } from './yukseltme.js';
import { BOLUMLER } from './sahne.js';
import { YOLLAR } from './rota.js';
import { KISI, KUTU, HARF, yilYaz } from './hikaye.js';
import { clamp, damp, rnd, v3 } from './yardimci.js';

const $ = i => document.getElementById(i), nf = new Intl.NumberFormat('tr-TR'), say = n => nf.format(Math.round(n));
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const pul = (n, max, yeni) => `<span class="pul">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'd' : i === n && yeni ? 'y' : ''}"></i>`).join('')}</span>`;
const _a = v3(), _b = v3(), TAM = !!document.documentElement.requestFullscreen; // iPhone'da tam ekran yok
const DOKUN = { yFuze: 'fuze', yAtil: 'atil', yZaman: 'zaman', yKutle: 'bomba' }; // göstergenin dokunmatik düğmedeki eşi
const IPUCU = {
  hareket: ['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ile süzül, fareyle nişan al', 'Parmağını sürükle, gemi seni izler'], ates: ['<kbd>Sol tık</kbd> basılı tut: ateş. Yeşil kristaller seni güçlendirir', 'Gemi kendiliğinden ateş eder. Yeşil kristalleri topla'],
  yol: ['Bir kapı seç: hangisinin içinden geçersen yolun o olur', 'Bir kapı seç: içinden geçtiğin kapı yolun olur'],
  atil: ['<kbd>Boşluk</kbd> ile atıl: o an hiçbir şey sana dokunamaz', 'Ok düğmesi: atılırken hasar almazsın'], fuze: ['<kbd>Sağ tık</kbd> basılı tutup hedeflerin üstünden geç, sonra bırak', 'Füze düğmesini basılı tut, sonra bırak'], zaman: ['<kbd>Shift</kbd> zamanı büker: dünya yavaşlar, sen yavaşlamazsın', 'Kum saati: dünya yavaşlar, sen yavaşlamazsın'], bomba: ['Halka dolunca <kbd>E</kbd>: küçük bir kara delik fırlat', 'Halka dolunca kara delik düğmesine dokun'],
};

export class Arayuz {
  constructor() {
    this.c = $('isaret'); this.x = this.c.getContext('2d'); this.sayilar = []; this.yazilar = []; this.eski = {}; this.ek = $('ekran'); this.uyariT = 0; this.isabetT = 0; this.zam = {}; this.tel = null; this.ekAd = ''; this.dok = Object.fromEntries(Object.entries(DOKUN).map(([k, d]) => [k, document.querySelector(`#dokun [data-d=${d}]`)]));
    $('hDurak').innerHTML = [0, 1, 2, 3].map(i => `<circle cx="${8 + (i + 1) * 91 - (i === 3 ? 0 : 0)}" cy="13" r="${i === 3 ? 0 : 4}"/>`).join(''); this.duraklar = [...$('hDurak').children]; this.boyut();
    this.cubuk = [...document.querySelectorAll('#telsiz .dalga i')]; this.dz = 0; $('gec').addEventListener('click', () => { G.ses.baslat(); G.gec(); });
    this.ek.addEventListener('click', e => { const b = e.target.closest('[data-is]'); if (!b || b.disabled) return; G.ses.baslat(); this.is?.[b.dataset.is]?.(b.dataset.v, b); }); this.ek.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && b !== this.sonB) { this.sonB = b; G.ses.cal('tik'); } });
  }
  boyut() { const d = Math.min(2, devicePixelRatio || 1); this.w = innerWidth; this.h = innerHeight; this.c.width = this.w * d; this.c.height = this.h * d; this.d = d; }
  yaz(id, v) { if (this.eski[id] !== v) { this.eski[id] = v; $(id).textContent = v; } }
  olc(id, v) { v = Math.round(clamp(v) * 1000) / 1000; if (this.eski[id] !== v) { this.eski[id] = v; $(id).style.transform = `scaleX(${v})`; } }
  sinif(id, s, v) { const k = id + s; if (this.eski[k] !== v) { this.eski[k] = v; $(id).classList.toggle(s, v); } }

  // ------------------------------------------------------------- ekranlar
  kip(k) { G.kip = k; document.body.dataset.kip = k; if (['baslik', 'hangar', 'oldu', 'son', 'acilis'].includes(k)) this.yaziSil(); if (['baslik', 'hangar', 'oldu', 'oyun'].includes(k)) { this.kelimeKapat(); this.altyaziKapat(); } }
  // ad: aynı ekran yeniden çiziliyorsa (ayar seçimi, hangarda alım) sayfa yeri ve odak korunur
  goster(html, isler = {}, odak = true, ad = '') {
    const ayni = ad !== '' && ad === this.ekAd, y = ayni ? this.ek.scrollTop : 0, e = ayni ? document.activeElement?.closest?.('#ekran [data-is]') : null, iz = e && [e.dataset.is, e.dataset.v]; this.ekAd = ad; this.ek.innerHTML = html; this.ek.classList.add('ac'); this.is = isler;
    const od = iz ? [...this.ek.querySelectorAll('[data-is]:not([disabled])')].find(b => b.dataset.is === iz[0] && b.dataset.v === iz[1]) : odak && !ayni ? this.ek.querySelector('[data-odak]') : null; od?.focus({ preventScroll: true }); this.ek.scrollTop = y;
  }
  kapat() { this.ek.classList.remove('ac'); this.ek.innerHTML = ''; this.is = null; this.ekAd = ''; document.activeElement?.blur?.(); }
  odakGez(y) { const b = [...this.ek.querySelectorAll('button:not([disabled]),input')]; if (!b.length) return; const i = b.indexOf(document.activeElement); b[(i + y + b.length) % b.length].focus(); G.ses.cal('tik'); }

  baslik(ey) {
    const k = G.kayit, bul = Object.keys(k.kutu || {}).length; this.kip('baslik');
    this.goster(`<section class="baslik"><h1>OLAY<br>UFKU</h1><div>${k.bitis ? '<p class="alt">Kelime bitti. Ama ufukta cümlesi yarım kalmış başkaları da var.</p>' : '<p class="alt">“Annem otuz bir yıldır tek bir kelime söylüyor. Daha bitirmedi.”<small>Deniz, Fener istasyonu</small></p>'}
      <div class="menu"><button class="dg ana" data-is="uc" data-odak>Uçuşa başla</button><button class="dg" data-is="hangar">Hangar</button>${k.kosu ? `<button class="dg" data-is="arsiv">Yarım kalanlar <small>${bul}/${KUTU.length}</small></button>` : ''}<button class="dg" data-is="ayar">Ayarlar</button>${TAM ? '<button class="dg" data-is="tam">Tam ekran</button>' : ''}</div>
      <div class="kayit">${k.kosu ? `<span>En yüksek skor <b>${say(k.enSkor)}</b></span><span>En uzak sektör <b>${BOLUMLER[Math.min(3, k.enSektor)].ad}</b></span><span>Hurda <b>${say(k.hurda)}</b></span>${k.bitis ? `<span>Ufku geçiş <b>${k.bitis}</b></span>` : ''}` : '<span>Kulaklık tak, sesi aç.</span>'}</div></div></section>`, ey);
  }
  // kara kutulardan çıkan sesler: bulunan cümle okunur ve dinlenir, sektörün boss'u yenilince sonu gelir
  arsiv(ey) {
    const k = G.kayit.kutu || {}, tam = i => k[i] > 1; this.goster(`<section class="arsiv"><h2>Yarım kalanlar</h2><p>Kara kutulardaki sesler cümlenin ortasında kesilmiş. Kutuyu bulduğun sektörün dev düşmanını yenersen gerisi duyulur.</p><div class="sutun">${BOLUMLER.map((b, s) => `<div><h3>${b.ad}</h3>${KUTU.map((q, i) => (q.s !== s ? '' : k[i] ? `<button data-is="cal" data-v="${i}" class="${tam(i) ? 'tam' : ''}"><small>${q.kim}</small>${q.y}${tam(i) ? `<em>${q.t}</em>` : '–'}</button>` : '<button disabled><small>Bulunmadı</small>…</button>')).join('')}</div>`).join('')}</div>
      <div class="menu"><button class="dg ana" data-is="geri" data-odak>Geri</button><button class="dg" data-is="izle">Açılışı yeniden izle</button></div></section>`, { ...ey, geri: () => { G.ses.konusSus(); ey.geri(); }, cal: v => { const q = KUTU[v], h = G.ses.konusUret(tam(v) ? q.y + q.t : q.y + '-', q.ses, {}), b = () => { if (h.x) { if (G.kip === 'baslik') G.ses.konusCal(h); } else if (!h.yok) setTimeout(b, 40); }; b(); } }, true, 'arsiv');
  }
  hangar(ey) {
    const k = G.kayit, g = GEMILER[G.hangarGemi], a = k.acik.includes(G.hangarGemi), sec = k.gemi === G.hangarGemi; this.kip('hangar');
    this.goster(`<section class="hangar"><div class="hiza"><h2>Hangar</h2><p class="para"><b>${say(k.hurda)}</b> hurda. Buradaki yükseltmeler kalıcıdır.</p><div class="liste">${Object.entries(HANGAR).map(([i, h]) => { const s = k.hangar[i] || 0, d = s >= h.max, f = fiyat(i, s); return `<button data-is="al" data-v="${i}" ${d || k.hurda < f ? 'disabled' : ''}><b>${h.ad}</b><span class="f">${d ? 'Tamam' : say(f)}</span><small>${h.yazi}</small>${pul(s, h.max)}</button>`; }).join('')}</div></div>
      <div class="gemiler"><h3>${g.ad}</h3><p>${g.aciklama}<br>${g.ozellik}.<br>Gövde ${g.hp}, kalkan ${g.sh}, hız %${Math.round(g.hiz * 100)}</p><div class="sec">${Object.entries(GEMILER).map(([i, x]) => `<button data-is="gemi" data-v="${i}" class="${i === G.hangarGemi ? 'on' : ''}">${x.ad}</button>`).join('')}</div>
      <div class="menu"><button class="dg" data-is="geri">Geri</button>${a ? `<button class="dg ana" data-is="uc" data-odak>${sec ? 'Uçuşa başla' : 'Bununla uç'}</button>` : `<button class="dg ana" data-is="ac" ${k.hurda < g.ac ? 'disabled' : ''}>Aç: ${say(g.ac)} hurda</button>`}</div></div></section>`, ey, true, 'hangar');
  }
  ayarlar(geri) {
    const a = G.ayar, S = (k, l) => `<div class="sec">${l.map(([v, y]) => `<button data-is="s" data-v="${k}:${v}" class="${String(a[k]) === String(v) ? 'on' : ''}">${y}</button>`).join('')}</div>`, R = (k, y) => `<label>${y}<input type="range" id="r-${k}" min="0" max="1" step="0.05" value="${a[k]}"></label>`;
    const ac = [['true', 'Açık'], ['false', 'Kapalı']], fk = !G.girdi.dokunmatik; // klavye ve fareye özgü ayarlar telefonda gösterilmez
    this.goster(`<section class="orta"><h2>Ayarlar</h2><div class="ayar">${R('ses', 'Genel ses')}${R('muzik', 'Müzik')}${R('efekt', 'Efektler')}${R('telsiz', 'Konuşmalar')}${fk ? `<div class="s">Kontrol${S('kontrol', [['klavye', 'Klavye + fare'], ['fare', 'Yalnız fare']])}</div><div class="s">Kendiliğinden ateş${S('oto', ac)}</div>` : ''}<div class="s">Ekran sarsıntısı${S('sarsinti', ac)}</div><div class="s">Hasar sayıları${S('sayilar', ac)}</div>${fk ? `<div class="s">Dikey yönü çevir${S('tersY', ac)}</div>` : ''}<div class="s">Görüntü${S('kalite', [['oto', 'Otomatik'], ['yuksek', 'Yüksek'], ['dusuk', 'Hızlı']])}</div></div><button class="dg ana" data-is="geri" data-odak>Tamam</button></section>`,
      { geri, s: v => { const [k, d] = v.split(':'); a[k] = d === 'true' ? true : d === 'false' ? false : d; G.kaydet(); G.kaliteUygula(); this.ayarlar(geri); G.ses.cal('sec'); } }, true, 'ayar');
    for (const k of ['ses', 'muzik', 'efekt', 'telsiz']) $('r-' + k).oninput = e => { a[k] = +e.target.value; G.ses.sesAyar(); G.kaydet(); };
  }
  kartlar(l, zar, secildi, yenile) {
    this.kip('seviye'); const d = G.don; this.kl = l;
    this.goster(`<section class="orta"><h2>Seviye ${d.seviye - d.bekleyen + 1}</h2><div class="kartlar">${l.map((k, i) => { const c = KARTLAR[k], s = d.sv(k); return `<button class="kart k-${c.renk} ${c.n === 4 ? 'evrim' : ''}" data-is="k" data-v="${k}" style="animation-delay:${i * 70}ms" ${i === 0 ? 'data-odak' : ''}><span class="no">${i + 1}</span>${svg(c.ik)}<h3>${c.ad}</h3><p>${c.yazi(s + 1)}</p>${c.n === 4 ? '<span>Evrim</span>' : pul(s, c.max, true)}</button>`; }).join('')}</div>
      ${zar > 0 ? `<button class="dg" data-is="y">${G.girdi.dokunmatik ? '' : '<kbd>R</kbd> '}Kartları yenile (${zar})</button>` : ''}<div class="donanim">${Object.entries(d.kart).map(([k, n]) => `<span class="k-${KARTLAR[k].renk}" title="${KARTLAR[k].ad}">${svg(KARTLAR[k].ik)}${n > 1 ? n : ''}</span>`).join('')}</div></section>`, { k: secildi, y: yenile }, false);
  }
  duraklat(ey) { this.kip('duraklat'); const T = G.girdi.dokunmatik ? [['Hareket', 'Parmağını sürükle'], ['Ateş', 'Kendiliğinden'], ['Füze kilidi', 'Roket: basılı tut, bırak'], ['Atılma', 'Ok'], ['Zamanı bük', 'Kum saati'], ['Tekillik bombası', 'Kara delik']] : [['Hareket', 'W A S D'], ['Ateş', 'Sol tık'], ['Füze kilidi', 'Sağ tık (basılı tut, bırak)'], ['Atılma', 'Boşluk'], ['Zamanı bük', 'Shift'], ['Tekillik bombası', 'E']]; this.goster(`<section class="orta"><h2>Duraklatıldı</h2><div class="menu"><button class="dg ana" data-is="devam" data-odak>Devam et</button><button class="dg" data-is="ayar">Ayarlar</button>${TAM ? '<button class="dg" data-is="tam">Tam ekran</button>' : ''}<button class="dg" data-is="cik">Koşuyu bitir</button></div><dl class="tablo">${T.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></section>`, ey); }
  sonuc(kazandi, cikti, ey) {
    const i = G.ist, k = G.kayit, H = G.hikaye, sn = `${Math.floor(i.sure / 60)}:${String(Math.floor(i.sure % 60)).padStart(2, '0')}`, sat = kazandi ? H.bu.filter(j => KUTU[j].s === 3) : []; this.kip('oldu');
    this.goster(`<section class="orta sonuc"><h2>${kazandi ? 'Kelime bitti' : cikti ? 'Geri döndün' : 'Gemi kaybedildi'}</h2><p>${kazandi ? 'Ufkun ötesinde aynı yol yeniden başlıyor. Orada cümlesi yarım kalmış başkaları var, her şey de daha öfkeli. Bütün kartların seninle gelir.' : cikti ? `${BOLUMLER[G.sektor].ad} sektöründen yukarı çıktın. Fener'de seni bekleyenler ${yilYaz(H.yil)} yaşlanmış.` : `Dışarıdan bakan biri için gemin hâlâ orada, patlamadan bir an önce. Sen ${sn} uçtun, Fener'de ${yilYaz(H.yil)} geçti.`}${G.yeniRekor && !kazandi ? ' Bu yeni bir rekor.' : ''}</p>${sat.length ? `<ul class="kutular dur">${sat.map(j => this.kutuLi(j)).join('')}</ul>` : ''}
      <dl class="tablo"><dt>Skor</dt><dd>${say(G.skor)}</dd><dt>En yüksek</dt><dd>${say(k.enSkor)}</dd><dt>Yok edilen</dt><dd>${say(G.oldurme)}</dd><dt>En uzun seri</dt><dd>${say(G.enKombo)}</dd><dt>Seviye</dt><dd>${G.don.seviye}</dd><dt>Senin saatin</dt><dd>${sn}</dd><dt>Fener'de geçen</dt><dd>${yilYaz(H.yil)}</dd><dt>Kazanılan hurda</dt><dd>${say(G.kazanilan)}</dd></dl>
      <div class="menu">${kazandi ? '<button class="dg ana" data-is="dongu" data-odak>Yeni döngüye gir</button>' : '<button class="dg ana" data-is="uc" data-odak>Yeniden uç</button>'}<button class="dg" data-is="hangar">Hangar</button><button class="dg" data-is="menu">Ana menü</button></div></section>`, ey);
  }

  // ------------------------------------------------------------- kelime: annenin otuz bir yıldır süren sözü
  // i: hangi hâli (HARF). yeni: eklenen harfler kızıla kaymış ve uzamış gelir, sonra netleşir. n: son sahnede kaç harf görünsün
  kelime(i, yeni, n = 99) {
    const y = [...HARF[i]], o = !yeni ? 99 : i === 4 ? n - 1 : i ? [...HARF[i - 1]].filter(h => h !== '–').length : 0, e = $('kelime'), hr = e.querySelector('.harf'); let k = 0; hr.style.setProperty('--n', Math.max(i === 4 ? 11 : 5, y.length)); hr.innerHTML = y.map((h, j) => (h === '–' ? '<i>–</i>' : `<span class="${j >= n ? 'yok' : j >= o ? 'yeni' : ''}" style="--i:${j >= o ? k++ : 0}">${h}</span>`)).join(''); e.classList.add('ac'); this.kel = { i, u: y.filter(h => h !== '–').length, t: this.kel?.t || 0, a: this.kel?.a || 0 }; if (i === 4) this.kel.u = Math.min(11, n);
  }
  kelimeUst() { $('kelime').classList.add('ust'); } // söz bitti: kelime yukarı çekilir, sahne konuşana kalır
  kelimeKapat() { this.kel = null; this.ys = null; const e = $('kelime'); e.classList.remove('ac', 'ust'); e.querySelector('.fener').textContent = ''; e.querySelector('ul').replaceChildren(); }
  yilSay(a, b, sn) { this.ys = { a, b, sn, t: 0 }; }
  kutuLi(i) { const q = KUTU[i]; return `<li><small>${q.kim}</small><p>${q.y}<i>–</i><em>${q.t}</em></p></li>`; }
  kutuSatir(l) { $('kelime').querySelector('ul').innerHTML = l.map((i, j) => this.kutuLi(i).replace('<li>', `<li style="--g:${(0.7 + j * 2.1).toFixed(1)}s">`)).join(''); }
  // ses dalgası: duyulan kısım kıvrılır, henüz gelmemiş kısım düz ve kesik durur. Dalga boyu kelime tamamlandıkça kısalır (kızıla kaymanın tersi)
  dalgaCiz(dt) {
    const K = this.kel, x = this.x, W = this.w, H = this.h; if (!K) return; K.t += dt; K.a = damp(K.a, K.u / 11, 1.8, dt); const r = $('kelime').querySelector('.harf').getBoundingClientRect(), Y = r.bottom + Math.min(34, H * 0.05), L = Math.min(W * 0.84, 1180), x0 = (W - L) / 2, x1 = x0 + L * K.a, A = Math.min(20, H * 0.026) * (0.5 + 0.9 * this.dz), g = x.createLinearGradient(x0, 0, x0 + L, 0); g.addColorStop(0, '#ff4a2a'); g.addColorStop(0.5, '#ffb25e'); g.addColorStop(1, '#fff6e4');
    x.globalAlpha = Math.min(1, K.t * 1.2); x.lineWidth = 2.2; x.strokeStyle = g; x.beginPath(); for (let i = 0; i <= 220; i++) { const u = i / 220, X = x0 + (x1 - x0) * u, h = u * K.a * 11, f = 0.5 + 0.5 * Math.sin(h * Math.PI * 2 - 1.57), z = Math.sin(Math.pow(u * K.a, 1.35) * 96 - K.t * 7) * (0.35 + 0.65 * f) + 0.35 * Math.sin(u * K.a * 171 + K.t * 11) * f, e = Math.min(1, u * 14, (1 - u) * 40 + 0.35); i ? x.lineTo(X, Y + z * A * e) : x.moveTo(X, Y + z * A * e); } x.stroke();
    if (K.a < 0.995) { x.setLineDash([2, 9]); x.lineWidth = 1.4; x.strokeStyle = 'rgba(246,236,218,.4)'; x.beginPath(); x.moveTo(x1 + 12, Y); x.lineTo(x0 + L, Y); x.stroke(); x.setLineDash([]); } const p = 5 + 2.5 * Math.sin(K.t * 5) + 7 * this.dz; x.fillStyle = 'rgba(255,190,110,.28)'; x.beginPath(); x.arc(x1, Y, p * 2.2, 0, 7); x.fill(); x.fillStyle = '#fff3df'; x.beginPath(); x.arc(x1, Y, p * 0.55 + 1.5, 0, 7); x.fill(); x.globalAlpha = 1;
  }
  // sahne altyazısı (açılış ve son). kim yoksa anlatı
  altyazi(kim, y, sn, kara) { const e = $('altyazi'), P = KISI[kim]; e.querySelector('b').textContent = P && !kara ? P.ad : ''; e.querySelector('p').textContent = y.replace(/[áéíóúýőű]/g, h => ({ á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ý: 'ı', ő: 'ö', ű: 'ü' })[h]); e.className = 'ac' + (kara ? ' kara' : ''); this.alt = sn; }
  altyaziKapat() { $('altyazi').classList.remove('ac'); this.alt = 0; }

  // ------------------------------------------------------------- bildirimler
  // Bildirimlerin saati yalnız uçarken işler: kart ve duraklatma ekranında gizlenip beklerler (stil.css), menüye dönünce silinirler
  sonra(ad, sn, f) { this.zam[ad] = { t: sn, f }; }
  yaziSil() { $('duyuru').replaceChildren(); for (const i of ['ipucu', 'telsiz']) $(i).classList.remove('ac'); this.zam = {}; this.tel = null; this.yazilar.length = this.sayilar.length = 0; }
  bildirimler(dt) {
    if (G.kip !== 'oyun' && G.kip !== 'gecis') return; const t = this.tel; if (t && t.n < t.y.length) { t.t += dt; const n = Math.min(t.y.length, Math.floor(t.t * t.hz)); if (n !== t.n) { t.n = n; t.s.textContent = t.y.slice(0, n); } }
    for (const [k, z] of Object.entries(this.zam)) if ((z.t -= dt) <= 0) { delete this.zam[k]; z.f(); }
  }
  duyuruSil() { $('duyuru').replaceChildren(); delete this.zam.duyuru; }
  duyuru(b, alt = '', tur = '') { const d = document.createElement('div'); d.className = tur === 'boss' ? 'boss2' : tur; d.innerHTML = `<h2>${b}</h2>${alt ? `<p>${alt}</p>` : ''}`; $('duyuru').replaceChildren(d); this.sonra('duyuru', 3.6, () => d.remove()); }
  uyar(b) { this.duyuru(b, '', 'kisa'); }
  bossUyari() { this.duyuru('BÜYÜK BİR ŞEY YAKLAŞIYOR', '', 'uyari'); }
  ipucu(k) { if (G.kayit.gorulen[k] >= 2 || G.test?.sessiz) return; G.kayit.gorulen[k] = (G.kayit.gorulen[k] || 0) + 1; const e = $('ipucu'); e.innerHTML = IPUCU[k][G.girdi.dokunmatik ? 1 : 0]; e.classList.add('ac'); this.sonra('ipucu', 6.5, () => e.classList.remove('ac')); }
  telsiz(ad, y, tur = '', sn = 2.6 + y.length * 0.062, sesli = false) { const e = $('telsiz'); e.querySelector('b').textContent = ad; const s = e.querySelector('p span'); e.className = 'ac ' + tur; s.textContent = ''; this.tel = { s, y, t: 0, n: 0, hz: sesli ? Math.max(24, (y.length / sn) * 1.7) : 71 }; this.sonra('telsiz', sn + 0.3, () => (e.className = tur)); if (!sesli) G.ses.cal('uyariKisa'); }
  telsizKapat() { delete this.zam.telsiz; this.tel = null; $('telsiz').classList.remove('ac'); }
  yolYaz(y) { const e = $('hYol'); e.textContent = y ? y.ad : ''; if (y) e.style.color = y.hex; }
  // yol ayrımı: her kapının adı, ödülü ve tehlikesi ekranda sabit yerde durur, ince bir çizgi kapısına bağlar
  ayrimCiz(A, x, W, H, f) {
    const n = A.kapilar.length, gir = clamp((A.t - 0.25) * 2.5) * (A.secim ? clamp(1 - (G.rt - A.secT) * 6) : 1); if (gir <= 0) return; const F = clamp(W / 82, 12, 19), ar = Math.min(F * 16.5, (W * 0.94) / n), Y = H * (W < H ? 0.23 : H < 480 ? 0.27 : 0.2); x.textAlign = 'center'; x.lineJoin = 'round';
    A.kapilar.forEach((k, i) => { const y = YOLLAR[k.yol], od = A.odak === i, X = W / 2 + (i - (n - 1) / 2) * ar, b = F * (od ? 1.08 : 0.94); x.globalAlpha = gir * (od ? 1 : 0.62);
      G.ekrana(_b.copy(k.p).add(_a.set(0, 4.6, 0)), _a); if (_a.z < 1) { const px = (_a.x * 0.5 + 0.5) * W, py = (0.5 - _a.y * 0.5) * H; if (py > Y + F * 3.6) { x.strokeStyle = y.hex; x.lineWidth = od ? 1.6 : 1; x.globalAlpha *= 0.6; x.beginPath(); x.moveTo(X, Y + F * 3.1); x.lineTo(X, Y + F * 3.5); x.lineTo(px, py); x.stroke(); x.globalAlpha = gir * (od ? 1 : 0.62); } }
      const yaz = (t, dy, font, renk) => { x.font = font; x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 4; x.strokeText(t, X, Y + dy); x.fillStyle = renk; x.fillText(t, X, Y + dy); }; yaz(y.ad, 0, `400 ${b.toFixed(1)}px Krona`, y.hex); yaz(y.odul, F * 1.5, `500 ${(F * 0.95).toFixed(1)}px Chakra`, '#f6ecda');
      for (let j = 0; j < 3; j++) { const cx = X + (j - 1) * F * 1.05, cy = Y + F * 2.45, r = F * 0.36; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); if (j < y.teh) { x.fillStyle = y.teh > 2 ? '#ff6f61' : y.teh > 1 ? '#ffb25e' : '#c5f04a'; x.fill(); } else { x.strokeStyle = 'rgba(246,236,218,.45)'; x.lineWidth = 1.2; x.stroke(); } } });
    x.globalAlpha = 1;
  }
  sayi(p, d, krit) { this.isabetT = 1; this.isabetK = krit; if (!G.ayar.sayilar || d < 1) return; for (const s of this.sayilar) if (s.t < 0.12 && s.p.distanceToSquared(p) < 9 && s.k === krit) { s.d += d; return; } if (this.sayilar.length > 44) this.sayilar.shift(); this.sayilar.push({ p: p.clone(), d, k: krit, t: 0, x: rnd(-14, 14) }); }
  yaziPatla(p, y, tur = '') { this.yazilar.push({ p: p.clone(), y, t: 0, r: tur === 'iyi' ? '#c5f04a' : tur === 'enerji' ? '#b99bff' : '#ffb25e' }); if (this.yazilar.length > 10) this.yazilar.shift(); }

  // ------------------------------------------------------------- her kare
  guncelle(dt) {
    const o = G.oyuncu, S = G.don.S, d = G.don; const hud = G.kip === 'oyun' || G.kip === 'seviye' || G.kip === 'duraklat'; this.bildirimler(dt); this.x.setTransform(this.d, 0, 0, this.d, 0, 0); this.x.clearRect(0, 0, this.w, this.h);
    this.dz = damp(this.dz, G.ses.konusDuzey?.() || 0, 18, dt); if ($('telsiz').classList.contains('ac')) this.cubuk.forEach((c, i) => { c.style.transform = `scaleY(${(0.14 + Math.min(0.86, this.dz * [0.6, 1, 0.75, 1.1, 0.5][i] * (0.75 + 0.35 * Math.sin(G.rt * (13 + i * 5) + i * 2)))).toFixed(2)})`; });
    if (this.ys) { const s = this.ys; s.t += dt; const u = clamp(s.t / s.sn), v = s.a + (s.b - s.a) * u * u * (3 - 2 * u); $('kelime').querySelector('.fener').textContent = `Fener'de ${yilYaz(v)} geçti`; } if (this.alt > 0 && (this.alt -= dt) <= 0) this.altyaziKapat(); this.dalgaCiz(dt); if (!hud) return;
    const sn = Math.floor(G.ist.sure || 0); this.yaz('hSende', `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`); this.yaz('hFener', yilYaz(G.hikaye.yil));
    this.skG = damp(this.skG || 0, G.skor, 10, dt); if (G.skor - this.skG < 1) this.skG = G.skor; this.yaz('hSkor', say(this.skG)); const kr = G.silah.carpan(); this.yaz('hCarpan', '×' + String(kr).replace('.', ',')); this.yaz('hKomboN', G.kombo + ' seri'); this.sinif('hKombo', 'ac', G.kombo >= 3); this.olc('hKomboSure', G.komboSure / 4); if (kr !== this.kr) { const e = $('hKombo'); e.classList.remove('vur'); void e.offsetWidth; if (kr > (this.kr || 1)) e.classList.add('vur'); this.kr = kr; }
    this.yaz('hHurda', say(G.hurda)); this.olc('hSh', o.sh / S.sh); this.olc('hHp', o.hp / S.hp); this.yaz('hShN', Math.ceil(o.sh)); this.yaz('hHpN', Math.ceil(o.hp)); $('hHp').closest('.can').classList.toggle('az', o.hp / S.hp < 0.3); this.xpG = damp(this.xpG || 0, d.bekleyen ? 1 : d.xp / d.gereken(), 9, dt); this.olc('hXp', this.xpG); this.yaz('hSv', d.seviye - d.bekleyen);
    const il = (G.sektor + (G.ilerleme || 0)) / 4, X = 8 + il * 364; if (Math.abs((this.rx || 0) - X) > 0.4) { this.rx = X; $('hGemi').setAttribute('transform', `translate(${X + 4} 13)`); $('hGecen').setAttribute('d', `M8 13H${X - 6}`); this.duraklar.forEach((c, i) => c.classList.toggle('ol', G.sektor > i)); }
    const b = G.boss; this.sinif('hBoss', 'ac', !!b && !b.olu); if (b) { this.yaz('hBossAd', b.ad); const v = b.olu ? 0 : b.hp / b.mhp; this.olc('hBossCan', v); this.olc('hBossIz', v); }
    const yt = (id, v, dolu = false) => { const q = Math.round(clamp(v) * 100) / 100, L = [$(id), this.dok[id]]; if (this.eski[id] !== q) { this.eski[id] = q; for (const e of L) { e.style.setProperty('--d', q); e.classList.toggle('bos', q < 1); } } if (this.eski[id + 'dolu'] !== dolu) { this.eski[id + 'dolu'] = dolu; for (const e of L) e.classList.toggle('dolu', dolu); } };
    const sj = G.silah.sarj; yt('yFuze', sj % 1 || (sj >= 1 ? 1 : 0)); this.yaz('yFuzeN', Math.floor(sj)); this.yaz('dFuzeN', Math.floor(sj)); yt('yAtil', 1 - o.atilBekle / S.atilma); yt('yZaman', o.zaman / S.zamanMax); yt('yKutle', o.kutle, o.kutle >= 1);
    this.isaretler(dt, G.kip === 'oyun' ? dt : 0);
  }
  isaretler(dt, ak) { // ak: uçan yazıların zamanı, oyun dururken onlar da durur
    const x = this.x, W = this.w, H = this.h, px = (s, f) => { f.x = (s.x * 0.5 + 0.5) * W; f.y = (0.5 - s.y * 0.5) * H; return f; }, f = {}, o = G.oyuncu; x.lineCap = 'round'; x.lineJoin = 'round'; const odak = H / (2 * Math.tan((G.kamera.fov * Math.PI) / 360));
    const boy = (p, r) => (r * odak) / Math.max(2, p.distanceTo(G.kamera.position));
    // çarpışma uyarısı ve can çubukları
    for (const h of G.hedefler) {
      if (h.olu || h.vurulmaz || h.p.z > 2 || h.p.z < -260) continue; G.ekrana(h.p, _a); if (_a.z > 1) continue; px(_a, f); const r = boy(h.p, h.r);
      if (h.v && h.v.z > 8 && !h.boss && h.temas > 0) { const T = -h.p.z / h.v.z; if (T < 1.35 && T > 0.05) { const X = h.p.x + h.v.x * T - o.p.x, Y = h.p.y + h.v.y * T - o.p.y; if (Math.hypot(X, Y) < h.r + 2) { const k = 1 - T / 1.35, q = r + 10 + (1 - k) * 26; x.strokeStyle = `rgba(255,77,90,${0.35 + k * 0.6})`; x.lineWidth = 2 + k * 1.5; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; x.beginPath(); x.arc(f.x, f.y, q, a - 0.28, a + 0.28); x.stroke(); } } } }
      if (h.unvan && h.evre !== 'kac') { const w = 104, y = f.y - r - 20; x.font = '400 12px Krona'; x.textAlign = 'center'; x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 3; x.strokeText(h.unvan, f.x, y - 7); x.fillStyle = '#ff6f61'; x.fillText(h.unvan, f.x, y - 7); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(f.x - w / 2, y, w, 4); x.fillStyle = h.kapali ? '#f6ecda' : '#ff5a5f'; x.fillRect(f.x - w / 2, y, w * clamp(h.hp / h.mhp), 4); continue; }
      if (!h.boss && h.mhp > 60 && h.hp < h.mhp && h.tur !== 'kaya' && G.t - (h.vurulma || -9) < 3) { const w = clamp(r * 1.6, 26, 90), y = f.y - r - 12; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(f.x - w / 2, y, w, 4); x.fillStyle = h.elit ? '#ffb25e' : '#ff5a5f'; x.fillRect(f.x - w / 2, y, w * clamp(h.hp / h.mhp), 4); }
      if (h.boss && !h.kapali && h.tur === 'parca' && h.hp < h.mhp && G.t - (h.vurulma || -9) < 2) { x.strokeStyle = 'rgba(255,178,94,.9)'; x.lineWidth = 3; x.beginPath(); x.arc(f.x, f.y, r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(h.hp / h.mhp)); x.stroke(); }
    }
    // füze kilitleri
    const n = new Map(); for (const k of G.silah.kilit) n.set(k.h, [(n.get(k.h)?.[0] || 0) + 1, k.t]); for (const [h, [a, t]] of n) { G.ekrana(h.p, _a); px(_a, f); const k = clamp((G.rt - t) * 7), q = 13 + (1 - k) * 34 + Math.min(30, boy(h.p, h.r) * 0.6); x.save(); x.translate(f.x, f.y); x.rotate(G.rt * 1.6 + (1 - k) * 2); x.strokeStyle = '#ffd05e'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(q, q * 0.45); x.lineTo(q, q); x.lineTo(q * 0.45, q); x.stroke(); } x.restore(); if (a > 1) { x.fillStyle = '#ffd05e'; x.font = '600 15px Chakra'; x.textAlign = 'left'; x.fillText('×' + a, f.x + q + 5, f.y - q + 6); } }
    // hasar sayıları
    x.textAlign = 'center'; for (let i = this.sayilar.length - 1; i >= 0; i--) { const s = this.sayilar[i]; s.t += ak; if (s.t > 0.62) { this.sayilar.splice(i, 1); continue; } G.ekrana(s.p, _a); if (_a.z > 1) continue; px(_a, f); const k = s.t / 0.62; x.globalAlpha = 1 - k * k; x.font = `600 ${s.k ? 23 : 15}px Chakra`; x.fillStyle = s.k ? '#ffd05e' : '#f6ecda'; x.strokeStyle = 'rgba(0,0,0,.65)'; x.lineWidth = 3; const Y = f.y - 16 - k * 30; x.strokeText(Math.round(s.d), f.x + s.x, Y); x.fillText(Math.round(s.d), f.x + s.x, Y); }
    // uçan yazılar: en yeni yazı yerinde durur, eskiler üst üste binmesin diye yukarı itilir
    const yer = []; for (let i = this.yazilar.length - 1; i >= 0; i--) {
      const s = this.yazilar[i]; s.t += ak; if (s.t > 1.3) { this.yazilar.splice(i, 1); continue; } G.ekrana(s.p, _a); if (_a.z > 1) continue; px(_a, f); const k = s.t / 1.3; x.font = '400 17px Krona'; s.w ??= x.measureText(s.y).width / 2 + 8; const b = Math.min(1, W / 2 / s.w), w = s.w * b, X = clamp(f.x, w, W - w), Y0 = Math.max(24, f.y - 30 - k * 46);
      let Y = Y0; for (let j = 0; j < yer.length; j++) { const q = yer[j]; if (Math.abs(q.X - X) < q.w + w && Math.abs(q.Y - Y) < 22) { Y = q.Y - 22; j = -1; } } if (Y < 24) continue; yer.push({ X, Y, w }); s.o = s.o === undefined ? Y - Y0 : damp(s.o, Y - Y0, 16, dt);
      x.globalAlpha = 1 - k * k; if (b < 1) x.font = `400 ${(17 * b).toFixed(1)}px Krona`; x.fillStyle = s.r; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 4; x.strokeText(s.y, X, Y0 + s.o); x.fillText(s.y, X, Y0 + s.o); } x.globalAlpha = 1;
    if (G.kip !== 'oyun' || o.olu) return; if (G.ayrim) this.ayrimCiz(G.ayrim, x, W, H, f);
    // nişangâh: namlu doğrultusu ile hedef arasında iki halka
    G.ekrana(G.nisan, _a); px(_a, f); const hd = G.nisanHedef; this.isabetT = damp(this.isabetT, 0, 11, dt); this.nr = damp(this.nr || 17, hd ? 12 : 18, 16, dt); const R = this.nr + this.isabetT * 4, renk = hd ? '#ff6f61' : '#f6ecda'; const mx = (G.fare.x * 0.5 + 0.5) * W, my = (0.5 - G.fare.y * 0.5) * H;
    G.ekrana(_b.copy(o.p).lerp(G.nisan, 0.32), _a); const g = px(_a, {}); x.strokeStyle = 'rgba(246,236,218,.38)'; x.lineWidth = 1.5; x.beginPath(); x.arc(g.x, g.y, 6, 0, 7); x.stroke();
    x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 4.5; for (let q = 0; q < 2; q++) { for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 3; x.beginPath(); x.arc(mx, my, R, a - 0.62, a + 0.62); x.stroke(); } x.strokeStyle = renk; x.lineWidth = 2; } x.fillStyle = renk; x.beginPath(); x.arc(mx, my, 2.1, 0, 7); x.fill();
    if (this.isabetT > 0.3) { x.strokeStyle = this.isabetK ? '#ffd05e' : '#fff'; x.globalAlpha = this.isabetT; x.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; x.beginPath(); x.moveTo(mx + Math.cos(a) * (R + 4), my + Math.sin(a) * (R + 4)); x.lineTo(mx + Math.cos(a) * (R + 10), my + Math.sin(a) * (R + 10)); x.stroke(); } x.globalAlpha = 1; }
    if (o.zamanAcik) { x.font = '600 16px Chakra'; x.fillStyle = '#7fdcff'; x.textAlign = 'left'; x.fillText('γ = ' + (1 / G.zaman).toFixed(2).replace('.', ','), mx + 30, my + 5); }
    if (G.silah.kilitle) { x.strokeStyle = 'rgba(255,208,94,.75)'; x.lineWidth = 1.5; x.setLineDash([5, 7]); x.beginPath(); x.arc(mx, my, 0.085 * H, 0, 7); x.stroke(); x.setLineDash([]); }
  }
}
