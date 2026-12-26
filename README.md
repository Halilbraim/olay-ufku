# OLAY UFKU

Tarayıcıda çalışan 3B uzay oyunu. Dört sektör boyunca asteroitleri, düşman filolarını ve dört dev düşmanı parçalayıp kart toplar, güçlenir ve sonunda kara deliğin olay ufkunu geçersin.

**Oynamak için:** `OYUNU_BASLAT.bat` dosyasına çift tıkla. Kurulum ve internet gerekmez, oyun tek bir HTML dosyasıdır (`dist/index.html`).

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

## Geliştirme

```powershell
npm install
npm run dev        # http://127.0.0.1:5197
npm run build      # dist/index.html
npm test           # akış, evrimler, ses ve denge testleri (Chrome gerekir)
```

Modelleri değiştirmek için `blender/modeller.py` düzenlenir, sonra:

```powershell
./blender/uret.ps1 -Onizle
npm run modeller
```

## Kullanılanlar

Three.js, Vite, Blender 5.3 (bütün modeller Python ile üretilir), Krona One ve Chakra Petch yazı tipleri (SIL Open Font License). Hazır model, doku, müzik ya da ses dosyası yoktur; hepsi kodla üretilir.
