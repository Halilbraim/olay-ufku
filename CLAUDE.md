# Olay Ufku: geliştirici notları

Kod, yorumlar ve dosya adları Türkçedir. Değişiklikten sonra `npm test`, ardından `npm run build` çalıştır; oyuncu `dist/index.html` dosyasını açar.

## Akış
`src/ana.js` her karede `adim(d)` (oyun) ve `resim(d)` (çizim) çağırır. Ortak durum `src/g.js` içindeki `G` nesnesidir, tarayıcıda `window.OYUN`. `G.kip`: `yukleniyor, baslik, hangar, oyun, seviye, duraklat, gecis, son, oldu`.

| Dosya | İçerik |
|---|---|
| `sahne.js` | Sektör görünümleri (`BOLUMLER`) ve senaryolar. Senaryolar üreteçtir: `yield 2` iki saniye bekler |
| `rota.js` | Uçuş planı (`Plan`, tohumlu), 17 karşılaşma (`KARSI`), 8 yol (`YOLLAR`), yol ayrımı kapıları, anafor |
| `olay.js` | Sürpriz olaylar: konvoy, kuyruklu yıldız, altın göktaşı, Kızıl As |
| `mini.js` | Altı mini boss (`MINI`), sıraları (`miniPlan`), can çubuğu ve ödül (`takip`); Kızıl As da `takip` kullanır |
| `muzik.js` | Sektör müzikleri ve bütün oyunu gezen dört notalık ezgi |
| `uzak.js` | Uzaktaki büyükler: çatlak gezegen ve dört boss'un dövüşten önce ufukta görünmesi; yalnız görüntü |
| `iskelet.js` | Geminin hareketli parçaları (kanat, dümen, fren, türbin, lüle yaprakları); oyuncu ve Kızıl As ortak kullanır |
| `dusman.js` | Kayalar, düşmanlar, engeller |
| `uzuv.js` | Düşmanların oynayan parçaları (pençe, çatal, bilezik, kapak, namlu) ve motor alevleri; yalnız görüntü |
| `dekor.js` | Sektörlerin arka plan hayatı: maden istasyonu, buz vatozları, donanma savaşı, dikilitaş halkası; yalnız görüntü |
| `bosstaban.js`, `boss.js`, `leviathan.js` | Boss tabanı; Öğütücü, Amiral, Göz; Leviathan |
| `fizik.js` | Çarpışma, itme, enkaz, patlama, çekim. `dagit(ad, p, q, s, {...})` modeli parçalarına ayırır |
| `sentez.js`, `sentez.isci.js` | Ses tarifleri (`TARIF`) ve onları açılışta üreten Worker |
| `ses.js` | Çalma, uzaya yerleştirme, müzik. `ses.cal(ad, n, konum)` |
| `silah.js` | Plazma, füze, dron, bıçak, lazer, tekillik, düşman mermileri, eşyalar |
| `yukseltme.js` | Gemiler, kartlar, evrimler, hangar. `Donanim.hesapla()` bütün istatistikleri üretir |
| `goruntu/gok.js` | Kara delik ışın izleme, gezegen, bulutsu |
| `goruntu/hat.js` | HDR, ışıma, mercek, renk |
| `goruntu/efekt.js` | Parçacık, ışın, şerit iz |
| `goruntu/model.js` | Örneklemeli çizim: her kare `cizim.ciz(ad, konum, dönüş, ölçek, fx, ton)` |
| `goruntu/kirik.js` | Kayayı Voronoi hücrelerine, gemiyi bağlı parçalarına böler (açılışta bir kez) |
| `goruntu/uretec.js`, `uretec.isci.js` | Açılışta hesaplanan dokular ve kayalar; iki Worker üretir |
| `goruntu/hazirla.js` | O işleri Worker'lara böler (`PAY`), Worker yoksa ana iş parçacığında yapar; `al(ad)`, `doldur(doku, ad)` |
| `modeller.gen.js` | Üretilmiş dosya, elle düzenlenmez |

## Bilinmesi gerekenler
- Bir sektörün akışı `sahne.js` içindeki `akis`: giriş, ayrım, yol, mini boss, olay, ayrım, yol, mini boss, doruk, boss. Uzunluğu `rota.js` içindeki `BUTCE` belirler.
- Zorluk ayarı: `ORTAM[i].kaya` iki ortam kayası arasındaki süredir (küçülürse zorlaşır), `ARA` karşılaşmaların üstüne binen öbeklerdir. Değiştirince `test/kiyas.mjs` ile eski derlemeye karşı ölç; uçuşlar arası sapma büyüktür, en az 8 uçuş al.
- Seviye: son seviye `SON_SEVIYE` (40). Boss `BOSS_SEVIYE` (4), mini boss ve Kızıl As 1 tam seviye verir; ödül `silah.odul(p, n)` ile o anki seviyenin puanından hesaplanır, sabit sayı değildir. Ödülü artırırsan düşman canını (`zor()`, `bossCan`) da ölçerek ayarla.
- Oyunda hikâye, telsiz ve replik yoktur; oyuncu istemedi, geri ekleme. Ekrana yalnız oynanışı anlatan kısa yazı konur.
- Kayanın rengi sektör rengi × `ton`. Belli bir renk istiyorsan `olay.js` içindeki `tas(r, g, b)` kullan, sektör rengini geri böler.
- `gok.js` içindeki `renk(hex)` bir vektör döndürür (`x, y, z`), `r, g, b` alanları yoktur. Yanlış alan NaN üretir, ekranda beyaz leke olarak görünür.
- Blender'da aynı kalıptan başka renkte gemi: `Model.boya` sözlüğü. `boya` varken aşınmış kenar malzemesi kullanılmaz, yoksa kenarlar boyayı bastırır.
- `G.efekt.guncelle` karenin en sonunda çalışır. O kare açılan bir izin henüz noktası olmayabilir (`z.n === 0`).
- Oynayan parçanın dönme noktası Blender'da `m.mafsal`, `modeller.gen.js` içinde `MAFSAL[ad].p` olur. Düşman parçası ateş saatine (`h.bek`, `h.at`) bakar, ateş zamanını değiştirmez. Gövdesi gizlenen boss parçası `ciz` içinden `false` döndürür, yoksa uzuvları havada kalır.
- `hedef()` adsız açılırsa `ad` alanı `sinek` olur; `tur: 'kontrol'` olan görünmez hedeflerde uzuv çizilmez.
- `dekor.js` uçuş koridorunun (|x| < 30, |y| < 20) dışında durur ve nişangâhın önünden ışın geçirmez. Efektler dünyayla tam hızda kayar; yavaş kayan bir şeyin üstündeki parçacığa `yer(k)` eklenir.
- `ton` çarpanı 1'den küçükse kaya "arka plan" sayılır: kenar ışığı da kısılır. Vurulabilir kayaların tonunu düşürme, okunurluk bozulur.
- Geçici vektörler (`_a`, `_b`, `_c`) modül içinde paylaşılır. Bir işleve parametre verirken klonla.
- Otomatik kalite (`kaliteIzle`) önce ekranın tazeleme süresini ölçer, eşiği ona göre koyar: 60 Hz ekranda 16,7 ms yavaşlık sayılmaz. Düşürmek işe yaramazsa geri döner, kart rahatlayınca kaliteyi geri açar. Chrome bu laptopta Iris Xe'yi seçebilir, hız testi iki kartı da ölçer.
- Ekrandaki yazılar (duyuru, ipucu) oyun saatiyle akar: `sonra(ad, sn, iş)` kullan, `setTimeout` kullanma; yoksa duraklatmada ve kart ekranında akıp gider.
- `h.cik` yolunu bitirip uzaklaşan düşmandır, sayımlara girmez. `h.bagli` bir hedefi taşıyıcısına bağlar, ikisi birbirine çarpmaz. `yan: true` olan boss parçası can çubuğuna girmez.
- Fizik: `h.serbest` olan hedefi motor taşır; `h.kinematik` olanı kendi senaryosu taşır, çarpışmada duvar gibi davranır. Kütle `YOGUN[tur]·r³`.
- `h.firlat` son 4 saniyede savrulmuş cismi işaretler; yalnız bunların çarpışması hasar verir (bilardo).
- `blender/sdf.py` yüzlerin sarımı dışa bakmalı; ters olursa gövde bembeyaz görünür.
- Yeni ses: `sentez.js` içindeki `TARIF`'e ekle, düzeyi üçüncü değerdir (en yüksek 50 ms RMS). `node test/sentez.mjs tablo` ölçer, `wav` dinlemek için dosya yazar.
- Kart ekranı kuralı: bekleyen seviye sayısı kadar açılır. `akis.mjs` bunu denetler.
- GitHub Pages deponun kökünü yayımlar (Settings → Pages: `master`, `/`). Kökteki `index.html` Vite içindir; ham açılırsa `<!--ham-->` parçası `dist/index.html`'e geçirir, Vite o parçayı siler (`vite.config.js`).
- `?sektor=2` adres eki oyunu 3. sektörden başlatır.
- `G.test` bayrakları: `tohum`, `yol`, `olay`, `olumsuz`, `bossaGec`, `kartSec`, `bot`, `sakar`, `elle`, `sessiz`, `yazi`, `mini`, `iz`, `iz2`. `G.test` varken kayıt yazılmaz; `mini` bütün mini boss'ları adı verilene çevirir, `yazi` ise `cek.mjs`'in duyuruları gizlemesini kapatır.
- `sentez.js` içindeki `fm()` iki kanal döndürür, zarfı `Z(fm(...), zarf)` ile verilir; `zarf(cift(...))` tek kanal içindir, karıştırılırsa NaN çıkar.
- Yapay insan sesi, dublaj ve koro kullanılmaz. `plazma`, `dron`, `isabet`, `fuze` ilk sürümün hesabıdır (tarifte dördüncü değer `1`, `ses.js` içinde `ATES` kanalı); değiştirme.
- Kalkanın balonu çizilmez. `Oyuncu.catla(yer, yarıçap)` yalnız kalkan darbe alınca küçük bir cam çatlağı açar; atılırken ve dolarken hiçbir şey görünmez.
- `ciz` çağrısında `fx[3]` (w) eksi verilirse cisim uzak siste kaybolmaz; yalnız `uzak.js` kullanır.
- `uret.ps1 -Onizle` önizleme çizerken takılabiliyor. Tek model için: `blender -b --factory-startup -P blender\modeller.py -- <ad>`, ardından `npm run modeller`.
- Açılış: tam ekran geçişlerinin derlenmesi modeller hazırlanırken sürer. `getProgramParameter` gibi bekleten bir çağrı (ya da erken çizim) bunu sıraya sokar. `compileAsync` öncesi hedef `hat.ana` olmalı, yoksa her malzeme iki kez derlenir.
- `gok.js` içindeki `uSifir` hep 0'dır ama silme: döngü sayısı sabit görünürse Windows'ta tek gölgelendirici 2,8 saniye derlenir.
- `modeller.gen.js` fark kodludur; `paketle.mjs` yazar, `model.js` içindeki `modelAc` okur, ikisi birlikte değişir.
- Gölge geçişi yalnız gemiye yakın örnekleri çizer (`Cizim._golge`, `k.g`). Gölge kutusunu (`isik.shadow.camera`) büyütürsen oradaki sınırı da büyüt.
- `G.tel` telefon ve tablettir: kalite 0,79'dan başlar, son değer `kayit.olcek` içinde saklanır, küçük kayalar `uzakkaya` modeliyle çizilir. Bilgisayarda bu yolların hiçbiri çalışmaz. `G.az` "Düşük" görüntü ayarıdır.

## Testler
- `test/fizik.mjs` momentum, enerji, dönme, soğuma (tarayıcısız)
- `test/sentez.mjs` bütün ses çeşitleri ve tanımsız ses çağrısı (tarayıcısız)
- `test/canli.mjs [adres]` GitHub Pages linkini (ya da verilen adresi) açıp oyunu başlatır (`npm test` içinde değildir)
- `test/acilis.mjs [dosya] [yavaşlatma]` derlenmiş dosyanın açılış profili (`npm test` içinde değildir)
- `test/mobil.mjs [dosya] [sektörler] [yavaşlatma]` telefon benzetiminde açılış ve kare süresi; iki derlemeyi kıyaslamak içindir (`npm test` içinde değildir)
- `test/iscisiz.mjs` Worker engelliyken sesler üretiliyor mu (`npm test` içinde değildir)
- `test/akis.mjs` gerçek fare/klavye ile menüden Yeni Döngü'ye
- `test/evrim.mjs` 5 evrim ve tam donanım, 3 gemi, bosslu ve bosssuz
- `test/rota.mjs` bütün yollar, olaylar ve karşılaşmalar baştan sona; uçuşlar farklı mı (dört tarayıcı açar, `npm test` onu en sona bırakır)
- `test/hatalar.mjs` oynarken bulunmuş hataların geri gelmediği: menüler, yazılar, kalite, enkaz, kanat izi (üç tarayıcı açar)
- `test/telefon.mjs` dört telefon boyunda göstergeler üst üste biniyor mu, düğmeler sığıyor mu; kareleri `test/cikti/tel_*.jpg`
- `test/kiyas.mjs <eski adres|-> [tur] [olumsuz|olumlu]` zorluğu eski derlemeyle karşılaştırır (`npm test` içinde değildir)
- `test/mini.mjs` her mini boss, Kızıl As ve dört boss yenilebiliyor ve seviyesini veriyor mu; seviye 40'ta duruyor mu (beş tarayıcı açar)
- `test/dinle.mjs <oyun|boss|son> <klasör> <sektör> <sn>` oyunun gerçek karışımını WAV olarak kaydeder; `test/olc.mjs <wav>` düzeyini ve bant dağılımını yazar (`npm test` içinde değildir)
- `test/ses.mjs` efekt ve müzik düzeyi, kırpılma
- `test/denge.mjs olumlu 4 0 0.25` sakar botla denge dökümü
- `test/hiz.mjs [yuksek|dusuk] [dosya] [sektörler]` derlenmiş dosyanın kare süresi, iki ekran kartında (`npm test` içinde değildir). İlk ölçülen sektör ısınma yüzünden yavaş çıkar; başka oyun açıkken ölçme
- `node test/cek.mjs is.json` oyun saatini ileri sarıp ekran görüntüsü alır
