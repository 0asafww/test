# Durum (3 Aralık, 2. tur)
## Bitti ve test edildi (headless, yazılım GL)
- Şehir tamamen paket parçalarından: yol/kavşak/kaldırım (Street_*), bina (Building_*), zemin (Floor_4x4), prop (Bollard, ACUnit, Planter). Yol ızgarası paket ölçüsünde: kavşak 24.667 m + 10×6 m parça = 84.667 m.
- Aynı P/roadC ızgarası trafik, yaya ve minimap'i sürüyor (görsel ve gezinti verisi tek kaynak).
- Hizmet binaları (hastane, polis, silah, butik, garaj, kulüp, banka) paket binası + tabela + etkileşim noktası.
- Blok bazlı görünürlük (330 m).
## Yapılmadı / sınırlı
- Pakette yalnız 3 hazır bina var (Large/Medium/Small); tekrar eden görünüm. Modüler duvar parçalarından bina montajı yok.
- Bina içleri yok. Sokak lambası, trafik ışığı, palmiye, deniz araçları, ambulans, van hâlâ prosedürel (pakette yok).
- Yeni UI/başlangıç ekranı, A*/GPS rota, 3D minimap, hava durumu, WebGPU, motosiklet, telefon, ilişki sistemi: YAPILMADI.
- Performans ölçümü yok (yalnızca yazılım GL'de 4.3M üçgen/kare görüldü; gerçek GPU/i3 ölçülmedi).

## 2. tur
- Michelle kaldırıldı (uzayan bacak/havada kol); tüm kadınlar Quaternius.
- Performans: yol parçaları ve blok zeminleri kesilebilir hale geldi; uzak binalar 4–6 bin üçgenlik LOD. Yazılım GL'de düşük ayarda 4,3 M -> 0,94 M üçgen (kare hızı ölçülmedi, gerçek donanımda test edilmedi).
- Far konisi küçültüldü (büyük beyaz ışık).
- Hikâye: 13 görev (kurye, yarış, kaçan araç, mağaza savunması, polis dosyası, banka, kaçırılma, konvoy, final). Her görevin kurulumu hatasız çalıştı; görevlerin baştan sona oynanışı test EDİLMEDİ.
- Kayıt anahtarı v2 (eski kayıtlar görev sırası değiştiği için geçersiz).
- 'Kendi kendine zıplama' tekrarlanamadı; bulunamadı, kullanıcıdan hangi durumda olduğu gerekli.

## 3. tur (mobil + performans + telefon)
- Yapıldı: dokunmatik kontroller (dikey/yatay), otomatik düşük kalite; çizim çağrısı ~920 → ~540 (yollar hücre başına birleştirildi, uzak bina LOD blok başına birleştirildi, uzak yollar mesafeyle gizleniyor). Ölçüm yazılım GL'de çağrı/üçgen sayısıdır, gerçek cihaz FPS'i ölçülmedi.
- Yapıldı: iOS tarzı telefon (ArrowUp / TEL butonu): Telefon (tuş takımı, 911/155 polis, 112 ambulans), Mesajlar, Taksi, Görevler, Ayarlar. IncidentManager: çağrı gerçek araç+ekip yollar (polis/ambulans istasyondan yola çıkar, olay yerinde memur/sağlıkçı iner, ambulans can yeniler ve cesetleri alır, taksi bekler).
- Yok: İtfaiye (araç modeli yok), bina içleri, bağımsız polis AI beyni, ilişki sistemi.
