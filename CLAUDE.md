# Olay Ufku: geliştirici notları

Kod, yorumlar ve dosya adları Türkçedir. Değişiklikten sonra `npm test`, ardından `npm run build` çalıştır; oyuncu `dist/index.html` dosyasını açar.

## Akış
`src/ana.js` her karede `adim(d)` (oyun) ve `resim(d)` (çizim) çağırır. Ortak durum `src/g.js` içindeki `G` nesnesidir, tarayıcıda `window.OYUN`. `G.kip`: `baslik, hangar, oyun, seviye, duraklat, gecis, son, oldu`.

| Dosya | İçerik |
|---|---|
| `sahne.js` | Sektör görünümleri (`BOLUMLER`) ve senaryolar. Senaryolar üreteçtir: `yield 2` iki saniye bekler |
| `dusman.js` | Kayalar, düşmanlar, engeller |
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
| `modeller.gen.js` | Üretilmiş dosya, elle düzenlenmez |

## Bilinmesi gerekenler
- `G.efekt.guncelle` karenin en sonunda çalışır. O kare açılan bir izin henüz noktası olmayabilir (`z.n === 0`).
- `ton` çarpanı 1'den küçükse kaya "arka plan" sayılır: kenar ışığı da kısılır. Vurulabilir kayaların tonunu düşürme, okunurluk bozulur.
- Geçici vektörler (`_a`, `_b`, `_c`) modül içinde paylaşılır. Bir işleve parametre verirken klonla.
- Otomatik kalite, kare süresi 14,5 ms'yi geçince çözünürlüğü düşürür. Chrome bu laptopta Iris Xe'yi seçebilir, hız testi iki kartı da ölçer.
- Fizik: `h.serbest` olan hedefi motor taşır; `h.kinematik` olanı kendi senaryosu taşır, çarpışmada duvar gibi davranır. Kütle `YOGUN[tur]·r³`.
- `h.firlat` son 4 saniyede savrulmuş cismi işaretler; yalnız bunların çarpışması hasar verir (bilardo).
- `blender/sdf.py` yüzlerin sarımı dışa bakmalı; ters olursa gövde bembeyaz görünür.
- Yeni ses: `sentez.js` içindeki `TARIF`'e ekle, düzeyi üçüncü değerdir (en yüksek 50 ms RMS). `node test/sentez.mjs tablo` ölçer, `wav` dinlemek için dosya yazar.
- Kart ekranı kuralı: bekleyen seviye sayısı kadar açılır. `akis.mjs` bunu denetler.
- GitHub Pages deponun kökünü yayımlar (Settings → Pages: `master`, `/`). Kökteki `index.html` Vite içindir; ham açılırsa `<!--ham-->` parçası `dist/index.html`'e geçirir, Vite o parçayı siler (`vite.config.js`).
- `?sektor=2` adres eki oyunu 3. sektörden başlatır.
- `G.test` bayrakları: `olumsuz`, `bossaGec`, `kartSec`, `bot`, `sakar`, `elle`. `G.test` varken kayıt yazılmaz.

## Testler
- `test/fizik.mjs` momentum, enerji, dönme, soğuma (tarayıcısız)
- `test/sentez.mjs` bütün ses çeşitleri ve tanımsız ses çağrısı (tarayıcısız)
- `test/canli.mjs [adres]` GitHub Pages linkini (ya da verilen adresi) açıp oyunu başlatır (`npm test` içinde değildir)
- `test/acilis.mjs` derlenmiş dosyanın açılış profili (`npm test` içinde değildir)
- `test/iscisiz.mjs` Worker engelliyken sesler üretiliyor mu (`npm test` içinde değildir)
- `test/akis.mjs` gerçek fare/klavye ile menüden Yeni Döngü'ye
- `test/evrim.mjs` 5 evrim ve tam donanım, 3 gemi, bosslu ve bosssuz
- `test/ses.mjs` efekt ve müzik düzeyi, kırpılma
- `test/denge.mjs olumlu 4 0 0.25` sakar botla denge dökümü
- `test/hiz.mjs` derlenmiş dosyanın kare süresi, iki ekran kartında (`npm test` içinde değildir)
- `node test/cek.mjs is.json` oyun saatini ileri sarıp ekran görüntüsü alır
