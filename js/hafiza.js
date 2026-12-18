/* ============================================================
   hafiza.js — Hafıza Kartları.
   Kartlar ters duruyor; iki kart açarsın, aynıysa açık kalır,
   değilse geri kapanır. Bütün eşleri en az hamleyle ve en kısa
   sürede bulmaya çalışırsın. Bir hamle = iki kart açmak.
   Kartlardaki resimler emoji olduğu için hiçbir dosya gerekmez.
   Her zorluğun rekoru (en az hamle, en kısa süre) ayrı saklanır.
   ============================================================ */

const Hafiza = {
  // Zorluklar: sütun × satır
  MODLAR: {
    kolay: { sutun: 4, satir: 3 }, // 6 çift
    orta: { sutun: 4, satir: 4 }, // 8 çift
    zor: { sutun: 6, satir: 6 }, // 18 çift
  },

  // Kartlarda kullanılan resimler (her oyunda aralarından rastgele seçilir)
  RESIMLER: [
    "🍎", "🍋", "🍇", "🍓", "🍒", "🥝", "🍉", "🍑", "🥕", "🌽",
    "🐶", "🐱", "🦊", "🐼", "🐸", "🐧", "🦉", "🐢", "🐙", "🦋",
    "🌻", "🌵", "🍄", "⭐", "🌙", "☀️", "⚡", "❄️", "🔥", "🌈",
    "⚽", "🎈", "🎁", "🎸", "🚀", "⛵",
  ],

  SES_GECIKMESI: 500, // Eşleşti / eşleşmedi sesi, ikinci kart açıldıktan kaç ms sonra çalsın
  TITREME_SURESI: 400, // Yanlış eşte kartların titremesi (css'teki 0.4s ile aynı olmalı)
  DONUS_SURESI: 350, // Kartın ters dönmesi (css'teki 0.35s ile aynı olmalı)

  // Bir işi biraz bekleyip yapar; bu arada yeni oyun başladıysa yapmaz
  sonra(ms, is) {
    const no = this.oyunNo;
    setTimeout(() => no === this.oyunNo && is(), ms);
  },

  baslat() {
    this.el = {
      tahta: document.getElementById("hafiza-tahta"),
      durum: document.getElementById("hafiza-durum"),
      hamle: document.getElementById("hafiza-hamle"),
      sure: document.getElementById("hafiza-sure"),
      enAz: document.getElementById("hafiza-en-az"),
      enHizli: document.getElementById("hafiza-en-hizli"),
    };
    this.mod = Depo.oku("hafiza.mod", "kolay");
    if (!this.MODLAR[this.mod]) this.mod = "kolay";

    document.querySelectorAll(".hafiza-mod").forEach((d) =>
      d.addEventListener("click", () => {
        this.mod = d.dataset.mod;
        Depo.yaz("hafiza.mod", this.mod);
        this.yeniOyun();
      })
    );
    document.getElementById("hafiza-yeni").addEventListener("click", () => this.yeniOyun());
    document.getElementById("hafiza-sifirla").addEventListener("click", () => {
      if (!confirm("Bu zorluğun rekoru silinsin mi?")) return;
      localStorage.removeItem(Depo.ONEK + "hafiza.rekor." + this.mod);
      this.bilgiCiz();
    });

    // Süre sayacı: yalnızca oyun ekranı gerçekten görünürken ilerler
    // (başka sekmeye geçince ya da uygulama arka plandayken durur)
    setInterval(() => this.sayacIlerlet(), 250);

    this.yeniOyun();
  },

  // Kartları karıştırır (Fisher–Yates: her dizilişin ihtimali eşit)
  karistir(dizi) {
    for (let i = dizi.length - 1; i > 0; i--) {
      const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
      [dizi[i], dizi[j]] = [dizi[j], dizi[i]];
    }
    return dizi;
  },

  yeniOyun() {
    this.kilitli = false; // true iken (yanlış kartlar kapanana kadar) kart açılamaz
    const { sutun, satir } = this.MODLAR[this.mod];
    const ciftSayisi = (sutun * satir) / 2;
    const secilenler = this.karistir([...this.RESIMLER]).slice(0, ciftSayisi);
    this.kartlar = this.karistir([...secilenler, ...secilenler]).map((resim) => ({ resim, durum: "kapali" }));
    this.acik = []; // Şu an açık duran (henüz eşleşmemiş) kartların sırası
    this.hamle = 0;
    this.gecen = 0; // ms
    this.basladi = false;
    this.bitti = false;
    this.oyunNo = (this.oyunNo || 0) + 1;

    document.querySelectorAll(".hafiza-mod").forEach((d) => d.classList.toggle("secili", d.dataset.mod === this.mod));
    this.el.durum.textContent = "Eşleri bul";
    this.el.durum.classList.add("ipucu");

    const t = this.el.tahta;
    t.classList.remove("efekt-kazan");
    t.style.setProperty("--sutun", sutun);
    t.classList.toggle("buyuk", sutun > 4);
    t.replaceChildren(
      ...this.kartlar.map((k, i) => {
        const kart = document.createElement("button");
        kart.className = "hafiza-kart";
        kart.setAttribute("aria-label", `Kart ${i + 1}`);
        const ic = document.createElement("span");
        ic.className = "hafiza-ic";
        const arka = document.createElement("span");
        arka.className = "hafiza-yuz hafiza-arka";
        const on = document.createElement("span");
        on.className = "hafiza-yuz hafiza-on";
        on.textContent = k.resim;
        ic.append(arka, on);
        kart.append(ic);
        kart.addEventListener("click", () => this.kartAc(i));
        return kart;
      })
    );
    this.bilgiCiz();
  },

  kartAc(i) {
    const k = this.kartlar[i];
    if (this.bitti || this.kilitli || k.durum !== "kapali") return;

    if (!this.basladi) {
      this.basladi = true;
      this.el.durum.textContent = "";
      this.el.durum.classList.remove("ipucu");
    }

    k.durum = "acik";
    this.acik.push(i);
    this.kartCiz(i);
    Ses.kartCevir();

    if (this.acik.length < 2) return;

    this.hamle++;
    const [a, b] = this.acik;
    if (this.kartlar[a].resim === this.kartlar[b].resim) {
      this.kartlar[a].durum = this.kartlar[b].durum = "eslesti";
      this.acik = [];
      this.kartCiz(a);
      this.kartCiz(b);
      if (this.kartlar.every((x) => x.durum === "eslesti")) this.oyunBitti(b);
      else this.sonra(this.SES_GECIKMESI, () => Ses.eslesme());
    } else {
      // Yanlış eş: kartlar kapanıp düzelene kadar başka kart açılamaz.
      // Önce ses + titreme, titreme bitince kartlar ters döner, dönüş bitince kilit açılır.
      this.kilitli = true;
      const kartlar = [a, b].map((j) => this.el.tahta.children[j]);
      this.sonra(this.SES_GECIKMESI, () => {
        Ses.eslesmedi();
        kartlar.forEach((kart) => kart.classList.add("titre"));
        this.sonra(this.TITREME_SURESI, () => {
          kartlar.forEach((kart) => kart.classList.remove("titre"));
          this.yanlislariKapat();
          this.sonra(this.DONUS_SURESI, () => (this.kilitli = false));
        });
      });
    }
    this.bilgiCiz();
  },

  yanlislariKapat() {
    this.acik.forEach((j) => {
      this.kartlar[j].durum = "kapali";
      this.kartCiz(j);
    });
    this.acik = [];
  },

  kartCiz(i) {
    const kart = this.el.tahta.children[i];
    const durum = this.kartlar[i].durum;
    kart.classList.toggle("acik", durum !== "kapali");
    kart.classList.toggle("eslesti", durum === "eslesti");
    kart.disabled = durum === "eslesti";
    kart.setAttribute("aria-label", durum === "kapali" ? `Kart ${i + 1}` : `Kart ${i + 1}: ${this.kartlar[i].resim}`);
  },

  oyunBitti(sonKart) {
    this.bitti = true;
    const rekor = this.rekorOku();
    const yeniHamle = rekor.hamle === null || this.hamle < rekor.hamle;
    const yeniSure = rekor.sure === null || this.gecen < rekor.sure;
    if (yeniHamle) rekor.hamle = this.hamle;
    if (yeniSure) rekor.sure = this.gecen;
    Depo.yaz("hafiza.rekor." + this.mod, rekor);

    let mesaj = `Bitti! ${this.hamle} hamle, ${this.sureYazi(this.gecen)}`;
    if (yeniHamle || yeniSure) mesaj += " · Yeni rekor 🎉";
    this.el.durum.textContent = mesaj;

    // Kartlar, son açılan karttan dışa doğru dalga gibi zıplar (css: kare-zipla)
    const { sutun } = this.MODLAR[this.mod];
    const r0 = Math.floor(sonKart / sutun), c0 = sonKart % sutun;
    const no = this.oyunNo;
    setTimeout(() => {
      if (no !== this.oyunNo) return; // Bu arada yeni oyun başladıysa efekt yapma
      [...this.el.tahta.children].forEach((kart, i) => {
        const uzaklik = Math.hypot(Math.floor(i / sutun) - r0, (i % sutun) - c0);
        kart.style.animationDelay = (uzaklik * 0.07).toFixed(2) + "s";
      });
      this.el.tahta.classList.add("efekt-kazan");
      Ses.galibiyet();
    }, this.SES_GECIKMESI); // Diğer eşleşme sesleriyle aynı anda
  },

  sayacIlerlet() {
    const simdi = Date.now();
    const fark = simdi - (this.sonTik || simdi);
    this.sonTik = simdi;
    const gorunur = document.visibilityState === "visible" && this.el.tahta.offsetParent !== null;
    if (!this.basladi || this.bitti || !gorunur) return;
    this.gecen += Math.min(fark, 1000);
    this.el.sure.textContent = this.sureYazi(this.gecen);
  },

  rekorOku() {
    return Depo.oku("hafiza.rekor." + this.mod, { hamle: null, sure: null });
  },

  // 83500 ms → "1:23"
  sureYazi(ms) {
    const sn = Math.floor(ms / 1000);
    return `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, "0")}`;
  },

  bilgiCiz() {
    const rekor = this.rekorOku();
    this.el.hamle.textContent = this.hamle;
    this.el.sure.textContent = this.sureYazi(this.gecen);
    this.el.enAz.textContent = rekor.hamle === null ? "—" : rekor.hamle;
    this.el.enHizli.textContent = rekor.sure === null ? "—" : this.sureYazi(rekor.sure);
  },
};
