/* ============================================================
   notlar.js — Not ekleme, düzenleme, silme ve arama.
   Bir not şu şekilde saklanır:
   { id, baslik, icerik, olusturma, guncelleme }
   ============================================================ */

const Notlar = {
  liste: [],
  duzenlenenId: null, // Şu an açık olan not (yeni notta null)

  baslat() {
    this.liste = Depo.oku("notlar", []);

    this.el = {
      form: document.getElementById("not-form"),
      baslik: document.getElementById("not-baslik"),
      icerik: document.getElementById("not-icerik"),
      sil: document.getElementById("not-sil"),
      liste: document.getElementById("not-listesi"),
      bos: document.getElementById("not-bos"),
      ara: document.getElementById("not-ara"),
    };

    document.getElementById("not-yeni").addEventListener("click", () => this.formuAc(null));
    document.getElementById("not-iptal").addEventListener("click", () => this.formuKapat());
    this.el.sil.addEventListener("click", () => this.sil());
    this.el.ara.addEventListener("input", () => this.ciz());
    this.el.form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.kaydet();
    });

    this.ciz();
  },

  formuAc(id) {
    const not = this.liste.find((n) => n.id === id);
    this.duzenlenenId = not ? not.id : null;
    this.el.baslik.value = not ? not.baslik : "";
    this.el.icerik.value = not ? not.icerik : "";
    this.el.sil.classList.toggle("gizli", !not);
    this.el.form.classList.remove("gizli");
    window.scrollTo({ top: 0, behavior: "smooth" });
    (not ? this.el.icerik : this.el.baslik).focus();
  },

  formuKapat() {
    this.el.form.classList.add("gizli");
    this.duzenlenenId = null;
  },

  kaydet() {
    const baslik = this.el.baslik.value.trim();
    const icerik = this.el.icerik.value.trim();
    if (!baslik && !icerik) {
      bildir("Boş not kaydedilmedi");
      return;
    }

    const simdi = Date.now();
    if (this.duzenlenenId) {
      const not = this.liste.find((n) => n.id === this.duzenlenenId);
      Object.assign(not, { baslik, icerik, guncelleme: simdi });
    } else {
      this.liste.push({ id: yeniId(), baslik, icerik, olusturma: simdi, guncelleme: simdi });
    }

    Depo.yaz("notlar", this.liste);
    this.formuKapat();
    this.ciz();
    bildir("Not kaydedildi");
  },

  sil() {
    if (!this.duzenlenenId || !confirm("Bu not silinsin mi?")) return;
    Depo.silindiIsaretle([this.duzenlenenId]);
    this.liste = this.liste.filter((n) => n.id !== this.duzenlenenId);
    Depo.yaz("notlar", this.liste);
    this.formuKapat();
    this.ciz();
    bildir("Not silindi");
  },

  // Listeyi ekrana çizer. En son düzenlenen en üstte.
  ciz() {
    const aranan = this.el.ara.value.trim().toLocaleLowerCase("tr");
    const gorunen = this.liste
      .filter((n) => !aranan || (n.baslik + " " + n.icerik).toLocaleLowerCase("tr").includes(aranan))
      .sort((a, b) => b.guncelleme - a.guncelleme);

    this.el.liste.replaceChildren(
      ...gorunen.map((not) => {
        // Güvenlik notu: yazıları "textContent" ile koyuyoruz.
        // Böylece notun içine kod yazılsa bile çalışmaz, sadece yazı olarak görünür.
        const li = document.createElement("li");
        li.className = "not-ogesi";
        li.tabIndex = 0;

        const h3 = document.createElement("h3");
        h3.textContent = not.baslik || "(Başlıksız)";
        const p = document.createElement("p");
        p.textContent = not.icerik;
        const zaman = document.createElement("time");
        zaman.textContent = new Date(not.guncelleme).toLocaleString("tr-TR", {
          dateStyle: "medium",
          timeStyle: "short",
        });

        li.append(h3, p, zaman);
        li.addEventListener("click", () => this.formuAc(not.id));
        li.addEventListener("keydown", (e) => e.key === "Enter" && this.formuAc(not.id));
        return li;
      })
    );

    this.el.bos.classList.toggle("gizli", gorunen.length > 0);
    this.el.bos.textContent = aranan ? "Aramaya uyan not yok." : "Henüz not yok. “+ Yeni not” ile başla.";
  },
};
