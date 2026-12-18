/* ============================================================
   gorevler.js — Yapılacaklar listesi.
   Bir görev şu şekilde saklanır:
   { id, metin, bitti, olusturma, guncelleme }
   ============================================================ */

const Gorevler = {
  liste: [],
  filtre: "hepsi", // "hepsi" | "aktif" | "bitti"

  baslat() {
    this.liste = Depo.oku("gorevler", []);

    this.el = {
      form: document.getElementById("gorev-form"),
      metin: document.getElementById("gorev-metin"),
      liste: document.getElementById("gorev-listesi"),
      bos: document.getElementById("gorev-bos"),
    };

    this.el.form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.ekle();
    });

    // Sadece bu bölümün filtre düğmeleri (diğer bölümlerde de .filtre var)
    const filtreler = document.querySelectorAll("#bolum-gorevler .filtre");
    filtreler.forEach((dugme) =>
      dugme.addEventListener("click", () => {
        this.filtre = dugme.dataset.filtre;
        filtreler.forEach((d) => d.classList.toggle("secili", d === dugme));
        this.ciz();
      })
    );

    document.getElementById("gorev-temizle").addEventListener("click", () => {
      const bitenler = this.liste.filter((g) => g.bitti);
      if (!bitenler.length) return bildir("Biten iş yok");
      const bitenSayisi = bitenler.length;
      Depo.silindiIsaretle(bitenler.map((g) => g.id));
      this.liste = this.liste.filter((g) => !g.bitti);
      this.kaydet();
      bildir(`${bitenSayisi} iş temizlendi`);
    });

    this.ciz();
  },

  ekle() {
    const metin = this.el.metin.value.trim();
    if (!metin) return;
    const simdi = Date.now();
    this.liste.unshift({ id: yeniId(), metin, bitti: false, olusturma: simdi, guncelleme: simdi });
    this.el.metin.value = "";
    this.kaydet();
  },

  degistir(id) {
    const gorev = this.liste.find((g) => g.id === id);
    gorev.bitti = !gorev.bitti;
    gorev.guncelleme = Date.now(); // Birleştirmede hangisinin daha yeni olduğunu bilmek için
    this.kaydet();
  },

  sil(id) {
    Depo.silindiIsaretle([id]);
    this.liste = this.liste.filter((g) => g.id !== id);
    this.kaydet();
  },

  kaydet() {
    Depo.yaz("gorevler", this.liste);
    this.ciz();
  },

  ciz() {
    const gorunen = this.liste.filter((g) =>
      this.filtre === "aktif" ? !g.bitti : this.filtre === "bitti" ? g.bitti : true
    );

    this.el.liste.replaceChildren(
      ...gorunen.map((gorev) => {
        const li = document.createElement("li");
        li.className = "gorev-ogesi" + (gorev.bitti ? " bitti" : "");

        const kutu = document.createElement("input");
        kutu.type = "checkbox";
        kutu.checked = gorev.bitti;
        kutu.setAttribute("aria-label", "Tamamlandı");
        kutu.addEventListener("change", () => this.degistir(gorev.id));

        const yazi = document.createElement("span");
        yazi.textContent = gorev.metin; // Güvenli: yazı olarak eklenir

        const sil = document.createElement("button");
        sil.className = "sil-dugme";
        sil.textContent = "✕";
        sil.title = "Sil";
        sil.addEventListener("click", () => this.sil(gorev.id));

        li.append(kutu, yazi, sil);
        return li;
      })
    );

    const kalan = this.liste.filter((g) => !g.bitti).length;
    this.el.bos.classList.toggle("gizli", gorunen.length > 0);
    this.el.bos.textContent = this.liste.length ? "Bu filtrede iş yok." : "Liste boş.";
    document.querySelector('[data-bolum="gorevler"]').lastChild.textContent = kalan ? `İşler (${kalan})` : "İşler";
  },
};
