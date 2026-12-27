// Spelregels, zonder scherm of netwerk. De hele toestand is gewone JSON, zodat
// de tv na een herstart verder kan waar hij was.
import { SPECIALS, KLEUREN, MIN_SPELERS, MAX_SPELERS, wolvenVoor, standaardRollen } from './roles.js';
import { verdenk } from './notities.js';
import { maakVraag } from './vragen.js';

const SEC = 1000;
export const STANDAARD = {
  rollen: null, // null = automatisch op basis van het aantal spelers
  wolven: null,
  praattijd: 180, stemtijd: 45, nachttijd: 80,
  toonRol: true, voorlezen: false,
  rustig: true, // de eerste nacht sterft er niemand en de eerste dag wordt er niet gestemd
};
// Een nachtstap gaat pas door als het filmpje op tv uit is, zodat tempo niets
// verraadt. Zonder tv-seintje wachten we minstens zo lang.
const MIN_STAP = 50 * SEC;
// Zo lang wacht de nacht hooguit op een geest. Wie dood is, mag best even weglopen.
const GEEST_STAP = 40 * SEC;
const SCHOON = () => ({ vermoedens: [], weg: null, gezien: [], notities: [], gehad: [], zeg: [] });

export class Spel {
  constructor({ rng = Math.random, now = Date.now, staat = null } = {}) {
    this.rng = rng;
    this.now = now;
    this.luisteraars = new Set();
    this.s = staat || {
      v: 0, spelers: [], opties: { ...STANDAARD }, ronde: 0,
      fase: { id: 1, naam: 'lobby', data: {} },
      geliefden: null, nest: null, laatsteLicht: null, laatsteSlot: null, drank: { red: true, gif: true }, kroniek: [], waar: {}, gezegd: [],
      wakker: [], burgemeester: null, log: [], winnaar: null,
    };
  }

  op(fn) { this.luisteraars.add(fn); return () => this.luisteraars.delete(fn); }
  meld() { this.s.v++; for (const f of this.luisteraars) f(this.s); }

  // ---------- hulpjes ----------
  speler(id) { return this.s.spelers.find((p) => p.id === id); }
  get levend() { return this.s.spelers.filter((p) => p.leeft); }
  get leider() { return (this.s.spelers.find((p) => !p.bot && p.online !== false) || this.s.spelers.find((p) => !p.bot) || this.s.spelers[0])?.id; }
  get geesten() { return this.s.spelers.filter((p) => !p.leeft); }
  // Wie vannacht wakker bleef, is de dag erna te moe om te stemmen. Dit hoort niemand.
  isWakker(id) { return this.s.wakker.includes(id); }
  // Een rustig begin: eerst elkaar leren kennen, daarna pas jagen, vergiftigen en wegsturen.
  get rustig() { return this.s.opties.rustig !== false && this.s.ronde === 1; }
  // De burgemeester, zolang die leeft.
  get burgemeester() { return this.speler(this.s.burgemeester)?.leeft ? this.s.burgemeester : null; }
  metRol(rol) { return this.s.spelers.filter((p) => p.rol === rol); }
  inSpel(rol) { return this.metRol(rol).length > 0; }
  naam(id) { return this.speler(id)?.naam ?? '?'; }
  schud(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  ga(naam, data = {}, duur = null) {
    const t = this.now();
    this.s.fase = { id: this.s.fase.id + 1, naam, data, begin: t, eind: duur ? t + duur * SEC : null, keus: {}, klaar: {} };
    this.meld();
  }

  // ---------- lobby ----------
  meedoen({ id, naam, bot = false }) {
    const s = this.s;
    let p = this.speler(id);
    naam = String(naam || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (p) {
      p.online = true;
      if (naam && s.fase.naam === 'lobby') p.naam = this.uniek(naam, id);
      this.meld();
      return { ok: true };
    }
    if (s.fase.naam !== 'lobby') return { fout: 'Het spel is al begonnen. Je kunt bij het volgende potje meedoen.' };
    if (s.spelers.length >= MAX_SPELERS) return { fout: 'Het dorp zit vol (16 spelers).' };
    if (!naam) return { fout: 'Vul een naam in.' };
    const bezet = new Set(s.spelers.map((q) => q.plek));
    let plek = 0; while (bezet.has(plek)) plek++;
    s.spelers.push({ id, naam: this.uniek(naam, id), bot, plek, kleur: KLEUREN[plek], leeft: true, online: true, rol: null, ...SCHOON() });
    this.meld();
    return { ok: true };
  }
  uniek(naam, id) {
    const anders = new Set(this.s.spelers.filter((p) => p.id !== id).map((p) => p.naam.toLowerCase()));
    if (!anders.has(naam.toLowerCase())) return naam;
    for (let i = 2; ; i++) if (!anders.has(`${naam} ${i}`.toLowerCase())) return `${naam} ${i}`;
  }
  vertrek(id) {
    if (this.s.fase.naam !== 'lobby') return;
    this.s.spelers = this.s.spelers.filter((p) => p.id !== id);
    this.meld();
  }
  zetOnline(id, aan) {
    const p = this.speler(id);
    if (p && p.online !== aan) { p.online = aan; this.meld(); }
  }
  zetOpties(o) {
    if (this.s.fase.naam !== 'lobby') return;
    const q = this.s.opties;
    if ('rollen' in o) q.rollen = o.rollen ? SPECIALS.filter((r) => o.rollen.includes(r)) : null;
    if ('wolven' in o) q.wolven = o.wolven ? Math.max(1, Math.min(6, o.wolven | 0)) : null;
    if ([60, 120, 180, 300, 420].includes(o.praattijd)) q.praattijd = o.praattijd;
    if (typeof o.toonRol === 'boolean') q.toonRol = o.toonRol;
    if (typeof o.voorlezen === 'boolean') q.voorlezen = o.voorlezen;
    if (typeof o.rustig === 'boolean') q.rustig = o.rustig;
    this.meld();
  }
  // Welke rollen er straks in de beker gaan. Dit is openbaar.
  samenstelling() {
    const n = this.s.spelers.length, o = this.s.opties;
    const wolven = Math.max(1, Math.min(o.wolven ?? wolvenVoor(n), Math.max(1, Math.floor((n - 1) / 2))));
    const bijzonder = (o.rollen ?? standaardRollen(n)).slice(0, Math.max(0, n - wolven));
    return { wolven, bijzonder, dorpelingen: Math.max(0, n - wolven - bijzonder.length) };
  }
  start() {
    const s = this.s;
    if (s.fase.naam !== 'lobby') return { fout: 'Het spel loopt al.' };
    if (s.spelers.length < MIN_SPELERS) return { fout: `Je hebt minstens ${MIN_SPELERS} spelers nodig.` };
    const { wolven, bijzonder, dorpelingen } = this.samenstelling();
    const beker = this.schud([...Array(wolven).fill('wolf'), ...bijzonder, ...Array(dorpelingen).fill('dorpeling')]);
    s.spelers.forEach((p, i) => Object.assign(p, { rol: beker[i], leeft: true, ...SCHOON() }));
    Object.assign(s, { ronde: 0, geliefden: null, nest: null, laatsteLicht: null, laatsteSlot: null, drank: { red: true, gif: true }, kroniek: [], waar: {}, gezegd: [], wakker: [], burgemeester: null, log: [], winnaar: null, valkWacht: [] });
    this.ga('rollen', {}, 60);
    return { ok: true };
  }
  naarLobby() {
    const s = this.s;
    s.spelers = s.spelers.filter((p) => p.bot || p.online !== false);
    s.spelers.forEach((p) => Object.assign(p, { rol: null, leeft: true, ...SCHOON() }));
    Object.assign(s, { ronde: 0, geliefden: null, nest: null, kroniek: [], waar: {}, gezegd: [], wakker: [], burgemeester: null, log: [], winnaar: null, valkWacht: [] });
    this.ga('lobby');
  }
  // Alles afsluiten: iedereen gaat weg en het dorp begint leeg. De code blijft gelijk, dus telefoons kunnen meteen weer meedoen.
  leegmaken() { this.s.spelers = []; this.naarLobby(); }

  // ---------- wat een speler nu mag kiezen ----------
  // Iedereen krijgt in elke nachtstap een vraag van dezelfde vorm. Zo verraadt
  // tikken op je telefoon niets, en hoeft niemand zijn ogen dicht te doen.
  vraag(id) {
    const p = this.speler(id), f = this.s.fase;
    if (!p) return null;
    const allen = this.levend.map((q) => q.id);
    const zonderMij = allen.filter((q) => q !== id);
    if (f.naam === 'valk') return f.data.van === id ? { soort: 'kies', aantal: 1, uit: zonderMij, rol: 'valkenier' } : null;
    if (!p.leeft) return this.geestVraag(p, allen);
    switch (f.naam) {
      case 'rollen': return { soort: 'klaar' };
      case 'verkiezing': return { soort: 'kies', aantal: 1, uit: zonderMij, rol: null };
      case 'lied':
        return { soort: 'kies', aantal: 2, uit: p.rol === 'speelman' ? allen : allen, rol: p.rol === 'speelman' ? 'speelman' : null };
      case 'kies':
        return this.padVraag(p, allen, zonderMij);
      case 'brouw':
        if (p.rol === 'kruidenmenger' && !this.isWakker(id)) {
          const d = this.s.drank, k = ['niets'];
          if (d.red && f.data.prooi.length) k.unshift('red');
          if (d.gif && !this.rustig) k.splice(k.length - 1, 0, 'gif');
          return { soort: 'brouw', knoppen: k, uit: zonderMij, red: f.data.prooi, rol: p.rol };
        }
        return { soort: 'kies', aantal: 1, uit: zonderMij, rol: null };
      case 'dag': return { soort: 'klaar' };
      case 'stem': return { soort: 'kies', aantal: 1, uit: (f.data.uit || allen).filter((q) => q !== id), niemand: true, blanco: !!f.data.uit, rol: null };
    }
    return null;
  }

  // Wie dood is, speelt als geest verder: 's nachts dezelfde vraag en hetzelfde
  // bezoek als een dorpeling, en daarna een raaf naar wie je verdenkt.
  geestVraag(p, allen) {
    const f = this.s.fase;
    if (f.naam === 'kies') return this.padVraag(p, allen, allen);
    if (f.naam === 'brouw') return { soort: 'kies', aantal: 1, uit: allen, niemand: true, geest: true, rol: null };
    return null;
  }
  // Deel 1 van de nacht. Iedereen kiest tegelijk en voor zichzelf wat hij gaat doen, en
  // krijgt daarna een vraag. Alleen met een goed antwoord kom je bij iemand binnen;
  // de rest gaat altijd door. Tot het einde van dit deel mag je nog wisselen.
  padVraag(p, allen, zonderMij) {
    const f = this.s.fase, k = f.keus[p.id] || {}, q = f.data.quiz[p.id], af = k.antwoord != null, fout = af && !k.raak;
    const v = { soort: 'pad', quiz: { tekst: q.tekst, opties: q.opties, mis: k.mis1 ?? null }, uit: zonderMij, rol: null, knoppen: ['thuis'] };
    if (af) Object.assign(v.quiz, { goed: q.goed, raak: !!k.raak });
    if (p.leeft && (!fout || k.wat === 'wakker')) v.knoppen.push('wakker');
    if (!fout) v.knoppen.push('bezoek');
    if (!p.leeft) return v;
    if (p.rol === 'wolf' && !this.rustig) { v.knoppen.push('jacht'); v.prooi = [...allen.filter((x) => this.speler(x).rol !== 'wolf'), ...(this.kanToren() ? ['toren'] : [])]; }
    if (p.rol === 'sterrenkijker') v.knoppen.push('toren');
    if (p.rol === 'lantaarnwachter') { v.knoppen.push('licht'); v.licht = allen.filter((x) => x !== this.s.laatsteLicht); }
    if (p.rol === 'slotenmaker') { v.knoppen.push('slot'); v.slot = allen.filter((x) => x !== this.s.laatsteSlot); }
    if (['wolf', 'sterrenkijker', 'lantaarnwachter', 'slotenmaker'].includes(p.rol)) v.rol = p.rol;
    if (this.isGeliefd(p.id)) v.nest = this.s.geliefden;
    return v;
  }
  // Heeft het zin om naar de toren te sluipen? Dit weet iedereen van de tv.
  kanToren() { return this.metRol('sterrenkijker').some((p) => p.leeft || !this.s.opties.toonRol); }
  // Slaapt deze speler vannacht samen met een geliefde die ook nog leeft?
  isGeliefd(id) { const g = this.s.geliefden; return !!g?.includes(id) && g.every((x) => this.speler(x)?.leeft); }
  invoerPad(id, m, v) {
    const f = this.s.fase, k = { ...(f.keus[id] || {}) };
    if (m.nest) { if (!v.nest?.includes(m.nest)) return false; this.s.nest = m.nest; return true; }
    if (m.wat) {
      const uit = { bezoek: v.uit, toren: v.uit, licht: v.licht, slot: v.slot, jacht: v.prooi }[m.wat];
      if (!v.knoppen.includes(m.wat) || (uit && !uit.includes(m.wie))) return false;
      k.wat = m.wat; k.wie = uit ? m.wie : null;
    } else {
      // Eerst kiezen, dan pas de vraag. Je hebt twee kansen.
      if (!k.wat || k.antwoord != null || m.antwoord === k.mis1 || !Number.isInteger(m.antwoord) || !v.quiz.opties[m.antwoord]) return false;
      if (k.mis1 == null && m.antwoord !== f.data.quiz[id].goed) { f.keus[id] = { ...k, mis1: m.antwoord }; return true; }
      k.antwoord = m.antwoord; k.raak = m.antwoord === f.data.quiz[id].goed;
      if (!k.raak && k.wat === 'bezoek') { k.wat = 'thuis'; k.wie = null; k.mis = true; }
    }
    f.keus[id] = k; f.klaar[id] = k.antwoord != null;
    return true;
  }

  // ---------- invoer ----------
  invoer(id, m) {
    const f = this.s.fase, v = this.vraag(id);
    if (!v || m.fase !== f.id) return false;
    if (v.soort === 'klaar') f.klaar[id] = m.klaar !== false;
    else if (v.soort === 'pad') { if (!this.invoerPad(id, m, v)) return false; }
    else if (v.soort === 'kies') {
      if (m.wis) { delete f.keus[id]; delete f.klaar[id]; this.meld(); return true; }
      if (m.niemand && v.niemand) f.keus[id] = ['-'];
      else {
        const k = [...new Set(m.keus || [])];
        if (k.length !== v.aantal || !k.every((x) => v.uit.includes(x))) return false;
        f.keus[id] = k;
      }
      f.klaar[id] = true;
    } else if (v.soort === 'brouw') {
      if (!v.knoppen.includes(m.knop)) return false;
      const uit = { gif: v.uit, red: v.red }[m.knop];
      if (uit && !uit.includes(m.doel)) return false;
      f.keus[id] = uit ? [m.knop, m.doel] : [m.knop];
      f.klaar[id] = true;
    }
    this.meld();
    this.tik();
    return true;
  }

  // Knoppen van de spelleider.
  leiderDoet(id, m) {
    if (id !== this.leider) return { fout: 'Alleen de spelleider kan dat.' };
    const f = this.s.fase;
    if (m.wat === 'start') return this.start();
    if (m.wat === 'opties') return this.zetOpties(m.opties || {});
    if (m.wat === 'weg') return this.vertrek(m.wie);
    if (m.wat === 'bot') return this.voegBot();
    if (m.wat === 'stemmen' && f.naam === 'dag') return this.naarStemmen();
    if (m.wat === 'langer' && f.naam === 'dag') { f.eind = Math.max(f.eind, this.now()) + 60 * SEC; return this.meld(); }
    if (m.wat === 'verder' && f.eind && ['rollen', 'verkiezing', 'stem', 'valk'].includes(f.naam)) { f.eind = this.now(); return this.tik(); }
    if (m.wat === 'opnieuw' && f.naam === 'einde') return this.naarLobby();
    if (m.wat === 'stop' && f.naam !== 'lobby') return this.naarLobby();
  }
  voegBot() {
    const namen = ['Griet', 'Joris', 'Aagje', 'Bram', 'Fenna', 'Kobus', 'Lijsbet', 'Teun', 'Mina', 'Wolfert', 'Neel', 'Dirk', 'Saar', 'Huib', 'Roos', 'Gijs'];
    const vrij = namen.filter((n) => !this.s.spelers.some((p) => p.naam === n));
    return this.meedoen({ id: 'bot-' + Math.floor(this.rng() * 1e9).toString(36), naam: vrij[0], bot: true });
  }

  // ---------- klok ----------
  // Wordt een paar keer per seconde aangeroepen.
  tik() {
    const f = this.s.fase, t = this.now();
    const wie = f.naam === 'valk' ? [f.data.van] : this.levend.map((p) => p.id);
    const iedereen = wie.every((id) => f.klaar?.[id] || (f.naam !== 'valk' && this.speler(id)?.online === false && !this.speler(id)?.bot));
    const op = f.eind != null && t >= f.eind, geest = t >= f.begin + GEEST_STAP || this.geesten.every((p) => f.klaar?.[p.id] || (p.online === false && !p.bot));
    switch (f.naam) {
      case 'rollen': if (iedereen || op) this.kiesBurgemeester('nacht'); break;
      case 'verkiezing': if (iedereen || op) this.eindeVerkiezing(); break;
      case 'lied': if (op || (iedereen && (f.film || t >= f.begin + MIN_STAP))) this.eindeLied(); break;
      case 'kies': if (op || (iedereen && geest)) this.eindeKies(); break; // de tv toont dan alleen het slapende dorp
      case 'brouw': if (op || (iedereen && geest && (f.film || t >= f.begin + MIN_STAP))) this.eindeBrouw(); break;
      case 'dag': if (iedereen || op) this.naarStemmen(); break;
      case 'stem': if (iedereen || op) this.eindeStem(); break;
      case 'valk': if (iedereen || op) this.eindeValk(); break;
    }
  }
  // De tv meldt dat een filmpje klaar is. `id` voorkomt dubbel doorgaan.
  gezien(id) {
    const f = this.s.fase;
    if (f.id !== id) return;
    if (['lied', 'brouw'].includes(f.naam)) { f.film = true; return this.tik(); }
    if (f.naam === 'nacht') return this.ronde1OfKies();
    if (f.naam === 'gekozen') return f.data.na === 'nacht' ? this.nieuweNacht() : this.ga('dag', {}, this.s.opties.praattijd);
    if (f.naam === 'ochtend' || f.naam === 'valkuit' || f.naam === 'uitslag') return this.naVertrek();
  }

  // ---------- burgemeester ----------
  // Aan het begin van het spel, en 's ochtends opnieuw als de burgemeester er niet meer is.
  kiesBurgemeester(na) { this.ga('verkiezing', { na, eerste: !this.s.burgemeester }, this.s.opties.stemtijd); }
  eindeVerkiezing() {
    const s = this.s, f = s.fase, tel = {};
    for (const [van, [op]] of Object.entries(f.keus)) if (!this.isWakker(van)) tel[op] = (tel[op] || 0) + 1;
    const max = Math.max(0, ...Object.values(tel)), top = max ? Object.keys(tel).filter((k) => tel[k] === max) : this.levend.map((p) => p.id);
    const wie = top[Math.floor(this.rng() * top.length)];
    s.burgemeester = wie; this.boek().burg = wie;
    this.noteer('dorp', `Het dorp koos ${this.naam(wie)} als burgemeester.`);
    this.ga('gekozen', { wie, lot: top.length > 1, na: f.data.na, eerste: f.data.eerste });
  }
  // Na elke stemming ziet de burgemeester het briefje van één willekeurige ander. Wie te laat
  // was, telt niet mee: 'niet gestemd' betekent zo altijd dat iemand wakker is gebleven.
  briefje(konden, keus) {
    const b = this.burgemeester; if (!b) return;
    const kan = konden.filter((id) => id !== b && (this.isWakker(id) || keus[id]));
    if (!kan.length) return;
    const wie = kan[Math.floor(this.rng() * kan.length)];
    this.speler(b).notities.push({ k: 'brief', ronde: this.s.ronde, wie, op: this.isWakker(wie) ? null : keus[wie][0] });
  }

  // ---------- nacht ----------
  nieuweNacht() { this.s.ronde++; this.ga('nacht', {}); }
  ronde1OfKies() {
    if (this.s.ronde === 1 && this.inSpel('speelman')) this.ga('lied', {}, this.s.opties.nachttijd);
    else this.naarKies();
  }
  eindeLied() {
    const f = this.s.fase, sm = this.metRol('speelman')[0];
    const k = f.keus[sm.id];
    if (k) {
      this.s.geliefden = k;
      this.noteer('speelman', `${sm.naam} liet ${this.naam(k[0])} en ${this.naam(k[1])} verliefd worden.`);
    }
    this.naarKies();
  }
  naarKies() {
    const s = this.s, quiz = {};
    for (const p of s.spelers) { const v = (quiz[p.id] = maakVraag(this, p.id)); (p.gehad ||= []).push(v.sleutel); }
    if (s.geliefden && !s.geliefden.includes(s.nest)) s.nest = s.geliefden[0];
    this.ga('kies', { quiz }, s.opties.nachttijd);
  }
  // Einde van deel 1: ieders plan ligt vast. Wie niets koos, slaapt. Wie op pad wilde maar
  // de vraag niet op tijd beantwoordde, blijft ook thuis.
  eindeKies() {
    const f = this.s.fase, plan = {};
    for (const p of this.s.spelers) {
      const { wat = 'thuis', wie = null, raak } = f.keus[p.id] || {};
      plan[p.id] = wat === 'bezoek' && !raak ? { wat: 'thuis', wie: null } : { wat, wie };
    }
    this.speelNacht(plan);
  }
  // Deel 2 van de nacht: alle plannen samen bepalen wat er gebeurt. Staat los van het
  // kiezen; hier komt alleen `plan` binnen: { [id]: { wat, wie } }.
  speelNacht(plan) {
    const s = this.s, l = this.levend, sm = l.find((p) => p.rol === 'slotenmaker'), slot = sm && plan[sm.id].wat === 'slot' ? plan[sm.id].wie : null, stuk = {};
    // Eén huis kan op slot zitten. Wie eruit wilde, blijft binnen. Wie erin wilde, gaat terug naar huis.
    s.laatsteSlot = slot;
    if (slot) {
      this.noteer('slotenmaker', `${sm.naam} deed ${slot === sm.id ? 'het eigen huis' : 'het huis van ' + this.naam(slot)} op slot.`);
      for (const p of l) {
        const { wat: w, wie } = plan[p.id];
        if (p.id === slot && ['bezoek', 'toren', 'licht', 'jacht'].includes(w)) stuk[p.id] = 'opslot';
        else if (p.id !== slot && ['bezoek', 'licht'].includes(w) && wie === slot) stuk[p.id] = 'dicht';
      }
    }
    const K = (p) => (stuk[p.id] ? { wat: 'thuis', wie: null } : plan[p.id]);
    // De roedel gaat samen naar één plek. Wie iets anders doet, heeft een alibi.
    s.wakker = l.filter((p) => K(p).wat === 'wakker').map((p) => p.id);
    for (const id of s.wakker) this.noteer('wakker', `${this.naam(id)} bleef de hele nacht wakker.`);
    const jagers = l.filter((p) => p.rol === 'wolf' && K(p).wat === 'jacht'), tel = {};
    for (const w of jagers) tel[K(w).wie] = (tel[K(w).wie] || 0) + 1;
    const max = Math.max(0, ...Object.values(tel)), top = Object.keys(tel).filter((k) => tel[k] === max);
    const doel = jagers.length ? top[Math.floor(this.rng() * top.length)] : null;

    // Waar is iedereen? Een huis heet naar wie er woont.
    const waar = (s.waar = {}), wat = {};
    for (const p of l) {
      const k = K(p), w = (wat[p.id] = k.wat);
      waar[p.id] = w === 'jacht' ? doel : w === 'toren' ? 'toren' : w === 'bezoek' || w === 'licht' ? k.wie : w === 'thuis' && this.isGeliefd(p.id) && !s.geliefden.includes(slot) ? s.nest : p.id;
    }
    const lw = l.find((p) => p.rol === 'lantaarnwachter'), licht = lw && wat[lw.id] === 'licht' ? waar[lw.id] : null;
    s.laatsteLicht = licht;
    if (licht) this.noteer('lantaarnwachter', `${lw.naam} bewaakte ${licht === lw.id ? 'het eigen huis' : 'het huis van ' + this.naam(licht)}.`);
    const daar = l.filter((p) => doel && waar[p.id] === doel && p.rol !== 'wolf').map((p) => p.id), open = licht !== doel && slot !== doel;
    // De roedel grijpt één van de mensen die daar zijn. De rest ontkomt in het donker.
    const prooi = open && daar.length ? [daar[Math.floor(this.rng() * daar.length)]] : [], vlucht = open ? daar.filter((id) => !prooi.includes(id)) : [];
    if (doel) this.noteer('wolf', `De roedel sloop naar ${doel === 'toren' ? 'de sterrentoren' : 'het huis van ' + this.naam(doel)}${prooi.length ? '' : slot === doel ? ', maar de deur zat op slot' : licht === doel ? ', maar daar brandde een lantaarn' : ', maar daar was niemand'}.`);

    const st = l.find((p) => p.rol === 'sterrenkijker');
    let ster = null;
    if (st && wat[st.id] === 'toren') {
      const wie = K(st).wie;
      ster = { van: st.id, wie, wolf: this.speler(wie).rol === 'wolf' };
      st.gezien = [...(st.gezien || []), { wie, wolf: ster.wolf }];
      this.noteer('sterrenkijker', `${st.naam} zag dat ${this.naam(wie)} ${ster.wolf ? 'een weerwolf is' : 'geen weerwolf is'}.`);
    }
    this.schrijfNotities({ plan, wat, stuk, doel, prooi, licht, slot, vlucht, jagers: jagers.map((p) => p.id) });
    // Hoeveel mensen er echt de straat op gingen. Alleen dit aantal gaat naar de tv; wie jaagt, telt niet mee.
    const buiten = l.filter((p) => stuk[p.id] === 'dicht' || (wat[p.id] === 'slot' ? slot !== p.id : wat[p.id] !== 'jacht' && waar[p.id] !== p.id)).length;
    this.ga('brouw', { prooi, doel, licht, ster, buiten }, s.opties.nachttijd);
  }

  // Wie zag wie? Wie op pad is, ziet bij naam wie er in een huis zijn, zonder rol. Wie thuis
  // slaapt, merkt niets. Wie wakker blijft, ziet iedereen binnenkomen maar wordt zelf niet gezien.
  // Een slachtoffer merkt nog niets: dat hoort het hele dorp pas in de ochtend.
  schrijfNotities({ plan, wat, stuk, doel, prooi, licht, slot, vlucht, jagers }) {
    const s = this.s, l = this.levend, waar = s.waar;
    for (const p of l) {
      const id = p.id, w = wat[id], h = waar[id], schrijf = (k, o = {}) => p.notities.push({ k, ronde: s.ronde, ...o });
      if (w === 'jacht') { schrijf('jacht', { plek: doel, hoe: prooi.length ? 'raak' : slot === doel ? 'slot' : licht === doel ? 'licht' : 'leeg', raak: prooi }); continue; }
      const bij = l.filter((q) => q.id !== id && waar[q.id] === h && !jagers.includes(q.id) && !s.wakker.includes(q.id)).map((q) => q.id);
      if (w === 'toren') { schrijf('toren'); continue; }
      if (w === 'slot') schrijf('slot', { wie: slot, zelf: slot === id });
      else if (stuk[id]) schrijf(stuk[id], { wie: slot });
      else if (w === 'thuis') {
        schrijf('thuis', { ...(h !== id ? { nest: true, wie: h } : {}), ...(vlucht.includes(id) ? { schrok: true } : {}) });
        if (p.rol === 'wolf' && doel) schrijf('alibi');
      } else if (w === 'wakker') {
        schrijf('wakker'); schrijf(bij.length ? 'langs' : 'stil', bij.length ? { wie: this.schud(bij), plek: h } : {});
        if (slot === id) schrijf('sleutel');
      } else {
        schrijf(w, w === 'licht' ? { wie: h, zelf: h === id } : { wie: h });
        if (h !== id && !bij.includes(h)) schrijf('weg', { wie: h });
        if (bij.length) schrijf('erbij', { wie: this.schud(bij), plek: h }); else schrijf('leeg');
      }
      if (vlucht.includes(id)) schrijf('vlucht', { plek: h });
      if (doel === h && (slot === h || licht === h)) schrijf('schild', slot === h ? { plek: h, slot: true } : { plek: h });
      if (doel === id && h !== id && !l.some((q) => waar[q.id] === id && !jagers.includes(q.id))) schrijf('kras');
    }
    for (const p of this.geesten) this.geestNotities(p, plan[p.id]);
    for (const p of l) this.bedenkPraat(p, jagers.includes(p.id));
  }
  // Een geest ziet iedereen die in een huis is, bij naam en zonder rol. Zijn de wolven
  // daar, dan staan ze gewoon tussen de rest: niets wijst aan wie de wolven zijn.
  // Ook een geest ziet niet wie zich verstopt heeft.
  geestNotities(p, k) {
    const s = this.s, schrijf = (k, o = {}) => p.notities.push({ k, ronde: s.ronde, ...o });
    if (k.wat !== 'bezoek') return schrijf('hof');
    const h = k.wie, bij = this.levend.filter((q) => s.waar[q.id] === h && !s.wakker.includes(q.id)).map((q) => q.id);
    schrijf('zweef', { wie: h });
    if (!bij.includes(h)) schrijf('weg', { wie: h });
    if (bij.length) schrijf('erbij', { wie: this.schud(bij), plek: h }); else schrijf('leeg');
  }
  // Wat een computerspeler hierover bij het vuur zou zeggen. Wolven liegen.
  bedenkPraat(p, jaagt) {
    const s = this.s, wolf = p.rol === 'wolf', maat = (x) => this.speler(x)?.rol === 'wolf';
    let z = p.notities.filter((n) => n.ronde === s.ronde && ['erbij', 'weg', 'langs', 'stil', 'thuis', 'schild', 'kras', 'opslot', 'dicht', 'vlucht'].includes(n.k));
    if (wolf) {
      z = z.filter((n) => !(n.k === 'weg' && maat(n.wie)));
      if (jaagt) {
        const niet = this.schud(this.levend.filter((q) => q.id !== p.id && !maat(q.id)).map((q) => q.id));
        z = [this.rng() < 0.5 || !niet.length ? { k: 'thuis', ronde: s.ronde } : { k: 'weg', ronde: s.ronde, wie: niet[0] }];
      }
    }
    const g = p.rol === 'sterrenkijker' && p.gezien?.[p.gezien.length - 1];
    if (g?.wolf && this.speler(g.wie).leeft) z.unshift({ k: 'ster', ronde: s.ronde, wie: g.wie, wolf: true });
    p.zeg = z;
  }
  // Een computerspeler zegt iets bij het vuur. Iedereen mag dit horen.
  zegIets(id) {
    const p = this.speler(id), f = this.s.fase;
    if (f.naam !== 'dag' || !p?.leeft || !p.zeg?.length) return false;
    const n = p.zeg.shift();
    (this.s.gezegd ||= []).push({ van: id, n });
    f.data.praat = { van: id, n, nr: (f.data.praat?.nr || 0) + 1 };
    this.meld();
    return true;
  }
  eindeBrouw() {
    const s = this.s, f = s.fase, prooi = f.data.prooi;
    const km = this.levend.find((p) => p.rol === 'kruidenmenger');
    const slaapt = km && this.isWakker(km.id), k = km && !slaapt && f.keus[km.id];
    for (const p of this.levend) if ((p !== km || slaapt) && f.keus[p.id]) p.vermoedens.push(f.keus[p.id][0]);
    // Elke geest stuurt hooguit één raaf. Het dorp ziet op welk dak hij zit, niet van wie hij komt.
    const raven = {};
    for (const p of this.geesten) { const op = f.keus[p.id]?.[0]; if (op && op !== '-') { raven[op] = (raven[op] || 0) + 1; p.vermoedens.push(op); } }
    let red = null, gif = null;
    if (k?.[0] === 'red') { red = k[1]; s.drank.red = false; this.speler(red).notities.push({ k: 'eigenfles', ronde: s.ronde }); this.noteer('kruidenmenger', `${km.naam} redde ${this.naam(red)}.`); }
    if (k?.[0] === 'gif') { gif = k[1]; s.drank.gif = false; this.noteer('kruidenmenger', `${km.naam} vergiftigde ${this.naam(gif)}.`); }
    const weg = prooi.filter((id) => id !== red).map((id) => ({ id, oorzaak: 'wolf' }));
    if (gif && !weg.some((d) => d.id === gif)) weg.push({ id: gif, oorzaak: 'gif' });
    // Iedereen hoort wie er dood is en waar diegene gevonden is.
    const uit = this.laatGaan(weg).map((d) => ({ ...d, plek: s.waar[d.id] }));
    this.boek().nacht = uit.map(({ id, oorzaak, plek }) => ({ id, oorzaak, plek }));
    if (Object.keys(raven).length) { this.boek().raven = raven; this.noteer('geesten', `Raven op het dak van ${Object.entries(raven).map(([x, n]) => this.naam(x) + (n > 1 ? ` (${n})` : '')).join(', ')}.`); }
    this.ga('ochtend', { weg: uit, raven });
  }
  // De openbare geschiedenis van deze ronde, voor de vragen van volgende nachten.
  boek() {
    const K = (this.s.kroniek ||= []); let k = K.find((x) => x.ronde === this.s.ronde);
    if (!k) K.push((k = { ronde: this.s.ronde }));
    return k;
  }

  noteer(rol, tekst) { this.s.log.push({ ronde: this.s.ronde, rol, tekst }); }

  // Haalt spelers uit het spel, met geliefde en al. Geeft de volledige lijst terug.
  laatGaan(lijst) {
    const uit = [];
    const weg = (id, oorzaak) => {
      const p = this.speler(id);
      if (!p || !p.leeft) return;
      p.leeft = false; p.weg = { oorzaak, ronde: this.s.ronde };
      uit.push({ id, oorzaak, rol: this.s.opties.toonRol ? p.rol : null });
      const g = this.s.geliefden;
      if (g?.includes(id)) weg(g.find((x) => x !== id), 'liefde');
    };
    lijst.forEach((d) => weg(d.id, d.oorzaak));
    this.s.valkWacht = [...(this.s.valkWacht || []), ...uit.filter((d) => this.speler(d.id).rol === 'valkenier').map((d) => d.id)];
    return uit;
  }

  naVertrek() {
    const f = this.s.fase;
    if (this.s.valkWacht?.length) {
      const van = this.s.valkWacht.shift();
      if (this.levend.length) return this.ga('valk', { van, na: f.data.na || f.naam }, 30);
    }
    if (this.checkEinde()) return;
    const na = f.data.na || f.naam;
    if (na === 'uitslag') {
      if (f.data.herstem) return this.ga('stem', { uit: f.data.herstem }, this.s.opties.stemtijd);
      return this.nieuweNacht();
    }
    if (!this.burgemeester) return this.kiesBurgemeester('dag');
    this.ga('dag', {}, this.s.opties.praattijd);
  }
  eindeValk() {
    const f = this.s.fase, doel = f.keus[f.data.van]?.[0];
    if (doel) this.noteer('valkenier', `De valk van ${this.naam(f.data.van)} nam ${this.naam(doel)} mee.`);
    this.ga('valkuit', { na: f.data.na, van: f.data.van, doel: doel || null, weg: doel ? this.laatGaan([{ id: doel, oorzaak: 'valk' }]) : [] });
  }

  // ---------- dag ----------
  naarStemmen() {
    if (this.rustig) return this.nieuweNacht();
    this.ga('stem', {}, this.s.opties.stemtijd);
  }
  eindeStem() {
    const f = this.s.fase, tel = {};
    const levend = this.levend.map((p) => p.id), konden = f.data.uit || levend;
    // Stemmen is anoniem: vanaf hier bestaan alleen nog aantallen. Een stem van wie wakker bleef telt
    // niet mee, en in een herstemming is '-' blanco.
    for (const [van, [op]] of Object.entries(f.keus)) if (!this.isWakker(van) && !(f.data.uit && op === '-')) tel[op] = (tel[op] || 0) + 1;
    const max = Math.max(0, ...Object.values(tel));
    const top = Object.keys(tel).filter((k) => tel[k] === max);
    const { '-': niemand = 0, ...open } = tel, data = { tel: open, weg: [] };
    if (top.length === 1 && top[0] !== '-') {
      const p = this.speler(top[0]);
      data.weg = this.laatGaan([{ id: p.id, oorzaak: 'stem' }]);
      this.noteer('dorp', `Het dorp stuurde ${p.naam} weg.`);
    } else if (top.length > 1 && !f.data.uit) {
      const k = top.filter((x) => x !== '-');
      if (k.length > 1) data.herstem = k;
      data.gelijk = true;
    } else data.gelijk = top.length > 1;
    data.blijft = top[0] === '-' && niemand > 0;
    if (!data.herstem) this.briefje(levend, f.keus);
    this.boek().stem = { tel: open, konden, weg: data.weg[0]?.id || null, gingen: data.weg.map((d) => d.id) };
    this.ga('uitslag', data);
  }

  // ---------- einde ----------
  checkEinde() {
    const l = this.levend, wolven = l.filter((p) => p.rol === 'wolf').length, g = this.s.geliefden;
    if (!l.length) return this.eind('niemand', []), true;
    if (g && l.length === 2 && l.every((p) => g.includes(p.id)) && wolven === 1) return this.eind('geliefden', g), true;
    if (!wolven) return this.eind('dorp', this.s.spelers.filter((p) => p.rol !== 'wolf').map((p) => p.id)), true;
    // De wolven winnen pas in de meerderheid, of als er nog één tegen één over is.
    if (wolven * 2 > l.length || l.length === 2) return this.eind('wolven', this.metRol('wolf').map((p) => p.id)), true;
    return false;
  }
  eind(kant, winnaars) {
    this.s.winnaar = { kant, winnaars };
    this.s.valkWacht = [];
    // Beste speurneus: wie zonder gave het vaakst een wolf verdacht.
    let best = null;
    for (const p of this.s.spelers.filter((q) => q.rol !== 'wolf')) {
      const raak = (p.vermoedens || []).filter((x) => this.speler(x)?.rol === 'wolf').length;
      if (raak && (!best || raak > best.raak)) best = { id: p.id, raak };
    }
    this.ga('einde', { kant, winnaars, speurneus: best });
  }

  // ---------- wat elk scherm mag weten ----------
  // De tv krijgt nooit geheimen uit deze functie; de telefoon alleen de eigen.
  openbaar() {
    const s = this.s, f = s.fase, einde = f.naam === 'einde', nacht = ['lied', 'kies', 'brouw'].includes(f.naam);
    const data = nacht ? (f.naam === 'brouw' ? { buiten: f.data.buiten } : {}) : { ...f.data };
    return {
      ronde: s.ronde, rustig: this.rustig, burgemeester: this.burgemeester, raven: ['ochtend', 'verkiezing', 'gekozen', 'dag', 'stem', 'uitslag', 'valk', 'valkuit'].includes(f.naam) ? (s.kroniek || []).find((k) => k.ronde === s.ronde)?.raven || null : null, leider: this.leider, opties: s.opties, samenstelling: f.naam === 'lobby' ? this.samenstelling() : this.telling(),
      fase: { id: f.id, naam: f.naam, data, eind: f.eind, begin: f.begin },
      klaar: Object.keys(f.klaar || {}).filter((k) => f.klaar[k]),
      spelers: s.spelers.map((p) => ({
        id: p.id, naam: p.naam, kleur: p.kleur, plek: p.plek, leeft: p.leeft, online: p.online !== false, bot: p.bot,
        rol: einde || (!p.leeft && s.opties.toonRol) ? p.rol : null, oorzaak: p.weg?.oorzaak,
      })),
      winnaar: s.winnaar, log: einde ? s.log : null,
    };
  }
  telling() {
    const w = this.metRol('wolf').length, b = SPECIALS.filter((r) => this.inSpel(r));
    return { wolven: w, bijzonder: b, dorpelingen: this.metRol('dorpeling').length };
  }
  voorSpeler(id) {
    const p = this.speler(id), s = this.s, f = s.fase;
    const o = this.openbaar();
    if (!p) return { ...o, ik: null };
    const ik = { id, rol: p.rol, leeft: p.leeft, vraag: this.vraag(id), keus: f.keus?.[id] || null, klaar: !!f.klaar?.[id] };
    if (p.leeft && this.isWakker(id) && ['verkiezing', 'stem'].includes(f.naam)) ik.slaapt = true;
    if (p.rol === 'wolf') {
      ik.roedel = this.metRol('wolf').map((q) => q.id);
      if (f.naam === 'kies' && p.leeft) ik.roedelKeus = Object.fromEntries(this.levend.filter((q) => q.rol === 'wolf' && f.keus[q.id]?.wat === 'jacht').map((q) => [q.id, f.keus[q.id].wie]));
    }
    // Geliefden horen het pas als het lied voorbij is.
    if (s.geliefden?.includes(id)) ik.geliefde = s.geliefden.find((x) => x !== id);
    if (p.rol === 'speelman' && s.geliefden) ik.koppel = s.geliefden;
    if (p.rol === 'sterrenkijker') { ik.gezien = p.gezien || []; if (f.naam === 'brouw' && p.leeft) ik.ster = f.data.ster; }
    if (p.rol === 'kruidenmenger') { ik.drank = s.drank; if (f.naam === 'brouw' && p.leeft && !this.isWakker(id)) Object.assign(ik, { prooi: f.data.prooi, doel: f.data.prooi.length ? f.data.doel : null }); }
    if (p.rol === 'lantaarnwachter') ik.laatsteLicht = s.laatsteLicht;
    if (p.rol === 'slotenmaker') ik.laatsteSlot = s.laatsteSlot;
    if (this.isGeliefd(id)) ik.nest = s.nest;
    ik.notities = p.notities || [];
    return { ...o, ik };
  }
}

// ---------- computerspelers, voor de demo en om te testen ----------
export function botZet(spel, id, rng = Math.random) {
  const v = spel.vraag(id), f = spel.s.fase;
  if (!v || f.klaar[id]) return null;
  const kies = (a) => a[Math.floor(rng() * a.length)];
  if (v.soort === 'klaar') return { fase: f.id, klaar: true };
  if (v.soort === 'pad') {
    const m = { fase: f.id }, p = spel.speler(id), k = f.keus[id];
    // Een computerspeler weet het antwoord ongeveer zo vaak als een oplettend mens.
    if (k?.wat) return { ...m, antwoord: rng() < 0.75 ? f.data.quiz[id].goed : kies(v.quiz.opties.map((_, i) => i).filter((i) => i !== v.quiz.mis)) };
    if (!p.leeft) return { ...m, wat: 'bezoek', wie: kies(v.uit) };
    if (rng() < (p.rol === 'wolf' ? 0.06 : p.rol === 'dorpeling' ? 0.16 : 0.05)) return { ...m, wat: 'wakker' };
    if (v.prooi) {
      const maat = Object.entries(f.keus).find(([w, x]) => x.wat === 'jacht' && spel.speler(w).rol === 'wolf');
      if (maat && rng() < 0.4) return { ...m, wat: 'thuis' };
      return { ...m, wat: 'jacht', wie: maat ? maat[1].wie : v.prooi.includes('toren') && rng() < 0.12 ? 'toren' : kies(v.prooi.filter((x) => x !== 'toren')) };
    }
    m.wat = v.rol && rng() < 0.85 ? v.knoppen.at(-1) : rng() < 0.7 ? 'bezoek' : 'thuis';
    if (m.wat === 'licht') m.wie = kies(v.licht);
    if (m.wat === 'slot') m.wie = kies(v.slot);
    if (m.wat === 'toren') { const nieuw = v.uit.filter((x) => !(p.gezien || []).some((g) => g.wie === x)); m.wie = kies(nieuw.length ? nieuw : v.uit); }
    if (m.wat === 'bezoek') m.wie = kies(v.uit);
    return m;
  }
  if (v.geest) {
    // Een dode wolf stuurt zijn raaf naar een onschuldige.
    const p = spel.speler(id), V = verdenk(spel, id), kan = v.uit.filter((x) => p.rol !== 'wolf' || spel.speler(x).rol !== 'wolf');
    return { fase: f.id, keus: [(kan.length ? kan : v.uit).map((x) => ({ x, p: V[x] + rng() * 0.6 })).sort((a, b) => b.p - a.p)[0].x] };
  }
  if (v.soort === 'kies') {
    if (f.naam === 'stem') {
      // Stem op wie het meest verdacht is; wolven sparen elkaar.
      const p = spel.speler(id), V = verdenk(spel, id), wolf = p.rol === 'wolf';
      const kan = v.uit.filter((x) => !(wolf && spel.speler(x).rol === 'wolf') && x !== spel.s.geliefden?.find((g) => spel.isGeliefd(id) && g !== id));
      if (kan.length) {
        const druk = (x) => Object.values(f.keus).filter((k) => k[0] === x).length;
        const punt = kan.map((x) => ({ x, p: V[x] + druk(x) * 0.35 + rng() * 0.6 })).sort((a, b) => b.p - a.p);
        return { fase: f.id, keus: [punt[0].x] };
      }
    }
    const uit = v.uit.slice(), k = [];
    while (k.length < v.aantal && uit.length) k.push(uit.splice(Math.floor(rng() * uit.length), 1)[0]);
    return { fase: f.id, keus: k };
  }
  if (v.soort === 'brouw') {
    if (v.knoppen.includes('red') && rng() < 0.6) return { fase: f.id, knop: 'red', doel: kies(v.red) };
    if (v.knoppen.includes('gif') && rng() < 0.35) return { fase: f.id, knop: 'gif', doel: kies(v.uit) };
    return { fase: f.id, knop: 'niets' };
  }
  return null;
}
