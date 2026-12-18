/* ============================================================
   yazitura.js — Yazı Tura oyunu.
   Her atış bir öncekinden tamamen bağımsızdır ve tam yarı yarıyadır:
   sonuç, tarayıcının güvenli rastgele sayı üretecinden (crypto) gelir.
   "Üst üste 5 tura geldi, sıra yazıda" diye bir şey yoktur;
   her atışta ihtimal yeniden %50 - %50'dir.
   ============================================================ */

const YaziTura = {
  sayim: { yazi: 0, tura: 0 },
  gecmis: [], // Son atışlar (en yenisi başta)
  aci: 0, // Paranın şu anki dönüş açısı (derece)
  atiliyor: false,

  baslat() {
    this.sayim = Depo.oku("yazitura.sayim", { yazi: 0, tura: 0 });
    this.gecmis = Depo.oku("yazitura.gecmis", []);
    this.el = {
      para: document.getElementById("yt-para"),
      durum: document.getElementById("yt-durum"),
      gecmis: document.getElementById("yt-gecmis"),
    };
    this.el.para.addEventListener("click", () => this.at());
    document.getElementById("yt-at").addEventListener("click", () => this.at());
    document.getElementById("yt-sifirla").addEventListener("click", () => {
      if (!confirm("Yazı Tura sayıları sıfırlansın mı?")) return;
      this.sayim = { yazi: 0, tura: 0 };
      this.gecmis = [];
      this.kaydet();
      this.ciz();
    });
    this.ciz();
  },

  // Tam %50: 0 ile 4.294.967.295 arasında rastgele bir sayının yarıdan küçük olup olmadığı
  rastgeleSonuc() {
    const sayi = crypto.getRandomValues(new Uint32Array(1))[0];
    return sayi < 2 ** 31 ? "yazi" : "tura";
  },

  at() {
    if (this.atiliyor) return;
    this.atiliyor = true;
    const sonuc = this.rastgeleSonuc();

    // Para birkaç tur döner, sonuç yüzü öne gelecek şekilde durur
    // (0° = YAZI önde, 180° = TURA önde)
    const turSayisi = 5 + Math.floor(Math.random() * 3);
    const hedef = sonuc === "yazi" ? 0 : 180;
    this.aci = this.aci - (this.aci % 360) + turSayisi * 360 + hedef;
    this.el.para.classList.add("donuyor");
    this.el.para.style.transform = `rotateY(${this.aci}deg)`;
    this.el.durum.textContent = "Para havada…";
    Ses.paraAt();

    setTimeout(() => {
      this.el.para.classList.remove("donuyor");
      this.sayim[sonuc]++;
      this.gecmis.unshift(sonuc);
      this.gecmis = this.gecmis.slice(0, 12);
      this.kaydet();
      this.ciz();
      this.el.durum.textContent = sonuc === "yazi" ? "YAZI geldi!" : "TURA geldi!";
      Ses.paraDus();
      this.atiliyor = false;
    }, 1300);
  },

  kaydet() {
    Depo.yaz("yazitura.sayim", this.sayim);
    Depo.yaz("yazitura.gecmis", this.gecmis);
  },

  ciz() {
    document.getElementById("yt-yazi").textContent = this.sayim.yazi;
    document.getElementById("yt-tura").textContent = this.sayim.tura;
    document.getElementById("yt-toplam").textContent = this.sayim.yazi + this.sayim.tura;
    this.el.gecmis.replaceChildren(
      ...this.gecmis.map((s) => {
        const c = document.createElement("span");
        c.className = "yt-cip " + s;
        c.textContent = s === "yazi" ? "Y" : "T";
        c.title = s === "yazi" ? "Yazı" : "Tura";
        return c;
      })
    );
  },
};
