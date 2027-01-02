// De regie: maakt van elke fase van het spel een scène in het dorp.
// Nachtscènes tonen alleen vaste plekken en naamloze figuren, nooit het huis van
// een speler. Zo ziet niemand op tv wie welke rol heeft.
import { laadFiguur } from './pop.js';
import * as THREE from 'three';
import { Wereld, SHOTS, hoogte, beekZ, PAD_X, TOREN, HUT, ROTS, KERK, MOLEN, PODIUM_Z } from './wereld.js';
import { lerp, klem, uit } from './util.js';
import { ROLES } from '../roles.js';
import { waar } from '../notities.js';
import { nachtscenes } from './nachtscenes.js';
import { BOL } from './bollen.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const POORT_Z = beekZ(PAD_X) + 8.5;
const lijst = (n) => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' en ' + n[n.length - 1]);

export class Regie {
  constructor(w, ui, geluid) { this.w = w; this.ui = ui; this.g = geluid; this.n = 0; this.faseId = null; this.st = null; this.zaad = Math.random(); laadFiguur('schim').catch(() => {}); }

  // Een scène stopt vanzelf zodra er een nieuwe begint.
  scene() {
    const id = ++this.n, nu = () => id === this.n, W = this.w, S = (p) => new Promise((r) => p.then((x) => nu() && r(x)));
    return { nu, wacht: (t) => S(W.wacht(t)), tween: (d, f, e) => S(W.tween(d, (k) => nu() && f(k), e)), klaar: (p) => S(p), shot: (...a) => S(W.shot(...a)),
      // Pas verder als de verteller is uitgesproken.
      stilte: () => S((async () => { for (let i = 0; i < 60 && this.ui.praat; i++) await W.wacht(0.2); })()),
      async knip(shot, na) { await this.stilte(); await S(W.zwart(true, 0.32)); na?.(); W.shot(shot, 0); S(W.zwart(false, 0.45)); } };
  }
  q(id) { return this.w.poppen.get(id); }
  naam(id) { return this.st.spelers.find((p) => p.id === id)?.naam || ''; }
  levend() { return this.st.spelers.filter((p) => p.leeft).map((p) => this.q(p.id)).filter(Boolean); }

  update(st) {
    this.st = st; const W = this.w, nieuw = this.faseId !== st.fase.id, eerste = this.faseId === null;
    W.zetSpelers(st.spelers, eerste && st.fase.naam !== 'lobby');
    // wie al weg was voor deze scène, is meteen weg
    const nuWeg = new Set((st.fase.data.weg || []).map((d) => d.id));
    for (const p of st.spelers) if (!p.leeft && !nuWeg.has(p.id)) W.zetWeg(p.id, true);
    if (st.fase.naam !== 'gekozen') W.zetKetting(st.burgemeester);
    if (!nieuw) return;
    if (st.fase.naam === 'rollen') this.zaad = Math.random();
    this.faseId = st.fase.id; this.g.praten?.(st.fase.naam === 'dag'); this.schoon(); this.ravenKlaar(st);
    if (eerste) W.zwart(false, 1.5);
    const s = this.scene(), f = this['s_' + st.fase.naam];
    Promise.resolve(f?.call(this, s, st.fase.data)).catch((e) => console.error('scène', st.fase.naam, e));
  }
  async gezien() { const id = this.faseId; for (let i = 0; i < 60 && this.ui.praat && id === this.faseId; i++) await this.w.wacht(0.2); this.ui.gezien(id); }
  // Raven zitten overdag op de daken. Na een herstart van de tv staan ze er meteen weer.
  ravenKlaar(st) {
    const W = this.w; if (!['opvolger', 'gekozen', 'brief', 'dag', 'stem', 'uitslag'].includes(st.fase.naam) || W.raven.length) return; for (const [id, n] of Object.entries(st.raven || {})) for (let i = 0; i < n; i++) W.zetRaaf(id, i);
  }

  // Het geluid van voetstappen houdt op zodra er niemand meer loopt, of als er een nieuwe scène begint.
  passen(n) { this.stilStaan?.(); return (this.stilStaan = this.g.speel(n) || (() => {})); }
  schoon() {
    const W = this.w; this.stilStaan?.(); W.kijkNaar(null); for (const q of W.poppen.values()) { q.gb = (q.gb || 0) + 1; q.pop.doe(null, W.t); } W.gastenWeg(); W.fx.vliegjes(true); W.bollen.weg(); W.hart.weg(); W.fx.herfst(0); for (const f of [...W.figuranten, ...W.wolven]) { f.g.visible = false; f.loopId = (f.loopId || 0) + 1; f.loop = 0; }
    W.wolven.forEach((x) => { x.zetHuil(0); x.zetZit(0); x.g.scale.setScalar(1.1); }); W.extra.intensity = 0; W.drift = 1; W.wind = 1; W.zetLampen(1); W.vuurdoel = 1; W.zetPodium(false); if (W.slot) W.slot.visible = false;
    if (W.scherm.dicht > 0) W.zwart(false, 0.5); if (W.scherm.bloed) { const a = W.scherm.bloed; W.tween(1, (k) => (W.scherm.bloed = a * (1 - k))); }
    if (W.tijdNu === 'rood') W.naarTijd('nacht', 1); this.ui.leeg();
  }
  ramen(v) { for (const q of this.w.poppen.values()) if (!q.weg) q.huis.zetLicht(v); }
  // Iedereen die leeft staat in de kring bij het vuur.
  async verzamel(s, direct) {
    const l = this.levend(), W = this.w;
    if (direct) { l.forEach((q, i) => { const p = W.kringPlek(i, l.length); q.loopId = (q.loopId || 0) + 1; q.loop = 0; q.buiten = true; q.pop.g.visible = true; q.huis.zetDeur(false); W.zetPop(q, ...p); }); return; }
    await s.klaar(Promise.all(l.map(async (q, i) => { const p = W.kringPlek(i, l.length); if (q.buiten) { await W.loop(q, [[q.pop.g.position.x, q.pop.g.position.z], [p[0], p[1]]], 4.6); return W.draai(q, p[2]); } await W.wacht((i % 5) * 0.35 + Math.random() * 0.4); if (!s.nu()) return; return W.naarBuiten(q, p, 6.2); })));
  }

  // ---------- lobby en rollen ----------
  async s_lobby(s) {
    const W = this.w; W.terugZetten(); W.naarTijd('dag', 3); this.ramen(1); this.g.muziek('lobby'); W.shot('lobby', this.eersteKeer ? 3 : 0); this.eersteKeer = true;
    const R = [{ p: [-1, 12, 48], l: [-7.5, 6.4, -8], f: 38 }, { p: [-7, 15, 50], l: [-7.5, 5.8, -7], f: 37 }, SHOTS.lobby];
    for (let i = 0; s.nu(); i++) { await s.wacht(1.5); const veel = this.st.spelers.length > 12, r = R[i % 3]; await s.shot(typeof r === 'string' || !veel ? r : { p: [r.p[0] - 1, r.p[1] + 1, r.p[2] + 2], l: [r.l[0] - 4.5, r.l[1], r.l[2]], f: r.f + 3 }, i ? 26 : 5, (k) => 0.5 - Math.cos(k * Math.PI) / 2); }
  }
  // Twee filmpjes vooraf: het hele spel in korte beelden, en alle rollen. Met het echte dorp en de eigen spelers.
  async s_uitleg(s, d) { if (d.deel === 'rollen') await this.f_rollen(s); else await this.f_uitleg(s, this.st.opties.rolfilm); this.gezien(); }
  // Een warm licht van voren, zodat gezichten goed te zien zijn.
  gezichten(kracht = 8) { const e = this.w.extra; e.color.set('#ffc98a'); e.position.set(3, 6, 14); e.intensity = kracht; }
  // Iedereen staat bij het vuur en tikt op zijn telefoon als hij zover is. De hele groep bepaalt zelf het tempo.
  async s_gereed(s, d) {
    const W = this.w, [kop, tekst] = d.voor === 'nacht' ? ['Klaar voor de nacht?', 'Tik op je telefoon als je naar bed wilt.'] : ['Klaar om te beginnen?', 'Tik op je telefoon als alles duidelijk is.']; this.gezichten(); this.ramen(1); W.naarTijd(d.voor === 'nacht' ? 'schemer' : 'dag', 4); this.g.muziek(d.voor === 'nacht' ? 'stil' : 'lobby'); if (!this.levend().every((q) => q.buiten)) this.verzamel(s, true);
    this.ui.titel(kop, tekst, 0); for (;s.nu();) { await s.shot('plein', 9); await s.shot({ p: [-6, 5.2, 19], l: [0, 2.2, -2], f: 38 }, 16); await s.shot({ p: [6, 5.2, 19], l: [0, 2.2, -2], f: 38 }, 20); }
  }
  async s_rollen(s) {
    const W = this.w; this.gezichten(); W.naarTijd('dag', 2); this.g.muziek('lobby'); this.ui.titel('Kijk wie je bent', 'Je rol staat op je telefoon. Laat hem aan niemand zien.', 0); s.shot('plein', 5);
    this.verzamel(s); await s.wacht(12); await s.shot({ p: [-6, 5.2, 19], l: [0, 2.2, -2], f: 38 }, 16); s.shot({ p: [6, 5.2, 19], l: [0, 2.2, -2], f: 38 }, 30);
  }

  // ---------- burgemeester ----------
  // Het dorp staat om het verhoogje. Wie waarop stemt, blijft geheim: de tv laat alleen de plechtigheid zien.
  async s_verkiezing(s, d) {
    const W = this.w; W.naarTijd('dag', 3); this.ramen(1); this.g.muziek('stem'); W.zetPodium(true); if (!this.levend().every((q) => q.buiten)) this.verzamel(s, !d.eerste); this.g.speel('gong');
    this.ui.titel('Kies een burgemeester', 'Die ziet elke ochtend één anonieme stem van de dag ervoor. Kies op je telefoon wie je vertrouwt.', 8);
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = 1.6 + Math.random(); W.fx.rook({ x: Math.sin(a) * r, y: 0.3, z: PODIUM_Z + Math.cos(a) * r, vx: Math.sin(a), vz: Math.cos(a), vy: 0.5, rem: 2, kleur: '#cbb79a', maat: 0.9, maat2: 2.4, leven: 1.3, a: 0.4, vorm: 1, draai: i }); }
    W.extra.color.set('#ffc98a'); W.extra.position.set(2.5, 5.5, PODIUM_Z + 5); W.extra.intensity = 9; W.shot({ p: [4.5, 6.6, 24], l: [0, 2.4, 0], f: 38 }, 0); await s.shot({ p: [1, 5, 18], l: [0, 2, 0.5], f: 41 }, 9);
    for (; s.nu();) { await s.shot({ p: [-5, 4.6, 15.5], l: [0.2, 2, 0.8], f: 42 }, 12); await s.shot({ p: [5.5, 4.6, 16.5], l: [-0.2, 2, 0.6], f: 41 }, 13); }
  }
  // De oude burgemeester is er niet meer en kiest op de eigen telefoon een opvolger. Het verhoogje blijft leeg.
  async s_opvolger(s, d) {
    const W = this.w; W.naarTijd('dag', 3); this.ramen(1); this.g.muziek('stil'); W.zetPodium(true); if (!this.levend().every((q) => q.buiten)) this.verzamel(s, true); this.g.speel('trom');
    this.ui.titel('Wie krijgt de ketting?', `${this.naam(d.oud)} was burgemeester en kiest nu zelf een opvolger.`, 0);
    W.extra.color.set('#ffc98a'); W.extra.position.set(2.5, 5.5, PODIUM_Z + 5); W.extra.intensity = 9; W.shot({ p: [4.5, 6.6, 24], l: [0, 2.4, 0], f: 38 }, 0); await s.shot({ p: [1, 5, 18], l: [0, 2, 0.5], f: 41 }, 9);
    for (; s.nu();) { await s.shot({ p: [-5, 4.6, 15.5], l: [0.2, 2, 0.8], f: 42 }, 12); await s.shot({ p: [5.5, 4.6, 16.5], l: [-0.2, 2, 0.6], f: 41 }, 13); }
  }
  async s_gekozen(s, d) {
    const W = this.w, q = this.q(d.wie), naam = this.naam(d.wie); if (!q) return this.gezien(); W.naarTijd('dag', 1); this.ramen(1); W.zetPodium(true); W.zetKetting(null); if (!this.levend().every((x) => x.buiten)) this.verzamel(s, true);
    this.g.muziek('stil'); this.g.speel('trom'); W.extra.color.set('#ffc98a'); W.extra.position.set(2.5, 5.5, PODIUM_Z + 5); W.extra.intensity = 9; s.shot({ p: [0.8, 5, 21.5], l: [0, 3, 0], f: 39 }, 2.4); this.ui.titel(d.eerste ? 'Het dorp heeft gekozen' : d.lot ? 'Er is geen opvolger gekozen' : `${this.naam(d.oud)} heeft gekozen`, '', 2.6); await s.wacht(1.8);
    // Bij de verkiezing door het dorp worden eerst alle stemmen geteld.
    if (Object.keys(d.tel || {}).length) { this.ui.leeg(); await s.stilte(); await this.telStemmen(s, d.tel); await s.wacht(0.6); W.bollen.laatLos((b) => b.id !== d.wie); this.ui.titel(d.lot ? 'Het stond gelijk' : `${naam} kreeg de meeste stemmen`, d.lot ? `Het lot kiest ${naam}.` : '', 2.8); this.g.speel('goed'); await s.wacht(1.8); }
    // De bollen boven de winnaar zijn precies de stemmen die diegene kreeg. Er komen er geen bij.
    const geteld = Object.keys(d.tel || {}).length > 0, P = q.pop.g.position.clone(); W.kijkNaar(d.wie); { const h = Math.max(3.4, BOL.hoog(d.tel?.[d.wie] || 0) + 0.3); s.shot(W.passend([P.x * 0.012, 0.14, 1], [[P.x - 1.6, P.y - 0.9, P.z], [P.x + 1.6, P.y - 0.9, P.z], [P.x, P.y + h * 1.18, P.z]], 38), 1.9); } await s.wacht(0.6); this.g.speel('keus'); await s.wacht(1.2);
    W.gebaar(d.wie, 'schrik', d.lot ? 1.5 : 1); this.g.speel('goed'); W.fx.knal(P.x, 3.2, P.z, ['#ffd766', q.kleur], 40, 4); if (d.lot && !geteld) this.ui.titel(d.eerste ? 'Het stond gelijk' : 'Het lot beslist', 'Het lot wijst de burgemeester aan.', 2.6); await s.wacht(d.lot ? 1.6 : 0.8);
    // naar het verhoogje, met de lichtbollen eromheen
    this.ui.tellers(null); W.kijkNaar(null); const stil = this.passen('stappen'); const kant = P.x < 0 ? -1 : 1; s.shot({ p: [kant * 3.4, 3.4, 17], l: [0, 2.3, PODIUM_Z - 1], f: 36 }, 2.6); await s.klaar(W.loop(q, [[P.x, P.z], [kant * 4.4, 2.6], [kant * 3, PODIUM_Z + 2.6], [0, PODIUM_Z + 2.9], [0, PODIUM_Z + 1.6], [0, PODIUM_Z]], 6, 1)); stil(); await W.draai(q, 0, 0.35);
    // de lichtbollen doven en worden de ketting
    this.g.muziek('dag'); s.shot({ p: [1.4, 2.7, PODIUM_Z + 7.4], l: [0, 2.35, PODIUM_Z], f: 32 }, 2.2); await s.wacht(0.9); W.bollen.laatLos(); await s.wacht(0.8); W.zetKetting(d.wie); W.schud = 0.12; this.g.speel('klok'); W.fx.knal(0, 2.1, PODIUM_Z + 0.4, ['#ffc040', '#ffd766'], 38, 5);
    this.ui.titel(`${naam} is burgemeester`, '', 6); this.ui.onder('Elke ochtend na een stemming ziet de burgemeester de stem van één willekeurige speler.'); W.gebaar(d.wie, 'juich', 2.6); this.levend().forEach((x, i) => x !== q && W.wacht(0.2 + i * 0.06).then(() => s.nu() && W.gebaar(x.id, 'juich', 4.2)));
    (async () => { for (let i = 0; i < 34 && s.nu(); i++) { for (let j = 0; j < 4; j++) W.fx.licht({ x: (Math.random() - 0.5) * 9, y: 6.5 + Math.random() * 2, z: PODIUM_Z - 3 + Math.random() * 6, vy: -1.5 - Math.random(), vx: (Math.random() - 0.5) * 0.8, wieg: 1, kleur: ['#ffd766', '#ef7fa3', '#7fd0ff', '#8df08a', q.kleur][(i + j) % 5], maat: 0.34, maat2: 0.26, leven: 4, helder: 1 }); await s.wacht(0.12); } })();
    await s.wacht(2.4); W.gebaar(d.wie, 'zwaai', 3); await s.shot({ p: [-1.6, 4.4, 19], l: [0, 2.6, 0.5], f: 38 }, 3.2);
    // terug in de kring terwijl het beeld dichtgaat
    await s.knip('plein', () => { W.zetPodium(false); W.extra.intensity = 0; this.verzamel(s, true); }); await s.wacht(0.3); this.gezien();
  }
  // Nog steeds overdag: iedereen kiest een koppel, maar alleen de keuze van de liefdesmaker telt.
  async s_koppel(s) {
    const W = this.w; W.naarTijd('dag', 2); this.ramen(1); this.g.muziek('liefde'); if (!this.levend().every((q) => q.buiten)) this.verzamel(s, true); this.gezichten();
    this.ui.titel('Er hangt liefde in de lucht', 'Kies een koppel op je telefoon.', 0);
    (async () => { for (let i = 0; s.nu(); i++) { W.fx.rook({ x: (Math.random() - 0.5) * 16, y: 0.8 + Math.random() * 2, z: -5 + Math.random() * 9, vy: 0.9, wieg: 0.7, kleur: ['#ff6f9c', '#ff4d85', '#ffa9c2'][i % 3], maat: 0.5, maat2: 0.35, leven: 4, vorm: 3, a: 0.95 }); await s.wacht(0.28); } })();
    s.shot({ p: [1, 5.6, 21], l: [0, 2.6, -2], f: 39 }, 5); await s.wacht(5);
    for (; s.nu();) { await s.shot({ p: [-5, 5, 19], l: [0, 2.4, -2], f: 38 }, 13); await s.shot({ p: [5, 5, 19], l: [0, 2.4, -2], f: 38 }, 13); }
  }
  // Van iedereen stijgen hartjes op, die samen één groot hart vormen. Wie verliefd is, staat alleen op de telefoon.
  async s_hart(s) {
    const W = this.w, l = this.levend(); W.naarTijd('dag', 1); if (!l.every((q) => q.buiten)) this.verzamel(s, true); this.g.muziek('liefde'); this.gezichten();
    s.shot({ p: [0, 5.2, 24], l: [0, 5.6, -2], f: 42 }, 3); W.kijkNaar(V(0, 8, -1)); W.hart.begin(l.length ? l.map((q) => q.pop.g.position.clone()) : [V(0, 0, 0)], W.t); this.g.speel('keus'); await s.wacht(4.2);
    this.g.speel('goed'); this.ui.onder('Twee mensen zijn verliefd. Kijk op je telefoon of jij het bent.'); l.forEach((q, i) => W.wacht(i * 0.05).then(() => s.nu() && W.gebaar(q.id, 'juich', 2.4))); await s.shot({ p: [0, 5.6, 21.5], l: [0, 5.8, -2], f: 42 }, 6, (k) => k);
    W.hart.laatLos(); this.g.speel('zucht'); await s.wacht(2.6); W.kijkNaar(null); await s.stilte(); this.gezien();
    // Nog niet iedereen gekeken? Dan wacht het dorp, met in beeld hoeveel mensen klaar zijn.
    const [kop, tekst] = ['Ben jij verliefd?', 'Kijk op je telefoon en tik daarna op de knop.']; if (!s.nu()) return; this.ui.leeg(); this.ui.titel(kop, tekst, 0);
    while (s.nu()) { await s.shot('plein', 9); await s.shot({ p: [-6, 5.2, 19], l: [0, 2.2, -2], f: 38 }, 16); await s.shot({ p: [6, 5.2, 19], l: [0, 2.2, -2], f: 38 }, 20); }
  }

  // ---------- nacht ----------
  // De zon zakt, iedereen loopt naar huis en de maan komt op. In elk huis gaat de lamp uit zodra de bewoner binnen is.
  async s_nacht(s) {
    const W = this.w, r = this.st.ronde, thuis = []; W.ravenWeg(); this.g.muziek('nacht'); this.ramen(1); if (!this.levend().every((q) => q.buiten)) this.verzamel(s, true); s.shot({ p: [-1, 11, 42], l: [0, 6.2, -8], f: 37 }, 3.5);
    for (const q of W.poppen.values()) if (q.weg) q.huis.zetLicht(0); this.g.speel('klok'); this.tween = W.tween(6, (k) => { W.kerk.klok.rotation.z = Math.sin(k * 26) * 0.5 * (1 - k); }); s.klaar(W.naarTijd('schemer', 3.6)).then(() => W.naarTijd('nacht', 5));
    this.levend().forEach((q, i) => thuis.push(W.wacht(0.8 + i * 0.3).then(() => W.naarHuis(q, 5.2)).then(() => W.wacht(0.7)).then(() => { if (s.nu()) q.huis.zetLicht(0); })));
    await s.wacht(1.6); this.ui.onder('De zon gaat onder. Iedereen gaat naar huis.'); await s.wacht(2.4); W.wacht(1.6).then(() => s.stilte()).then(() => { if (s.nu()) { this.ui.leeg(); this.ui.titel(`Nacht ${r}`, 'Pak je telefoon.', 0); } }); s.shot('dorp', 7);
    await s.klaar(Promise.race([Promise.all(thuis), W.wacht(13)])); await s.wacht(0.8); W.allesBinnen(); this.ramen(0); await s.wacht(1.2); this.gezien();
  }
  // Iedereen maakt een plan. Het dorp slaapt, dus er is niets te zien dat iets verraadt.
  async s_kies(s) { this.nachtBasis(); this.ui.titel('Wat doe jij vannacht?', 'Kies op je telefoon.', 0); await this.rustig(s, ''); }
  // Heeft iedereen gekozen, dan toont de tv alleen hoeveel mensen er op pad waren en hoeveel wolven er joegen.
  // Daarna kijkt iedereen op de eigen telefoon wat hij meemaakte. De tv verraadt nog niets.
  async s_brouw(s) { this.nachtBasis(); this.ui.titel('Wat deed jij vannacht?', 'Kijk op je telefoon en tik op Gezien.', 0); await this.rustig(s, ''); }
  async s_straat(s, d) {
    this.nachtBasis(); await this.f_geteld(s); await this.f_schimmen(s, Math.min(15, d.buiten || 0)); await this.f_huil(s, Math.min(this.w.wolven.length, d.wolven || 0));
    this.gezien();
  }
  nachtBasis() { const W = this.w; W.allesBinnen(); W.naarTijd('nacht', 0.5); this.ramen(0); this.g.muziek('nacht'); }
  // Als er nog iemand kiest: rustige beelden van het slapende dorp.
  async rustig(s, tekst = 'Het dorp slaapt. Nog niet iedereen heeft gekozen.') {
    const W = this.w, B = [[{ p: [-14, 5, 24], l: [-3, 4, -6], f: 36 }, { p: [-6, 7, 28], l: [-2, 5, -8], f: 36 }], [{ p: [3, 26, 40], l: [0, 1, -4], f: 34 }, { p: [-3, 24, 42], l: [0, 2, -5], f: 34 }], [{ p: [-22, 9, 6], l: [-34, 9, -19], f: 40 }, { p: [-19, 10, 7], l: [-33, 10, -19], f: 40 }], [{ p: [12, 3.2, 27], l: [2, 3, 6], f: 38 }, { p: [7, 3.6, 28], l: [0, 3.4, 4], f: 38 }]];
    const eerste = Math.floor(this.lot(9) * 4); await s.knip(B[eerste][0], () => this.schoon2()); if (tekst) this.ui.onder(tekst);
    for (let i = eerste; s.nu(); i++) { await s.shot(B[i % 4][1], 9, (k) => k); await s.knip(B[(i + 1) % 4][0]); }
  }
  schoon2() { const W = this.w; [...W.figuranten, ...W.wolven].forEach((f) => { f.g.visible = false; f.loopId = (f.loopId || 0) + 1; f.loop = 0; }); W.extra.intensity = 0; if (W.scherm.bloed) W.scherm.bloed = 0; if (W.tijdNu === 'rood') W.naarTijd('nacht', 0.1); W.zetLampen(1); W.vuurdoel = 1; }


  // ---------- ochtend ----------
  async s_ochtend(s, d) {
    const W = this.w, l = d.weg; W.allesBinnen(); this.ramen(0); this.g.muziek('stil'); W.shot({ p: [-4, 10, 46], l: [0, 6.6, -8], f: 36 }, 0); s.shot('dorp', 7); W.naarTijd('dageraad', 6); await s.wacht(1.6); this.g.speel('ochtend'); this.ui.titel('De zon komt op', `Dag ${this.st.ronde}`, 3.6); await s.wacht(4.8); await s.stilte();
    if (l.length) {
      this.g.muziek('droef'); const plekken = new Map(); for (const x of l) plekken.set(x.plek ?? x.id, [...(plekken.get(x.plek ?? x.id) || []), x]);
      for (const [plek, wie] of plekken) await this.gevonden(s, plek, wie);
      await this.f_raven(s, d.raven); const naam = (id) => this.naam(id);
      await s.knip('plein', () => { W.extra.intensity = 0; W.naarTijd('dag', 3); }); this.ui.titel(l.length === 1 ? `${naam(l[0].id)} is dood` : `${l.length} mensen zijn dood`, [...plekken].map(([plek, wie]) => `${lijst(wie.map((x) => naam(x.id)))}: gevonden ${waar(plek, naam, wie.length === 1 ? wie[0].id : null)}`).join('. ') + '.', 6);
    } else {
      this.ui.titel('Iedereen is er nog', 'Vannacht is er niemand gestorven.', 5); this.g.speel('goed'); if (Object.keys(d.raven || {}).length) { await s.wacht(3.4); await this.f_raven(s, d.raven); await s.knip('plein'); }
      this.g.muziek('dag'); W.naarTijd('dag', 4); s.shot('plein', 6);
    }
    await this.verzamel(s); if (!l.length) this.levend().forEach((q, i) => W.wacht(i * 0.07).then(() => s.nu() && W.gebaar(q.id, 'juich', 2.2))); await s.wacht(2.4); this.gezien();
  }
  // Eén rustig beeld van het dak waar een raaf zit. Zijn er meer huizen, dan komen de drukste drie langs.
  async f_raven(s, raven) {
    const W = this.w, L = Object.entries(raven || {}).filter(([id]) => this.q(id)).sort((a, b) => b[1] - a[1]); if (!L.length) return; for (const [id, n] of L) for (let i = 0; i < n; i++) W.zetRaaf(id, i); this.ui.leeg();
    for (const [j, [id]] of L.slice(0, 3).entries()) {
      const q = this.q(id), g = q.huis.groep, h = q.huis.hoog, F = (dx, y, dz) => { const v = V(dx, y, dz).applyAxisAngle(V(0, 1, 0), g.rotation.y).add(g.position); return [v.x, v.y, v.z]; };
      await s.knip({ p: F(4.6, h - 0.6, 12.5), l: F(0, h - 0.2, 2), f: 30 }, () => { W.extra.intensity = 0; }); if (!j) this.g.speel('kraai');
      this.ui.onder(`Er ${raven[id] > 1 ? `zitten ${raven[id]} raven` : 'zit een raaf'} op het dak van ${this.naam(id)}.${L.length > 3 && j === 2 ? ` Ook bij ${lijst(L.slice(3).map(([x]) => this.naam(x)))}.` : ''}`); await s.shot({ p: F(3.6, h - 0.8, 11.4), l: F(0, h - 0.1, 2), f: 27 }, 3.2, uit);
    } this.ui.leeg();
  }
  // Van welke kant zie je dit huis vrij? Huizen op de tweede rij staan soms achter een ander.
  vrij(h, F) {
    // Alle andere huizen als blokken. Kiest de eerste plek vanwaar er bij het begin en het eind van het shot niets voor staat.
    const B = [...this.w.poppen.values()].filter((q) => q.huis !== h && q.huis.groep.visible).map((q) => new THREE.Box3().setFromObject(q.huis.groep).expandByScalar(-0.35)), ray = new THREE.Ray(), raak = new THREE.Vector3();
    const dicht = (van, naar) => { const a = V(...van), b = V(...naar), d = b.clone().sub(a), l = d.length(); ray.set(a, d.normalize()); return B.filter((k) => k.containsPoint(a) || (ray.intersectBox(k, raak) && raak.distanceTo(a) < l)).length; };
    const tel = ([x, z, op]) => { const a = F(x, 4.8 + op, z), b = F(2 + (x - 2) * 0.55, 3.5 + op * 0.9, z - 3); return [a, b].reduce((n, c) => n + dicht(c, F(-1.5, 3, 3)) + dicht(c, F(2.2, 3, 3)) + dicht(c, F(0, 5.5, 2)), 0); };
    const K = [[5.5, 18.5, 0], [-3.5, 18.5, 0], [1, 18.5, 0], [-8, 16.5, 0], [10, 16.5, 0], [1, 14.5, 0], [-6, 13, 0], [8, 13, 0], [3, 11.5, 0], [-2, 11.5, 0], [2, 12.5, 4], [-5, 12, 4], [8, 12, 4], [2, 15, 8]];
    let best = K[0], min = 99; for (const k of K) { const n = tel(k); if (n < min) { min = n; best = k; if (!n) break; } } return best;
  }
  // De plek waar iemand gevonden is. Hoe het kwam, laat de tv niet zien. De rol alleen als de spelleider dat aan heeft staan.
  async gevonden(s, plek, wie) {
    const W = this.w, toren = plek === 'toren', ty = hoogte(TOREN.x, TOREN.z), h = toren ? null : this.q(plek).huis, g = h?.groep, F = (dx, y, dz) => { if (toren) return [TOREN.x - 3.4 + dx, ty + y, TOREN.z + 6 + dz]; const v = V(dx, y, dz).applyAxisAngle(V(0, 1, 0), g.rotation.y).add(g.position); return [v.x, v.y, v.z]; };
    const [vx, vz, op] = toren ? [] : this.vrij(h, F), A = toren ? { p: [16, ty + 3.4, -1], l: [TOREN.x + 2.4, ty + 5.4, TOREN.z], f: 42 } : { p: F(vx, 4.8 + op, vz), l: F(2.2, 3.6, 0), f: 36 }, B = toren ? { p: [18.5, ty + 2.6, -3.5], l: [TOREN.x + 2.2, ty + 5, TOREN.z], f: 40 } : { p: F(2 + (vx - 2) * 0.55, 3.5 + op * 0.9, vz - 3), l: F(2.3, 3.6, 0), f: 35 };
    await s.knip(A, () => { W.extra.color.set('#ffb98a'); W.extra.position.set(...F(-3.4, 3.6, 7.5)); W.extra.intensity = 6; }); s.shot(B, 7, uit); this.g.speel('zucht');
    if (toren || wie.length > 1 || wie[0].id !== plek) { this.ui.titel(toren ? 'In de sterrentoren' : `In het huis van ${this.naam(plek)}`, wie.length > 1 ? `Hier zijn ${wie.length} mensen gevonden.` : '', 2.4); await s.wacht(2.4); } else await s.wacht(1.5);
    for (const [i, x] of wie.entries()) { await s.stilte(); const q = this.q(x.id), t = waar(plek, (id) => this.naam(id), x.id); this.ui.kaart({ naam: this.naam(x.id), kleur: q.kleur, tekst: `Gevonden ${t}.`, rol: x.rol }); this.g.speel('weg'); this.ziel(q, F((i % 3 - 1) * 0.9, 3.4, 2.4)); await s.wacht(i ? 3.8 : 5); await s.stilte(); W.zetWeg(x.id); }
    this.ui.kaart(null); await s.wacht(0.4);
  }
  // Wie overdag meegaat met de weggestemde geliefde.
  async verlies(s, x) {
    const W = this.w, q = this.q(x.id), P = q.pop.g.position.clone(); await s.knip({ p: [P.x * 0.55 + 0.6, 3, P.z + 8.6], l: [P.x, 1.7, P.z], f: 32 }); W.gebaar(x.id, 'droef'); this.g.speel('zucht'); this.ui.kaart({ naam: this.naam(x.id), kleur: q.kleur, tekst: 'Kon niet zonder de geliefde en gaat mee.', rol: x.rol }); await s.wacht(4.2); this.ziel(q, [P.x, 1.6, P.z]); W.zetWeg(x.id); await s.wacht(1.4); this.ui.kaart(null); await s.wacht(0.3);
  }
  ziel(q, [x, y, z]) { const W = this.w; W.fx.knal(x, y, z, [q.kleur, '#dfe8ff'], 34, 2.2, { zw: -0.9, leven: 3 }); W.tween(3, (k) => { for (let i = 0; i < 2; i++) W.fx.licht({ x: x + Math.sin(k * 14 + i * 3.1) * 0.8, y: y + k * 9, z: z + Math.cos(k * 14 + i * 3.1) * 0.8, kleur: i ? '#dfe8ff' : q.kleur, maat: 0.6, maat2: 0.1, leven: 1.3, helder: 1.5 }); }, (t) => t); }

  // ---------- dag en stemming ----------
  async s_dag(s) {
    const W = this.w; W.naarTijd('dag', 3); this.ramen(1); this.g.muziek('dag'); if (!this.levend().every((q) => q.buiten)) this.verzamel(s, true);
    this.ui.titel('Wie is de wolf?', 'Vertel elkaar wat je vannacht zag. Klopt ieders verhaal?', 6);
    const R = [['plein', { p: [-9, 6, 22], l: [0, 2.6, -3], f: 36 }], [{ p: [12, 9, 34], l: [1, 4.4, -6], f: 36 }, { p: [4, 11, 40], l: [0, 5, -7], f: 36 }], [{ p: [7.5, 3.4, 13], l: [-1, 2, -3], f: 40 }, { p: [-1, 3.6, 14.5], l: [0, 2, -3], f: 40 }], [{ p: [-20, 12, 34], l: [-2, 4, -5], f: 36 }, { p: [-10, 14, 42], l: [0, 5, -6], f: 36 }]];
    // Kleine gesprekjes in de kring. Een computerspeler met een tekstballon gaat voor.
    (async () => { await s.wacht(3); while (s.nu()) { const l = this.levend(); if (l.length > 1 && !W.kijkt) { const q = l[Math.floor(Math.random() * l.length)], r = l[Math.floor(Math.random() * l.length)]; W.spreekt(q.id, 2.2 + Math.random() * 1.6); if (r !== q) W.wacht(1.2).then(() => s.nu() && W.gebaar(r.id, 'knik', 1)); } await s.wacht(1.4 + Math.random() * 2.4); } })();
    s.shot('plein', 4); await s.wacht(4); for (let i = 0; s.nu(); i++) { await s.shot(R[i % 4][1], 17, (k) => 0.5 - Math.cos(k * Math.PI) / 2); await s.shot(R[(i + 1) % 4][0], 7); }
  }
  // Voor het praten staat het dorp stil bij de burgemeester, die één stem van gisteren leest.
  async s_brief(s) {
    const W = this.w, id = this.st.burgemeester, q = this.q(id); W.naarTijd('dag', 3); this.ramen(1); this.g.muziek('stil'); if (!this.levend().every((x) => x.buiten)) this.verzamel(s, true); if (!q) return; this.gezichten();
    const P = q.pop.g.position.clone(); W.kijkNaar(id); this.g.speel('keus'); this.ui.titel('Een stem van gisteren', `${this.naam(id)} leest één stembriefje. Daarna praten we.`, 0);
    W.shot({ p: [P.x * 0.7 + 1, 4.4, P.z + 14], l: [P.x, 3.3, P.z], f: 40 }, 0); await s.shot({ p: [P.x * 0.7 + 0.4, 3.4, P.z + 10], l: [P.x, 3.2, P.z], f: 38 }, 5); W.gebaar(id, 'knik', 1.4);
    for (; s.nu();) { await s.shot({ p: [P.x * 0.7 - 1.2, 3.5, P.z + 10.2], l: [P.x, 3.2, P.z], f: 38 }, 9); W.gebaar(id, 'knik', 1.2); await s.shot({ p: [P.x * 0.7 + 1.4, 3.5, P.z + 10.2], l: [P.x, 3.2, P.z], f: 38 }, 9); }
  }
  async s_stem(s) {
    const W = this.w; this.gezichten(); W.naarTijd('dag', 4); this.g.muziek('stem'); if (!this.levend().every((q) => q.buiten)) this.verzamel(s, true); this.g.speel('gong');
    this.ui.titel('Tijd om te stemmen', 'Wie moet Huilenbeek verlaten? Stem op je telefoon.', 6);
    s.shot('kring', 4); await s.wacht(4); for (; s.nu();) { await s.shot({ p: [-3, 4.8, 17.5], l: [0, 2.2, -2], f: 38 }, 12); await s.shot(SHOTS.kring, 12); }
  }
  // Laat de stemmen neerdalen en telt ze achter elke naam. Wie op wie stemde, blijft geheim.
  async telStemmen(s, stemmen) {
    const W = this.w, L = Object.entries(stemmen).filter(([id]) => this.q(id)).sort((a, b) => this.q(a[0]).pop.g.position.x - this.q(b[0]).pop.g.position.x), max = Math.max(0, ...L.map(([, n]) => n)), tot = L.reduce((a, [, n]) => a + n, 0), stap = klem(7.5 / (tot || 1), 0.42, 0.85), tel = {};
    this.ui.leeg(); BOL.smal = this.levend().length > 8; this.ui.tellers({}); // de namen staan tijdens het tellen onder de voeten
    // De camera gaat precies zo ver naar achteren dat iedereen in beeld staat, met alle stemmen erboven.
    const P = []; for (const q of W.poppen.values()) if (q.pop.g.visible) { const p = q.pop.g.position, h = Math.max(3.3, BOL.hoog(stemmen[q.id] || 0) + 0.1), b = q.buiten && stemmen[q.id] ? 1.15 : 0.9; P.push([p.x - b, p.y - 0.7, p.z], [p.x + b, p.y - 0.7, p.z], [p.x - b, p.y + h, p.z], [p.x + b, p.y + h, p.z]); }
    s.shot(W.passend([0.02, 0.17, 1], P, 36), 1.6);
    for (let k = 0; k < max; k++) for (const [id, n] of L) if (k < n) { const T = this.q(id).pop.g.position; W.bollen.daal(id, () => T, k, n); W.wacht(1).then(() => { if (!s.nu()) return; tel[id] = k + 1; this.ui.tellers({ ...tel }); this.g.speel('keus'); }); await s.wacht(stap); }
    await s.wacht(tot ? 1.9 : 0.4);
  }
  async s_uitslag(s, d) {
    const W = this.w; this.gezichten(); W.naarTijd('dag', 1); if (!W.poppen.size) return this.gezien(); const terug = [...d.weg.map((x) => x.id)]; // de weggestemde staat nog in de kring
    const l = this.st.spelers.filter((p) => p.leeft || terug.includes(p.id)).map((p) => this.q(p.id)); if (!l.every((q) => q.buiten)) l.forEach((q, i) => { const p = W.kringPlek(i, l.length); q.buiten = true; q.pop.g.visible = true; W.zetPop(q, ...p); });
    this.g.muziek('stil'); s.shot({ p: [0.5, 5.2, 18.5], l: [0, 2.6, -2.4], f: 38 }, 1.6); this.ui.titel('Iedereen heeft gestemd', '', 2.2); this.g.speel('trom'); await s.wacht(2.4); await s.stilte();
    // Om en om daalt er een lichtbol neer om iemand die een stem kreeg. Het getal achter de naam telt mee.
    await this.telStemmen(s, d.tel);
    if (!d.weg.length) { this.ui.onder(d.gelijk ? 'Gelijke stand. Iedereen blijft.' : d.blijft ? 'De meeste mensen willen niemand wegsturen. Iedereen blijft.' : 'Niemand hoeft te gaan.'); await s.wacht(3); W.bollen.laatLos(); await s.wacht(1.8); this.ui.tellers(null); return this.gezien(); }
    W.bollen.laatLos((b) => b.id !== d.weg[0].id); this.ui.onder(`${this.naam(d.weg[0].id)} moet gaan.`);
    const x = d.weg[0], q = this.q(x.id), P = q.pop.g.position.clone(); W.kijkNaar(x.id); W.gebaar(x.id, 'schrik'); this.g.speel('gong'); await s.shot({ p: [P.x * 0.55 + 0.6, 3, P.z + 8.6], l: [P.x, 1.7, P.z], f: 32 }, 1.9); W.gebaar(x.id, 'droef'); await s.wacht(1.2); W.bollen.laatLos(); this.ui.leeg();
    // de lange weg over de brug, door de poort
    const bz = beekZ(PAD_X), lp = W.loop(q, [[P.x, P.z], [P.x * 0.6 + (P.x < 0 ? -2.4 : 2.4) * (Math.abs(P.x) < 3 ? 1 : 0), 4.2], [1.2, 10.5], [PAD_X, 16], [PAD_X, bz], [PAD_X + 0.3, 26], [PAD_X + 0.6, POORT_Z + 3]], 5.4), stil = this.passen('stappen'); lp.then(() => stil());
    const T = q.pop.g; let kijk = true, kt = 0; W.tween(14, () => { if (kijk && s.nu()) { const dt = W.t - (kt || W.t); kt = W.t; W.camNu.l.lerp(V(T.position.x, T.position.y + 1.4, T.position.z), 1 - Math.exp(-3.5 * dt)); } }, (k) => k); W.snij(); const c0 = W.camNu.p.clone(), f0 = W.camNu.f; await s.tween(3.2, (k) => { W.camNu.p.lerpVectors(c0, V(-5.5, 4.6, 15.5), k); W.camNu.f = lerp(f0, 40, k); });
    // buiten de poort, met het dorp op de achtergrond
    await s.klaar(W.zwart(true, 0.3)); kijk = false; W.shot({ p: [PAD_X + 3.4, 2.5, POORT_Z + 10.5], l: [PAD_X + 0.6, 2.7, POORT_Z], f: 40 }, 0); W.zwart(false, 0.4); s.shot({ p: [PAD_X + 2.6, 2.2, POORT_Z + 9.2], l: [PAD_X + 0.7, 2.2, POORT_Z + 2], f: 38 }, 6, uit); W.extra.color.set('#ffc08a'); W.extra.position.set(PAD_X + 3.5, 5, POORT_Z + 7); W.extra.intensity = 26; await s.klaar(lp); await s.wacht(0.5); kijk = false;
    W.kijkNaar(null); this.draaiNaar(q, V(PAD_X - 1, 0, POORT_Z - 12)); await s.wacht(0.9); W.gebaar(x.id, 'zwaai'); await s.wacht(1.3); W.gebaar(x.id, 'droef'); this.draaiNaar(q, V(PAD_X + 2.6, 0, POORT_Z + 9.2)); await s.wacht(0.7); const gx = T.position.x, gz = T.position.z, gy = T.position.y;
    // Alleen als de spelleider rollen laat zien, staat hier een kaart: de naam en de rol.
    const kaart = () => x.rol && this.ui.kaart({ naam: this.naam(x.id), kleur: q.kleur, tekst: ROLES[x.rol].naam });
    if (x.rol === 'wolf') { // vermomming valt af
      this.g.speel('omslag'); W.schud = 0.35; W.fx.knal(gx, gy + 1.2, gz, ['#ff6a4a', '#ffd27a'], 70, 6); for (let i = 0; i < 26; i++) W.fx.rook({ x: gx + (Math.random() - 0.5), y: gy + 0.6 + Math.random(), z: gz + (Math.random() - 0.5), vx: (Math.random() - 0.5) * 4, vz: (Math.random() - 0.5) * 4, vy: 1, rem: 2.4, kleur: '#4a3a55', maat: 1.6, maat2: 3.6, leven: 1.8, a: 0.55, vorm: 1, draai: i }); T.visible = false; const w = W.wolven[0]; w.g.visible = true; w.g.position.copy(T.position); w.g.rotation.y = 0.75; await s.wacht(0.5); w.zetHuil(1); this.g.speel('huil'); kaart(); await s.wacht(4); w.zetHuil(0); await s.wacht(0.4); W.loop(w, [[gx, gz], [gx - 4, gz + 3], [gx - 16, gz + 12]], 10, 2); await s.wacht(1.6);
    }
    else { this.g.speel('weg'); kaart(); await s.wacht(2.6); W.loop(q, [[gx, gz], [gx - 2, gz + 3], [gx - 9, gz + 9]], 3); await s.wacht(2.4); }
    this.ui.kaart(null); T.visible = false; q.loopId++; W.zetWeg(x.id); for (const y of d.weg.slice(1)) await this.verlies(s, y); await s.wacht(0.3); this.gezien();
  }
  draaiNaar(q, v) { const p = q.pop.g.position; return this.w.draai(q, Math.atan2(v.x - p.x, v.z - p.z)); }

  // ---------- einde ----------
  // Het verslag na afloop: het dorp zoals op het beginscherm, maar dan 's avonds. `licht` zijn de huizen waar iemand was.
  // `raaf` zijn de raven van de ochtend na die nacht, niet die van de laatste ochtend.
  verslag(licht, raaf = {}) {
    const W = this.w; if (!licht) { if (this.inVerslag) { this.inVerslag = false; W.drift = 1; this.scene(); this.schoon(); this.s_einde(this.scene(), this.st.fase.data); } return; }
    if (!this.inVerslag) { this.inVerslag = true; this.scene(); this.schoon(); W.snij(); W.allesBinnen(); W.fx.leeg?.(); W.naarTijd('schemer', 0.4); W.shot('verslag', 0); W.zwart(false, 0.3); }
    W.ravenWeg(true); const op = {}; for (const id of Object.values(raaf)) { if (this.st.opties.raven === 'geen' || (id in op && this.st.opties.raven === 'een')) continue; W.zetRaaf(id, (op[id] = (op[id] ?? -1) + 1)); }
    W.drift = 0; for (const [id, q] of W.poppen) q.huis.zetLicht(licht.has(id) ? 1 : 0);
  }
  async s_einde(s, d) {
    const W = this.w, win = d.winnaars.map((id) => this.q(id)).filter(Boolean); W.allesBinnen();
    const kring = (l) => l.forEach((q, i) => { q.pop.g.visible = true; q.buiten = true; W.zetPop(q, ...W.kringPlek(i, l.length)); });
    if (d.kant === 'dorp') { W.naarTijd('schemer', 5); this.ramen(1); this.g.muziek('feest'); kring(win); s.shot({ p: [0, 7, 34], l: [0, 8.5, -8], f: 42 }, 5); const K = ['#ff6a5a', '#ffd766', '#7fd0ff', '#b98cf0', '#8df08a', '#ff9ac0']; for (let i = 0; s.nu(); i++) { win.forEach((q, j) => W.gebaar(q.id, (i + j) % 4 ? 'juich' : null)); if (i < 60 || i % 3 === 0) this.vuurpijl((Math.random() - 0.5) * 44, 17 + Math.random() * 8, -14 - Math.random() * 18, K[i % 6], i % 4 === 0); await s.wacht(0.75 + Math.random() * 0.4); if (i === 8) s.shot({ p: [-4, 11, 46], l: [0, 9.5, -8], f: 40 }, 20); } }
    if (d.kant === 'wolven') { W.naarTijd('rood', 4); s.tween(4, (k) => (W.scherm.bloed = k * 0.8)); this.g.muziek('wolven'); for (const q of W.poppen.values()) q.huis.zetLicht(0); W.zetLampen(0.2); W.vuurdoel = 0.5; W.extra.color.set('#ffb09a'); W.extra.position.set(1, 5, 13); W.extra.intensity = 26; const aantal = Math.min(W.wolven.length, this.st.spelers.filter((p) => p.rol === 'wolf').length || win.length || 1); W.wolven.slice(0, aantal).forEach((w, i) => { const [x, z, a] = (aantal === 1 ? [[2.1, 3.8, -0.5]] : [[-2.3, 3.9, 0.6], [2.5, 3.6, -0.6], [-5.3, 2.2, 1], [5.5, 1.9, -1], [-7.9, -0.6, 1.3], [7.9, -1, -1.3]])[i]; w.g.visible = i < aantal; w.g.position.set(x, W.grond(x, z), z); w.g.rotation.y = a * 0.4; w.zetZit(1); }); s.shot({ p: [0, 2.8, 13.5], l: [0, 3.4, -6], f: 46 }, 6); for (let i = 0; s.nu(); i++) { await s.wacht(1.6); this.g.speel('huil'); W.wolven[i % aantal].zetHuil(1); W.wolven[(i + 1) % aantal].zetHuil(1); await s.wacht(4); W.wolven.forEach((w) => w.zetHuil(0)); await s.wacht(4); if (i === 1) s.shot({ p: [-9, 7, 34], l: [0, 6, -8], f: 38 }, 20); } }
  }
  // Maar één op de vier vuurpijlen hoor je, zacht.
  vuurpijl(x, y, z, kl, hoor) { const W = this.w; W.tween(0.9, (k) => W.fx.licht({ x: x + Math.sin(k * 20) * 0.1, y: 2 + (y - 2) * k, z, kleur: '#ffd9a0', maat: 0.5, maat2: 0.05, leven: 0.5, helder: 1.6 }), uit).then(() => { if (hoor) this.g.speel('knal'); W.fx.knal(x, y, z, [kl, kl, kl, '#ffe0a0'], 150, 12, { leven: 2.2, maat: 0.95, maat2: 0.18, rem: 1.5, zw: 2.4, helder: 1.1 }); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, b = Math.acos(2 * Math.random() - 1); W.wacht(0.25 + Math.random() * 0.5).then(() => W.fx.licht({ x: x + Math.sin(b) * Math.cos(a) * 4.6, y: y + Math.cos(b) * 4.6 - 0.6, z: z + Math.sin(b) * Math.sin(a) * 4.6, vy: -1.2, kleur: '#fff0c8', maat: 0.8, maat2: 0.1, leven: 0.7 + Math.random(), helder: 2 })); } W.fx.licht({ x, y, z, kleur: kl, maat: 13, maat2: 4, leven: 0.4, a: 0.22 }); }); }
}
export { Wereld, ROLES };
Object.assign(Regie.prototype, nachtscenes);
