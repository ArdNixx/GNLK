/* ============================================================
   woc.js — War of Countries (WOC).
   Kareli defterde oynanan 2 kişilik ülke savaşı: oyunun kuralları ve ekranı.
   GNLK (aynı cihazda iki kişi) ve online sürüm bu dosyayı ortak kullanır.
   Online kısmı (oda, link, bağlantı) js/online.js, ülkeler ve bayraklar js/ulkeler.js içindedir.

   İki mod var:

   TAKTİK (şans yok, zar sadece kimin başlayacağını belirler)
   - Herkesin elinde 1-9 arası sayfalar var. Sırası gelen birini seçer,
     sayfanın 5 katından 5 fazla kare alır (1 → 10, 9 → 50). Dokuzu da bitince hepsi geri gelir.
   - Kuşatma: bir bölgenin çevresi tamamen kapatılırsa (kâğıdın kenarı duvar
     sayılmaz) tur bitince içindeki boş ve düşman kareleri de alınır.
     Tur başına en fazla KUSATMA_HIZI kare dolar, kalanı sonraki turlarda.
   - Siper: 1, 2 ve 3. sayfalar, tur bitince sırayla 3, 2 ve 1 yeri korur (SIPERLER). Tamamı oyuncunun olan
     şehir ya da başkent siperdeyken rakibin sonraki turunda alınamaz ve kuşatılamaz.
     Hak yetmezse hangilerinin korunacağını oyuncu haritada dokunarak seçer.
   - Duvar: 4, 5 ve 6. sayfalar sırayla 2, 2 ve 1 duvar kazandırır (DUVARLAR), kullanılmayan birikir.
     Duvar iki kare arasındaki çizgide DUVAR_BOYU kare uzunluğundadır, iki oyuncu da içinden geçemez.
     Turda bir tane, kendi toprağına değecek yere konur. Haritanın hiçbir yerini tamamen kapatamaz, kuşatmada sayılmaz.
     Duvara değen oyuncu DUVAR_YIKMA kareye yıkar.
   - Tur sınırı dolunca başlayan oyuncu sonHamle karelik (BOYLAR) bir hamle daha yapar,
     sonra çok karesi olan kazanır.

   ŞANSLI (sayfalar rastgele açılır) kuralları:
   - Herkes 10×10 = 100 karelik bir ülkeyle, çapraz köşelerde başlar.
   - Zar atılır, büyük atan başlar. Eşitse yeniden atılır.
   - Sırası gelen 99 sayfalık kitaptan bir sayfa açar, sonra karar verir:
     DUR: son rakamın 2 katı kadar kareyi garanti alır (DUR_KATI).
     DEVAM ET: ikinci sayfayı açar.
     Birinci sayfanın son rakamı − ikinci sayfanın son rakamı = fark
       fark > 0 → fark × 10 kare alma hakkı
       fark < 0 → fark × 10 kare kaybı (kareleri oyuncu kendisi seçer),
                  ama en fazla karelerinin yarısı
       fark = 0 → bu tur bir şey olmaz
     Sayfa çiftlerinin 3'te 1'i eksidir (KAYIP_ORANI); ilk rakam küçükse ihtimal artar.
   - Sadece kendi karelerine kenardan komşu kareler alınabilir.
     Boş kare de düşman karesi de 1 hamledir.
   - Ülke parçalara bölünebilir, kopan parça kaybedilmez.
   - Hiç karesi kalmayan elenir, sona kalan kazanır.

   ŞEHİRLER (iki modda da)
   - Her oyunda haritaya yeniden dağılır, iki tarafa göre simetriktir.
   - Şehir 3×3 karedir. 9 karesinin hepsini alan şehrin sahibidir, biri bile eksilirse gelir kesilir.
   - Turuna şehirle başlayan, şehir başına SEHIR_GELIRI kare fazla alır.
     Kayıp turunda ve oyunun son hamlesinde şehir geliri yoktur.

   BAŞKENT (iki modda da)
   - Her ülkenin başkenti, başladığı yerin ortasındaki 4×4 alandır. Yarısından fazlası (en az 9 kare) sahibinde değilse düşmüştür.
   - Taktik: başkenti düşmemiş oyuncu, turuna başlarken bir şehir kadar gelir alır (sehirGeliri).
     Turuna başkenti düşmüş başlayan o tur bu geliri alamaz, sayfaları da siper ve duvar vermez.
     İlk BASKENT_KORUMASI turda rakibin başkentine girilemez. Düşen başkentini geri alan, rakibinin
     sonraki turunda onu kaybetmez; yoksa düşen oyuncu bir daha toparlanamıyordu.
   - Şanslı: turuna başkenti düşmüş başlayan BASKENT_CEZASI kare eksik alır (hakkı sıfırın altına inmez).
     Geri alınca ceza biter. Kayıp turunda ceza yoktur.
   ============================================================ */

const Woc = {
  ULKE: 10, // Başlangıç ülkesinin bir kenarı (kare)
  SAYFA: 99, // Kitabın sayfa sayısı
  // Taktik modu
  SAYFA_KATI: 5, // Seçilen sayfanın kaç katı kare alınsın
  SAYFA_EKI: 5, // Üstüne her sayfada kaç kare eklensin
  SIPERLER: { 1: 3, 2: 2, 3: 1 }, // Hangi sayfa kaç yeri sipere alsın
  DUVARLAR: { 4: 2, 5: 2, 6: 1 }, // Hangi sayfa kaç duvar kazandırsın
  DUVAR_BOYU: 3, // Bir duvar kaç kare uzunluğunda
  DUVAR_YIKMA: 5, // Bir duvarı yıkmak kaç kare tutsun
  // Bilgisayara oynatılan denemelerle seçildi: kuşatma sınırsız olunca bir ülke tek turda yok oluyordu
  KUSATMA_HIZI: 40, // Kuşatılan yerden bir turda en fazla kaç kare alınsın

  DUR_KATI: 2, // İlk sayfada durunca rakamın kaç katı kare alınsın
  KAYIP_ORANI: 3, // Kaç turda bir kayıp gelsin (3 = üçte bir ihtimal)

  SEHIR_GELIRI: 2, // Şanslı modda bir şehir her tur kaç kare fazla versin. Taktikte haritaya göre değişir (BOYLAR)

  BASKENT_KORUMASI: 3, // Taktikte ilk kaç tur rakibin başkentine girilemesin
  BASKENT_CEZASI: 2, // Şanslı modda başkenti elinde olmayan her tur kaç kare eksik alsın
  // Alanların bir kenarı (kare). Ülke 10 kare olduğu için başkent çift sayı olmalı, yoksa tam ortaya oturmaz
  SEHIR_KENARI: 3, // Tek sayı olmalı
  BASKENT_KENARI: 4,

  // Animasyon süreleri (ms). css/woc.css'teki sürelerle aynı olmalı
  ZAR_SURESI: 1500, // Zarın yuvarlanması
  KAPAK_SURESI: 1250, // Kitabın kayarak ortaya gelip kapağının açılması
  YAPRAK: 5, // Her açışta çevrilen yaprak sayısı
  YAPRAK_SURESI: 550, // Bir yaprağın dönmesi
  YAPRAK_ARASI: 130, // Yapraklar arası gecikme
  SONUC_SURESI: 1300, // İkinci sayfadan sonra kitabın açık kalması

  // Harita boyları: sütun × satır
  BOYLAR: {
    // turSiniri: Taktik modunda oyunun en fazla kaç tur süreceği (her 9 tur bir deste)
    // sehir: şehir sayısı (çift olmalı, her şehrin karşı tarafta bir eşi var), aralik: şehirler arası en az kaç kare
    // sehirGeliri: Taktikte bir şehir (ve düşmemiş başkent) her tur kaç kare fazla versin. Küçük haritada 10, oyunu yarıda bitiriyordu
    // sonHamle: Taktikte tur sınırı dolunca başlayan oyuncunun son hamlesi (kare). Son sözü hep ikinci oyuncu söyleyince denge bozuluyordu
    kucuk: { sutun: 21, satir: 30, turSiniri: 18, sehir: 4, aralik: 7, sehirGeliri: 5, sonHamle: 10 },
    tam: { sutun: 35, satir: 51, turSiniri: 27, sehir: 4, aralik: 12, sehirGeliri: 10, sonHamle: 5 },
    // 0.20'den önceki tam defter: sadece o boyda yarım kalan oyunlar bitsin diye duruyor, yenisi "tam" ile başlar
    defter: { sutun: 42, satir: 60, turSiniri: 27, sehir: 4, aralik: 14, sehirGeliri: 10, sonHamle: 5, yenisi: "tam" },
  },

  // Haritada boş kare 0, oyuncuların kareleri 1, 2... diye tutulur (OYUNCULAR sırası + 1)
  get OYUNCULAR() {
    return ((this.o && this.o.oyuncular) || this.ILK_OYUNCULAR).map(({ ulke }) => {
      const { ad, den, renk, baskent } = ULKELER[ulke];
      return { ulke, ad, den, renk, baskent, koyu: this.koyult(renk) };
    });
  },
  // Ülkenin sınır çizgisi: renginin koyusu
  koyult(renk) {
    return "#" + [1, 3, 5].map((i) => Math.round(parseInt(renk.slice(i, i + 2), 16) * 0.4).toString(16).padStart(2, "0")).join("");
  },
  ILK_OYUNCULAR: [{ ulke: "turkiye" }, { ulke: "almanya" }],

  // 0.14'ten önce ülke yoktu, oyuncu renk seçerdi. O oyunlarda aynı renkteki ülke gelir
  ESKI_RENK: { mavi: "fransa", kirmizi: "turkiye", turkuaz: "italya", hardal: "almanya", mor: "ingiltere" },

  SAYIM_SINIRI: 2000, // Özet grafiği için en fazla kaç sayı saklansın (Şanslı modda oyun çok uzayabilir)
  EN_YAKIN: 4, // Harita en fazla kaç kat yakınlaşsın
  ADIM: 1.6, // + ve − düğmeleri bir basışta kaç kat yakınlaştırsın
  IKINCI_PARMAK: 70, // İlk dokunuş kaç ms beklesin: bu arada ikinci parmak gelirse boyama yok, yakınlaştırma var

  baslat() {
    const al = (ad) => document.getElementById("woc-" + ad);
    this.el = {
      oyun: al("govde"), durum: al("durum"), hesap: al("hesap"), tahta: al("tahta"), kutu: al("tahta-kutu"), sahne: al("sahne"),
      el: al("el"),
      zar: al("zar"), kup: al("kup"), cilt: al("cilt"),
      ana: al("ana"), geri: al("geri"), dur: al("dur"), sayfalar: [al("sayfa-1"), al("sayfa-2")],
      skorlar: [al("skor-1"), al("skor-2")], cubuk: al("cubuk-1"),
      adlar: [al("ad-1"), al("ad-2")], yakin: al("yakin"), yaklas: al("yaklas"), uzaklas: al("uzaklas"), silgi: al("silgi"), duvar: al("duvar"), ozet: al("ozet"),
      seri: al("seri"), sifirla: al("seri-sifirla"), kisiler: al("kisiler"), haber: al("haber"),
      tur: al("tur"), hak: al("hak"), teslim: al("teslim"),
    };
    this.cizim = this.el.tahta.getContext("2d");

    this.el.ana.addEventListener("click", () => this.anaDugme());
    this.kitapKur();
    this.el.zar.addEventListener("click", () => this.zarTikla());
    this.el.cilt.addEventListener("click", () => this.kitapCevir());
    this.el.dur.addEventListener("click", () => this.dur());
    this.el.geri.addEventListener("click", () => this.geriAl());
    this.el.silgi.addEventListener("click", () => {
      this.silgi = !this.silgi;
      this.duvarModu = false;
      this.ciz();
    });
    this.el.duvar.addEventListener("click", () => {
      this.duvarModu = !this.duvarModu;
      this.silgi = false;
      this.ciz();
    });
    this.el.yakin.addEventListener("click", () => this.yakinDugme());
    this.el.yaklas.addEventListener("click", () => this.adimla(this.ADIM));
    this.el.uzaklas.addEventListener("click", () => this.adimla(1 / this.ADIM));
    this.el.teslim.addEventListener("click", () => this.teslimOl());
    this.el.sifirla.addEventListener("click", () => this.seriSifirla());
    this.kisileriKur();
    // Taktik modunda seçilen sayfalar
    for (let n = 1; n <= 9; n++) {
      const d = document.createElement("button"), kare = document.createElement("small");
      d.className = "woc-sec";
      d.dataset.sayfa = n;
      d.append(String(n), kare);
      d.addEventListener("click", () => this.sayfaSec(n));
      this.el.el.append(d);
    }
    document.querySelectorAll(".woc-mod").forEach((d) =>
      d.addEventListener("click", () => d.dataset.mod !== this.o.mod && this.yeniOyunSor(this.o.boy, d.dataset.mod))
    );
    al("yeni").addEventListener("click", () => this.yeniOyunSor(this.o.boy));
    document.querySelectorAll(".woc-boy").forEach((d) =>
      d.addEventListener("click", () => d.dataset.boy !== this.o.boy && this.yeniOyunSor(d.dataset.boy))
    );

    // Parmak / sol tık: basılı tutup sürükleyerek kare boyanır
    // Sağ tık: bu tur yapılanı kare kare geri alır (sürükleyerek de olur)
    const t = this.el.tahta, kutu = this.el.kutu;
    // İki parmak: haritayı yakınlaştırır ve kaydırır. Parmağın biri haritanın dışına, çerçeveye de basabilir
    kutu.addEventListener("pointerdown", (e) => this.parmakBasti(e));
    kutu.addEventListener("pointermove", (e) => this.parmakOynadi(e));
    ["pointerup", "pointercancel"].forEach((ad) => kutu.addEventListener(ad, (e) => this.parmakKalkti(e)));
    t.addEventListener("wheel", (e) => this.tekerlek(e), { passive: false });

    t.addEventListener("contextmenu", (e) => e.preventDefault()); // Sağ tık menüsü çıkmasın

    // Oyun ekranı açılınca ya da pencere değişince tahtayı yeniden boyutlandır
    new ResizeObserver(() => this.boyutla()).observe(this.el.kutu);
    window.addEventListener("resize", () => this.boyutla());
  },

  /* ---------- Online bağlantı noktaları (js/online.js bunları değiştirir) ---------- */
  // Şu an bu cihazdaki oyuncu oynayabilir mi?
  izinli() {
    return true;
  },

  // Her değişiklikten sonra çağrılır
  kaydet() {},

  // Bu cihazdaki kişi, n. oyuncunun ülkesini değiştirebilir mi?
  benimMi() {
    return true;
  },

  // Ülke seçimi ekranda görünsün (telefonda menünün içinde, js/online.js açar)
  menuAc() {},

  // Oyun özeti göründü ya da kayboldu
  ozetDegisti() {},

  // Aynı cihazda iki kişi: oyunu bu cihazda "anahtar" adıyla saklar, yarım kalanı açar
  yerelAc(anahtar) {
    this.kaydet = () => Depo.yaz(anahtar, this.paket());
    let kayit = Depo.oku(anahtar, null);
    // Eski sürümlerin kayıtlarında olmayan bilgiler
    if (kayit && typeof kayit === "object") kayit = { mod: "sans", eller: this.yeniEller(), silinen: [], no: yeniId(), ...kayit };
    if (this.gecerliMi(kayit)) this.yukle(kayit);
    else this.yeniOyun("kucuk");
  },

  // Oyunun saklanabilir / gönderilebilir hali
  paket() {
    return { ...this.o, kareler: this.o.kareler.join("") };
  },

  // Kayıtlı ya da karşıdan gelen oyunu ekrana koyar
  yukle(paket) {
    const yeniOyunMu = !this.o || this.o.no !== paket.no;
    this.o = { ...structuredClone(paket), kareler: [...paket.kareler].map(Number) };
    this.tamamla();
    this.gecmis = [];
    this.cizgi = null;
    this.kitapAcik = this.kararAni();
    if (yeniOyunMu) {
      this.oyunNo = (this.oyunNo || 0) + 1; // Süren animasyonlar iptal
      this.mesgul = false;
      this.el.cilt.classList.remove("cevriliyor", "ilk");
      this.el.zar.classList.remove("atiliyor", "kusbakisi");
      if (this.o.zarlar.length) this.zarDurdur(this.o.zarlar[this.o.zarlar.length - 1]);
    }
    this.ciz();
  },

  // Eski sürümlerde başlamış oyunlarda olmayan bilgileri ekler
  tamamla() {
    const o = this.o;
    o.bas ||= o.kareler.join("");
    o.oyuncular ||= structuredClone(this.ILK_OYUNCULAR);
    o.oyuncular = o.oyuncular.map(({ ulke, renk }) => ({ ad: "", ulke: ulke || this.ESKI_RENK[renk] })); // ad: açık kalmış eski sayfalar bekliyor
    o.seri ||= { taktik: [0, 0, 0], sans: [0, 0, 0] }; // [1. oyuncu, 2. oyuncu, berabere]
    o.sayim ||= [this.kareSayisi(0), this.kareSayisi(1)]; // Her hamleden sonra iki oyuncunun kareleri, art arda
    o.rekor ||= { hamle: null, kusatma: null }; // [oyuncu, kare, tur]
    o.sonHamle ||= []; // Son hamlede değişen kareler
    o.sehirler ||= []; // Şehirlerin orta kareleri (0.18'den önce başlamış oyunlarda şehir yok)
    // Başkentin boyu ve yeri sürümle değişti: yarım kalan oyunlarda da şimdiki yerine otursun
    if (o.baskentler?.length) o.baskentler = this.baskentleriKur(this.BOYLAR[o.boy].sutun, this.BOYLAR[o.boy].satir);
    o.siper ||= []; // Son oynayanın korunan yerleri (orta kareleri): sırası gelen bunları alamaz
    o.duvarlar ||= []; // Haritadaki duvarlar (bak: duvarParcalari)
    o.duvarHak ||= [0, 0]; // Oyuncuların elindeki duvarlar
    o.duvarKondu ||= []; // Son hamlede konan duvar
    o.siperSecim ||= []; // Bu tur sipere girsin diye dokunulan yerler, en son dokunulan başta
    o.fetih ||= [0, 0, 0]; // Son hamlede: alınan şehir, geri alınan kendi başkenti, düşen rakip başkenti
    o.baskentler ||= []; // Başkentlerin orta kareleri, oyuncu sırasıyla (0.19'dan önce başlamış oyunlarda yok)
    o.haber ||= null; // Son hamlenin haberi: [oyuncu, boş yerden alınan, düşmandan alınan, kaybedilen, kuşatma]
  },

  /* ---------- Oyunun durumu ----------
     asama: "zar" → "basla" (iki zar da görünür) → "kitap" → "hamle" | "kayip" | "bos" → (sıra değişir) "kitap" ... → "bitti" */
  yeniEller() {
    return this.OYUNCULAR.map(() => [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  },

  taktikMi() {
    return this.o.mod === "taktik";
  },

  yeniOyun(boy, mod = this.o ? this.o.mod : "taktik") {
    boy = this.BOYLAR[boy].yenisi || boy;
    const { sutun, satir } = this.BOYLAR[boy];
    const kareler = new Array(sutun * satir).fill(0);
    this.yerler(sutun, satir).forEach(([c0, r0], n) => {
      for (let r = r0; r < r0 + this.ULKE; r++) for (let c = c0; c < c0 + this.ULKE; c++) kareler[r * sutun + c] = n + 1;
    });
    const { seri, oyuncular } = this.o || {}; // Skor ve ülkeler yeni oyunda da kalır
    this.o = { seri, oyuncular, boy, mod, eller: this.yeniEller(), kareler, sehirler: this.sehirleriKur(boy, kareler), baskentler: this.baskentleriKur(sutun, satir), asama: "zar", sira: 0, zarlar: [], sayfalar: [], silinen: [], kalan: 0, tur: 1, hamleSayisi: 0, no: yeniId() };
    this.tamamla();
    this.gecmis = []; // Her çizgiden önceki harita (Geri al için)
    this.oyunNo = (this.oyunNo || 0) + 1;
    this.mesgul = false;
    this.kitapAcik = false;
    this.el.cilt.classList.remove("cevriliyor", "ilk");
    this.el.zar.classList.remove("atiliyor", "kusbakisi");
    this.cizgi = null;
    this.kaydet();
    this.ciz();
  },

  // Ülkelerin sol üst köşeleri: 2 kişide çapraz köşeler
  yerler(sutun, satir) {
    return [[0, 0], [sutun - this.ULKE, satir - this.ULKE]];
  },

  // Şehirleri rastgele dağıtır. Her şehrin, harita 180 derece dönünce üstüne gelen bir eşi var:
  // iki ülke de şehirlere aynı uzaklıkta başlar.
  sehirleriKur(boy, kareler) {
    const { sutun, satir, sehir, aralik } = this.BOYLAR[boy], son = sutun * satir - 1;
    const uzaklik = (a, b) => Math.abs((a % sutun) - (b % sutun)) + Math.abs(Math.floor(a / sutun) - Math.floor(b / sutun));
    const ulkeler = kareler.flatMap((k, i) => (k ? [i] : []));
    const uygun = kareler.flatMap((_, i) => {
      const c = i % sutun, r = Math.floor(i / sutun);
      const kenarda = c < 2 || r < 2 || c > sutun - 3 || r > satir - 3;
      return !kenarda && uzaklik(i, son - i) >= aralik && ulkeler.every((u) => uzaklik(i, u) >= 4) ? [i] : [];
    });
    let sehirler, adaylar;
    do {
      sehirler = [];
      adaylar = uygun;
      while (sehirler.length < sehir && adaylar.length) {
        const i = adaylar[this.rastgele(adaylar.length) - 1];
        sehirler.push(i, son - i);
        adaylar = adaylar.filter((a) => uzaklik(a, i) >= aralik && uzaklik(a, son - i) >= aralik);
      }
    } while (sehirler.length < sehir); // Yer kalmadıysa baştan dağıt
    return sehirler;
  },

  // Başkentler, başlangıç ülkelerinin tam ortasında
  baskentleriKur(sutun, satir) {
    const pay = (this.ULKE - this.BASKENT_KENARI) / 2 + Math.floor((this.BASKENT_KENARI - 1) / 2);
    return this.yerler(sutun, satir).map(([c, r]) => (r + pay) * sutun + c + pay);
  },

  // Orta karesi verilen alanın kareleri. Kenar çiftse orta, ortadaki dört karenin sol üstteki olanıdır
  alan(orta, kenar) {
    const once = Math.floor((kenar - 1) / 2), sonra = kenar - 1 - once;
    const { sutun, satir } = this.BOYLAR[this.o.boy], c0 = orta % sutun, r0 = Math.floor(orta / sutun), s = [];
    for (let r = Math.max(0, r0 - once); r <= Math.min(satir - 1, r0 + sonra); r++)
      for (let c = Math.max(0, c0 - once); c <= Math.min(sutun - 1, c0 + sonra); c++) s.push(r * sutun + c);
    return s;
  },

  // Alanın en az "gereken" kadar karesi kimde? Oyuncu numarası (1, 2) ya da 0: kimsede
  alanSahibi(alan, gereken, harita) {
    return [1, 2].find((n) => alan.filter((i) => Number(harita[i]) === n).length >= gereken) || 0;
  },

  // Şehir, bütün kareleri kimdeyse onundur
  sehirSahibi(orta, harita) {
    const alan = this.alan(orta, this.SEHIR_KENARI);
    return this.alanSahibi(alan, alan.length, harita);
  },

  // Başkent, yarısından fazlası kimdeyse onundur
  baskentSahibi(orta, harita) {
    const alan = this.alan(orta, this.BASKENT_KENARI);
    return this.alanSahibi(alan, Math.floor(alan.length / 2) + 1, harita);
  },

  // Haritanın tur başındaki hali: bu tur alınanlar gelir ve cezayı değiştirmez
  turBasi() {
    return this.o.asama === "kitap" ? this.o.kareler : this.o.bas;
  },

  // Sırası gelenin başkenti tur başında elinde değil mi?
  baskentDustuMu() {
    const o = this.o, orta = o.baskentler[o.sira];
    return orta !== undefined && this.baskentSahibi(orta, this.turBasi()) !== o.sira + 1;
  },

  // Başkentin bu tura etkisi: Taktikte düşmediyse artı, Şanslı modda düştüyse eksi
  baskentPayi() {
    const o = this.o;
    if (o.baskentler[o.sira] === undefined) return 0;
    if (this.taktikMi()) return this.baskentDustuMu() ? 0 : this.BOYLAR[o.boy].sehirGeliri;
    return this.baskentDustuMu() ? -this.BASKENT_CEZASI : 0;
  },

  /* ---------- Siper (Taktik) ---------- */
  // n. sayfa bu tur kaç yeri korur? Başkenti düşmüş oyuncunun sayfaları siper vermez
  siperHakki(n) {
    return (this.taktikMi() && !this.baskentDustuMu() && this.SIPERLER[n]) || 0;
  },

  // Oynanan sayfanın siper hakkı
  turSiperi() {
    const o = this.o;
    return o.asama === "hamle" && !o.ekTur ? this.siperHakki(o.sayfalar[0]) : 0;
  },

  // Tur şimdi bitse sipere girebilecek yerler: tamamı sırası gelenin olan şehirler, sonra başkenti
  siperAdaylari() {
    const o = this.o, ben = o.sira + 1, harita = [...o.kareler];
    this.kusatma().simdi.forEach((i) => (harita[i] = ben));
    const baskent = o.baskentler[o.sira];
    // İlk turlarda başkent zaten korunuyor, siper boşa gitmesin
    const korunuyor = baskent === undefined || Math.floor((o.hamleSayisi + 1) / 2) + 1 <= this.BASKENT_KORUMASI;
    return [
      ...o.sehirler.filter((i) => this.sehirSahibi(i, harita) === ben),
      ...(!korunuyor && this.alan(baskent, this.BASKENT_KENARI).every((i) => harita[i] === ben) ? [baskent] : []),
    ];
  },

  // Tur şimdi bitse sipere girecek yerler: önce oyuncunun dokundukları, kalan hak sırayla dolar
  siperler() {
    const hak = this.turSiperi();
    if (!hak) return [];
    const adaylar = this.siperAdaylari(), secim = this.o.siperSecim.filter((i) => adaylar.includes(i));
    return [...secim, ...adaylar.filter((i) => !secim.includes(i))].slice(0, hak);
  },

  // Orta karesi verilen şehrin ya da başkentin kareleri
  yerinAlani(orta) {
    return this.alan(orta, this.o.baskentler.includes(orta) ? this.BASKENT_KENARI : this.SEHIR_KENARI);
  },

  // Dokunulan karedeki sipere girebilecek yer. Hak hepsine yetiyorsa seçmeye gerek yok
  siperYeri(kare) {
    const hak = this.turSiperi();
    if (!hak) return undefined;
    const adaylar = this.siperAdaylari();
    return adaylar.length > hak ? adaylar.find((i) => this.yerinAlani(i).includes(kare)) : undefined;
  },

  // Sırası gelenin bu tur alamayacağı yerlerin orta kareleri
  korunanlar() {
    const o = this.o, rakip = o.baskentler[1 - o.sira];
    if (!this.taktikMi() || !this.suruyorMu()) return [];
    const ilkTurlar = o.tur <= this.BASKENT_KORUMASI && !o.ekTur && rakip !== undefined && !o.siper.includes(rakip);
    return ilkTurlar ? [...o.siper, rakip] : o.siper;
  },

  // Korunan yerlerin rakibe ait kareleri
  kilitliler() {
    const rakip = 2 - this.o.sira;
    return new Set(this.korunanlar().flatMap((i) => this.yerinAlani(i)).filter((i) => this.o.kareler[i] === rakip));
  },

  /* ---------- Duvar (Taktik) ----------
     Bir duvar tek sayıdır: ilk karesi × 2, dikse + 1.
     Yatay duvar, ilk karesinin üst kenarından sağa; dik duvar, sol kenarından aşağı uzanır. */
  duvarSigarMi(d, { sutun, satir }) {
    const i = Math.floor(d / 2), c = i % sutun, r = Math.floor(i / sutun), son = this.DUVAR_BOYU - 1;
    return d % 2 ? c > 0 && r + son < satir : r > 0 && r < satir && c + son < sutun;
  },

  // Duvarın ayırdığı kare çiftleri
  duvarParcalari(d) {
    const { sutun } = this.BOYLAR[this.o.boy], ilk = Math.floor(d / 2), [adim, karsi] = d % 2 ? [sutun, 1] : [1, sutun];
    return Array.from({ length: this.DUVAR_BOYU }, (_, n) => [ilk + n * adim - karsi, ilk + n * adim]);
  },

  // Duvarların kapattığı geçişler ("küçük kare-büyük kare")
  kapaliGecisler(duvarlar) {
    if (this.gecisler?.duvarlar !== duvarlar || this.gecisler.boy !== this.o.boy)
      this.gecisler = { duvarlar, boy: this.o.boy, kume: new Set(duvarlar.flatMap((d) => this.duvarParcalari(d).map((p) => p.join("-")))) };
    return this.gecisler.kume;
  },

  // Karenin, arada duvar olmayan komşuları
  acikKomsular(i, duvarlar = this.o.duvarlar) {
    const kapali = this.kapaliGecisler(duvarlar);
    return kapali.size ? this.komsular(i).filter((k) => !kapali.has(Math.min(i, k) + "-" + Math.max(i, k))) : this.komsular(i);
  },

  // Sırası gelenin toprağı duvara değiyor mu?
  duvaraDeger(d) {
    return this.duvarParcalari(d).flat().some((i) => this.o.kareler[i] === this.o.sira + 1);
  },

  // Bu duvar neden konamaz? Konabiliyorsa boş yazı
  duvarEngeli(d) {
    const o = this.o;
    if (o.duvarKondu.length) return "Turda en fazla 1 duvar konur";
    if (!o.duvarHak[o.sira]) return "Duvarın yok: 4, 5 ve 6. sayfalar kazandırır";
    const kapali = this.kapaliGecisler(o.duvarlar);
    if (this.duvarParcalari(d).some((p) => kapali.has(p.join("-")))) return "Burada zaten duvar var";
    if (!this.duvaraDeger(d)) return "Duvar kendi toprağına değmeli";
    // Haritanın her karesine hâlâ bir yol kalmalı
    const yeni = [...o.duvarlar, d], gezilen = new Set([0]), sirada = [0];
    while (sirada.length)
      this.acikKomsular(sirada.pop(), yeni).forEach((i) => {
        if (gezilen.has(i)) return;
        gezilen.add(i);
        sirada.push(i);
      });
    return gezilen.size < o.kareler.length ? "Duvarlar bir yeri tamamen kapatamaz" : "";
  },

  // Bu duvar neden yıkılamaz? Yıkılabiliyorsa boş yazı. Bu tur koyduğunu bedava geri alır
  yikmaEngeli(d) {
    const o = this.o;
    if (o.duvarKondu.includes(d)) return "";
    if (!this.duvaraDeger(d)) return "Yıkmak için toprağın duvara değmeli";
    return o.kalan < this.DUVAR_YIKMA ? `Duvar yıkmak ${this.DUVAR_YIKMA} kare tutar` : "";
  },

  // Parmağın altındaki çizgi: { d: duvar, var: orada duvar var mı }
  duvarBul(e) {
    const boy = this.BOYLAR[this.o.boy], { sutun, satir } = boy, { x, y } = this.oranBul(e), g = this.gorus, gor = this.gorunen();
    const c = (g.x + x * gor.x) * sutun, r = (g.y + y * gor.y) * satir;
    if (c < 0 || r < 0 || c >= sutun || r >= satir) return null;
    // Yarım kareden yakındaki duvar
    let yakin = null, enAz = 0.5;
    this.o.duvarlar.forEach((d) => {
      const i = Math.floor(d / 2), c0 = i % sutun, r0 = Math.floor(i / sutun), [boyuna, enine] = d % 2 ? [r - r0, c - c0] : [c - c0, r - r0];
      if (boyuna < 0 || boyuna > this.DUVAR_BOYU || Math.abs(enine) >= enAz) return;
      enAz = Math.abs(enine);
      yakin = d;
    });
    if (yakin !== null) return { d: yakin, var: true };
    // Yoksa en yakın çizgiye, ortası parmağın altında kalacak şekilde
    const sikistir = (n, az, cok) => Math.min(cok, Math.max(az, n)), once = Math.floor(this.DUVAR_BOYU / 2);
    const dik = Math.abs(c - Math.round(c)) < Math.abs(r - Math.round(r));
    const c0 = dik ? sikistir(Math.round(c), 1, sutun - 1) : sikistir(Math.floor(c) - once, 0, sutun - this.DUVAR_BOYU);
    const r0 = dik ? sikistir(Math.floor(r) - once, 0, satir - this.DUVAR_BOYU) : sikistir(Math.round(r), 1, satir - 1);
    return { d: (r0 * sutun + c0) * 2 + (dik ? 1 : 0), var: false };
  },

  // Parmak kalktı: duvarı koyar ya da yıkar
  duvarIsle(hedef) {
    const o = this.o;
    if (!hedef) return;
    const engel = hedef.var ? this.yikmaEngeli(hedef.d) : this.duvarEngeli(hedef.d);
    if (engel) return bildir(engel);
    this.gecmis.push(this.anlik());
    if (!hedef.var) {
      o.duvarlar = [...o.duvarlar, hedef.d];
      o.duvarKondu = [hedef.d];
      o.duvarHak = o.duvarHak.map((n, i) => n - (i === o.sira));
      Efekt.boya();
    } else {
      o.duvarlar = o.duvarlar.filter((d) => d !== hedef.d);
      if (o.duvarKondu.includes(hedef.d)) {
        o.duvarKondu = [];
        o.duvarHak = o.duvarHak.map((n, i) => n + (i === o.sira));
      } else o.kalan -= this.DUVAR_YIKMA;
      Efekt.sil();
    }
    this.duvarModu = false;
  },

  // Geri al için haritanın o anki hali
  anlik() {
    const { kareler, kalan, silinen, duvarlar, duvarHak, duvarKondu } = this.o;
    return { kareler: [...kareler], kalan, silinen: [...silinen], duvarlar, duvarHak, duvarKondu };
  },

  // Haritada çizgi değil tek dokunuş: sipere girecek yeri seçer ya da neden alınamadığını söyler
  dokunuldu(kare) {
    const o = this.o, yer = this.siperYeri(kare);
    if (yer !== undefined) {
      o.siperSecim = [yer, ...o.siperSecim.filter((i) => i !== yer)];
      return;
    }
    if (!o.kalan || !this.kilitliler().has(kare)) return;
    const baskentMi = this.yerinAlani(o.baskentler[1 - o.sira]).includes(kare);
    if (baskentMi && o.tur <= this.BASKENT_KORUMASI) bildir(`İlk ${this.BASKENT_KORUMASI} turda başkente girilemez`);
    else bildir(`Bu ${baskentMi ? "başkent" : "şehir"} siperde, bu tur alınamaz`);
  },

  // Taktik modunda n. sayfanın verdiği kare (şehir ve başkent hariç)
  sayfaKaresi(n) {
    return n * this.SAYFA_KATI + this.SAYFA_EKI;
  },

  // Sayfadan gelen kareye şehir gelirini ve başkentin payını ekler
  hakHesapla(temel) {
    return Math.max(0, temel + this.sehirGeliri() + this.baskentPayi());
  },

  // Sırası gelenin tur başında elinde olan şehirler. Bu tur alınan şehir sonraki turda kazandırır.
  sehirSayisi() {
    const harita = this.turBasi();
    return this.o.sehirler.filter((i) => this.sehirSahibi(i, harita) === this.o.sira + 1).length;
  },

  sehirGeliri() {
    return this.sehirSayisi() * (this.taktikMi() ? this.BOYLAR[this.o.boy].sehirGeliri : this.SEHIR_GELIRI);
  },

  yeniOyunSor(boy, mod = this.o.mod) {
    if (this.suruyorMu() && !confirm("Devam eden oyun silinip yenisi başlasın mı?")) return;
    this.yeniOyun(boy, mod);
  },

  // Dışarıdan gelen oyun bozuksa kabul etme
  gecerliMi(k) {
    const b = k && Object.hasOwn(this.BOYLAR, k.boy) && this.BOYLAR[k.boy];
    const sayilar = (d, enCok) => Array.isArray(d) && d.length <= enCok && d.every((n) => Number.isInteger(n) && n >= 0);
    const rekorMu = (r) => r === null || (sayilar(r, 3) && r.length === 3 && r[0] < 2);
    const kisiMi = (y) =>
      y && (y.ulke === undefined ? Object.hasOwn(this.ESKI_RENK, y.renk) : Object.hasOwn(ULKELER, y.ulke));
    const ulkesi = (y) => y.ulke || this.ESKI_RENK[y.renk];
    const yeniler =
      !!b &&
      (k.oyuncular === undefined ||
        (Array.isArray(k.oyuncular) && k.oyuncular.length === 2 &&
          k.oyuncular.every(kisiMi) && ulkesi(k.oyuncular[0]) !== ulkesi(k.oyuncular[1]))) &&
      (k.sehirler === undefined || (sayilar(k.sehirler, 20) && k.sehirler.every((i) => i < b.sutun * b.satir))) &&
      (k.baskentler === undefined || (sayilar(k.baskentler, 2) && k.baskentler.every((i) => i < b.sutun * b.satir))) &&
      ["siper", "siperSecim"].every((ad) => k[ad] === undefined || (sayilar(k[ad], 20) && k[ad].every((i) => i < b.sutun * b.satir))) &&
      (k.duvarlar === undefined || (sayilar(k.duvarlar, 200) && k.duvarlar.every((d) => this.duvarSigarMi(d, b)))) &&
      (k.duvarKondu === undefined || (sayilar(k.duvarKondu, 1) && k.duvarKondu.every((d) => this.duvarSigarMi(d, b)))) &&
      (k.duvarHak === undefined || (sayilar(k.duvarHak, 2) && k.duvarHak.length === 2)) &&
      (k.teslim === undefined || typeof k.teslim === "boolean") &&
      (k.fetih === undefined || (sayilar(k.fetih, 3) && k.fetih.length === 3)) &&
      (k.haber === undefined || k.haber === null || (sayilar(k.haber, 5) && k.haber.length === 5 && k.haber[0] < 2)) &&
      (k.seri === undefined || (!!k.seri && ["taktik", "sans"].every((m) => sayilar(k.seri[m], 3) && k.seri[m].length === 3))) &&
      (k.sayim === undefined || (sayilar(k.sayim, this.SAYIM_SINIRI) && k.sayim.length >= 2 && k.sayim.length % 2 === 0)) &&
      (k.rekor === undefined || (!!k.rekor && rekorMu(k.rekor.hamle) && rekorMu(k.rekor.kusatma))) &&
      (k.sonHamle === undefined || sayilar(k.sonHamle, b.sutun * b.satir));
    return (
      yeniler && typeof k.kareler === "string" && k.kareler.length === b.sutun * b.satir && /^[0-2]+$/.test(k.kareler) &&
      (k.bas === undefined || (typeof k.bas === "string" && k.bas.length === k.kareler.length)) &&
      ["taktik", "sans"].includes(k.mod) && ["zar", "basla", "kitap", "hamle", "kayip", "bos", "bitti"].includes(k.asama) &&
      [0, 1].includes(k.sira) && sayilar(k.zarlar, 2) && k.zarlar.every((z) => z >= 1 && z <= 6) && sayilar(k.sayfalar, 2) &&
      sayilar(k.silinen, k.kareler.length) && Array.isArray(k.eller) && k.eller.length === 2 && k.eller.every((e) => sayilar(e, 9)) &&
      [k.kalan, k.tur, k.hamleSayisi].every(Number.isInteger) && typeof k.no === "string"
    );
  },

  // 1 ile enFazla arasında, her sayının ihtimali eşit
  rastgele(enFazla) {
    const sinir = Math.floor(2 ** 32 / enFazla) * enFazla;
    let s;
    do s = crypto.getRandomValues(new Uint32Array(1))[0];
    while (s >= sinir);
    return (s % enFazla) + 1;
  },

  kareSayisi(oyuncu) {
    return this.o.kareler.filter((k) => k === oyuncu + 1).length;
  },

  komsular(i) {
    const { sutun, satir } = this.BOYLAR[this.o.boy];
    const c = i % sutun, r = Math.floor(i / sutun), s = [];
    if (c > 0) s.push(i - 1);
    if (c < sutun - 1) s.push(i + 1);
    if (r > 0) s.push(i - sutun);
    if (r < satir - 1) s.push(i + sutun);
    return s;
  },

  alinabilirMi(i) {
    const ben = this.o.sira + 1;
    return this.o.kareler[i] !== ben && this.acikKomsular(i).some((k) => this.o.kareler[k] === ben) && !this.kilitliler().has(i);
  },

  /* ---------- Ana düğme: o anda yapılacak iş ----------
     Zar ve kitap için düğme yok: oyuncu kâğıdın üstündeki zara / kitaba dokunur. */
  anaDugme() {
    if (this.mesgul || !this.izinli()) return;
    const a = this.o.asama;
    if (a === "zar") return this.ulkeSecimiAc();
    if (this.kararAni()) this.kitapCevir();
    else if (a === "basla") {
      this.o.asama = "kitap";
      Efekt.savas();
      this.kaydet();
      this.ciz();
    } else if (a === "bitti") this.yeniOyun(this.o.boy);
    else if (["hamle", "kayip", "bos"].includes(a)) this.turuBitir();
  },

  // Animasyon bitince işi yapar (arada yeni oyun başladıysa yapmaz)
  bekle(ms, is) {
    const no = this.oyunNo;
    const azalt = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => no === this.oyunNo && is(), azalt ? Math.min(ms, 300) : ms);
  },

  /* ---------- Zar ---------- */
  // Küpün, her sayıyı öne getiren duruşu (x, y dönüşü)
  ZAR_DURUS: { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] },

  zarTikla() {
    if (this.mesgul || !this.izinli() || this.o.asama !== "zar") return;
    const sayi = this.rastgele(6);
    this.zarOynat(sayi, () => {
      this.zarAt(sayi);
      this.kaydet();
      this.ciz();
    });
  },

  // Zar animasyonu; bitince "sonra" çalışır (rakibin attığı zarda da kullanılır)
  zarOynat(sayi, sonra) {
    this.mesgul = true;
    // Zar, atan oyuncunun ülkesinden ortaya doğru yuvarlanır (birinci oyuncu sol üstte, ikinci sağ altta)
    const yon = this.o.zarlar.length % 2 ? 1 : -1, tahta = this.el.tahta;
    this.el.zar.style.setProperty("--dx", Math.round(yon * tahta.clientWidth * 0.26) + "px");
    this.el.zar.style.setProperty("--dy", Math.round(yon * tahta.clientHeight * 0.27) + "px");
    this.zarTur = (this.zarTur || 0) + 1;
    this.zarDurdur(sayi);
    this.el.zar.classList.remove("atiliyor");
    void this.el.zar.offsetWidth; // Zıplama her atışta baştan başlasın
    this.el.zar.classList.add("atiliyor");
    Efekt.zarAt(this.ZAR_SURESI / 1000);
    this.ciz();
    this.bekle(this.ZAR_SURESI, () => {
      this.mesgul = false;
      sonra();
    });
  },

  // Zarı kuş bakışı gösterir: gelen sayı üstte, zar hafif yamuk durur
  zarDurdur(sayi) {
    const [x, y] = this.ZAR_DURUS[sayi], tur = this.zarTur || 0;
    this.el.kup.style.transform = `rotateX(${tur * 1080 + x}deg) rotateY(${tur * 720 + y}deg)`;
    this.el.zar.style.setProperty("--don", this.rastgele(41) - 21 + "deg");
    this.el.zar.classList.add("kusbakisi");
  },

  zarAt(sayi = this.rastgele(6)) {
    const o = this.o;
    if (o.zarlar.length === 2) o.zarlar = []; // Eşitlikten sonra baştan
    o.zarlar.push(sayi);
    o.sira = o.zarlar.length % 2;
    if (o.zarlar.length < 2 || o.zarlar[0] === o.zarlar[1]) return;
    o.sira = o.zarlar[0] > o.zarlar[1] ? 0 : 1;
    o.asama = "basla";
  },

  /* ---------- Kitap ---------- */
  // Kitabın parçaları: arka kapak, sağ ve sol sayfa, çevrilen yapraklar, ön kapak
  kitapKur() {
    const parca = (sinif, ...ic) => {
      const p = document.createElement("span");
      p.className = sinif;
      p.append(...ic);
      return p;
    };
    const k = (this.kitap = { sag: parca("cilt-sayfa cilt-sag"), sol: parca("cilt-sayfa cilt-sol"), yapraklar: [] });
    for (let i = 0; i < this.YAPRAK; i++) {
      const on = parca("cilt-sayfa cilt-on"), arka = parca("cilt-sayfa cilt-arka");
      const yaprak = parca("cilt-yaprak", on, arka);
      yaprak.style.setProperty("--sag-z", this.YAPRAK - i + 1 + "px"); // Sağda ilk yaprak üstte
      yaprak.style.setProperty("--sol-z", i + 2 + "px"); // Solda son yaprak üstte
      yaprak.style.setProperty("--no", i);
      k.yapraklar.push({ on, arka, yaprak });
    }
    const kapak = parca("cilt-kapak", parca("cilt-kapak-on"), parca("cilt-kapak-ic"));
    this.el.cilt.append(parca("cilt-serit"), parca("cilt-alt"), k.sag, k.sol, ...k.yapraklar.map((y) => y.yaprak), kapak);
  },

  // Sayfanın altına numarasını yazar (son rakam vurgulu)
  sayfaYaz(sayfa, no) {
    sayfa.replaceChildren();
    if (!no) return;
    const yazi = String(no), numara = document.createElement("span"), son = document.createElement("b");
    numara.className = "cilt-no";
    son.textContent = yazi.slice(-1);
    numara.append(yazi.slice(0, -1), son);
    sayfa.append(numara);
  },

  // Taktik modu: oyuncu elindeki sayfalardan birini seçer
  sayfaSec(n) {
    const o = this.o;
    if (this.taktikMi() && o.asama === "kitap" && o.eller[o.sira].includes(n)) this.kitapCevir(n);
  },

  // Seçilen sayfayı elden düşer ve hamle hakkını verir
  sayfaOyna(n) {
    const o = this.o;
    o.sayfalar = [n];
    o.eller[o.sira] = o.eller[o.sira].filter((s) => s !== n);
    if (!o.eller[o.sira].length) o.eller[o.sira] = this.yeniEller()[0]; // Dokuzu da bitti: yeni deste
    o.bas = o.kareler.join("");
    o.siperSecim = [];
    o.duvarKondu = [];
    if (this.DUVARLAR[n] && !this.baskentDustuMu()) o.duvarHak = o.duvarHak.map((d, i) => d + (i === o.sira ? this.DUVARLAR[n] : 0));
    o.kalan = this.hakHesapla(this.sayfaKaresi(n));
    o.asama = "hamle";
  },

  // Kitap ortaya gelip açılır (ilk sayfa) ya da açıkken ileri çevrilir (ikinci sayfa).
  // secilen: Taktik modunda oyuncunun seçtiği sayfa
  kitapCevir(secilen) {
    const o = this.o;
    if (this.mesgul || !this.izinli() || o.asama !== "kitap" || (this.taktikMi() && !secilen)) return;
    const ilkMi = !o.sayfalar.length;
    if (ilkMi && !secilen && !o.cift) o.cift = this.sayfaCifti();
    if (!ilkMi && !o.ikinci) o.ikinci = this.rastgele(this.SAYFA);
    this.kaydet(); // Sayfayı yenileyip yeniden çekmek işe yaramasın
    this.kitapOynat(secilen || (ilkMi ? o.cift[0] : o.ikinci), () => {
      if (secilen) this.sayfaOyna(secilen);
      else this.sayfaAc();
      this.kaydet();
    });
  },

  // Kitap animasyonu: yeni sayfa açılınca "sonra" çalışır, sonra gerekiyorsa kitap kapanır
  // (rakibin açtığı sayfada da kullanılır)
  kitapOynat(yeni, sonra) {
    const o = this.o, ilkMi = !o.sayfalar.length;
    this.mesgul = true;

    // Yeni sayfa en altta bekler, yapraklar üstünden çevrilince görünür
    const k = this.kitap;
    k.yapraklar.forEach(({ on, arka }) => [on, arka].forEach((s) => this.sayfaYaz(s, null)));
    if (!ilkMi) this.sayfaYaz(k.yapraklar[0].on, o.sayfalar[0]);
    this.sayfaYaz(k.yapraklar[this.YAPRAK - 1].arka, yeni - 1);
    this.sayfaYaz(k.sag, yeni);

    const acilma = ilkMi ? this.KAPAK_SURESI : 0;
    this.el.cilt.style.setProperty("--acilma", acilma + "ms");
    this.el.cilt.classList.toggle("ilk", ilkMi);
    this.el.cilt.classList.add("cevriliyor");
    this.kitapAcik = true;
    Efekt.sayfaCevir(this.YAPRAK, acilma / 1000);
    this.ciz();

    this.bekle(acilma + this.YAPRAK_SURESI + (this.YAPRAK - 1) * this.YAPRAK_ARASI, () => {
      this.el.cilt.classList.remove("cevriliyor", "ilk");
      sonra();
      if (this.o.asama === "kitap") {
        this.mesgul = false; // Karar anı: dur ya da devam et
        return this.ciz();
      }
      // İkinci sayfa: sonuç biraz görünsün, sonra kitap kapanıp yerine dönsün
      this.kitapAcik = true;
      this.ciz();
      this.bekle(this.taktikMi() ? 500 : this.SONUC_SURESI, () => {
        this.kitapAcik = false;
        this.mesgul = false;
        this.ciz();
      });
    });
  },

  // İki sayfayı birlikte seçer: önce kayıp olup olmayacağı belirlenir (3'te 1),
  // sonra buna uyan bir çift gelene kadar rastgele sayfa çekilir
  sayfaCifti() {
    const kayip = this.rastgele(this.KAYIP_ORANI) === 1;
    let a, b;
    do {
      a = this.rastgele(this.SAYFA);
      b = this.rastgele(this.SAYFA);
    } while (a % 10 < b % 10 !== kayip);
    return [a, b];
  },

  sayfaAc() {
    const o = this.o;
    if (!o.sayfalar.length) {
      const [ilk, ikinci] = o.cift || this.sayfaCifti();
      o.sayfalar = [ilk];
      o.ikinci = ikinci; // İkinci sayfa açılana kadar burada bekler
      o.cift = null;
      return;
    }
    o.sayfalar.push(o.ikinci || this.rastgele(this.SAYFA));
    o.ikinci = null;
    o.bas = o.kareler.join(""); // Haritanın tur başındaki hali (sağ tıkla silmek için)
    const fark = this.fark(), hak = this.hakHesapla(fark * 10);
    if (fark >= 0 && hak) {
      o.asama = "hamle";
      o.kalan = hak;
      if (fark) Efekt.iyi();
    } else if (fark < 0) {
      o.asama = "kayip";
      o.kalan = this.kayipMiktari();
      Efekt.kotu();
    } else o.asama = "bos";
  },

  // Zarın ve kitabın o anki hali
  sahneCiz() {
    const o = this.o, { zar, cilt } = this.el;
    zar.classList.toggle("gizli", !["zar", "basla"].includes(o.asama));
    zar.disabled = this.mesgul || !this.izinli() || o.asama !== "zar";
    const siradaMi = o.asama === "kitap" && !this.mesgul && !this.taktikMi() && this.izinli();
    cilt.disabled = !siradaMi;
    cilt.classList.toggle("acik", !!this.kitapAcik);
    this.el.sahne.classList.toggle("karanlik", !!this.kitapAcik); // Kitap açılınca harita kararır
    cilt.classList.toggle("bekliyor", siradaMi && !this.kitapAcik);
    // Kâğıdın yanında yer yoksa (telefon) kitap sadece gerektiğinde görünür, haritayı kapatmaz
    cilt.classList.toggle("sakli", !this.kitapAcik && !(o.asama === "kitap" && !this.taktikMi()) && !(this.yanBos && ["kitap", "hamle", "kayip", "bos"].includes(o.asama)));
    cilt.setAttribute("aria-label", this.kararAni() ? "İkinci sayfayı aç" : "Kitabı aç");
    if (this.kitapAcik && !cilt.classList.contains("cevriliyor") && o.sayfalar.length) {
      const no = o.sayfalar[o.sayfalar.length - 1];
      this.sayfaYaz(this.kitap.sag, no);
      this.sayfaYaz(this.kitap.sol, no - 1);
    }
  },

  fark() {
    const [a, b] = this.o.sayfalar;
    return (a % 10) - (b % 10);
  },

  // Eksi gelince silinecek kare: farkın 10 katı, ama en fazla tur başındaki karelerin yarısı.
  // Böylece kimse sadece kötü sayı yüzünden elenmez.
  kayipMiktari() {
    const ben = String(this.o.sira + 1);
    const benim = [...this.o.bas].filter((k) => k === ben).length;
    return Math.min(-this.fark() * 10, Math.floor(benim / 2));
  },

  // İlk sayfadan sonra karar verilebilir mi?
  kararAni() {
    return !this.taktikMi() && this.o.asama === "kitap" && this.o.sayfalar.length === 1;
  },

  // Riske girmeden ilk rakamın katı kadar kareyi garanti al
  dur() {
    const o = this.o;
    if (this.mesgul || !this.izinli() || !this.kararAni()) return;
    o.bas = o.kareler.join("");
    o.ikinci = null;
    o.kalan = this.hakHesapla((o.sayfalar[0] % 10) * this.DUR_KATI);
    o.asama = o.kalan ? "hamle" : "bos";
    this.kitapAcik = false;
    this.kaydet();
    this.ciz();
  },

  turuBitir() {
    const o = this.o;
    if (o.asama === "kayip" && o.kalan > 0) return;
    if (o.asama === "hamle" && o.kalan > 0 && !confirm(`${o.kalan} hamlen daha var. Yine de turu bitireyim mi?`)) return;
    if (!this.taktikMi()) {
      this.turKaydi();
      Efekt.turBitti();
    } else {
      const alinan = this.kusatma().simdi, siper = this.siperler(), baskent = o.baskentler[o.sira];
      const dusmustu = !o.ekTur && this.baskentDustuMu();
      alinan.forEach((i) => (o.kareler[i] = o.sira + 1));
      // Düşen başkentini bu tur geri alan, rakibinin sonraki turunda onu kaybetmez
      if (dusmustu && this.baskentSahibi(baskent, o.kareler) === o.sira + 1) siper.push(baskent);
      o.siper = siper;
      o.siperSecim = [];
      if (alinan.length) {
        bildir(`${this.OYUNCULAR[o.sira].ad} kuşattı: +${alinan.length} kare`);
        Efekt.kusatma();
      }
      else Efekt.turBitti();
      this.turKaydi(alinan.length);
      const bitti = !this.kareSayisi(1 - o.sira);
      const sureDoldu = o.hamleSayisi + 1 >= this.BOYLAR[o.boy].turSiniri * 2;
      if (sureDoldu && !bitti && !o.ekTur) {
        // Son sözü hep ikinci oyuncu söylemesin: başlayan kısa bir hamle daha yapar
        o.ekTur = true;
        o.sira = 1 - o.sira;
        o.asama = "hamle";
        o.sayfalar = [];
        o.duvarKondu = [];
        o.silinen = [];
        o.bas = o.kareler.join("");
        o.kalan = this.BOYLAR[o.boy].sonHamle;
        o.hamleSayisi++;
        this.gecmis = [];
        this.cizgi = null;
        this.kaydet();
        return this.ciz();
      }
      if (bitti || sureDoldu) {
        const fark = this.kareSayisi(0) - this.kareSayisi(1);
        o.sureDoldu = !bitti;
        o.berabere = !bitti && fark === 0;
        this.bitir(fark >= 0 ? 0 : 1);
        this.kaydet();
        return this.ciz();
      }
    }
    o.sira = 1 - o.sira;
    o.asama = "kitap";
    o.sayfalar = [];
    o.silinen = []; // Soluk izler tur bitince kaybolur
    o.kalan = 0;
    o.hamleSayisi++;
    o.tur = Math.floor(o.hamleSayisi / 2) + 1;
    this.gecmis = [];
    this.cizgi = null;
    this.kaydet();
    this.ciz();
  },

  // Biten hamleyi yazar: rakibe gösterilecek kareler ve oyun sonu özeti için sayılar
  turKaydi(kusatma = 0) {
    const o = this.o;
    o.sonHamle = o.kareler.flatMap((k, i) => (k !== Number(o.bas[i]) ? [i] : []));
    const alinan = o.sonHamle.filter((i) => o.kareler[i] === o.sira + 1).length;
    const say = (kosul) => o.sonHamle.filter(kosul).length, rakip = String(2 - o.sira);
    o.haber = [o.sira, say((i) => o.kareler[i] === o.sira + 1 && o.bas[i] === "0"), say((i) => o.bas[i] === rakip), say((i) => !o.kareler[i]), kusatma];
    // Bu hamleyle el değiştiren şehir ve başkentler
    const alindi = (orta, sahibi) => orta !== undefined && [o.kareler, o.bas].map((h) => this[sahibi](orta, h) === o.sira + 1).join() === "true,false";
    const [kendi, onun] = [o.sira, 1 - o.sira].map((n) => Number(alindi(o.baskentler[n], "baskentSahibi")));
    o.fetih = [o.sehirler.filter((i) => alindi(i, "sehirSahibi")).length, kendi, onun];
    const rekor = (ad, sayi) => sayi > (o.rekor[ad] ? o.rekor[ad][1] : 0) && (o.rekor[ad] = [o.sira, sayi, o.tur]);
    rekor("hamle", alinan);
    rekor("kusatma", kusatma);
    o.sayim = [...o.sayim, this.kareSayisi(0), this.kareSayisi(1)].slice(-this.SAYIM_SINIRI);
  },

  // Rakibin son hamlesi: sıra yeni gelince, oyuncu sayfasını açana kadar gösterilir
  sonHamleKareleri() {
    const o = this.o;
    const sonSoz = o.ekTur && o.asama === "hamle" && o.kalan === this.BOYLAR[o.boy].sonHamle;
    return o.asama === "kitap" || sonSoz ? o.sonHamle : [];
  },

  // Oyun sürüyor mu: zarlar atılıp başlandı, henüz bitmedi
  suruyorMu() {
    return !["bitti", "zar", "basla"].includes(this.o.asama);
  },

  // Sırası gelen oyunu bırakır, rakibi kazanır
  teslimOl() {
    const o = this.o;
    if (this.mesgul || !this.izinli() || !this.suruyorMu()) return;
    const ben = this.OYUNCULAR[o.sira].ad, rakip = this.OYUNCULAR[1 - o.sira].ad;
    if (!confirm(`${ben} teslim olsun mu? ${rakip} oyunu kazanır.`)) return;
    if (o.asama === "kitap") o.bas = o.kareler.join(""); // Bu tur henüz bir şey yapmadı
    this.turKaydi();
    o.teslim = true;
    this.kitapAcik = false;
    this.bitir(1 - o.sira);
    this.kaydet();
    this.ciz();
  },

  bitir(kazanan) {
    this.o.seri[this.o.mod][this.o.berabere ? 2 : kazanan]++;
    this.o.asama = "bitti";
    this.o.sira = kazanan;
    this.o.kalan = 0;
    this.o.silinen = [];
    this.o.siper = [];
    this.gecmis = [];
    this.cizgi = null;
    if (this.o.berabere) Efekt.beraberlik();
    else Efekt.galibiyet();
  },

  // Kâğıdın kenarından, "duvar" oyuncusunun karelerine basmadan ulaşılabilen kareler
  kenardanUlasilan(k, duvar) {
    const gezilen = new Set(), sirada = [];
    const ekle = (i) => {
      if (k[i] === duvar || gezilen.has(i)) return;
      gezilen.add(i);
      sirada.push(i);
    };
    k.forEach((_, i) => this.komsular(i).length < 4 && ekle(i)); // Kenardan başla
    while (sirada.length) this.komsular(sirada.pop()).forEach(ekle);
    return gezilen;
  },

  // Sırası gelen oyuncunun çevresini kapattığı, duvara yakınlık sırasıyla.
  // Kâğıdın kenarından, oyuncunun karelerine basmadan ulaşılamayan yerler kuşatılmıştır.
  kusatma() {
    const k = this.o.kareler, ben = this.o.sira + 1, gezilen = this.kenardanUlasilan(k, ben), kilitli = this.kilitliler();
    // Kalanlar kuşatılmış demektir. Duvara değenlerden içeriye doğru sırala
    const ic = new Set(k.flatMap((sahip, i) => (sahip !== ben && !gezilen.has(i) && !kilitli.has(i) ? [i] : [])));
    const sirali = [...ic].filter((i) => this.komsular(i).some((n) => k[n] === ben));
    sirali.forEach((i) => ic.delete(i));
    for (let s = 0; s < sirali.length; s++) {
      this.komsular(sirali[s]).forEach((n) => ic.delete(n) && sirali.push(n));
    }
    // simdi: bu tur bitince alınacaklar, sonra: çember kapalı kalırsa sonraki turlarda
    return { simdi: sirali.slice(0, this.KUSATMA_HIZI), sonra: sirali.slice(this.KUSATMA_HIZI) };
  },

  /* ---------- Kare boyama ---------- */
  // Kareyi alır ya da bırakır; olduysa true döner
  kareIsle(i) {
    const o = this.o, ben = o.sira + 1, eski = o.kareler[i];
    if (o.kalan <= 0) return false;
    if (o.asama === "hamle") {
      if (!this.alinabilirMi(i)) return false;
      o.kareler[i] = ben;
      o.silinen = o.silinen.filter((j) => j !== i);
    } else if (o.asama === "kayip") {
      if (eski !== ben) return false;
      o.kareler[i] = 0;
    } else return false;
    o.kalan--;
    if (eski && eski !== ben && !o.kareler.includes(eski)) {
      this.turKaydi();
      this.bitir(o.sira);
    }
    return true;
  },

  // Sağ tık: bu tur değişen kareyi tur başındaki haline döndürür, hakkı geri verir.
  // Önceki turlardan kalan karelere dokunmaz.
  kareSil(i) {
    const o = this.o;
    if (!["hamle", "kayip"].includes(o.asama) || o.kareler[i] === Number(o.bas[i])) return false;
    const eskiHali = (j) => {
      o.kareler[j] = Number(o.bas[j]);
      o.kalan++;
      if (o.asama === "hamle") o.silinen.push(j); // Haritada soluk iz bırakır
    };
    eskiHali(i);
    if (o.asama === "hamle") this.kopanlar().forEach(eskiHali);
    return true;
  },

  // Bu tur alınıp da silme yüzünden ülkeye bağlantısı kalmayan kareler.
  // Bunlar da geri alınır; yoksa köprü kurup köprüyü silerek uzağa bedava gidilebilirdi.
  kopanlar() {
    const o = this.o, ben = o.sira + 1;
    const bagli = new Set(), sirada = [];
    const ekle = (i) => {
      if (o.kareler[i] !== ben || bagli.has(i)) return;
      bagli.add(i);
      sirada.push(i);
    };
    o.kareler.forEach((_, i) => Number(o.bas[i]) === ben && ekle(i));
    // Bu tur konan duvar sayılmaz: önce kare alınıp sonra arkasına duvar çekilmiş olabilir
    const duvarlar = o.duvarlar.filter((d) => !o.duvarKondu.includes(d));
    while (sirada.length) this.acikKomsular(sirada.pop(), duvarlar).forEach(ekle);
    return o.kareler.flatMap((k, i) => (k === ben && !bagli.has(i) ? [i] : []));
  },

  geriAl() {
    if (!this.izinli()) return;
    const son = this.gecmis.pop();
    if (!son) return;
    Object.assign(this.o, son);
    this.kaydet();
    this.ciz();
  },

  // Dokunulan yerin sütunu ve satırı
  yerBul(e) {
    const { sutun, satir } = this.BOYLAR[this.o.boy];
    const { x, y } = this.oranBul(e), g = this.gorus, d = this.gorunen();
    return { c: Math.floor((g.x + x * d.x) * sutun), r: Math.floor((g.y + y * d.y) * satir) };
  },

  // Dokunulan yerin tahtadaki oranı: sol üst köşe 0, sağ alt köşe 1
  oranBul(e) {
    const k = this.el.tahta.getBoundingClientRect();
    return { x: (e.clientX - k.left) / k.width, y: (e.clientY - k.top) / k.height };
  },

  /* ---------- Yakınlaştırma ----------
     gorus: z kaç kat yakın, x ve y görünen yerin sol üst köşesi (haritaya oranla)
     pay: tahta, haritanın 1 kat halinden kaç kat geniş ve uzun (boyutla). Tahta haritayla aynı boydaysa 1 */
  gorus: { z: 1, x: 0, y: 0 },
  pay: { x: 1, y: 1 },
  parmaklar: new Map(), // Tahtaya dokunan parmaklar

  // Tahtada haritanın ne kadarı görünüyor (haritaya oranla, 1'den büyükse kenarda boşluk var)
  gorunen(z = this.gorus.z) {
    return { x: this.pay.x / z, y: this.pay.y / z };
  },

  zSinirla(z) {
    return Math.min(this.EN_YAKIN, Math.max(1, z));
  },

  gorusSinirla(z, x, y) {
    z = this.zSinirla(z);
    const d = this.gorunen(z);
    // Harita tahtadan küçükse ortada durur, büyükse kenarından dışarı çıkılmaz
    const sinirla = (n, g) => (g >= 1 ? (1 - g) / 2 : Math.min(1 - g, Math.max(0, n)));
    return { z, x: sinirla(x, d.x), y: sinirla(y, d.y) };
  },

  gorusAyarla(z, x, y) {
    this.gorus = this.gorusSinirla(z, x, y);
    this.yakinCiz();
    this.cizimIste();
  },

  // Tahtadaki "yer" noktasının altındaki kare yerinde kalacak şekilde yakınlaşır
  yakinlas(z, yer) {
    z = this.zSinirla(z);
    const g = this.gorus, once = this.gorunen(), sonra = this.gorunen(z);
    this.gorusAyarla(z, g.x + yer.x * (once.x - sonra.x), g.y + yer.y * (once.y - sonra.y));
  },

  // Parmak ekrandan hızlı haber verir (saniyede 240 kez olabilir): ekran başına bir çizim yeter
  cizimIste() {
    if (this.cizimBekliyor) return;
    this.cizimBekliyor = true;
    requestAnimationFrame(() => {
      this.cizimBekliyor = false;
      this.tahtaCiz();
    });
  },

  yakinCiz() {
    const { z } = this.gorus, yakin = z > 1, yazi = yakin ? "Haritanın tamamını göster" : "Ülkeme yaklaş";
    this.el.yakin.classList.toggle("secili", yakin);
    this.el.yakin.title = yazi;
    this.el.yakin.setAttribute("aria-label", yazi);
    this.el.uzaklas.disabled = !yakin;
    this.el.yaklas.disabled = z >= this.EN_YAKIN;
  },

  // + ve −: görünen yerin ortasına göre
  adimla(kat) {
    const z = this.gorus.z * kat;
    this.yakinlas(z < 1.1 ? 1 : z, { x: 0.5, y: 0.5 });
  },

  // Düğme: sırası gelenin ülkesine yaklaşır, yakınken haritanın tamamına döner
  yakinDugme() {
    if (this.gorus.z > 1) return this.gorusAyarla(1, 0, 0);
    const { sutun, satir } = this.BOYLAR[this.o.boy], z = 2.5, d = this.gorunen(z);
    let c = 0, r = 0, adet = 0;
    this.o.kareler.forEach((k, i) => {
      if (k !== this.o.sira + 1) return;
      c += (i % sutun) + 0.5;
      r += Math.floor(i / sutun) + 0.5;
      adet++;
    });
    this.gorusAyarla(z, c / adet / sutun - d.x / 2, r / adet / satir - d.y / 2);
  },

  tekerlek(e) {
    const g = this.gorus;
    if (!e.ctrlKey && g.z === 1) return; // Sayfa normal kaysın
    e.preventDefault();
    if (this.cizgi) return;
    if (e.ctrlKey) return this.yakinlas(g.z * Math.exp(-e.deltaY * 0.004), this.oranBul(e));
    const t = this.el.tahta, d = this.gorunen();
    this.gorusAyarla(g.z, g.x + (e.deltaX / t.clientWidth) * d.x, g.y + (e.deltaY / t.clientHeight) * d.y);
  },

  /* ---------- Parmaklar ----------
     İki parmak yakınlaştırır ve kaydırır. Tek parmak boyar; boyanacak yer yoksa
     (sıra rakipte, hamle bitti ya da uzak bir yere basıldı) yakındaki haritayı kaydırır. */
  // Ekrandaki parmakların ortası ve iki parmak varsa aralarındaki uzaklık
  parmakOlc() {
    const p = [...this.parmaklar.values()].slice(0, 2), a = p[0], b = p[p.length - 1];
    return { ...this.oranBul({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }), uzaklik: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
  },

  // Kaydırma ya da yakınlaştırma, parmakların şu anki yerinden başlar
  tutmaBasla() {
    this.tutma = { bas: this.parmakOlc(), gorus: this.gorus, parmak: Math.min(2, this.parmaklar.size) };
  },

  // Dokunulan yerde (parmak payıyla bir kare çevresinde) bu sırada değişebilecek bir kare var mı?
  boyanirMi({ c, r }) {
    const o = this.o, { sutun, satir } = this.BOYLAR[o.boy], ben = o.sira + 1;
    if (this.mesgul || !this.izinli() || !["hamle", "kayip"].includes(o.asama)) return false;
    if (this.duvarModu) return true;
    if (!this.silgi && c >= 0 && r >= 0 && c < sutun && r < satir && this.siperYeri(r * sutun + c) !== undefined) return true;
    if (!this.silgi && o.kalan <= 0) return false;
    for (let y = Math.max(0, r - 1); y <= Math.min(satir - 1, r + 1); y++)
      for (let x = Math.max(0, c - 1); x <= Math.min(sutun - 1, c + 1); x++) {
        const i = y * sutun + x;
        if (this.silgi ? o.kareler[i] !== Number(o.bas[i]) : o.kareler[i] === ben || (o.asama === "hamle" && this.alinabilirMi(i))) return true;
      }
    return false;
  },

  parmakBasti(e) {
    if (e.target.closest("button")) return; // Zar ve kitap
    if (e.pointerType === "touch") {
      if (e.isPrimary) this.parmaklar.clear();
      this.parmaklar.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.parmaklar.size === 2) this.cizgiBirak();
      if (this.parmaklar.size > 1) return this.tutmaBasla();
      this.tutma = null;
      if (this.gorus.z > 1 && !this.boyanirMi(this.yerBul(e))) return this.tutmaBasla();
    }
    if (e.target === this.el.tahta) this.cizgiBasla(e);
  },

  parmakOynadi(e) {
    const parmak = this.parmaklar.get(e.pointerId);
    if (parmak) Object.assign(parmak, { x: e.clientX, y: e.clientY });
    if (!this.tutma) return this.cizgiSurdur(e);
    if (!parmak) return;
    const { bas, gorus, parmak: adet } = this.tutma, simdi = this.parmakOlc();
    const z = adet === 2 ? this.zSinirla((gorus.z * simdi.uzaklik) / bas.uzaklik) : gorus.z;
    const once = this.gorunen(gorus.z), sonra = this.gorunen(z);
    this.gorusAyarla(z, gorus.x + bas.x * once.x - simdi.x * sonra.x, gorus.y + bas.y * once.y - simdi.y * sonra.y);
  },

  parmakKalkti(e) {
    this.parmaklar.delete(e.pointerId);
    if (this.tutma) {
      // İki parmaktan biri kalktıysa kalan parmak kaydırmayı sürdürür
      if (this.parmaklar.size) this.tutmaBasla();
      else this.tutma = null;
    }
    this.cizgiBitir(e);
  },

  // İkinci parmak değdi: ilk parmağın az önce yanlışlıkla boyadığı geri alınır, uzun çizgi kalır
  cizgiBirak() {
    const cizgi = this.cizgi;
    if (!cizgi) return;
    if (cizgi.duvar) {
      this.cizgi = null;
      return this.ciz();
    }
    if (cizgi.bekle) {
      // Daha hiçbir şey boyanmadı
      clearTimeout(cizgi.bekle);
      this.cizgi = null;
      return;
    }
    if (performance.now() - cizgi.zaman > 400) return this.cizgiBitir({ pointerId: cizgi.no });
    Object.assign(this.o, cizgi.once);
    this.cizgi = null;
    this.ciz();
  },

  cizgiBasla(e) {
    if (this.mesgul || !this.izinli() || this.cizgi || ![0, 2].includes(e.button) || !["hamle", "kayip"].includes(this.o.asama)) return;
    e.preventDefault();
    try { this.el.tahta.setPointerCapture(e.pointerId); } catch {}
    if (this.duvarModu && e.button === 0) {
      this.cizgi = { no: e.pointerId, duvar: true, hedef: this.duvarBul(e) };
      return this.cizimIste();
    }
    const yer = this.yerBul(e);
    this.cizgi = {
      no: e.pointerId, yer, ilk: yer, sil: e.button === 2 || !!this.silgi, degisti: false, zaman: performance.now(),
      once: this.anlik(),
    };
    // Dokunuşta ilk kare azıcık bekler: ikinci parmak gelirse oyuncu yakınlaştırıyordur
    if (e.pointerType === "touch") this.cizgi.bekle = setTimeout(() => this.ilkKare(), this.IKINCI_PARMAK);
    else this.yolBoya([this.cizgi.yer]);
  },

  ilkKare() {
    if (!this.cizgi || !this.cizgi.bekle) return;
    clearTimeout(this.cizgi.bekle);
    this.cizgi.bekle = 0;
    this.yolBoya([this.cizgi.yer]);
  },

  cizgiSurdur(e) {
    if (!this.cizgi || e.pointerId !== this.cizgi.no || this.cizgi.bekle) return;
    if (this.cizgi.duvar) {
      this.cizgi.hedef = this.duvarBul(e);
      return this.cizimIste();
    }
    // Hızlı sürükleyince arada atlanan kareleri de gez (hep kenardan komşuya geçerek)
    const hedef = this.yerBul(e), yol = [];
    let { c, r } = this.cizgi.yer;
    while (c !== hedef.c || r !== hedef.r) {
      const dc = hedef.c - c, dr = hedef.r - r;
      if (Math.abs(dc) >= Math.abs(dr)) c += Math.sign(dc);
      else r += Math.sign(dr);
      yol.push({ c, r });
    }
    if (!yol.length) return;
    this.cizgi.yer = hedef;
    this.yolBoya(yol);
  },

  yolBoya(yol) {
    const { sutun, satir } = this.BOYLAR[this.o.boy];
    let degisti = false, dusman = false;
    for (const { c, r } of yol) {
      if (c < 0 || r < 0 || c >= sutun || r >= satir) continue;
      const i = r * sutun + c;
      const eski = this.o.kareler[i];
      if (!(this.cizgi && this.cizgi.sil ? this.kareSil(i) : this.kareIsle(i))) continue;
      degisti = true;
      if (eski) dusman = true;
    }
    if (!degisti) return;
    if (this.cizgi) this.cizgi.degisti = true;
    if (this.o.asama === "bitti") this.kaydet();
    else if (this.o.asama !== "hamle" || (this.cizgi && this.cizgi.sil)) Efekt.sil();
    else if (dusman) Efekt.saldir();
    else Efekt.boya();
    this.ciz();
  },

  cizgiBitir(e) {
    if (!this.cizgi || e.pointerId !== this.cizgi.no) return;
    if (this.cizgi.duvar) {
      const { hedef } = this.cizgi;
      this.cizgi = null;
      if (e.type === "pointerup") this.duvarIsle(hedef);
      this.kaydet();
      return this.ciz();
    }
    if (this.cizgi.bekle && e.type === "pointerup") {
      // Çok kısa dokunuş ya da hızlı çizgi
      this.ilkKare();
      this.cizgiSurdur(e);
    }
    clearTimeout(this.cizgi.bekle);
    const { ilk, yer, sil, degisti, once } = this.cizgi, { sutun, satir } = this.BOYLAR[this.o.boy];
    if (degisti) this.gecmis.push(once);
    else if (!sil && ilk.c === yer.c && ilk.r === yer.r && ilk.c >= 0 && ilk.r >= 0 && ilk.c < sutun && ilk.r < satir) this.dokunuldu(ilk.r * sutun + ilk.c);
    this.cizgi = null;
    this.kaydet();
    this.ciz();
  },

  /* ---------- Ekran ---------- */
  boyutla() {
    const genislik = this.el.kutu.clientWidth - 16; // Haritanın çerçevesine yer kalsın
    if (genislik <= 0 || !this.o) return; // Oyun ekranı kapalı
    const { sutun, satir } = this.BOYLAR[this.o.boy];
    let en, boy;
    if (this.doldur) {
      // Telefondaki oyun ekranı: tahta boş yerin hepsini kaplar, harita içine sığar
      en = genislik;
      boy = Math.max(60, this.el.kutu.clientHeight - 16);
      const kare = Math.min(en / sutun, boy / satir);
      this.pay = { x: en / (kare * sutun), y: boy / (kare * satir) };
    } else {
      // Tahta, düğmelerle birlikte ekrana sığsın
      const ustAlt = 414; // Haritanın üstünde ve altında kalan her şeyin boyu
      const kare = Math.max(7, Math.min(genislik / sutun, (window.innerHeight - ustAlt) / satir, 26));
      en = Math.floor(kare * sutun);
      boy = Math.floor(kare * satir);
      this.pay = { x: 1, y: 1 };
    }
    const { z, x, y } = this.gorus;
    this.gorus = this.gorusSinirla(z, x, y);
    const oran = window.devicePixelRatio || 1;
    const t = this.el.tahta;
    t.style.width = en + "px";
    t.style.height = boy + "px";
    // Kitap: kâğıdın yanında yer varsa orada, yoksa kâğıdın sağ kenarında durur
    const sayfaEn = Math.round(Math.min(170, en * 0.38, boy * 0.4)), kucuk = sayfaEn * 0.6;
    this.yanBos = (genislik - en) / 2 >= kucuk + 16;
    const sahne = this.el.sahne.style;
    sahne.width = en + "px";
    sahne.height = boy + "px";
    sahne.setProperty("--sayfa-en", sayfaEn + "px");
    sahne.setProperty("--kitap-yeri", Math.round(en / 2 + (this.yanBos ? 14 : -kucuk - 6)) + "px");
    // Aynı boydaysa dokunma: tuvali her karede yeniden kurmak telefonu yavaşlatır
    const w = Math.round(en * oran), h = Math.round(boy * oran);
    if (t.width !== w) t.width = w;
    if (t.height !== h) t.height = h;
    this.tahtaCiz();
    this.ozetCiz(genislik);
  },

  ciz() {
    const o = this.o, oyuncu = this.OYUNCULAR[o.sira];
    // Sıra değişince silgi kapanır ve haritanın tamamı görünür (rakibin hamlesi gözden kaçmasın)
    const hamleNo = `${o.no} ${o.hamleSayisi}`;
    if (this.hamleNo !== hamleNo) {
      // Her oyuncunun en son baktığı yer, kendi hamlesinde geri gelsin diye saklanır
      if (this.gorusOyunu !== o.no) this.sonGorus = [];
      else this.sonGorus[this.gorusSira] = this.gorus;
      this.gorusOyunu = o.no;
      this.gorusSira = o.sira;
      this.gorusDonsun = true;
      this.hamleNo = hamleNo;
      this.silgi = false;
      this.duvarModu = false;
      this.gorus = this.gorusSinirla(1, 0, 0);
      this.tutma = null;
    }
    // Boyama başlayınca geçen hamledeki yakınlığa dön (oyuncu bu arada kendisi yakınlaştırmadıysa)
    if (this.gorusDonsun && ["hamle", "kayip"].includes(o.asama) && !this.kitapAcik && this.izinli()) {
      this.gorusDonsun = false;
      if (this.gorus.z === 1 && this.sonGorus[o.sira]) this.gorus = this.sonGorus[o.sira];
    }
    this.yakinCiz();
    this.el.oyun.style.setProperty("--woc-renk", oyuncu.renk);

    // Kare sayıları ve paylaşım çubuğu
    const sayilar = this.OYUNCULAR.map((_, n) => this.kareSayisi(n));
    sayilar.forEach((s, n) => {
      this.el.skorlar[n].textContent = s;
      this.el.skorlar[n].closest(".woc-taraf").classList.toggle("sirada", n === o.sira);
    });
    this.OYUNCULAR.forEach((y, n) => {
      const yer = this.el.adlar[n];
      if (yer.dataset.ulke === y.ulke) return;
      yer.dataset.ulke = y.ulke;
      yer.replaceChildren(Bayrak.yap(y.ulke, 54));
      yer.setAttribute("aria-label", y.ad + " bayrağı");
      this.el.skorlar[n].nextElementSibling.textContent = y.ad; // Sayının altında ülkenin adı
    });
    this.el.haber.textContent = this.haberYaz();
    this.el.cubuk.style.background = this.OYUNCULAR[0].renk;
    this.el.cubuk.parentElement.style.background = this.OYUNCULAR[1].renk;
    this.el.cubuk.style.width = (100 * sayilar[0]) / (sayilar[0] + sayilar[1]) + "%";

    const sinir = this.BOYLAR[o.boy].turSiniri;
    this.el.tur.textContent = this.taktikMi() ? `${Math.min(o.tur, sinir)}/${sinir}` : o.tur;
    const hak = this.turHakki();
    this.el.hak.parentElement.classList.toggle("bos", !hak);
    this.el.hak.style.width = hak ? (100 * o.kalan) / hak + "%" : "0";

    this.el.teslim.classList.toggle("gizli", !this.suruyorMu());
    this.el.teslim.disabled = this.mesgul || !this.izinli();
    this.kutulariCiz();
    let { durum, hesap, dugme } = this.yazilar(oyuncu.ad);
    const bende = this.izinli();
    if (!bende) {
      dugme = "Sıra rakibinde";
      if (o.asama === "zar") hesap = "Rakibin ülkesini seçip zar atacak";
      if (o.asama === "kitap") hesap = this.kararAni() ? `${o.sayfalar[0] % 10} geldi. Rakibin karar veriyor` : "Rakibin sayfa seçiyor";
    }
    this.el.durum.textContent = durum;
    this.el.hesap.textContent = hesap;
    this.el.ana.textContent = dugme;
    this.el.ana.disabled = this.mesgul || !bende || (o.asama === "kayip" && o.kalan > 0);
    this.el.geri.disabled = !bende || !this.gecmis.length;
    // Silgi, bilgisayardaki sağ tıkın telefondaki karşılığı. Kayıp turunda silineni geri koyar
    this.el.silgi.classList.toggle("gizli", !bende || !["hamle", "kayip"].includes(o.asama));
    this.el.silgi.classList.toggle("secili", !!this.silgi);
    this.el.silgi.setAttribute("aria-pressed", !!this.silgi);
    this.el.silgi.textContent = o.asama === "kayip" ? "Geri koy" : "Silgi";
    // Duvar: elde duvar varken koymak, haritada duvar varken yıkmak için
    this.el.duvar.classList.toggle("gizli", !bende || !this.taktikMi() || o.asama !== "hamle" || !(o.duvarHak[o.sira] || o.duvarlar.length));
    this.el.duvar.classList.toggle("secili", !!this.duvarModu);
    this.el.duvar.setAttribute("aria-pressed", !!this.duvarModu);
    this.el.duvar.textContent = `Duvar ${o.duvarHak[o.sira]}`;
    // Karar anında "Geri al"ın yerine "Dur" düğmesi gelir
    const karar = this.kararAni() && bende;
    this.el.geri.classList.toggle("gizli", karar);
    this.el.dur.classList.toggle("gizli", !karar);
    this.el.dur.disabled = this.mesgul;
    if (karar) {
      const garanti = this.hakHesapla((o.sayfalar[0] % 10) * this.DUR_KATI);
      this.el.dur.textContent = garanti ? `Dur: ${garanti} kare` : "Dur: boş geç";
    }
    document.querySelectorAll(".woc-boy").forEach((d) => d.classList.toggle("secili", d.dataset.boy === o.boy));
    // Kitap sırasında düğmeye gerek yok, kâğıdın üstündekine dokunulur
    this.el.ana.classList.toggle("woc-gorunmez", bende && o.asama === "kitap" && !o.sayfalar.length);
    this.ellerCiz();
    this.kisileriCiz();
    this.boyutla();
    this.sahneCiz();
  },

  // Bu turun başında verilen hamle (ya da silinecek kare) sayısı: kalan hamle göstergesi için
  turHakki() {
    const o = this.o;
    if (!["hamle", "kayip"].includes(o.asama)) return 0;
    if (o.ekTur) return this.BOYLAR[o.boy].sonHamle;
    if (o.asama === "kayip") return this.kayipMiktari();
    if (this.taktikMi()) return this.hakHesapla(this.sayfaKaresi(o.sayfalar[0]));
    return this.hakHesapla(o.sayfalar.length === 1 ? (o.sayfalar[0] % 10) * this.DUR_KATI : this.fark() * 10);
  },

  // Taktik modu: seçilecek sayfalar (düğmelerin yerinde)
  ellerCiz() {
    const o = this.o;
    const secim = this.taktikMi() && o.asama === "kitap" && this.izinli();
    this.el.el.classList.toggle("gizli", !secim);
    this.el.ana.classList.toggle("gizli", secim);
    if (secim) this.el.geri.classList.add("gizli");
    const ek = secim ? this.sehirGeliri() + this.baskentPayi() : 0;
    [...this.el.el.children].forEach((d) => {
      const n = Number(d.dataset.sayfa), kare = this.sayfaKaresi(n) + ek;
      d.disabled = this.mesgul || !o.eller[o.sira].includes(n);
      d.lastElementChild.textContent = kare; // Şehir geliri ve başkent cezasıyla birlikte
      const siper = secim ? this.siperHakki(n) : 0;
      const duvar = secim && !this.baskentDustuMu() ? this.DUVARLAR[n] || 0 : 0;
      d.dataset.siper = siper || "";
      d.dataset.duvar = duvar || "";
      d.setAttribute("aria-label", `${n}. sayfa, ${kare} kare${siper ? `, ${siper} yer sipere girer` : ""}${duvar ? `, ${duvar} duvar kazandırır` : ""}`);
    });
    document.querySelectorAll(".woc-mod").forEach((d) => d.classList.toggle("secili", d.dataset.mod === o.mod));
    document.querySelectorAll(".woc-kural").forEach((u) => u.classList.toggle("gizli", u.dataset.mod !== o.mod));
  },

  // Haritanın üstündeki satır: son hamlede ne oldu
  haberYaz() {
    const o = this.o, [bir, iki] = this.OYUNCULAR;
    if (o.teslim) return `${this.OYUNCULAR[1 - o.sira].ad} teslim oldu!`;
    const silinen = this.OYUNCULAR.find((_, n) => !this.kareSayisi(n));
    if (silinen) return `${silinen.ad} haritadan silindi!`;
    if (!o.haber) return `${bir.ad} ile ${iki.ad} savaşta`;
    const [kim, bos, dusman, kayip, kusatma] = o.haber;
    const ad = this.OYUNCULAR[kim].ad, rakip = this.OYUNCULAR[1 - kim];
    if (kayip) return `${ad} ${kayip} karesini kaybetti`;
    const [sehir, kendi, onun] = o.fetih;
    if (onun) return `${ad}, ${rakip.den} başkenti ve ${dusman} kare aldı!`;
    if (kendi) return `${ad} başkentini geri aldı`;
    if (dusman) return `${ad}, ${rakip.den} ${kusatma ? "kuşatmayla " : ""}${dusman} kare aldı${sehir ? `, ${sehir} şehir ele geçirdi` : ""}`;
    if (bos) return `${ad} ${bos} kare büyüdü${sehir ? `, ${sehir} şehir aldı` : ""}`;
    return `${ad} yerinde kaldı`;
  },

  /* ---------- Skor ve ülkeler ---------- */
  ulkeSecimiAc() {
    const kutu = this.el.kisiler.closest("details");
    kutu.open = true;
    this.menuAc();
    const azalt = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.kisi[this.o.sira].satir.scrollIntoView({ behavior: azalt ? "auto" : "smooth", block: "center" });
  },

  seriSifirla() {
    if (this.mesgul || !this.izinli() || !confirm("Bu modun galibiyet skoru sıfırlansın mı?")) return;
    this.o.seri[this.o.mod] = [0, 0, 0];
    this.kaydet();
    this.ciz();
  },

  kisileriKur() {
    this.kisi = [0, 1].map((n) => {
      const satir = document.createElement("div");
      satir.className = "woc-kisi";
      const baslik = document.createElement("b"), ulkeler = document.createElement("div");
      ulkeler.className = "woc-ulkeler";
      const dugmeler = Object.entries(ULKELER).map(([anahtar, u]) => {
        const d = document.createElement("button");
        d.className = "woc-ulke";
        d.dataset.ulke = anahtar;
        d.setAttribute("aria-label", `${n + 1}. oyuncu: ${u.ad}`);
        d.append(Bayrak.yap(anahtar, 42), u.ad);
        d.style.borderBottomColor = u.renk; // Haritadaki rengi
        d.addEventListener("click", () => this.ulkeDegistir(n, anahtar));
        return d;
      });
      ulkeler.append(...dugmeler);
      satir.append(baslik, ulkeler);
      return { satir, baslik, dugmeler };
    });
    this.kisiNotu = document.createElement("small");
    this.el.kisiler.append(...this.kisi.map((k) => k.satir), this.kisiNotu);
  },

  // Ülkeler sadece zar aşamasında seçilir, oyun başlayınca kilitlenir
  kisiDegisirMi(n) {
    return this.o.asama === "zar" && !this.mesgul && this.izinli() && this.benimMi(n);
  },

  ulkeDegistir(n, ulke) {
    const { oyuncular } = this.o;
    if (this.kisiDegisirMi(n) && ulke !== oyuncular[1 - n].ulke) {
      oyuncular[n].ulke = ulke;
      this.kaydet();
    }
    this.ciz();
  },

  kisileriCiz() {
    const { oyuncular, seri, mod } = this.o, [bir, iki] = this.OYUNCULAR, s = seri[mod];
    this.el.seri.textContent = `${this.taktikMi() ? "Taktik" : "Şanslı"} skoru: ${bir.ad} ${s[0]} – ${s[1]} ${iki.ad}, berabere ${s[2]}`;
    this.el.sifirla.disabled = this.mesgul || !this.izinli() || !s.some(Boolean);
    this.kisi.forEach(({ satir, baslik, dugmeler }, n) => {
      const acik = this.kisiDegisirMi(n);
      satir.classList.toggle("gizli", !this.benimMi(n));
      baslik.textContent = this.benimMi(1 - n) ? `${n + 1}. oyuncunun ülkesi` : "Senin ülken";
      dugmeler.forEach((d) => {
        const secili = d.dataset.ulke === oyuncular[n].ulke;
        d.classList.toggle("secili", secili);
        d.setAttribute("aria-pressed", secili);
        d.disabled = !acik || d.dataset.ulke === oyuncular[1 - n].ulke;
      });
    });
    this.kisiNotu.textContent = this.o.asama !== "zar" ? "Oyun başladıktan sonra ülke değiştirilemez. Yeni oyunda yeniden seçebilirsiniz."
      : this.izinli() ? "Alttaki çizgi, ülkenin haritadaki rengi." : "Zar atma sırası sana gelince seçebilirsin.";
  },

  /* ---------- Oyun sonu özeti ---------- */
  ozetCiz(genislik) {
    const o = this.o, kutu = this.el.ozet, acik = o.asama === "bitti" && o.sayim.length >= 4;
    kutu.classList.toggle("gizli", !acik);
    this.ozetDegisti(acik);
    const [bir, iki] = this.OYUNCULAR;
    // Aynı özet zaten çiziliyse dokunma (açık tablo kapanmasın)
    const anahtar = acik ? [o.no, o.sayim.length, genislik, bir.ad, bir.renk, iki.ad, iki.renk].join("|") : "";
    if (this.ozetAnahtar === anahtar) return;
    this.ozetAnahtar = anahtar;
    if (!acik) return kutu.replaceChildren();

    const yap = (tur, sinif, ...ic) => {
      const e = document.createElement(tur);
      if (sinif) e.className = sinif;
      e.append(...ic);
      return e;
    };
    const son = o.sayim.length / 2 - 1;
    const seriler = [0, 1].map((n) => o.sayim.filter((_, i) => i % 2 === n));
    // j. noktanın adı. Kayıt sınıra dayandıysa ya da yarıda başladıysa da doğru tur çıksın diye sondan sayılır
    const adi = (j) => {
      const hamle = o.hamleSayisi + 1 - (son - j);
      return hamle <= 0 ? "Başlangıç" : o.ekTur && j === son ? "Son hamle" : `Tur ${Math.ceil(hamle / 2)}`;
    };
    const aciklama = yap("div", "woc-aciklama", ...this.OYUNCULAR.map((y) => {
      const cizgi = yap("i");
      cizgi.style.background = y.renk;
      return yap("span", "", cizgi, y.ad);
    }));
    const rekor = (baslik, r, yoksa) => yap("p", "", yap("b", "", baslik + ": "), r ? `${this.OYUNCULAR[r[0]].ad}, ${r[2]}. turda ${r[1]} kare` : yoksa);
    const tablo = yap("table", "", yap("tr", "", yap("th", "", "Hamle"), yap("th", "", bir.ad), yap("th", "", iki.ad)));
    seriler[0].forEach((s, j) => tablo.append(yap("tr", "", yap("td", "", adi(j)), yap("td", "", String(s)), yap("td", "", String(seriler[1][j])))));
    const grafik = yap("div", "woc-grafik");
    kutu.replaceChildren(
      yap("h2", "", "Oyun özeti: kare sayıları"), aciklama, grafik,
      rekor("En çok kare alınan tur", o.rekor.hamle, "yok"),
      ...(this.taktikMi() ? [rekor("En büyük kuşatma", o.rekor.kusatma, "kimse kuşatma yapmadı")] : []),
      yap("details", "woc-tablo", yap("summary", "", "Tablo olarak göster"), yap("div", "", tablo))
    );
    this.grafikCiz(grafik, seriler, adi);
  },

  grafikCiz(kutu, seriler, adi) {
    const en = kutu.clientWidth, boy = 180, sol = 34, sag = 38, ust = 12, alt = 22, son = seriler[0].length - 1;
    const enCok = Math.max(...seriler[0], ...seriler[1]);
    const adim = [25, 50, 100, 200, 250, 500, 1000].find((a) => enCok / a <= 4) || 1000, tavan = Math.ceil(enCok / adim) * adim;
    const X = (j) => sol + (j * (en - sol - sag)) / son, Y = (s) => boy - alt - (s * (boy - ust - alt)) / tavan;
    const ekle = (ata, tur, ozellik, yazi) => {
      const e = document.createElementNS("http://www.w3.org/2000/svg", tur);
      Object.entries(ozellik).forEach(([k, v]) => e.setAttribute(k, v));
      if (yazi !== undefined) e.textContent = yazi;
      ata.append(e);
      return e;
    };
    const svg = ekle(kutu, "svg", { width: en, height: boy, role: "img", "aria-label": "Oyun boyunca iki oyuncunun kare sayıları" });
    for (let s = 0; s <= tavan; s += adim) {
      ekle(svg, "line", { class: "izgara", x1: sol, x2: en - sag, y1: Y(s), y2: Y(s) });
      ekle(svg, "text", { x: sol - 6, y: Y(s) + 4, "text-anchor": "end" }, s);
    }
    ekle(svg, "text", { x: sol, y: boy - 5 }, adi(0));
    ekle(svg, "text", { x: en - sag, y: boy - 5, "text-anchor": "end" }, adi(son));
    // Son değerler çizgi uçlarında yazar; çok yakınlarsa birbirinden ayrılır
    const uc = seriler.map((s) => Y(s[son])), orta = (uc[0] + uc[1]) / 2;
    if (Math.abs(uc[0] - uc[1]) < 14) {
      const m = Math.min(boy - alt - 7, Math.max(ust + 7, orta)), ustte = uc[0] <= uc[1] ? 0 : 1;
      uc[ustte] = m - 7;
      uc[1 - ustte] = m + 7;
    }
    const imlec = ekle(svg, "line", { class: "imlec", y1: ust, y2: boy - alt, visibility: "hidden" });
    const noktalar = seriler.map((s, n) => {
      const renk = this.OYUNCULAR[n].renk;
      const points = s.map((d, j) => `${X(j).toFixed(1)},${Y(d).toFixed(1)}`).join(" ");
      ekle(svg, "polyline", { class: "hale", points }); // Koyu renkler koyu panelde kaybolmasın
      ekle(svg, "polyline", { stroke: renk, points });
      ekle(svg, "text", { class: "deger", x: X(son) + 8, y: uc[n] + 4 }, s[son]);
      return ekle(svg, "circle", { r: 4, fill: renk, cx: X(son), cy: Y(s[son]) });
    });

    // Üstüne gelince ya da dokununca o hamlenin sayıları
    const ipucu = document.createElement("div");
    ipucu.className = "woc-ipucu gizli";
    kutu.append(ipucu);
    const goster = (e) => {
      const x = e.clientX - svg.getBoundingClientRect().left;
      const j = Math.min(son, Math.max(0, Math.round(((x - sol) / (en - sol - sag)) * son)));
      imlec.setAttribute("visibility", "visible");
      imlec.setAttribute("x1", X(j));
      imlec.setAttribute("x2", X(j));
      noktalar.forEach((d, n) => { d.setAttribute("cx", X(j)); d.setAttribute("cy", Y(seriler[n][j])); });
      ipucu.textContent = [adi(j), ...this.OYUNCULAR.map((y, n) => `${y.ad}: ${seriler[n][j]}`)].join("\n");
      ipucu.classList.remove("gizli");
      const sola = X(j) > en / 2; // Kutu imlecin boş tarafında dursun
      ipucu.style.left = sola ? "auto" : X(j) + 10 + "px";
      ipucu.style.right = sola ? en - X(j) + 10 + "px" : "auto";
    };
    svg.addEventListener("pointermove", goster);
    svg.addEventListener("pointerdown", goster);
    svg.addEventListener("pointerleave", () => {
      imlec.setAttribute("visibility", "hidden");
      ipucu.classList.add("gizli");
      noktalar.forEach((d, n) => { d.setAttribute("cx", X(son)); d.setAttribute("cy", Y(seriler[n][son])); });
    });
  },

  // Üstteki iki kutu: başta zarlar, sonra kitap sayfalarının oynanan (son) rakamı
  kutulariCiz() {
    const zar = ["zar", "basla"].includes(this.o.asama);
    this.el.sayfalar.forEach((kutu, n) => {
      const deger = (zar ? this.o.zarlar : this.o.sayfalar)[n];
      kutu.classList.toggle("zar", zar);
      kutu.classList.toggle("kapali", deger === undefined);
      kutu.classList.toggle("gizli", n === 1 && !zar && this.taktikMi()); // Taktikte tek sayfa oynanır
      if (deger === undefined) return kutu.replaceChildren(zar || this.o.asama === "kitap" ? "?" : "–");
      const rakam = document.createElement("b");
      rakam.textContent = deger % 10;
      kutu.replaceChildren(rakam);
    });
  },

  yazilar(ad) {
    const o = this.o, sehir = this.sehirSayisi();
    const baskent = this.baskentPayi();
    // Hesap satırındaki şehir ve başkent payı
    const ek = (sehir ? ` + şehir ${this.sehirGeliri()}` : "") + (baskent ? ` ${baskent < 0 ? "−" : "+"} başkent ${Math.abs(baskent)}` : "");
    if (o.asama === "zar") {
      const esit = o.zarlar.length === 2;
      return {
        durum: `${ad} zar atsın`,
        hesap: esit ? "Eşit geldi, yeniden atın" : "Zara dokun, büyük atan başlar",
        dugme: "Ülkeni seç",
      };
    }
    if (o.asama === "basla") {
      const atislar = this.OYUNCULAR.map((oyuncu, n) => `${oyuncu.ad} ${o.zarlar[n]}`).join(", ");
      return { durum: `${ad} başlıyor!`, hesap: `${atislar} attı`, dugme: "Oyuna başla" };
    }
    if (o.teslim) return { durum: `${ad} kazandı!`, hesap: `${this.OYUNCULAR[1 - o.sira].ad} ${o.tur}. turda teslim oldu`, dugme: "Yeni oyun" };
    if (o.asama === "bitti" && o.sureDoldu) {
      const [az, cok] = [this.kareSayisi(0), this.kareSayisi(1)].sort((a, b) => a - b);
      return { durum: o.berabere ? "Berabere!" : `${ad} kazandı!`, hesap: `${o.tur} tur doldu: ${cok} kareye ${az}`, dugme: "Yeni oyun" };
    }
    if (this.taktikMi() && o.asama === "kitap") {
      const paylar = [sehir ? `${sehir} şehir +${this.sehirGeliri()}` : "", baskent > 0 ? `başkent +${baskent}` : ""].filter(Boolean).join(", ");
      const hesap = this.baskentDustuMu() ? `Başkentin düştü: geliri, siper ve duvar yok${paylar ? `, ${paylar}` : ""}`
        : paylar ? `Sayfa seç: ${paylar}` : "Aşağıdan bir sayfa seç";
      return { durum: `Sıra: ${ad}`, hesap, dugme: "" };
    }
    if (this.taktikMi() && o.asama === "hamle") {
      const { simdi, sonra } = this.kusatma();
      let hesap = `Sayfa ${this.sayfaKaresi(o.sayfalar[0])}${ek} = ${this.turHakki()}${ek ? "" : " kare"}`;
      const siperHakki = this.turSiperi();
      if (siperHakki) {
        const adet = this.siperler().length;
        if (!adet) hesap = `Siper: tamamını aldığın ${siperHakki} yer korunur`;
        else if (this.siperAdaylari().length > adet) hesap = `Siper: ${adet} yer. Değiştirmek için birine dokun`;
        else hesap = `Siper: ${adet}/${siperHakki} yer korunacak`;
      }
      if (this.duvarModu) hesap = o.duvarHak[o.sira] && !o.duvarKondu.length ? `Çizgiye dokun: koy. Duvara dokun: yık (${this.DUVAR_YIKMA} kare)` : `Yıkmak için duvara dokun (${this.DUVAR_YIKMA} kare)`;
      if (o.ekTur) hesap = `Oyunun son hamlesi: ${this.BOYLAR[o.boy].sonHamle} kare`;
      if (simdi.length && !this.duvarModu) hesap = `Kuşatma: tur bitince +${simdi.length} kare`;
      if (sonra.length && !o.ekTur && !this.duvarModu) hesap = `Kuşatma: şimdi +${simdi.length}, sonraya ${sonra.length} kare`;
      return { durum: o.kalan ? `${ad}: ${o.kalan} hamle` : `${ad}: hamlen bitti`, hesap, dugme: "Turu bitir" };
    }
    if (o.asama === "bitti") return { durum: `${ad} kazandı!`, hesap: `${o.tur}. turda bitti`, dugme: "Yeni oyun" };
    if (o.asama === "kitap") {
      const ilk = o.sayfalar[0];
      return {
        durum: `Sıra: ${ad}`,
        hesap: ilk === undefined ? "Kenardaki kitaba dokun" : `${ilk % 10} geldi. Dur ya da devam et`,
        dugme: ilk === undefined ? "" : "Devam et",
      };
    }
    const [a, b] = o.sayfalar.map((s) => s % 10);
    if (b === undefined) {
      // İlk sayfada durdu
      const alinan = this.hakHesapla(a * this.DUR_KATI);
      return {
        durum: !alinan ? `${ad}: boş tur` : o.kalan ? `${ad}: ${o.kalan} hamle` : `${ad}: hamlen bitti`,
        hesap: ek && a ? `${a} × ${this.DUR_KATI}${ek} = ${alinan} kare al` : alinan ? ek ? `0${ek} = ${alinan} kare al` : `Durdun: ${a} × ${this.DUR_KATI} = ${alinan} kare al` : "Durdun, bir şey olmadı",
        dugme: "Turu bitir",
      };
    }
    const islem = `${a} − ${b} = ${String(a - b).replace("-", "−")}`;
    if (o.asama === "hamle") return { durum: o.kalan ? `${ad}: ${o.kalan} hamle` : `${ad}: hamlen bitti`, hesap: ek ? `${a} − ${b} → ${(a - b) * 10}${ek} = ${this.turHakki()}` : `${islem} → ${(a - b) * 10} kare al`, dugme: "Turu bitir" };
    if (o.asama === "kayip") return { durum: o.kalan ? `${ad}: ${o.kalan} kare sil` : `${ad}: silme tamam`, hesap: `${islem} → ${this.kayipMiktari()} kare kayıp${this.kayipMiktari() < (b - a) * 10 ? " (en çok yarısı)" : ""}`, dugme: "Turu bitir" };
    return { durum: `${ad}: boş tur`, hesap: `${islem} → bir şey olmadı`, dugme: "Turu bitir" };
  },

  // Soluk iz bırakan kareler: alıp sağ tıkla sildiklerin, kayıp turunda da sildiğin karelerin
  izler() {
    const o = this.o, ben = o.sira + 1;
    if (o.asama === "hamle") return o.silinen;
    if (o.asama === "kayip") return o.kareler.flatMap((kare, i) => (kare !== ben && Number(o.bas[i]) === ben ? [i] : []));
    return [];
  },

  // n. oyuncunun bayrağının duracağı yer: tamamı kendi karesi olan dikdörtgenler
  // arasında bayrağın en büyük sığdığı
  bayrakYeri(n) {
    const o = this.o, { sutun, satir } = this.BOYLAR[o.boy], ben = n + 1;
    // Boyarken bayrak yer değiştirip durmasın: sadece tur başından beri onun olan kareler sayılır
    const boyaniyor = ["hamle", "kayip"].includes(o.asama);
    const sehirler = new Set([...o.sehirler.flatMap((i) => this.alan(i, this.SEHIR_KENARI)), ...o.baskentler.flatMap((i) => this.alan(i, this.BASKENT_KENARI))]); // Bayrak bunların üstünü kapatmasın
    const benim = (i) => o.kareler[i] === ben && !sehirler.has(i) && (!boyaniyor || Number(o.bas[i]) === ben);
    const yukseklik = new Array(sutun + 1).fill(0); // Her sütunda yukarı doğru art arda kaç kare var
    let iyi = null;
    for (let r = 0; r < satir; r++) {
      for (let c = 0; c < sutun; c++) yukseklik[c] = benim(r * sutun + c) ? yukseklik[c] + 1 : 0;
      const yigin = []; // [başladığı sütun, yükseklik]
      for (let c = 0; c <= sutun; c++) {
        let bas = c;
        while (yigin.length && yigin[yigin.length - 1][1] >= yukseklik[c]) {
          const [sol, boy] = yigin.pop(), en = Math.min(c - sol, boy * 1.5);
          const alan = (c - sol) * boy; // Bayrak aynı büyüklükte sığıyorsa geniş yerin ortası seçilir
          if (!iyi || en > iyi.en || (en === iyi.en && alan > iyi.alan)) iyi = { en, alan, c: (sol + c) / 2, r: r + 1 - boy / 2 };
          bas = sol;
        }
        if (yukseklik[c]) yigin.push([bas, yukseklik[c]]);
      }
    }
    return iyi;
  },

  // Ülkenin bayrağı. X, Y: kareyi tuvaldeki yerine çevirir, k: bir karenin boyu
  bayrakCiz(n, X, Y, k) {
    const yer = this.bayrakYeri(n);
    if (!yer) return;
    const x = this.cizim, { sutun } = this.BOYLAR[this.o.boy];
    const en = Math.min(yer.en * 0.56, sutun * 0.42) * k, boy = (en * 2) / 3;
    const sol = X(yer.c) - en / 2, ust = Y(yer.r) - boy / 2, pay = Math.max(1, en * 0.022);
    x.save();
    // Haritaya konmuş bir plaka gibi: gölge, açık çerçeve, koyu dış çizgi
    x.shadowColor = "rgba(0, 0, 0, 0.55)";
    x.shadowBlur = en * 0.12;
    x.shadowOffsetY = en * 0.04;
    x.fillStyle = "#14181a";
    x.fillRect(sol - 2 * pay, ust - 2 * pay, en + 4 * pay, boy + 4 * pay);
    x.shadowColor = "transparent";
    x.fillStyle = "#e6d3a0";
    x.fillRect(sol - pay, ust - pay, en + 2 * pay, boy + 2 * pay);
    Bayrak.ciz(x, this.OYUNCULAR[n].ulke, sol, ust, en);
    x.restore();
  },

  // Başkentlerin çerçevesi. Düşse de rengi, kimin başkenti olduğunu belli eder
  baskentleriCiz(X, Y, k) {
    const x = this.cizim, { sutun } = this.BOYLAR[this.o.boy];
    this.o.baskentler.forEach((orta, n) => {
      const alan = this.alan(orta, this.BASKENT_KENARI), ilk = alan[0], son = alan[alan.length - 1];
      const x0 = X(ilk % sutun), y0 = Y(Math.floor(ilk / sutun)), x1 = X((son % sutun) + 1), y1 = Y(Math.floor(son / sutun) + 1);
      const { koyu, baskent } = this.OYUNCULAR[n];
      x.lineJoin = "round";
      [[koyu, 0.3], [baskent, 0.12]].forEach(([renk, kalin]) => {
        x.strokeStyle = renk;
        x.lineWidth = Math.max(1, k * kalin);
        x.strokeRect(x0, y0, x1 - x0, y1 - y0);
      });
    });
  },

  // Duvarlar: taş örgü. Rakibin son koyduğu sarı çerçeveyle, parmağın altındaki soluk görünür
  duvarlariCiz(X, Y, k) {
    const x = this.cizim, o = this.o, { sutun } = this.BOYLAR[o.boy];
    const ciz = (d, dis, ic) => {
      const i = Math.floor(d / 2), c = i % sutun, r = Math.floor(i / sutun), dik = d % 2;
      const cizgi = (renk, kalin, kesik = []) => {
        x.beginPath();
        x.moveTo(X(c), Y(r));
        x.lineTo(X(dik ? c : c + this.DUVAR_BOYU), Y(dik ? r + this.DUVAR_BOYU : r));
        x.strokeStyle = renk;
        x.lineWidth = Math.max(2, k * kalin);
        x.setLineDash(kesik);
        x.stroke();
        x.setLineDash([]);
      };
      x.lineCap = "square";
      cizgi(dis, 0.5);
      cizgi(ic, 0.3);
      x.lineCap = "butt";
      cizgi("rgba(20, 24, 26, 0.55)", 0.3, [k * 0.07, k * 0.43]); // Taşların arası
    };
    const yeni = o.asama === "kitap" ? o.duvarKondu : [];
    o.duvarlar.forEach((d) => ciz(d, yeni.includes(d) ? "#ffe27a" : "#14181a", "#c4bba6"));
    const hedef = this.cizgi && this.cizgi.duvar && this.cizgi.hedef;
    if (!hedef) return;
    // Yeşil: konur, turuncu: yıkılır, kırmızı: olmaz
    const engel = hedef.var ? this.yikmaEngeli(hedef.d) : this.duvarEngeli(hedef.d);
    ciz(hedef.d, "#14181a", engel ? "#e2452f" : hedef.var ? "#f2a33a" : "#7ed67a");
  },

  // Siperdeki yerler: çelik çerçeve ve sağ üst köşesinde kalkan
  siperleriCiz(X, Y, k) {
    const x = this.cizim, { sutun } = this.BOYLAR[this.o.boy];
    new Set([...this.korunanlar(), ...this.siperler()]).forEach((orta) => {
      const alan = this.yerinAlani(orta), ilk = alan[0], son = alan[alan.length - 1];
      const x0 = X(ilk % sutun), y0 = Y(Math.floor(ilk / sutun)), x1 = X((son % sutun) + 1), y1 = Y(Math.floor(son / sutun) + 1);
      x.lineJoin = "round";
      [["#14181a", 0.42], ["#dfe8ec", 0.24]].forEach(([renk, kalin]) => {
        x.strokeStyle = renk;
        x.lineWidth = Math.max(2, k * kalin);
        x.strokeRect(x0, y0, x1 - x0, y1 - y0);
      });
      const b = Math.max(6, k * 0.72), ox = x1 - k * 0.15, oy = y0 + k * 0.15; // b: kalkanın yarı boyu
      x.beginPath();
      x.moveTo(ox, oy - b);
      x.lineTo(ox + b * 0.8, oy - b * 0.65);
      x.quadraticCurveTo(ox + b * 0.85, oy + b * 0.5, ox, oy + b);
      x.quadraticCurveTo(ox - b * 0.85, oy + b * 0.5, ox - b * 0.8, oy - b * 0.65);
      x.closePath();
      x.fillStyle = "#dfe8ec";
      x.strokeStyle = "#14181a";
      x.lineWidth = Math.max(1.5, k * 0.14);
      x.fill();
      x.stroke();
    });
  },

  // Şehirler: 3×3 alan, ortasında kale burcu.
  // Alınmamış şehir soluk krem durur, çerçevesi kesik çizgilidir; burcun halkası kimin kaç karesini aldığını gösterir.
  // Alınınca krem kalkar, çerçevesi pirinç olur, burcun plakası sahibinin koyu tonuna döner.
  sehirleriCiz(X, Y, k) {
    const x = this.cizim, { sutun } = this.BOYLAR[this.o.boy], b = k * 1.05; // b: plakanın yarıçapı
    const koyu = "#14181a", krem = "#f0dfae", pirinc = "#dcae52";
    this.o.sehirler.forEach((i) => {
      const alan = this.alan(i, this.SEHIR_KENARI), ilk = alan[0], son = alan[alan.length - 1];
      const x0 = X(ilk % sutun), y0 = Y(Math.floor(ilk / sutun));
      const en = X((son % sutun) + 1) - x0, boy = Y(Math.floor(son / sutun) + 1) - y0;
      const sahip = this.OYUNCULAR[this.sehirSahibi(i, this.o.kareler) - 1];
      const cerceve = (renk, kalin, kesik = []) => {
        x.strokeStyle = renk;
        x.lineWidth = Math.max(1.5, k * kalin);
        x.setLineDash(kesik);
        x.strokeRect(x0, y0, en, boy);
        x.setLineDash([]);
      };
      x.lineJoin = "round";
      x.lineCap = "butt";
      x.fillStyle = sahip ? "rgba(255, 240, 196, 0.12)" : "rgba(244, 228, 184, 0.6)";
      x.fillRect(x0, y0, en, boy);
      if (sahip) {
        cerceve(koyu, 0.46);
        cerceve(pirinc, 0.22);
      } else {
        cerceve(krem, 0.2);
        cerceve(koyu, 0.2, [en / 12, en / 12]);
      }

      const ox = x0 + en / 2, oy = y0 + boy / 2;
      const daire = (renk, oran) => {
        x.fillStyle = renk;
        x.beginPath();
        x.arc(ox, oy, b * oran, 0, 7);
        x.fill();
      };
      daire(koyu, 1);
      daire(sahip ? pirinc : krem, 0.9);
      if (!sahip) {
        // Halka: 1. oyuncunun payı tepeden sağa, 2. oyuncununki sola dolar
        this.OYUNCULAR.forEach((oyuncu, n) => {
          const pay = alan.filter((j) => this.o.kareler[j] === n + 1).length / alan.length;
          if (!pay) return;
          x.strokeStyle = oyuncu.renk;
          x.lineWidth = b * 0.2;
          x.beginPath();
          x.arc(ox, oy, b * 0.8, -Math.PI / 2, -Math.PI / 2 + (n ? -1 : 1) * pay * 2 * Math.PI, !!n);
          x.stroke();
        });
      }
      const zemin = sahip ? sahip.koyu : krem;
      daire(zemin, sahip ? 0.76 : 0.68);
      // Burç: üç diş, gövde ve kapı
      const p = b * (sahip ? 1 : 0.88), kutu = (sol, ust, w, h) => x.fillRect(ox + sol * p, oy + ust * p, w * p, h * p);
      x.fillStyle = sahip ? "#fff3cf" : "#2a2116";
      [-0.42, -0.12, 0.18].forEach((sol) => kutu(sol, -0.46, 0.24, 0.28));
      kutu(-0.42, -0.22, 0.84, 0.66);
      x.fillStyle = zemin;
      kutu(-0.12, 0.08, 0.24, 0.36);
    });
  },

  // Savaş haritası: kareli parşömen, düz renkli ülkeler ve bayrakları
  tahtaCiz() {
    const { sutun, satir } = this.BOYLAR[this.o.boy];
    const x = this.cizim, W = this.el.tahta.width, H = this.el.tahta.height;
    const g = this.gorus, d = this.gorunen();
    const X = (c) => Math.round(((c / sutun - g.x) / d.x) * W), Y = (r) => Math.round(((r / satir - g.y) / d.y) * H);
    const k = W / d.x / sutun;
    const kareler = this.o.kareler;

    // Harita tahtadan küçükse kenarda masa görünür
    x.fillStyle = "#1b2122";
    x.fillRect(0, 0, W, H);
    x.fillStyle = "#d9cdb0";
    x.fillRect(X(0), Y(0), X(sutun) - X(0), Y(satir) - Y(0));

    // Kareler sadece boş yerde görünür, ülkeler üstlerini düz renkle kapatır
    x.strokeStyle = "rgba(92, 72, 36, 0.28)";
    x.lineWidth = 1;
    x.beginPath();
    for (let c = 0; c <= sutun; c++) { x.moveTo(X(c) + 0.5, Y(0)); x.lineTo(X(c) + 0.5, Y(satir)); }
    for (let r = 0; r <= satir; r++) { x.moveTo(X(0), Y(r) + 0.5); x.lineTo(X(sutun), Y(r) + 0.5); }
    x.stroke();

    // Alınabilecek kareler hafifçe renklenir
    if (this.o.asama === "hamle" && this.o.kalan > 0) {
      x.fillStyle = this.OYUNCULAR[this.o.sira].renk;
      x.globalAlpha = 0.34;
      kareler.forEach((sahip, i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        if (!sahip && this.alinabilirMi(i)) x.fillRect(X(c), Y(r), X(c + 1) - X(c), Y(r + 1) - Y(r));
      });
      x.globalAlpha = 1;
    }

    this.OYUNCULAR.forEach((oyuncu, n) => {
      const alan = new Path2D(), sinir = new Path2D();
      kareler.forEach((sahip, i) => {
        if (sahip !== n + 1) return;
        const c = i % sutun, r = Math.floor(i / sutun);
        const x0 = X(c), x1 = X(c + 1), y0 = Y(r), y1 = Y(r + 1);
        alan.rect(x0, y0, x1 - x0, y1 - y0);
        // Yanı kendi karesi değilse kalın sınır çizgisi
        if (c === 0 || kareler[i - 1] !== sahip) { sinir.moveTo(x0, y0); sinir.lineTo(x0, y1); }
        if (c === sutun - 1 || kareler[i + 1] !== sahip) { sinir.moveTo(x1, y0); sinir.lineTo(x1, y1); }
        if (r === 0 || kareler[i - sutun] !== sahip) { sinir.moveTo(x0, y0); sinir.lineTo(x1, y0); }
        if (r === satir - 1 || kareler[i + sutun] !== sahip) { sinir.moveTo(x0, y1); sinir.lineTo(x1, y1); }
      });
      x.fillStyle = oyuncu.renk;
      x.fill(alan);
      // Başkentin elde olan kareleri ülkenin alt renginde
      const baskent = this.o.baskentler[n];
      x.fillStyle = oyuncu.baskent;
      if (baskent !== undefined) this.alan(baskent, this.BASKENT_KENARI).forEach((i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        if (kareler[i] === n + 1) x.fillRect(X(c), Y(r), X(c + 1) - X(c), Y(r + 1) - Y(r));
      });
      x.strokeStyle = oyuncu.koyu;
      x.lineWidth = Math.max(1.5, k * 0.14);
      x.lineCap = "round";
      x.stroke(sinir);
    });

    this.baskentleriCiz(X, Y, k);
    this.sehirleriCiz(X, Y, k);
    this.OYUNCULAR.forEach((_, n) => this.bayrakCiz(n, X, Y, k));
    this.siperleriCiz(X, Y, k);
    this.duvarlariCiz(X, Y, k);

    // Kuşatılan bölge: tur bitince alınacak kareler, ortalarında birer noktayla gösterilir
    if (this.taktikMi() && this.o.asama === "hamle") {
      const oyuncu = this.OYUNCULAR[this.o.sira];
      const { simdi, sonra } = this.kusatma();
      // Sonraki turlara kalanlar: sadece hafif renk
      x.fillStyle = oyuncu.renk;
      x.globalAlpha = 0.34;
      sonra.forEach((i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        x.fillRect(X(c), Y(r), X(c + 1) - X(c), Y(r + 1) - Y(r));
      });
      simdi.forEach((i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        x.globalAlpha = 0.55;
        x.fillStyle = oyuncu.renk;
        x.fillRect(X(c), Y(r), X(c + 1) - X(c), Y(r + 1) - Y(r));
        x.globalAlpha = 0.9;
        x.fillStyle = oyuncu.koyu;
        x.beginPath();
        x.arc((X(c) + X(c + 1)) / 2, (Y(r) + Y(r + 1)) / 2, k * 0.13, 0, 7);
        x.fill();
      });
      x.globalAlpha = 1;
    }

    // Rakibin son hamlesinde değişen karelerin çevresine sarı çerçeve
    const degisen = new Set(this.sonHamleKareleri());
    if (degisen.size) {
      const cerceve = new Path2D();
      degisen.forEach((i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        const x0 = X(c), x1 = X(c + 1), y0 = Y(r), y1 = Y(r + 1);
        if (c === 0 || !degisen.has(i - 1)) { cerceve.moveTo(x0, y0); cerceve.lineTo(x0, y1); }
        if (c === sutun - 1 || !degisen.has(i + 1)) { cerceve.moveTo(x1, y0); cerceve.lineTo(x1, y1); }
        if (r === 0 || !degisen.has(i - sutun)) { cerceve.moveTo(x0, y0); cerceve.lineTo(x1, y0); }
        if (r === satir - 1 || !degisen.has(i + sutun)) { cerceve.moveTo(x0, y1); cerceve.lineTo(x1, y1); }
      });
      x.lineCap = "round";
      x.strokeStyle = "#1d1d1f";
      x.lineWidth = Math.max(4, k * 0.36);
      x.stroke(cerceve);
      x.strokeStyle = "#ffe27a";
      x.lineWidth = Math.max(2, k * 0.2);
      x.stroke(cerceve);
    }

    // Bu tur silinen karelerin soluk izi: hafif tarama ve kesik çizgili çerçeve
    const izler = this.izler();
    if (izler.length) {
      const oyuncu = this.OYUNCULAR[this.o.sira];
      const tarama = new Path2D(), cerceve = new Path2D();
      const pay = Math.max(1, k * 0.12);
      izler.forEach((i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        const x0 = X(c), x1 = X(c + 1), y0 = Y(r), y1 = Y(r + 1);
        tarama.moveTo(x0 + pay, y1 - pay);
        tarama.lineTo(x1 - pay, y0 + pay);
        cerceve.rect(x0 + pay, y0 + pay, x1 - x0 - 2 * pay, y1 - y0 - 2 * pay);
      });
      x.strokeStyle = oyuncu.koyu;
      x.lineCap = "butt";
      x.lineWidth = Math.max(1, k * 0.06);
      x.globalAlpha = 0.3;
      x.stroke(tarama);
      x.globalAlpha = 0.5;
      x.setLineDash([k * 0.16, k * 0.12]);
      x.stroke(cerceve);
      x.setLineDash([]);
      x.globalAlpha = 1;
    }
  },
};
