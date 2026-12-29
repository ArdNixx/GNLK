/* ============================================================
   online.js — Oda kurma, link ve iki cihazı eşitleme.

   - Oda linki: ...#oda=<oda adı>.<anahtar>
     "#" sonrası hiçbir sunucuya gönderilmez; anahtarı sadece linki bilen görür.
   - Odayı kuran birinci, linke ilk giren ikinci oyuncu olur. Sonradan gelen "oda dolu" görür,
     isterse ikinci oyuncunun yerine geçer (ör. arkadaşın linki başka tarayıcıda açtıysa).
   - Her değişiklikten sonra oyunun tamamı şifrelenip aktarıcıya konur (saklı mesaj).
     Her halin bir sıra numarası (v) var, iki taraf da en yükseğini kabul eder.
     Bu yüzden sayfa yenilense, bağlantı kopsa bile oyun kaldığı yerden sürer.
   - "Oyunu sil" iki taraftan da siler: aktarıcıya oyunun yerine şifreli bir "silindi" notu konur.
     Öbür oyuncu notu görünce kendi kaydını, sonra da aktarıcıdaki notu siler.
   - SAKLAMA süresi boyunca dokunulmayan odalar, ana sayfa açılınca kendiliğinden silinir.
   - Aynı anda birkaç aktarıcı kullanılır: biri çalışmazsa öbürü taşır.
   ============================================================ */

const Online = {
  // Değiştirirsen index.html'deki Content-Security-Policy satırını da değiştir
  AKTARICILAR: ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/"],
  NABIZ: 15000, // Kaç ms'de bir "buradayım" denir
  YOK_SAY: 80000, // Bu kadar süre ses çıkmazsa arkadaş çevrimdışı sayılır

  SAKLAMA: 7 * 24 * 60 * 60 * 1000, // Dokunulmayan oda kaç ms sonra silinir

  rol: null, // 0 = odayı kuran, 1 = linkle gelen
  hal: null, // { v, y: yazan, konuk, o: oyun, t: yazıldığı an }
  silindi: false, // Bu oda silindi: artık ne saklanır ne gönderilir
  kuyruk: [],
  sonNabiz: 0,

  al(ad) {
    return document.getElementById(ad);
  },

  goster(ekran) {
    ["giris", "bekleme", "oyun"].forEach((e) => this.al(e).classList.toggle("gizli", e !== ekran));
    this.al("cik").classList.toggle("gizli", ekran === "giris");
    this.ekran = ekran;
    this.uygulamaCiz();
  },

  /* ---------- Telefonda uygulama gibi oyun ekranı ----------
     Oyun açıkken sayfa kaymaz ve büyümez: harita ekranı doldurur, geri kalan her şey "Menü"dedir.
     Görünümü css/style.css içindeki html.uygulama kurallarıdır. */
  uygulamaKur() {
    this.telefon = window.matchMedia("(pointer: coarse), (max-width: 600px)");
    this.telefon.addEventListener("change", () => this.uygulamaCiz());
    this.al("menu-ac").addEventListener("click", () => this.menuAc());
    this.al("menu-kapat").addEventListener("click", () => this.menuKapat());
    // Yeni oyun başlatan ve teslim olan, haritaya döner
    this.al("menu").addEventListener("click", (e) => {
      if (e.target.closest("#woc-teslim, #woc-yeni, .woc-mod, .woc-boy")) this.menuKapat();
    });
    window.addEventListener("popstate", () => document.documentElement.classList.remove("menu-acik")); // Telefonun geri tuşu
    Woc.menuAc = () => this.menuAc();
    Woc.ozetDegisti = (ozetVar) => (this.al("menu-ac").textContent = ozetVar ? "Özet" : "Menü");

    if (this.iphoneMu()) this.iphoneKur();
    else this.androidKur();

    // Tam ekran: tarayıcı destekliyorsa (Android'de var, iPhone'da yok)
    const tam = this.al("tam-ekran");
    tam.classList.toggle("gizli", !document.fullscreenEnabled);
    tam.addEventListener("click", () => {
      const is = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: "hide" });
      is.catch(() => {});
    });
  },

  // iPhone ve iPad (iPad kendini Mac diye tanıtır ama dokunmatiktir)
  iphoneMu() {
    return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  },

  /* Sadece iPhone: Safari'nin kendi büyütmesini kapatır.
     Yükleme düğmesi yok: iPhone'da ana ekrandaki uygulamanın kayıtları Safari'den ayrıdır,
     oyuncu odasını orada bulamaz. */
  iphoneKur() {
    document.documentElement.classList.add("iphone");
    ["gesturestart", "gesturechange"].forEach((ad) => document.addEventListener(ad, (e) => e.preventDefault(), { passive: false }));
  },

  // Sadece Android (ve bilgisayar): uygulama olarak yükleme
  androidKur() {
    const tanim = document.createElement("link");
    tanim.rel = "manifest";
    tanim.href = "manifest.json";
    document.head.append(tanim);
    // Tarayıcı izin verirse giriş ekranında düğmesi çıkar
    let istek = null;
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      istek = e;
      this.al("kur").classList.remove("gizli");
    });
    this.al("kur").addEventListener("click", () => {
      if (istek) istek.prompt();
      istek = null;
      this.al("kur").classList.add("gizli");
    });
  },

  uygulamaCiz() {
    const oyunda = this.telefon.matches && this.ekran === "oyun", kok = document.documentElement;
    kok.classList.toggle("uygulama", oyunda);
    kok.classList.toggle("odada", this.rol !== null);
    if (!oyunda) this.menuKapat();
    // Çıkış ve silme düğmeleri telefonda menünün içindedir
    if (oyunda) this.al("menu").append(this.al("cik"), this.al("oda-sil"));
    else {
      this.al("tam-ekran").before(this.al("cik"));
      document.querySelector("main").append(this.al("oda-sil"));
    }
    Woc.doldur = oyunda;
    Woc.boyutla();
  },

  menuAc() {
    const kok = document.documentElement;
    if (!kok.classList.contains("uygulama") || kok.classList.contains("menu-acik")) return;
    kok.classList.add("menu-acik");
    this.al("menu").scrollTop = 0;
    history.pushState({ menu: true }, ""); // Telefonun geri tuşu oyundan çıkmasın, menüyü kapatsın
  },

  menuKapat() {
    const kok = document.documentElement;
    if (!kok.classList.contains("menu-acik")) return;
    kok.classList.remove("menu-acik");
    if (history.state && history.state.menu) history.back();
  },

  async baslat() {
    Ses.baslat();
    Woc.baslat();
    this.uygulamaKur();
    this.al("cik").addEventListener("click", () => location.assign(location.pathname));
    window.addEventListener("hashchange", () => location.reload()); // Açık sayfada başka oda linki

    const oda = /^#oda=([\w-]{16})\.([\w-]{22})$/.exec(location.hash);
    if (oda) return this.odayaGir(oda[1], oda[2]);
    this.girisAc(location.hash.startsWith("#oda"));
  },

  girisAc(bozukLink) {
    this.goster("giris");
    if (bozukLink) bildir("Bu oda linki eksik ya da hatalı");
    this.temizle();
    this.al("oda-kur").addEventListener("click", () => this.odaKur());
    this.al("yerel").addEventListener("click", () => this.yerelOyna());
    const son = Depo.oku("sonOda", null);
    this.al("son-oda").classList.toggle("gizli", !son);
    this.al("son-oda").addEventListener("click", () => {
      location.hash = son;
    });
  },

  /* ---------- Aynı cihazda iki kişi ---------- */
  yerelOyna() {
    this.goster("oyun");
    Woc.yerelAc("yerel");
  },

  /* ---------- Oda ---------- */
  rastgeleYazi(bayt) {
    return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bayt))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },

  odaKur() {
    const oda = this.rastgeleYazi(12), anahtar = this.rastgeleYazi(16);
    Depo.yaz("oda." + oda, { rol: 0, kimlik: yeniId(), hal: null });
    history.replaceState(null, "", `#oda=${oda}.${anahtar}`);
    this.odayaGir(oda, anahtar);
  },

  anahtarAc(yazi) {
    const ham = Uint8Array.from(atob(yazi.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    return crypto.subtle.importKey("raw", ham, "AES-GCM", false, ["encrypt", "decrypt"]);
  },

  async odayaGir(oda, anahtar) {
    this.oda = oda;
    this.anahtarYazi = anahtar;
    this.anahtar = await this.anahtarAc(anahtar);
    Depo.yaz("sonOda", location.hash);

    // Bu cihaz bu odada kim? Odayı kurduysa kayıtlıdır, linkle geldiyse ikinci oyuncudur
    const kayit = Depo.oku("oda." + oda, null) || { rol: 1, kimlik: yeniId(), hal: null };
    this.rol = kayit.rol;
    this.kimlik = kayit.kimlik;
    this.hal = kayit.hal;
    this.sakla();

    Woc.izinli = () => this.izinli();
    Woc.kaydet = () => this.degisti();
    Woc.benimMi = (n) => n === this.rol; // Herkes sadece kendi ülkesini değiştirir
    this.al("ayarlar").classList.toggle("gizli", this.rol !== 0);
    this.al("baglanti").classList.remove("gizli");
    this.al("oda-link").value = location.href;
    this.al("oda-link").addEventListener("focus", (e) => e.target.select());
    this.al("kopyala").addEventListener("click", () => this.kopyala());
    this.al("paylas").addEventListener("click", () => this.paylas());
    this.al("yerine-gec").addEventListener("click", () => this.yerineGec());
    this.al("oda-sil").addEventListener("click", () => this.odaSil());

    if (this.hal && Woc.gecerliMi(this.hal.o)) {
      this.sonPaket = JSON.stringify(this.hal.o);
      Woc.yukle(this.hal.o);
    } else if (this.rol === 0) Woc.yeniOyun("kucuk", "taktik");
    this.ekranSec();
    this.siraYaz();

    this.aktaricilar = this.AKTARICILAR.map(
      (adres) =>
        new Aktarici(adres, `woc/${oda}/+`, {
          mesaj: (konu, bayt) => this.mesajGeldi(konu, bayt),
          durum: (bagli) => {
            if (bagli) {
              this.nabizAt();
              // Bağlantı yokken yaptığım hamleler varsa şimdi gönder
              if (this.hal && this.hal.y === this.rol) this.yayinla();
            }
            this.baglantiCiz();
          },
        })
    );
    setInterval(() => {
      this.nabizAt();
      this.baglantiCiz();
    }, this.NABIZ);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      this.aktaricilar.forEach((a) => a.uyan());
      this.nabizAt();
    });
  },

  // t: son dokunulan an, a: linkteki anahtar (temizlikte aktarıcıdaki hali okuyabilmek için)
  sakla() {
    if (this.silindi) return;
    Depo.yaz("oda." + this.oda, { rol: this.rol, kimlik: this.kimlik, hal: this.hal, t: Date.now(), a: this.anahtarYazi });
  },

  /* ---------- Silme ---------- */
  // Odanın bu cihazdaki izlerini siler
  kaydiSil(oda) {
    Depo.sil("oda." + oda);
    if (String(Depo.oku("sonOda", "")).startsWith(`#oda=${oda}.`)) Depo.sil("sonOda");
  },

  // Düğme: iki oyuncu da istediği an kullanabilir, sıra beklemez
  async odaSil() {
    if (this.silindi) return;
    if (!this.aktaricilar.some((a) => a.bagli)) return bildir("Bağlantı yok. Bağlanınca yeniden dene");
    if (!confirm("Bu oyun iki oyuncudan da silinsin mi? Oyun ve skor geri getirilemez.")) return;
    this.silindi = true;
    this.al("oda-sil").disabled = true;
    // Öbürünün yazdığı eski hal gitsin, benimkinin yerine "silindi" notu gelsin
    this.aktaricilar.forEach((a) => a.gonder(`woc/${this.oda}/hal${1 - this.rol}`, [], true));
    await this.gonder("hal" + this.rol, { sil: true }, true);
    this.kaydiSil(this.oda);
    setTimeout(() => location.assign(location.pathname), 1000); // Not yola çıksın
  },

  // Öbür oyuncu sildi
  silinmis() {
    if (this.silindi) return;
    // Notu sadece öbür oyuncu kaldırır: linkle gelen üçüncü kişi kaldırırsa asıl oyuncu haber alamaz
    const oyuncuyum = this.rol === 0 || (!!this.hal && this.hal.konuk === this.kimlik);
    this.silindi = true;
    this.kaydiSil(this.oda);
    clearTimeout(this.kuyrukZamani);
    this.kuyruk = [];
    Woc.oyunNo = (Woc.oyunNo || 0) + 1; // Süren animasyonlar iptal
    this.goster("bekleme");
    ["paylas-kutu", "yerine-gec", "oda-sil"].forEach((ad) => this.al(ad).classList.add("gizli"));
    this.al("bekleme-baslik").textContent = "Bu oyun silindi";
    this.al("bekleme-yazi").textContent = "Oyunculardan biri oyunu sildi. Ana sayfadan yeni bir oda kurabilirsin.";
    document.title = "War of Countries";
    // Notun işi bitti. Yeni bağlanan aktarıcılardan da silinsin diye biraz beklenir
    setTimeout(() => {
      this.aktaricilar.forEach((a) => {
        if (oyuncuyum) this.kopyaSil(a, this.oda);
        setTimeout(() => a.kapat(), 1000);
      });
    }, 3000);
  },

  // Aktarıcıda odanın saklı duran mesajlarını siler
  kopyaSil(aktarici, oda) {
    [0, 1].forEach((n) => aktarici.gonder(`woc/${oda}/hal${n}`, [], true));
  },

  // Uzun süredir dokunulmayan odaları siler (ana sayfa açılınca)
  async temizle() {
    for (const ad of Depo.adlar("oda.")) {
      const kayit = Depo.oku(ad, null);
      if (!kayit) Depo.sil(ad);
      else if (!Number.isFinite(kayit.t)) Depo.yaz(ad, { ...kayit, t: Date.now() }); // Tarihsiz eski kayıt: süresi şimdi başlar
      else if (Date.now() - kayit.t > this.SAKLAMA) await this.eskiOda(ad.slice(4), kayit);
    }
  },

  // Süresi dolan oda. Önce aktarıcıya bakılır: arkadaş bu arada oynadıysa oda silinmez.
  // Hiçbir aktarıcıya ulaşılamazsa bir dahaki açılışta yeniden denenir.
  async eskiOda(oda, kayit) {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    const gelen = [];
    const liste = this.AKTARICILAR.map((adres) => new Aktarici(adres, `woc/${oda}/+`, { mesaj: (_, bayt) => gelen.push(bayt), durum() {} }));
    await bekle(6000);
    const ulasildi = liste.some((a) => a.bagli);
    let yeni = null, silinmis = false;
    if (ulasildi && kayit.a) {
      const anahtar = await this.anahtarAc(kayit.a);
      for (const bayt of gelen) {
        const h = await this.coz(bayt, anahtar);
        if (h && h.sil === true) silinmis = true;
        else if (this.halMi(h) && h.v > (yeni || kayit.hal || { v: 0 }).v) yeni = h;
      }
    }
    const simdiki = Depo.oku("oda." + oda, null);
    const dokunuldu = !simdiki || simdiki.t !== kayit.t; // Bu arada başka sekmede açıldıysa karışma
    const an = yeni ? Math.min(Number.isFinite(yeni.t) ? yeni.t : Date.now(), Date.now()) : 0;
    if (!ulasildi || dokunuldu) {
      // Bir şey yapma
    } else if (!silinmis && Date.now() - an <= this.SAKLAMA) {
      Depo.yaz("oda." + oda, { ...kayit, t: an });
    } else {
      liste.forEach((a) => this.kopyaSil(a, oda));
      this.kaydiSil(oda);
      if (!Depo.oku("sonOda", null)) this.al("son-oda").classList.add("gizli");
      await bekle(1000);
    }
    liste.forEach((a) => a.kapat());
  },

  // Bu odada iki kişi zaten var ve ben onlardan biri değilim
  doluMu() {
    return this.rol === 1 && !!this.hal && !!this.hal.konuk && this.hal.konuk !== this.kimlik;
  },

  izinli() {
    if (!this.hal || !this.hal.konuk || this.doluMu()) return false;
    return Woc.o.asama === "bitti" || Woc.o.sira === this.rol;
  },

  ekranSec() {
    if (this.silindi) return;
    const konuk = this.hal && this.hal.konuk;
    this.al("oda-sil").classList.toggle("gizli", this.doluMu() || (this.rol === 1 && !konuk));
    if (konuk && !this.doluMu()) {
      if (this.al("oyun").classList.contains("gizli")) {
        this.goster("oyun");
        Woc.ciz();
      }
      return;
    }
    this.goster("bekleme");
    this.al("paylas-kutu").classList.toggle("gizli", this.rol !== 0);
    this.al("yerine-gec").classList.toggle("gizli", !this.doluMu());
    const [baslik, yazi] = this.doluMu()
      ? ["Bu oda dolu", `${Woc.OYUNCULAR[1].ad} başka bir cihazda ya da tarayıcıda açık. O sensen buradan devam edebilirsin.`]
      : this.rol === 0
        ? ["Oda hazır", "Linki arkadaşına gönder. O girince oyun kendiliğinden başlar."]
        : ["Odaya giriliyor…", "Uzun sürerse arkadaşından oyun sayfasını açmasını iste."];
    this.al("bekleme-baslik").textContent = baslik;
    this.al("bekleme-yazi").textContent = yazi;
  },

  // Oda doluyken ikinci oyuncunun yerine bu cihaz geçer, öbürü "oda dolu" görür
  yerineGec() {
    if (!this.doluMu()) return;
    this.hal = { ...this.hal, v: this.hal.v + 1, y: 1, konuk: this.kimlik, t: Date.now() };
    this.sakla();
    this.yayinla();
    this.nabizAt();
    this.ekranSec();
    this.siraYaz();
  },

  async kopyala() {
    try {
      await navigator.clipboard.writeText(location.href);
      bildir("Link kopyalandı");
    } catch {
      this.al("oda-link").focus();
      bildir("Linki seçip kopyala");
    }
  },

  async paylas() {
    if (!navigator.share) return this.kopyala();
    try {
      await navigator.share({ title: "War of Countries", text: "War of Countries oynayalım:", url: location.href });
    } catch {} // Paylaşmaktan vazgeçti
  },

  /* ---------- Gönderme ---------- */
  // Oyun bu cihazda değişti
  degisti() {
    if (this.silindi) return;
    const o = Woc.paket(), yazi = JSON.stringify(o);
    if (yazi === this.sonPaket) return;
    this.sonPaket = yazi;
    this.hal = { v: (this.hal ? this.hal.v : 0) + 1, y: this.rol, konuk: this.hal ? this.hal.konuk : null, o, t: Date.now() };
    this.sakla();
    this.yayinla();
    this.siraYaz();
  },

  yayinla() {
    this.gonder("hal" + this.rol, this.hal, true);
  },

  nabizAt() {
    if (!this.doluMu() && !this.silindi) this.gonder("nabiz", { r: this.rol, k: this.kimlik, v: this.hal ? this.hal.v : 0 }, false);
  },

  async gonder(konu, veri, sakli) {
    if (!this.aktaricilar) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sifreli = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, this.anahtar, new TextEncoder().encode(JSON.stringify(veri)));
    // Şifreleme sırası karışmasın: daha yeni hal varsa eskisini gönderme
    if (sakli && !veri.sil && (veri !== this.hal || this.silindi)) return;
    const bayt = new Uint8Array([...iv, ...new Uint8Array(sifreli)]);
    this.aktaricilar.forEach((a) => a.gonder(`woc/${this.oda}/${konu}`, bayt, sakli));
  },

  /* ---------- Alma ---------- */
  // Şifreyi açar. Boş mesajda ya da anahtarı bilmeyen birinden gelende null
  async coz(bayt, anahtar) {
    try {
      const acik = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bayt.slice(0, 12) }, anahtar, bayt.slice(12));
      return JSON.parse(new TextDecoder().decode(acik));
    } catch {
      return null;
    }
  },

  async mesajGeldi(konu, bayt) {
    const veri = await this.coz(bayt, this.anahtar);
    if (!veri || this.silindi) return;
    if (veri.sil === true) return this.silinmis();
    if (konu.endsWith("/nabiz")) this.nabizGeldi(veri);
    else this.halGeldi(veri);
  },

  nabizGeldi({ r, k, v }) {
    if (r === this.rol || typeof k !== "string") return;
    if (this.rol === 0 && this.hal) {
      if (!this.hal.konuk) {
        // İlk gelen arkadaş odaya yazılır
        this.hal = { ...this.hal, v: this.hal.v + 1, y: 0, konuk: k, t: Date.now() };
        this.sakla();
        this.yayinla();
        this.ekranSec();
        this.siraYaz();
        Efekt.sira();
        bildir("Arkadaşın geldi!");
      } else if (this.hal.konuk !== k) return this.yayinla(); // Üçüncü kişi: dolu olduğunu görsün
    }
    const yeniGeldi = Date.now() - this.sonNabiz > this.YOK_SAY;
    this.sonNabiz = Date.now();
    // Son hamlem ona ulaşmamış (mesaj kaybolmuş): yeniden gönder
    if (this.hal && v < this.hal.v) this.yayinla();
    if (yeniGeldi) this.nabizAt(); // O da beni hemen görsün
    this.baglantiCiz();
  },

  halMi(h) {
    return !!h && Number.isInteger(h.v) && [0, 1].includes(h.y) && Woc.gecerliMi(h.o);
  },

  halGeldi(h) {
    if (!this.halMi(h)) return;
    const eski = this.hal;
    // Yüksek numara kazanır; aynı anda yazıldıysa odayı kuranınki
    if (eski && (h.v < eski.v || (h.v === eski.v && h.y >= eski.y))) return;
    this.hal = { v: h.v, y: h.y, konuk: typeof h.konuk === "string" ? h.konuk : null, o: h.o, t: Number.isFinite(h.t) ? h.t : Date.now() };
    this.sakla();
    const yazi = JSON.stringify(h.o);
    if (yazi !== this.sonPaket) {
      this.sonPaket = yazi;
      this.kuyruk.push(h.o);
      this.kuyruguIsle();
    }
    this.ekranSec();
    if (Woc.o && !Woc.mesgul) Woc.ciz();
    this.siraYaz();
  },

  // Rakibin yaptıklarını sırayla, zar ve kitap animasyonuyla gösterir
  kuyruguIsle() {
    clearTimeout(this.kuyrukZamani);
    if (!this.kuyruk.length) return;
    const son = this.kuyruk[this.kuyruk.length - 1], eski = Woc.o;
    // Yeni oyun, çok gerideyiz ya da sayfa görünmüyor: doğrudan son hale geç
    if (!eski || eski.no !== son.no || this.kuyruk.length > 6 || document.visibilityState !== "visible") {
      this.kuyruk = [];
      if (Woc.mesgul) {
        // Süren animasyonu iptal et
        Woc.oyunNo++;
        Woc.mesgul = false;
        Woc.el.cilt.classList.remove("cevriliyor", "ilk");
      }
      Woc.yukle(son);
      return this.siraYaz();
    }
    if (Woc.mesgul) return (this.kuyrukZamani = setTimeout(() => this.kuyruguIsle(), 120));

    const yeni = this.kuyruk.shift();
    const bitince = () => {
      Woc.yukle(yeni);
      this.siraYaz();
    };
    const zarGeldi = eski.asama === "zar" && yeni.zarlar.length && String(yeni.zarlar) !== String(eski.zarlar);
    const sayfaGeldi = eski.asama === "kitap" && yeni.sayfalar.length > eski.sayfalar.length && yeni.sira === eski.sira;
    if (zarGeldi) Woc.zarOynat(yeni.zarlar[yeni.zarlar.length - 1], bitince);
    else if (sayfaGeldi) Woc.kitapOynat(yeni.sayfalar[yeni.sayfalar.length - 1], bitince);
    else bitince();
    if (this.kuyruk.length) this.kuyrukZamani = setTimeout(() => this.kuyruguIsle(), 120);
  },

  /* ---------- Bilgi ---------- */
  // Sıra bana geçince ses çıkar ve sekme başlığı değişir
  siraYaz() {
    if (!Woc.o) return;
    if (this.rol !== null) this.al("kimim").textContent = `Sen ${Woc.OYUNCULAR[this.rol].ad}`;
    const bende = this.izinli() && Woc.o.asama !== "bitti";
    if (bende && this.siraBendeydi === false) Efekt.sira();
    this.siraBendeydi = bende;
    document.title = (bende ? "● Sıra sende - " : "") + "War of Countries";
  },

  baglantiCiz() {
    const bagli = this.aktaricilar.some((a) => a.bagli);
    const burada = Date.now() - this.sonNabiz < this.YOK_SAY;
    this.al("nokta").className = "nokta " + (!bagli ? "" : burada ? "var" : "yok");
    this.al("baglanti-yazi").textContent = !bagli
      ? "Bağlanıyor…"
      : burada
        ? "Arkadaşın burada"
        : "Arkadaşın şu an yok";
  },
};

document.addEventListener("DOMContentLoaded", () => Online.baslat());
