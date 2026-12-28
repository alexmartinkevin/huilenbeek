// De twee nachtscènes: hoeveel mensen er op pad waren en hoeveel wolven er joegen.
// Ze worden aan de Regie toegevoegd. Alles speelt op vaste plekken met naamloze figuren.
import { hoogte, beekZ, PAD_X, ROTS } from './wereld.js';
import { lerp, klem } from './util.js';

const R = () => Math.random() - 0.5;
export const nachtscenes = {
  // Afwisseling: elk potje begint ergens anders en elke nacht schuift een plek op, dus nooit twee
  // nachten achter elkaar hetzelfde beeld.
  kies(l, soort) { return l[(Math.floor(this.zaad * 997 * soort) + this.st.ronde) % l.length]; },
  lot(i) { const x = Math.sin((this.zaad + this.st.ronde * 1.7 + i) * 127.1) * 43758.5453; return x - Math.floor(x); },
  // Precies zoveel lichtjes als er mensen op pad zijn. Wie het zijn, is niet te zien.
  async f_schimmen(s, n) {
    const W = this.w;
    const gaan = (i, pad, snel) => {
      const f = W.schim(i), [x, z] = pad[0];
      f.g.visible = true; f.g.position.set(x, W.grond(x, z), z); f.g.rotation.y = Math.atan2(pad[1][0] - x, pad[1][1] - z);
      return W.loop(f, pad, snel);
    };
    const licht = (i, kracht = 8) => {
      const f = W.schim(i), id = this.n; W.extra.color.set('#ffb25a');
      W.tween(7, () => { if (id !== this.n || !f.g.visible) return; const p = f.g.position, a = f.g.rotation.y; W.extra.position.set(p.x + Math.sin(a) * 0.9, p.y + 1.5, p.z + Math.cos(a) * 0.9); W.extra.intensity = kracht; }, (x) => x);
    };
    this.g.muziek('sluip');
    if (!n) await this.leegstraat(s);
    else {
      const [a, b] = this.kies([
        [{ p: [-3.5, 6.4, 25], l: [0.5, 1.8, 0], f: 37 }, { p: [2.5, 5.2, 22.5], l: [0, 1.7, 1], f: 37 }],
        [{ p: [9, 4.6, 21], l: [-1, 1.8, 0.5], f: 40 }, { p: [4, 4, 20], l: [-1.4, 1.7, 1], f: 38 }],
        [{ p: [-10, 8, 21], l: [0, 1.2, 0], f: 39 }, { p: [-6.5, 6.4, 20.5], l: [0.4, 1.4, 0.6], f: 37 }],
      ], 3);
      await s.knip(a, () => {
        this.schoon2(); W.zetLampen(0.6); W.vuurdoel = 0.55;
        // Ieder een eigen baan over het plein, om en om van links en van rechts.
        for (let i = 0; i < n; i++) {
          const kant = i % 2 ? -1 : 1, u = n === 1 ? 0.75 : ((i * 7 + 3) % n) / (n - 1), z = n === 2 ? [7.5, 3.6][i] : lerp(-6, 10.5, Math.min(1, u)), schuin = (this.lot(20 + i) - 0.5) * 5, X = 12.5 - Math.abs(z) * 0.18, begin = lerp(0.95, 0.05, ((i * 5 + 1) % n) / n);
          gaan(i, W.omVuur([[-kant * X * begin, z - schuin * 0.5], [0, z], [kant * X, z + schuin * 0.5]]), 2.1 + this.lot(60 + i) * 0.9);
        }
      });
      licht(n > 1 ? 1 : 0, 7);
      this.ui.onder(n === 1 ? 'Eén iemand gaat stilletjes de straat op.' : this.kies(['Overal gaan mensen stilletjes de straat op.', `${n} mensen glippen naar buiten.`, 'Deuren gaan open. Niemand zegt iets.'], 5));
      this.g.speel('deur'); this.g.speel('sluipen'); await s.shot(b, 6, (k) => k);
    }
    W.extra.intensity = 0;
  },

  // Niemand op pad: alleen wind, dwarrelend blad en een leeg plein.
  async leegstraat(s) {
    const W = this.w;
    await s.knip({ p: [6.4, 3.4, 18.6], l: [-1.5, 2.4, 0], f: 40 }, () => { this.schoon2(); W.zetLampen(0.45); W.vuurdoel = 0.35; W.wind = 2.2; W.fx.herfst(1); });
    this.ui.onder(this.kies(['Vannacht durft niemand naar buiten.', 'De straten blijven leeg.', 'Alleen de wind loopt over het plein.'], 5)); this.g.speel('uil');
    const cam = s.shot({ p: [3.4, 2.5, 16.4], l: [-1, 2.6, -1], f: 38 }, 6, (k) => k);
    for (let i = 0; i < 40 && s.nu(); i++) {
      const blad = i % 3 === 0;
      W.fx.rook({ x: -11 + Math.random() * 4, y: 0.4 + Math.random() * 1.6, z: Math.random() * 13 - 2, vx: 5 + Math.random() * 3, vy: 0.2, wieg: 0.6, kleur: blad ? '#a8643a' : '#8f86ab', maat: blad ? 0.18 : 1.6, maat2: blad ? 0.18 : 3.4, leven: 3, a: blad ? 0.9 : 0.08, vorm: blad ? 0 : 1, draai: i });
      await s.wacht(0.13);
    }
    await cam; W.wind = 1; W.fx.herfst(0);
  },

  // Zijn er wolven op jacht, dan staan er precies zoveel op de rots. Wie het zijn, blijft geheim.
  // Joeg er niemand, dan is de rots leeg.
  async f_huil(s, n) {
    const W = this.w, wl = W.wolven.slice(0, n), een = n === 1, rx = ROTS.x + 0.5, rz = ROTS.z + 2, ry = hoogte(rx, rz) + 0.1, A = 24, wijd = n < 2 ? 0 : 5, plaats = [[0, 0, 1.25], [-2.3, 1.1, 1.0], [2.2, 1.0, 1.0], [-3.9, 2.4, 0.9], [3.7, 2.2, 0.92], [0.4, 2.6, 0.86]], cam = [rx + 0.25 * A, ry + 2.3 - 0.142 * A, rz + A];
    this.g.muziek(n ? 'wolven' : 'nacht');
    await s.knip({ p: cam, l: [rx, ry + 1.7, rz], f: 21 + wijd }, () => { this.schoon2(); if (n) W.naarTijd('rood', 1.5); wl.forEach((w, i) => { const [a, b, g] = plaats[i], x = rx + a, q = rz + b; w.loopId = (w.loopId || 0) + 1; w.loop = 0; w.g.visible = true; w.g.scale.setScalar(g); w.g.position.set(x, hoogte(x, q) + 0.05, q); w.g.rotation.y = 1.25 - Math.sign(a) * 0.5; if (i % 2) w.zetZit(1); }); });
    this.ui.onder(n ? 'Er is vannacht gejaagd.' : 'Er is vannacht niet gejaagd.');
    s.shot({ p: cam, l: [rx, ry + 2, rz], f: 16.5 + wijd }, 6.5, (k) => k); await s.wacht(1); this.g.speel(n ? 'huil' : 'uil'); wl.forEach((w, i) => W.wacht(i * 0.45).then(() => s.nu() && w.zetHuil(1)));
    await s.wacht(3.9); wl.forEach((w) => w.zetHuil(0)); await s.wacht(1.2); this.g.muziek('nacht');
  },
};
