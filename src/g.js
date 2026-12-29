// Oyunun ortak durumu. Bütün modüller bunu okur.
import { Vector3 } from 'three';

export const G = {
  kip: 'yukleniyor',     // baslik | hangar | oyun | seviye | duraklat | gecis | oldu | son
  rt: 0,                 // gerçek zaman (sn)
  t: 0,                  // dünya zamanı (yavaşlatılabilir)
  dt: 0,
  mesafe: 0,             // dünyada alınan yol; parçacıklar buna göre kayar
  hiz: 60,               // dünya hızı (birim/sn)
  hizHedef: 60,
  zaman: 1,              // zaman ölçeği (1 = normal)
  donma: 0,              // vuruş donması (sn)
  yavas: 0,              // boss ölümü ağır çekimi (sn)
  sektor: 0,
  dongu: 0,              // kaçıncı tur (Yeni Döngü+)
  hedefler: [],          // vurulabilir her şey
  mermiler: [],          // düşman mermileri
  boss: null,
  skor: 0, kombo: 0, komboSure: 0, enKombo: 0,
  hurda: 0, oldurme: 0,
  ist: null,
  sarsinti: 0,
  nisan: new Vector3(0, 0, -120),
  sinir: { x: 15, y0: -7.5, y1: 8 },
  ayar: null, kayit: null,
  hata: [],
  tel: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches, // telefon ya da tablet: daha hafif başlar
  az: false,             // "Düşük" görüntü ayarı: arka plan seyrelir
};
