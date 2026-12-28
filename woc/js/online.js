/* ============================================================
   online.js — Oda kurma, link ve iki cihazı eşitleme.

   - Oda linki: ...#oda=<oda adı>.<anahtar>
     "#" sonrası hiçbir sunucuya gönderilmez; anahtarı sadece linki bilen görür.
   - Odayı kuran birinci, linke ilk giren ikinci oyuncu olur. Sonradan gelen "oda dolu" görür,
     isterse ikinci oyuncunun yerine geçer (ör. arkadaşın linki başka tarayıcıda açtıysa).
   - Her değişiklikten sonra oyunun tamamı şifrelenip aktarıcıya konur (saklı mesaj).
     Her halin bir sıra numarası (v) var, iki taraf da en yükseğini kabul eder.
     Bu yüzden sayfa yenilense, bağlantı kopsa bile oyun kaldığı yerden sürer.
   - Aynı anda birkaç aktarıcı kullanılır: biri çalışmazsa öbürü taşır.
   ============================================================ */

const Online = {
  // Değiştirirsen index.html'deki Content-Security-Policy satırını da değiştir
  AKTARICILAR: ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/"],
  NABIZ: 15000, // Kaç ms'de bir "buradayım" denir
  YOK_SAY: 80000, // Bu kadar süre ses çıkmazsa arkadaş çevrimdışı sayılır

  rol: null, // 0 = odayı kuran, 1 = linkle gelen
  hal: null, // { v, y: yazan, konuk, o: oyun }
  kuyruk: [],
  sonNabiz: 0,

  al(ad) {
    return document.getElementById(ad);
  },

  goster(ekran) {
    ["giris", "bekleme", "oyun"].forEach((e) => this.al(e).classList.toggle("gizli", e !== ekran));
    this.al("cik").classList.toggle("gizli", ekran === "giris");
  },

  async baslat() {
    Ses.baslat();
    Woc.baslat();
    this.al("cik").addEventListener("click", () => location.assign(location.pathname));
    window.addEventListener("hashchange", () => location.reload()); // Açık sayfada başka oda linki

    const oda = /^#oda=([\w-]{16})\.([\w-]{22})$/.exec(location.hash);
    if (oda) return this.odayaGir(oda[1], oda[2]);
    this.girisAc(location.hash.startsWith("#oda"));
  },

  girisAc(bozukLink) {
    this.goster("giris");
    if (bozukLink) bildir("Bu oda linki eksik ya da hatalı");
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

  async odayaGir(oda, anahtar) {
    this.oda = oda;
    const ham = Uint8Array.from(atob(anahtar.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    this.anahtar = await crypto.subtle.importKey("raw", ham, "AES-GCM", false, ["encrypt", "decrypt"]);
    Depo.yaz("sonOda", location.hash);

    // Bu cihaz bu odada kim? Odayı kurduysa kayıtlıdır, linkle geldiyse ikinci oyuncudur
    const kayit = Depo.oku("oda." + oda, null) || { rol: 1, kimlik: yeniId(), hal: null };
    this.rol = kayit.rol;
    this.kimlik = kayit.kimlik;
    this.hal = kayit.hal;
    this.sakla();

    Woc.izinli = () => this.izinli();
    Woc.kaydet = () => this.degisti();
    Woc.benimMi = (n) => n === this.rol; // Herkes sadece kendi adını ve ülkesini değiştirir
    this.al("ayarlar").classList.toggle("gizli", this.rol !== 0);
    this.al("baglanti").classList.remove("gizli");
    this.al("oda-link").value = location.href;
    this.al("oda-link").addEventListener("focus", (e) => e.target.select());
    this.al("kopyala").addEventListener("click", () => this.kopyala());
    this.al("paylas").addEventListener("click", () => this.paylas());
    this.al("yerine-gec").addEventListener("click", () => this.yerineGec());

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

  sakla() {
    Depo.yaz("oda." + this.oda, { rol: this.rol, kimlik: this.kimlik, hal: this.hal });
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
    const konuk = this.hal && this.hal.konuk;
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
    this.hal = { ...this.hal, v: this.hal.v + 1, y: 1, konuk: this.kimlik };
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
    const o = Woc.paket(), yazi = JSON.stringify(o);
    if (yazi === this.sonPaket) return;
    this.sonPaket = yazi;
    this.hal = { v: (this.hal ? this.hal.v : 0) + 1, y: this.rol, konuk: this.hal ? this.hal.konuk : null, o };
    this.sakla();
    this.yayinla();
    this.siraYaz();
  },

  yayinla() {
    this.gonder("hal" + this.rol, this.hal, true);
  },

  nabizAt() {
    if (!this.doluMu()) this.gonder("nabiz", { r: this.rol, k: this.kimlik, v: this.hal ? this.hal.v : 0 }, false);
  },

  async gonder(konu, veri, sakli) {
    if (!this.aktaricilar) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sifreli = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, this.anahtar, new TextEncoder().encode(JSON.stringify(veri)));
    // Şifreleme sırası karışmasın: daha yeni hal varsa eskisini gönderme
    if (sakli && veri !== this.hal) return;
    const bayt = new Uint8Array([...iv, ...new Uint8Array(sifreli)]);
    this.aktaricilar.forEach((a) => a.gonder(`woc/${this.oda}/${konu}`, bayt, sakli));
  },

  /* ---------- Alma ---------- */
  async mesajGeldi(konu, bayt) {
    let veri;
    try {
      const acik = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bayt.slice(0, 12) }, this.anahtar, bayt.slice(12));
      veri = JSON.parse(new TextDecoder().decode(acik));
    } catch {
      return; // Anahtarı bilmeyen birinden: yok say
    }
    if (konu.endsWith("/nabiz")) this.nabizGeldi(veri);
    else this.halGeldi(veri);
  },

  nabizGeldi({ r, k, v }) {
    if (r === this.rol || typeof k !== "string") return;
    if (this.rol === 0 && this.hal) {
      if (!this.hal.konuk) {
        // İlk gelen arkadaş odaya yazılır
        this.hal = { ...this.hal, v: this.hal.v + 1, y: 0, konuk: k };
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

  halGeldi(h) {
    if (!h || !Number.isInteger(h.v) || ![0, 1].includes(h.y) || !Woc.gecerliMi(h.o)) return;
    const eski = this.hal;
    // Yüksek numara kazanır; aynı anda yazıldıysa odayı kuranınki
    if (eski && (h.v < eski.v || (h.v === eski.v && h.y >= eski.y))) return;
    this.hal = { v: h.v, y: h.y, konuk: typeof h.konuk === "string" ? h.konuk : null, o: h.o };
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
        : "Arkadaşın şu an yok, dönünce devam eder";
  },
};

document.addEventListener("DOMContentLoaded", () => Online.baslat());
