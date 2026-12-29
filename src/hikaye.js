// HİKÂYE. Çekirdek fikir: kara deliğin dibinde zaman yavaş akar. Kaptan Suna'nın söylediği tek kelime, yukarıdaki Fener'e otuz bir yıldır geliyor.
// Kelime derine indikçe uzar ve her harfte anlamı tersine döner:
//   GEL–  çağrı sanıldı      → bir gezegen, cevap verecek filo için öğütüldü
//   GELM– "gelmelisin" sanıldı → sekiz bin kişilik donanma kuyuya indi, dönmedi
//   GELME uyarıymış           → Deniz'in babası yarısını duyup gitmişti
//   GELMESEYDİN               → kime söylendiği yalnız en dipte anlaşılır
// Yıllar yukarıda geçer: telsizdeki Deniz oyun boyunca yaşlanır, son sektörde onun yerinde artık başkası vardır.
import { G } from './g.js';
import { clamp, lerp, pick } from './yardimci.js';
import { sayiYaz } from './konusma.js';

// á é í ó ú ý harfleri yalnız sentez içindir (vurgulanacak hece); ekrana düz harf yazılır
const DUZ = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ý: 'ı', ő: 'ö', ű: 'ü', Ú: 'U' }, duz = s => s.replace(/[áéíóúýőűÚ]/g, h => DUZ[h]);
export const KISI = {
  deniz: { ad: 'DENİZ', ses: 'deniz' }, kayit: { ad: 'DENİZ, KAYIT', ses: 'deniz', ek: { f0: 158, titrek: 0.022, hiz: 0.86, nefes: 0.2, oyna: 0.85 } }, ada: { ad: 'ADA', ses: 'ada' },
  as: { ad: 'KIZIL AS', ses: 'kerem', tur: 'as' }, kerem: { ad: 'KEREM', ses: 'kerem', tur: 'as' }, amiral: { ad: 'KARA SANCAK', ses: 'amiral', tur: 'as' },
  suna: { ad: 'KAPTAN SUNA', ses: 'suna', temiz: true }, konvoy: { ad: 'KONVOY', ses: 'konvoy' }, tarayici: { ad: 'TARAYICI', ses: 'tarayici' }, kutu: { ad: 'KARA KUTU', ses: 'konvoy', tur: 'kutu' },
};

// ------------------------------------------------------------------ yıllar
// Her sektörün başında ve sonunda Fener'de geçmiş yıl. Aradaki eğri üsteldir: ne kadar derin, o kadar hızlı.
export const YIL = [[0, 1.6], [2, 7.4], [9, 33], [58, 112], [118, 118]], U = 2.2;
export const ACILIS_YAS = 36, KELIME_YAS = 31;
const yilHesap = (s, u) => { const [a, b] = YIL[s]; return a + ((b - a) * (Math.exp(U * clamp(u)) - 1)) / (Math.exp(U) - 1); };
export const yilYaz = y => { const a = Math.floor(y), k = Math.floor((y - a) * 12); return a ? `${a} yıl${k && a < 20 ? ` ${k} ay` : ''}` : k ? `${k} ay` : `${Math.max(1, Math.floor(y * 365))} gün`; };
export const HARF = ['GEL–', 'GELM–', 'GELME', 'GELMES–', 'GELMESEYDİN'];
const ORD = { bir: 'birinci', iki: 'ikinci', üç: 'üçüncü', dört: 'dördüncü', beş: 'beşinci', altı: 'altıncı', yedi: 'yedinci', sekiz: 'sekizinci', dokuz: 'dokuzuncu', on: 'onuncu', yirmi: 'yirminci', otuz: 'otuzuncu', kırk: 'kırkıncı', elli: 'ellinci', altmış: 'altmışıncı', yetmiş: 'yetmişinci', seksen: 'sekseninci', doksan: 'doksanıncı', yüz: 'yüzüncü', bin: 'bininci' };
const sira = n => { const l = sayiYaz(n).split(' '); l[l.length - 1] = ORD[l.at(-1)]; return l.join(' '); };
const YER = ['Demir Kuşak', 'Buz Mezarlığı', 'Yanan Filo', 'Olay Ufku'];

// ------------------------------------------------------------------ sahneler
// u: sektör yolunun hangi noktasında. l: ilk duyuluşu. t: sonraki koşularda bunlardan biri. d: yeni döngüde. Her satır [kişi, söz].
const D = 'deniz', A = 'ada';
const SAHNE = [
  [
    { u: 0.015, l: [[D, 'Fener\'den pilota. Ben Deniz. Aşağı indikçe senin zamanın yavaşlayacak, benimki akıp gidecek.'], [D, 'Acele et demiyorum. Ama acele et.']],
      t: [[[D, 'Fener\'den pilota. Lamba yanıyor, kelime sürüyor. Hadi.']], [[D, () => `Sen ${sira(G.kayit.kosu)} pilotsun. Hepsine aynı şeyi söyledim: Sonuna kadar dinle.`]], [[D, () => `Senden önceki pilot ${YER[G.kayit.sonSektor || 0]} sektöründe kaldı. Buradan bakınca hâlâ orada.`]]],
      d: [[[D, 'Tuhaf. Sanki bu konuşmayı yapmıştık.'], [D, 'Kelimenin sonunu biliyorum: Séydin. Nereden biliyorum?']]] },
    { u: 0.15, l: [[D, 'Bunlar abluka dronları. Aşağı inen herkesi durdurmak için bırakıldılar.']], t: [[[D, 'Dronlar seni düşman sanmıyor. Yolcu sanıyor. Daha kötü.']], [[D, 'Dronları bırakan amiral de bir zamanlar senin gibi iniyordu.']]] },
    { u: 0.33, l: [[D, 'Şu taşlara iyi bak. Burası bir gezegendi.'], [D, 'Annemin çağrısına cevap verecek filoyu kurmak için onu öğüttüler.']], t: [[[D, 'Bu gezegenin adı Umut\'tu. Filonun adı da öyle olacaktı.']], [[D, 'Bir kelimeye cevap vermek için bir dünya harcadılar. Kelime daha bitmemişti.']]] },
    { u: 0.55, l: [[D, 'İleride toz kaldıran şey Öğütücü. Savaş bitti, ona kimse söylemedi.']], t: [[[D, 'Öğütücü hâlâ çalışıyor. Artık kimse maden istemiyor.']]] },
    { u: 0.74, l: [[D, 'Fener\'in duvarında bir çizgi var. Boyumu annem çizmişti. Beş yaş, yüz dokuz santim.'], [D, 'Kelime bitince bir çizgi daha çekeceğim.']], t: [[[D, 'Çocukken bu sesle uyurdum. Duvarın içinden gelen uzun bir E.']], [[D, 'Herkes ninniyle büyür. Ben tek heceyle büyüdüm.']]] },
  ], [
    { u: 0.03, l: [[D, 'Sana birkaç dakika oldu, bana iki yıl. Saçıma ak düştü.'], [D, 'Fener\'de herkes aynı şeyi söylüyor: Gelmelisin. Yeni bir donanma kuruluyor.']],
      t: [[[D, 'Fener\'de iki kış geçti. Sana bir nefes.']], [[D, 'Donanma için gönüllü yazıyorlar. Sıra kapıdan taşmış.']]], d: [[[D, 'Seni rüyamda gördüm pilot. Kırmızı bir gemi arkandan yukarı dönüyordu.']]] },
    { u: 0.33, l: [[D, 'Bu kuyruklu yıldızlar durmuş değil. Buradan bakınca öyle görünüyor.'], [D, 'Annem de öyle. Donmuş bir fotoğraf gibi. Ama konuşuyor.']], t: [[[D, 'Burada düşen hiçbir şey düşmüyor. Yalnız geç kalıyor.']], [[D, 'Işığın bana gelene kadar yorulup kızarıyor. Seni hep gün batımında görüyorum.']]] },
    { u: 0.455, l: [[D, 'Buzların arkasından bir şey geçti. Kuyruklu yıldız değildi.']], t: [[[D, 'Gölgeyi gördün mü? Üstünden geçtiğin buzdan büyüktü.']]] },
    { u: 0.74, l: [[D, 'Dinle. Aşağıda biri annemin sesine cevap veriyor.']], t: [[[D, 'Derinden bir şarkı geliyor. Annemle aynı nota.']]] },
  ], [
    { u: 0.03, l: [[D, 'Annem otuz dört yaşında kaldı. Ben kırk beş oldum.'], [D, 'Kırk yıl "gel" diye dinledik. Meğer "gélme" diyormuş. Babama.']],
      t: [[[D, 'Annemden on bir yaş büyüğüm artık. Ona "kızım" diyesim geliyor.']], [[D, 'Donanma dağıtıldı. Uyarıya koşan filoyu kimse anlatmak istemiyor.']]], d: [[[D, 'Aşağıda annemden başkaları da var pilot. Hepsinin cümlesi yarım.']]] },
    { u: 0.33, l: [[D, 'Şu yanan gemilerde sekiz bin kişi vardı. Hepsi bir kelimenin yarısına geldi.']], t: [[[D, 'Sekiz bin adı Fener\'in duvarına yazdık. Duvar yetmedi.']], [[D, 'Işıkları hâlâ yanıyor. Buradan bakınca o savaş hiç bitmedi.']]] },
    { u: 0.43, l: [[D, 'Sağındaki koca gemi Kara Sancak. Donanmadan bir tek o ateş etmiyor. Seni izliyor.']], t: [[[D, 'Kara Sancak yine yanında. Kimseyi aşağı bırakmamaya yemin etti.']]] },
    { u: 0.74, l: [[D, 'Babam da yarısını duyup çıktı. Kapıda dönüp "akşama gelirim" dedi.']], t: [[[D, 'Babamın çay bardağı masada kalmıştı. Yıllarca kaldırmadım.']]] },
  ], [
    { u: 0.03, l: [[A, 'Pilot, duyuyor musun? Ben Ada. Deniz\'i hiç tanımadım, lambasını ben yakıyorum.'], [A, 'Burada seni anlatan bir masal var. Hâlâ düşüyormuşsun.']],
      t: [[[A, 'Pilot, ben Ada. Fener\'in boyası döküldü ama lamba sağlam.']], [[A, 'Merhaba pilot. Dedem çocukken senin indiğini görmüş.']]], d: [[[A, 'Masalın sonu değişmiş pilot. Bu sefer geri dönüyormuşsun.']]] },
    { u: 0.17, l: [[A, 'Kelime bitmemiş. Kaptan yalnız nefes almış. Yeni harf: S.']], t: [[[A, 'S harfi yirmi beş yıl sürdü. Rüzgâr sanıp kaydetmemişler.']]] },
    { u: 0.34, l: [[A, 'Çevrende asılı duran gemilere bak. Senden öncekiler. Buradan bakınca hepsi hâlâ düşüyor.']], t: [[[A, 'Çocuklar gemini gösterip dilek tutuyor. Kayan yıldız sanıyorlar.']]] },
    { u: 0.47, l: [[A, 'Karanlıkta bir ışık açıldı. Yıldız sanma pilot. Göz seni gördü.']], t: [[[A, 'Göz yine açıldı. Kırpmadan bakıyor.']]] },
    { u: 0.74, l: [[A, 'Duvarda iki boy çizgisi var. Birinde "Deniz, beş yaş" yazıyor. Öbüründe "Kelime bitti".'], [A, 'İkisini de silmedik.']], t: [[[A, 'Deniz\'in defterini buldum. Son sayfada tek satır var: "Sonuna kadar dinleyin."']]] },
  ],
];
const OLAY = {
  orta0: { l: [[D, 'İçinde kimse yok pilot. Yalnız emir var.']] }, orta1: { l: [[D, 'Kýzgın değil o. Sesi elinden alacağını sanıyor.']] },
  boss0: { l: [[D, 'Öğütücü uyandı. Son emri hâlâ geçerli: Malzeme topla.']] }, son0: { l: [[D, 'Durdu. Otuz yıldır kimsenin binmediği gemiler için taş kırıyordu.']], t: [[[D, 'Sustu. Bu kadar sessizliği en son çocukken duydum.']]] },
  boss1: { l: [[D, 'Leviathan. Yavaşlamış sesi kendi türünden sanmış. Otuz yıldır karşılık bekliyor.']] }, son1: { l: [[D, 'Şarkısı kesildi. Keşke başka yolu olsaydı.']], t: [[[D, 'Gitti. Son notası annemin sesine karıştı.']]] },
  boss2: { l: [['amiral', 'Dur. Buradan öteye kimse géçmeyecek.']] }, orta2: { l: [['amiral', 'Sekiz bin kişiyi yarım bir kelimeye götürdüm. Seni de verémem.']], t: [[['amiral', 'Her gün onların adını okuyorum. Senin adını eklétme bana.']]] }, faz2: { l: [['amiral', 'Geri dön çocuk. Bu bir iyilik.']] }, son2: { l: [['amiral', 'Geç öyleyse. Ama bu sefer sonuna kadar dinle.']] },
  boss3: { l: [[A, 'O, İlk Işık\'ın gözcüsü. Tek görevi sinyali gözden kaçýrmamak.'], [A, 'Göz baktığı sürece kelime ilerlémiyor. Onu kapatman gerek.']] }, son3: { l: [[A, 'Gözünü kapattın. Ses yeniden akıyor.']] },
  gecis0: { l: [[D, 'Pilot, bir harf daha geldi. M.']] }, gecis1: { l: [[D, 'Kelime bitti pilot. Gélme.'], [D, 'Annem bizi çağýrmıyormuş.']] },
  gecis2: { l: [[D, 'Altmış dokuz yaşındayım pilot. Lambaya çıkan merdiven uzadı.'], [D, 'Nöbeti çocuklara bırakıyorum. Gemine bir kayıt koydum, annemi bulunca dinlet.'], [D, 'Bir de ona de ki-']], ek: { f0: 164, titrek: 0.018, hiz: 0.9, nefes: 0.17 } },
  kutu: { l: [[() => bekci(), 'Kara kutu sinyali. Al onu pilot, birinin yarım kalmış sesi.']] },
  // Kızıl As: Deniz'in babası. Onun için bir saat bile geçmedi.
  asIlk: { l: [['as', 'Yolumdan çekil. Aşağıdan biri bana sesleniyor.']], t: [[['as', 'Çekil önümden. Karım aşağıda, beni çağırıyor.']]] }, asKac: { l: [['as', 'Vaktim yok. Akşama evde olmam lazım.']] }, asSure: { l: [['as', 'Seninle uğráşamam. Karım bekliyor.']] }, asDustu: { l: [['as', 'Kapsül çalışıyor. Akşama yetişirim.']] },
  asTani: { l: [[D, 'Dur. Bu sesi tanıyorum. Bana masal okurdu.'], [D, 'O benim babam. Çıktığında beş yaşındaydım. Onun için daha bir saat geçmiş.']], t: [[[D, 'Babam yine duymadı beni. Onun saatinde ben daha uyuyorum.']]] },
  asDon: { l: [['as', 'Yine sen. Anlámıyor musun? Beni çağırıyor.']] }, asYedek: { l: [['as', 'Yedek gemim de var. Çekil, beni çağırıyor diyorum sana.']] },
  asKonus2: { l: [[D, 'Baba, benim. Deniz.'], ['kerem', 'Deniz beş yaşında. Uyuyor şimdi.'], [D, () => `${bas(sayiYaz(yas()))} yaşındayım baba. Kelime "gel" değilmiş. Gélme diyormuş.`]] },
  asKonus3: { l: [[A, 'Kerem Bey, Deniz size bir kayıt bırakmış. Açıyorum.'], ['kayit', 'Baba, altmış dokuz yaşıma kadar seni bekledim. Kýzmadım. Işığı da hiç söndűrmedim.']] },
  asSon2: { l: [['kerem', 'Onu evde yalnız mı bıraktım?'], ['kerem', 'Yukarı dönüyorum. Işık açık mı Deniz?'], [D, 'Hep açıktı baba.']] }, asSon3: { l: [['kerem', 'Onu evde yalnız mı bıraktım?'], ['kerem', 'Yukarı dönüyorum. Işık açık mı?'], [A, 'Hep açık efendim. Nöbet bende.']] },
  // konvoy: yirmi yıl önce yola çıkmış, onlar için üç gün
  konvoy: { l: [['konvoy', 'Burada kimse var mı? Sürü peşimizde, bizi koru!']] }, konvoyKayip: { l: [['konvoy', 'Birini kaybettik!']], t: [[['konvoy', 'Motor gitti, düşüyoruz!']]] },
  konvoyTam: { l: [['konvoy', 'Üçümüz de sağız pilot. Üç gün önce yola çıkmıştık. Hangi yıldayız?'], [() => bekci(), () => `Siz çıkalı ${sayiYaz(18 + G.hikaye.yil)} yıl oldu.`], ['konvoy', 'Evde bizi kim bekliyorsa artık.']] }, konvoyAz: { l: [['konvoy', 'Kayıp verdik ama buradayız. Hangi yıldayız?'], [() => bekci(), () => `Siz çıkalı ${sayiYaz(18 + G.hikaye.yil)} yıl oldu.`]] }, konvoyYok: { l: [[() => bekci(), 'Adlarını yazdım pilot. Únutulmayacaklar.']] },
  kuyruklu: { l: [[() => bekci(), 'Bu kuyruklu yıldız ben doğmadan yola çıkmış. Sana daha yeni yetişiyor.']] },
  altin: { l: [['tarayici', 'Yoğun altın okunuyor. Kaçıyor, elini çabuk tut.']] }, altinKac: { l: [['tarayici', 'Kaçtı. Bir dahaki sefere.']] },
};
const bas = s => s[0].toLocaleUpperCase('tr') + s.slice(1), bekci = () => (G.sektor > 2 ? A : D);
export const yas = () => Math.floor(ACILIS_YAS + G.hikaye.yil);
// Deniz'in sesi yıllarla kalınlaşır, titrer, ağırlaşır
const yasSes = () => { const k = clamp(G.hikaye.yil / 33); return { f0: lerp(192, 164, k), titrek: 0.018 * k * k, hiz: lerp(1.03, 0.9, k), nefes: lerp(0.09, 0.17, k) }; };

export const ACILIS = [
  { t: 0.8, sn: 4.4, y: 'Annem otuz bir yıldır tek bir kelime söylüyor.' }, { t: 5.6, sn: 2.4, y: 'Daha bitírmedi.' }, { t: 9.0, sn: 5.0, y: 'Söze başladığında ben beş yaşındaydım. Şimdi otuz altı yaşındayım.' }, { t: 14.8, sn: 4.2, y: 'Bunca yılda yalnız üç harf duyduk.', harf: 0 }, { t: 19.8, sn: 4.4, y: 'Bütün dünya onu "gel" diye anladı.' }, { t: 25.0, sn: 4.6, y: 'Git pilot. Kelimenin sonunu dinle.' },
];
// Son sahne. h: kelime o harfe kadar yazılır. kim yoksa anlatı (sessiz yazı).
export const SON = [
  { t: 1.2, sn: 5.0, kim: 'ada', y: 'Telsiz buradan öteye géçmez pilot. Kaptana selam söyle.' },
  { t: 17.0, sn: 5.0, kim: 'suna', y: 'Gélmeseydin, sesim hiç bítmeyecekti.' },
  { t: 22.8, sn: 7.6, kim: 'suna', y: 'Buradan bakınca yukarısı çok hızlı pilot. Sen doğdun, büyüdün, geldin. Ben daha ilk kelimemdeydim.' },
  { t: 31.6, sn: 3.0, kim: 'suna', y: 'Deniz uyudu mu?' },
  { t: 35.6, sn: 6.6, kim: 'kayit', y: 'Uyudum anne. Büyüdüm, yaşlandım. Sesin hep odadaydı.' },
  { t: 43.4, sn: 3.2, kim: 'suna', y: 'Büyümüşsün.' },
  { t: 49.6, sn: 4.2, y: 'Kelime yüz kırk dokuz yıl sürdü.', kara: 1 }, { t: 54.6, sn: 5.4, kim: 'ada', kara: 1, y: 'Fener kaydı. Bugün kırmızı bir gemi indi. Pilotu akşam yemeğine geç kaldığını söyledi.' }, { t: 61.4, sn: 4.2, kim: 'ada', kara: 1, y: 'Géç kalmadığını söyledim.' },
];

// ------------------------------------------------------------------ yarım kalanlar
// Kara kutulardaki sesler cümlenin ortasında kesilmiştir ve kötü bir şey söyler gibidir. Sektörün boss'u yenilince cümle tamamlanır: anlamı tersine döner.
const K = (s, kim, ses, y, t) => ({ s, kim, ses, y, t });
export const KUTU = [
  K(0, 'Servis pilotu', 'kerem', 'Bu gezegende kimse kalma', 'sın diye son servisi iki kez yaptık.'), K(0, 'Okul gemisi, öğretmen', 'suna', 'Çocuklar uyanma', 'dan vardık. Hiç korkmadılar.'), K(0, 'Vinç operatörü', 'konvoy', 'Hepsi benim yüzüm', 'den gülüyordu. Vinçle dans etmiştim.'), K(0, 'Haritacı', 'deniz', 'Yanlış yola sap', 'tık, iyi ki sapmışız. Burada gün doğuyor.'), K(0, 'Madenci', 'amiral', 'Sana hiçbir şey getireme', 'dim sanma. Cebimde eski evimizin taşı var.'),
  K(1, 'Buz gemisi, makinist', 'konvoy', 'Motoru kapat', 'tım ki şarkısını duyayım. Ne güzelmiş.'), K(1, 'Yolcu, dokuz yaşında', 'cocuk', 'Korkuyorum', ' demiştim ya, geçti. Yıldızlar çok yakın.'), K(1, 'Nakliye kaptanı', 'kerem', 'Kızıma bir şey söyleme', 'm lazım: Hediyesi dolabın üstünde.'), K(1, 'Yedek pilot', 'ada', 'Seni hiç sevme', 'diğim bir gün olmadı.'), K(1, 'Gemi doktoru', 'suna', 'Hastayı kurtarama', 'yız dediler. Şimdi karşımda çorba içiyor.'),
  K(2, 'Topçu eri', 'konvoy', 'Son mermiyi de at', 'madım. Karşı gemiden biri el sallıyordu.'), K(2, 'Telsiz subayı', 'kerem', 'Beni artık bekleme', 'ne gerek yok. Kapıdayım, aç.'), K(2, 'Aşçı', 'amiral', 'Gemide yiyecek kalma', 'sın dedim, herkese son kez ziyafet çektim.'), K(2, 'Güverte tayfası', 'ada', 'Bize kimse yardım et', 'mez sanıyorduk. Düşman gemisi ip attı.'), K(2, 'Küçük kardeş', 'deniz', 'Ağabeyimi affetme', 'm bir dakika sürdü. Keşke önce arasaydım.'),
  K(3, 'Adı bilinmeyen pilot', 'konvoy', 'Buradan geri dön', 'mek istemiyorum. Manzara inanılmaz.'), K(3, 'Fener\'in ilk bekçisi', 'amiral', 'Lambayı söndür', 'meyin. Birileri hâlâ yolda.'), K(3, 'Deniz, altı yaşında', 'cocuk', 'Annem artık gelme', 'z diyorlar. Duymuyorlar mı? Konuşuyor işte.'), K(3, 'Kerem', 'kerem', 'Deniz\'e söyle, akşama yetişeme', 'zsem ışığı açık bıraksın.'), K(3, 'Kaptan Suna', 'suna', 'Seni bırakıp gitme', 'k yok. Bir kelime uzağındayım.'),
];

// ------------------------------------------------------------------ telsiz
// Sözler kuyruğa girer; aynı anda tek kişi konuşur. onc 2: hemen (boss, As). onc 1: hikâye. onc 0: süs. Bekleyen söz bayatlarsa düşer.
export class Hikaye {
  constructor() { this.kuyruk = []; this.sim = null; this.ara = 0; this.yil = 0; this.bu = []; this.g = new Set(); this.zam = []; }
  get acik() { return !G.test || G.test.hikaye; } // denge ve hız ölçümleri konuşmasız koşar
  basla() { const k = G.kayit; this.sus(); this.bu = []; k.duyuldu ||= {}; k.kutu ||= {}; this.yil = 0; }
  sektor(i) { this.g.clear(); this.zam = []; this.s = i; this.kutuN = 0; }
  sus() { this.kuyruk = []; this.sim = null; this.ara = 0.4; this.zam = []; G.ses?.konusSus?.(); G.ui?.telsizKapat?.(); }
  // sahneyi seçer: ilk kez tam hâli, sonra çeşitleri; yeni döngüde Fener hatırlamaya başlar
  _satir(ad, S) { const k = (G.kayit.duyuldu ||= {}), n = k[ad] || 0; k[ad] = n + 1; const h = S.d && G.dongu ? S.d : null; if (h) return pick(h); if (!n || !S.t) return S.l; return n % (S.t.length + 1) === 0 ? S.l : S.t[(n - 1) % (S.t.length + 1)] || S.l; }
  soyle(kim, y, { onc = 1, omur = 26, ek, ad, ses, goz, bekle } = {}) { // bekle: sıranın başına geçer ama konuşanın sözünü kesmez
    if (typeof kim === 'function') kim = kim(); if (typeof y === 'function') y = y(); const P = KISI[kim], s = { kim, ad: ad || P.ad, tur: P.tur || '', ses: ses || P.ses, soz: y, y: goz || duz(y).replace(/-$/, '–'), ek: { ...(kim === D ? yasSes() : null), ...P.ek, ...ek }, onc, omur }; if (G.test?.iz2) G.test.iz2.push(s.ad + ': ' + s.y);
    s.hazir = G.ses.konusUret?.(s.soz, s.ses, s.ek, !P.temiz); let i = this.kuyruk.length; while (i > 0 && this.kuyruk[i - 1].onc < onc) i--; this.kuyruk.splice(i, 0, s); if (!bekle && this.sim && this.sim.onc < onc) this.kes(); return s;
  }
  kes() { G.ses.konusSus?.(); this.sim = null; this.ara = 0.12; }
  olay(ad, o = {}) { const S = OLAY[ad]; if (!S || !this.acik) return; for (const [kim, y] of this._satir(ad, S)) this.soyle(kim, y, { onc: 2, ek: S.ek, bekle: 1, ...o }); } // olay sözü sıranın başına geçer ama konuşanı kesmez
  sonra(sn, f) { this.zam.push({ t: sn, f }); }
  guncelle(d) {
    const kip = G.kip; if (kip === 'seviye' || kip === 'duraklat') return; const ucus = kip === 'oyun' || kip === 'gecis';
    if (kip === 'oyun') { const Y = G.yonetmen, u = Y.asama === 'yol' ? (G.ilerleme || 0) * 0.88 : 0.88 + 0.12 * (G.boss ? 1 - G.boss.hp / G.boss.mhp : Y.asama === 'bossOnce' ? 0 : 1); this.yil = Math.max(this.yil, yilHesap(G.sektor, u)); if (Y.asama === 'yol' && this.acik && !G.oyuncu.olu) SAHNE[G.sektor].forEach((S, i) => { if (this.g.has(i) || G.ilerleme < S.u || Y.t < 1.2) return; this.g.add(i); for (const [kim, y] of this._satir(G.sektor + '.' + i, S)) this.soyle(kim, y); }); }
    if (!ucus) return; for (let i = this.zam.length - 1; i >= 0; i--) if ((this.zam[i].t -= d) <= 0) this.zam.splice(i, 1)[0].f();
    if (G.oyuncu.olu && this.sim) this.sus(); const s = this.sim; if (s) { if ((s.kalan -= d) <= 0) { this.sim = null; this.ara = 0.38; } return; }
    this.ara -= d; for (let i = this.kuyruk.length - 1; i >= 0; i--) { const q = this.kuyruk[i]; if ((q.omur -= d) <= 0) this.kuyruk.splice(i, 1); } const q = this.kuyruk[0]; if (!q || this.ara > 0) return;
    if (q.hazir && !q.hazir.x && !q.hazir.yok && (q.bekledi = (q.bekledi || 0) + d) < 0.9) return; this.kuyruk.shift(); this.sim = q; const sn = q.hazir?.x ? G.ses.konusCal(q.hazir) : 0; q.kalan = Math.max(sn + 0.35, 1.1 + q.y.length * 0.046); G.ui.telsiz(q.ad, q.y, q.tur, q.kalan, !!sn);
  }
  // kara kutu: bulunmamış olanlar önce gelir
  kutuSec() { const k = (G.kayit.kutu ||= {}), l = KUTU.map((_, i) => i).filter(i => KUTU[i].s === G.sektor && !this.bu.includes(i)), y = l.filter(i => !k[i]); return pick(y.length ? y : l); }
  kutuAl(i) { const Q = KUTU[i], k = (G.kayit.kutu ||= {}); if (!k[i]) k[i] = 1; this.bu.push(i); G.kaydet(); if (this.acik) this.soyle('kutu', Q.y + '-', { onc: 2, ses: Q.ses, bekle: 1 }); }
  tamamla(s) { const k = (G.kayit.kutu ||= {}), l = this.bu.filter(i => KUTU[i].s === s); for (const i of KUTU.keys()) if (KUTU[i].s === s && k[i] === 1) k[i] = 2; G.kaydet(); return l; }
}

