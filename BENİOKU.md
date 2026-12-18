# Günlüğüm — Kişisel Uygulama

Notlar ve yapılacaklar listesi olan, PC'de ve telefonda çalışan kişisel uygulama.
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
| `js/ses.js` | Sesler: düğme tıklaması, XOX hamle/galibiyet/mağlubiyet/beraberlik, ses seviyesi (dosyasız, o anda üretilir) |
| `js/ayarlar.js` | Yedek alma, yedekten yükleme (birleştir / değiştir) |
| `js/app.js` | Uygulamayı başlatır, sekmeler arası geçiş |
| `manifest.json` | Uygulamanın adı, simgesi, renkleri (kurulum için) |
| `sw.js` | İnternetsiz çalışmayı sağlar (dosyaları cihazda önbelleğe alır) |
| `icons/` | Uygulama simgeleri |
| `baslat.ps1` | PC'de uygulamayı açan küçük yerel sunucu |

## Güvenlik önlemleri

- **Veriler sadece bu cihazda.** Hiçbir sunucuya gönderilmez.
- **Dışarıdan kod yüklenmez.** Hiçbir hazır paket/kütüphane kullanılmadı; `index.html`'deki
  güvenlik kuralı (Content-Security-Policy) dışarıdan kod çalıştırılmasını engeller.
- **Yazdıkların kod olarak çalışmaz.** Notlar ekrana `textContent` ile yazılır; içine kod yazsan bile sadece yazı olarak görünür.
- **`baslat.ps1` sadece bu bilgisayara açıktır** (localhost). Ağdaki başka cihazlar bağlanamaz.
- Şifre, kart numarası, kimlik bilgisi gibi şeyleri not olarak **kaydetme**.

## Değişiklik yaparken

- Bir dosyayı değiştirince tarayıcıda sayfayı yenile (F5). Görünmezse **Ctrl+F5**.
- `sw.js` içindeki `ONBELLEK = "gunlugum-v1"` değerini her büyük değişiklikte artır (`v2`, `v3`…),
  yoksa telefonda eski sürüm kalabilir.

## Yol haritası

- [x] **Aşama 1:** Notlar + yapılacaklar + yedekleme (PC'de)
- [x] **Aşama 2:** Telefona kurulum — yayında: https://ardnixx.github.io/GNLK/
- [x] **Aşama 3:** Yeni bölümler
  - [x] XOX oyunu
  - [x] Proje takibi
- [–] **Aşama 4:** Senkronizasyon yapılmayacak. Veriler hiçbir sunucuya gitmez;
  PC ↔ telefon arasında **Ayarlar → Yedek al** ve diğer cihazda **Yedekten yükle → Birleştir** ile elle aktarılır.
  Birleştir hiçbir şeyi sebepsiz silmez: yeniler eklenir, iki tarafta da olanın en son düzenlenen hali kalır,
  bir cihazda silinen diğerinde de silinir.
