/* ============================================================
   yazitura.js — Yazı Tura.
   Paraya dokununca atılır. Güneşli yüz = Yazı, ay ve yıldızlı yüz = Tura.
   Her atış bir öncekinden tamamen bağımsızdır ve tam yarı yarıyadır:
   sonuç, tarayıcının güvenli rastgele sayı üretecinden (crypto) gelir.
   Önceki atışlar hatırlanmaz; her atışta ihtimal yeniden %50 - %50'dir.
   ============================================================ */

const YaziTura = {
  SURE: 3300, // Atışın süresi (ms) — css/style.css'teki 3.3s ile aynı olmalı
  aci: 0, // Paranın şu anki dönüş açısı (derece)
  atiliyor: false,

  baslat() {
    this.el = {
      sahne: document.getElementById("yt-sahne"),
      para: document.getElementById("yt-para"),
      durum: document.getElementById("yt-durum"),
    };
    document.querySelector(".para-yazi").append(this.gunesCiz());
    document.querySelector(".para-tura").append(this.ayCiz());
    this.kenarEkle();
    this.el.para.addEventListener("click", () => this.at());

    // Eski sürümün tuttuğu sayılar ve geçmiş artık kullanılmıyor; temizle
    localStorage.removeItem(Depo.ONEK + "yazitura.sayim");
    localStorage.removeItem(Depo.ONEK + "yazitura.gecmis");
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

    // Para yukarı-aşağı yönde (yatay eksende) birkaç tur döner ve
    // sonuç yüzü öne gelecek şekilde durur (0° = güneş/Yazı, 180° = ay/Tura)
    const tur = 9 + Math.floor(Math.random() * 3);
    const hedef = sonuc === "yazi" ? 0 : 180;
    const baslangic = this.aci;
    this.aci = baslangic - (baslangic % 360) + tur * 360 + hedef;
    const donus = (this.aci - baslangic) / 360; // Bu atışta dönülen tur sayısı

    this.el.para.classList.add("donuyor");
    this.el.sahne.classList.remove("atiliyor");
    void this.el.sahne.offsetWidth; // Havaya kalkma animasyonu her atışta baştan başlasın
    this.el.sahne.classList.add("atiliyor");
    this.el.para.style.transform = `rotateX(${this.aci}deg)`;
    this.el.durum.textContent = "";
    this.el.durum.classList.remove("ipucu");
    Ses.paraAt(donus, this.SURE / 1000);

    setTimeout(() => {
      this.el.para.classList.remove("donuyor");
      this.el.durum.textContent = sonuc === "yazi" ? "Yazı" : "Tura";
      Ses.paraDus();
      this.atiliyor = false;
    }, this.SURE);
  },

  // Paranın kalınlığı: iki yüzün arasına üst üste ince diskler dizilir.
  // Para eğilince ya da dönerken bu disklerin kenarları, tırtıllı bir para kenarı gibi görünür.
  KALINLIK: 12, // piksel — css'teki --para-kalinlik ile aynı olmalı
  kenarEkle() {
    const para = this.el.para;
    for (let z = -this.KALINLIK / 2 + 0.5; z < this.KALINLIK / 2; z += 1) {
      const katman = document.createElement("span");
      katman.className = "para-kenar";
      katman.style.transform = `translateZ(${z}px)`;
      para.prepend(katman);
    }
  },

  /* ---------- Para yüzlerindeki çizimler (küçük SVG resimler) ---------- */
  svg() {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 100 100");
    s.setAttribute("class", "para-cizim");
    s.setAttribute("aria-hidden", "true");
    // Kenar süsü: noktalı dış halka + ince iç halka
    this.ekle(s, "circle", { cx: 50, cy: 50, r: 41, class: "noktali", pathLength: 100 });
    this.ekle(s, "circle", { cx: 50, cy: 50, r: 36, class: "ince" });
    return s;
  },

  ekle(ust, ad, nitelikler) {
    const p = document.createElementNS("http://www.w3.org/2000/svg", ad);
    for (const [k, v] of Object.entries(nitelikler)) p.setAttribute(k, v);
    ust.append(p);
    return p;
  },

  // Yazı yüzü: ışınlı bir güneş
  gunesCiz() {
    const s = this.svg();
    this.ekle(s, "circle", { cx: 50, cy: 50, r: 11, class: "dolu" });
    this.ekle(s, "circle", { cx: 50, cy: 50, r: 15.5, class: "ince" });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const ic = 19.5, dis = i % 2 ? 25 : 29.5; // Uzun-kısa sırayla
      this.ekle(s, "line", {
        x1: (50 + Math.cos(a) * ic).toFixed(2), y1: (50 + Math.sin(a) * ic).toFixed(2),
        x2: (50 + Math.cos(a) * dis).toFixed(2), y2: (50 + Math.sin(a) * dis).toFixed(2),
      });
    }
    return s;
  },

  // Tura yüzü: hilal ve üç parıltı
  ayCiz() {
    const s = this.svg();
    this.ekle(s, "path", { class: "dolu", d: "M60 32.8 A21 21 0 1 0 67 58.9 A15 15 0 0 1 60 32.8 Z", transform: "translate(-4 0)" });
    // Dört köşeli parıltı: (x, y) merkezli, b büyüklüğünde
    const parilti = (x, y, b) => {
      const k = b * 0.26;
      return `M${x} ${y - b} L${x + k} ${y - k} L${x + b} ${y} L${x + k} ${y + k} L${x} ${y + b} L${x - k} ${y + k} L${x - b} ${y} L${x - k} ${y - k} Z`;
    };
    this.ekle(s, "path", { class: "dolu", d: parilti(62, 45, 5.5) });
    this.ekle(s, "path", { class: "dolu", d: parilti(71, 59, 3.5) });
    this.ekle(s, "path", { class: "dolu", d: parilti(69, 30, 2.6) });
    return s;
  },
};
