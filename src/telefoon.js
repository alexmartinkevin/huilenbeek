// Het scherm op de telefoon. Tijdens de nacht ziet het er voor iedereen hetzelfde
// uit; wat geheim is, staat achter "houd vast om te lezen".
import { ROLES, SPECIALS } from './roles.js';
import { zin } from './notities.js';
import { Nachtfilm } from './nachtfilm.js';

export function el(tag, o = {}, ...k) {
  const e = document.createElement(tag);
  for (const [n, v] of Object.entries(o)) { if (v == null || v === false) continue; if (n === 'class') e.className = v; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'k') e.style.setProperty('--k', v); else e.setAttribute(n, v === true ? '' : v); }
  e.append(...k.flat(2).filter((x) => x != null && x !== false)); return e;
}
export const pop = (p) => el('img', { src: `img/pop-${p.plek}.webp`, alt: '', k: p.kleur, draggable: 'false' });
const lijst = (n) => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' en ' + n[n.length - 1]);
const tijd = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export class Telefoon {
  constructor(wortel, stuur, { bijNaam } = {}) { this.w = wortel; this.stuur = stuur; this.bijNaam = bijNaam; this.keus = []; this.st = null; this.status = 'verbinden'; this.gezienRol = false; this.teken(); this.tel = setInterval(() => this.klok(), 250); }
  zet(b) {
    const oud = this.st; this.eind = b.rest != null ? Date.now() + b.rest : null; this.st = b;
    if (!oud || oud.fase.id !== b.fase.id) { this.keus = b.ik?.keus || []; this.knop = null; this.wat = null; this.andereProoi = false; this.wijzig = false; if (b.fase.naam === 'rollen') this.gezienRol = false; this.lees = false; if (oud && ['kies', 'lied', 'brouw', 'stem'].includes(b.fase.naam)) navigator.vibrate?.(60); scrollTo?.(0, 0); }
    // Niet hertekenen terwijl iemand zijn kaart vasthoudt.
    const s = JSON.stringify([b.fase, b.spelers, b.klaar, b.ik, b.opties, b.leider, b.samenstelling]); if (s === this.vorig) return; this.vorig = s; if (this.vast) { this.straks = true; return; } this.teken();
  }
  zetStatus(s) { if (s !== this.status) { this.status = s; if (!this.vast) this.teken(); } }
  fout(t) { this.w.querySelector('.melding')?.remove(); const m = el('div', { class: 'melding', role: 'alert' }, t); this.w.append(m); setTimeout(() => m.remove(), 4200); }
  p(id) { return this.st.spelers.find((q) => q.id === id); }
  klok() { const t = this.w.querySelector('[data-tijd]'); if (t && this.eind) t.textContent = tijd(this.eind - Date.now()); }

  teken() {
    const b = this.st, actief = document.activeElement?.matches?.('input') && this.w.contains(document.activeElement); if (actief && b && !b.ik) return;
    const balk = this.status === 'goed' ? null : el('div', { class: 'balk', role: 'status' }, { verbinden: 'Verbinden met het dorp…', 'geen-tv': 'De tv reageert niet. Staat het dorp nog aan?', weg: 'Geen verbinding. We proberen het opnieuw.' }[this.status]);
    const y = this.w.querySelector('.blad')?.scrollTop, k = el('div', { class: 'tel' }, balk);
    if (!b) k.append(el('main', {}, el('div', { class: 'midden' }, el('h2', {}, 'Huilenbeek'), el('p', {}, 'Even zoeken naar de tv.'))));
    else if (!b.ik) k.append(this.naamScherm(b)); else { k.append(this.kop(b)); k.append(this['f_' + b.fase.naam]?.(b, b.ik) || this.kijk('Kijk naar de tv')); }
    this.w.replaceChildren(k); if (this.menuOpen && b?.ik) { const m = this.menu(b); this.w.append(m); if (y) m.scrollTop = y; } this.klok();
  }
  naamScherm(b) {
    if (b.fase.naam !== 'lobby') return el('main', {}, el('div', { class: 'midden' }, el('h2', {}, 'Het spel is al bezig'), el('p', {}, 'Bij het volgende potje kun je meedoen. Laat deze pagina open.')));
    let oud = ''; try { oud = localStorage.getItem('hb-naam') || ''; } catch {}
    const i = el('input', { class: 'naam', maxlength: 14, placeholder: 'Je naam', value: oud, autocomplete: 'given-name', 'aria-label': 'Je naam' });
    const doe = () => { const n = i.value.trim(); if (!n) return i.focus(); try { localStorage.setItem('hb-naam', n); } catch {} i.blur(); this.bijNaam?.(n); this.stuur({ soort: 'meedoen', naam: n }); };
    i.addEventListener('keydown', (e) => e.key === 'Enter' && doe());
    return el('main', {}, el('div', { class: 'midden' }, el('h2', {}, 'Welkom in Huilenbeek'), el('p', {}, 'Onder welke naam kom je hier wonen?'), i, el('button', { type: 'button', class: 'knop', style: 'width:100%', onclick: doe }, 'Ga het dorp in')));
  }
  kop(b) {
    const p = this.p(b.ik.id); if (!p) return el('div');
    return el('div', { class: 'kop', k: p.kleur }, pop(p), el('b', {}, p.naam), b.ik.rol && b.fase.naam !== 'rollen' && b.fase.naam !== 'einde' ? this.vasthoud('button', {}, 'Mijn rol', (aan) => { this.w.querySelector('.rolblad')?.remove(); if (aan) this.w.append(el('div', { class: 'blad rolblad', style: 'place-content:center' }, this.rolkaart(b, true))); }) : null, b.leider === b.ik.id && b.fase.naam !== 'lobby' ? el('button', { onclick: () => { this.menuOpen = true; this.teken(); } }, 'Menu') : null);
  }
  // Knop die alleen iets toont zolang je hem ingedrukt houdt.
  vasthoud(tag, o, inhoud, bij) {
    const uit = () => { if (!this.vast) return; this.vast = false; bij(false); removeEventListener('pointerup', uit); removeEventListener('pointercancel', uit); removeEventListener('blur', uit); if (this.straks) { this.straks = false; this.teken(); } };
    return el(tag, { type: 'button', ...o, onpointerdown: (e) => { e.preventDefault(); this.vast = true; bij(true, e.currentTarget); addEventListener('pointerup', uit); addEventListener('pointercancel', uit); addEventListener('blur', uit); }, onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !this.vast) { e.preventDefault(); this.vast = true; bij(true, e.currentTarget); } }, onkeyup: () => uit(), oncontextmenu: (e) => e.preventDefault() }, inhoud);
  }
  rolkaart(b, open) {
    const R = ROLES[b.ik.rol], extra = this.weet(b);
    const inh = el('div', {}, el('div', { class: 'rug' }, el('div', { class: 'maan' }), 'Houd vast om te kijken'), el('div', { class: 'voor' }, el('img', { src: `img/rol-${b.ik.rol}.webp`, alt: '', draggable: 'false' }), el('h2', {}, R.naam), el('p', {}, R.uitleg), ...extra.map((x) => el('p', {}, el('b', {}, x)))));
    if (open) return el('div', { class: 'rolkaart open' }, inh); let kaart;
    kaart = this.vasthoud('button', { class: 'rolkaart', 'aria-label': 'Houd vast om je rol te zien' }, inh, (aan) => { kaart.classList.toggle('open', aan); if (aan && !this.gezienRol) { this.gezienRol = true; const kn = this.w.querySelector('[data-klaar]'); if (kn) kn.disabled = false; } }); return kaart;
  }
  weet(b) {
    const i = b.ik, n = (id) => this.p(id)?.naam, u = [];
    if (i.roedel) { const a = i.roedel.filter((x) => x !== i.id); u.push(a.length ? `Je roedel: ${lijst(a.map(n))}` : 'Je bent de enige wolf.'); }
    if (i.geliefde) u.push(`Je bent verliefd op ${n(i.geliefde)}.`); if (i.koppel) u.push(`Verliefd: ${lijst(i.koppel.map(n))}.`);
    if (i.gezien?.length) u.push(i.gezien.map((g) => `${n(g.wie)}: ${g.wolf ? 'wolf' : 'geen wolf'}`).join(', '));
    if (i.drank) u.push(`Redmiddel ${i.drank.red ? 'nog vol' : 'op'}, gif ${i.drank.gif ? 'nog vol' : 'op'}.`); return u;
  }
  kijk(t, s) { return el('main', {}, el('div', { class: 'midden' }, el('h2', {}, t), s && el('p', {}, s))); }

  // ---------- fases ----------
  f_lobby(b, ik) {
    const leider = b.leider === ik.id, n = b.spelers.length, S = b.samenstelling, m = el('main', {}, el('div', {}, el('h2', {}, 'Je woont in het dorp'), el('p', { style: 'margin-top:8px' }, leider ? 'Jij bent de spelleider. Start zodra iedereen er is.' : `${this.p(b.leider)?.naam || 'De spelleider'} start het spel.`)));
    m.append(el('ul', { class: 'lijst' }, b.spelers.map((p) => el('li', { k: p.kleur }, pop(p), el('span', {}, p.naam), el('small', {}, p.id === b.leider ? 'spelleider' : p.bot ? 'computer' : p.online ? '' : 'even weg'), leider && p.id !== ik.id ? el('button', { onclick: () => this.stuur({ soort: 'leider', wat: 'weg', wie: p.id }), 'aria-label': `${p.naam} verwijderen` }, 'Weg') : null))));
    if (leider) {
      const O = b.opties, zet = (opties) => this.stuur({ soort: 'leider', wat: 'opties', opties }), P = [60, 120, 180, 300, 420], pi = P.indexOf(O.praattijd), stap = (min, t, plus) => el('div', { class: 'stap' }, el('button', { onclick: min, 'aria-label': 'Minder' }, '−'), el('b', {}, t), el('button', { onclick: plus, 'aria-label': 'Meer' }, '+'));
      const rol = (aan, t, s, f) => el('button', { class: 'optie', role: 'switch', 'aria-checked': String(aan), onclick: f }, el('span', {}, t, s && el('small', {}, s)), el('i', { class: 'schuif' }));
      m.append(el('button', { class: 'knop stil', onclick: () => this.stuur({ soort: 'leider', wat: 'bot' }), disabled: n >= 16 }, 'Computerspeler erbij'), el('div', {}, el('h3', { style: 'font-size:30px;margin-bottom:10px' }, 'Spelregels'),
        el('div', { class: 'optie' }, el('span', {}, 'Weerwolven'), stap(() => zet({ wolven: Math.max(1, S.wolven - 1) }), S.wolven, () => zet({ wolven: S.wolven + 1 }))),
        SPECIALS.map((r) => rol(S.bijzonder.includes(r), ROLES[r].naam, ROLES[r].kort, () => { const nu = O.rollen ?? S.bijzonder; zet({ rollen: nu.includes(r) ? nu.filter((x) => x !== r) : [...nu, r] }); })),
        el('div', { class: 'optie' }, el('span', {}, 'Praattijd'), stap(() => zet({ praattijd: P[Math.max(0, pi - 1)] }), `${O.praattijd / 60} min`, () => zet({ praattijd: P[Math.min(4, pi + 1)] }))),
        rol(O.toonRol, 'Rol tonen als iemand weg is', 'Uit maakt het spel moeilijker.', () => zet({ toonRol: !O.toonRol })), rol(O.voorlezen, 'Tv leest voor', 'Met de stem van de browser op de tv.', () => zet({ voorlezen: !O.voorlezen }))));
      m.append(el('div', { class: 'voet' }, el('button', { class: 'knop', disabled: n < 4, onclick: () => this.stuur({ soort: 'leider', wat: 'start' }) }, n < 4 ? `Nog ${4 - n} ${4 - n === 1 ? 'speler' : 'spelers'} nodig` : `Start met ${n} spelers`)));
    } return m;
  }
  f_rollen(b, ik) {
    return el('main', {}, el('h2', { style: 'text-align:center' }, 'Dit ben jij'), this.rolkaart(b), el('div', { class: 'voet' }, el('button', { class: 'knop', 'data-klaar': true, disabled: ik.klaar || !this.gezienRol, onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: true }) }, ik.klaar ? 'Wachten op de rest' : 'Ik weet wie ik ben')));
  }
  dood(b, ik) {
    const m = el('main', {}, el('div', {}, el('h2', {}, 'Je spookt nog even rond'), el('p', { style: 'margin-top:8px' }, 'Jij ziet nu alles. Niets verklappen!')));
    m.append(el('ul', { class: 'lijst' }, b.spelers.map((p) => el('li', { k: p.kleur, style: p.leeft ? null : 'opacity:.5' }, pop(p), el('span', {}, p.naam), el('small', {}, ROLES[ik.alles?.[p.id]]?.naam || '')))));
    return m;
  }
  raster(b, v, { stand = {}, kies }) {
    const uit = v.uit.map((id) => this.p(id)); return el('div', { class: 'raster' + (uit.length > 9 ? ' vier' : '') }, uit.map((p) => el('button', { type: 'button', class: this.keus.includes(p.id) ? 'gekozen' : null, 'aria-pressed': String(this.keus.includes(p.id)), k: p.kleur, onclick: () => kies(p.id) }, pop(p), el('span', {}, p.naam), stand[p.id] ? el('small', {}, stand[p.id]) : null)));
  }
  kiesScherm(b, ik, titel, uitleg, o = {}) {
    const v = ik.vraag, klaar = ik.klaar && !this.wijzig, n = v.aantal;
    const kies = (id) => { if (klaar) { this.wijzig = true; this.keus = []; } this.keus = this.keus.includes(id) ? this.keus.filter((x) => x !== id) : [...this.keus, id].slice(-n); this.teken(); };
    const vol = this.keus.length === n && this.keus[0] !== '-';
    return el('main', {}, el('div', {}, el('h2', {}, titel), el('p', { class: 'uitleg', style: 'margin-top:8px' }, uitleg)), b.fase.naam === 'stem' ? this.boekje(b, ik) : null, this.raster(b, v, { ...o, kies }),
      el('div', { class: 'voet' }, v.niemand ? el('button', { class: 'knop stil', disabled: klaar && this.keus[0] === '-', onclick: () => { this.keus = ['-']; this.wijzig = false; this.stuur({ soort: 'invoer', fase: b.fase.id, niemand: true }); } }, klaar && this.keus[0] === '-' ? 'Je stemt op niemand' : 'Niemand wegsturen') : null,
        el('button', { class: 'knop', disabled: klaar || !vol, onclick: () => { this.wijzig = false; this.stuur({ soort: 'invoer', fase: b.fase.id, keus: this.keus }); } }, klaar ? 'Gekozen. Tik op een ander om te wisselen' : vol ? `Kies ${lijst(this.keus.map((x) => this.p(x).naam))}` : n === 2 ? 'Kies twee mensen' : 'Kies iemand')));
  }
  f_nacht(b, ik) { return ik.leeft ? this.kijk('De nacht valt', 'Houd je telefoon bij de hand.') : this.dood(b, ik); }
  f_lied(b, ik) { return !ik.leeft ? this.dood(b, ik) : this.kiesScherm(b, ik, 'Kies er twee', ik.rol === 'speelman' ? 'Wie worden er vannacht verliefd? Je mag jezelf kiezen.' : 'Welke twee zouden een mooi stel zijn? Dit is alleen voor jou.'); }
  // De nacht in: waar ga je heen? Wolven kiezen eerst samen een prooi.
  f_kies(b, ik) {
    if (!ik.leeft) return this.dood(b, ik);
    const v = ik.vraag, k = ik.keus || {}, naam = (id) => this.p(id)?.naam, wolf = !!v.prooi, stuur = (o) => this.stuur({ soort: 'invoer', fase: b.fase.id, ...o });
    if (wolf && (!k.prooi || this.andereProoi)) {
      const stand = {}; for (const [w, op] of Object.entries(ik.roedelKeus || {})) if (w !== ik.id) stand[op] = stand[op] ? stand[op] + ', ' + naam(w) : naam(w);
      this.keus = k.prooi ? [k.prooi] : [];
      return el('main', {}, el('div', {}, el('h2', {}, 'Kies iemand'), el('p', { class: 'uitleg', style: 'margin-top:8px' }, ik.roedel.length > 1 ? 'Wie pakt de roedel vannacht? Je ziet wat je maatjes kiezen. Eén van jullie gaat erop af.' : 'Wie pak je vannacht?')), this.raster(b, { uit: v.prooi }, { stand, kies: (id) => { this.andereProoi = false; stuur({ prooi: id }); this.teken(); } }));
    }
    const nu = this.wat ?? k.wat, wie = nu === k.wat ? k.wie : null, T = {
      klus: [v.klus?.tekst, wolf ? 'Een nepklusje, dus een alibi. Na elke twee krijg je een smoes.' : 'Geheim klusje. Na elke twee krijg je een tip over de wolven.'],
      bezoek: ['Ga bij iemand langs', 'Je merkt of die thuis is, en soms wie er rondsluipt.'],
      thuis: [v.nest ? 'Blijf binnen' : 'Blijf thuis', 'Je ziet alleen wie er bij je aanklopt.'],
      toren: ['Kijk naar de sterren', 'Je loopt naar de toren en ziet of iemand een wolf is.'],
      licht: ['Bewaak een huis', 'Je loopt erheen en laat daar kaarsvet achter.' + (ik.laatsteLicht && this.p(ik.laatsteLicht)?.leeft ? ` Niet weer bij ${ik.laatsteLicht === ik.id ? 'jezelf' : naam(ik.laatsteLicht)}.` : '')],
    };
    const lijstVan = { bezoek: v.uit, toren: v.uit, licht: v.licht }[nu], m = el('main', {}, el('div', {}, el('h2', {}, 'Waar ga je heen?'), el('p', { class: 'uitleg', style: 'margin-top:8px;min-height:0' }, 'Wie op straat is, kan gezien worden.')));
    if (wolf) m.append(el('button', { type: 'button', class: 'strook', onclick: () => { this.andereProoi = true; this.teken(); } }, el('span', {}, 'Jullie prooi: ', el('b', {}, naam(k.prooi))), el('em', {}, 'Wijzig')));
    if (v.nest) m.append(el('div', { class: 'nest' }, el('p', {}, `Waar slapen jij en ${naam(ik.geliefde)} vannacht? Jullie kiezen samen.`), el('div', {}, v.nest.slice().sort((x) => (x === ik.id ? -1 : 1)).map((x) => el('button', { type: 'button', class: ik.nest === x ? 'gekozen' : null, 'aria-pressed': String(ik.nest === x), onclick: () => stuur({ nest: x }) }, x === ik.id ? 'Bij mij' : `Bij ${naam(x)}`)))));
    m.append(el('div', { class: 'keuzes' }, v.knoppen.map((x) => el('button', { type: 'button', class: nu === x ? 'gekozen' : null, 'aria-pressed': String(nu === x), onclick: () => { this.wat = x; if (x === 'klus' || x === 'thuis') stuur({ wat: x }); this.teken(); if (x !== 'klus' && x !== 'thuis') this.w.querySelector('.raster')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, T[x][0], el('small', {}, T[x][1])))));
    if (lijstVan) { this.keus = wie ? [wie] : []; m.append(this.raster(b, { uit: lijstVan }, { kies: (id) => { stuur({ wat: nu, wie: id }); this.teken(); } })); }
    m.append(el('p', { class: 'staat' }, lijstVan && !wie ? 'Tik op wie je bedoelt.' : ik.klaar ? 'Gekozen. Je mag nog wisselen tot de nacht verder gaat.' : 'Kies wat je vannacht doet.')); return m;
  }
  // Notities van één nacht, of van alle nachten met de nieuwste bovenaan.
  notities(b, ik, ronde) {
    const naam = (id) => (id === ik.id ? 'jou' : this.p(id)?.naam || '?'), N = ik.notities || [], r = ronde ? [ronde] : [...new Set(N.map((n) => n.ronde))].sort((x, y) => y - x);
    return r.map((x) => el('div', { class: 'nacht' }, ronde ? null : el('h3', {}, `Nacht ${x}`), N.filter((n) => n.ronde === x).map((n) => el('p', { class: ['tip', 'smoes', 'schim', 'betrapt'].includes(n.k) ? 'sterk' : null }, zin(n, naam)))));
  }
  boekje(b, ik) {
    if (!ik.notities?.length) return null;
    return this.vasthoud('button', { class: 'geheim laag' }, el('b', {}, 'Houd vast voor je notities'), (aan) => { this.w.querySelector('.boek')?.remove(); if (aan) this.w.append(el('div', { class: 'blad boek' }, el('h2', {}, 'Wat jij zag'), this.notities(b, ik))); });
  }
  f_brouw(b, ik) {
    if (!ik.leeft) return this.dood(b, ik); const v = ik.vraag, naam = (id) => (id === ik.id ? 'jou' : this.p(id)?.naam), eerst = [];
    if (ik.ster) eerst.push(`De sterren zeggen: ${naam(ik.ster.wie)} is ${ik.ster.wolf ? 'een weerwolf!' : 'geen weerwolf.'}`);
    if (ik.rol === 'kruidenmenger') eerst.push(ik.prooi ? `De wolven grepen ${naam(ik.prooi)}.` : 'Vannacht viel er niemand ten prooi.');
    if (ik.geliefde && b.ronde === 1) eerst.push(`Je bent verliefd op ${naam(ik.geliefde)}.`);
    // Voor iedereen even lang, even licht en zonder geluid. Wie loslaat, kijkt straks verder waar hij was.
    if (this.filmFase !== b.fase.id) { this.filmFase = b.fase.id; this.film = new Nachtfilm({ notities: (ik.notities || []).filter((n) => n.ronde === b.ronde), ster: ik.ster, eerst, ik: this.p(ik.id), speler: (id) => this.p(id), zin: (n) => zin(n, (id) => (id === ik.id ? 'jou' : this.p(id)?.naam || '?')) }); }
    const film = this.film, vak = this.vasthoud('button', { class: 'geheim' }, el('b', {}, film.klaar ? 'Houd vast om nog eens te kijken' : film.t ? 'Houd vast om verder te kijken' : 'Houd vast: wat zag je vannacht?'), (aan) => { this.w.querySelector('.film')?.remove(); if (aan) this.w.append(film.begin()); else { film.stop(); vak.firstChild.textContent = film.klaar ? 'Houd vast om nog eens te kijken' : 'Houd vast om verder te kijken'; } });
    const m = el('main', {}, el('h2', {}, 'Midden in de nacht'), vak);
    if (v.soort === 'brouw') {
      const T = { red: `Red ${ik.prooi === ik.id ? 'jezelf' : naam(ik.prooi)}`, gif: 'Geef iemand gif', niets: 'Doe vannacht niets' }, nu = this.knop ?? ik.keus?.[0], kies = (k) => { this.knop = k; if (k === 'gif') this.keus = []; else this.stuur({ soort: 'invoer', fase: b.fase.id, knop: k }); this.teken(); };
      m.append(el('div', { class: 'keuzes' }, v.knoppen.map((k) => el('button', { type: 'button', class: nu === k ? 'gekozen' : null, 'aria-pressed': String(nu === k), onclick: () => kies(k) }, T[k], k === 'red' ? el('small', {}, 'Er blijven flesjes achter in dat huis.') : null))));
      if (nu === 'gif') { if (!this.keus.length && ik.keus?.[0] === 'gif') this.keus = [ik.keus[1]]; m.append(this.raster(b, v, { kies: (id) => { this.keus = [id]; this.stuur({ soort: 'invoer', fase: b.fase.id, knop: 'gif', doel: id }); this.teken(); } })); }
    } else {
      this.keus = ik.keus || [];
      m.append(el('p', { class: 'uitleg', style: 'min-height:0' }, 'Wie verdenk je nu het meest? Alleen jij ziet dit. Aan het eind wint de beste speurneus een vermelding.'), this.raster(b, v, { kies: (id) => { this.stuur({ soort: 'invoer', fase: b.fase.id, keus: [id] }); this.teken(); } }));
    }
    m.append(el('p', { class: 'staat' }, ik.klaar ? 'Je keuze staat vast zodra de zon opkomt.' : 'Lees, en kies daarna.')); return m;
  }
  f_ochtend(b, ik) { return ik.leeft ? this.kijk('De zon komt op', 'Kijk naar de tv. Vertel straks wat je zag, of juist niet.') : this.dood(b, ik); }
  f_dag(b, ik) {
    if (!ik.leeft) return this.dood(b, ik); const l = b.spelers.filter((p) => p.leeft).length, kl = b.klaar.length, leider = b.leider === ik.id;
    return el('main', {}, el('div', { class: 'midden' }, el('p', {}, 'Nog te praten'), el('div', { class: 'tijd', 'data-tijd': true }, ''), el('p', {}, `${kl} van de ${l} willen stemmen`), leider ? el('button', { class: 'knop stil', onclick: () => this.stuur({ soort: 'leider', wat: 'langer' }) }, 'Een minuut langer') : null), this.boekje(b, ik), el('div', { class: 'voet' }, el('button', { class: 'knop', onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: !ik.klaar }) }, ik.klaar ? 'Toch nog even praten' : 'Ik ben klaar om te stemmen'), leider ? el('button', { class: 'knop stil', onclick: () => this.stuur({ soort: 'leider', wat: 'stemmen' }) }, 'Nu stemmen, voor iedereen') : null));
  }
  f_stem(b, ik) { return ik.leeft ? this.kiesScherm(b, ik, 'Wie moet weg?', b.fase.data.uit ? 'Het stond gelijk. Kies nu tussen deze mensen.' : 'Iedereen ziet straks op tv waar jouw stem heen gaat.') : this.dood(b, ik); }
  f_uitslag(b, ik) { return this.kijk('De stemmen vliegen', 'Kijk naar de tv.'); }
  f_valk(b, ik) { return b.fase.data.van === ik.id ? this.kiesScherm(b, ik, 'Laat je valk los', 'Jij moet gaan. Wie neemt je valk mee?') : ik.leeft ? this.kijk('De valk is los', `${this.p(b.fase.data.van)?.naam} kiest nu iemand uit.`) : this.dood(b, ik); }
  f_valkuit(b, ik) { return this.kijk('De valk duikt', 'Kijk naar de tv.'); }
  f_einde(b, ik) {
    const won = b.fase.data.winnaars.includes(ik.id), t = { dorp: 'Het dorp is veilig', wolven: 'De wolven winnen', geliefden: 'De liefde wint', nar: 'De nar lacht het laatst', niemand: 'Niemand bleef over' }[b.fase.data.kant];
    return el('main', {}, el('div', {}, el('h2', {}, won ? 'Je hebt gewonnen!' : 'Je hebt verloren'), el('p', { style: 'margin-top:8px' }, t + '.')), el('ul', { class: 'lijst' }, b.spelers.map((p) => el('li', { k: p.kleur }, pop(p), el('span', {}, p.naam), el('small', {}, ROLES[p.rol]?.naam || '')))), b.leider === ik.id ? el('div', { class: 'voet' }, el('button', { class: 'knop', onclick: () => this.stuur({ soort: 'leider', wat: 'opnieuw' }) }, 'Nog een potje')) : null);
  }
  menu(b) {
    const dicht = () => { this.menuOpen = false; this.zeker = false; this.teken(); }, f = b.fase.naam;
    return el('div', { class: 'blad' }, el('h2', {}, 'Menu'), ['rollen', 'stem', 'valk'].includes(f) ? el('button', { class: 'knop stil', onclick: () => { this.stuur({ soort: 'leider', wat: 'verder' }); dicht(); } }, 'Niet langer wachten') : null, el('button', { class: 'knop stil', onclick: () => { if (!this.zeker) { this.zeker = true; return this.teken(); } this.stuur({ soort: 'leider', wat: 'stop' }); dicht(); } }, this.zeker ? 'Zeker weten? Tik nog een keer' : 'Stop dit potje'), el('button', { class: 'knop', onclick: dicht }, 'Terug naar het spel'));
  }
}
