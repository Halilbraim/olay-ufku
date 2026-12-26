# Olay Ufku: geliştirici notları

Kod, yorumlar ve dosya adları Türkçedir. Değişiklikten sonra `npm test`, ardından `npm run build` çalıştır; oyuncu `dist/index.html` dosyasını açar.

## Akış
`src/ana.js` her karede `adim(d)` (oyun) ve `resim(d)` (çizim) çağırır. Ortak durum `src/g.js` içindeki `G` nesnesidir, tarayıcıda `window.OYUN`. `G.kip`: `baslik, hangar, oyun, seviye, duraklat, gecis, son, oldu`.

| Dosya | İçerik |
|---|---|
| `sahne.js` | Sektör görünümleri (`BOLUMLER`) ve senaryolar. Senaryolar üreteçtir: `yield 2` iki saniye bekler |
| `dusman.js`, `boss.js` | Hedef türleri ve dört boss |
| `silah.js` | Plazma, füze, dron, bıçak, lazer, tekillik, düşman mermileri, eşyalar |
| `yukseltme.js` | Gemiler, kartlar, evrimler, hangar. `Donanim.hesapla()` bütün istatistikleri üretir |
| `goruntu/gok.js` | Kara delik ışın izleme, gezegen, bulutsu |
| `goruntu/hat.js` | HDR, ışıma, mercek, renk |
| `goruntu/efekt.js` | Parçacık, ışın, şerit iz |
| `goruntu/model.js` | Örneklemeli çizim: her kare `cizim.ciz(ad, konum, dönüş, ölçek, fx, ton)` |
| `modeller.gen.js` | Üretilmiş dosya, elle düzenlenmez |

## Bilinmesi gerekenler
- `G.efekt.guncelle` karenin en sonunda çalışır. O kare açılan bir izin henüz noktası olmayabilir (`z.n === 0`).
- `ton` çarpanı 1'den küçükse kaya "arka plan" sayılır: kenar ışığı da kısılır. Vurulabilir kayaların tonunu düşürme, okunurluk bozulur.
- Geçici vektörler (`_a`, `_b`, `_c`) modül içinde paylaşılır. Bir işleve parametre verirken klonla.
- Otomatik kalite, kare süresi 14,5 ms'yi geçince çözünürlüğü düşürür. Chrome bu laptopta Iris Xe'yi seçebilir, hız testi iki kartı da ölçer.
- `?sektor=2` adres eki oyunu 3. sektörden başlatır.
- `G.test` bayrakları: `olumsuz`, `bossaGec`, `kartSec`, `bot`, `sakar`, `elle`. `G.test` varken kayıt yazılmaz.

## Testler
- `test/akis.mjs` gerçek fare/klavye ile menüden Yeni Döngü'ye
- `test/evrim.mjs` 5 evrim ve tam donanım, 3 gemi, bosslu ve bosssuz
- `test/ses.mjs` efekt ve müzik düzeyi, kırpılma
- `test/denge.mjs olumlu 4 0 0.25` sakar botla denge dökümü
- `test/hiz.mjs` derlenmiş dosyanın kare süresi, iki ekran kartında (`npm test` içinde değildir)
- `node test/cek.mjs is.json` oyun saatini ileri sarıp ekran görüntüsü alır
