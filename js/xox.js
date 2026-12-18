/* ============================================================
   xox.js — XOX (Tic-Tac-Toe) oyunu.
   Modlar:
     "iki"   → Aynı cihazda iki kişi
     "kolay" → Bilgisayar ortalama 3 oyunda 1 kaybeder
     "orta"  → Bilgisayar ortalama 5 oyunda 1 kaybeder
     "zor"   → Bilgisayar ortalama 15 oyunda 1 kaybeder
   Bilgisayar en iyi hamleyi minimax algoritmasıyla bulur, ama insan gibi
   ara sıra hata yapar (ayarlar aşağıda ZORLUK içinde).
   Skorlar her mod için ayrı ayrı cihazda saklanır.
   ============================================================ */

const XOX = {
  // Kazanma çizgileri: tahtadaki kare numaraları (0-8)
  //  0 | 1 | 2
  //  3 | 4 | 5
  //  6 | 7 | 8
  CIZGILER: [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // yatay
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // dikey
    [0, 4, 8], [2, 4, 6],            // çapraz
  ],

  tahta: Array(9).fill(null), // Her kare: null, "X" veya "O"
  sira: "X",                  // X her zaman başlar
  bitti: false,
  mod: "kolay",
  skor: { X: 0, O: 0, berabere: 0 },

  baslat() {
    this.mod = Depo.oku("xox.mod", "kolay");
    // Kaldırılan "yenilmez" modu seçiliyse en yakını olan "zor"a geç
    if (!["kolay", "orta", "zor", "iki"].includes(this.mod)) this.mod = "zor";
    this.skorYukle();

    this.el = {
      tahta: document.getElementById("xox-tahta"),
      durum: document.getElementById("xox-durum"),
      skorX: document.getElementById("xox-skor-x"),
      skorO: document.getElementById("xox-skor-o"),
      skorB: document.getElementById("xox-skor-b"),
      etiketO: document.getElementById("xox-etiket-o"),
    };

    // 9 kareyi oluştur
    for (let i = 0; i < 9; i++) {
      const kare = document.createElement("button");
      kare.className = "xox-kare";
      kare.setAttribute("aria-label", `Kare ${i + 1}`);
      kare.addEventListener("click", () => this.oyuncuHamlesi(i));
      this.el.tahta.append(kare);
    }

    document.querySelectorAll(".xox-mod").forEach((d) =>
      d.addEventListener("click", () => {
        this.mod = d.dataset.mod;
        Depo.yaz("xox.mod", this.mod);
        this.skorYukle();
        this.yeniOyun();
      })
    );
    document.getElementById("xox-yeni").addEventListener("click", () => this.yeniOyun());
    document.getElementById("xox-sifirla").addEventListener("click", () => {
      if (!confirm("Skorlar sıfırlansın mı?")) return;
      this.skor = { X: 0, O: 0, berabere: 0 };
      this.skorKaydet();
      this.ciz();
    });

    // Skor tablosundaki ve oyun menüsündeki X / O harflerini de aynı çizimle değiştir
    document.querySelectorAll("span.xox-x, span.xox-o").forEach((s) => {
      s.replaceChildren(this.isaretCiz(s.classList.contains("xox-x") ? "X" : "O"));
    });

    this.yeniOyun();
  },

  // Her modun skoru ayrı saklanır (ör. "xox.skor.zor")
  skorYukle() {
    this.skor = Depo.oku("xox.skor." + this.mod, { X: 0, O: 0, berabere: 0 });
  },

  skorKaydet() {
    Depo.yaz("xox.skor." + this.mod, this.skor);
  },

  oyunNo: 0,

  // Karelerin sırayla yükselip inmesi (animasyonun kendisi css/style.css'te).
  // Dalga her zaman son hamlenin yapıldığı kareden başlar ve dışa doğru yayılır:
  // her karenin gecikmesi, o kareye olan uzaklıkla orantılı.
  efekt(sinif, merkez) {
    const ADIM = { "efekt-kazan": 0.08, "efekt-kaybet": 0.11, "efekt-berabere": 0.09 }[sinif];
    const r0 = Math.floor(merkez / 3), c0 = merkez % 3;
    [...this.el.tahta.children].forEach((kare, i) => {
      const uzaklik = Math.hypot(Math.floor(i / 3) - r0, (i % 3) - c0);
      kare.style.animationDelay = (uzaklik * ADIM).toFixed(2) + "s";
    });
    const t = this.el.tahta;
    t.classList.remove("efekt-kazan", "efekt-kaybet", "efekt-berabere");
    void t.offsetWidth; // Aynı efekt art arda gelirse yeniden başlasın
    t.classList.add(sinif);
  },

  // X ve O'yu yuvarlak uçlu çizgilerle çizer (yazı tipi yerine küçük bir SVG resim).
  // Konulduğunda kalemle çiziliyormuş gibi belirir (css: .isaret).
  isaretCiz(isaret) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("class", "isaret isaret-" + isaret.toLowerCase());
    svg.setAttribute("aria-hidden", "true");
    const parca = (ad, nitelikler) => {
      const p = document.createElementNS(ns, ad);
      for (const [k, v] of Object.entries(nitelikler)) p.setAttribute(k, v);
      p.setAttribute("pathLength", "1");
      svg.append(p);
    };
    if (isaret === "X") {
      parca("line", { x1: 25, y1: 25, x2: 75, y2: 75 });
      parca("line", { x1: 75, y1: 25, x2: 25, y2: 75 });
    } else {
      parca("circle", { cx: 50, cy: 50, r: 27 });
    }
    return svg;
  },

  yeniOyun() {
    this.el.tahta.classList.remove("efekt-kazan", "efekt-kaybet", "efekt-berabere");
    this.oyunNo++;
    this.tahta = Array(9).fill(null);
    this.sira = "X";
    this.bitti = false;
    this.kazananCizgi = null;
    this.ciz();
  },

  bilgisayarMi() {
    return this.mod !== "iki";
  },

  oyuncuHamlesi(i) {
    if (this.bitti || this.tahta[i]) return;
    if (this.bilgisayarMi() && this.sira === "O") return; // Bilgisayarın sırası
    this.hamleYap(i);

    // Bilgisayara karşıysa, kısa bir beklemeden sonra o oynar
    if (!this.bitti && this.bilgisayarMi()) {
      const oyunNo = this.oyunNo;
      setTimeout(() => {
        // Bu arada yeni oyun başlatıldıysa eski hamleyi yapma
        if (oyunNo === this.oyunNo && !this.bitti) this.hamleYap(this.bilgisayarSecimi());
      }, 350);
    }
  },

  hamleYap(i) {
    this.tahta[i] = this.sira;
    const sonuc = this.sonucBul(this.tahta);

    Ses.hamle(this.sira);

    if (sonuc) {
      // Sonuç sesi ve tahta efekti:
      // bilgisayara karşı X kazanırsa galibiyet, O kazanırsa mağlubiyet;
      // iki kişilikte kim kazanırsa galibiyet.
      if (!sonuc.kazanan) {
        Ses.beraberlik();
        this.efekt("efekt-berabere", i);
      } else if (sonuc.kazanan === "X" || !this.bilgisayarMi()) {
        Ses.galibiyet();
        this.efekt("efekt-kazan", i);
      } else {
        Ses.maglubiyet();
        this.efekt("efekt-kaybet", i);
      }
    }

    if (sonuc) {
      this.bitti = true;
      this.kazananCizgi = sonuc.cizgi;
      if (sonuc.kazanan) this.skor[sonuc.kazanan]++;
      else this.skor.berabere++;
      this.skorKaydet();
    } else {
      this.sira = this.sira === "X" ? "O" : "X";
    }
    this.ciz();
  },

  // Oyun bittiyse { kazanan: "X"|"O"|null, cizgi } döner, bitmediyse null
  sonucBul(tahta) {
    for (const c of this.CIZGILER) {
      const [a, b, d] = c;
      if (tahta[a] && tahta[a] === tahta[b] && tahta[a] === tahta[d]) {
        return { kazanan: tahta[a], cizgi: c };
      }
    }
    if (tahta.every(Boolean)) return { kazanan: null, cizgi: null };
    return null;
  },

  /* ---------- Zorluk seviyeleri ----------
     Bilgisayar insan gibi hata yapar; her hamlede şu ihtimallerle:
       kazanmayiKacirma  : Kazanacağı hamleyi görmez
       engellemeyiUnutma : Senin kazanmak üzere olduğunu fark etmez
       stratejiHatasi    : En iyi hamle yerine "akla yatkın" ama zayıf bir hamle yapar
                           (merkez, köşe, kendi ikilisini kurmak gibi — rastgele değil)
     Hedef: bilgisayarın ortalama kaç oyunda bir kaybettiği.
     40.000'er oyunluk simülasyonla ayarlandı (iyi oynayan ve orta oynayan
     iki farklı oyuncu modeline karşı sonuçlar neredeyse aynı çıktı):
       kolay → 3 oyunda 1     orta → 5 oyunda 1     zor → 15 oyunda 1
     (Orta önce 7'de 1'di; fazla zor geldiği için 5'te 1'e indirildi.)
     Bir seviyeyi kolaylaştırmak için sayıları büyüt, zorlaştırmak için küçült. */
  ZORLUK: {
    kolay: { kazanmayiKacirma: 0.07, engellemeyiUnutma: 0.11, stratejiHatasi: 0.14 },
    orta: { kazanmayiKacirma: 0.04, engellemeyiUnutma: 0.062, stratejiHatasi: 0.078 },
    zor: { kazanmayiKacirma: 0.004, engellemeyiUnutma: 0.018, stratejiHatasi: 0.028 },
  },

  bilgisayarSecimi() {
    const z = this.ZORLUK[this.mod] || this.ZORLUK.orta;
    const bos = this.bosKareler();
    const sans = (oran) => Math.random() < oran;

    // 1) Kazanabiliyorsa kazanır (genelde)
    const kazandiran = this.tehditler("O");
    if (kazandiran.length && !sans(z.kazanmayiKacirma)) return kazandiran[0];

    // 2) Sen kazanmak üzereysen engeller (genelde)
    const tehlike = this.tehditler("X");
    if (tehlike.length) {
      const engel = tehlike.filter((i) => !kazandiran.includes(i));
      if (engel.length && !sans(z.engellemeyiUnutma)) return engel[0];
      return this.makulHamle([...tehlike, ...kazandiran]); // Fark etmedi
    }
    if (kazandiran.length) return this.makulHamle(kazandiran); // Kazanmayı görmedi

    // 3) Normal hamle: çoğunlukla en iyisi, bazen akla yatkın ama zayıf bir hamle
    const enIyiler = this.enIyiHamleler(bos);
    if (sans(z.stratejiHatasi) && enIyiler.length < bos.length) return this.makulHamle(enIyiler);

    // Eşit iyi hamleler arasından rastgele seç ki her oyun aynı olmasın
    return enIyiler[Math.floor(Math.random() * enIyiler.length)];
  },

  bosKareler() {
    return this.tahta.map((v, i) => (v ? null : i)).filter((i) => i !== null);
  },

  // "isaret" tek hamlede kazanabiliyorsa, kazandıran kareleri döner
  tehditler(isaret) {
    return this.bosKareler().filter((i) => this.denemeSonucu(i, isaret) === isaret);
  },

  // İnsanın aklına gelecek bir hamle: merkez > köşeler > kenarlar,
  // kendi ikilisini kurmayı da sever. "haric"teki kareleri seçmez.
  makulHamle(haric) {
    const AGIRLIK = [2, 1, 2, 1, 3, 1, 2, 1, 2];
    let adaylar = this.bosKareler().filter((i) => !haric.includes(i));
    if (!adaylar.length) adaylar = this.bosKareler();

    const puanlar = adaylar.map((i) => {
      this.tahta[i] = "O";
      const ikili = this.CIZGILER.filter(
        (c) => c.includes(i) && c.filter((j) => this.tahta[j] === "O").length === 2 && c.every((j) => this.tahta[j] !== "X")
      ).length;
      this.tahta[i] = null;
      return AGIRLIK[i] + ikili * 1.5;
    });

    // Puanı yüksek olan daha sık seçilir ama her zaman değil
    let r = Math.random() * puanlar.reduce((a, b) => a + b, 0);
    for (let k = 0; k < adaylar.length; k++) {
      r -= puanlar[k];
      if (r <= 0) return adaylar[k];
    }
    return adaylar[adaylar.length - 1];
  },

  // i karesine "isaret" konursa oyun biter mi? Kazananı döner.
  denemeSonucu(i, isaret) {
    this.tahta[i] = isaret;
    const sonuc = this.sonucBul(this.tahta);
    this.tahta[i] = null;
    return sonuc && sonuc.kazanan;
  },

  enIyiHamleler(bos) {
    // Minimax — tüm olası oyunları sonuna kadar deneyip en iyi hamleyi seçer.
    // O (bilgisayar) için kazanç +, X için kazanç − puan. Erken kazanmak daha çok puan.
    let enIyiPuan = -Infinity;
    let enIyiler = [];
    for (const i of bos) {
      this.tahta[i] = "O";
      const puan = this.minimax(this.tahta, false, 0);
      this.tahta[i] = null;
      if (puan > enIyiPuan) {
        enIyiPuan = puan;
        enIyiler = [i];
      } else if (puan === enIyiPuan) {
        enIyiler.push(i);
      }
    }
    return enIyiler;
  },

  minimax(tahta, siraO, derinlik) {
    const sonuc = this.sonucBul(tahta);
    if (sonuc) {
      if (sonuc.kazanan === "O") return 10 - derinlik;
      if (sonuc.kazanan === "X") return derinlik - 10;
      return 0;
    }
    let en = siraO ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (tahta[i]) continue;
      tahta[i] = siraO ? "O" : "X";
      const puan = this.minimax(tahta, !siraO, derinlik + 1);
      tahta[i] = null;
      en = siraO ? Math.max(en, puan) : Math.min(en, puan);
    }
    return en;
  },

  ciz() {
    // Kareler
    [...this.el.tahta.children].forEach((kare, i) => {
      // İşareti sadece değiştiyse yeniden çiz (yoksa çizim animasyonu her seferinde baştan oynar)
      const isaret = this.tahta[i] || "";
      if (kare.dataset.isaret !== isaret) {
        kare.dataset.isaret = isaret;
        kare.replaceChildren(...(isaret ? [this.isaretCiz(isaret)] : []));
        kare.setAttribute("aria-label", `Kare ${i + 1}${isaret ? ": " + isaret : ""}`);
      }
      kare.className = "xox-kare" + (this.tahta[i] ? " " + this.tahta[i].toLowerCase() : "");
      if (this.kazananCizgi && this.kazananCizgi.includes(i)) kare.classList.add("kazanan");
      kare.disabled = this.bitti || !!this.tahta[i];
    });

    // Mod düğmeleri
    document.querySelectorAll(".xox-mod").forEach((d) => d.classList.toggle("secili", d.dataset.mod === this.mod));

    // Durum yazısı
    const oAdi = this.bilgisayarMi() ? "Bilgisayar" : "O";
    const sonuc = this.sonucBul(this.tahta);
    if (sonuc && sonuc.kazanan === "X") {
      this.el.durum.textContent = this.bilgisayarMi() ? "Kazandın! 🎉" : "X kazandı! 🎉";
    } else if (sonuc && sonuc.kazanan === "O") {
      this.el.durum.textContent = this.bilgisayarMi() ? "Bilgisayar kazandı 🤖" : "O kazandı! 🎉";
    } else if (sonuc) {
      this.el.durum.textContent = "Berabere 🤝";
    } else if (this.bilgisayarMi()) {
      this.el.durum.textContent = this.sira === "X" ? "Sıra sende (X)" : "Bilgisayar düşünüyor…";
    } else {
      this.el.durum.textContent = `Sıra: ${this.sira}`;
    }

    // Skor
    this.el.etiketO.textContent = oAdi;
    document.getElementById("xox-etiket-x").textContent = this.bilgisayarMi() ? "Sen" : "Oyuncu 1";
    if (!this.bilgisayarMi()) this.el.etiketO.textContent = "Oyuncu 2";
    this.el.skorX.textContent = this.skor.X;
    this.el.skorO.textContent = this.skor.O;
    this.el.skorB.textContent = this.skor.berabere;
  },
};
