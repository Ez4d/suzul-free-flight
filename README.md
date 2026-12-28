# Suzul — Free Flight

**Süzül, keşfet, gün batımını izle.** Suzul; kâğıt uçakla adalar, bulutlar ve
gün batımı üzerinde özgürce süzüldüğün, rahatlatıcı bir uçuş oyunudur. Görev,
puan tablosu veya zaman baskısı yok: kendi rotanı çiz ve manzaranın tadını çıkar.

Windows, Android ve web sürümleri bulunur. Oyun çevrimdışı çalışır; hesap,
reklam veya oyun içi satın alma içermez. Arayüz dili İngilizcedir.

## Ekran görüntüleri

### Oyun

| Ana menü | Uçuş |
|---|---|
| ![Web sürümü — ana menü](Screenshots/web-home-desktop.png) | ![Web sürümü — uçuş](Screenshots/web-gameplay-desktop.png) |

### Mobil ve masaüstü

| Mobil ana menü | Mobil uçuş | Duraklatma |
|---|---|---|
| ![Mobil ana menü](Screenshots/web-home-mobile.png) | ![Mobil uçuş](Screenshots/web-gameplay-mobile.png) | ![Duraklatma ekranı](Screenshots/web-pause-desktop.png) |

| Ayarlar | Windows uygulaması |
|---|---|
| ![Ayarlar ekranı](Screenshots/web-settings-desktop.png) | ![Windows ana menüsü](Screenshots/desktop-packaged-home.png) |

Diğer ekran görüntüleri, mobil portre görünümleri ve farklı ışık koşulları
`Screenshots/` klasöründedir.

## Sürümler

- **Web:** `Web/index.html` dosyasını güncel bir tarayıcıda aç. Oyun dosyaları
  klasörde bulunduğundan, indirdikten sonra çevrimdışı oynanabilir. PWA olarak
  yükleme ve çevrimdışı önbellek için klasörü HTTPS veya localhost üzerinden sun.
- **Windows:** [Kurulum dosyasını indir](https://github.com/Ez4d/suzul-free-flight/releases/download/v1.0.0/Suzul-Setup-1.0.0.exe)
  veya [taşınabilir sürümü indir](https://github.com/Ez4d/suzul-free-flight/releases/download/v1.0.0/Suzul-Portable-1.0.0.exe).
  Taşınabilir sürüm kurulum gerektirmez; kurulum dosyası kullanıcı hesabına yükler.
- **Android:** [APK'yı indir](https://github.com/Ez4d/suzul-free-flight/releases/download/v1.0.0/Suzul-v1.0.0.apk)
  veya `Android/Suzul-v1.0.0.apk` dosyasını telefona aktar ve aç. Android,
  dosya yöneticin için dış kaynaklardan uygulama yükleme izni isteyebilir.

Tüm sürümlere [GitHub Releases sayfasından](https://github.com/Ez4d/suzul-free-flight/releases/latest)
ulaşabilirsin.

Windows paketleri imzasız olduğundan SmartScreen bilinmeyen yayıncı uyarısı
gösterebilir. Android APK'sı kendinden imzalı bir anahtarla imzalanmıştır.
İmzalama anahtarı ve parolaları bu depoya dahil değildir.

> **Android test notu:** APK ve içindeki web içeriği yerel testlerle kontrol
> edilmiştir; fiziksel cihazda veya emülatörde doğrulama yapılmamıştır.
> Yaygın dağıtımdan önce hedef cihazlarda test edilmesi önerilir.

## Kontroller

| İşlem | Windows / klavye | Telefon / dokunmatik |
|---|---|---|
| Yön verme | `W A S D` veya ok tuşları | Sol taraftaki joystick |
| Hızlanma | `Space` tuşunu basılı tut | Sağdaki hızlanma düğmesini basılı tut |
| Kamera değiştirme | `C` | Ekrandaki oyun kontrolleri |
| Arayüzü göster/gizle | `H` | Ayarlar |
| Duraklat/devam et | `Esc` veya `P` | Android geri düğmesi |
| Tam ekran | `F11` veya `Alt+Enter` | Cihazın ekran yönü ve sistem arayüzü |

Kamera seçenekleri takip, yakın takip ve birinci şahıs görünümlerini içerir.

## Kaynak kodundan çalıştırma

Geliştirme kaynakları ve derleme araçları `Source/` içindedir. Windows masaüstü
geliştirmesi için Node.js 24 ve `Source/` klasöründe npm bağımlılıkları gerekir.
Android derlemesi ayrıca JDK 17 veya üzerini ve Android SDK Platform 34'ü ister.

```powershell
cd Source
npm ci
npm run build:web
npm run test:web
```

Web testleri için Playwright'ın kullanabileceği bir Chromium kurulumu gerekir.
Özel bir tarayıcı konumu kullanıyorsan `CHROME_PATH` ortam değişkenini ayarla.

Diğer kullanılabilir komutlar:

```powershell
npm start                 # Windows geliştirme sürümünü başlat
npm run build:desktop     # Windows kurulum ve taşınabilir paketlerini üret
npm run build:android     # İmzalı Android APK'sı üret
npm run build:all         # Web, Windows ve Android paketlerini sırayla üret
```

Android sürümünü imzalı olarak yeniden derlemek için Android imzalama
özelliklerini ve kişisel keystore dosyanı yerel olarak yapılandır. Bu gizli
dosyaları depoya ekleme. Komutlar ve ayrıntılar `Source/tools/` altındadır.

## Depo yapısı

```text
Android/       Android APK dağıtım dosyası
PC/            Windows paketlerinin yerel kopyaları (Git'e eklenmez)
Screenshots/   Uygulamadan alınmış ekran görüntüleri
Source/        Electron, Android WebView, web kaynakları ve derleme araçları
Web/           Tek sayfalı web oyunu ve PWA dosyaları
```

Windows `.exe` paketleri 100 MB'den büyük olduğu için Git geçmişine eklenmez;
indirilebilir derlemeler GitHub **Releases** bölümünde paylaşılır.

## Gizlilik ve izinler

Oyun içeriği çevrimdışı çalışacak şekilde hazırlanmıştır. Android uygulaması
internet izni istemez. Hesap, reklam, analiz/izleme veya çevrimiçi servis
gerektirmez. Windows uygulaması da oyun için ağ bağlantısı kurmaz.

## Lisans ve teşekkürler

Bu projenin lisansı MIT'tir; ayrıntılar için [`LICENSE`](LICENSE) dosyasına bak.
Web oyunuyla birlikte dağıtılan Three.js MIT lisansını, Outfit projesinin
yazıtipleri ise SIL Open Font License'ı kullanır; ilgili lisans bilgileri
`Source/web/index.html` içinde yer alır.
