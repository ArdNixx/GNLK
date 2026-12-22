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

## Güvenlik önlemleri

- **Veriler sadece bu cihazda.** Hiçbir sunucuya gönderilmez.
- **Dışarıdan kod yüklenmez.** Hiçbir hazır paket/kütüphane kullanılmadı; `index.html`'deki
  güvenlik kuralı (Content-Security-Policy) dışarıdan kod çalıştırılmasını engeller.
- **Yazdıkların kod olarak çalışmaz.** Notlar ekrana `textContent` ile yazılır; içine kod yazsan bile sadece yazı olarak görünür.
- **`baslat.ps1` sadece bu bilgisayara açıktır** (localhost). Ağdaki başka cihazlar bağlanamaz.
- Şifre, kart numarası, kimlik bilgisi gibi şeyleri not olarak **kaydetme**.

## Değişiklik yaparken

- Bir dosyayı değiştirince tarayıcıda sayfayı yenile (F5). Görünmezse **Ctrl+F5**.
- Uygulama dosyalarını her değiştirdiğinde `sw.js` içindeki `ONBELLEK` sayısını (şu an `gunlugum-v19`) ve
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
- [–] **Aşama 4:** Senkronizasyon yapılmayacak. Veriler hiçbir sunucuya gitmez;
  PC ↔ telefon arasında **Ayarlar → Yedek al** ve diğer cihazda **Yedekten yükle → Birleştir** ile elle aktarılır.
  Birleştir hiçbir şeyi sebepsiz silmez: yeniler eklenir, iki tarafta da olanın en son düzenlenen hali kalır,
  bir cihazda silinen diğerinde de silinir.

## Sürüm geçmişi

| Sürüm | Tarih | Değişiklik |
|---|---|---|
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
