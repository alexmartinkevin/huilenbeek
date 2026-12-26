// Spelregels, zonder scherm of netwerk. De hele toestand is gewone JSON, zodat
// de tv na een herstart verder kan waar hij was.
import { SPECIALS, KLEUREN, MIN_SPELERS, MAX_SPELERS, wolvenVoor, standaardRollen } from './roles.js';
import { KLUSSEN, KLUS_NODIG, verdenk } from './notities.js';

const SEC = 1000;
export const STANDAARD = {
  rollen: null, // null = automatisch op basis van het aantal spelers
  wolven: null,
  praattijd: 180, stemtijd: 45, nachttijd: 80,
  toonRol: true, voorlezen: false,
};
// Een nachtstap gaat pas door als het filmpje op tv uit is, zodat tempo niets
// verraadt. Zonder tv-seintje wachten we minstens zo lang.
const MIN_STAP = 50 * SEC;
const SCHOON = () => ({ vermoedens: [], weg: null, gezien: [], notities: [], klus: null, klusjes: 0, zeg: [] });

export class Spel {
  constructor({ rng = Math.random, now = Date.now, staat = null } = {}) {
    this.rng = rng;
    this.now = now;
    this.luisteraars = new Set();
    this.s = staat || {
      v: 0, spelers: [], opties: { ...STANDAARD }, ronde: 0,
      fase: { id: 1, naam: 'lobby', data: {} },
      geliefden: null, nest: null, laatsteLicht: null, drank: { red: true, gif: true }, flesjes: [], gezegd: [],
      log: [], winnaar: null,
    };
  }

  op(fn) { this.luisteraars.add(fn); return () => this.luisteraars.delete(fn); }
  meld() { this.s.v++; for (const f of this.luisteraars) f(this.s); }

  // ---------- hulpjes ----------
  speler(id) { return this.s.spelers.find((p) => p.id === id); }
  get levend() { return this.s.spelers.filter((p) => p.leeft); }
  get leider() { return (this.s.spelers.find((p) => !p.bot && p.online !== false) || this.s.spelers.find((p) => !p.bot) || this.s.spelers[0])?.id; }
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
    Object.assign(s, { ronde: 0, geliefden: null, nest: null, laatsteLicht: null, drank: { red: true, gif: true }, flesjes: [], gezegd: [], log: [], winnaar: null });
    this.ga('rollen', {}, 60);
    return { ok: true };
  }
  naarLobby() {
    const s = this.s;
    s.spelers = s.spelers.filter((p) => p.bot || p.online !== false);
    s.spelers.forEach((p) => Object.assign(p, { rol: null, leeft: true, ...SCHOON() }));
    Object.assign(s, { ronde: 0, geliefden: null, nest: null, flesjes: [], gezegd: [], log: [], winnaar: null });
    this.ga('lobby');
  }

  // ---------- wat een speler nu mag kiezen ----------
  // Iedereen krijgt in elke nachtstap een vraag van dezelfde vorm. Zo verraadt
  // tikken op je telefoon niets, en hoeft niemand zijn ogen dicht te doen.
  vraag(id) {
    const p = this.speler(id), f = this.s.fase;
    if (!p) return null;
    const allen = this.levend.map((q) => q.id);
    const zonderMij = allen.filter((q) => q !== id);
    if (f.naam === 'valk') return f.data.van === id ? { soort: 'kies', aantal: 1, uit: zonderMij, rol: 'valkenier' } : null;
    if (!p.leeft) return null;
    switch (f.naam) {
      case 'rollen': return { soort: 'klaar' };
      case 'lied':
        return { soort: 'kies', aantal: 2, uit: p.rol === 'speelman' ? allen : allen, rol: p.rol === 'speelman' ? 'speelman' : null };
      case 'kies':
        return this.padVraag(p, allen, zonderMij);
      case 'brouw':
        if (p.rol === 'kruidenmenger') {
          const d = this.s.drank, k = ['niets'];
          if (d.red && f.data.prooi) k.unshift('red');
          if (d.gif) k.splice(k.length - 1, 0, 'gif');
          return { soort: 'brouw', knoppen: k, uit: zonderMij, rol: p.rol };
        }
        return { soort: 'kies', aantal: 1, uit: zonderMij, rol: null };
      case 'dag': return { soort: 'klaar' };
      case 'stem': return { soort: 'kies', aantal: 1, uit: (f.data.uit || allen).filter((q) => q !== id), niemand: !f.data.uit, rol: null };
    }
    return null;
  }

  // Waar ga je vannacht heen? Iedereen heeft drie mogelijkheden; alleen de eerste
  // hangt van je rol af. Wolven kiezen daarnaast samen een prooi.
  padVraag(p, allen, zonderMij) {
    const v = { soort: 'pad', knoppen: ['klus', 'bezoek', 'thuis'], uit: zonderMij, rol: null, klus: KLUSSEN[p.klus] || null };
    if (p.rol === 'sterrenkijker') Object.assign(v, { knoppen: ['toren', 'bezoek', 'thuis'], rol: p.rol });
    if (p.rol === 'lantaarnwachter') Object.assign(v, { knoppen: ['licht', 'bezoek', 'thuis'], rol: p.rol, licht: allen.filter((q) => q !== this.s.laatsteLicht) });
    if (p.rol === 'wolf') Object.assign(v, { rol: 'wolf', prooi: allen.filter((q) => this.speler(q).rol !== 'wolf') });
    if (this.isGeliefd(p.id)) v.nest = this.s.geliefden;
    return v;
  }
  // Slaapt deze speler vannacht samen met een geliefde die ook nog leeft?
  isGeliefd(id) { const g = this.s.geliefden; return !!g?.includes(id) && g.every((x) => this.speler(x)?.leeft); }
  invoerPad(id, m, v) {
    const f = this.s.fase, k = { ...(f.keus[id] || {}) };
    if (m.nest) { if (!v.nest?.includes(m.nest)) return false; this.s.nest = m.nest; return true; }
    if (m.prooi) { if (!v.prooi?.includes(m.prooi)) return false; k.prooi = m.prooi; }
    if (m.wat) {
      const uit = { bezoek: v.uit, toren: v.uit, licht: v.licht }[m.wat];
      if (!v.knoppen.includes(m.wat) || (uit && !uit.includes(m.wie))) return false;
      k.wat = m.wat; k.wie = uit ? m.wie : null;
    }
    if (!m.prooi && !m.wat) return false;
    f.keus[id] = k; f.klaar[id] = !!k.wat && (!v.prooi || !!k.prooi);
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
      if (m.knop === 'gif' && !v.uit.includes(m.doel)) return false;
      f.keus[id] = m.knop === 'gif' ? ['gif', m.doel] : [m.knop];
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
    if (m.wat === 'verder' && f.eind && ['rollen', 'stem', 'valk'].includes(f.naam)) { f.eind = this.now(); return this.tik(); }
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
    const op = f.eind != null && t >= f.eind;
    switch (f.naam) {
      case 'rollen': if (iedereen || op) this.nieuweNacht(); break;
      case 'lied': if (op || (iedereen && (f.film || t >= f.begin + MIN_STAP))) this.eindeLied(); break;
      case 'kies': if (op || (iedereen && (f.film || t >= f.begin + MIN_STAP))) this.eindeKies(); break;
      case 'brouw': if (op || (iedereen && (f.film || t >= f.begin + MIN_STAP))) this.eindeBrouw(); break;
      case 'dag': if (iedereen || op) this.naarStemmen(); break;
      case 'stem': if (iedereen || op) this.eindeStem(); break;
      case 'valk': if (iedereen || op) this.eindeValk(); break;
    }
  }
  // De tv meldt dat een filmpje klaar is. `id` voorkomt dubbel doorgaan.
  gezien(id) {
    const f = this.s.fase;
    if (f.id !== id) return;
    if (['lied', 'kies', 'brouw'].includes(f.naam)) { f.film = true; return this.tik(); }
    if (f.naam === 'nacht') return this.ronde1OfKies();
    if (f.naam === 'ochtend' || f.naam === 'valkuit' || f.naam === 'uitslag') return this.naVertrek();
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
    // Hoe kleiner het dorp, hoe minder plekken, zodat je elkaar wel tegenkomt.
    const n = this.levend.length, plekken = ['toren', ...this.schud(['molen', 'kerk', 'brug', 'hut', 'linde'])].slice(0, Math.max(2, Math.min(6, Math.round(n / 3) + 1)));
    const klussen = KLUSSEN.map((k, i) => i).filter((i) => plekken.includes(KLUSSEN[i].plek));
    let beker = [];
    for (const p of this.schud(this.levend)) { if (!beker.length) beker = this.schud(klussen); p.klus = beker.pop(); }
    if (this.s.geliefden && !this.s.geliefden.includes(this.s.nest)) this.s.nest = this.s.geliefden[0];
    this.ga('kies', {}, this.s.opties.nachttijd);
  }
  eindeKies() {
    const s = this.s, f = s.fase, K = (p) => f.keus[p.id] || {};
    const wolven = this.levend.filter((p) => p.rol === 'wolf');
    const tel = {};
    for (const w of wolven) { const k = K(w).prooi; if (k) tel[k] = (tel[k] || 0) + 1; }
    const max = Math.max(0, ...Object.values(tel));
    const top = Object.keys(tel).filter((k) => tel[k] === max);
    const doel = top.length ? top[Math.floor(this.rng() * top.length)] : null;
    const jager = doel ? this.schud(wolven.filter((w) => K(w).prooi === doel))[0] : null;

    const lw = this.levend.find((p) => p.rol === 'lantaarnwachter');
    const licht = (lw && K(lw).wat === 'licht' && K(lw).wie) || null;
    s.laatsteLicht = licht;
    if (licht) this.noteer('lantaarnwachter', `${lw.naam} bewaakte ${licht === lw.id ? 'het eigen huis' : 'het huis van ' + this.naam(licht)}.`);

    // Wie bij een geliefde slaapt, laat het eigen huis leeg achter.
    const leeg = doel && this.isGeliefd(doel) && s.nest !== doel;
    const prooi = leeg ? null : doel;
    if (jager) this.noteer('wolf', `${jager.naam} sloop naar het huis van ${this.naam(doel)}${leeg ? ', maar daar was niemand' : ''}.`);

    const st = this.levend.find((p) => p.rol === 'sterrenkijker');
    let ster = null;
    if (st && K(st).wat === 'toren') {
      const wie = K(st).wie;
      ster = { van: st.id, wie, wolf: this.speler(wie).rol === 'wolf' };
      st.gezien = [...(st.gezien || []), { wie, wolf: ster.wolf }];
      this.noteer('sterrenkijker', `${st.naam} zag dat ${this.naam(wie)} ${ster.wolf ? 'een weerwolf is' : 'geen weerwolf is'}.`);
    }
    this.schrijfNotities({ jager, doel, leeg, licht, lw });
    this.ga('brouw', { prooi, licht, ster }, s.opties.nachttijd);
  }

  // Wie kwam wie tegen? Dit vult ieders notitieboekje voor de komende dag.
  schrijfNotities({ jager, doel, leeg, licht, lw }) {
    const s = this.s, f = s.fase, l = this.levend, wat = {}, wie = {}, plek = {};
    const schrijf = (id, k, o = {}) => this.speler(id).notities.push({ k, ronde: s.ronde, ...o });
    for (const p of l) {
      const k = f.keus[p.id] || {};
      wat[p.id] = k.wat || 'thuis'; wie[p.id] = k.wie;
      if (wat[p.id] === 'klus') plek[p.id] = KLUSSEN[p.klus].plek;
      if (wat[p.id] === 'toren') plek[p.id] = 'toren';
    }
    // Een jager die zegt thuis te zijn, is maar half zo vaak op tijd terug.
    const opTijd = this.rng() < 0.5;
    const binnen = (id) => wat[id] === 'thuis' && (id !== jager?.id || opTijd);
    const slaaptBij = (id) => (this.isGeliefd(id) ? s.nest : id);
    const inHuis = (h) => l.filter((p) => binnen(p.id) && slaaptBij(p.id) === h).map((p) => p.id);
    // Een glimp: de echte sluiper tussen twee anderen.
    const glimp = (id, kijker, huis) => this.schud([id, ...this.schud(l.map((p) => p.id).filter((x) => ![id, kijker, huis].includes(x))).slice(0, 2)]);
    const bezoekers = (h) => l.filter((p) => wat[p.id] === 'bezoek' && wie[p.id] === h).map((p) => p.id);
    const buiten = (h) => [...new Set([...bezoekers(h), licht === h ? lw.id : null, doel === h ? jager.id : null])].filter((x) => x && x !== h);

    for (const p of l) {
      const id = p.id, w = wat[id];
      if (w === 'thuis') schrijf(id, 'thuis', slaaptBij(id) !== id ? { nest: true, wie: slaaptBij(id) } : {});
      if (w === 'licht') schrijf(id, 'licht', { wie: wie[id], zelf: wie[id] === id });
      if (plek[id]) {
        schrijf(id, 'plek', { plek: plek[id] });
        const ook = this.schud(l.filter((q) => q.id !== id && plek[q.id] === plek[id]));
        ook.forEach((q) => schrijf(id, 'samen', { wie: q.id, plek: plek[id] }));
        // Niemand op de plek zelf? Dan kom je onderweg meestal wel iemand tegen.
        const ander = this.schud(l.filter((q) => q.id !== id && !binnen(q.id)))[0];
        if (!ook.length) schrijf(id, ...(ander && this.rng() < 0.75 ? ['onderweg', { wie: ander.id }] : ['alleen', { plek: plek[id] }]));
      }
      if (w === 'klus') this.klusKlaar(p, schrijf);
      if (w === 'bezoek') {
        const h = wie[id], in_ = inHuis(h);
        schrijf(id, 'bezoek', { wie: h });
        if (in_.length > 1) schrijf(id, 'stemmen', { wie: h });
        else schrijf(id, in_[0] === h ? 'open' : 'dicht', { wie: h });
        if (this.speler(h).rol === 'kruidenmenger' || s.flesjes?.includes(h)) schrijf(id, 'flesjes', { wie: h });
        if (licht === h && lw.id !== id) schrijf(id, 'vet', { wie: h });
      }
      if (w === 'bezoek' || (w === 'licht' && wie[id] !== id)) {
        // De wolf die zelf op bezoek is bij zijn prooi, ziet geen schim van zichzelf.
        const zien = this.schud(buiten(wie[id]).filter((x) => x !== id));
        // Wie jaagt, is het minst voorzichtig en valt dus eerder op dan een gewone bezoeker.
        const x = zien.includes(jager?.id) && this.rng() < 0.7 ? jager.id : zien.find((y) => y !== jager?.id);
        if (x && !(p.rol === 'wolf' && x === jager?.id)) schrijf(id, 'schim', { bij: wie[id], wie: glimp(x, id, wie[id]) });
      }
      const h = slaaptBij(id);
      if (h === id || binnen(id)) for (const b of bezoekers(h)) if (b !== id) schrijf(id, binnen(id) ? 'klop' : 'gemist', { wie: b });
      if (licht === id && lw.id !== id) schrijf(id, 'eigenvet');
    }
    if (leeg) schrijf(doel, 'kras');
    if (jager) {
      schrijf(jager.id, 'jacht', { wie: doel, hoe: leeg ? 'leeg' : licht === doel ? 'licht' : 'raak' });
      for (const b of buiten(doel)) if (b !== jager.id && this.speler(b).rol !== 'wolf') schrijf(jager.id, 'betrapt', { wie: b });
    }
    for (const p of l) this.bedenkPraat(p, { doel, jager });
  }
  klusKlaar(p, schrijf) {
    p.klusjes = (p.klusjes || 0) + 1;
    if (KLUSSEN[p.klus].flesjes && !this.s.flesjes?.includes(p.id)) this.s.flesjes = [...(this.s.flesjes || []), p.id];
    if (p.klusjes % KLUS_NODIG) return schrijf(p.id, 'klus', { nog: KLUS_NODIG - (p.klusjes % KLUS_NODIG) });
    const wolf = p.rol === 'wolf', anderen = this.levend.filter((q) => q.id !== p.id), n = Math.max(2, Math.min(3, Math.ceil(anderen.length / 2)));
    const wolven = this.schud(anderen.filter((q) => q.rol === 'wolf')), rest = this.schud(anderen.filter((q) => q.rol !== 'wolf'));
    // Een wolf krijgt geen tip, maar een smoes die er precies zo uitziet.
    const groep = wolf ? rest.slice(0, n) : [wolven[0], ...this.schud([...wolven.slice(1), ...rest]).slice(0, n - 1)];
    schrijf(p.id, wolf ? 'smoes' : 'tip', { wie: this.schud(groep.filter(Boolean)).map((q) => q.id) });
  }
  // Wat een computerspeler hierover bij het vuur zou zeggen. Wolven liegen.
  bedenkPraat(p, { doel, jager }) {
    const s = this.s, van = p.notities.filter((n) => n.ronde === s.ronde), wolf = p.rol === 'wolf', maat = (x) => this.speler(x)?.rol === 'wolf';
    let z = van.filter((n) => ['samen', 'onderweg', 'open', 'dicht', 'schim', 'tip', 'klop', 'stemmen'].includes(n.k));
    if (wolf) {
      z = z.filter((n) => n.k !== 'schim' && !(n.k === 'dicht' && maat(n.wie)));
      const smoes = van.find((n) => n.k === 'smoes');
      if (smoes) z.unshift({ ...smoes, k: 'tip' });
      else if (doel && this.rng() < 0.35) z.unshift({ k: 'schim', ronde: s.ronde, bij: doel, wie: this.schud(this.levend.filter((q) => q.id !== doel && !maat(q.id))).slice(0, 3).map((q) => q.id) });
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
    const s = this.s, f = s.fase, { prooi, licht } = f.data;
    const km = this.levend.find((p) => p.rol === 'kruidenmenger');
    const k = km && f.keus[km.id];
    for (const p of this.levend) if (p.rol !== 'kruidenmenger' && f.keus[p.id]) p.vermoedens.push(f.keus[p.id][0]);
    let red = false, gif = null;
    if (k?.[0] === 'red') { red = true; s.drank.red = false; s.flesjes = [...(s.flesjes || []), prooi]; this.speler(prooi).notities.push({ k: 'eigenfles', ronde: s.ronde }); this.noteer('kruidenmenger', `${km.naam} redde ${this.naam(prooi)}.`); }
    if (k?.[0] === 'gif') { gif = k[1]; s.drank.gif = false; this.noteer('kruidenmenger', `${km.naam} vergiftigde ${this.naam(gif)}.`); }
    const weg = [];
    if (prooi && !red && prooi !== licht) weg.push({ id: prooi, oorzaak: 'wolf' });
    if (gif && !weg.some((d) => d.id === gif)) weg.push({ id: gif, oorzaak: 'gif' });
    this.ga('ochtend', { weg: this.laatGaan(weg) });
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
    if (f.naam === 'uitslag' && f.data.narWint) return this.eind('nar', [f.data.weg[0].id]);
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
    this.ga('dag', {}, this.s.opties.praattijd);
  }
  eindeValk() {
    const f = this.s.fase, doel = f.keus[f.data.van]?.[0];
    if (doel) this.noteer('valkenier', `De valk van ${this.naam(f.data.van)} nam ${this.naam(doel)} mee.`);
    this.ga('valkuit', { na: f.data.na, van: f.data.van, doel: doel || null, weg: doel ? this.laatGaan([{ id: doel, oorzaak: 'valk' }]) : [] });
  }

  // ---------- dag ----------
  naarStemmen() { this.ga('stem', {}, this.s.opties.stemtijd); }
  eindeStem() {
    const f = this.s.fase, tel = {};
    const stemmen = Object.entries(f.keus).map(([van, k]) => ({ van, op: k[0] }));
    for (const s of stemmen) tel[s.op] = (tel[s.op] || 0) + 1;
    const max = Math.max(0, ...Object.values(tel));
    const top = Object.keys(tel).filter((k) => tel[k] === max);
    const data = { stemmen, tel, weg: [] };
    if (top.length === 1 && top[0] !== '-') {
      const p = this.speler(top[0]);
      data.weg = this.laatGaan([{ id: p.id, oorzaak: 'stem' }]);
      data.narWint = p.rol === 'nar';
      if (data.narWint) data.weg[0].rol = 'nar';
      this.noteer('dorp', `Het dorp stuurde ${p.naam} weg.`);
    } else if (top.length > 1 && !f.data.uit) {
      const k = top.filter((x) => x !== '-');
      if (k.length > 1) data.herstem = k;
      data.gelijk = true;
    } else data.gelijk = top.length > 1;
    this.ga('uitslag', data);
  }

  // ---------- einde ----------
  checkEinde() {
    const l = this.levend, wolven = l.filter((p) => p.rol === 'wolf').length, g = this.s.geliefden;
    if (!l.length) return this.eind('niemand', []), true;
    if (g && l.length === 2 && l.every((p) => g.includes(p.id)) && wolven === 1) return this.eind('geliefden', g), true;
    if (!wolven) return this.eind('dorp', this.s.spelers.filter((p) => !['wolf', 'nar'].includes(p.rol)).map((p) => p.id)), true;
    if (wolven >= l.length - wolven) return this.eind('wolven', this.metRol('wolf').map((p) => p.id)), true;
    return false;
  }
  eind(kant, winnaars) {
    this.s.winnaar = { kant, winnaars };
    this.s.valkWacht = [];
    // Beste speurneus: wie zonder gave het vaakst een wolf verdacht.
    let best = null;
    for (const p of this.s.spelers) {
      const raak = (p.vermoedens || []).filter((x) => this.speler(x)?.rol === 'wolf').length;
      if (raak && (!best || raak > best.raak)) best = { id: p.id, raak };
    }
    this.ga('einde', { kant, winnaars, speurneus: best });
  }

  // ---------- wat elk scherm mag weten ----------
  // De tv krijgt nooit geheimen uit deze functie; de telefoon alleen de eigen.
  openbaar() {
    const s = this.s, f = s.fase, einde = f.naam === 'einde', nacht = ['lied', 'kies', 'brouw'].includes(f.naam);
    const data = nacht ? {} : { ...f.data };
    return {
      ronde: s.ronde, leider: this.leider, opties: s.opties, samenstelling: f.naam === 'lobby' ? this.samenstelling() : this.telling(),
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
    if (p.rol === 'wolf') {
      ik.roedel = this.metRol('wolf').map((q) => q.id);
      if (f.naam === 'kies') ik.roedelKeus = Object.fromEntries(this.levend.filter((q) => q.rol === 'wolf' && f.keus[q.id]?.prooi).map((q) => [q.id, f.keus[q.id].prooi]));
    }
    // Geliefden horen het pas als het lied voorbij is.
    if (s.geliefden?.includes(id)) ik.geliefde = s.geliefden.find((x) => x !== id);
    if (p.rol === 'speelman' && s.geliefden) ik.koppel = s.geliefden;
    if (p.rol === 'sterrenkijker') { ik.gezien = p.gezien || []; if (f.naam === 'brouw' && p.leeft) ik.ster = f.data.ster; }
    if (p.rol === 'kruidenmenger') { ik.drank = s.drank; if (f.naam === 'brouw' && p.leeft) ik.prooi = f.data.prooi; }
    if (p.rol === 'lantaarnwachter') ik.laatsteLicht = s.laatsteLicht;
    if (this.isGeliefd(id)) ik.nest = s.nest;
    ik.notities = p.notities || [];
    // Wie weg is, mag meekijken.
    if (!p.leeft && f.naam !== 'einde') ik.alles = Object.fromEntries(s.spelers.map((q) => [q.id, q.rol]));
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
    const m = { fase: f.id }, r = rng(), wat = v.rol === 'sterrenkijker' || v.rol === 'lantaarnwachter' ? (r < 0.9 ? v.knoppen[0] : 'thuis') : r < 0.45 ? 'klus' : r < 0.8 ? 'bezoek' : 'thuis';
    if (v.prooi) { const al = Object.entries(f.keus).find(([w, k]) => k.prooi && spel.speler(w).rol === 'wolf'); m.prooi = al ? al[1].prooi : kies(v.prooi); }
    m.wat = wat;
    if (wat === 'licht') m.wie = kies(v.licht);
    if (wat === 'toren') { const nieuw = v.uit.filter((x) => !(spel.speler(id).gezien || []).some((g) => g.wie === x)); m.wie = kies(nieuw.length ? nieuw : v.uit); }
    if (wat === 'bezoek') m.wie = kies(v.uit);
    return m;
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
    if (v.knoppen.includes('red') && rng() < 0.6) return { fase: f.id, knop: 'red' };
    if (v.knoppen.includes('gif') && rng() < 0.35) return { fase: f.id, knop: 'gif', doel: kies(v.uit) };
    return { fase: f.id, knop: 'niets' };
  }
  return null;
}
