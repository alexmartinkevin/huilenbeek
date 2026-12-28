// De twee nachtscènes: hoeveel mensen er op pad waren en hoeveel wolven er joegen.
// Ze worden aan de Regie toegevoegd. Alles speelt op vaste plekken met naamloze figuren.
import { hoogte, beekZ, PAD_X, ROTS, SHOTS } from './wereld.js';
import { lerp, klem } from './util.js';

const R = () => Math.random() - 0.5;
export const nachtscenes = {
  // Afwisseling: elk potje begint ergens anders en elke nacht schuift een plek op, dus nooit twee
  // nachten achter elkaar hetzelfde beeld.
  kies(l, soort) { return l[(Math.floor(this.zaad * 997 * soort) + this.st.ronde) % l.length]; },
  lot(i) { const x = Math.sin((this.zaad + this.st.ronde * 1.7 + i) * 127.1) * 43758.5453; return x - Math.floor(x); },
  // Eerst een rustig beeld van het dorp, met groot in beeld hoeveel mensen er uit huis waren. Pas daarna lopen ze.
  async f_geteld(s, n) {
    this.g.muziek('sluip'); await s.knip({ p: [-9, 8.5, 30], l: [0, 4, -5], f: 36 }, () => this.schoon2());
    this.ui.titel(n ? `${n} ${n === 1 ? 'mens was' : 'mensen waren'} vannacht uit huis` : 'Vannacht was niemand uit huis', 'Wolven op jacht zijn niet meegeteld.', 0); this.g.speel('keus');
    await s.shot({ p: [-6, 7.4, 28], l: [0, 3.8, -5], f: 36 }, 4.2, (k) => k); this.ui.leeg();
  },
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
      W.tween(9, () => { if (id !== this.n || !f.g.visible) return; const p = f.g.position, a = f.g.rotation.y; W.extra.position.set(p.x + Math.sin(a) * 0.9, p.y + 1.5, p.z + Math.cos(a) * 0.9); W.extra.intensity = kracht; }, (x) => x);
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
          gaan(i, W.omVuur([[-kant * X * begin, z - schuin * 0.5], [0, z], [kant * X, z + schuin * 0.5]]), 1.7 + this.lot(60 + i) * 0.7);
        }
      });
      licht(n > 1 ? 1 : 0, 7);
      this.ui.onder(n === 1 ? '1 mens gaat stilletjes de straat op.' : `${n} mensen gaan stilletjes de straat op.`);
      this.g.speel('deur'); this.g.speel('sluipen'); await s.shot(b, 8, (k) => k);
    }
    W.extra.intensity = 0;
  },

  // Elke stap duurt zo lang als je nodig hebt om hem rustig te lezen of te horen.
  async f_uitleg(s) {
    const W = this.w, g = this.g, rij = (a, b) => (a + ' ' + b).split(/\s+/).length, l = () => this.levend();
    const stap = async (kop, tekst, van, naar, voor, o = {}) => {
      const d = Math.max(5.5, rij(kop, tekst) * 0.36 + 1.8); await s.klaar(W.zwart(true, 0.32)); this.ui.leeg(); W.bollen.weg(); this.schoon2(); voor?.(); W.shot(van, 0); W.zwart(false, 0.45);
      this.ui.uitleg(kop, tekst, o.toestel); o.dan?.(); await s.shot(naar, d, (k) => k);
    };
    const dag = (muziek = 'lobby') => () => { W.ravenWeg(); W.naarTijd('dag', 0.1); this.ramen(1); W.zetPodium(false); g.muziek(muziek); this.verzamel(s, true); this.gezichten(); }, nacht = () => { this.nachtBasis(); W.naarTijd('nacht', 0.1); };
    W.allesBinnen(); await stap('Welkom in Huilenbeek', 'Een gezellig dorp. Maar een paar bewoners zijn stiekem weerwolven.', { p: [-3, 13, 50], l: [0, 6.4, -8], f: 36 }, { p: [1, 10, 42], l: [0, 5.6, -8], f: 35 }, () => { W.naarTijd('dag', 0.1); this.ramen(1); g.muziek('lobby'); });
    await stap('Jij krijgt een geheime rol', 'Je ziet hem op je telefoon. Laat hem aan niemand zien.', { p: [0, 6, 26], l: [4.4, 2.9, -2], f: 38 }, { p: [2, 5.6, 24.5], l: [4.4, 2.8, -2], f: 38 }, dag(), { toestel: 'rol' });
    await stap('Kies samen een burgemeester', 'Die leest elke ochtend één geheime stem van de dag ervoor.', { p: [4, 5.6, 21], l: [0, 2.4, 0], f: 38 }, { p: [1, 4.6, 17.5], l: [0, 2.2, 0.6], f: 38 }, () => { dag('stem')(); W.zetPodium(true); });
    await stap('Kies wat je ’s nachts doet', 'Blijf je slapen, verstop je je, of ga je kijken bij een ander?', { p: [-9, 8, 29], l: [3, 3.6, -5], f: 36 }, { p: [-6, 7, 27], l: [3, 3.4, -5], f: 36 }, () => { nacht(); W.zetPodium(false); }, { toestel: 'nacht' });
    await stap('De wolven gaan samen op jacht', 'Ze kiezen één huis. Iedereen die daar is, kan sterven.', { p: [ROTS.x + 6.3, hoogte(ROTS.x + 0.5, ROTS.z + 2) - 1, ROTS.z + 26], l: [ROTS.x + 0.5, hoogte(ROTS.x + 0.5, ROTS.z + 2) + 2, ROTS.z + 2], f: 25 }, { p: [ROTS.x + 6.3, hoogte(ROTS.x + 0.5, ROTS.z + 2) - 1, ROTS.z + 26], l: [ROTS.x + 0.5, hoogte(ROTS.x + 0.5, ROTS.z + 2) + 2.2, ROTS.z + 2], f: 20 }, () => { nacht(); W.naarTijd('rood', 0.1); g.muziek('wolven'); W.wolven.slice(0, 2).forEach((w, i) => { const x = ROTS.x + 0.5 - i * 2.3, z = ROTS.z + 2 + i * 1.1; w.loopId = (w.loopId || 0) + 1; w.loop = 0; w.g.visible = true; w.g.scale.setScalar(1.2 - i * 0.2); w.g.position.set(x, hoogte(x, z) + 0.05, z); w.g.rotation.y = 1.25 + i * 0.5; }); }, { dan: () => { W.wacht(1.2).then(() => { if (!s.nu()) return; g.speel('huil'); W.wolven.slice(0, 2).forEach((w) => w.zetHuil(1)); }); W.wacht(4.6).then(() => s.nu() && W.wolven.forEach((w) => w.zetHuil(0))); } });
    await stap('Kijk daarna wat jij zag', 'Je ziet wie er in hetzelfde huis was als jij. Laat niemand meekijken.', { p: [5, 6, 26], l: [3.4, 3, -4], f: 36 }, { p: [3, 5.4, 25], l: [3.4, 3, -4], f: 36 }, nacht, { toestel: 'zag' });
    await stap('De zon komt op', 'Het dorp hoort wie er dood is, en waar die gevonden is.', { p: [-4, 10, 44], l: [0, 6.4, -8], f: 36 }, { p: [-1, 9, 38], l: [0, 5.6, -8], f: 36 }, () => { W.allesBinnen(); W.naarTijd('dageraad', 0.1); g.muziek('stil'); g.speel('ochtend'); });
    await stap('Praat met elkaar', 'Wat zag je vannacht? Vertel de waarheid, of juist niet. Wolven liegen ook.', { p: [7.5, 3.6, 14], l: [-1, 2.2, -3], f: 40 }, { p: [2, 3.8, 15], l: [-0.5, 2.2, -3], f: 40 }, dag('dag'), { dan: async () => { while (s.nu()) { const q = l()[Math.floor(Math.random() * l().length)]; if (!q || !q.buiten) return; W.spreekt(q.id, 1.8); await s.wacht(2); } } });
    await stap('Stem wie er weg moet', 'Wie de meeste stemmen krijgt, verlaat het dorp. Is het gelijk, dan blijft iedereen.', { p: [3, 5.8, 26], l: [4.4, 2.9, -2.4], f: 38 }, { p: [2, 5.4, 24], l: [4.4, 2.8, -2.4], f: 38 }, dag('stem'), { toestel: 'stem', dan: async () => { const q = l()[1]; for (let i = 0; q && i < 4 && s.nu(); i++) { W.bollen.daal(q.id, () => q.pop.g.position, i, 4, 1.4); g.speel('keus'); await s.wacht(0.7); } } });
    await stap('Dood? Dan speel je door als geest', 'Je zweeft ’s nachts overal binnen en stuurt een raaf naar wie je verdenkt.', { p: [-3, 7.4, 25], l: [0, 3.6, -6], f: 34 }, { p: [0, 6.6, 22], l: [0, 3.8, -6], f: 32 }, () => { W.bollen.weg(); W.kijkNaar(null); W.allesBinnen(); W.naarTijd('dageraad', 0.1); g.muziek('geesten'); l().slice(0, 3).forEach((q, i) => W.zetRaaf(q.id, 0)); g.speel('kraai'); });
    await stap('Wie wint er?', 'Het dorp wint als alle wolven weg zijn. De wolven winnen als zij de meerderheid hebben.', { p: [0, 7, 34], l: [0, 6.5, -8], f: 40 }, { p: [-2, 8.4, 38], l: [0, 6.6, -8], f: 40 }, () => { dag('feest')(); W.naarTijd('schemer', 0.1); l().forEach((q, i) => W.wacht(0.4 + i * 0.1).then(() => s.nu() && W.gebaar(q.id, 'juich', 4))); });
    await stap('Pak je telefoon', 'Nu krijg je jouw geheime rol. Veel plezier!', { p: [3, 6, 24], l: [0, 2.6, -4], f: 39 }, SHOTS.plein, dag());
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
