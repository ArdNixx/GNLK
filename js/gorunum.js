/* ============================================================
   gorunum.js — Ana renk ve yazı tipi seçimi.
   Seçim cihazda saklanır ve sayfa açılır açılmaz uygulanır
   (bu dosya erken yüklendiği için ekran önce mor görünüp sonra değişmez).
   Renklerin kendisi css/style.css'te, yazı tipleri css/yazitipleri.css'te.
   ============================================================ */

const Gorunum = {
  // ad: kayıt adı, etiket: ekranda görünen, ornek: düğmede gösterilecek renk
  RENKLER: [
    { ad: "mor", etiket: "Mor", ornek: "#4f46e5" },
    { ad: "eflatun", etiket: "Eflatun", ornek: "#9333ea" },
    { ad: "mavi", etiket: "Mavi", ornek: "#2563eb" },
    { ad: "turkuaz", etiket: "Turkuaz", ornek: "#0e7490" },
    { ad: "yesil", etiket: "Yeşil", ornek: "#15803d" },
    { ad: "turuncu", etiket: "Turuncu", ornek: "#c2410c" },
    { ad: "pembe", etiket: "Pembe", ornek: "#db2777" },
    { ad: "grafit", etiket: "Grafit", ornek: "#374151" },
  ],

  // "sistem" = cihazın kendi yazı tipi (iPhone'da San Francisco, Windows'ta Segoe UI)
  YAZILAR: [
    { ad: "sistem", etiket: "Sistem" },
    { ad: "roboto", etiket: "Roboto" },
    { ad: "inter", etiket: "Inter" },
    { ad: "open-sans", etiket: "Open Sans" },
    { ad: "poppins", etiket: "Poppins" },
    { ad: "montserrat", etiket: "Montserrat" },
    { ad: "lato", etiket: "Lato" },
    { ad: "nunito", etiket: "Nunito" },
    { ad: "noto-sans", etiket: "Noto Sans" },
    { ad: "raleway", etiket: "Raleway" },
    { ad: "rubik", etiket: "Rubik" },
  ],

  // Kayıtlı seçimi sayfaya uygular (geçersiz bir değer varsa varsayılana döner)
  uygula() {
    const renk = Depo.oku("gorunum.renk", "mor");
    const yazi = Depo.oku("gorunum.yazi", "sistem");
    const kok = document.documentElement;
    kok.dataset.renk = this.RENKLER.some((r) => r.ad === renk) ? renk : "mor";
    kok.dataset.yazi = this.YAZILAR.some((y) => y.ad === yazi) ? yazi : "sistem";

    // Telefonun üst çubuğu da seçilen renge uysun
    const meta = document.querySelector('meta[name="theme-color"]');
    const secilen = this.RENKLER.find((r) => r.ad === kok.dataset.renk);
    if (meta && secilen) meta.content = secilen.ornek;
  },

  // Ayarlar sekmesindeki düğmeleri oluşturur
  baslat() {
    const renkKutu = document.getElementById("renk-secenekleri");
    for (const r of this.RENKLER) {
      const d = document.createElement("button");
      d.className = "renk-secenek";
      d.dataset.ad = r.ad;
      d.style.setProperty("--ornek", r.ornek);
      d.title = r.etiket;
      d.setAttribute("aria-label", r.etiket);
      d.addEventListener("click", () => this.sec("gorunum.renk", r.ad));
      renkKutu.append(d);
    }

    const yaziKutu = document.getElementById("yazi-secenekleri");
    for (const y of this.YAZILAR) {
      const d = document.createElement("button");
      d.className = "yazi-secenek";
      d.dataset.ad = y.ad;
      d.dataset.yazi = y.ad; // Düğme kendi yazı tipiyle görünsün
      d.textContent = y.etiket;
      d.addEventListener("click", () => this.sec("gorunum.yazi", y.ad));
      yaziKutu.append(d);
    }

    this.isaretle();
  },

  sec(anahtar, deger) {
    Depo.yaz(anahtar, deger);
    this.uygula();
    this.isaretle();
  },

  // Seçili olan düğmeleri vurgular
  isaretle() {
    const kok = document.documentElement;
    document.querySelectorAll(".renk-secenek").forEach((d) => d.classList.toggle("secili", d.dataset.ad === kok.dataset.renk));
    document.querySelectorAll(".yazi-secenek").forEach((d) => d.classList.toggle("secili", d.dataset.ad === kok.dataset.yazi));
  },
};

// Hemen uygula (sayfa çizilmeden önce)
Gorunum.uygula();
