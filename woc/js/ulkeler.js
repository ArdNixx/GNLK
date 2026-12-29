/* ============================================================
   ulkeler.js — War of Countries'te seçilebilen ülkeler ve bayrakları.
   Windows bayrak emojilerini göstermediği için bayraklar burada çizilir.

   Yeni ülke eklemek için ULKELER'e bir satır yaz:
   - den: "-den / -dan" eki almış hali (savaş haberlerinde kullanılır)
   - renk: haritadaki rengi, bayrağından gelir. Bayrakları aynı renkte olanlar
     (ör. Türkiye, Çin, Japonya, İngiltere) o rengin ayrı tonlarını alır.
     Renkler ölçülerek seçildi: hiçbir çift karışmaz, renk körlüğünde de. Eklediğin
     ülkenin rengi listedekilerden ve kâğıttan (#d9cdb0) belirgin farklı olsun.
   - baskent: başkent alanının rengi. Ülke renginin açık ya da koyu tonu, yine ölçülerek seçildi
   - ciz(b): bayrağı 3 × 2 birimlik alana çizer
   ============================================================ */

// Bayrak çizerken kullanılan şekiller. x: tuval, alan 3 birim en, 2 birim boy
const Sekil = {
  kutu(x, renk, sol, ust, en, boy) {
    x.fillStyle = renk;
    x.fillRect(sol, ust, en, boy);
  },
  // Üstten alta eşit şeritler
  yatay(x, ...renkler) {
    renkler.forEach((r, i) => this.kutu(x, r, 0, (2 * i) / renkler.length, 3, 2 / renkler.length));
  },
  // Soldan sağa eşit şeritler
  dikey(x, ...renkler) {
    renkler.forEach((r, i) => this.kutu(x, r, (3 * i) / renkler.length, 0, 3 / renkler.length, 2));
  },
  daire(x, renk, ox, oy, r) {
    x.fillStyle = renk;
    x.beginPath();
    x.arc(ox, oy, r, 0, 7);
    x.fill();
  },
  // aci: ilk ucun yönü (derece, 0 = yukarı)
  yildiz(x, renk, ox, oy, r, aci = 0) {
    x.fillStyle = renk;
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = ((aci - 90 + i * 36) * Math.PI) / 180, u = i % 2 ? r * 0.382 : r;
      x.lineTo(ox + u * Math.cos(a), oy + u * Math.sin(a));
    }
    x.closePath();
    x.fill();
  },
};

const ULKELER = {
  turkiye: {
    ad: "Türkiye", den: "Türkiye'den", renk: "#a62924", baskent: "#c8626c",
    ciz(x) {
      Sekil.yatay(x, "#e30a17");
      Sekil.daire(x, "#ffffff", 1, 1, 0.5);
      Sekil.daire(x, "#e30a17", 1.125, 1, 0.4);
      Sekil.yildiz(x, "#ffffff", 1.64, 1, 0.25, -90);
    },
  },
  almanya: {
    ad: "Almanya", den: "Almanya'dan", renk: "#201f1e", baskent: "#4a4846",
    ciz: (x) => Sekil.yatay(x, "#1a1a1a", "#dd0000", "#ffce00"),
  },
  fransa: {
    ad: "Fransa", den: "Fransa'dan", renk: "#306bab", baskent: "#4d8fd9",
    ciz: (x) => Sekil.dikey(x, "#0055a4", "#ffffff", "#ef4135"),
  },
  italya: {
    ad: "İtalya", den: "İtalya'dan", renk: "#256344", baskent: "#468671",
    ciz: (x) => Sekil.dikey(x, "#009246", "#ffffff", "#ce2b37"),
  },
  ispanya: {
    ad: "İspanya", den: "İspanya'dan", renk: "#d5b533", baskent: "#9c8421",
    ciz: (x) => Sekil.yatay(x, "#aa151b", "#f1bf00", "#f1bf00", "#aa151b"),
  },
  ingiltere: {
    ad: "İngiltere", den: "İngiltere'den", renk: "#6b1f37", baskent: "#965170",
    ciz(x) {
      Sekil.yatay(x, "#ffffff");
      Sekil.kutu(x, "#ce1124", 0, 0.8, 3, 0.4);
      Sekil.kutu(x, "#ce1124", 1.3, 0, 0.4, 2);
    },
  },
  abd: {
    ad: "ABD", den: "ABD'den", renk: "#1c3672", baskent: "#4a529c",
    ciz(x) {
      Sekil.yatay(x, ...Array.from({ length: 13 }, (_, i) => (i % 2 ? "#ffffff" : "#b22234")));
      Sekil.kutu(x, "#3c3b6e", 0, 0, 1.2, 14 / 13);
      // 9 sıra yıldız: 6, 5, 6, 5...
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 6 - (r % 2); c++) Sekil.yildiz(x, "#ffffff", 0.1 + (r % 2) * 0.1 + c * 0.2, ((r + 1) * 14) / 130, 0.05);
      }
    },
  },
  brezilya: {
    ad: "Brezilya", den: "Brezilya'dan", renk: "#71a970", baskent: "#5c8239",
    ciz(x) {
      Sekil.yatay(x, "#009739");
      x.fillStyle = "#fedd00";
      x.beginPath();
      [[0.25, 1], [1.5, 0.17], [2.75, 1], [1.5, 1.83]].forEach(([a, b]) => x.lineTo(a, b));
      x.fill();
      Sekil.daire(x, "#012169", 1.5, 1, 0.5);
      // Kürenin üstündeki beyaz kuşak
      x.strokeStyle = "#ffffff";
      x.lineWidth = 0.08;
      x.beginPath();
      x.arc(1.3, 1.95, 1.05, -1.87, -0.86);
      x.stroke();
    },
  },
  arjantin: {
    ad: "Arjantin", den: "Arjantin'den", renk: "#83b0d6", baskent: "#618ca4",
    ciz(x) {
      Sekil.yatay(x, "#74acdf", "#ffffff", "#74acdf");
      Sekil.daire(x, "#f6b40e", 1.5, 1, 0.2);
    },
  },
  japonya: {
    ad: "Japonya", den: "Japonya'dan", renk: "#e78fa1", baskent: "#a5667f",
    ciz(x) {
      Sekil.yatay(x, "#ffffff");
      Sekil.daire(x, "#bc002d", 1.5, 1, 0.6);
    },
  },
  cin: {
    ad: "Çin", den: "Çin'den", renk: "#d84f1f", baskent: "#fb7d56",
    ciz(x) {
      Sekil.yatay(x, "#ee1c25");
      Sekil.yildiz(x, "#ffff00", 0.5, 0.5, 0.3);
      // Küçük yıldızların birer ucu büyük yıldıza bakar
      [[1, 0.2], [1.2, 0.4], [1.2, 0.7], [1, 0.9]].forEach(([a, b]) =>
        Sekil.yildiz(x, "#ffff00", a, b, 0.1, (Math.atan2(0.5 - b, 0.5 - a) * 180) / Math.PI + 90)
      );
    },
  },
  hindistan: {
    ad: "Hindistan", den: "Hindistan'dan", renk: "#d6872d", baskent: "#96680f",
    ciz(x) {
      Sekil.yatay(x, "#ff9933", "#ffffff", "#138808");
      x.strokeStyle = "#000080";
      x.lineWidth = 0.05;
      x.beginPath();
      x.arc(1.5, 1, 0.27, 0, 7);
      x.stroke();
      x.lineWidth = 0.02;
      x.beginPath();
      for (let i = 0; i < 24; i++) {
        x.moveTo(1.5, 1);
        x.lineTo(1.5 + 0.27 * Math.cos((i * Math.PI) / 12), 1 + 0.27 * Math.sin((i * Math.PI) / 12));
      }
      x.stroke();
    },
  },
};

const Bayrak = {
  // Bayrağı tuvalde verilen yere çizer (boyu eninin 2/3'ü)
  ciz(x, ulke, sol, ust, en) {
    x.save();
    x.translate(sol, ust);
    x.scale(en / 3, en / 3);
    x.beginPath();
    x.rect(0, 0, 3, 2);
    x.clip();
    ULKELER[ulke].ciz(x);
    x.restore();
  },

  // Sayfaya konacak küçük bayrak. en: kaç piksel görüneceği
  yap(ulke, en) {
    const t = document.createElement("canvas"), kat = 3; // Keskin görünsün diye 3 kat büyük çizilir
    t.className = "woc-bayrak";
    t.width = en * kat;
    t.height = Math.round((en * kat * 2) / 3);
    t.style.width = en + "px";
    t.setAttribute("aria-hidden", "true");
    this.ciz(t.getContext("2d"), ulke, 0, 0, t.width);
    return t;
  },
};
