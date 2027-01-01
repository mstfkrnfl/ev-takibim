# Ev Takibim
Türkçe, mobil uyumlu fatura, abonelik ve ev işi takip uygulaması.
## İlk kullanım
`index.html` dosyasını açın veya uygulama dosyalarını GitHub Pages'e yükleyin. Yerel modda kayıtlar yalnızca o tarayıcıda saklanır. JSON yedeği alın.
## GitHub Pages
Yeni bir depoya index.html, app.js, config.js, manifest.webmanifest, sw.js ve iki PNG simgesini yükleyin. Settings > Pages > Deploy from a branch > main / (root) > Save. HTTPS bağlantısını Safari'de açıp Paylaş > Ana Ekrana Ekle ile iPhone'da kullanın. Bu depoya kişisel veri, şifre, yedek veya Firebase servis hesabı yüklemeyin.
## İki cihaz arasında senkronizasyon
Bütçe Defterim'den bağımsız bir Firebase projesi kullanılmalıdır; mevcut bütçe projesinin veritabanı kurallarını bu dosya ile değiştirmeyin.
1. Yeni ücretsiz Spark projesinde bir Web App oluşturun. Cloud Firestore Standard veritabanı ve Authentication e-posta/şifre sağlayıcısını etkinleştirin.
2. Yalnızca bu yeni Firestore projesinde firestore.rules dosyasını inceleyip doğrulayın ve yayımlayın. Kurallar varsayılan erişimi kapatır; her oturum açmış kullanıcı sadece kendi UID yolundaki kayıtlarını okur/yazar. Kurallar prototiptir, gerçek projede yayınlamadan önce Firebase emülatörü ve iki ayrı test hesabıyla doğrulanmalıdır.
3. Firebase Web SDK yapılandırmasını config.js dosyasına `window.EV_FIREBASE_CONFIG = { ... };` biçiminde koyun. Yalnızca herkese açık Web SDK config alanları; özel servis hesabı veya şifre kullanılmaz.
4. GitHub Pages alan adını Firebase Authentication > Settings > Authorized domains listesine ekleyin (mstfkrnfl.github.io).
5. Web uygulamasında hesap oluşturun; diğer cihazdan aynı hesapla giriş yapın. Yerel kayıtları taşımak için önce yerel JSON yedeği oluşturun, giriş yaptıktan sonra Yedekten ekle'yi kullanın.
## Test ve sınırlar
JavaScript sözdizimi, yerel veri doğrulaması, tarih/dönem hesaplama, ödeme toplamları ve kalıcılık mantığı kontrol edildi. Firebase projesi henüz yapılandırılmadığından canlı senkronizasyon ve Firestore kural testleri yapılmadı. Uygulama bankadan otomatik veri çekmez ve arka planda telefon bildirimi göndermez.
