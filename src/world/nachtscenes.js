// De twee nachtscènes: hoeveel mensen er op pad waren en hoeveel wolven er joegen.
// Ze worden aan de Regie toegevoegd. Alles speelt op vaste plekken met naamloze figuren.
import { THREE, hoogte, beekZ, PAD_X, ROTS, TOREN, HUT, SHOTS } from './wereld.js';
import { maakSlot } from './figuren.js';
import { lerp, klem } from './util.js';

const R = () => Math.random() - 0.5;
export const nachtscenes = {
  // Afwisseling: elk potje begint ergens anders en elke nacht schuift een plek op, dus nooit twee
  // nachten achter elkaar hetzelfde beeld.
  kies(l, soort) { return l[(Math.floor(this.zaad * 997 * soort) + this.st.ronde) % l.length]; },
  lot(i) { const x = Math.sin((this.zaad + this.st.ronde * 1.7 + i) * 127.1) * 43758.5453; return x - Math.floor(x); },
  // Eerst een rustig beeld van het dorp met alleen de vraag. Hoeveel het er waren, komt pas in het volgende beeld.
  async f_geteld(s) {
    this.g.muziek('sluip'); await s.knip({ p: [-9, 8.5, 30], l: [0, 4, -5], f: 36 }, () => this.schoon2());
    this.ui.titel('Wie ging er ’s nachts zijn huis uit?', 'Wolven op jacht tellen niet mee.', 0); this.g.speel('keus');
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
          gaan(i, W.omVuur([W.vrijPunt([-kant * X * begin, z - schuin * 0.5]), [0, z], W.vrijPunt([kant * X, z + schuin * 0.5])]), 1.7 + this.lot(60 + i) * 0.7);
        }
      });
      licht(n > 1 ? 1 : 0, 7);
      this.ui.onder(n === 1 ? '1 mens ging stilletjes de straat op.' : `${n} mensen gingen stilletjes de straat op.`);
      this.g.speel('deur'); const stil = this.passen('sluipen'); await s.shot(b, 8, (k) => k); stil(0.5);
    }
    W.extra.intensity = 0;
  },

  // Voor de filmpjes vooraf. Elke stap duurt zo lang als je nodig hebt om hem rustig te lezen of te horen.
  filmhulp(s) {
    const W = this.w, g = this.g, rij = (a, b) => (a + ' ' + b).split(/\s+/).length;
    const stap = async (kop, tekst, van, naar, voor, o = {}) => {
      const sp = this.ui.spreektijd(`${kop}. ${tekst}`), d = sp ? Math.max(5.5, sp + 1.9) : Math.max(5.5, rij(kop, tekst) * 0.36 + 2.6); // met stem bepaalt de stem het tempo, zonder stem de leestijd
      await s.klaar(W.zwart(true, 0.32)); this.ui.leeg(); W.bollen.weg(); W.hart.weg(); W.kijkNaar(null); if (W.slot) W.slot.visible = false; this.schoon2(); W.gastenWeg(); W.fx.wis(); W.fx.vliegjes(!o.stil); voor?.(); W.shot(van, 0); W.zwart(false, 0.45);
      this.ui.uitleg(kop, tekst, o.toestel); o.dan?.(); await s.shot(naar, d, (k) => k);
    };
    const dag = (muziek = 'lobby', tijd = 'dag') => () => { W.ravenWeg(); W.naarTijd(tijd, 0.1); this.ramen(1); W.zetPodium(false); g.muziek(muziek); this.verzamel(s, true); this.gezichten(); }, nacht = () => { this.nachtBasis(); W.naarTijd('nacht', 0.1); };
    return { stap, dag, nacht };
  },
  async f_uitleg(s, vervolg) {
    const W = this.w, g = this.g, l = () => this.levend(), { stap, dag, nacht } = this.filmhulp(s);
    W.allesBinnen(); await stap('Welkom in Huilenbeek', 'Een gezellig dorp. Maar een paar bewoners zijn stiekem weerwolven.', { p: [-3, 13, 50], l: [0, 6.4, -8], f: 36 }, { p: [1, 10, 42], l: [0, 5.6, -8], f: 35 }, () => { W.naarTijd('dag', 0.1); this.ramen(1); g.muziek('lobby'); });
    await stap('Jij krijgt een geheime rol', 'Je ziet hem op je telefoon. Laat hem aan niemand zien.', { p: [0, 6, 26], l: [4.4, 2.9, -2], f: 38 }, { p: [2, 5.6, 24.5], l: [4.4, 2.8, -2], f: 38 }, dag(), { toestel: 'rol' });
    await stap('Kies samen een burgemeester', 'Die ziet elke ochtend één anonieme stem van de dag ervoor.', { p: [4, 5.6, 21], l: [0, 2.4, 0], f: 38 }, { p: [1, 4.6, 17.5], l: [0, 2.2, 0.6], f: 38 }, () => { dag('stem')(); W.zetPodium(true); });
    await stap('Kies wat je ’s nachts doet', 'Slaap je, verstop je je, of ga je op bezoek? Zodra je je verstopt zie je wie er die nacht in jouw huis komen, zij zien jou niet. Dit kan maar één keer. Als je op bezoek gaat zie je iedereen die in de nacht in dat huis is. Let op: na verstoppen of op bezoek gaan telt je stem de volgende dag niet mee.', { p: [-9, 8, 29], l: [3, 3.6, -5], f: 36 }, { p: [-6, 7, 27], l: [3, 3.4, -5], f: 36 }, () => { nacht(); W.zetPodium(false); }, { toestel: 'nacht' });
    await stap('De wolven gaan samen op jacht', 'Ze kiezen samen één huis. Iedereen die daar is, kan sterven.', { p: [ROTS.x + 6.3, hoogte(ROTS.x + 0.5, ROTS.z + 2) - 1, ROTS.z + 26], l: [ROTS.x + 0.5, hoogte(ROTS.x + 0.5, ROTS.z + 2) + 2, ROTS.z + 2], f: 25 }, { p: [ROTS.x + 6.3, hoogte(ROTS.x + 0.5, ROTS.z + 2) - 1, ROTS.z + 26], l: [ROTS.x + 0.5, hoogte(ROTS.x + 0.5, ROTS.z + 2) + 2.2, ROTS.z + 2], f: 20 }, () => { nacht(); W.naarTijd('rood', 0.1); g.muziek('wolven'); W.wolven.slice(0, 2).forEach((w, i) => { const x = ROTS.x + 0.5 - i * 2.3, z = ROTS.z + 2 + i * 1.1; w.loopId = (w.loopId || 0) + 1; w.loop = 0; w.g.visible = true; w.g.scale.setScalar(1.2 - i * 0.2); w.g.position.set(x, W.rotsY(x, z, 1.25 + i * 0.5, 0.75), z); w.g.rotation.y = 1.25 + i * 0.5; }); }, { dan: () => { W.wacht(1.2).then(() => { if (!s.nu()) return; g.speel('huil'); W.wolven.slice(0, 2).forEach((w) => w.zetHuil(1)); }); W.wacht(4.6).then(() => s.nu() && W.wolven.forEach((w) => w.zetHuil(0))); } });
    await stap('Kijk daarna wat jij zag', 'Je ziet wie er in hetzelfde huis was als jij. Laat niemand meekijken.', { p: [5, 6, 26], l: [3.4, 3, -4], f: 36 }, { p: [3, 5.4, 25], l: [3.4, 3, -4], f: 36 }, nacht, { toestel: 'zag' });
    await stap('De zon komt op', 'Het dorp hoort wie er dood is, en waar diegene gevonden is.', { p: [-4, 10, 44], l: [0, 6.4, -8], f: 36 }, { p: [-1, 9, 38], l: [0, 5.6, -8], f: 36 }, () => { W.allesBinnen(); W.naarTijd('dageraad', 0.1); g.muziek('stil'); g.speel('ochtend'); });
    await stap('Praat met elkaar', 'Wat zag je vannacht? Wie is volgens jullie de wolf?', { p: [7.5, 3.6, 14], l: [-1, 2.2, -3], f: 40 }, { p: [2, 3.8, 15], l: [-0.5, 2.2, -3], f: 40 }, dag('dag'), { dan: async () => { while (s.nu()) { const q = l()[Math.floor(Math.random() * l().length)]; if (!q || !q.buiten) return; W.spreekt(q.id, 1.8); await s.wacht(2); } } });
    await stap('Stem wie er weg moet', 'Wie de meeste stemmen krijgt, verlaat het dorp. Is het gelijk, dan blijft iedereen. De stemmen zijn anoniem.', { p: [3, 5.8, 26], l: [4.4, 2.9, -2.4], f: 38 }, { p: [2, 5.4, 24], l: [4.4, 2.8, -2.4], f: 38 }, dag('stem'), { toestel: 'stem', dan: async () => { const q = l()[1]; for (let i = 0; q && i < 4 && s.nu(); i++) { W.bollen.daal(q.id, () => q.pop.g.position, i, 4, 1.4); g.speel('keus'); await s.wacht(0.7); } } });
    const metRaaf = this.st.opties.raven !== 'geen'; await stap('Dood of weggestemd?', metRaaf ? 'Dan speel je door als geest. Je zweeft ’s nachts binnen waar je wil en stuurt de volgende ochtend een raaf naar het huis van degene die je verdenkt.' : 'Dan speel je door als geest. Je zweeft ’s nachts binnen waar je wil en ziet wie daar is.', { p: [-3, 7.4, 25], l: [0, 3.6, -6], f: 34 }, { p: [0, 6.6, 22], l: [0, 3.8, -6], f: 32 }, () => { W.bollen.weg(); W.kijkNaar(null); W.allesBinnen(); W.naarTijd('dageraad', 0.1); g.muziek('geesten'); if (metRaaf) { l().slice(0, 3).forEach((q, i) => W.zetRaaf(q.id, 0)); g.speel('kraai'); } });
    await stap('Wie wint er?', 'Het dorp wint als alle wolven weg zijn. De wolven winnen als zij de meerderheid hebben.', { p: [0, 7, 34], l: [0, 6.5, -8], f: 40 }, { p: [-2, 8.4, 38], l: [0, 6.6, -8], f: 40 }, () => { dag('feest')(); W.naarTijd('schemer', 0.1); l().forEach((q, i) => W.wacht(0.4 + i * 0.1).then(() => s.nu() && W.gebaar(q.id, 'juich', 4))); });
    if (!vervolg) await stap('Pak je telefoon', 'Nu krijg je jouw geheime rol. Veel plezier!', { p: [3, 6, 24], l: [0, 2.6, -4], f: 39 }, SHOTS.plein, dag());
  },
  // Alle rollen, één voor één, met rechts het kaartje en links wat die rol kan.
  async f_rollen(s) {
    const W = this.w, g = this.g, l = () => this.levend(), S = this.st.samenstelling, { stap, dag, nacht } = this.filmhulp(s), nu = (sec, f) => W.wacht(sec).then(() => s.nu() && f());
    const kaart = (rol) => ({ rol, mee: rol === 'wolf' ? S.wolven > 0 : rol === 'dorpeling' ? S.dorpelingen > 0 : S.bijzonder.includes(rol) });
    // Een plek gezien vanuit de voordeur van een huis: opzij, omhoog en naar voren.
    const bij = (q) => (x, y, z) => q.huis.groep.localToWorld(new THREE.Vector3(x, y, z)).toArray(), wolf = (i, [x, , z], naar) => { const w = W.wolven[i]; w.loopId = (w.loopId || 0) + 1; w.loop = 0; w.g.visible = true; w.g.scale.setScalar(1); w.g.position.set(x, W.grond(x, z), z); w.g.rotation.y = Math.atan2(naar[0] - x, naar[2] - z); return w; };
    const huis = (q) => { const F = bij(q); return [{ p: F(-1.2, 4.2, 15.5), l: F(2.5, 2.2, 0), f: 38 }, { p: F(0, 3.6, 13), l: F(2.4, 2.2, 0), f: 38 }]; };
    W.allesBinnen(); const [A, B] = l(), Fa = bij(A), Fb = bij(B), xz = ([x, , z]) => [x, z];
    W.gast(0); W.gast(1); // alvast inladen
    await stap('Wie is wie in Huilenbeek?', 'Er zijn acht rollen. Wat kan iedereen?', { p: [-4, 7, 30], l: [0, 3.2, -4], f: 38 }, { p: [1, 6, 26], l: [0, 2.9, -3], f: 38 }, dag());
    await stap('De dorpeling', 'Heeft geen gave. Slaap thuis, verstop je één keer, of ga kijken bij een ander.', ...huis(A), () => { W.allesBinnen(); W.naarTijd('schemer', 0.1); this.ramen(1); g.muziek('dag'); W.zetPodium(false); }, { toestel: kaart('dorpeling'), dan: () => nu(0.5, async () => { const p = [...xz(Fa(-1.2, 0, 4.2)), A.huis.groep.rotation.y]; const q = W.gast(0); q.huis = A.huis; W.naarBuiten(q, p, 3.4); await W.wacht(3.2); if (s.nu()) { W.draai(q, A.huis.groep.rotation.y); q.pop.doe('zwaai', W.t); await W.wacht(2.6); q.pop.doe(null, W.t); } }) });
    const rx = ROTS.x + 0.5, rz = ROTS.z + 2, ry = hoogte(rx, rz);
    await stap('De weerwolf', 'Blijf thuis of ga op jacht. De roedel kiest elke nacht samen één huis. Wie daar is, kan sterven.', { p: [rx + 6.3, ry - 1, rz + 26], l: [rx + 2.4, ry + 2, rz], f: 27 }, { p: [rx + 6.3, ry - 1, rz + 26], l: [rx + 2.2, ry + 2.1, rz], f: 23 }, () => { nacht(); W.naarTijd('rood', 0.1); g.muziek('wolven'); for (let i = 0; i < 2; i++) { const x = rx - i * 2.3, z = rz + i * 1.1, w = wolf(i, [x, 0, z], [x + 3, 0, z + 1]); w.g.position.y = W.rotsY(x, z, w.g.rotation.y, 0.75); w.g.scale.setScalar(1.2 - i * 0.2); } }, { toestel: kaart('wolf'), dan: () => { nu(1.2, () => { g.speel('huil'); W.wolven.slice(0, 2).forEach((w) => w.zetHuil(1)); }); nu(4.8, () => W.wolven.forEach((w) => w.zetHuil(0))); } });
    const ty = hoogte(TOREN.x, TOREN.z);
    await stap('De sterrenkijker', 'Kan ’s nachts in de sterrentoren de rol van één willekeurige speler zien.', { p: [15, ty + 3.4, 0], l: [TOREN.x + 3.4, ty + 5.4, TOREN.z], f: 44 }, { p: [17.5, ty + 2.8, -2.5], l: [TOREN.x + 3.2, ty + 5.2, TOREN.z], f: 43 }, nacht, { toestel: kaart('sterrenkijker'), dan: async () => { g.speel('sterren'); while (s.nu()) { const a = Math.random() * 6.28; W.fx.licht({ x: TOREN.x + Math.sin(a) * 2.6, y: ty + 7 + Math.random() * 4, z: TOREN.z + Math.cos(a) * 2.6, vy: 0.9, wieg: 0.6, kleur: Math.random() < 0.5 ? '#bcd4ff' : '#ffe6a8', maat: 0.42, maat2: 0.08, leven: 2.4, helder: 1.6 }); await s.wacht(0.09); } } });
    const hy = hoogte(HUT.x, HUT.z), K = W.hut.ketel.getWorldPosition(new THREE.Vector3());
    await stap('De kruidenmenger', 'Heeft één drankje tegen een wolvenbeet en één gif. Elk werkt één keer.', { p: [K.x - 5.5, hy + 4, K.z + 10], l: [K.x + 2.6, hy + 2.2, K.z - 1.5], f: 40 }, { p: [K.x - 4.2, hy + 3.2, K.z + 8.2], l: [K.x + 2.3, hy + 2, K.z - 1.5], f: 40 }, nacht, { toestel: kaart('kruidenmenger'), dan: async () => { g.speel('borrel'); while (s.nu()) { W.fx.licht({ x: K.x + (Math.random() - 0.5) * 0.8, y: K.y + 1.6, z: K.z + (Math.random() - 0.5) * 0.8, vy: 1.3 + Math.random() * 0.6, wieg: 0.5, kleur: Math.random() < 0.75 ? '#7dff6a' : '#ff8fd0', maat: 0.4, maat2: 0.1, leven: 2, helder: 1.3 }); await s.wacht(0.08); } } });
    // Een dorpeling midden op het plein, met een schild van licht eromheen: je beschermt een persoon, geen huis.
    await stap('De beschermer', 'Kiest elke nacht één ander om te beschermen tegen een wolvenbeet.', { p: Fa(-0.6, 3, 17.6), l: Fa(2.3, 1.1, 8), f: 42 }, { p: Fa(-0.1, 2.8, 17), l: Fa(2.3, 1.05, 8), f: 42 }, () => { nacht(); const [x, , z] = Fa(0.9, 0, 10), q = W.gast(1); q.pop.g.visible = true; W.zetPop(q, x, z, A.huis.groep.rotation.y - 0.12); }, { toestel: kaart('lantaarnwachter'), dan: async () => { W.extra.color.set('#ffc56a'); W.extra.position.set(...Fa(0.6, 3.2, 12)); W.extra.intensity = 13; g.speel('lantaarn'); const q = W.gast(1); nu(1.4, () => q.pop.doe('zwaai', W.t)); nu(3.8, () => q.pop.doe(null, W.t)); for (let i = 0; s.nu() && q.pop.g.visible; i++) { const a = i * 2.39996, [x, y, z] = Fa(0.9 + Math.sin(a) * 1.3, 0.15 + ((i * 7) % 11) * 0.24, 10 + Math.cos(a) * 1.3); W.fx.licht({ x, y, z, vy: 0.16, kleur: '#ffd27a', maat: 0.42, maat2: 0.12, leven: 3, helder: 1.5 }); await s.wacht(0.1); } } });
    await stap('De stroper', 'Komen de wolven bij hem thuis, dan neemt hij één wolf mee in zijn graf. Dit gebeurt alleen als er nog meer dan één wolf is.', ...huis(B), nacht, { toestel: kaart('stroper'), dan: async () => { const w = wolf(0, Fb(-7, 0, 7), Fb(-1, 0, 4)); W.extra.color.set('#a9c2ff'); W.extra.position.set(...Fb(-1, 4, 7)); W.extra.intensity = 8; W.loop(w, [xz(Fb(-7, 0, 7)), xz(Fb(-0.6, 0, 4.6))], 2.6); await s.wacht(3.4); B.huis.zetDeur(true); B.huis.zetLicht(1); g.speel('schot'); await s.wacht(0.35); const [x, y, z] = [w.g.position.x, w.g.position.y, w.g.position.z]; g.speel('knal'); W.schud = 0.25; W.fx.knal(x, y + 1.1, z, ['#ffd27a', '#ff8a5a', '#dfe8ff'], 50, 5); for (let i = 0; i < 22; i++) W.fx.rook({ x: x + Math.random() - 0.5, y: y + 0.5 + Math.random(), z: z + Math.random() - 0.5, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, vy: 0.9, rem: 2.2, kleur: '#4a3a55', maat: 1.4, maat2: 3.2, leven: 1.7, a: 0.5, vorm: 1, draai: i }); w.g.visible = false; } });
    W.slot ||= maakSlot(); if (!W.slot.parent) W.scene.add(W.slot);
    await stap('De slotenmaker', 'Doet elke nacht één ander huis op slot. Niemand kan erin of eruit, ook de wolven niet.', ...huis(A), () => { nacht(); A.huis.zetDeur(false); const d = A.huis.drempel; W.slot.visible = true; W.slot.position.set(d.x, A.huis.groep.position.y + 1.35, d.z); W.slot.rotation.set(0, A.huis.groep.rotation.y, 0); }, { stil: true, toestel: kaart('slotenmaker'), dan: async () => { W.extra.color.set('#ffcf8a'); W.extra.position.set(...Fa(-0.6, 2.8, 4.6)); W.extra.intensity = 7; await s.wacht(0.6); g.speel('slot'); for (let t0 = W.t; s.nu() && W.slot.visible; ) { const t = W.t - t0, r = (t > 1.4 && t < 2.2) || (t > 3.2 && t < 4); W.slot.rotation.z = r ? Math.sin(t * 40) * 0.1 : 0; W.slot.gl.material.opacity = 0.6 + 0.35 * Math.sin(t * 3); await s.wacht(0.03); } } });
    await stap('De liefdesmaker', 'Maakt voor de eerste nacht twee spelers verliefd. Zij kiezen vervolgens elke nacht bij wie van de twee zij slapen. De eerste wolvenaanval overleven ze als ze samen slapen. Daarna sterven ze beiden als een van de twee wordt gebeten of eruit gestemd.', { p: [2, 5.6, 25], l: [4.6, 5.2, -2], f: 42 }, { p: [3, 5.6, 24], l: [4.6, 5.4, -2], f: 42 }, () => { B.huis.zetDeur(false); dag('liefde')(); }, { toestel: kaart('speelman'), dan: () => { const twee = [A, B].map((q) => q.pop.g.position.clone()); W.hart.begin(twee, W.t); [A, B].forEach((q) => W.gebaar(q.id, 'juich', 6)); g.speel('keus'); } });
    await stap('Welke rol krijg jij?', 'Je ziet het zo op je telefoon. Verklap het niet!', { p: [3, 6, 24], l: [0, 2.6, -4], f: 39 }, SHOTS.plein, dag());
  },

  // Niemand op pad: alleen wind, dwarrelend blad en een leeg plein.
  async leegstraat(s) {
    const W = this.w;
    await s.knip({ p: [6.4, 3.4, 18.6], l: [-1.5, 2.4, 0], f: 40 }, () => { this.schoon2(); W.zetLampen(0.45); W.vuurdoel = 0.35; W.wind = 2.2; W.fx.herfst(1); });
    this.ui.onder(this.kies(['Niemand durfde vannacht naar buiten.', 'De straten bleven leeg.', 'Alleen de wind liep over het plein.'], 5)); this.g.speel('uil');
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
    await s.knip({ p: cam, l: [rx, ry + 1.7, rz], f: 21 + wijd }, () => { this.schoon2(); if (n) W.naarTijd('rood', 1.5); wl.forEach((w, i) => { const [a, b, g] = plaats[i], x = rx + a, q = rz + b; w.loopId = (w.loopId || 0) + 1; w.loop = 0; w.g.visible = true; w.g.scale.setScalar(g); const draai = 1.25 - Math.sign(a) * 0.5; w.g.position.set(x, W.rotsY(x, q, draai, 0.7 * g), q); w.g.rotation.y = draai; w.zetZit(0); if (i % 2) w.zetZit(1); }); });
    this.ui.onder(n ? 'Er is vannacht gejaagd.' : 'Er is vannacht niet gejaagd.');
    s.shot({ p: cam, l: [rx, ry + 2, rz], f: 16.5 + wijd }, 6.5, (k) => k); await s.wacht(1); this.g.speel(n ? 'huil' : 'uil'); wl.forEach((w, i) => W.wacht(i * 0.45).then(() => s.nu() && w.zetHuil(1)));
    await s.wacht(3.9); wl.forEach((w) => w.zetHuil(0)); await s.wacht(1.2); this.g.muziek('nacht');
  },
};
