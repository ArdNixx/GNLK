# Günlüğüm — Kişisel Uygulama

Notlar, yapılacaklar, proje takibi ve küçük oyunlar içeren, PC'de ve telefonda çalışan kişisel uygulama.
HTML + CSS + JavaScript ile yazılmış bir **PWA**'dır (kurulabilir web uygulaması).

## Nasıl açarım?

**Her yerden:** https://ardnixx.github.io/GNLK/ (telefonda "Ana ekrana ekle" ile kurulur)

**Değişiklikleri yayına almak:** kaydet → `git add -A` → `git commit -m "açıklama"` → `git push`.
1–2 dakika içinde yayındaki uygulama güncellenir.

### Yerelde denemek (PC, yayına almadan önce)

Bu klasörde PowerShell açıp şunu çalıştır:

```powershell
powershell -ExecutionPolicy Bypass -File .\baslat.ps1
```

Sonra tarayıcıda **http://localhost:8765** adresine git.
Chrome/Edge'de adres çubuğundaki "Uygulamayı yükle" simgesiyle masaüstü uygulaması olarak kurabilirsin.

> Not: Verilerin tarayıcının içinde saklanır. Chrome'da yazdığın not Edge'de görünmez.
> Tarayıcı verilerini (çerezler/site verileri) silersen notlar da gider. **Ayarlar → Yedek al** ile ara sıra yedekle.

## Dosyalar ne işe yarıyor?

| Dosya | Görevi |
|---|---|
| `index.html` | Sayfanın iskeleti: hangi bölüm, buton, kutu nerede |
| `css/style.css` | Görünüm: renkler, boşluklar, koyu tema |
| `css/yazitipleri.css` | Uygulamanın içinde gelen 10 yazı tipinin tanımı |
| `fonts/` | Yazı tipi dosyaları (Google Fonts'tan, açık lisanslı; dışarıdan yüklenmez) |
| `js/depo.js` | Verileri cihaza kaydetme/okuma (tüm bölümler bunu kullanır) |
| `js/gorunum.js` | Ayarlar → Görünüm: ana renk ve yazı tipi seçimi |
| `js/notlar.js` | Not ekleme, düzenleme, silme, arama |
| `js/gorevler.js` | Yapılacaklar listesi |
| `js/projeler.js` | Proje takibi (durum, adımlar, ilerleme çubuğu) |
| `js/oyunlar.js` | Oyunlar sekmesindeki oyun menüsü (yeni oyun nasıl eklenir, içinde yazıyor) |
| `js/xox.js` | XOX oyunu (kolay / orta / zor / iki kişi) |
| `js/yazitura.js` | Yazı Tura (her atış bağımsız, tam %50) |
| `js/hafiza.js` | Hafıza Kartları (kolay / orta / zor, rekorlar) |
| `woc/js/oyun.js` | War of Countries'in kuralları ve ekranı. GNLK ve online sürüm ortak kullanır |
| `woc/js/ulkeler.js` | Seçilebilen ülkeler, renkleri ve bayrak çizimleri (ortak) |
| `woc/js/efektler.js` | War of Countries'in sesleri (ortak) |
| `woc/img/` | Kitabın kapağı ve iç sayfası (ortak) |
| `woc/css/woc.css` | War of Countries'in görünümü (yine ortak) |
| `js/ses.js` | Sesler: düğme tıklaması, oyun sesleri, ses seviyesi (dosyasız, o anda üretilir) |
| `js/ayarlar.js` | Yedek alma, yedekten yükleme (birleştir / değiştir) |
| `js/app.js` | Uygulamayı başlatır, sekmeler arası geçiş |
| `manifest.json` | Uygulamanın adı, simgesi, renkleri (kurulum için) |
| `sw.js` | İnternetsiz çalışmayı sağlar (dosyaları cihazda önbelleğe alır) |
| `icons/` | Uygulama simgeleri |
| `baslat.ps1` | PC'de uygulamayı açan küçük yerel sunucu |

## Oyunlar

Oyunlar sekmesine basınca menü açılır. Bir oyundayken aynı sekmeye tekrar basarsan menüye dönersin.

- **XOX:** Bilgisayara karşı (kolay / orta / zor) ya da iki kişi oynanır. Her modun skoru ayrı tutulur.
- **Yazı Tura:** Paraya dokununca atılır.
- **Hafıza Kartları:** Ters duran kartlardan ikisini açıp eşleri bulursun. İki kart açmak bir hamle sayılır.

### Hafıza Kartları nasıl çalışıyor?

| Zorluk | Tahta | Çift sayısı |
|---|---|---|
| Kolay | 4 × 3 | 6 |
| Orta | 4 × 4 | 8 |
| Zor | 6 × 6 | 18 |

- Kart resimleri emojidir. Her oyunda 36 emoji arasından rastgele seçilir.
- Süre ilk kartta başlar. Başka sekmeye geçince veya uygulama arka plana gidince durur.
- En az hamle ve en iyi süre her zorluk için ayrı saklanır, yedek dosyasına da girer.
- Eşleşme ve eşleşmeme sesi, ikinci kart açıldıktan 0,5 saniye sonra çalar.
- Yanlış eşte iki kart titrer ve kapanır. Kartlar kapanana kadar (yaklaşık 1,25 saniye) başka kart açılamaz.
- Bu süreler `js/hafiza.js` içindeki `SES_GECIKMESI`, `TITREME_SURESI` ve `DONUS_SURESI` değerleridir.
  Son ikisini değiştirirsen `css/style.css` içindeki karşılıklarını da değiştir.

### War of Countries nasıl oynanıyor?

Kareli defterde oynanan ülke savaşı. Şimdilik aynı cihazda 2 kişilik; 4 ve 6 kişilik modlar sonra gelecek.

**Taktik modu** (şans yok, zar sadece kimin başlayacağını belirler):

- Herkesin elinde 1-9 arası sayfalar var. Sırası gelen birini seçer, 5 katından 5 fazla kare alır (1 → 10, 9 → 50).
  Kullanılan sayfa gider, dokuzu da bitince hepsi geri gelir.
- **Kuşatma:** Bir bölgenin çevresi tamamen kapatılırsa tur bitince içindeki boş ve düşman kareleri de alınır.
  Kâğıdın kenarı duvar sayılmaz. Bir turda en fazla 40 kare dolar, kalanı çember kapalı kaldıkça sonraki turlarda.
- **Siper:** 1, 2 ve 3. sayfalar tur bitince 3, 2 ve 1 yeri korur. Tamamı oyuncunun olan şehir ya da başkent,
  rakibin sonraki turunda alınamaz ve kuşatılamaz. Hak yetmezse oyuncu haritada dokunarak seçer.
  Şehir tek kareyle bozulduğu için küçük haritada gelir neredeyse hiç alınamıyordu, siper bunun için kondu.
- **Duvar:** 4, 5 ve 6. sayfalar 2, 2 ve 1 duvar kazandırır, kullanılmayan birikir. İki kare arasındaki çizgiye konur,
  3 kare uzunluğundadır, iki oyuncuyu da engeller. Turda en fazla 1 tane, kendi toprağına değecek yere konur;
  haritanın hiçbir yerini tamamen kapatamaz, kuşatmada sayılmaz. Duvara değen oyuncu 5 kareye yıkar.
- Kimse yok olmazsa küçük haritada 18, tam defterde 27 tur sonunda başlayan bir hamle daha yapar (küçükte 10, tam defterde 5 kare),
  sonra çok karesi olan kazanır (son hamleyi hep ikinci oyuncu yapınca denge bozuluyordu).
- Sayılar `woc/js/oyun.js` içindedir: `SAYFA_KATI`, `SAYFA_EKI`, `KUSATMA_HIZI`, `SIPERLER`, `DUVARLAR`, `DUVAR_BOYU`, `DUVAR_YIKMA`, `BASKENT_KORUMASI`, `turSiniri`, `sonHamle`.

**Şanslı mod** ve ortak kurallar:

- Herkes çapraz köşelerde 10 × 10 = 100 kareyle başlar. Zarda büyük atan başlar, eşitse yeniden atılır.
- Sırası gelen, 99 sayfalık kitaptan bir sayfa açar ve son rakamına bakıp karar verir:
  - **Dur:** Rakamın 2 katı kadar kareyi garanti alır (`woc/js/oyun.js` içindeki `DUR_KATI`).
  - **Devam et:** İkinci sayfayı açar. İlk rakamdan ikinci rakam çıkarılır.
- Sonuç artıysa 10 katı kadar kare alınır. Eksiyse 10 katı kadar kare kaybedilir ve silinecek kareleri oyuncu seçer.
  Bir turda en fazla karelerin yarısı kaybedilir, yani kimse sadece kötü sayı yüzünden elenmez.
- Bütün sayfa çiftlerinin 3'te 1'i eksi sonuç verir (`woc/js/oyun.js` içindeki `KAYIP_ORANI`). İlk rakam küçükse eksi ihtimali artar.
- Sadece kendi karelerine kenardan komşu kareler alınabilir. Boş kare de düşman karesi de 1 hamledir.
- **Şehirler:** Haritada 3 × 3 karelik 4 şehir var. 9 karesinin hepsini alan sahibi olur, çerçevesi pirinç rengi olur, kalesi onun koyu tonuna döner. Alınmamış şehir krem ve kesik çerçevelidir, halkası payları gösterir.
  Turun başında elde olan her şehir, Taktikte küçük haritada 5, tam defterde 10 kare (`BOYLAR` içindeki `sehirGeliri`),
  Şanslı modda 2 kare (`SEHIR_GELIRI`) fazla verir. Bir karesi bile eksilirse gelir kesilir.
  Yerleri her oyunda rastgeledir ama simetriktir, iki ülke de aynı uzaklıkta başlar.
  Şanslı modda eksi gelen turda, Taktik modunda da oyunun son hamlesinde şehir geliri yoktur.
- **Başkent:** Başlangıç ülkesinin tam ortasındaki 4 × 4 alandır. En az 9 karesi sahibinde değilse düşer.
  Taktikte düşmemiş başkent her tur bir şehir kadar gelir verir (`sehirGeliri`). Turuna başkenti düşmüş başlayan bu geliri
  alamaz, sayfaları da siper ve duvar vermez. İlk 3 turda başkentlere girilemez (`BASKENT_KORUMASI`); geri alınan başkent
  rakibin sonraki turunda alınamaz, yoksa düşen oyuncu toparlanamıyordu.
  Şanslı modda başkenti düşen her tur 2 kare eksik alır (`BASKENT_CEZASI`), kayıp turunda ceza yoktur.
  Kenarı (`BASKENT_KENARI`) çift sayı olmalı, yoksa 10 karelik ülkenin ortasına tam oturmaz.
  Rengi `woc/js/ulkeler.js` içindeki `baskent` değeridir, ülke renginin açık ya da koyu tonu.
- Bölünen ülkenin kopan parçası kaybedilmez. Hiç karesi kalmayan elenir.
- Sol tık (telefonda dokunma) kare alır. Sağ tık, o tur koyulan kareyi siler ve hamleyi geri verir.
  Silinince ülkeye bağlantısı kalmayan yeni kareler de geri alınır. Kare kaybında sağ tık, silinen kareyi geri koyar.
- O tur silinen karelerin soluk izi, tur bitene kadar haritada kalır.
- İki harita var: küçük (21 × 30) ve tam defter (35 × 51). Eski 42 × 60 boyunda yarım kalan oyunlar o boyda biter.
- Yarım kalan oyun kendiliğinden saklanır.
- Zar kâğıdın ortasında, kitap kenarında durur; ikisi de dokununca çalışır. Animasyon süreleri `woc/js/oyun.js` içindedir.
  Değiştirirsen `woc/css/woc.css` içindeki karşılıklarını da değiştir.

**Ekran:**

- Sıran gelince rakibinin son hamlesi sarı çerçeveyle görünür, sayfanı açınca kaybolur.
- Harita iki parmakla ya da − ve + düğmeleriyle yakınlaşır (bilgisayarda Ctrl + tekerlek). Büyüteç kendi ülkene yaklaşır.
- Yakındayken tek parmak, boyanacak kare yoksa (sıra rakipte, hamle bitti ya da uzak bir yere basıldı) haritayı kaydırır.
- Sıra değişince haritanın tamamı görünür. Sayfanı açınca geçen hamlede baktığın yere ve yakınlığa döner.
- İlk dokunuş 70 ms bekler (`IKINCI_PARMAK`): bu arada ikinci parmak gelirse kare boyanmaz, harita yakınlaşır.
- **Silgi** düğmesi, sağ tıkın telefondaki karşılığıdır.
- Oyun bitince tur tur kare sayısı grafiği, en çok kare alınan tur ve en büyük kuşatma görünür.
- **Teslim ol** düğmesi oyun sürerken haritanın altında durur, sadece sırası gelen basabilir. Galibiyet rakibe yazılır.
- Galibiyet skoru iki mod için ayrı tutulur, oyunla birlikte saklanır.
- Zar atmadan önce **Ülkeni seç** düğmesiyle 12 ülkeden biri seçilir.
  Ülkeler sadece ad, bayrak ve renk olarak farklıdır, güçleri eşittir. İki oyuncu aynı ülkeyi seçemez.
  Zarlar atılıp başlayan belli olunca ülkeler kilitlenir, yeni oyunda yeniden seçilir.
- Her ülkenin bayrağına göre ayrı bir rengi var. Bayrakları aynı renkte olanlar o rengin farklı tonlarını alır.
  Hiçbir çift karışmasın diye ölçülerek seçildi, renk körlüğü için de.
- Görünüm bir savaş karargâhı masası gibidir: haki çelik paneller, pirinç ayrıntılar, parşömen harita.
  Cihazın açık/koyu temasından etkilenmez. Renkleri `woc/css/woc.css` başındaki `.woc-tema` içindedir.
- Ülkeler düz renktir, üstlerinde sadece bayrakları durur. Bayrak toprağın en geniş yerindedir, toprak büyüdükçe büyür.
- Üst panelde bayraklar, kare sayıları, ülke adları, tur ve toprak payı görünür. Sırası gelenin çerçevesi altın rengidir.
- Emir panelinde sadece oynanan rakam yazar (Şanslı modda sayfanın son rakamı). Altındaki altın çubuk kalan hamleyi gösterir.
- Taktik modunda telefonda kitap sadece sayfa seçilince çıkar, haritayı kapatmaz.
- Sesler tek bir diziden ve aynı çalgılardan (boru, davul, trampet, tok vuruş) üretilir.
  Kare alma, silme, kitap ve zar aynı tahta masanın üstündeymiş gibi duyulur.
- Haritanın üstündeki satır son hamleyi yazar: “Türkiye, Almanya'dan 12 kare aldı”.
- Yeni ülke eklemek için `woc/js/ulkeler.js` içindeki listeye bir satır yazmak yeter.

### War of Countries Online (`woc/` klasörü)

GNLK'den ayrı, linkle oynanan sürüm. Yerelde: http://localhost:8765/woc/index.html

- Oda kuran birinci oyuncu olur, linke ilk giren ikinci. Hesap ve kendi sunucumuz yok.
- Hamleler ücretsiz, herkese açık MQTT aktarıcılarından **şifreli** geçer (`woc/js/online.js` içindeki `AKTARICILAR`).
  Anahtar linkin `#` sonrasındadır; linki bilen herkes odaya girebilir, linki sadece arkadaşına gönder.
- Oyun iki cihazda da saklanır; sayfa yenilense ya da internet kopsa kaldığı yerden sürer.
- Oyunun kodu ve görünümü GNLK ile ortaktır (`woc/js/oyun.js`, `woc/js/ulkeler.js`, `woc/js/efektler.js`, `woc/css/woc.css`, `woc/img/`), bir kere değiştirmek yeter.
  Sayfadaki düğmeler ayrıdır: yeni bir düğme eklersen hem `index.html`'e hem `woc/index.html`'e koy.
- İnternete sadece `woc/` klasörünü koymak yeter, GNLK'yi yüklemek gerekmez.
- Son hal aktarıcılarda ve iki tarafın tarayıcısında durur. Aktarıcılar silerse, odaya giren taraf kendi kaydını yeniden gönderir.
- **Oyunu sil** düğmesini iki oyuncu da istediği an kullanabilir. Oyun ve skor iki taraftan da silinir; öbür oyuncu o an yoksa sayfayı açınca silinir.
- 7 gün dokunulmayan odalar, online ana sayfa açılınca kendiliğinden silinir (`woc/js/online.js` içindeki `SAKLAMA`).
  Arkadaş bu arada hamle yaptıysa oda silinmez. Aktarıcılara ulaşılamazsa bir dahaki açılışta denenir.
- **Telefonda uygulama gibi çalışır:** oyun açıkken sayfa kaymaz ve büyümez, harita ekranı doldurur, ayarlar ve kurallar **Menü** düğmesindedir.
  Android'de tam ekran düğmesi de var. Görünümü `woc/css/style.css` içindeki `html.uygulama` kurallarıdır.
- iPhone'a ve Android'e özel kısımlar `woc/js/online.js` içindeki `iphoneKur` ve `androidKur`'dadır, gerisi ortaktır.
- `woc/manifest.json` sayesinde Android'de Chrome izin verince giriş ekranında **Uygulama olarak yükle** düğmesi çıkar.
- Herkes sadece kendi ülkesini, oyunun başında zar atma sırası kendisindeyken seçebilir.

## Güvenlik önlemleri

- **Veriler sadece bu cihazda.** Hiçbir sunucuya gönderilmez.
- **Dışarıdan kod yüklenmez.** Hiçbir hazır paket/kütüphane kullanılmadı; `index.html`'deki
  güvenlik kuralı (Content-Security-Policy) dışarıdan kod çalıştırılmasını engeller.
- **Yazdıkların kod olarak çalışmaz.** Notlar ekrana `textContent` ile yazılır; içine kod yazsan bile sadece yazı olarak görünür.
- **`baslat.ps1` sadece bu bilgisayara açıktır** (localhost). Ağdaki başka cihazlar bağlanamaz.
- Şifre, kart numarası, kimlik bilgisi gibi şeyleri not olarak **kaydetme**.

## Değişiklik yaparken

- Bir dosyayı değiştirince tarayıcıda sayfayı yenile (F5). Görünmezse **Ctrl+F5**.
- Uygulama dosyalarını her değiştirdiğinde `sw.js` içindeki `ONBELLEK` sayısını (şu an `gunlugum-v35`) ve
  `js/app.js` içindeki `SURUM` değerini artır, yoksa telefonda eski sürüm kalabilir.
- Yeni bir `js` dosyası eklersen `sw.js` içindeki `DOSYALAR` listesine de yaz, yoksa internetsiz çalışmayabilir.
- Gerçek verilerine dokunmadan denemek için sunucuyu başka portta aç:
  `powershell -ExecutionPolicy Bypass -File .\baslat.ps1 -Port 8766`.
  Tarayıcı her portun verisini ayrı saklar.

## Yol haritası

- [x] **Aşama 1:** Notlar + yapılacaklar + yedekleme (PC'de)
- [x] **Aşama 2:** Telefona kurulum — yayında: https://ardnixx.github.io/GNLK/
- [x] **Aşama 3:** Yeni bölümler
  - [x] XOX oyunu
  - [x] Proje takibi
  - [x] Yazı Tura
  - [x] Hafıza Kartları
  - [x] War of Countries (2 kişilik)
  - [x] War of Countries Online (ayrı sayfa, linkle 2 kişi)
  - [ ] War of Countries 4 ve 6 kişilik modlar
- [–] **Aşama 4:** Senkronizasyon yapılmayacak. Veriler hiçbir sunucuya gitmez;
  PC ↔ telefon arasında **Ayarlar → Yedek al** ve diğer cihazda **Yedekten yükle → Birleştir** ile elle aktarılır.
  Birleştir hiçbir şeyi sebepsiz silmez: yeniler eklenir, iki tarafta da olanın en son düzenlenen hali kalır,
  bir cihazda silinen diğerinde de silinir.

## Sürüm geçmişi

| Sürüm | Tarih | Değişiklik |
|---|---|---|
| 0.29.1 | 29 Aralık 2026 | War of Countries: alınan ve alınmayan şehirler her ülke renginde kolayca ayırt ediliyor |
| 0.29.0 | 29 Aralık 2026 | War of Countries: Taktikte 4-5-6 sayfaları duvar kazandırır, duvar yolu keser ve 5 kareye yıkılır; tam defterde son hamle 5 kare |
| 0.28.0 | 29 Aralık 2026 | War of Countries: Taktikte 1-2-3 sayfaları şehirleri ve başkenti sipere alır; başkent bir şehir kadar gelir verir, düşünce siper kapanır; küçük haritada son hamle 10 kare |
| 0.27.0 | 29 Aralık 2026 | War of Countries: telefonda uygulama gibi tam ekran oyun, menü, kolay yakınlaştırma (− ve +, tek parmakla kaydırma), Android'e yükleme |
| 0.26.0 | 29 Aralık 2026 | War of Countries: İspanya, Brezilya, Arjantin ve Hindistan bayraklarının eksik detayları eklendi |
| 0.25.0 | 29 Aralık 2026 | War of Countries: sırası gelen teslim olabilir; online oyun silinebilir, 7 gün dokunulmayan odalar kendiliğinden silinir |
| 0.24.0 | 29 Aralık 2026 | War of Countries: Taktikte her sayfa 5 kare fazla, şehir küçük haritada +5, tam defterde +10, sağlam başkent +2; şehir için 9 karenin hepsi gerekiyor |
| 0.23.0 | 29 Aralık 2026 | War of Countries: kare alma, silme, saldırı, zar, kitap, sıra ve iyi sonuç sesleri yenilendi |
| 0.22.0 | 29 Aralık 2026 | War of Countries: başkent 4 × 4 oldu ve ülkenin tam ortasında |
| 0.21.0 | 29 Aralık 2026 | War of Countries: şehirler 3 × 3, başkentler 5 × 5 alan oldu, her ülkenin başkent rengi var |
| 0.20.0 | 29 Aralık 2026 | War of Countries: tam defter haritası 35 × 51 oldu |
| 0.19.0 | 29 Aralık 2026 | War of Countries: her ülkenin başkenti var, düşerse her tur 2 kare eksik |
| 0.18.0 | 29 Aralık 2026 | War of Countries: haritada her tur kare kazandıran 4 şehir |
| 0.17.0 | 29 Aralık 2026 | War of Countries: oyun başlayınca ülke değişmez, ülke seçerken sadece tıklama sesi |
| 0.16.0 | 29 Aralık 2026 | War of Countries: 12 ülkeye bayrağına göre ayrı renk, sadeleşen üst panel, oyuncu adı yerine ülke adı |
| 0.15.0 | 29 Aralık 2026 | War of Countries: savaş karargâhı görünümü, düz renkli harita, yeni üst panel, yeni kitap ve sesler |
| 0.14.0 | 29 Aralık 2026 | War of Countries: ülke seçimi, haritada bayrak ve ülke adı, savaş haberleri |
| 0.13.0 | 29 Aralık 2026 | War of Countries: rakibin son hamlesi, yakınlaştırma, silgi, oyun sonu özeti, galibiyet skoru, oyuncu adı ve rengi; kod online sürümle ortak |
| 0.12.0 | 28 Aralık 2026 | War of Countries eklendi (aynı cihazda 2 kişilik) |
| 0.11.2 | 19 Aralık 2026 | Hafıza Kartları: sesler 0,5 saniyeye indi, yanlış eşte titreme ve kilit geldi |
| 0.11.1 | 19 Aralık 2026 | Hafıza Kartları: eşleşme sesleri 1 saniye geciktirildi |
| 0.11.0 | 19 Aralık 2026 | Hafıza Kartları eklendi |

Daha eski değişiklikler için: `git log --oneline`

## Oyun fikirleri

Konuştuğumuz ama henüz yapılmayan oyunlar:

- **Kısa sürer:** Zar At, Karar Çarkı, Sayı Tahmin, Taş Kâğıt Makas
- **Orta:** Dört Taş (XOX'un zorluk seviyeleri uyarlanabilir), Mayın Tarlası, Kelime Tahmin, Adam Asmaca, Refleks Testi
- **Uzun sürer:** Sudoku, 15 bulmacası
- **Günün Bulmacası:** Her gün tarihe göre yeni bir bulmaca gelir, üst üste oynanan günler sayılır
