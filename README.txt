MAPROAM PWA 0.3.1 BETA — Haluk Balı / HB51
=========================================

Windows'ta test
---------------
1. Arşivi eski 0.2 sürümünün üzerine değil, yeni bir MapRoam_PWA_0.3.1_Beta
   klasörüne çıkartın.
2. PowerShell'de o klasöre geçin. Örneğin:
   cd "C:\Users\Administrator\Desktop\D\MapRoam_PWA_0.3.1_Beta"
   python -m http.server 8000
3. Chrome/Edge'de http://localhost:8000 adresini açın.
   Eski sunucu açıksa Ctrl+C ile durdurun. Eski arayüz görünüyorsa
   Ctrl+F5 ile yeniden yükleyin. Site verilerini silmek eski kayıtları
   silebilir; önce dışa aktarın. Farklı port farklı tarayıcı depolamasıdır.
4. Konum isteğine izin verin. İlk konumda harita bir kez yakınlaşır.
   Kullanıcı haritayı hareket ettirirse otomatik yakınlaşma durur.
   Araçlar > Konum yalnızca istendiğinde tekrar yakınlaştırır.
5. Araçlar > KML ile test-data/15_points.kml dosyasını açın.
   KML paneli 15 nokta, 1 çizgi, 1 alan göstermelidir.
   Ardından 15_points.kmz dosyasını ekleyin. 2 dosya ve toplam
   30 nokta, 2 çizgi, 2 alan görülmelidir. Dosyalar aynı geometriyi
   içerdiği için haritada üst üste görünür; katman kutusundan aç/kapat.
6. Aplikasyon: Coğrafi ya da projeksiyon koordinatını gir, Git.
   G001 vb. hedef, GPS mesafe ve azimut, Kaydet/Sil.
7. Alım: güncel GPS varsa onu, yoksa haritada seçilen noktayı
   ALIM-001 vb. kaydeder. Alım CSV/KML ile dışarı çıkartın.
8. Çiz: Nokta modunda art arda numaralı noktalar; çizgi/alan modunda
   numaralı köşeler, Geri al, Kaydet. Kayıtlı objeye dokunarak
   yeniden adlandırma, silme, yaklaşma, CSV/KML dışa aktarma.
9. Dönüşüm: Ondalık-DMS, DMS-ondalık, CRS/DOM, Kartezyen XYZ.
   Projected input convention X=Northing, Y=Easting; ECEF X/Y/Z
   is Cartesian. Cross-DOM uses separate source and target DOMs.
   Default ED50 parameters are approximate, WGS84/ITRF/TUREF
   follow Android's simplified common-frame model (no epoch propagation).
10. Bölge: UTM, 6° DOM, global 3° ve Türkiye yaklaşık bölge DOM.
11. Yükseklik: localhost testinde Open-Meteo DEM sorgulanır.
    H = h - N yalnızca gerçek N değeri bulunursa mümkündür.
    Android height_tools.py N için None döndürüyor ve EGM2008/RGM
    grid dosyası verilmedi; PWA sahte N veya H üretmez.
    Konum kalitesi ekranı sadece tarayıcının bildirdiği değerleri
    kullanır. Telefon konumu profesyonel aplikasyon doğruluğu değildir.
12. Dil: varsayılan EN; Araçlar > Language ile TR/EN değiştir.
    Araçlar ve çizim düğmeleri yatay kaydırılır.

PWA / iPhone
-------------
Gerçek telefonda konum için HTTPS gereklidir. Safari üzerinden yayın
adresini açın, Paylaş > Ana Ekrana Ekle. Uygulama arayüzü ve kodu
service worker tarafından önbelleğe alınır; harita karoları çevrimdışı
paketlenmez. İlk açılışta ağ gerekir. iPhone arka planda konum
güncellemelerini durdurabilir. 250 ms durum yenilemesi gerçek sensörün
250 ms'de bir yeni çözüm verdiği anlamına gelmez. İşletim sistemi izin
ve tarayıcı davranışı belirleyicidir.

KML/KMZ notları
---------------
Nokta, çizgi, dış/iç halkalı poligon, MultiGeometry, gx:Track,
gx:MultiTrack, UTF-8 ve UTF-16 desteklenir. KMZ ZIP imzasından
tanınır; uzantısı yanlış olsa da okunur. KMZ'deki gömülü KML belgeleri
okunur, dış NetworkLink bağlantıları, 3B modeller ve GroundOverlay
görüntüleri açılmaz. Sabit nokta sayısı sınırı yoktur; yine de
XML/ZIP bellek içi işlenir ve özellikle büyük dosyalarda iPhone
RAM ve tarayıcı limitleri geçerlidir. Sınırsız MB garantisi yoktur.
KML katmanları oturumluk; alım/çizim/hedef kayıtları localStorage
tarayıcı alanında kalıcıdır. Site verisi silinirse bunlar da silinir.
Dışa aktarma iPhone'da mümkünse Paylaş/Dosyalar, masaüstünde indirmedir.

Harita, DEM, yayın ve reklam
---------------------------
Leaflet 1.6.0 ve JSZip yerel paketli; üçüncü taraf CDN'den kod
indirilmesine gerek yok. OSM/OpenTopoMap karoları çevrimiçi
sağlayıcılardan alınır; yoğun veya ticari kullanım öncesinde
sağlayıcı politikaları/kapasitesi doğrulanmalıdır.
Yerel beta (localhost/127.0.0.1) Android'deki Esri World Imagery
servisini otomatik tanımlar. Üst sağ harita butonuna art arda
basınca OSM → TOPO → UYDU döngüsü gerçekleşir. Araçlar menüsü
başlığın hemen altında belirir. Servis erişimi ağ ve kullanım
koşullarına bağlıdır. Yayın için config.js içinde yetkili servis
URL ve atıf tanımlayın; Esri geliştirici servisleri yetkili erişim
gerektirebilir. Gizli anahtarı tarayıcı JS dosyasına koymayın.

Localhost üzerinde ücretsiz DEM yalnızca ticari olmayan yerel
test içindir. Açık yayın/reklam için yetkili DEM servisini config.js
demProviders alanında tanımlayın. İstek sorgulanan enlem/boylamı
DEM sağlayıcısına gönderir. Yükseklik etkinleştirilince seçili nokta
değişiminde sorgu da güncellenir. İnternet yoksa DEM gelmeyebilir.
AdSense kodu eklenmedi; yayın, alan adı, kullanıcı gizlilik/izin
metinleri ve reklam onayı ayrıca yapılmalı.

Kontrol durumu
--------------
- JS sözdizimi kontrolü: başarılı.
- 486 CRS/DOM örneği, verilen Android coordinate_tools.py ile:
  en büyük mutlak fark yaklaşık 4.66e-9 (çıktı biriminde).
- Ölçüm alan/uzunluk/çevre Android ile karşılaştırıldı.
- KML/KMZ parser testleri: 15 nokta, MultiGeometry, delik, Track,
  birden çok KML belgeli KMZ, UTF-16. Node XML DOM adaptörü ile.
- Uygulama durum mantığı: taklit GPS/DOM/harita ile kayıt, hedef,
  konumun yeniden merkezlenmesi, çizim, dil, bölge, KML çıktı.
- Gerçek tarayıcı testi bu çalışma ortamındaki Chromium çalışmadığı
  için tamamlanmadı. Gerçek iPhone testi yapılmadı; görüntü,
  GPS izinleri, dosya seçimi ve iOS Paylaş işlemi cihazda denenmeli.

Android kaynak dosyaları veya yamaları değiştirilmedi; bu bağımsız
PWA paketidir.
