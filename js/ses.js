/* ============================================================
   ses.js — Küçük ses efektleri.
   Ses dosyası yok: sesler tarayıcının kendi ses motoruyla (Web Audio)
   o anda üretilir. Dışarıdan hiçbir şey indirilmez.
   Sesler bilerek kısık ve kısa tutuldu.
   iPhone'da telefon sessizdeyse (yan düğme) ses çıkmaz.
   ============================================================ */

const Ses = {
  baglam: null,

  // Ses motorunu hazırlar. Tarayıcılar sesi ancak bir dokunuştan sonra açar;
  // ilk hamle bir dokunuş olduğu için sorun olmaz.
  hazirla() {
    if (!this.baglam) {
      const Motor = window.AudioContext || window.webkitAudioContext;
      if (!Motor) return null;
      this.baglam = new Motor();
    }
    if (this.baglam.state === "suspended") this.baglam.resume();
    return this.baglam;
  },

  // Tek bir kısa nota çalar: yumuşak başlar, hızla söner.
  // frekans: perde (Hz), gecikme/sure: saniye, siddet: 0–1 (çok küçük tutuluyor)
  nota(frekans, gecikme, sure, siddet, dalga = "sine", bitisFrekansi = frekans) {
    const c = this.hazirla();
    if (!c) return;
    const t = c.currentTime + gecikme;
    const osilator = c.createOscillator();
    const kazanc = c.createGain();
    osilator.type = dalga;
    osilator.frequency.setValueAtTime(frekans, t);
    osilator.frequency.exponentialRampToValueAtTime(bitisFrekansi, t + sure);
    kazanc.gain.setValueAtTime(0.0001, t);
    kazanc.gain.exponentialRampToValueAtTime(siddet, t + 0.01);
    kazanc.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    osilator.connect(kazanc).connect(c.destination);
    osilator.start(t);
    osilator.stop(t + sure + 0.05);
  },

  // Hamle: kısa, yumuşak bir "tık". X biraz tiz, O biraz pes.
  hamle(isaret) {
    const f = isaret === "X" ? 700 : 520;
    this.nota(f, 0, 0.09, 0.07, "sine", f * 0.6);
  },

  // Galibiyet: yükselen dört notalık kısa bir melodi (Do-Mi-Sol-Do)
  galibiyet() {
    [523, 659, 784, 1047].forEach((f, i) => this.nota(f, 0.12 + i * 0.09, i === 3 ? 0.4 : 0.16, 0.06, "triangle"));
  },
};
