/* ============================================================
   woc.js — War of Countries (WOC).
   Kareli defterde oynanan 2 kişilik ülke savaşı: oyunun kuralları ve ekranı.
   GNLK (aynı cihazda iki kişi) ve online sürüm bu dosyayı ortak kullanır.
   Online kısmı (oda, link, bağlantı) js/online.js, ülkeler ve bayraklar js/ulkeler.js içindedir.

   İki mod var:

   TAKTİK (şans yok, zar sadece kimin başlayacağını belirler)
   - Herkesin elinde 1-9 arası sayfalar var. Sırası gelen birini seçer,
     sayfanın 5 katı kadar kare alır. Dokuzu da bitince hepsi geri gelir.
   - Kuşatma: bir bölgenin çevresi tamamen kapatılırsa (kâğıdın kenarı duvar
     sayılmaz) tur bitince içindeki boş ve düşman kareleri de alınır.
     Tur başına en fazla KUSATMA_HIZI kare dolar, kalanı sonraki turlarda.
   - Tur sınırı dolunca başlayan oyuncu SON_HAMLE karelik bir hamle daha yapar,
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
   ============================================================ */

const Woc = {
  ULKE: 10, // Başlangıç ülkesinin bir kenarı (kare)
  SAYFA: 99, // Kitabın sayfa sayısı
  // Taktik modu
  SAYFA_KATI: 5, // Seçilen sayfanın kaç katı kare alınsın
  // Bu iki sayı bilgisayara oynatılan denemelerle seçildi:
  // kuşatma sınırsız olunca bir ülke tek turda yok oluyor,
  // son hamle olmayınca da ikinci oynayan oyunların dörtte üçünü kazanıyordu.
  KUSATMA_HIZI: 40, // Kuşatılan yerden bir turda en fazla kaç kare alınsın
  SON_HAMLE: 15, // Tur sınırı dolunca başlayan oyuncunun son hamlesi (kare)

  DUR_KATI: 2, // İlk sayfada durunca rakamın kaç katı kare alınsın
  KAYIP_ORANI: 3, // Kaç turda bir kayıp gelsin (3 = üçte bir ihtimal)

  // Animasyon süreleri (ms). css/style.css'teki War of Countries bölümüyle aynı olmalı
  ZAR_SURESI: 1500, // Zarın yuvarlanması
  KAPAK_SURESI: 1250, // Kitabın kayarak ortaya gelip kapağının açılması
  YAPRAK: 5, // Her açışta çevrilen yaprak sayısı
  YAPRAK_SURESI: 550, // Bir yaprağın dönmesi
  YAPRAK_ARASI: 130, // Yapraklar arası gecikme
  SONUC_SURESI: 1300, // İkinci sayfadan sonra kitabın açık kalması

  // Harita boyları: sütun × satır
  BOYLAR: {
    // turSiniri: Taktik modunda oyunun en fazla kaç tur süreceği (her 9 tur bir deste)
    kucuk: { sutun: 21, satir: 30, turSiniri: 18 },
    defter: { sutun: 42, satir: 60, turSiniri: 27 },
  },

  // Haritada boş kare 0, oyuncuların kareleri 1, 2... diye tutulur (OYUNCULAR sırası + 1)
  get OYUNCULAR() {
    const kisiler = (this.o && this.o.oyuncular) || this.ILK_OYUNCULAR;
    const ilkRenk = ULKELER[kisiler[0].ulke].renk;
    return kisiler.map(({ ad, ulke }, n) => {
      const u = ULKELER[ulke];
      // İki ülkenin rengi benziyorsa ikinci oyuncu ülkesinin yedek rengini alır
      return { ...this.RENKLER[n && !this.renkUyarMi(u.renk, ilkRenk) ? u.yedek : u.renk], ulke, ad: u.ad, den: u.den, kisi: ad };
    });
  },
  // ad: oyuncunun kendi adı (boş olabilir)
  ILK_OYUNCULAR: [{ ad: "", ulke: "turkiye" }, { ad: "", ulke: "almanya" }],
  AD_UZUNLUK: 12,

  // Ülkelerin kullandığı renkler (js/ulkeler.js). Renk körleri de ayırt edebilsin diye ölçülerek seçildi
  RENKLER: {
    mavi: { renk: "#2563eb", koyu: "#1e3a8a" },
    kirmizi: { renk: "#e11d48", koyu: "#881337" },
    turkuaz: { renk: "#0d9488", koyu: "#134e4a" },
    hardal: { renk: "#ca8a04", koyu: "#713f12" },
    mor: { renk: "#9333ea", koyu: "#581c87" },
  },
  // 0.14'ten önce ülke yoktu, oyuncu renk seçerdi. O oyunlarda aynı renkteki ülke gelir
  ESKI_RENK: { mavi: "fransa", kirmizi: "turkiye", turkuaz: "italya", hardal: "almanya", mor: "ingiltere" },
  // Aynı renk ya da birbirine çok benzeyen mavi ile mor yan yana olmaz
  renkUyarMi(a, b) {
    return a !== b && [a, b].sort().join() !== "mavi,mor";
  },

  SAYIM_SINIRI: 2000, // Özet grafiği için en fazla kaç sayı saklansın (Şanslı modda oyun çok uzayabilir)
  EN_YAKIN: 4, // Harita en fazla kaç kat yakınlaşsın

  baslat() {
    const al = (ad) => document.getElementById("woc-" + ad);
    this.el = {
      oyun: al("govde"), durum: al("durum"), hesap: al("hesap"), tahta: al("tahta"), kutu: al("tahta-kutu"), sahne: al("sahne"),
      eller: al("eller"), el: al("el"),
      zar: al("zar"), kup: al("kup"), cilt: al("cilt"),
      ana: al("ana"), geri: al("geri"), dur: al("dur"), sayfalar: [al("sayfa-1"), al("sayfa-2")],
      skorlar: [al("skor-1"), al("skor-2")], cubuk: al("cubuk-1"),
      adlar: [al("ad-1"), al("ad-2")], yakin: al("yakin"), silgi: al("silgi"), ozet: al("ozet"),
      seri: al("seri"), sifirla: al("seri-sifirla"), kisiler: al("kisiler"), haber: al("haber"),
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
      this.ciz();
    });
    this.el.yakin.addEventListener("click", () => this.yakinDugme());
    this.el.sifirla.addEventListener("click", () => this.seriSifirla());
    this.kisileriKur();
    // Taktik modunda seçilen sayfalar
    for (let n = 1; n <= 9; n++) {
      const d = document.createElement("button"), kare = document.createElement("small");
      d.className = "woc-sec";
      d.dataset.sayfa = n;
      d.setAttribute("aria-label", `${n}. sayfa, ${n * this.SAYFA_KATI} kare`);
      kare.textContent = n * this.SAYFA_KATI;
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
    const t = this.el.tahta;
    // İki parmak: haritayı yakınlaştırır ve kaydırır
    t.addEventListener("pointerdown", (e) => this.parmakBasti(e));
    t.addEventListener("pointermove", (e) => this.parmakOynadi(e));
    ["pointerup", "pointercancel"].forEach((ad) => t.addEventListener(ad, (e) => this.parmakKalkti(e)));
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

  // Bu cihazdaki kişi, n. oyuncunun adını ve ülkesini değiştirebilir mi?
  benimMi() {
    return true;
  },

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
    o.oyuncular = o.oyuncular.map(({ ad, ulke, renk }) => ({ ad, ulke: ulke || this.ESKI_RENK[renk] }));
    o.seri ||= { taktik: [0, 0, 0], sans: [0, 0, 0] }; // [1. oyuncu, 2. oyuncu, berabere]
    o.sayim ||= [this.kareSayisi(0), this.kareSayisi(1)]; // Her hamleden sonra iki oyuncunun kareleri, art arda
    o.rekor ||= { hamle: null, kusatma: null }; // [oyuncu, kare, tur]
    o.sonHamle ||= []; // Son hamlede değişen kareler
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
    const { sutun, satir } = this.BOYLAR[boy];
    const kareler = new Array(sutun * satir).fill(0);
    this.yerler(sutun, satir).forEach(([c0, r0], n) => {
      for (let r = r0; r < r0 + this.ULKE; r++) for (let c = c0; c < c0 + this.ULKE; c++) kareler[r * sutun + c] = n + 1;
    });
    const { seri, oyuncular } = this.o || {}; // Skor, adlar ve ülkeler yeni oyunda da kalır
    this.o = { seri, oyuncular, boy, mod, eller: this.yeniEller(), kareler, asama: "zar", sira: 0, zarlar: [], sayfalar: [], silinen: [], kalan: 0, tur: 1, hamleSayisi: 0, no: yeniId() };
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

  yeniOyunSor(boy, mod = this.o.mod) {
    const suruyor = !["bitti", "zar", "basla"].includes(this.o.asama);
    if (suruyor && !confirm("Devam eden oyun silinip yenisi başlasın mı?")) return;
    this.yeniOyun(boy, mod);
  },

  // Dışarıdan gelen oyun bozuksa kabul etme
  gecerliMi(k) {
    const b = k && Object.hasOwn(this.BOYLAR, k.boy) && this.BOYLAR[k.boy];
    const sayilar = (d, enCok) => Array.isArray(d) && d.length <= enCok && d.every((n) => Number.isInteger(n) && n >= 0);
    const rekorMu = (r) => r === null || (sayilar(r, 3) && r.length === 3 && r[0] < 2);
    const kisiMi = (y) =>
      y && typeof y.ad === "string" && y.ad.length <= this.AD_UZUNLUK &&
      (y.ulke === undefined ? Object.hasOwn(this.ESKI_RENK, y.renk) : Object.hasOwn(ULKELER, y.ulke));
    const ulkesi = (y) => y.ulke || this.ESKI_RENK[y.renk];
    const yeniler =
      !!b &&
      (k.oyuncular === undefined ||
        (Array.isArray(k.oyuncular) && k.oyuncular.length === 2 &&
          k.oyuncular.every(kisiMi) && ulkesi(k.oyuncular[0]) !== ulkesi(k.oyuncular[1]))) &&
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
    return this.o.kareler[i] !== ben && this.komsular(i).some((k) => this.o.kareler[k] === ben);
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
    Ses.zarAt(this.ZAR_SURESI / 1000);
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
    const kapakYazi = parca("cilt-kapak-yazi", "WAR OF COUNTRIES");
    const kapak = parca("cilt-kapak", parca("cilt-kapak-on", kapakYazi), parca("cilt-kapak-ic"));
    this.el.cilt.append(parca("cilt-alt"), k.sag, k.sol, ...k.yapraklar.map((y) => y.yaprak), kapak);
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
    o.asama = "hamle";
    o.kalan = n * this.SAYFA_KATI;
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
    Ses.sayfaCevir(this.YAPRAK, acilma / 1000);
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
    const fark = this.fark();
    if (fark > 0) {
      o.asama = "hamle";
      o.kalan = fark * 10;
      Ses.eslesme();
    } else if (fark < 0) {
      o.asama = "kayip";
      o.kalan = this.kayipMiktari();
      Ses.eslesmedi();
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
    cilt.classList.toggle("bekliyor", siradaMi && !this.kitapAcik);
    // Kâğıdın yanında yer yoksa (telefon) kitap boyama sırasında çekilir, kareleri kapatmaz
    cilt.classList.toggle("sakli", !this.kitapAcik && o.asama !== "kitap" && !(this.yanBos && ["hamle", "kayip", "bos"].includes(o.asama)));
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
    o.kalan = (o.sayfalar[0] % 10) * this.DUR_KATI;
    o.asama = o.kalan ? "hamle" : "bos";
    this.kitapAcik = false;
    this.kaydet();
    this.ciz();
  },

  turuBitir() {
    const o = this.o;
    if (o.asama === "kayip" && o.kalan > 0) return;
    if (o.asama === "hamle" && o.kalan > 0 && !confirm(`${o.kalan} hamlen daha var. Yine de turu bitireyim mi?`)) return;
    if (!this.taktikMi()) this.turKaydi();
    else {
      const alinan = this.kusatma().simdi;
      alinan.forEach((i) => (o.kareler[i] = o.sira + 1));
      if (alinan.length) {
        bildir(`${this.OYUNCULAR[o.sira].ad} kuşattı: +${alinan.length} kare`);
        Ses.eslesme();
      }
      this.turKaydi(alinan.length);
      const bitti = !this.kareSayisi(1 - o.sira);
      const sureDoldu = o.hamleSayisi + 1 >= this.BOYLAR[o.boy].turSiniri * 2;
      if (sureDoldu && !bitti && !o.ekTur) {
        // Son sözü hep ikinci oyuncu söylemesin: başlayan kısa bir hamle daha yapar
        o.ekTur = true;
        o.sira = 1 - o.sira;
        o.asama = "hamle";
        o.sayfalar = [];
        o.silinen = [];
        o.bas = o.kareler.join("");
        o.kalan = this.SON_HAMLE;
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
    const rekor = (ad, sayi) => sayi > (o.rekor[ad] ? o.rekor[ad][1] : 0) && (o.rekor[ad] = [o.sira, sayi, o.tur]);
    rekor("hamle", alinan);
    rekor("kusatma", kusatma);
    o.sayim = [...o.sayim, this.kareSayisi(0), this.kareSayisi(1)].slice(-this.SAYIM_SINIRI);
  },

  // Rakibin son hamlesi: sıra yeni gelince, oyuncu sayfasını açana kadar gösterilir
  sonHamleKareleri() {
    const o = this.o;
    const sonSoz = o.ekTur && o.asama === "hamle" && o.kalan === this.SON_HAMLE;
    return o.asama === "kitap" || sonSoz ? o.sonHamle : [];
  },

  bitir(kazanan) {
    this.o.seri[this.o.mod][this.o.berabere ? 2 : kazanan]++;
    this.o.asama = "bitti";
    this.o.sira = kazanan;
    this.o.kalan = 0;
    this.o.silinen = [];
    this.gecmis = [];
    this.cizgi = null;
    if (this.o.berabere) Ses.beraberlik();
    else Ses.galibiyet();
  },

  // Sırası gelen oyuncunun çevresini kapattığı, duvara yakınlık sırasıyla.
  // Kâğıdın kenarından, oyuncunun karelerine basmadan ulaşılamayan yerler kuşatılmıştır.
  kusatma() {
    const k = this.o.kareler, ben = this.o.sira + 1, gezilen = new Set();
    const sirada = [];
    const ekle = (i) => {
      if (k[i] === ben || gezilen.has(i)) return;
      gezilen.add(i);
      sirada.push(i);
    };
    k.forEach((_, i) => this.komsular(i).length < 4 && ekle(i)); // Kenardan başla
    while (sirada.length) this.komsular(sirada.pop()).forEach(ekle);
    // Kalanlar kuşatılmış demektir. Duvara değenlerden içeriye doğru sırala
    const ic = new Set(k.flatMap((sahip, i) => (sahip !== ben && !gezilen.has(i) ? [i] : [])));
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
    while (sirada.length) this.komsular(sirada.pop()).forEach(ekle);
    return o.kareler.flatMap((k, i) => (k === ben && !bagli.has(i) ? [i] : []));
  },

  geriAl() {
    if (!this.izinli()) return;
    const son = this.gecmis.pop();
    if (!son) return;
    this.o.kareler = son.kareler;
    this.o.kalan = son.kalan;
    this.o.silinen = son.silinen;
    this.kaydet();
    this.ciz();
  },

  // Dokunulan yerin sütunu ve satırı
  yerBul(e) {
    const { sutun, satir } = this.BOYLAR[this.o.boy];
    const { x, y } = this.oranBul(e), g = this.gorus;
    return { c: Math.floor((g.x + x / g.z) * sutun), r: Math.floor((g.y + y / g.z) * satir) };
  },

  // Dokunulan yerin tahtadaki oranı: sol üst köşe 0, sağ alt köşe 1
  oranBul(e) {
    const k = this.el.tahta.getBoundingClientRect();
    return { x: (e.clientX - k.left) / k.width, y: (e.clientY - k.top) / k.height };
  },

  /* ---------- Yakınlaştırma ----------
     gorus: z kaç kat yakın, x ve y görünen yerin sol üst köşesi (haritaya oranla) */
  gorus: { z: 1, x: 0, y: 0 },
  parmaklar: new Map(), // Tahtaya dokunan parmaklar

  gorusAyarla(z, x, y) {
    z = Math.min(this.EN_YAKIN, Math.max(1, z));
    const sinirla = (n) => Math.min(1 - 1 / z, Math.max(0, n));
    this.gorus = { z, x: sinirla(x), y: sinirla(y) };
    this.yakinCiz();
    this.tahtaCiz();
  },

  yakinCiz() {
    const yakin = this.gorus.z > 1, yazi = yakin ? "Haritanın tamamını göster" : "Haritayı yakınlaştır";
    this.el.yakin.classList.toggle("secili", yakin);
    this.el.yakin.title = yazi;
    this.el.yakin.setAttribute("aria-label", yazi);
  },

  // Düğme: sırası gelenin ülkesine yaklaşır, yakınken haritanın tamamına döner
  yakinDugme() {
    if (this.gorus.z > 1) return this.gorusAyarla(1, 0, 0);
    const { sutun, satir } = this.BOYLAR[this.o.boy], z = 2.5;
    let c = 0, r = 0, adet = 0;
    this.o.kareler.forEach((k, i) => {
      if (k !== this.o.sira + 1) return;
      c += (i % sutun) + 0.5;
      r += Math.floor(i / sutun) + 0.5;
      adet++;
    });
    this.gorusAyarla(z, c / adet / sutun - 0.5 / z, r / adet / satir - 0.5 / z);
  },

  // Tahtadaki "yer" noktası sabit kalacak şekilde yakınlaşır
  tekerlek(e) {
    const g = this.gorus, yer = this.oranBul(e);
    if (!e.ctrlKey && g.z === 1) return; // Sayfa normal kaysın
    e.preventDefault();
    if (this.cizgi) return;
    if (e.ctrlKey) {
      const z = Math.min(this.EN_YAKIN, Math.max(1, g.z * Math.exp(-e.deltaY * 0.004)));
      this.gorusAyarla(z, g.x + yer.x / g.z - yer.x / z, g.y + yer.y / g.z - yer.y / z);
    } else {
      const t = this.el.tahta;
      this.gorusAyarla(g.z, g.x + e.deltaX / t.clientWidth / g.z, g.y + e.deltaY / t.clientHeight / g.z);
    }
  },

  // İki parmağın ortası ve arasındaki uzaklık
  kistirmaOlc() {
    const [a, b] = [...this.parmaklar.values()], orta = this.oranBul({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 });
    return { ...orta, uzaklik: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
  },

  parmakBasti(e) {
    if (e.pointerType === "touch") {
      if (e.isPrimary) this.parmaklar.clear();
      this.parmaklar.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.parmaklar.size === 2) {
        this.cizgiBirak();
        this.kistirma = { bas: this.kistirmaOlc(), gorus: this.gorus };
      }
      if (this.parmaklar.size > 1) return;
      this.kistirma = null;
    }
    this.cizgiBasla(e);
  },

  parmakOynadi(e) {
    const parmak = this.parmaklar.get(e.pointerId);
    if (parmak) Object.assign(parmak, { x: e.clientX, y: e.clientY });
    if (!this.kistirma) return this.cizgiSurdur(e);
    const { bas, gorus } = this.kistirma, simdi = this.kistirmaOlc();
    const z = Math.min(this.EN_YAKIN, Math.max(1, (gorus.z * simdi.uzaklik) / bas.uzaklik));
    this.gorusAyarla(z, gorus.x + bas.x / gorus.z - simdi.x / z, gorus.y + bas.y / gorus.z - simdi.y / z);
  },

  parmakKalkti(e) {
    this.parmaklar.delete(e.pointerId);
    if (this.parmaklar.size < 2) this.kistirma = null;
    this.cizgiBitir(e);
  },

  // İkinci parmak değdi: ilk parmağın az önce yanlışlıkla boyadığı geri alınır, uzun çizgi kalır
  cizgiBirak() {
    const cizgi = this.cizgi;
    if (!cizgi) return;
    if (performance.now() - cizgi.zaman > 400) return this.cizgiBitir({ pointerId: cizgi.no });
    Object.assign(this.o, cizgi.once);
    this.cizgi = null;
    this.ciz();
  },

  cizgiBasla(e) {
    if (this.mesgul || !this.izinli() || this.cizgi || ![0, 2].includes(e.button) || !["hamle", "kayip"].includes(this.o.asama)) return;
    e.preventDefault();
    try { this.el.tahta.setPointerCapture(e.pointerId); } catch {}
    this.cizgi = {
      no: e.pointerId, yer: this.yerBul(e), sil: e.button === 2 || !!this.silgi, degisti: false, zaman: performance.now(),
      once: { kareler: [...this.o.kareler], kalan: this.o.kalan, silinen: [...this.o.silinen] },
    };
    this.yolBoya([this.cizgi.yer]);
  },

  cizgiSurdur(e) {
    if (!this.cizgi || e.pointerId !== this.cizgi.no) return;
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
    let degisti = false;
    for (const { c, r } of yol) {
      if (c < 0 || r < 0 || c >= sutun || r >= satir) continue;
      const i = r * sutun + c;
      if (this.cizgi && this.cizgi.sil ? this.kareSil(i) : this.kareIsle(i)) degisti = true;
    }
    if (!degisti) return;
    if (this.cizgi) this.cizgi.degisti = true;
    if (this.o.asama === "bitti") this.kaydet();
    else Ses.kalem();
    this.ciz();
  },

  cizgiBitir(e) {
    if (!this.cizgi || e.pointerId !== this.cizgi.no) return;
    if (this.cizgi.degisti) this.gecmis.push(this.cizgi.once);
    this.cizgi = null;
    this.kaydet();
    this.ciz();
  },

  /* ---------- Ekran ---------- */
  boyutla() {
    const genislik = this.el.kutu.clientWidth;
    if (!genislik || !this.o) return; // Oyun ekranı kapalı
    const { sutun, satir } = this.BOYLAR[this.o.boy];
    // Tahta, düğmelerle birlikte ekrana sığsın
    const ustAlt = (this.taktikMi() ? 398 : 372) + (this.o.oyuncular.some((y) => y.ad) ? 15 : 0);
    const kare = Math.max(7, Math.min(genislik / sutun, (window.innerHeight - ustAlt) / satir, 26));
    const en = Math.floor(kare * sutun), boy = Math.floor(kare * satir);
    const oran = window.devicePixelRatio || 1;
    const t = this.el.tahta;
    t.style.width = en + "px";
    t.style.height = boy + "px";
    // Kitap: kâğıdın yanında yer varsa orada, yoksa kâğıdın sağ kenarında durur
    const sayfaEn = Math.round(Math.min(110, en * 0.28)), kucuk = sayfaEn * 0.6;
    this.yanBos = (genislik - en) / 2 >= kucuk + 16;
    const sahne = this.el.sahne.style;
    sahne.width = en + "px";
    sahne.height = boy + "px";
    sahne.setProperty("--sayfa-en", sayfaEn + "px");
    sahne.setProperty("--kitap-yeri", Math.round(en / 2 + (this.yanBos ? 14 : -kucuk - 6)) + "px");
    t.width = Math.round(en * oran);
    t.height = Math.round(boy * oran);
    this.tahtaCiz();
    this.ozetCiz(genislik);
  },

  ciz() {
    const o = this.o, oyuncu = this.OYUNCULAR[o.sira];
    // Sıra değişince silgi kapanır ve haritanın tamamı görünür (rakibin hamlesi gözden kaçmasın)
    const hamleNo = `${o.no} ${o.hamleSayisi}`;
    if (this.hamleNo !== hamleNo) {
      this.hamleNo = hamleNo;
      this.silgi = false;
      this.gorus = { z: 1, x: 0, y: 0 };
      this.kistirma = null;
    }
    this.yakinCiz();
    this.el.oyun.style.setProperty("--woc-renk", oyuncu.renk);

    // Kare sayıları ve paylaşım çubuğu
    const sayilar = this.OYUNCULAR.map((_, n) => this.kareSayisi(n));
    sayilar.forEach((s, n) => {
      this.el.skorlar[n].textContent = s;
      this.el.skorlar[n].parentElement.classList.toggle("sirada", n === o.sira);
    });
    this.OYUNCULAR.forEach((y, n) => {
      const yer = this.el.adlar[n], anahtar = y.ulke + "|" + y.kisi;
      if (yer.dataset.kim === anahtar) return;
      yer.dataset.kim = anahtar;
      const kisi = document.createElement("small");
      kisi.textContent = y.kisi;
      yer.replaceChildren(Bayrak.yap(y.ulke, 21), " " + y.ad, ...(y.kisi ? [kisi] : []));
    });
    this.el.haber.textContent = this.haberYaz();
    this.el.cubuk.style.background = this.OYUNCULAR[0].renk;
    this.el.cubuk.parentElement.style.background = this.OYUNCULAR[1].renk;
    this.el.cubuk.style.width = (100 * sayilar[0]) / (sayilar[0] + sayilar[1]) + "%";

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
    this.el.silgi.textContent = o.asama === "kayip" ? "✏️ Geri koy" : "🧽 Silgi";
    // Karar anında "Geri al"ın yerine "Dur" düğmesi gelir
    const karar = this.kararAni() && bende;
    this.el.geri.classList.toggle("gizli", karar);
    this.el.dur.classList.toggle("gizli", !karar);
    this.el.dur.disabled = this.mesgul;
    if (karar) {
      const garanti = (o.sayfalar[0] % 10) * this.DUR_KATI;
      this.el.dur.textContent = garanti ? `✋ Dur: ${garanti} kare` : "✋ Dur: boş geç";
    }
    document.querySelectorAll(".woc-boy").forEach((d) => d.classList.toggle("secili", d.dataset.boy === o.boy));
    // Kitap sırasında düğmeye gerek yok, kâğıdın üstündekine dokunulur
    this.el.ana.classList.toggle("woc-gorunmez", bende && o.asama === "kitap" && !o.sayfalar.length);
    this.ellerCiz();
    this.kisileriCiz();
    this.boyutla();
    this.sahneCiz();
  },

  // Taktik modu: seçilecek sayfalar (düğmelerin yerinde) ve iki oyuncuda kalanlar (üstte)
  ellerCiz() {
    const o = this.o, taktik = this.taktikMi();
    const secim = taktik && o.asama === "kitap" && this.izinli();
    this.el.el.classList.toggle("gizli", !secim);
    this.el.ana.classList.toggle("gizli", secim);
    if (secim) this.el.geri.classList.add("gizli");
    [...this.el.el.children].forEach((d) => (d.disabled = this.mesgul || !o.eller[o.sira].includes(Number(d.dataset.sayfa))));

    this.el.eller.classList.toggle("gizli", !taktik);
    this.el.eller.replaceChildren(
      ...this.OYUNCULAR.map((oyuncu, n) => {
        const satir = document.createElement("span");
        satir.setAttribute("aria-label", `${oyuncu.ad}: kalan sayfalar ${o.eller[n].join(", ")}`);
        for (let s = 1; s <= 9; s++) {
          const rakam = document.createElement("i");
          rakam.textContent = s;
          rakam.classList.toggle("bitti", !o.eller[n].includes(s));
          satir.append(rakam);
        }
        return satir;
      })
    );
    document.querySelectorAll(".woc-mod").forEach((d) => d.classList.toggle("secili", d.dataset.mod === o.mod));
    document.querySelectorAll(".woc-kural").forEach((u) => u.classList.toggle("gizli", u.dataset.mod !== o.mod));
  },

  // Haritanın üstündeki satır: son hamlede ne oldu
  haberYaz() {
    const o = this.o, [bir, iki] = this.OYUNCULAR;
    const silinen = this.OYUNCULAR.find((_, n) => !this.kareSayisi(n));
    if (silinen) return `${silinen.ad} haritadan silindi!`;
    if (!o.haber) return `${bir.ad} ile ${iki.ad} savaşta`;
    const [kim, bos, dusman, kayip, kusatma] = o.haber;
    const ad = this.OYUNCULAR[kim].ad, rakip = this.OYUNCULAR[1 - kim];
    if (kayip) return `${ad} ${kayip} karesini kaybetti`;
    if (dusman) return `${ad}, ${rakip.den} ${kusatma ? "kuşatmayla " : ""}${dusman} kare aldı`;
    if (bos) return `${ad} ${bos} kare büyüdü`;
    return `${ad} yerinde kaldı`;
  },

  /* ---------- Skor, adlar ve ülkeler ---------- */
  ulkeSecimiAc() {
    const kutu = this.el.kisiler.closest("details");
    kutu.open = true;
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
      const satir = document.createElement("div"), ad = document.createElement("input");
      satir.className = "woc-kisi";
      const baslik = document.createElement("b"), ulkeler = document.createElement("div");
      ulkeler.className = "woc-ulkeler";
      ad.type = "text";
      ad.maxLength = this.AD_UZUNLUK;
      ad.autocomplete = "off";
      ad.setAttribute("aria-label", `${n + 1}. oyuncunun adı`);
      ad.addEventListener("change", () => this.kisiDegistir(n, { ad: ad.value.trim().slice(0, this.AD_UZUNLUK) }));
      const dugmeler = Object.entries(ULKELER).map(([anahtar, u]) => {
        const d = document.createElement("button");
        d.className = "woc-ulke";
        d.dataset.ulke = anahtar;
        d.setAttribute("aria-label", `${n + 1}. oyuncu: ${u.ad}`);
        d.append(Bayrak.yap(anahtar, 42), u.ad);
        d.addEventListener("click", () => this.kisiDegistir(n, { ulke: anahtar }));
        return d;
      });
      ulkeler.append(...dugmeler);
      satir.append(baslik, ulkeler, ad);
      return { satir, baslik, ad, dugmeler };
    });
    this.kisiNotu = document.createElement("small");
    this.el.kisiler.append(...this.kisi.map((k) => k.satir), this.kisiNotu);
  },

  kisiDegisirMi(n) {
    return !this.mesgul && this.izinli() && this.benimMi(n);
  },

  kisiDegistir(n, yeni) {
    const { oyuncular } = this.o;
    if (this.kisiDegisirMi(n) && (!yeni.ulke || yeni.ulke !== oyuncular[1 - n].ulke)) {
      oyuncular[n] = { ...oyuncular[n], ...yeni };
      this.kaydet();
    }
    this.ciz();
  },

  kisileriCiz() {
    const { oyuncular, seri, mod } = this.o, [bir, iki] = this.OYUNCULAR, s = seri[mod];
    const adi = (y) => (y.kisi ? `${y.ad} (${y.kisi})` : y.ad);
    this.el.seri.textContent = `${this.taktikMi() ? "Taktik" : "Şanslı"} skoru: ${adi(bir)} ${s[0]} – ${s[1]} ${adi(iki)}, berabere ${s[2]}`;
    this.el.sifirla.disabled = this.mesgul || !this.izinli() || !s.some(Boolean);
    this.kisi.forEach(({ satir, baslik, ad, dugmeler }, n) => {
      const acik = this.kisiDegisirMi(n);
      satir.classList.toggle("gizli", !this.benimMi(n));
      ad.disabled = !acik;
      baslik.textContent = this.benimMi(1 - n) ? `${n + 1}. oyuncunun ülkesi` : "Senin ülken";
      ad.placeholder = "Oyuncu adı (istersen)";
      if (document.activeElement !== ad) ad.value = oyuncular[n].ad;
      dugmeler.forEach((d) => {
        const secili = d.dataset.ulke === oyuncular[n].ulke;
        d.classList.toggle("secili", secili);
        d.setAttribute("aria-pressed", secili);
        d.disabled = !acik || d.dataset.ulke === oyuncular[1 - n].ulke;
      });
    });
    this.kisiNotu.textContent = this.izinli() ? "Haritadaki renk ülkeye göre gelir. İki ülkenin rengi benzerse ikinci oyuncununki değişir." : "Sıra sana gelince değiştirebilirsin.";
  },

  /* ---------- Oyun sonu özeti ---------- */
  ozetCiz(genislik) {
    const o = this.o, kutu = this.el.ozet, acik = o.asama === "bitti" && o.sayim.length >= 4;
    kutu.classList.toggle("gizli", !acik);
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
      ekle(svg, "polyline", { stroke: renk, points: s.map((d, j) => `${X(j).toFixed(1)},${Y(d).toFixed(1)}`).join(" ") });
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

  // Üstteki iki kutu: başta zarlar, sonra kitap sayfaları (son rakam vurgulu)
  kutulariCiz() {
    const zar = ["zar", "basla"].includes(this.o.asama);
    this.el.sayfalar.forEach((kutu, n) => {
      const deger = (zar ? this.o.zarlar : this.o.sayfalar)[n];
      kutu.classList.toggle("zar", zar);
      kutu.classList.toggle("gizli", n === 1 && !zar && this.taktikMi()); // Taktikte tek sayfa oynanır
      if (deger === undefined) return kutu.replaceChildren(zar || this.o.asama === "kitap" ? "?" : "–");
      const yazi = String(deger);
      const son = document.createElement("b");
      son.textContent = yazi.slice(-1);
      kutu.replaceChildren(yazi.slice(0, -1), son);
    });
  },

  yazilar(ad) {
    const o = this.o;
    if (o.asama === "zar") {
      const esit = o.zarlar.length === 2;
      return {
        durum: `${ad} zar atsın`,
        hesap: esit ? "Eşit geldi, yeniden atın" : "Zara dokun, büyük atan başlar",
        dugme: "🏳️ Ülkeni seç",
      };
    }
    if (o.asama === "basla") {
      const atislar = this.OYUNCULAR.map((oyuncu, n) => `${oyuncu.ad} ${o.zarlar[n]}`).join(", ");
      return { durum: `${ad} başlıyor!`, hesap: `${atislar} attı`, dugme: "Oyuna başla" };
    }
    if (o.asama === "bitti" && o.sureDoldu) {
      const sonuc = this.OYUNCULAR.map((oyuncu, n) => `${oyuncu.ad} ${this.kareSayisi(n)}`).join(", ");
      return { durum: o.berabere ? "Berabere!" : `${ad} kazandı! 🎉`, hesap: `${o.tur} tur doldu. ${sonuc}`, dugme: "Yeni oyun" };
    }
    if (this.taktikMi() && o.asama === "kitap") {
      return { durum: `Sıra: ${ad}`, hesap: `Tur ${o.tur}/${this.BOYLAR[o.boy].turSiniri}. Aşağıdan bir sayfa seç`, dugme: "" };
    }
    if (this.taktikMi() && o.asama === "hamle") {
      const { simdi, sonra } = this.kusatma();
      let hesap = `${o.sayfalar[0]}. sayfa × ${this.SAYFA_KATI} = ${o.sayfalar[0] * this.SAYFA_KATI} kare`;
      if (o.ekTur) hesap = `Oyunun son hamlesi: ${this.SON_HAMLE} kare`;
      if (simdi.length) hesap = `Kuşatma: tur bitince +${simdi.length} kare`;
      if (sonra.length && !o.ekTur) hesap = `Kuşatma: şimdi +${simdi.length}, sonraya ${sonra.length} kare`;
      return { durum: o.kalan ? `${ad}: ${o.kalan} hamle` : `${ad}: hamlen bitti`, hesap, dugme: "Turu bitir" };
    }
    if (o.asama === "bitti") return { durum: `${ad} kazandı! 🎉`, hesap: `${o.tur}. turda bitti`, dugme: "Yeni oyun" };
    if (o.asama === "kitap") {
      const ilk = o.sayfalar[0];
      return {
        durum: `Sıra: ${ad}`,
        hesap: ilk === undefined ? `${o.tur}. tur. Kenardaki kitaba dokun` : `${ilk % 10} geldi. Garantiye al ya da risk al`,
        dugme: ilk === undefined ? "" : "📖 Devam et",
      };
    }
    const [a, b] = o.sayfalar.map((s) => s % 10);
    if (b === undefined) {
      // İlk sayfada durdu
      const alinan = a * this.DUR_KATI;
      return {
        durum: !alinan ? `${ad}: boş tur` : o.kalan ? `${ad}: ${o.kalan} hamle` : `${ad}: hamlen bitti`,
        hesap: alinan ? `Durdun: ${a} × ${this.DUR_KATI} = ${alinan} kare al` : "Durdun, bir şey olmadı",
        dugme: "Turu bitir",
      };
    }
    const islem = `${a} − ${b} = ${String(a - b).replace("-", "−")}`;
    if (o.asama === "hamle") return { durum: o.kalan ? `${ad}: ${o.kalan} hamle` : `${ad}: hamlen bitti`, hesap: `${islem} → ${(a - b) * 10} kare al`, dugme: "Turu bitir" };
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

  // n. oyuncunun bayrağının ve adının duracağı yer: tamamı kendi karesi olan
  // dikdörtgenler arasında yazının en büyük sığdığı. oran: etiketin eni / boyu
  etiketYeri(n, oran) {
    const o = this.o, { sutun, satir } = this.BOYLAR[o.boy], ben = n + 1;
    // Boyarken etiket yer değiştirip durmasın: sadece tur başından beri onun olan kareler sayılır
    const boyaniyor = ["hamle", "kayip"].includes(o.asama);
    const benim = (i) => o.kareler[i] === ben && (!boyaniyor || Number(o.bas[i]) === ben);
    const yukseklik = new Array(sutun + 1).fill(0); // Her sütunda yukarı doğru art arda kaç kare var
    let iyi = null;
    for (let r = 0; r < satir; r++) {
      for (let c = 0; c < sutun; c++) yukseklik[c] = benim(r * sutun + c) ? yukseklik[c] + 1 : 0;
      const yigin = []; // [başladığı sütun, yükseklik]
      for (let c = 0; c <= sutun; c++) {
        let bas = c;
        while (yigin.length && yigin[yigin.length - 1][1] >= yukseklik[c]) {
          const [sol, boy] = yigin.pop(), en = Math.min(c - sol, boy * oran);
          const alan = (c - sol) * boy; // Yazı aynı büyüklükte sığıyorsa geniş yerin ortası seçilir
          if (!iyi || en > iyi.en || (en === iyi.en && alan > iyi.alan)) iyi = { en, alan, c: (sol + c) / 2, r: r + 1 - boy / 2 };
          bas = sol;
        }
        if (yukseklik[c]) yigin.push([bas, yukseklik[c]]);
      }
    }
    return iyi;
  },

  // Ülkenin bayrağı ve altında adı. X, Y: kareyi tuvaldeki yerine çevirir, k: bir karenin boyu
  etiketCiz(n, X, Y, k) {
    const x = this.cizim, oyuncu = this.OYUNCULAR[n], { sutun } = this.BOYLAR[this.o.boy];
    x.save();
    x.textAlign = "center";
    x.textBaseline = "middle";
    const yaziTipi = (p) => `700 ${p}px system-ui, sans-serif`;
    // Ölçüler yazı boyuna göre: bayrak 2 en, 4/3 boy; altında 1,2 boyunda yazı
    x.font = yaziTipi(100);
    const adEn = x.measureText(oyuncu.ad).width / 100, enO = Math.max(2, adEn), boyO = 4 / 3 + 1.2;
    const yer = this.etiketYeri(n, enO / boyO);
    if (yer) {
      const p = (Math.min(yer.en * 0.76, sutun * 0.45) * k) / enO, ox = X(yer.c), oy = Y(yer.r);
      const okunur = p >= 8 * (window.devicePixelRatio || 1);
      const bayrakEn = okunur ? 2 * p : Math.min(yer.en * 0.86 * k, 2.4 * p), ust = okunur ? oy - (boyO * p) / 2 : oy - bayrakEn / 3;
      x.globalAlpha = 0.9;
      Bayrak.ciz(x, oyuncu.ulke, ox - bayrakEn / 2, ust, bayrakEn);
      x.globalAlpha = 1;
      x.strokeStyle = oyuncu.koyu;
      x.lineWidth = Math.max(1, k * 0.07);
      x.strokeRect(ox - bayrakEn / 2, ust, bayrakEn, (bayrakEn * 2) / 3);
      if (okunur) {
        const yaziY = ust + (4 / 3 + 0.68) * p;
        x.font = yaziTipi(p);
        x.lineJoin = "round";
        x.lineWidth = p * 0.22;
        x.strokeText(oyuncu.ad, ox, yaziY);
        x.fillStyle = "#ffffff";
        x.fillText(oyuncu.ad, ox, yaziY);
      }
    }
    x.restore();
  },

  // Defter sayfası: açık kâğıt, mavi kareler, tükenmez kalemle taranmış ülkeler
  tahtaCiz() {
    const { sutun, satir } = this.BOYLAR[this.o.boy];
    const x = this.cizim, W = this.el.tahta.width, H = this.el.tahta.height;
    const g = this.gorus;
    const X = (c) => Math.round((c / sutun - g.x) * W * g.z), Y = (r) => Math.round((r / satir - g.y) * H * g.z);
    const k = (W * g.z) / sutun;
    const kareler = this.o.kareler;

    x.fillStyle = "#fdfcf5";
    x.fillRect(0, 0, W, H);

    // Alınabilecek kareler hafifçe renklenir
    if (this.o.asama === "hamle" && this.o.kalan > 0) {
      x.fillStyle = this.OYUNCULAR[this.o.sira].renk;
      x.globalAlpha = 0.16;
      kareler.forEach((sahip, i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        if (!sahip && this.alinabilirMi(i)) x.fillRect(X(c), Y(r), X(c + 1) - X(c), Y(r + 1) - Y(r));
      });
      x.globalAlpha = 1;
    }

    this.OYUNCULAR.forEach((oyuncu, n) => {
      const alan = new Path2D(), tarama = new Path2D(), sinir = new Path2D();
      kareler.forEach((sahip, i) => {
        if (sahip !== n + 1) return;
        const c = i % sutun, r = Math.floor(i / sutun);
        const x0 = X(c), x1 = X(c + 1), y0 = Y(r), y1 = Y(r + 1);
        alan.rect(x0, y0, x1 - x0, y1 - y0);
        tarama.moveTo(x0, y1);
        tarama.lineTo(x1, y0);
        // Yanı kendi karesi değilse kalın sınır çizgisi
        if (c === 0 || kareler[i - 1] !== sahip) { sinir.moveTo(x0, y0); sinir.lineTo(x0, y1); }
        if (c === sutun - 1 || kareler[i + 1] !== sahip) { sinir.moveTo(x1, y0); sinir.lineTo(x1, y1); }
        if (r === 0 || kareler[i - sutun] !== sahip) { sinir.moveTo(x0, y0); sinir.lineTo(x1, y0); }
        if (r === satir - 1 || kareler[i + sutun] !== sahip) { sinir.moveTo(x0, y1); sinir.lineTo(x1, y1); }
      });
      x.globalAlpha = 0.5;
      x.fillStyle = oyuncu.renk;
      x.fill(alan);
      x.globalAlpha = 0.75;
      x.strokeStyle = oyuncu.renk;
      x.lineWidth = Math.max(1, k * 0.1);
      x.stroke(tarama);
      x.globalAlpha = 1;
      x.strokeStyle = oyuncu.koyu;
      x.lineWidth = Math.max(1.5, k * 0.14);
      x.lineCap = "round";
      x.stroke(sinir);
    });

    this.OYUNCULAR.forEach((_, n) => this.etiketCiz(n, X, Y, k));

    // Kuşatılan bölge: tur bitince alınacak kareler, ortalarında birer noktayla gösterilir
    if (this.taktikMi() && this.o.asama === "hamle") {
      const oyuncu = this.OYUNCULAR[this.o.sira];
      const { simdi, sonra } = this.kusatma();
      // Sonraki turlara kalanlar: sadece hafif renk
      x.fillStyle = oyuncu.renk;
      x.globalAlpha = 0.16;
      sonra.forEach((i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        x.fillRect(X(c), Y(r), X(c + 1) - X(c), Y(r + 1) - Y(r));
      });
      simdi.forEach((i) => {
        const c = i % sutun, r = Math.floor(i / sutun);
        x.globalAlpha = 0.28;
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
      x.strokeStyle = "#fde047";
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

    // Defter çizgileri
    x.strokeStyle = "rgba(70, 120, 190, 0.3)";
    x.lineWidth = 1;
    x.beginPath();
    for (let c = 0; c <= sutun; c++) { x.moveTo(X(c) + 0.5, 0); x.lineTo(X(c) + 0.5, H); }
    for (let r = 0; r <= satir; r++) { x.moveTo(0, Y(r) + 0.5); x.lineTo(W, Y(r) + 0.5); }
    x.stroke();
  },
};
