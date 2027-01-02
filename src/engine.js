// Spelregels, zonder scherm of netwerk. De hele toestand is gewone JSON, zodat
// de tv na een herstart verder kan waar hij was.
import { ROLES, SPECIALS, KLEUREN, DENKTIJDEN, PRAATTIJDEN, MIN_SPELERS, MAX_SPELERS, wolvenVoor, standaardRollen } from './roles.js';
import { verdenk } from './notities.js';

const SEC = 1000, opsom = (l) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} en ${l.at(-1)}`);
// Raven van geesten: 'geen', 'alle' (elke geest stuurt er één) of 'een' (nooit meer dan één op hetzelfde dak).
export const RAVEN = ['geen', 'alle', 'een'];
// Op bezoek gaan: 'elke' nacht, of 'een' keer per spel.
export const BEZOEK = ['elke', 'een'];
export const STANDAARD = {
  raven: 'alle',
  bezoek: 'elke',
  rollen: null, // null = automatisch op basis van het aantal spelers
  wolven: null,
  praattijd: 180,
  denktijd: 60, // voor elke keuze en elk kijkmoment op de telefoon, dus alles behalve het praten
  uitleg: false, // eerst een uitlegfilmpje op de tv, voor wie het spel nog niet kent
  rolfilm: false, // eerst een filmpje over alle rollen
  toonRol: true, voorlezen: true,
  testen: false, // de spelleider deelt zelf rollen uit; iedereen ziet dat dit een testpotje is
};
const SCHOON = () => ({ weg: null, notities: [], zeg: [], verstopt: false, bezocht: false });
// Wie in een stap niets te kiezen heeft, krijgt een willekeurige tikopdracht zonder gevolgen.
export const TIK = ['maan', 'ster', 'boom', 'huis'];
// Alles wat bij één potje hoort en bij een nieuw potje weer leeg begint.
const BEGIN = () => ({ ronde: 0, geliefden: null, stelAangevallen: 0, beschermd: [], opslot: [], drank: { red: true, gif: true }, kroniek: [], waar: {}, gezegd: [], wakker: [], moe: [], stembus: null, dossier: [], burgemeester: null, log: [], winnaar: null });

export class Spel {
  constructor({ rng = Math.random, now = Date.now, staat = null } = {}) {
    this.rng = rng;
    this.now = now;
    this.luisteraars = new Set();
    // Een potje van vóór een update mist soms nog iets.
    if (staat) { staat.opties = { ...STANDAARD, ...staat.opties }; for (const p of staat.spelers) p.fig ??= p.plek; }
    this.s = staat || {
      v: 0, spelers: [], opties: { ...STANDAARD },
      fase: { id: 1, naam: 'lobby', data: {} }, ...BEGIN(),
    };
  }

  op(fn) { this.luisteraars.add(fn); return () => this.luisteraars.delete(fn); }
  meld() { this.s.v++; for (const f of this.luisteraars) f(this.s); }

  // ---------- hulpjes ----------
  speler(id) { return this.s.spelers.find((p) => p.id === id); }
  get levend() { return this.s.spelers.filter((p) => p.leeft); }
  get leider() { return (this.s.spelers.find((p) => !p.bot && p.online !== false) || this.s.spelers.find((p) => !p.bot) || this.s.spelers[0])?.id; }
  get geesten() { return this.s.spelers.filter((p) => !p.leeft); }
  // Wie zich vannacht verstopte.
  isWakker(id) { return this.s.wakker.includes(id); }
  // Wie zich verstopte of op bezoek ging, is de dag erna te moe om te stemmen. Dit hoort niemand.
  isMoe(id) { return this.isWakker(id) || !!this.s.moe?.includes(id); }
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
  // Wie heeft dit poppetje? Elk poppetje woont maar één keer in het dorp.
  vanFig(fig) { return this.s.spelers.find((p) => p.fig === fig); }
  vrijFig() { let i = 0; while (this.vanFig(i)) i++; return i; }
  // Geeft een speler dit poppetje. Een computerspeler maakt plaats voor een mens.
  zetFig(p, fig) {
    const ander = this.vanFig(fig); if (ander === p) return true; if (ander && !ander.bot) return false;
    const oud = p.fig; p.fig = fig; p.kleur = KLEUREN[fig];
    if (ander) { ander.fig = -1; ander.fig = oud ?? this.vrijFig(); ander.kleur = KLEUREN[ander.fig]; }
    return true;
  }
  meedoen({ id, naam, fig = null, bot = false }) {
    const s = this.s, bezetFig = { fout: 'Dat karakter is net door een ander gekozen. Kies een ander.' };
    let p = this.speler(id);
    if (!Number.isInteger(fig) || !KLEUREN[fig]) fig = null;
    naam = String(naam || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (p) {
      p.online = true;
      if (naam && s.fase.naam === 'lobby') p.naam = this.uniek(naam, id);
      const mis = s.fase.naam === 'lobby' && fig != null && !this.zetFig(p, fig);
      this.meld();
      return mis ? bezetFig : { ok: true };
    }
    if (s.fase.naam !== 'lobby') return { fout: 'Het spel is al begonnen. Je kunt bij het volgende potje meedoen.' };
    if (s.spelers.length >= MAX_SPELERS) return { fout: 'Het dorp zit vol (16 spelers).' };
    if (!naam) return { fout: 'Vul een naam in.' };
    if (fig != null && this.vanFig(fig) && !this.vanFig(fig).bot) return bezetFig;
    const bezet = new Set(s.spelers.map((q) => q.plek));
    let plek = 0; while (bezet.has(plek)) plek++;
    p = { id, naam: this.uniek(naam, id), bot, plek, leeft: true, online: true, rol: null, ...SCHOON() };
    fig ??= this.vrijFig(); s.spelers.push(p); this.zetFig(p, fig);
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
    if ('rollen' in o) {
      q.rollen = o.rollen ? SPECIALS.filter((r) => o.rollen.includes(r)) : null;
      // Zet je een rol uit, dan vervalt ook de keuze voor wie die rol zou krijgen.
      if (q.rollen) for (const p of this.s.spelers) if (SPECIALS.includes(p.wens) && !q.rollen.includes(p.wens)) p.wens = null;
    }
    if ('wolven' in o) q.wolven = o.wolven ? Math.max(1, Math.min(6, o.wolven | 0)) : null;
    if (RAVEN.includes(o.raven)) q.raven = o.raven;
    if (BEZOEK.includes(o.bezoek)) q.bezoek = o.bezoek;
    if (PRAATTIJDEN.includes(o.praattijd)) q.praattijd = o.praattijd;
    if (DENKTIJDEN.includes(o.denktijd)) q.denktijd = o.denktijd;
    if (typeof o.uitleg === 'boolean') q.uitleg = o.uitleg;
    if (typeof o.rolfilm === 'boolean') q.rolfilm = o.rolfilm;
    if (typeof o.toonRol === 'boolean') q.toonRol = o.toonRol;
    if (typeof o.voorlezen === 'boolean') q.voorlezen = o.voorlezen;
    if (typeof o.testen === 'boolean') { q.testen = o.testen; if (!o.testen) for (const p of this.s.spelers) p.wens = null; }
    this.meld();
  }
  // Voor een testpotje: deze speler krijgt straks deze rol. null = het lot beslist.
  // Van elke bijzondere rol is er maar één, dus die verhuist naar wie hem het laatst kreeg.
  zetWens(id, rol) {
    const p = this.speler(id);
    if (!p || this.s.fase.naam !== 'lobby' || !this.s.opties.testen) return;
    if (rol && !Object.hasOwn(ROLES, rol)) return;
    if (SPECIALS.includes(rol)) for (const q of this.s.spelers) if (q.wens === rol) q.wens = null;
    p.wens = rol || null;
    this.meld();
  }
  // Welke rollen er straks in de beker gaan. Dit is openbaar.
  samenstelling() {
    const b = this.beker(), tel = (r) => b.alles.filter((x) => x === r).length;
    return { wolven: tel('wolf'), bijzonder: SPECIALS.filter((r) => tel(r)), dorpelingen: tel('dorpeling') };
  }
  // `alles` zijn alle rollen van dit potje, `rest` is wat het lot nog verdeelt.
  beker() {
    const { wolven, bijzonder, dorpelingen } = this.gewoneBeker();
    const rest = [...Array(wolven).fill('wolf'), ...bijzonder, ...Array(dorpelingen).fill('dorpeling')];
    const gekozen = this.s.opties.testen ? this.s.spelers.map((p) => p.wens).filter(Boolean) : [];
    // Eerst alles eruit wat er al in zit, daarna pas maken de extra rollen plaats.
    const extra = gekozen.filter((r) => { const i = rest.indexOf(r); if (i < 0) return true; rest.splice(i, 1); return false; });
    for (const _ of extra) {
      const i = rest.lastIndexOf('dorpeling'), j = rest.findLastIndex((r) => r !== 'wolf');
      rest.splice(i >= 0 ? i : j >= 0 ? j : rest.length - 1, 1);
    }
    return { alles: [...gekozen, ...rest], rest };
  }
  gewoneBeker() {
    const n = this.s.spelers.length, o = this.s.opties;
    const wolven = Math.max(1, Math.min(o.wolven ?? wolvenVoor(n), Math.max(1, Math.floor((n - 1) / 2))));
    const bijzonder = (o.rollen ?? standaardRollen(n)).slice(0, Math.max(0, n - wolven));
    return { wolven, bijzonder, dorpelingen: Math.max(0, n - wolven - bijzonder.length) };
  }
  start() {
    const s = this.s;
    if (s.fase.naam !== 'lobby') return { fout: 'Het spel loopt al.' };
    if (s.spelers.length < MIN_SPELERS) return { fout: `Je hebt minstens ${MIN_SPELERS} spelers nodig.` };
    const { alles } = this.beker(), wolven = alles.filter((r) => r === 'wolf').length;
    if (!wolven) return { fout: 'Er is nog geen weerwolf. Geef iemand die rol.' };
    if (wolven * 2 >= alles.length) return { fout: 'Er zijn te veel weerwolven. Het moeten er minder zijn dan de rest.' };
    this.volgendeFilm();
    return { ok: true };
  }
  // Eerst de filmpjes die de spelleider aanzette, daarna worden de rollen verdeeld. Elk filmpje speelt
  // maar één keer: het potje erna begint gewoon.
  volgendeFilm() {
    const o = this.s.opties, deel = o.uitleg ? 'spel' : o.rolfilm ? 'rollen' : null;
    // Na de filmpjes tikt iedereen eerst dat het mag beginnen.
    if (!deel) return this.s.fase.naam === 'uitleg' ? this.ga('gereed', { voor: 'start' }) : this.deel();
    o[deel === 'spel' ? 'uitleg' : 'rolfilm'] = false; this.ga('uitleg', { deel });
  }
  deel() {
    const s = this.s, beker = this.schud(this.beker().rest);
    s.spelers.forEach((p) => Object.assign(p, { rol: (s.opties.testen && p.wens) || beker.pop(), leeft: true, ...SCHOON() }));
    Object.assign(s, BEGIN());
    this.ga('rollen', {}, s.opties.denktijd);
  }
  naarLobby() {
    const s = this.s;
    s.spelers = s.spelers.filter((p) => p.bot || p.online !== false);
    s.spelers.forEach((p) => Object.assign(p, { rol: null, leeft: true, ...SCHOON() }));
    Object.assign(s, BEGIN());
    this.ga('lobby');
  }
  // Alles afsluiten: iedereen gaat weg en het dorp begint leeg. De code blijft gelijk, dus telefoons kunnen meteen weer meedoen.
  leegmaken() { this.s.spelers = []; this.naarLobby(); }

  // ---------- wat een speler nu mag kiezen ----------
  // Wie in een nachtstap niets te kiezen heeft, krijgt een tikopdracht. Zo tikt iedereen
  // evenveel, en hoeft niemand zijn ogen dicht te doen.
  vraag(id) {
    const p = this.speler(id), f = this.s.fase;
    if (!p) return null;
    const allen = this.levend.map((q) => q.id);
    const zonderMij = allen.filter((q) => q !== id);
    // Alleen de oude burgemeester kiest een opvolger, ook al is die zelf dood of weggestuurd.
    if (f.naam === 'opvolger') return f.data.oud === id ? { soort: 'kies', aantal: 1, uit: zonderMij, rol: null } : null;
    if (!p.leeft) return this.geestVraag(p, allen);
    const tik = () => ({ soort: 'tik', ...f.data.tik[id] });
    switch (f.naam) {
      case 'rollen': return { soort: 'klaar' };
      case 'verkiezing': return { soort: 'kies', aantal: 1, uit: zonderMij, rol: null };
      // De liefdesmaker kiest een koppel. De anderen vullen in op wie ze hopen: dat doet niets, maar zo valt niemand op.
      case 'koppel': return { soort: 'kies', aantal: 2, uit: allen, rol: p.rol === 'speelman' ? 'speelman' : null, hoop: p.rol !== 'speelman' };
      case 'kies': return this.padVraag(p, allen, zonderMij);
      case 'brouw':
        if (p.rol === 'kruidenmenger' && !this.isWakker(id)) {
          const d = this.s.drank, k = ['niets'];
          if (d.gif) k.unshift('gif');
          if (d.red && f.data.prooi.length) k.unshift('red'); // helpt alleen tegen een wolvenbeet
          if (k.length > 1) return { soort: 'brouw', knoppen: k, uit: zonderMij, red: f.data.prooi, rol: p.rol };
        }
        // Alle anderen krijgen een tikopdracht. Zo valt niet op wie er iets te brouwen heeft.
        return tik();
      case 'dag': case 'gereed': case 'hart': return { soort: 'klaar' };
      case 'brief': return this.burgemeester === id ? { soort: 'klaar' } : null;
      case 'stem': return { soort: 'kies', aantal: 1, uit: zonderMij, niemand: true, rol: null };
    }
    return null;
  }

  // Wie dood is, speelt als geest verder: 's nachts op bezoek in het huis van een levende
  // speler, en daarna een raaf naar wie je verdenkt. Raven naar een wolf tellen voor de slimste geest. Overdag stemt een geest mee, maar die stem telt
  // alleen voor de beste speurneus.
  geestVraag(p, allen) {
    const f = this.s.fase;
    if (f.naam === 'kies') return this.padVraag(p, allen, allen);
    if (['brouw', 'stem'].includes(f.naam)) return { soort: 'kies', aantal: 1, uit: allen, niemand: f.naam === 'stem', geest: true, rol: null }; // een raaf overslaan kan niet
    return null;
  }
  // Deel 1 van de nacht. Iedereen kiest tegelijk wat hij gaat doen en tikt daarna op Klaar.
  // Tot die tik mag je nog wisselen. Huizen van doden zijn dicht: die staan er nooit tussen.
  padVraag(p, allen, zonderMij) {
    const s = this.s, v = { soort: 'pad', uit: zonderMij, rol: null, knoppen: ['thuis'] };
    if (!p.leeft) { v.knoppen.push('bezoek'); v.uit = [...allen, ...(this.kanToren() ? ['toren'] : [])]; return v; }
    const lief = this.isGeliefd(p.id) ? this.geliefdeVan(p.id) : null, wolf = p.rol === 'wolf', stel = lief && !wolf;
    // Een geliefde die geen wolf is, kiest alleen een bed: het eigen huis of dat van de ander.
    if (stel) v.bed = [p.id, lief];
    // Een wolf blijft slapen of gaat op jacht, meer niet.
    else if (!wolf) { if (!p.verstopt) v.knoppen.push('wakker'); if (s.opties.bezoek !== 'een' || !p.bezocht) v.knoppen.push('bezoek'); }
    if (wolf) { v.knoppen.push('jacht'); v.prooi = [...allen.filter((x) => x !== lief), ...(this.kanToren() ? ['toren'] : [])]; }
    if (p.rol === 'sterrenkijker') { v.knoppen.push('toren'); v.ster = zonderMij; }
    // De beschermer en de slotenmaker mogen niets twee keer kiezen, het hele spel niet.
    if (p.rol === 'lantaarnwachter') { v.licht = zonderMij.filter((x) => !s.beschermd.includes(x)); if (v.licht.length) v.knoppen.push('licht'); }
    if (p.rol === 'slotenmaker') { v.slot = allen.filter((x) => !s.opslot.includes(x)); if (v.slot.length) v.knoppen.push('slot'); }
    if (['wolf', 'sterrenkijker', 'lantaarnwachter', 'slotenmaker'].includes(p.rol)) v.rol = p.rol;
    return v;
  }
  // Kent iedereen de rol van wie weg is? Alleen na wegstemmen, en als de spelleider dat aan heeft staan.
  // Van wie 's nachts sterft, blijft de rol tot het einde geheim.
  openRol(p) { return !p.leeft && this.s.opties.toonRol; }
  // Heeft het zin om naar de toren te sluipen? Zolang niemand zeker weet dat de sterrenkijker weg is.
  kanToren() { return this.metRol('sterrenkijker').some((p) => p.leeft || !this.openRol(p)); }
  // De roedel overlegt door te tikken. Pas als iedereen koos en alle jagers dezelfde plek hebben, mag er iemand op Klaar.
  wolvenEens() {
    const K = this.s.fase.keus, l = this.levend.filter((p) => p.rol === 'wolf' && (K[p.id]?.wat || p.bot || p.online !== false));
    return l.every((p) => K[p.id]?.wat) && new Set(l.filter((p) => K[p.id].wat === 'jacht').map((p) => K[p.id].wie)).size < 2;
  }
  // Tikten alle wolven op Klaar, dan ligt de keuze vast.
  wolvenVast() { const l = this.levend.filter((p) => p.rol === 'wolf' && (p.bot || p.online !== false)); return l.some((p) => this.s.fase.keus[p.id]?.wat === 'jacht') && l.every((p) => this.s.fase.klaar[p.id]) && this.wolvenEens(); }
  // Heeft deze speler een geliefde die ook nog leeft?
  isGeliefd(id) { const g = this.s.geliefden; return !!g?.includes(id) && g.every((x) => this.speler(x)?.leeft); }
  geliefdeVan(id) { return this.s.geliefden?.find((x) => x !== id); }
  invoerPad(id, m, v) {
    const f = this.s.fase, k = { ...(f.keus[id] || {}) }, wolf = this.speler(id).leeft && this.speler(id).rol === 'wolf';
    if (wolf && this.wolvenVast()) return false;
    if (m.klaar != null) { if (m.klaar && (!k.wat || (wolf && k.wat === 'jacht' && !this.wolvenEens()))) return false; f.klaar[id] = !!m.klaar; return true; }
    if (m.bed) { if (!v.bed?.includes(m.bed)) return false; k.bed = m.bed; k.wat ||= 'thuis'; k.wie ??= null; }
    else {
      const uit = { bezoek: v.uit, toren: v.ster, licht: v.licht, slot: v.slot, jacht: v.prooi }[m.wat];
      if (!v.knoppen.includes(m.wat) || (uit && !uit.includes(m.wie))) return false;
      k.wat = m.wat; k.wie = uit ? m.wie : null;
    }
    f.keus[id] = k; f.klaar[id] = false;
    // Kiest een wolf iets anders, dan moet de hele roedel opnieuw op Klaar tikken.
    if (wolf && !this.wolvenEens()) for (const p of this.levend) if (p.rol === 'wolf' && f.keus[p.id]?.wat === 'jacht') f.klaar[p.id] = false;
    return true;
  }

  // ---------- invoer ----------
  invoer(id, m) {
    const f = this.s.fase, v = this.vraag(id);
    if (!v || m.fase !== f.id) return false;
    // "Wat deed jij vannacht?": kiezen mag tot je op Gezien tikt.
    if (f.naam === 'brouw') { if (f.klaar[id]) return false; if (m.klaar) { f.klaar[id] = true; this.meld(); this.tik(); return true; } }
    if (v.soort === 'klaar') f.klaar[id] = m.klaar !== false;
    else if (v.soort === 'tik') { if (!m.klaar) return false; f.klaar[id] = true; }
    else if (v.soort === 'pad') { if (!this.invoerPad(id, m, v)) return false; }
    else if (v.soort === 'kies') {
      if (m.wis) { delete f.keus[id]; delete f.klaar[id]; this.meld(); return true; }
      if (m.niemand && v.niemand) f.keus[id] = ['-'];
      else {
        const k = [...new Set(m.keus || [])];
        if (k.length !== v.aantal || !k.every((x) => v.uit.includes(x))) return false;
        f.keus[id] = k;
      }
      f.klaar[id] = f.naam !== 'brouw';
    } else if (v.soort === 'brouw') {
      if (!v.knoppen.includes(m.knop)) return false;
      const uit = { gif: v.uit, red: v.red }[m.knop];
      if (uit && !uit.includes(m.doel)) return false;
      f.keus[id] = uit ? [m.knop, m.doel] : [m.knop];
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
    if (m.wat === 'wens') return this.zetWens(m.wie, m.rol);
    if (m.wat === 'stemmen' && f.naam === 'dag') return this.naarStemmen();
    if (m.wat === 'langer' && f.naam === 'dag') { f.eind = Math.max(f.eind, this.now()) + 60 * SEC; return this.meld(); }
    if (m.wat === 'verder') return this.verder(m.fase);
    if (m.wat === 'blad') return this.zetBlad(m.blad);
    if (m.wat === 'opnieuw' && f.naam === 'einde') return this.naarLobby();
    if (m.wat === 'stop' && f.naam !== 'lobby') return this.naarLobby();
  }
  // De spelleider kan altijd met iedereen door naar het volgende deel, ook als die zelf dood is.
  // `id` is het deel dat op zijn telefoon stond, zodat twee keer tikken er niet twee overslaat.
  verder(id) {
    const f = this.s.fase; if (id != null && id !== f.id) return;
    if (f.naam === 'uitleg') return this.volgendeFilm();
    if (f.naam === 'gereed') return this.eindeGereed();
    if (f.naam === 'hart') return this.naarBed();
    if (f.naam === 'dag') return this.naarStemmen();
    if (['nacht', 'gekozen', 'straat', 'ochtend', 'uitslag'].includes(f.naam)) return this.gezien(f.id);
    if (f.eind) { f.eind = this.now(); return this.tik(); }
  }
  // Welke pagina van het verslag staat er na afloop op tv? null = het gewone eindscherm.
  zetBlad(b) {
    const f = this.s.fase; if (f.naam !== 'einde') return;
    f.data.blad = b === 'stem' || (this.s.dossier || []).some((v) => v.ronde === b) ? b : null; this.meld();
  }
  voegBot() {
    const namen = ['Guido', 'Joeri', 'Tasja', 'Farah', 'Laura', 'Iris', 'Niels', 'Hans', 'Angelique', 'José', 'Michaël', 'Jeanine', 'Lola', 'Ward', 'Wieta', 'Wenda'];
    const vrij = namen.filter((n) => !this.s.spelers.some((p) => p.naam.toLowerCase() === n.toLowerCase()));
    return this.meedoen({ id: 'bot-' + Math.floor(this.rng() * 1e9).toString(36), naam: vrij[0], bot: true });
  }

  // ---------- klok ----------
  // Wordt een paar keer per seconde aangeroepen.
  tik() {
    const f = this.s.fase, t = this.now();
    const iedereen = this.levend.every((p) => f.klaar?.[p.id] || (p.online === false && !p.bot));
    const op = f.eind != null && t >= f.eind, geest = this.geesten.every((p) => f.klaar?.[p.id] || (p.online === false && !p.bot)); // ook op de geesten wacht het dorp, zolang er bedenktijd is
    switch (f.naam) {
      case 'rollen': if (iedereen || op) this.kiesBurgemeester('nacht'); break;
      case 'verkiezing': if (iedereen || op) this.eindeVerkiezing(); break;
      case 'opvolger': if (f.klaar[f.data.oud] || op) this.eindeOpvolger(); break;
      case 'koppel': if (iedereen || op) this.eindeKoppel(); break;
      case 'kies': if (op || (iedereen && geest)) this.eindeKies(); break; // de tv toont dan alleen het slapende dorp
      case 'brouw': if (op || (iedereen && geest)) this.eindeBrouw(); break;
      case 'brief': { const b = this.speler(this.burgemeester); if (op || !b || f.klaar[b.id] || (b.online === false && !b.bot)) this.ga('dag', {}, this.s.opties.praattijd); break; }
      case 'dag': if (iedereen || op) this.naarStemmen(); break;
      case 'gereed': if (iedereen) this.eindeGereed(); break;
      case 'hart': if (iedereen && f.af) this.naarBed(); break; // pas als het hart op de tv klaar is én iedereen gekeken heeft
      case 'stem': if (op || (iedereen && geest)) this.eindeStem(); break;
    }
  }
  // De tv meldt dat een filmpje klaar is. `id` voorkomt dubbel doorgaan.
  gezien(id) {
    const f = this.s.fase;
    if (f.id !== id) return;
    if (f.naam === 'uitleg') return this.volgendeFilm();
    if (f.naam === 'straat') return this.naarOchtend();
    if (f.naam === 'nacht') return this.naarKies();
    if (f.naam === 'hart') { f.af = true; return this.tik(); }
    // Vóór de eerste nacht, nog overdag op het plein, kiest de liefdesmaker een koppel.
    if (f.naam === 'gekozen' && f.data.eerste && this.inSpel('speelman')) return this.ga('koppel', {}, this.s.opties.denktijd);
    if (f.naam === 'gekozen') return f.data.na === 'nacht' ? this.naarBed() : this.naarDag();
    if (f.naam === 'ochtend' || f.naam === 'uitslag') return this.naVertrek();
  }

  // ---------- burgemeester ----------
  // Het dorp kiest één keer, voor de eerste nacht. Daarna wijst elke burgemeester zelf een opvolger aan.
  kiesBurgemeester(na) { this.ga('verkiezing', { na, eerste: true }, this.s.opties.denktijd); }
  // Is de burgemeester weg, dan kiest die eerst zelf een opvolger. `na` is wat er daarna komt.
  opvolging(na) {
    const oud = this.s.burgemeester; if (!oud || this.burgemeester) return false;
    this.ga('opvolger', { oud, na }, this.s.opties.denktijd); return true;
  }
  eindeOpvolger() {
    const s = this.s, f = s.fase, { oud, na } = f.data, l = this.levend.map((p) => p.id), koos = f.keus[oud]?.[0], wie = koos ?? l[Math.floor(this.rng() * l.length)];
    s.burgemeester = wie; this.boek().burg = wie;
    this.noteer('dorp', koos ? `${this.naam(oud)} wees ${this.naam(wie)} aan als opvolger.` : `Het lot wees ${this.naam(wie)} aan als burgemeester.`);
    this.ga('gekozen', { wie, lot: !koos, na, eerste: false, oud });
  }
  eindeVerkiezing() {
    const s = this.s, f = s.fase, tel = {};
    for (const [van, [op]] of Object.entries(f.keus)) if (!this.isWakker(van)) tel[op] = (tel[op] || 0) + 1;
    const max = Math.max(0, ...Object.values(tel)), top = max ? Object.keys(tel).filter((k) => tel[k] === max) : this.levend.map((p) => p.id);
    const wie = top[Math.floor(this.rng() * top.length)];
    s.burgemeester = wie; this.boek().burg = wie;
    this.noteer('dorp', `Het dorp koos ${this.naam(wie)} als burgemeester.`);
    this.ga('gekozen', { wie, lot: top.length > 1, na: f.data.na, eerste: f.data.eerste, tel });
  }
  // Elke ochtend na een stemming leest de burgemeester eerst het briefje van één willekeurige ander.
  // Pas daarna begint het praten. Wie de dag ervoor te laat was, telt niet mee: 'niet gestemd'
  // betekent zo altijd dat iemand op bezoek was of zich verstopte. Liefst een briefje van iemand die nog leeft.
  naarDag() {
    const s = this.s, b = this.burgemeester, bus = s.stembus; s.stembus = null;
    const alle = b && bus ? Object.keys(bus.op).filter((id) => id !== b) : [], leeft = alle.filter((id) => this.speler(id)?.leeft), kan = leeft.length ? leeft : alle;
    if (!kan.length) return this.ga('dag', {}, s.opties.praattijd);
    const wie = kan[Math.floor(this.rng() * kan.length)];
    this.speler(b).notities.push({ k: 'brief', ronde: bus.ronde, wie, op: bus.op[wie] });
    this.ga('brief', {}, s.opties.denktijd);
  }

  // ---------- nacht ----------
  // Pas als iedereen die leeft op zijn telefoon tikt, gaat het dorp slapen. Hier loopt geen klok.
  naarBed() { this.ga('gereed', { voor: 'nacht' }); }
  eindeGereed() { if (this.s.fase.data.voor === 'start') this.deel(); else this.nieuweNacht(); }
  nieuweNacht() { this.s.ronde++; this.ga('nacht', {}); }
  // Voor iedereen een eigen, willekeurige opdracht: tik een paar keer op één van de plaatjes.
  tikken() { return Object.fromEntries(this.s.spelers.map((p) => [p.id, { ding: TIK[Math.floor(this.rng() * TIK.length)], keer: 1 + Math.floor(this.rng() * 3) }])); }
  eindeKoppel() {
    const sm = this.metRol('speelman')[0], k = this.s.fase.keus[sm.id];
    if (k) { this.s.geliefden = k; this.noteer('speelman', `${sm.naam} liet ${this.naam(k[0])} en ${this.naam(k[1])} verliefd worden.`); }
    this.ga('hart');
  }
  naarKies() { this.ga('kies', {}, this.s.opties.denktijd); }
  // Einde van deel 1: ieders plan ligt vast. Wie niets koos, slaapt in het eigen huis.
  eindeKies() {
    const f = this.s.fase, plan = {};
    for (const p of this.s.spelers) { const { wat = 'thuis', wie = null, bed = p.id } = f.keus[p.id] || {}; plan[p.id] = { wat, wie, bed: this.isGeliefd(p.id) && p.rol !== 'wolf' ? bed : p.id }; }
    this.speelNacht(plan);
  }
  // Alle plannen samen bepalen wat er gebeurt. Staat los van het kiezen; hier komt alleen
  // `plan` binnen: { [id]: { wat, wie, bed } }. De volgorde is die van het script.
  speelNacht(plan) {
    const s = this.s, l = this.levend, sm = l.find((p) => p.rol === 'slotenmaker'), slot = sm && plan[sm.id].wat === 'slot' ? plan[sm.id].wie : null, stuk = {};
    const lief2 = (id) => (this.isGeliefd(id) ? this.geliefdeVan(id) : null);
    const THUIS = ['thuis', 'licht', 'slot'], bed = (p) => plan[p.id].bed ?? p.id;
    // 1. Het slot. Wie eruit wilde, blijft binnen. Wie erin wilde, gaat terug naar huis.
    if (slot) {
      s.opslot.push(slot); this.noteer('slotenmaker', `${sm.naam} deed ${slot === sm.id ? 'het eigen huis' : 'het huis van ' + this.naam(slot)} op slot.`);
      for (const p of l) {
        const { wat: w, wie } = plan[p.id], heen = THUIS.includes(w) ? bed(p) : w === 'bezoek' ? wie : w === 'wakker' ? p.id : 'weg';
        if (p.id === slot && heen !== slot) stuk[p.id] = 'opslot'; else if (p.id !== slot && heen === slot) stuk[p.id] = 'dicht';
      }
    }
    // Wie voor een dichte deur stond of niet weg kon, slaapt thuis. Beschermen en op slot doen gaat altijd door.
    const K = (p) => (stuk[p.id] ? { wat: ['licht', 'slot'].includes(plan[p.id].wat) ? plan[p.id].wat : 'thuis', wie: plan[p.id].wie, bed: p.id } : { ...plan[p.id], bed: bed(p) });
    s.wakker = l.filter((p) => K(p).wat === 'wakker').map((p) => p.id);
    for (const id of s.wakker) { this.speler(id).verstopt = true; this.noteer('wakker', `${this.naam(id)} zat de hele nacht verstopt.`); }
    // Op bezoek gaan kost je stem, ook als je voor een dichte deur stond. Wie zelf opgesloten zat, kwam de straat niet op.
    s.moe = l.filter((p) => plan[p.id].wat === 'bezoek' && stuk[p.id] !== 'opslot').map((p) => p.id);
    // Wie echt ergens binnen was, heeft zijn bezoek gebruikt. Wie voor een dichte deur stond, mag het later nog eens proberen.
    for (const p of l) if (K(p).wat === 'bezoek') p.bezocht = true;
    // 2. Het doel van de wolven. De jagers gaan samen naar één plek; wie iets anders doet, heeft een alibi.
    const jagers = l.filter((p) => p.rol === 'wolf' && K(p).wat === 'jacht'), tel = {};
    for (const w of jagers) tel[K(w).wie] = (tel[K(w).wie] || 0) + 1;
    const max = Math.max(0, ...Object.values(tel)), top = Object.keys(tel).filter((k) => tel[k] === max), doel = jagers.length ? top[Math.floor(this.rng() * top.length)] : null;
    // 3. Iedereen naar zijn plek. Een huis heet naar wie er woont.
    const waar = (s.waar = {}), wat = {};
    for (const p of l) { const k = K(p), w = (wat[p.id] = k.wat); waar[p.id] = w === 'jacht' ? doel : w === 'toren' ? 'toren' : w === 'bezoek' ? k.wie : w === 'wakker' ? p.id : k.bed; }
    const lw = l.find((p) => p.rol === 'lantaarnwachter'), veilig = lw && wat[lw.id] === 'licht' ? plan[lw.id].wie : null;
    if (veilig) { s.beschermd.push(veilig); this.noteer('lantaarnwachter', `${lw.naam} beschermde ${this.naam(veilig)}.`); }
    // 4. De aanval. Iedereen die daar is wordt gegrepen, behalve wolven, wie zich verstopte en wie beschermd wordt.
    const open = doel != null && slot !== doel, er = l.filter((p) => open && waar[p.id] === doel && p.rol !== 'wolf' && !s.wakker.includes(p.id)).map((p) => p.id);
    // 5. Een stel dat samen slaapt, overleeft de eerste gezamenlijke aanval.
    const g = s.geliefden, samen = !!g && g.every((id) => this.isGeliefd(id) && this.speler(id).rol !== 'wolf' && THUIS.includes(wat[id])) && waar[g[0]] === waar[g[1]], gespaard = samen && er.includes(g[0]) && ++s.stelAangevallen === 1 ? g : [];
    const prooi = er.filter((id) => id !== veilig && !gespaard.includes(id));
    // 6. Krijgt de stroper in zijn eigen huis bezoek van de wolven, dan sleept hij één jager mee, zolang er
    // meer dan één wolf leeft. Dat geldt ook als hij zelf beschermd is of zich verstopte.
    const wolven = l.filter((p) => p.rol === 'wolf').length, sr = l.find((p) => p.rol === 'stroper'), mee = sr && open && doel === sr.id && waar[sr.id] === sr.id && wolven > 1 ? jagers[Math.floor(this.rng() * jagers.length)].id : null;
    if (doel) this.noteer('wolf', `De roedel sloop naar ${doel === 'toren' ? 'de sterrentoren' : 'het huis van ' + this.naam(doel)}${prooi.length ? '' : slot === doel ? ', maar de deur zat op slot' : er.length ? `. ${opsom(er.map((x) => this.naam(x)))} ${er.length > 1 ? 'waren' : 'was'} daar, maar niemand kon dood` : ', maar vond daar niemand'}.`);
    if (mee) this.noteer('stroper', `${sr.naam} sleepte ${this.naam(mee)} mee.`);
    // 7. De sterrenkijker ziet de rol van de gekozen speler.
    const st = l.find((p) => p.rol === 'sterrenkijker'), ster = st && wat[st.id] === 'toren' ? { van: st.id, wie: plan[st.id].wie, rol: this.speler(plan[st.id].wie).rol } : null;
    if (ster) this.noteer('sterrenkijker', `${st.naam} zag de rol van ${this.naam(ster.wie)}.`);
    // 8. Iedereen krijgt te zien wat hij zelf meemaakte.
    this.schrijfNotities({ plan, wat, stuk, doel, prooi, er, slot, veilig, ster, jagers: jagers.map((p) => p.id) });
    // Voor het verslag na afloop: wat iedereen deed. Tot het einde ziet niemand dit.
    const doen = Object.fromEntries(s.spelers.map((p) => [p.id, p.leeft ? { wat: wat[p.id], wie: plan[p.id].wie, bed: waar[p.id] === lief2(p.id) ? waar[p.id] : p.id, ...(stuk[p.id] ? { stuk: stuk[p.id] } : {}) } : { geest: true, wat: plan[p.id].wat, wie: plan[p.id].wie }]));
    (s.dossier ||= []).push({ ronde: s.ronde, doen, doel, slot, er });
    // Hoeveel mensen er echt de straat op gingen. Alleen dit aantal gaat naar de tv; wie jaagt, telt niet mee.
    const buiten = l.filter((p) => stuk[p.id] === 'dicht' || (wat[p.id] === 'slot' ? slot !== p.id : wat[p.id] !== 'jacht' && waar[p.id] !== p.id)).length;
    this.ga('brouw', { dood: this.schud(mee ? [...prooi, mee] : prooi), prooi: this.schud(prooi), mee, doel, veilig, buiten, jagers: jagers.map((p) => p.id), tik: this.tikken() }, this.s.opties.denktijd);
  }

  // Wie zag wie? Iedereen ziet bij naam wie er in hetzelfde huis is, of je nu op bezoek bent, thuis slaapt of
  // je verstopt. Alleen wie zich verstopt, wordt zelf niet gezien. Komt er een wolf, dan ziet iedereen daar
  // hetzelfde beeld: een wolf, zonder naam.
  schrijfNotities({ plan, wat, stuk, doel, prooi, er, slot, veilig, ster, jagers }) {
    const s = this.s, l = this.levend, waar = s.waar;
    for (const p of l) {
      const id = p.id, w = wat[id], h = waar[id], lief = this.isGeliefd(id) ? this.geliefdeVan(id) : null, schrijf = (k, o = {}) => p.notities.push({ k, ronde: s.ronde, ...o });
      if (w === 'jacht') { schrijf('jacht', { plek: doel, jagers: jagers.length, hoe: prooi.length ? 'raak' : slot === doel ? 'slot' : er.length ? 'mis' : 'leeg', raak: prooi, er: this.schud(er), vrij: er.filter((x) => !prooi.includes(x)) }); continue; }
      const wolf = doel === h && slot !== h, bij = this.schud(l.filter((q) => q.id !== id && waar[q.id] === h && !jagers.includes(q.id) && !s.wakker.includes(q.id)).map((q) => q.id));
      const slaapt = (x) => ['thuis', 'licht', 'slot'].includes(wat[x]), samen = lief && slaapt(id) && slaapt(lief) && waar[lief] === h, gast = bij.filter((x) => !samen || x !== lief);
      if (w === 'toren' && ster) schrijf('ster', { wie: ster.wie, rol: ster.rol });
      if (w === 'licht') schrijf('licht', { wie: veilig });
      if (w === 'slot') schrijf('slot', { wie: slot, zelf: slot === id });
      if (stuk[id]) schrijf(stuk[id], { wie: slot });
      if (samen) schrijf('samen', { wie: lief, plek: h });
      else if (h !== id && h === lief && slaapt(id)) schrijf('apart', { wie: lief });
      if (w === 'thuis' && !stuk[id] && !samen && h === id) schrijf('thuis');
      if (p.rol === 'wolf' && doel) schrijf('alibi');
      if (w === 'wakker') { schrijf('wakker'); if (!gast.length && !wolf) schrijf('stil'); if (slot === h) schrijf('sleutel'); }
      if (w === 'bezoek') { if (bij.length) schrijf('erbij', { wie: bij, plek: h }); if (!bij.length && !wolf) schrijf('leeg', { wie: h }); else if (!bij.includes(h)) schrijf('weg', { wie: h }); }
      else if (gast.length && w !== 'toren') schrijf('langs', { wie: gast, plek: h });
      // Of iemand het overleeft, staat er bij niemand. Dat blijkt pas in de ochtend, want de kruidenmenger kiest nog.
      if (s.moe.includes(id)) schrijf('moe');
      if (wolf) schrijf('wolfin');
      if (doel === h && slot === h) schrijf('schild');
      if (doel === id && h !== id && !l.some((q) => waar[q.id] === id && !jagers.includes(q.id))) schrijf('kras');
    }
    for (const p of this.geesten) this.geestNotities(p, plan[p.id]);
    for (const p of l) this.bedenkPraat(p, jagers.includes(p.id));
  }
  // Een geest ziet bij naam wie er in een huis of in de sterrentoren is, en wie daarvan een wolf is.
  // Ook een geest ziet niet wie zich verstopt heeft.
  geestNotities(p, k) {
    const s = this.s, schrijf = (k, o = {}) => p.notities.push({ k, ronde: s.ronde, geest: true, ...o });
    if (k.wat !== 'bezoek') return schrijf('hof');
    const h = k.wie, bij = this.schud(this.levend.filter((q) => s.waar[q.id] === h && !s.wakker.includes(q.id)).map((q) => q.id));
    if (!bij.length) return schrijf('leeg', { wie: h });
    schrijf('erbij', { wie: bij, plek: h }); if (h !== 'toren' && !bij.includes(h)) schrijf('weg', { wie: h });
    const wolven = bij.filter((x) => this.speler(x).rol === 'wolf'); if (wolven.length) schrijf('ontmaskerd', { wie: wolven });
  }
  // Wat een computerspeler hierover bij het vuur zou zeggen. Wolven liegen.
  bedenkPraat(p, jaagt) {
    const s = this.s, maat = (x) => this.speler(x)?.rol === 'wolf';
    let z = p.notities.filter((n) => n.ronde === s.ronde && ['erbij', 'weg', 'leeg', 'langs', 'wolfin', 'stil', 'thuis', 'schild', 'kras', 'opslot', 'dicht'].includes(n.k));
    if (p.rol === 'wolf') {
      z = z.filter((n) => !(['weg', 'leeg'].includes(n.k) && maat(n.wie)));
      if (jaagt) {
        const niet = this.schud(this.levend.filter((q) => q.id !== p.id && !maat(q.id)).map((q) => q.id));
        z = [this.rng() < 0.5 || !niet.length ? { k: 'thuis', ronde: s.ronde } : { k: 'weg', ronde: s.ronde, wie: niet[0] }];
      }
    }
    // De sterrenkijker praat pas als die een wolf kent, want de wolven luisteren mee.
    if (p.rol === 'sterrenkijker') { const g = p.notities.filter((n) => n.k === 'ster' && n.rol === 'wolf' && this.speler(n.wie).leeft).at(-1); if (g && this.rng() < 0.6) z.unshift(g); }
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
  // Iedereen heeft gezien wat hij meemaakte. Nu pas laat de tv zien wie er op straat waren, en daarna wordt het ochtend.
  eindeBrouw() {
    const f = this.s.fase;
    this.ga('straat', { ...f.data, keuzes: f.keus });
  }
  naarOchtend() {
    const s = this.s, f = s.fase, { dood, mee, keuzes } = f.data, v = this.blad();
    const km = this.levend.find((p) => p.rol === 'kruidenmenger'), k = km && !this.isWakker(km.id) ? keuzes[km.id] : null;
    // Elke geest stuurt één raaf. Koos een geest niet op tijd, dan vliegt zijn raaf naar een willekeurig dak; dat
    // telt niet mee voor de slimste geest. Het dorp ziet op welk dak hij zit, niet van wie hij komt.
    const raven = {}, O = this.s.opties.raven, dak = this.levend.map((p) => p.id); v.raaf = {};
    for (const p of this.geesten) {
      let op = keuzes[p.id]?.[0]; if (op && op !== '-') v.raaf[p.id] = op; else if (O !== 'geen' && dak.length) (v.raafLot ||= {})[p.id] = op = dak[Math.floor(this.rng() * dak.length)]; else continue;
      if (O !== 'geen') raven[op] = O === 'een' ? 1 : (raven[op] || 0) + 1;
    }
    if (['red', 'gif'].includes(k?.[0])) v.brouw = { van: km.id, wat: k[0], wie: k[1] };
    let red = null, gif = null;
    if (k?.[0] === 'red') { red = k[1]; s.drank.red = false; this.speler(red).notities.push({ k: 'eigenfles', ronde: s.ronde }); this.noteer('kruidenmenger', `${km.naam} redde ${this.naam(red)}.`); }
    if (k?.[0] === 'gif') { gif = k[1]; s.drank.gif = false; this.noteer('kruidenmenger', `${km.naam} vergiftigde ${this.naam(gif)}.`); }
    const weg = dood.filter((id) => id !== red).map((id) => ({ id, oorzaak: id === mee ? 'stroper' : 'wolf' }));
    // De beschermer helpt alleen tegen een wolvenbeet, dus niet tegen gif, de stroper of liefdesverdriet.
    if (gif && !weg.some((d) => d.id === gif)) weg.push({ id: gif, oorzaak: 'gif' });
    // Het dorp hoort wie er dood is en waar, en welke rol het was als de spelleider dat aan heeft staan. Hoe het kwam, blijft geheim.
    const gaan = this.laatGaan(weg); v.dood = gaan.map(({ id, oorzaak }) => ({ id, oorzaak }));
    const uit = gaan.map(({ id, rol }) => ({ id, plek: s.waar[id], ...(rol && { rol }) }));
    this.boek().nacht = uit;
    if (Object.keys(raven).length) { this.boek().raven = raven; this.noteer('geesten', `Raven op het dak van ${Object.entries(raven).map(([x, n]) => this.naam(x) + (n > 1 ? ` (${n})` : '')).join(', ')}.`); }
    this.ga('ochtend', { weg: uit, raven });
  }
  // De openbare geschiedenis van deze ronde. De computerspelers denken hiermee na.
  boek() {
    const K = (this.s.kroniek ||= []); let k = K.find((x) => x.ronde === this.s.ronde);
    if (!k) K.push((k = { ronde: this.s.ronde }));
    return k;
  }

  // De pagina van deze nacht en dag in het verslag na afloop.
  blad() { const D = (this.s.dossier ||= []); return D.find((x) => x.ronde === this.s.ronde) || (D.push({ ronde: this.s.ronde, doen: {}, doel: null, slot: null, er: [] }), D.at(-1)); }

  noteer(rol, tekst) { this.s.log.push({ ronde: this.s.ronde, rol, tekst }); }

  // Haalt spelers uit het spel. Gaat een geliefde dood of weg, dan gaat de ander mee.
  laatGaan(lijst) {
    const uit = [];
    const weg = (id, oorzaak) => {
      const p = this.speler(id);
      if (!p || !p.leeft) return;
      p.leeft = false; p.weg = { oorzaak, ronde: this.s.ronde };
      uit.push({ id, oorzaak, rol: this.openRol(p) ? p.rol : null });
    };
    lijst.forEach((d) => weg(d.id, d.oorzaak));
    const g = this.s.geliefden, ander = g && uit.some((d) => g.includes(d.id)) && g.find((x) => this.speler(x).leeft);
    if (ander) weg(ander, 'liefde');
    return uit;
  }

  naVertrek() {
    const na = this.s.fase.naam === 'uitslag' ? 'nacht' : 'dag';
    if (this.checkEinde() || this.opvolging(na)) return;
    if (na === 'nacht') this.naarBed(); else this.naarDag();
  }

  // ---------- dag ----------
  naarStemmen() { this.ga('stem', {}, this.s.opties.denktijd); }
  eindeStem() {
    const f = this.s.fase, tel = {}, levend = this.levend.map((p) => p.id);
    // Stemmen is anoniem: vanaf hier bestaan alleen nog aantallen. Een stem van wie zich verstopte of op bezoek was telt niet mee.
    // De stem van een geest ook niet. Voor de beste speurneus telt elke stem wel.
    for (const [van, [op]] of Object.entries(f.keus)) { if (this.isMoe(van) || !levend.includes(van)) continue; tel[op] = (tel[op] || 0) + 1; }
    const max = Math.max(0, ...Object.values(tel)), top = Object.keys(tel).filter((k) => tel[k] === max);
    const { '-': niemand = 0, ...open } = tel, data = { tel: open, weg: [], gelijk: top.length > 1, blijft: top.length === 1 && top[0] === '-' };
    // Bij een gelijke stand wordt niemand weggestemd.
    if (top.length === 1 && top[0] !== '-') { data.weg = this.laatGaan([{ id: top[0], oorzaak: 'stem' }]); this.noteer('dorp', `Het dorp stuurde ${this.naam(top[0])} weg.`); }
    // Eén briefje hieruit is morgenochtend voor de burgemeester. Na afloop ziet iedereen alle stemmen.
    this.s.stembus = { ronde: this.s.ronde, op: Object.fromEntries(levend.filter((id) => this.isMoe(id) || f.keus[id]).map((id) => [id, this.isMoe(id) ? null : f.keus[id][0]])) };
    Object.assign(this.blad(), { kon: levend, moe: levend.filter((id) => this.isMoe(id)), stem: Object.fromEntries(Object.entries(f.keus).map(([id, k]) => [id, k[0]])), uit: data.weg.map((d) => d.id) });
    this.boek().stem = { tel: open, weg: data.weg[0]?.id || null, gingen: data.weg.map((d) => d.id) };
    this.ga('uitslag', data);
  }

  // ---------- einde ----------
  checkEinde() {
    const l = this.levend, wolven = l.filter((p) => p.rol === 'wolf').length;
    // Is er niemand meer over, dan winnen de wolven.
    if (l.length && !wolven) return this.eind('dorp', this.s.spelers.filter((p) => p.rol !== 'wolf').map((p) => p.id)), true;
    // De wolven winnen pas in de meerderheid, of als er nog één tegen één over is.
    if (!l.length || wolven * 2 > l.length || l.length === 2) return this.eind('wolven', this.metRol('wolf').map((p) => p.id)), true;
    return false;
  }
  eind(kant, winnaars) {
    this.s.winnaar = { kant, winnaars };
    this.ga('einde', { kant, winnaars });
  }

  // ---------- wat elk scherm mag weten ----------
  // De tv krijgt nooit geheimen uit deze functie; de telefoon alleen de eigen.
  openbaar() {
    const s = this.s, f = s.fase, einde = f.naam === 'einde', nacht = ['koppel', 'kies', 'brouw', 'straat'].includes(f.naam);
    const data = nacht ? (f.naam === 'straat' ? { buiten: f.data.buiten, wolven: f.data.jagers.length } : {}) : { ...f.data };
    return {
      ronde: s.ronde, burgemeester: this.burgemeester, raven: ['ochtend', 'opvolger', 'gekozen', 'brief', 'dag', 'stem', 'uitslag'].includes(f.naam) ? (s.kroniek || []).find((k) => k.ronde === s.ronde)?.raven || null : null, leider: this.leider, opties: s.opties, samenstelling: ['lobby', 'uitleg'].includes(f.naam) || f.data.voor === 'start' ? this.samenstelling() : this.telling(),
      fase: { id: f.id, naam: f.naam, data, eind: f.eind, begin: f.begin },
      klaar: Object.keys(f.klaar || {}).filter((k) => f.klaar[k]),
      spelers: s.spelers.map((p) => ({
        id: p.id, naam: p.naam, kleur: p.kleur, plek: p.plek, fig: p.fig, leeft: p.leeft, online: p.online !== false, bot: p.bot,
        rol: einde || this.openRol(p) ? p.rol : null,
      })),
      winnaar: s.winnaar,
      ...(einde ? { verslag: s.dossier || [], koppel: s.geliefden } : {}),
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
    if (p.leeft && this.isMoe(id) && f.naam === 'stem') ik.slaapt = true;
    // Alleen de spelleider ziet welke rollen er voor een testpotje zijn uitgedeeld.
    if (f.naam === 'lobby' && s.opties.testen && id === this.leider) ik.wensen = Object.fromEntries(s.spelers.filter((q) => q.wens).map((q) => [q.id, q.wens]));
    if (p.rol === 'wolf') {
      ik.roedel = this.metRol('wolf').map((q) => q.id);
      if (f.naam === 'kies' && p.leeft) ik.roedelKeus = Object.fromEntries(this.levend.filter((q) => q.rol === 'wolf' && f.keus[q.id]?.wat === 'jacht').map((q) => [q.id, f.keus[q.id].wie]));
      if (f.naam === 'kies' && p.leeft) Object.assign(ik, { eens: this.wolvenEens(), vast: this.wolvenVast(), slapers: this.levend.filter((q) => q.rol === 'wolf' && f.keus[q.id]?.wat === 'thuis').map((q) => q.id) });
    }
    // Geliefden horen het zodra het hart boven het plein verschijnt.
    if (s.geliefden?.includes(id)) ik.geliefde = s.geliefden.find((x) => x !== id);
    if (p.rol === 'speelman' && s.geliefden) ik.koppel = s.geliefden;
    if (p.rol === 'kruidenmenger') { ik.drank = s.drank; if (f.naam === 'brouw' && p.leeft && !this.isWakker(id)) Object.assign(ik, { dood: f.data.prooi, doel: f.data.prooi.length ? f.data.doel : null }); }
    if (p.rol === 'lantaarnwachter') ik.gehad = s.beschermd;
    if (p.rol === 'slotenmaker') ik.gehad = s.opslot;
    if (f.naam === 'brouw' && p.leeft && p.rol === 'kruidenmenger' && this.isWakker(id)) ik.wakker = true;
    ik.verstopt = p.verstopt; if (s.opties.bezoek === 'een') ik.bezocht = !!p.bezocht;
    ik.notities = p.notities || [];
    return { ...o, ik };
  }
}

// ---------- computerspelers, voor de demo en om te testen ----------
export function botZet(spel, id, rng = Math.random) {
  const v = spel.vraag(id), f = spel.s.fase;
  if (!v || f.klaar[id]) return null;
  const kies = (a) => a[Math.floor(rng() * a.length)];
  // Eerst kiezen, dan op Gezien tikken.
  if (f.naam === 'brouw' && f.keus[id]) return { fase: f.id, klaar: true };
  if (v.soort === 'klaar' || v.soort === 'tik') return { fase: f.id, klaar: true };
  if (v.soort === 'pad') {
    const m = { fase: f.id }, p = spel.speler(id), k = f.keus[id];
    // Een wolf volgt de keuze van zijn maat. Mensen gaan voor, daarna wie het eerst koos.
    if (p.leeft && p.rol === 'wolf' && k?.wat === 'jacht' && !spel.wolvenEens()) {
      const jaagt = spel.levend.filter((q) => q.rol === 'wolf' && f.keus[q.id]?.wat === 'jacht').sort((a, b) => a.bot - b.bot), wie = f.keus[jaagt[0].id].wie;
      return wie === k.wie ? null : v.prooi.includes(wie) ? { ...m, wat: 'jacht', wie } : { ...m, wat: 'thuis' };
    }
    // Eerst kiezen, dan op Klaar tikken.
    if (k?.wat && (!v.bed || k.bed || k.wat === 'toren')) return { ...m, klaar: true };
    if (k?.wat) return { ...m, bed: rng() < 0.6 ? v.bed.slice().sort()[0] : kies(v.bed) };
    if (!p.leeft) return { ...m, wat: 'bezoek', wie: kies(v.uit) };
    const V = verdenk(spel, id), top = (a, z = 2) => a.map((x) => ({ x, p: V[x] ?? 0 })).sort((a, b) => b.p - a.p + (rng() - 0.5) * z)[0].x, bekend = (spel.s.gezegd || []).filter((g) => g.n.k === 'ster' && spel.speler(g.van).leeft).map((g) => g.van);
    if (p.rol === 'wolf') {
      const maat = Object.entries(f.keus).find(([w, x]) => x.wat === 'jacht' && spel.speler(w).rol === 'wolf');
      if (maat && rng() < 0.4) return { ...m, wat: 'thuis' };
      if (maat && v.prooi.includes(maat[1].wie)) return { ...m, wat: 'jacht', wie: maat[1].wie };
      // Een sterrenkijker die zich bekendmaakte, is het eerste doel.
      const ziener = bekend.find((x) => spel.speler(x).rol === 'sterrenkijker' && v.prooi.includes(x)), toren = v.prooi.includes('toren'), mens = v.prooi.filter((x) => x !== 'toren' && spel.speler(x).rol !== 'wolf');
      return { ...m, wat: 'jacht', wie: ziener ? (toren && rng() < 0.6 ? 'toren' : ziener) : toren && rng() < 0.15 ? 'toren' : rng() < 0.08 || !mens.length ? kies(v.prooi) : kies(mens) };
    }
    if (v.knoppen.includes('toren') && rng() < 0.88) { const nieuw = v.ster.filter((x) => !p.notities.some((n) => n.k === 'ster' && n.wie === x)); if (nieuw.length) return { ...m, wat: 'toren', wie: top(nieuw) }; }
    if (v.knoppen.includes('licht')) { const z = bekend.find((x) => v.licht.includes(x)); return { ...m, wat: 'licht', wie: z ?? v.licht.map((x) => ({ x, p: V[x] ?? 0 })).sort((a, b) => a.p - b.p + (rng() - 0.5) * 2)[0].x }; }
    if (v.knoppen.includes('slot')) return { ...m, wat: 'slot', wie: rng() < 0.5 ? top(v.slot) : kies(v.slot) };
    if (v.knoppen.includes('wakker') && p.rol !== 'kruidenmenger' && rng() < (bekend.includes(id) ? 0.6 : 0.16)) return { ...m, wat: 'wakker' };
    return v.knoppen.includes('bezoek') && rng() < 0.45 ? { ...m, wat: 'bezoek', wie: kies(v.uit) } : { ...m, wat: 'thuis' };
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
        const druk = (x) => Object.entries(f.keus).filter(([w, k]) => k[0] === x && spel.speler(w).leeft).length;
        const punt = kan.map((x) => ({ x, p: V[x] + druk(x) * 0.35 + rng() * 0.6 })).sort((a, b) => b.p - a.p);
        return { fase: f.id, keus: [punt[0].x] };
      }
    }
    const uit = v.uit.slice(), k = [];
    while (k.length < v.aantal && uit.length) k.push(uit.splice(Math.floor(rng() * uit.length), 1)[0]);
    return { fase: f.id, keus: k };
  }
  if (v.soort === 'brouw') {
    if (v.knoppen.includes('red') && rng() < 0.6) return { fase: f.id, knop: 'red', doel: v.red.includes(id) ? id : kies(v.red) };
    // Gif gaat naar wie het meest verdacht is, en pas als die er echt uitspringt.
    if (v.knoppen.includes('gif')) { const V = verdenk(spel, id), top = v.uit.map((x) => ({ x, p: V[x] })).sort((a, b) => b.p - a.p)[0]; if (top.p > 1.2 || rng() < 0.06) return { fase: f.id, knop: 'gif', doel: top.x }; }
    return { fase: f.id, knop: 'niets' };
  }
  return null;
}
