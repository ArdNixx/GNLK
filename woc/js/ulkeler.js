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
  // Noktaları [x, y] sırayla birleştirip boyar
  cokgen(x, renk, noktalar) {
    x.fillStyle = renk;
    x.beginPath();
    noktalar.forEach(([a, b]) => x.lineTo(a, b));
    x.closePath();
    x.fill();
  },
};

// Brezilya'nın 27 yıldızı: [x, y, yarıçap]. Kürenin ortası 0, yarıçapı 735
const BREZILYA_YILDIZLARI = [
  [-600, -132, 32], [-535, 177, 32], [-625, 243, 26], [-463, 132, 15], [-382, 250, 26], [-404, 323, 21],
  [228, -228, 32], [515, 258, 32], [617, 265, 21], [545, 323, 26], [368, 477, 26], [367, 551, 21],
  [441, 419, 21], [500, 382, 26], [365, 405, 21], [-280, 30, 26], [200, -37, 21], [0, 330, 32],
  [85, 184, 26], [0, 118, 26], [-74, 184, 21], [-37, 235, 15], [220, 495, 26], [283, 430, 21],
  [162, 412, 21], [-295, 390, 32], [0, 575, 11],
];

// Arjantin'in Mayıs Güneşi: sırayla 16 düz, 16 dalgalı ışın ve yüz
function mayisGunesi(x) {
  const sari = "#f6b40e", koyu = "#85340a";
  x.save();
  x.translate(1.5, 1);
  x.fillStyle = sari;
  for (let i = 0; i < 32; i++) {
    x.save();
    x.rotate((i * Math.PI) / 16);
    x.beginPath();
    x.moveTo(-0.013, -0.1);
    if (i % 2) {
      x.bezierCurveTo(-0.035, -0.17, 0.012, -0.2, -0.004, -0.265);
      x.bezierCurveTo(0.03, -0.2, -0.012, -0.17, 0.013, -0.1);
    } else {
      x.lineTo(0, -0.285);
      x.lineTo(0.013, -0.1);
    }
    x.fill();
    x.restore();
  }
  Sekil.daire(x, koyu, 0, 0, 0.125);
  Sekil.daire(x, sari, 0, 0, 0.117);
  x.strokeStyle = koyu;
  x.lineWidth = 0.009;
  [-1, 1].forEach((y) => {
    Sekil.daire(x, koyu, y * 0.043, -0.02, 0.012);
    x.beginPath(); // Kaş ve burun
    x.moveTo(y * 0.075, -0.035);
    x.quadraticCurveTo(y * 0.045, -0.065, y * 0.016, -0.035);
    x.lineTo(y * 0.012, 0.025);
    x.stroke();
  });
  x.beginPath(); // Ağız
  x.arc(0, 0.03, 0.04, 0.5, Math.PI - 0.5);
  x.stroke();
  x.restore();
}

// İspanya'nın arması (sadeleştirilmiş). 100 birim = bayrağın yarı boyu
function ispanyaArmasi(x) {
  const altin = "#e8a800", koyu = "#7a4a00", kirmizi = "#ad1519", beyaz = "#f4f4f4", mavi = "#0039a0", mor = "#a5387f";
  const kutu = (renk, ...yer) => Sekil.kutu(x, renk, ...yer);
  const tac = (ox, alt, en, boy) => {
    const sol = ox - en / 2, ust = alt - boy;
    Sekil.cokgen(x, koyu, [[sol, alt], [sol - 1, ust + boy * 0.3], [sol + en * 0.25, ust + boy * 0.5], [ox, ust],
      [sol + en * 0.75, ust + boy * 0.5], [sol + en + 1, ust + boy * 0.3], [sol + en, alt]]);
    Sekil.cokgen(x, altin, [[sol + 0.8, alt - 0.8], [sol + 0.2, ust + boy * 0.42], [sol + en * 0.27, ust + boy * 0.62], [ox, ust + boy * 0.16],
      [sol + en * 0.73, ust + boy * 0.62], [sol + en - 0.2, ust + boy * 0.42], [sol + en - 0.8, alt - 0.8]]);
    kutu(kirmizi, sol + en * 0.15, alt - boy * 0.24, en * 0.7, boy * 0.12);
  };
  x.save();
  x.translate(1, 1);
  x.scale(0.01, 0.01);

  // Herkül sütunları, üstlerinde taçlar, üzerlerinde kırmızı kurdele
  [-1, 1].forEach((y) => {
    const o = y * 32;
    kutu(koyu, o - 4, -19, 8, 49);
    kutu(beyaz, o - 3.2, -18, 6.4, 47);
    kutu(altin, o - 5, -21, 10, 3.5);
    kutu(altin, o - 5, 28, 10, 3.5);
    kutu(mavi, o - 6, 31.5, 12, 2);
    kutu(beyaz, o - 6, 33.5, 12, 1.5);
    tac(o, -21, 10, 9);
    Sekil.cokgen(x, kirmizi, [[o - 6, -5], [o + 6, -9], [o + 6, -2], [o - 6, 2]]);
    Sekil.cokgen(x, kirmizi, [[o - 6, 11], [o + 6, 7], [o + 6, 14], [o - 6, 18]]);
  });

  // Kalkan
  const kalkan = (pay) => {
    const e = 23 + pay;
    x.beginPath();
    x.moveTo(-e, -20 - pay);
    x.lineTo(e, -20 - pay);
    x.lineTo(e, 18);
    x.bezierCurveTo(e, 32 + pay, 12, 36 + pay, 0, 37 + pay);
    x.bezierCurveTo(-12, 36 + pay, -e, 32 + pay, -e, 18);
    x.closePath();
  };
  x.fillStyle = koyu;
  kalkan(1.2);
  x.fill();
  x.save();
  kalkan(0);
  x.clip();
  kutu(kirmizi, -23, -20, 23, 25); // Kastilya: kale
  kutu(altin, -18, -5, 13, 6);
  [-18, -13.75, -9.5].forEach((a) => kutu(altin, a, -12, 4.5, 8));
  kutu(altin, -13, -15, 3, 4);
  kutu(mavi, -12.8, -3, 2.6, 4);
  kutu(beyaz, 0, -20, 23, 25); // Leon: şaha kalkmış aslan
  Sekil.cokgen(x, mor, [[6, -14], [9, -17], [12, -15], [13, -11], [16, -8], [17, -11], [15, -14], [18, -17], [19, -14], [19, -8],
    [17, -4], [18, 0], [16, 2], [14, 2], [15, 0], [13, -3], [11, -2], [10, 2], [7, 2], [9, -1], [9, -5], [5, -4], [4, -6], [8, -8], [4, -9], [4, -11], [8, -11]]);
  kutu("#f8c300", -23, 5, 23, 33); // Aragon: dört kırmızı çubuk
  for (let i = 0; i < 4; i++) kutu(kirmizi, -20.4 + i * 5.1, 5, 2.6, 33);
  kutu(kirmizi, 0, 5, 23, 33); // Navarra: altın zincirler
  x.strokeStyle = altin;
  x.lineWidth = 1.3;
  x.strokeRect(3, 8, 16, 18);
  x.beginPath();
  [[3, 8, 19, 26], [19, 8, 3, 26], [11, 8, 11, 26], [3, 17, 19, 17]].forEach(([a, b, c, e]) => {
    x.moveTo(a, b);
    x.lineTo(c, e);
  });
  x.stroke();
  Sekil.daire(x, "#058e6e", 11, 17, 1.6);
  Sekil.cokgen(x, beyaz, [[-8, 38], [-6, 31], [0, 26], [6, 31], [8, 38]]); // Granada: nar
  Sekil.cokgen(x, "#058e6e", [[-3, 36], [0, 31], [3, 36]]);
  Sekil.daire(x, kirmizi, 0, 31.5, 2.2);
  x.restore();

  // Ortada Bourbon kalkanı: üç zambak
  x.beginPath();
  x.ellipse(0, 5, 7.5, 9, 0, 0, 7);
  x.fillStyle = mavi;
  x.fill();
  x.strokeStyle = kirmizi;
  x.lineWidth = 1.6;
  x.stroke();
  [[-3, 2], [3, 2], [0, 8.5]].forEach(([a, b]) => {
    Sekil.cokgen(x, altin, [[a, b - 3], [a + 1, b - 0.5], [a + 2.4, b - 1], [a + 1, b + 1], [a + 1, b + 2], [a - 1, b + 2], [a - 1, b + 1], [a - 2.4, b - 1], [a - 1, b - 0.5]]);
  });

  // Kraliyet tacı
  tac(0, -21.5, 34, 17);
  Sekil.daire(x, altin, 0, -39, 1.8);
  x.restore();
}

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
    ciz(x) {
      Sekil.yatay(x, "#aa151b", "#f1bf00", "#f1bf00", "#aa151b");
      Sekil.kutu(x, "#f1bf00", 0, 0.5, 3, 1); // İki sarı şeridin arasında çizgi kalmasın
      ispanyaArmasi(x);
    },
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
      x.translate(1.5, 1);
      x.scale(0.5 / 735, 0.5 / 735); // Bundan sonra kürenin yarıçapı 735
      BREZILYA_YILDIZLARI.forEach(([a, b, r]) => Sekil.yildiz(x, "#ffffff", a, b, r));
      // Kürenin üstündeki beyaz kuşak ve yazısı
      x.beginPath();
      x.arc(0, 0, 735, 0, 7);
      x.clip();
      x.strokeStyle = "#ffffff";
      x.lineWidth = 105;
      x.beginPath();
      x.arc(-420, 1470, 1732, 0, 7);
      x.stroke();
      x.fillStyle = "#009739";
      x.font = "bold 84px Arial, sans-serif";
      x.textAlign = "center";
      x.textBaseline = "alphabetic";
      x.translate(-420, 1470);
      [..."ORDEM E PROGRESSO"].forEach((harf, i) => {
        x.save();
        x.rotate(((-7.5 + i * 2.6) * Math.PI) / 180);
        x.fillText(harf, 0, -1702);
        x.restore();
      });
    },
  },
  arjantin: {
    ad: "Arjantin", den: "Arjantin'den", renk: "#83b0d6", baskent: "#618ca4",
    ciz(x) {
      Sekil.yatay(x, "#74acdf", "#ffffff", "#74acdf");
      mayisGunesi(x);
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
      // Çarkın göbeği ve kolların arasındaki noktalar
      Sekil.daire(x, "#000080", 1.5, 1, 0.05);
      for (let i = 0; i < 24; i++) {
        const a = ((i + 0.5) * Math.PI) / 12;
        Sekil.daire(x, "#000080", 1.5 + 0.24 * Math.cos(a), 1 + 0.24 * Math.sin(a), 0.012);
      }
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
