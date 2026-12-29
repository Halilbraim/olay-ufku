# OLAY UFKU

Tarayıcıda çalışan 3B uzay oyunu. Dört sektör boyunca asteroitleri, düşman filolarını ve dört dev düşmanı parçalayıp kart toplar, güçlenir ve sonunda kara deliğin olay ufkunu geçersin.

![Leviathan üstüne geliyor](belge/leviathan.jpg)

**Hemen oyna:** https://halilbraim.github.io/olay-ufku/

**İnternetsiz oynamak için:** projeyi indir, `OYUNU_BASLAT.bat` dosyasına çift tıkla (ya da `dist/index.html` dosyasını tarayıcıda aç). Kurulum gerekmez, oyun tek bir HTML dosyasıdır.

| | |
|---|---|
| ![Başlık ekranı](belge/baslik.jpg) | ![Öğütücü](belge/ogutucu.jpg) |
| ![Kırılan asteroitler](belge/kirilma.jpg) | ![Mini boss: Keskin Göz](belge/keskingoz.jpg) |
| ![Kara Sancak](belge/karasancak.jpg) | ![Tekillik bombası](belge/tekillik.jpg) |

## Nasıl oynanır

Göktaşlarını ve düşmanları parçala, çıkan kristalleri topla, her seviyede üç karttan birini seç. Son seviye 40: dört boss dörder, mini boss'lar birer tam seviye kazandırır.

- **Yol ayrımı.** Her sektörde iki kez karşına kapılar çıkar: hangisinin içinden uçarsan o yola girersin. Sekiz yol var, her birinin tehlikesi ve ödülü başka.
- **Mini boss'lar.** Her sektörde iki tane: Dev Kaya, İkiz Avcılar, Mayın Anası, Demir Kale, Keskin Göz ve Kovan. Sıraları her uçuşta değişir. Kızıl As ayrıca iki kez karşına çıkar.
- **Sürprizler.** Korunmayı bekleyen konvoy, buz kuyruklu yıldızı ve altın göktaşı.

## Kontroller

| Tuş | İş |
|---|---|
| W A S D | Hareket |
| Fare, sol tık | Nişan ve ateş |
| Sağ tık (basılı tut, bırak) | Füze kilidi: nişanı hedeflerin üstünden geçir, bırakınca hepsi fırlar |
| Boşluk | Atılma, kısa süre hasar almazsın |
| Shift | Zamanı bük |
| E | Tekillik bombası (göstergesi dolunca) |
| 1, 2, 3 ve R | Kart seç, kartları yenile |
| Esc | Duraklat |

Oyun kolu ve dokunmatik ekran da desteklenir. Ayarlarda yalnız fareyle oynama ve kendiliğinden ateş seçenekleri var.

## Arkasındaki matematik

Hazır model, doku, müzik ya da ses dosyası yoktur; hepsi kodla üretilir.

- **Kara delik.** Her pikselde ışığın Schwarzschild uzayındaki yolu adım adım izlenir: `a = -1,5·h²·r/|r|⁵`. Diskin üstte ve altta görünmesi, Einstein halkası ve gölge bu denklemden çıkar.
- **Çarpışma.** Normal itme `j = -(1+e)·vₙ / (1/m₁ + 1/m₂)`, teğette Coulomb sürtünmesi. Çizgisel ve açısal momentum korunur; `test/fizik.mjs` bunu 10 bin rasgele çarpışmada ölçer (sapma 10⁻¹⁵).
- **Kırılma.** Asteroitler Voronoi hücrelerine, gemiler gerçek parçalarına ayrılır. Her parça bütünün o noktadaki hızını taşır: `v + ω × r`. Kor hâlindeki kırık yüzeyler `dT/dt = -k·T⁴` ile soğur.
- **Leviathan.** Halkaları yaylarla bağlıdır; bu, ayrık dalga denklemidir. Bir yerine vurunca sarsıntı gövde boyunca iki yana yayılır.
- **Ses.** 182 ses örnek örnek hesaplanır: metal ve buz sönen öz titreşimlerin toplamı, döküntü Poisson dağılımlı tanecikler, kükreme üç biçimlendiricili bir gırtlak modeli, yanından geçen mermi Doppler kaymasıdır.

## Geliştirme

```powershell
npm install
npm run dev        # http://127.0.0.1:5197
npm run build      # dist/index.html
npm test           # fizik, ses, mini boss, akış, evrim, dokunma, denge ve rota testleri (Chrome gerekir)
```

Modeller Blender 5.3 içinde Python ile üretilir (`blender/*.py`). Değiştirdikten sonra:

```powershell
./blender/uret.ps1 -Onizle
npm run modeller
```

Klasörler: `src/` oyun, `src/goruntu/` görüntü hattı, `blender/` model üreteçleri, `test/` denetimler, `dist/` derlenmiş oyun.

## Kullanılanlar

Three.js, Vite, Blender. Yazı tipleri Krona One ve Chakra Petch. Lisans metinleri `lisanslar/` klasöründe.
