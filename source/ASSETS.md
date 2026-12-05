# ASSETS.md — varlık, kaynak, lisans

| Varlık | Dosya | Kaynak | Lisans | Durum |
|---|---|---|---|---|
| Şehir: 153 modüler parça (sokak, kavşak, kaldırım, bina, prop) | models/city.glb | Quaternius "Downtown City MegaKit" (Standard, ücretsiz), GitHub yansısı tilakpatell/tilakverse-assets | CC0 (License_Standard.txt, ticari kullanım serbest) | KULLANILIYOR |
| Araçlar (cop, taksi, SUV, 2 sedan, 2 spor) | models/c_*.glb | Quaternius, open-world-3d deposu | CC0 | KULLANILIYOR |
| Karakterler (7 erkek, 5 kadın) | models/m_*.glb, w_*.glb | Quaternius, open-world-3d deposu | CC0 | KULLANILIYOR |
| Ferrari 458 | models/ferrari.glb | three.js örnek modeli (Sketchfab vicent091036) | CC-BY 4.0 (doğrudan doğrulanamadı) | KULLANILIYOR |
| Bina LOD (4–6 bin üçgen) | models/city_lod.glb | city.glb'den türetildi (meshopt sloppy simplify) | CC0 (kaynak aynı) | KULLANILIYOR |

Not: threejsassets "Realistic City" ücretli olduğu için kullanılmadı; yerine Quaternius CC0 paket kullanıldı. "Modular Streets" paketine kabuktan erişilemedi (quaternius.com/itch.io engelli); Downtown City MegaKit'in kendi sokak parçaları kullanıldı.

Michelle (Mixamo) kaldırıldı: bacak/kol bozulması yapıyordu; kadın karakterler Quaternius w_* modelleri.

## Sokak mobilyası (procedural)
Çöp kutusu, bank, hidrant, konteyner, kasa, gazete kutusu, bisiklet askısı, çöp (kutu/kağıt/torba): ücretsiz Quaternius paketinde bulunmadığı için `src/game/streetprops.ts` içinde Lathe/Extrude (bevelli) ile modellendi, blok başına tek mesh olarak birleştirilir. Lisans: proje kodu. Hazır CC0 GLB verilirse değiştirilebilir.
