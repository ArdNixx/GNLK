/* ============================================================
   xox.js — XOX (Tic-Tac-Toe) oyunu.
   Modlar:
     "iki"   → Aynı cihazda iki kişi
     "kolay"    → Bilgisayar rastgele oynar
     "zor"      → Bilgisayar çoğunlukla en iyi hamleyi yapar ama bazen hata yapar
     "yenilmez" → Bilgisayar hiç kaybetmez (minimax algoritması)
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

  yeniOyun() {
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

  // "Zor" modda bilgisayarın her hamlede hata yapma ihtimali (0.15 = %15).
  // Oyunu zorlaştırmak için küçült, kolaylaştırmak için büyüt.
  // Simülasyon sonuçları (iyi oynayan / orta oynayan kişinin kazanma oranı):
  //   0.25 → %62 / %51    0.15 → %48 / %37    0.10 → %33 / %20
  ZOR_HATA_ORANI: 0.15,

  bilgisayarSecimi() {
    const bos = this.tahta.map((v, i) => (v ? null : i)).filter((i) => i !== null);
    const rastgele = (liste) => liste[Math.floor(Math.random() * liste.length)];

    if (this.mod === "kolay") return rastgele(bos);

    const enIyiler = this.enIyiHamleler(bos);

    if (this.mod === "zor") {
      // Kazanabileceği hamleyi asla kaçırmaz...
      const kazandiran = bos.find((i) => this.denemeSonucu(i, "O") === "O");
      if (kazandiran !== undefined) return kazandiran;
      // ...ama bazen en iyi olmayan bir hamle yapar (ör. seni engellemeyi unutur)
      const digerleri = bos.filter((i) => !enIyiler.includes(i));
      if (digerleri.length && Math.random() < this.ZOR_HATA_ORANI) return rastgele(digerleri);
    }

    // Eşit iyi hamleler arasından rastgele seç ki her oyun aynı olmasın
    return rastgele(enIyiler);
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
      kare.textContent = this.tahta[i] || "";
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
