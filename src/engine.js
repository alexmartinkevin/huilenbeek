// Spelregels, zonder scherm of netwerk. De hele toestand is gewone JSON, zodat
// de tv na een herstart verder kan waar hij was.
import { SPECIALS, KLEUREN, MIN_SPELERS, MAX_SPELERS, wolvenVoor, standaardRollen } from './roles.js';

const SEC = 1000;
export const STANDAARD = {
  rollen: null, // null = automatisch op basis van het aantal spelers
  wolven: null,
  praattijd: 180, stemtijd: 45, nachttijd: 60,
  toonRol: true, voorlezen: false,
};
// Een nachtstap gaat pas door als het filmpje op tv uit is, zodat tempo niets
// verraadt. Zonder tv-seintje wachten we minstens zo lang.
const MIN_STAP = 42 * SEC;

export class Spel {
  constructor({ rng = Math.random, now = Date.now, staat = null } = {}) {
    this.rng = rng;
    this.now = now;
    this.luisteraars = new Set();
    this.s = staat || {
      v: 0, spelers: [], opties: { ...STANDAARD }, ronde: 0,
      fase: { id: 1, naam: 'lobby', data: {} },
      geliefden: null, laatsteLicht: null, drank: { red: true, gif: true },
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
    s.spelers.push({ id, naam: this.uniek(naam, id), bot, plek, kleur: KLEUREN[plek], leeft: true, online: true, rol: null, vermoedens: [] });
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
    s.spelers.forEach((p, i) => Object.assign(p, { rol: beker[i], leeft: true, vermoedens: [], weg: null, gezien: [] }));
    Object.assign(s, { ronde: 0, geliefden: null, laatsteLicht: null, drank: { red: true, gif: true }, log: [], winnaar: null });
    this.ga('rollen', {}, 60);
    return { ok: true };
  }
  naarLobby() {
    const s = this.s;
    s.spelers = s.spelers.filter((p) => p.bot || p.online !== false);
    s.spelers.forEach((p) => Object.assign(p, { rol: null, leeft: true, vermoedens: [], weg: null, gezien: [] }));
    Object.assign(s, { ronde: 0, geliefden: null, log: [], winnaar: null });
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
        if (p.rol === 'wolf') return { soort: 'kies', aantal: 1, uit: allen.filter((q) => this.speler(q).rol !== 'wolf'), rol: 'wolf' };
        if (p.rol === 'sterrenkijker') return { soort: 'kies', aantal: 1, uit: zonderMij, rol: p.rol };
        if (p.rol === 'lantaarnwachter') return { soort: 'kies', aantal: 1, uit: allen.filter((q) => q !== this.s.laatsteLicht), rol: p.rol };
        return { soort: 'kies', aantal: 1, uit: zonderMij, rol: null };
      case 'brouw':
        if (p.rol === 'kruidenmenger') {
          const d = this.s.drank, k = ['niets'];
          if (d.red && f.data.prooi) k.unshift('red');
          if (d.gif) k.splice(k.length - 1, 0, 'gif');
          return { soort: 'brouw', knoppen: k, uit: zonderMij, rol: p.rol };
        }
        return { soort: 'droom', knoppen: ['a', 'b', 'c'], rol: null };
      case 'dag': return { soort: 'klaar' };
      case 'stem': return { soort: 'kies', aantal: 1, uit: (f.data.uit || allen).filter((q) => q !== id), niemand: !f.data.uit, rol: null };
    }
    return null;
  }

  // ---------- invoer ----------
  invoer(id, m) {
    const f = this.s.fase, v = this.vraag(id);
    if (!v || m.fase !== f.id) return false;
    if (v.soort === 'klaar') f.klaar[id] = m.klaar !== false;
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
    } else if (v.soort === 'droom') {
      if (!v.knoppen.includes(m.knop)) return false;
      f.keus[id] = [m.knop];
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
    else this.ga('kies', {}, this.s.opties.nachttijd);
  }
  eindeLied() {
    const f = this.s.fase, sm = this.metRol('speelman')[0];
    const k = f.keus[sm.id];
    if (k) {
      this.s.geliefden = k;
      this.noteer('speelman', `${sm.naam} liet ${this.naam(k[0])} en ${this.naam(k[1])} verliefd worden.`);
    }
    this.ga('kies', {}, this.s.opties.nachttijd);
  }
  eindeKies() {
    const s = this.s, f = s.fase, wolven = this.levend.filter((p) => p.rol === 'wolf');
    const tel = {};
    for (const w of wolven) { const k = f.keus[w.id]?.[0]; if (k) tel[k] = (tel[k] || 0) + 1; }
    const max = Math.max(0, ...Object.values(tel));
    const top = Object.keys(tel).filter((k) => tel[k] === max);
    const prooi = top.length ? top[Math.floor(this.rng() * top.length)] : null;

    const lw = this.levend.find((p) => p.rol === 'lantaarnwachter');
    const licht = (lw && f.keus[lw.id]?.[0]) || null;
    s.laatsteLicht = licht;
    if (licht) this.noteer('lantaarnwachter', `${lw.naam} bewaakte ${licht === lw.id ? 'het eigen huis' : 'het huis van ' + this.naam(licht)}.`);
    if (prooi) this.noteer('wolf', `De wolven kozen ${this.naam(prooi)}.`);

    const st = this.levend.find((p) => p.rol === 'sterrenkijker');
    let ster = null;
    if (st && f.keus[st.id]) {
      const wie = f.keus[st.id][0];
      ster = { van: st.id, wie, wolf: this.speler(wie).rol === 'wolf' };
      st.gezien = [...(st.gezien || []), { wie, wolf: ster.wolf }];
      this.noteer('sterrenkijker', `${st.naam} zag dat ${this.naam(wie)} ${ster.wolf ? 'een weerwolf is' : 'geen weerwolf is'}.`);
    }
    for (const p of this.levend) {
      if (!['wolf', 'sterrenkijker', 'lantaarnwachter'].includes(p.rol) && f.keus[p.id]) p.vermoedens.push(f.keus[p.id][0]);
    }
    this.ga('brouw', { prooi, licht, ster }, s.opties.nachttijd);
  }
  eindeBrouw() {
    const s = this.s, f = s.fase, { prooi, licht } = f.data;
    const km = this.levend.find((p) => p.rol === 'kruidenmenger');
    const k = km && f.keus[km.id];
    let red = false, gif = null;
    if (k?.[0] === 'red') { red = true; s.drank.red = false; this.noteer('kruidenmenger', `${km.naam} redde ${this.naam(prooi)}.`); }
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
      if (f.naam === 'kies') ik.roedelKeus = Object.fromEntries(this.levend.filter((q) => q.rol === 'wolf' && f.keus[q.id]).map((q) => [q.id, f.keus[q.id][0]]));
    }
    // Geliefden horen het pas als het lied voorbij is.
    if (s.geliefden?.includes(id)) ik.geliefde = s.geliefden.find((x) => x !== id);
    if (p.rol === 'speelman' && s.geliefden) ik.koppel = s.geliefden;
    if (p.rol === 'sterrenkijker') { ik.gezien = p.gezien || []; if (f.naam === 'brouw' && p.leeft) ik.ster = f.data.ster; }
    if (p.rol === 'kruidenmenger') { ik.drank = s.drank; if (f.naam === 'brouw' && p.leeft) ik.prooi = f.data.prooi; }
    if (p.rol === 'lantaarnwachter') ik.laatsteLicht = s.laatsteLicht;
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
  if (v.soort === 'kies') {
    if (v.rol === 'wolf') {
      const al = Object.entries(f.keus).find(([w]) => spel.speler(w).rol === 'wolf');
      if (al) return { fase: f.id, keus: al[1] };
    }
    if (f.naam === 'stem') {
      const p = spel.speler(id);
      const wolf = (p.gezien || []).find((g) => g.wolf && v.uit.includes(g.wie));
      if (wolf) return { fase: f.id, keus: [wolf.wie] };
      // Meelopers: kuddegedrag maakt de stemming levendiger.
      const al = Object.values(f.keus).map((k) => k[0]).filter((x) => v.uit.includes(x) && !(p.rol === 'wolf' && spel.speler(x).rol === 'wolf'));
      if (al.length && rng() < 0.65) return { fase: f.id, keus: [kies(al)] };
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
  return { fase: f.id, knop: kies(v.knoppen) };
}
