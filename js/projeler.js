/* ============================================================
   projeler.js — Proje takibi.
   İki görünüm var:
     - Liste: tüm projeler, durumları ve ilerleme çubukları
     - Detay: bir projenin adı, açıklaması, durumu ve adımları
   Bir proje şu şekilde saklanır:
   { id, ad, aciklama, durum, adimlar: [{ id, metin, bitti }], olusturma, guncelleme }
   ============================================================ */

const Projeler = {
  DURUMLAR: {
    fikir: { ad: "Fikir", simge: "💡" },
    devam: { ad: "Devam ediyor", simge: "🚧" },
    beklemede: { ad: "Beklemede", simge: "⏸️" },
    bitti: { ad: "Bitti", simge: "✅" },
  },

  liste: [],
  filtre: "hepsi",
  acikId: null, // Detayı açık olan proje (liste görünümünde null)

  baslat() {
    this.liste = Depo.oku("projeler", []);

    const $ = (id) => document.getElementById(id);
    this.el = {
      listeGorunum: $("proje-liste-gorunum"),
      detayGorunum: $("proje-detay-gorunum"),
      liste: $("proje-listesi"),
      bos: $("proje-bos"),
      filtreler: $("proje-filtreler"),
      ad: $("proje-ad"),
      aciklama: $("proje-aciklama"),
      durum: $("proje-durum"),
      ilerleme: $("proje-ilerleme"),
      ilerlemeYazi: $("proje-ilerleme-yazi"),
      adimlar: $("proje-adimlar"),
      adimForm: $("proje-adim-form"),
      adimMetin: $("proje-adim-metin"),
    };

    // Durum seçeneklerini ve filtre düğmelerini oluştur
    for (const [anahtar, d] of Object.entries(this.DURUMLAR)) {
      this.el.durum.append(new Option(`${d.simge} ${d.ad}`, anahtar));
      const dugme = document.createElement("button");
      dugme.className = "filtre";
      dugme.dataset.filtre = anahtar;
      dugme.textContent = d.ad;
      this.el.filtreler.append(dugme);
    }
    this.el.filtreler.addEventListener("click", (e) => {
      const dugme = e.target.closest(".filtre");
      if (!dugme) return;
      this.filtre = dugme.dataset.filtre;
      this.listeyiCiz();
    });

    $("proje-yeni").addEventListener("click", () => this.yeni());
    $("proje-geri").addEventListener("click", () => this.listeyeDon());
    $("proje-sil").addEventListener("click", () => this.sil());

    // Ad, açıklama ve durum değişince otomatik kaydet (ayrı "Kaydet" düğmesi yok)
    this.el.ad.addEventListener("input", () => this.alanGuncelle("ad", this.el.ad.value));
    this.el.aciklama.addEventListener("input", () => this.alanGuncelle("aciklama", this.el.aciklama.value));
    this.el.durum.addEventListener("change", () => {
      this.alanGuncelle("durum", this.el.durum.value);
      this.detayiCiz();
    });

    this.el.adimForm.addEventListener("submit", (e) => {
      e.preventDefault();
      this.adimEkle();
    });

    this.listeyiCiz();
  },

  acik() {
    return this.liste.find((p) => p.id === this.acikId);
  },

  kaydet() {
    Depo.yaz("projeler", this.liste);
  },

  ilerleme(proje) {
    const toplam = proje.adimlar.length;
    const biten = proje.adimlar.filter((a) => a.bitti).length;
    return { toplam, biten, yuzde: toplam ? Math.round((biten / toplam) * 100) : 0 };
  },

  // ---------- Proje işlemleri ----------

  yeni() {
    const simdi = Date.now();
    const proje = { id: yeniId(), ad: "", aciklama: "", durum: "fikir", adimlar: [], olusturma: simdi, guncelleme: simdi };
    this.liste.push(proje);
    this.kaydet();
    this.detayAc(proje.id);
    this.el.ad.focus();
  },

  alanGuncelle(alan, deger) {
    const proje = this.acik();
    proje[alan] = deger;
    proje.guncelleme = Date.now();
    this.kaydet();
  },

  sil() {
    const proje = this.acik();
    if (!confirm(`"${proje.ad || "Adsız proje"}" silinsin mi?`)) return;
    Depo.silindiIsaretle([proje.id]);
    this.liste = this.liste.filter((p) => p.id !== proje.id);
    this.kaydet();
    this.listeyeDon();
    bildir("Proje silindi");
  },

  // ---------- Adım işlemleri ----------

  adimEkle() {
    const metin = this.el.adimMetin.value.trim();
    if (!metin) return;
    this.acik().adimlar.push({ id: yeniId(), metin, bitti: false });
    this.el.adimMetin.value = "";
    this.adimlarDegisti();
  },

  adimDegistir(adimId) {
    const adim = this.acik().adimlar.find((a) => a.id === adimId);
    adim.bitti = !adim.bitti;
    this.adimlarDegisti();
  },

  adimSil(adimId) {
    const proje = this.acik();
    proje.adimlar = proje.adimlar.filter((a) => a.id !== adimId);
    this.adimlarDegisti();
  },

  adimTasi(adimId, yon) {
    const adimlar = this.acik().adimlar;
    const i = adimlar.findIndex((a) => a.id === adimId);
    const j = i + yon;
    if (j < 0 || j >= adimlar.length) return;
    [adimlar[i], adimlar[j]] = [adimlar[j], adimlar[i]];
    this.adimlarDegisti();
  },

  adimlarDegisti() {
    const proje = this.acik();
    proje.guncelleme = Date.now();
    const { toplam, biten } = this.ilerleme(proje);

    // Küçük kolaylıklar: ilk adım bitince "Devam ediyor"a, hepsi bitince "Bitti"ye geç
    if (biten > 0 && proje.durum === "fikir") proje.durum = "devam";
    if (toplam > 0 && biten === toplam && proje.durum !== "bitti") {
      proje.durum = "bitti";
      bildir("Tüm adımlar tamam! 🎉");
    } else if (biten < toplam && proje.durum === "bitti") {
      proje.durum = "devam"; // Yeni adım eklendi ya da bir adımın işareti kaldırıldı
    }

    this.kaydet();
    this.detayiCiz();
  },

  // ---------- Görünümler ----------

  detayAc(id) {
    this.acikId = id;
    this.el.listeGorunum.classList.add("gizli");
    this.el.detayGorunum.classList.remove("gizli");
    this.detayiCiz();
    window.scrollTo({ top: 0 });
  },

  listeyeDon() {
    // Hiçbir şey yazılmamış boş projeyi tutma
    const proje = this.acik();
    if (proje && !proje.ad.trim() && !proje.aciklama.trim() && !proje.adimlar.length) {
      this.liste = this.liste.filter((p) => p.id !== proje.id);
      this.kaydet();
    }
    this.acikId = null;
    this.el.detayGorunum.classList.add("gizli");
    this.el.listeGorunum.classList.remove("gizli");
    this.listeyiCiz();
  },

  ilerlemeCubugu(yuzde) {
    const dis = document.createElement("div");
    dis.className = "ilerleme";
    const ic = document.createElement("div");
    ic.style.width = yuzde + "%";
    dis.append(ic);
    return dis;
  },

  listeyiCiz() {
    this.el.filtreler.querySelectorAll(".filtre").forEach((d) =>
      d.classList.toggle("secili", d.dataset.filtre === this.filtre)
    );

    // Sıralama: önce devam edenler, sonra en son güncellenen
    const sira = { devam: 0, fikir: 1, beklemede: 2, bitti: 3 };
    const gorunen = this.liste
      .filter((p) => this.filtre === "hepsi" || p.durum === this.filtre)
      .sort((a, b) => sira[a.durum] - sira[b.durum] || b.guncelleme - a.guncelleme);

    this.el.liste.replaceChildren(
      ...gorunen.map((p) => {
        const { toplam, biten, yuzde } = this.ilerleme(p);
        const d = this.DURUMLAR[p.durum];

        const li = document.createElement("li");
        li.className = "proje-ogesi durum-" + p.durum;
        li.tabIndex = 0;

        const ust = document.createElement("div");
        ust.className = "proje-ust";
        const ad = document.createElement("h3");
        ad.textContent = p.ad || "Adsız proje";
        const rozet = document.createElement("span");
        rozet.className = "rozet";
        rozet.textContent = `${d.simge} ${d.ad}`;
        ust.append(ad, rozet);

        const alt = document.createElement("div");
        alt.className = "proje-alt";
        const sayi = document.createElement("small");
        sayi.textContent = toplam ? `${biten}/${toplam} adım · %${yuzde}` : "Henüz adım yok";
        alt.append(this.ilerlemeCubugu(yuzde), sayi);

        li.append(ust);
        if (p.aciklama.trim()) {
          const acik = document.createElement("p");
          acik.textContent = p.aciklama;
          li.append(acik);
        }
        li.append(alt);

        li.addEventListener("click", () => this.detayAc(p.id));
        li.addEventListener("keydown", (e) => e.key === "Enter" && this.detayAc(p.id));
        return li;
      })
    );

    this.el.bos.classList.toggle("gizli", gorunen.length > 0);
    this.el.bos.textContent = this.liste.length ? "Bu durumda proje yok." : "Henüz proje yok. “+ Yeni proje” ile başla.";
  },

  detayiCiz() {
    const proje = this.acik();
    if (!proje) return;

    // Kullanıcı yazarken imleç kaymasın diye sadece farklıysa güncelle
    if (this.el.ad.value !== proje.ad) this.el.ad.value = proje.ad;
    if (this.el.aciklama.value !== proje.aciklama) this.el.aciklama.value = proje.aciklama;
    this.el.durum.value = proje.durum;

    const { toplam, biten, yuzde } = this.ilerleme(proje);
    this.el.ilerleme.className = "durum-" + proje.durum; // Çubuk rengi duruma göre
    this.el.ilerleme.replaceChildren(this.ilerlemeCubugu(yuzde));
    this.el.ilerlemeYazi.textContent = toplam ? `${biten}/${toplam} adım tamamlandı · %${yuzde}` : "Adım ekleyerek ilerlemeyi takip et.";

    this.el.adimlar.replaceChildren(
      ...proje.adimlar.map((adim, i) => {
        const li = document.createElement("li");
        li.className = "gorev-ogesi" + (adim.bitti ? " bitti" : "");

        const kutu = document.createElement("input");
        kutu.type = "checkbox";
        kutu.checked = adim.bitti;
        kutu.setAttribute("aria-label", "Tamamlandı");
        kutu.addEventListener("change", () => this.adimDegistir(adim.id));

        const yazi = document.createElement("span");
        yazi.textContent = adim.metin;

        const yukari = this.kucukDugme("↑", "Yukarı taşı", () => this.adimTasi(adim.id, -1));
        yukari.disabled = i === 0;
        const asagi = this.kucukDugme("↓", "Aşağı taşı", () => this.adimTasi(adim.id, 1));
        asagi.disabled = i === proje.adimlar.length - 1;
        const sil = this.kucukDugme("✕", "Sil", () => this.adimSil(adim.id));

        li.append(kutu, yazi, yukari, asagi, sil);
        return li;
      })
    );
  },

  kucukDugme(yazi, baslik, tikla) {
    const d = document.createElement("button");
    d.type = "button";
    d.className = "sil-dugme";
    d.textContent = yazi;
    d.title = baslik;
    d.setAttribute("aria-label", baslik);
    d.addEventListener("click", tikla);
    return d;
  },
};
