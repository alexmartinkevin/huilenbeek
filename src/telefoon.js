// Het scherm op de telefoon. Tijdens de nacht ziet het er voor iedereen hetzelfde
// uit; wat geheim is, staat achter "houd vast om te lezen".
import { ROLES, SPECIALS, KLEUREN, KLEURNAAM, DENKTIJDEN, PRAATTIJDEN } from './roles.js';
import { zin, waar } from './notities.js';
import { Nachtfilm, warm } from './nachtfilm.js';
import { verslag } from './verslag.js';
import { deel, bestandsnaam } from './logboek.js';

export function el(tag, o = {}, ...k) {
  const e = document.createElement(tag);
  for (const [n, v] of Object.entries(o)) { if (v == null || v === false) continue; if (n === 'class') e.className = v; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'k') e.style.setProperty('--k', v); else e.setAttribute(n, v === true ? '' : v); }
  e.append(...k.flat(2).filter((x) => x != null && x !== false)); return e;
}
export const pop = (p) => el('img', { src: `img/pop-${p.fig ?? p.plek}.webp`, alt: '', k: p.kleur, draggable: 'false' });
const lijst = (n) => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' en ' + n[n.length - 1]);
const duur = (s) => (s < 60 ? `${s} sec` : `${String(s / 60).replace('.', ',')} min`);
const raven = (n) => (n ? `${n} ${n === 1 ? 'raaf' : 'raven'}` : '');
const tijd = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// De plaatjes van de tikopdracht, voor wie in een stap niets te kiezen heeft.
const PLAAT = {
  maan: ['de maan', '<path fill="#ffe2a0" d="M42 8a25 25 0 1 0 15 36A20 20 0 0 1 42 8z"/>'],
  ster: ['de ster', '<path fill="#ffd36a" d="m32 5 8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2z"/>'],
  boom: ['de boom', '<path fill="#8a5a3a" d="M28 44h8v15h-8z"/><path fill="#5fae6a" d="M32 4 50 27H42l13 19H9l13-19h-8z"/>'],
  huis: ['het huis', '<path fill="#d9694f" d="M32 6 60 31H4z"/><path fill="#f0dcae" d="M11 31h42v27H11z"/><path fill="#7a4c2c" d="M27 40h10v18H27z"/>'],
};
const KEER = ['', 'één keer', 'twee keer', 'drie keer'];

export class Telefoon {
  constructor(wortel, stuur, { bijNaam } = {}) { this.w = wortel; this.stuur = stuur; this.bijNaam = bijNaam; this.keus = []; this.st = null; this.status = 'verbinden'; this.gezienRol = false; wortel.classList.add('telefoon'); for (const n of ['selectstart', 'contextmenu', 'dragstart']) wortel.addEventListener(n, (e) => e.target.matches?.('input') || e.preventDefault()); this.teken(); this.tel = setInterval(() => this.klok(), 250); }
  zet(b) {
    const oud = this.st; this.eind = b.rest != null ? Date.now() + b.rest : null; this.st = b;
    if (!oud || oud.fase.id !== b.fase.id) { this.keus = Array.isArray(b.ik?.keus) ? b.ik.keus : []; this.knop = null; this.wat = null; this.anders = false; this.wijzig = false; this.getikt = 0; if (b.fase.naam === 'rollen') this.gezienRol = false; this.lees = false; this.verslagBlad = null; if (oud && ['kies', 'koppel', 'brouw', 'stem', 'verkiezing', 'opvolger'].includes(b.fase.naam)) navigator.vibrate?.(60); scrollTo?.(0, 0); }
    // Het dorp voor de nachtfilm staat al klaar voordat het nacht wordt.
    if (b.ik) warm(b.spelers.map(({ id, plek, fig, kleur }) => ({ id, plek, fig, kleur })));
    // Niet hertekenen terwijl iemand zijn kaart vasthoudt.
    const s = JSON.stringify([b.fase, b.spelers, b.klaar, b.ik, b.opties, b.leider, b.samenstelling, b.burgemeester, b.raven]); if (s === this.vorig) return; this.vorig = s; if (this.vast) { this.straks = true; return; } this.teken();
  }
  zetStatus(s) { if (s !== this.status) { this.status = s; if (!this.vast) this.teken(); } }
  fout(t) { this.w.querySelector('.melding')?.remove(); const m = el('div', { class: 'melding', role: 'alert' }, t); this.w.append(m); setTimeout(() => m.remove(), 4200); }
  p(id) { return this.st.spelers.find((q) => q.id === id); }
  // Hoeveel tijd is er nog? Staat bovenaan elk scherm waar je op tijd iets moet doen.
  rest(t = 'Nog') { return el('p', { class: 'rest' }, t + ' ', el('b', { 'data-tijd': true }, '')); }
  klok() { const t = this.w.querySelector('[data-tijd]'); if (t && this.eind) { const over = this.eind - Date.now(); t.textContent = tijd(over); t.classList.toggle('haast', over < 10500); } this.tien(); }
  // Nog tien seconden, en jij bent nog niet klaar? Dan zegt je telefoon dat één keer.
  tien() {
    const b = this.st, over = this.eind - Date.now(); if (!this.eind || !b?.ik?.vraag || b.ik.klaar || over > 10300 || over < 7000 || this.tienVan === b.fase.id) return; this.tienVan = b.fase.id; navigator.vibrate?.([80, 80, 80]); this.w.querySelector('.tien')?.remove(); const m = el('div', { class: 'melding tien', role: 'alert' }, 'Nog 10 seconden'); this.w.append(m); setTimeout(() => m.remove(), 3000);
  }

  teken() {
    const b = this.st, actief = document.activeElement?.matches?.('input') && this.w.contains(document.activeElement); if (actief && b && !b.ik) return;
    const balk = this.status === 'goed' ? null : el('div', { class: 'balk', role: 'status' }, { verbinden: 'Verbinden met het dorp…', 'geen-tv': 'De tv reageert niet. Staat het dorp nog aan?', weg: 'Geen verbinding. We proberen het opnieuw.' }[this.status]);
    const y = this.w.querySelector('.blad')?.scrollTop, moment = { nacht: 'nacht', kies: 'nacht', brouw: 'nacht', straat: 'nacht', einde: 'nacht', ochtend: 'dageraad' }[b?.ik && b.fase.naam] || 'dag', k = el('div', { class: `tel om-${moment}` }, balk);
    if (!b) k.append(el('main', {}, el('div', { class: 'midden' }, el('h2', {}, 'Huilenbeek'), el('p', {}, 'Even zoeken naar de tv.'))));
    else if (!b.ik) k.append(this.naamScherm(b)); else { k.append(this.kop(b)); const m = this['f_' + b.fase.naam]?.(b, b.ik) || this.kijk('Kijk naar de tv'); if (this.eind && !m.querySelector('[data-tijd]')) m.prepend(this.rest()); this.verderKnop(b, m); k.append(m); }
    // Op rustige schermen is het dorp helderder te zien dan achter een lijst of een keuze.
    if (k.querySelector('main>.midden')) k.classList.add('rust'); this.w.replaceChildren(k); if (this.menuOpen && b?.ik) { const m = this.menu(b); this.w.append(m); if (y) m.scrollTop = y; } if (this.rolVoor) { const m = this.rolkeuze(b); if (m) { this.w.append(m); if (y) m.scrollTop = y; } else this.rolVoor = null; } if (this.figOpen && b?.ik && b.fase.naam === 'lobby') { this.w.append(this.figuurkeuze(b)); if (y) this.w.querySelector('.figuurblad').scrollTop = y; } this.klok();
  }
  // De spelleider kan op elk scherm met iedereen door, ook als geest. Twee keer tikken, zodat het niet per ongeluk gaat.
  verderKnop(b, m) {
    if (b.leider !== b.ik.id || ['lobby', 'einde'].includes(b.fase.naam) || m.querySelector('[data-verder]')) return;
    const zeker = this.verderVan === b.fase.id, voet = m.querySelector('.voet') || m.appendChild(el('div', { class: 'voet' }));
    voet.append(el('button', { class: 'knop stil doorgaan' + (zeker ? ' zeker' : ''), 'data-verder': true, onclick: () => { clearTimeout(this.vt); if (zeker) { this.verderVan = null; return this.stuur({ soort: 'leider', wat: 'verder', fase: b.fase.id }); } this.verderVan = b.fase.id; this.vt = setTimeout(() => { this.verderVan = null; if (!this.vast) this.teken(); }, 4000); this.teken(); } }, zeker ? 'Zeker weten? Tik nog een keer' : 'Doorgaan, voor iedereen'));
  }
  naamScherm(b) {
    if (b.fase.naam !== 'lobby') return el('main', {}, el('div', { class: 'midden' }, el('h2', {}, 'Het spel is al bezig'), el('p', {}, 'Bij het volgende potje kun je meedoen. Laat deze pagina open.')));
    let oud = ''; try { oud = localStorage.getItem('hb-naam') || ''; } catch {}
    const i = el('input', { class: 'naam', maxlength: 14, placeholder: 'Je naam', value: this.naamNu ?? oud, autocomplete: 'given-name', 'aria-label': 'Je naam', oninput: () => { this.naamNu = i.value; zie(); } });
    const doe = () => { const n = i.value.trim(); if (!n) return i.focus(); if (this.fig == null) return; try { localStorage.setItem('hb-naam', n); } catch {} i.blur(); this.bijNaam?.(n); this.stuur({ soort: 'meedoen', naam: n, fig: this.fig }); };
    i.addEventListener('keydown', (e) => e.key === 'Enter' && i.blur());
    // Is het karakter intussen weg, dan moet je opnieuw kiezen.
    if (this.bezet(b, this.fig)) this.fig = null;
    const knop = el('button', { type: 'button', class: 'knop', onclick: doe }), zie = () => { knop.disabled = this.fig == null || !i.value.trim(); knop.textContent = !i.value.trim() ? 'Vul je naam in' : this.fig == null ? 'Kies een karakter' : 'Ga het dorp in'; }; zie();
    return el('main', {}, el('div', {}, el('h2', {}, 'Welkom in Huilenbeek'), el('p', { style: 'margin-top:8px' }, 'Wie kom jij hier spelen?')), i, el('h3', { style: 'font-size:28px' }, 'Kies je karakter'), this.figuren(b, (n) => { this.fig = n; zie(); }), el('div', { class: 'voet' }, knop));
  }
  // Heeft een ander mens dit karakter al? Een computerspeler geeft het zijne weg.
  bezet(b, n) { return n == null ? null : b.spelers.find((p) => p.fig === n && !p.bot && p.id !== b.ik?.id) || null; }
  figuren(b, kies) {
    const r = el('div', { class: 'raster vier figuren', role: 'radiogroup', 'aria-label': 'Kies je karakter' }, KLEUREN.map((k, n) => { const wie = this.bezet(b, n); return el('button', { type: 'button', role: 'radio', k, disabled: !!wie, class: this.fig === n ? 'gekozen' : null, 'aria-checked': String(this.fig === n), 'aria-label': `Karakter ${KLEURNAAM[n].toLowerCase()}${wie ? `, al gekozen door ${wie.naam}` : ''}`, onclick: (e) => { [...r.children].forEach((x) => { const a = x === e.currentTarget; x.classList.toggle('gekozen', a); x.setAttribute('aria-checked', String(a)); }); kies(n); } }, pop({ fig: n, kleur: k }), wie ? el('small', {}, wie.naam) : null); })); return r;
  }
  // In de lobby mag je nog van karakter wisselen.
  figuurkeuze(b) {
    const dicht = () => { this.figOpen = false; this.teken(); }; this.fig = this.p(b.ik.id).fig;
    return el('div', { class: 'blad figuurblad' }, el('h2', {}, 'Kies je karakter'), this.figuren(b, (n) => { this.stuur({ soort: 'meedoen', fig: n }); dicht(); }), el('button', { class: 'knop stil', onclick: dicht }, 'Terug'));
  }
  kop(b) {
    const p = this.p(b.ik.id); if (!p) return el('div');
    return el('div', { class: 'kop', k: p.kleur }, pop(p), el('b', {}, p.naam, b.burgemeester === p.id ? el('small', {}, 'Burgemeester') : null), b.ik.rol && b.fase.naam !== 'rollen' && b.fase.naam !== 'einde' ? this.vasthoud('button', {}, 'Mijn rol', (aan) => { this.w.querySelector('.rolblad')?.remove(); if (aan) this.w.append(el('div', { class: 'blad rolblad', style: 'place-content:center' }, this.rolkaart(b, true))); }) : null, b.leider === b.ik.id && b.fase.naam !== 'lobby' ? el('button', { onclick: () => { this.menuOpen = true; this.teken(); } }, 'Menu') : null);
  }
  // Knop die alleen iets toont zolang je hem ingedrukt houdt.
  vasthoud(tag, o, inhoud, bij) {
    let sinds = 0, kort = false; const aan = (e) => { this.vast = true; sinds = Date.now(); bij(true, e.currentTarget); };
    const uit = (e) => { if (!this.vast) return; kort = e?.type === 'pointerup' && Date.now() - sinds < 300; this.vast = false; bij(false); if (kort) this.fout('Houd je vinger op de knop om te kijken.'); removeEventListener('pointerup', uit); removeEventListener('pointercancel', uit); removeEventListener('blur', uit); if (this.straks) { this.straks = false; this.teken(); } };
    const k = el(tag, { type: 'button', ...o, onpointerdown: (e) => { e.preventDefault(); if (this.vast) return; aan(e); addEventListener('pointerup', uit); addEventListener('pointercancel', uit); addEventListener('blur', uit); }, onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !this.vast) { e.preventDefault(); aan(e); } }, onkeyup: () => uit(), oncontextmenu: (e) => e.preventDefault() }, inhoud);
    // Een iPhone gaat bij vasthouden tekst selecteren en breekt het kijken dan af. Alleen dit houdt dat echt tegen.
    k.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); return k;
  }
  rolkaart(b, open) {
    const R = ROLES[b.ik.rol], extra = this.weet(b);
    const inh = el('div', {}, el('div', { class: 'rug' }, el('div', { class: 'maan' }), 'Houd vast om te kijken'), el('div', { class: 'voor' }, el('img', { src: `img/rol-${b.ik.rol}.webp`, alt: '', draggable: 'false' }), el('h2', {}, R.naam), el('p', {}, R.uitleg), ...extra.map((x) => el('p', {}, el('b', {}, x)))));
    if (open) return el('div', { class: 'rolkaart open' }, inh); let kaart;
    kaart = this.vasthoud('button', { class: 'rolkaart', 'aria-label': 'Houd vast om je rol te zien' }, inh, (aan) => { kaart.classList.toggle('open', aan); clearTimeout(this.rt); if (aan && !this.gezienRol) this.rt = setTimeout(() => { this.gezienRol = true; const kn = this.w.querySelector('[data-klaar]'); if (kn) kn.disabled = false; }, 500); }); return kaart;
  }
  weet(b) {
    const i = b.ik, n = (id) => this.p(id)?.naam, u = [];
    if (i.roedel) { const a = i.roedel.filter((x) => x !== i.id); u.push(a.length ? `Je roedel: ${lijst(a.map(n))}` : 'Je bent de enige wolf.'); }
    if (i.geliefde) u.push(`Je bent verliefd op ${n(i.geliefde)}.`); if (i.koppel) u.push(`Verliefd: ${lijst(i.koppel.map(n))}.`);
    if (i.gehad?.length) u.push(`Al gekozen: ${lijst(i.gehad.map((x) => (x === i.id ? 'je eigen huis' : n(x))))}.`);
    if (i.verstopt) u.push('Je hebt je al een keer verstopt.'); if (i.bezocht) u.push('Je bent al een keer op bezoek geweest.');
    if (i.drank) u.push(`Redmiddel ${i.drank.red ? 'nog vol' : 'op'}, gif ${i.drank.gif ? 'nog vol' : 'op'}.`); return u;
  }
  kijk(t, s) { return el('main', {}, el('div', { class: 'midden' }, el('h2', {}, t), s && el('p', {}, s))); }

  // ---------- fases ----------
  f_lobby(b, ik) {
    const leider = b.leider === ik.id, n = b.spelers.length, S = b.samenstelling, m = el('main', {}, el('div', {}, el('h2', {}, 'Je woont in het dorp'), el('p', { style: 'margin-top:8px' }, leider ? 'Jij bent de spelleider. Start zodra iedereen er is.' : `${this.p(b.leider)?.naam || 'De spelleider'} start het spel.`)));
    if (b.opties.testen) m.append(el('p', { class: 'test' }, el('b', {}, 'Testpotje. '), leider ? 'Tik op een rol om die te kiezen. De anderen zien wel dat het een testpotje is, maar niet wie wat krijgt.' : 'De spelleider kan rollen kiezen en weet dus misschien wie jij bent.'));
    m.append(el('button', { class: 'knop stil', onclick: () => { this.figOpen = true; this.teken(); } }, 'Ander karakter kiezen'));
    m.append(el('ul', { class: 'lijst' }, b.spelers.map((p) => el('li', { k: p.kleur }, pop(p), el('span', {}, p.naam), el('small', {}, p.id === b.leider ? 'spelleider' : p.bot ? 'computer' : p.online ? '' : 'even weg'), ik.wensen ? el('button', { class: 'rolknop', onclick: () => { this.rolVoor = p.id; this.teken(); }, 'aria-label': `Rol van ${p.naam}: ${ik.wensen[p.id] ? ROLES[ik.wensen[p.id]].naam : 'door het lot'}` }, ik.wensen[p.id] ? ROLES[ik.wensen[p.id]].naam : 'Lot') : null, leider && p.id !== ik.id ? el('button', { onclick: () => this.stuur({ soort: 'leider', wat: 'weg', wie: p.id }), 'aria-label': `${p.naam} verwijderen` }, 'Weg') : null))));
    if (leider) {
      const O = b.opties, zet = (opties) => this.stuur({ soort: 'leider', wat: 'opties', opties }), tijden = (t, s, naam, P) => { const i = P.indexOf(O[naam]); return el('div', { class: 'optie' }, el('span', {}, t, el('small', {}, s)), stap(() => zet({ [naam]: P[Math.max(0, i - 1)] }), duur(O[naam]), () => zet({ [naam]: P[Math.min(P.length - 1, i + 1)] }))); }, stap = (min, t, plus) => el('div', { class: 'stap' }, el('button', { onclick: min, 'aria-label': 'Minder' }, '−'), el('b', {}, t), el('button', { onclick: plus, 'aria-label': 'Meer' }, '+'));
      const rol = (aan, t, s, f) => el('button', { class: 'optie', role: 'switch', 'aria-checked': String(aan), onclick: f }, el('span', {}, t, s && el('small', {}, s)), el('i', { class: 'schuif' }));
      m.append(el('button', { class: 'knop stil', onclick: () => this.stuur({ soort: 'leider', wat: 'bot' }), disabled: n >= 16 }, 'Computerspeler erbij'), el('div', {}, el('h3', { style: 'font-size:30px;margin-bottom:10px' }, 'Spelregels'),
        el('div', { class: 'optie' }, el('span', {}, 'Weerwolven'), stap(() => zet({ wolven: Math.max(1, S.wolven - 1) }), S.wolven, () => zet({ wolven: S.wolven + 1 }))),
        SPECIALS.map((r) => rol(S.bijzonder.includes(r), ROLES[r].naam, ROLES[r].kort, () => { const nu = (!O.testen && O.rollen) || S.bijzonder; zet({ rollen: nu.includes(r) ? nu.filter((x) => x !== r) : [...nu, r] }); })),
        tijden('Bedenktijd', 'Voor elke keuze en elk kijkmoment.', 'denktijd', DENKTIJDEN), tijden('Praattijd', 'Voor het gesprek overdag.', 'praattijd', PRAATTIJDEN),
        el('div', { class: 'optie hoog' }, el('span', {}, 'Raven van geesten', el('small', {}, { geen: 'Het dorp ziet geen raven. Geesten raden ’s nachts wel wie een wolf is, voor de prijs van slimste geest.', alle: 'Elke geest stuurt één raaf. Je ziet dus hoeveel geesten iemand verdenken.', een: 'Hoogstens één raaf per huis, ook als meer geesten diegene verdenken. Moeilijker voor het dorp.' }[O.raven])), el('div', { class: 'drie', role: 'radiogroup', 'aria-label': 'Raven van geesten' }, [['geen', 'Geen'], ['alle', 'Elke geest één'], ['een', 'Eén per huis']].map(([k, t]) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(O.raven === k), onclick: () => zet({ raven: k }) }, t)))),
        el('div', { class: 'optie hoog' }, el('span', {}, 'Op bezoek gaan', el('small', {}, O.bezoek === 'een' ? 'Iedereen mag één keer in het hele spel op bezoek.' : 'Iedereen mag elke nacht op bezoek.')), el('div', { class: 'drie twee', role: 'radiogroup', 'aria-label': 'Op bezoek gaan' }, [['elke', 'Elke nacht'], ['een', 'Eén keer per spel']].map(([k, t]) => el('button', { type: 'button', role: 'radio', 'aria-checked': String((O.bezoek || 'elke') === k), onclick: () => zet({ bezoek: k }) }, t)))),
        rol(O.toonRol, 'Rollen tonen', O.toonRol ? 'Iedereen ziet de rol van wie sterft of wordt weggestemd.' : 'Geen enkele rol is te zien tot het einde van het spel.', () => zet({ toonRol: !O.toonRol })), rol(O.uitleg, 'Uitlegfilmpje vooraf', 'Voor wie het spel nog niet kent. Het duurt ruim twee minuten.', () => zet({ uitleg: !O.uitleg })), rol(O.rolfilm, 'Rollenfilmpje vooraf', 'Laat van elke rol zien wat die kan. Het duurt bijna twee minuten.', () => zet({ rolfilm: !O.rolfilm })), rol(O.voorlezen, 'Verteller op de tv', 'Een ingesproken stem vertelt het verhaal mee.', () => zet({ voorlezen: !O.voorlezen })), rol(O.testen, 'Testpotje', 'Kies zelf welke rol iedereen krijgt, ook jijzelf.', () => { zet({ testen: !O.testen }); if (!O.testen) scrollTo({ top: 0, behavior: 'smooth' }); })));
      m.append(el('div', { class: 'voet' }, el('button', { class: 'knop', disabled: n < 4, onclick: () => this.stuur({ soort: 'leider', wat: 'start' }) }, n < 4 ? `Nog ${4 - n} ${4 - n === 1 ? 'speler' : 'spelers'} nodig` : `Start met ${n} spelers`)));
    } return m;
  }
  // Testpotje: de spelleider kiest voor één speler een rol.
  rolkeuze(b) {
    const p = this.p(this.rolVoor), W = b?.ik?.wensen; if (!p || !W) return null;
    const dicht = () => { this.rolVoor = null; this.teken(); }, nu = W[p.id] || null;
    const knop = (r, t, s) => el('button', { class: 'optie', role: 'radio', 'aria-checked': String(nu === r), onclick: () => { this.stuur({ soort: 'leider', wat: 'wens', wie: p.id, rol: r }); dicht(); } }, r ? el('img', { src: `img/rol-${r}.webp`, alt: '' }) : el('i', { class: 'lot' }, '?'), el('span', {}, t, s && el('small', {}, s)), nu === r ? el('b', {}, 'Gekozen') : null);
    return el('div', { class: 'blad rolkeuze' }, el('h2', {}, p.id === b.ik.id ? 'Welke rol krijg jij?' : `Welke rol krijgt ${p.naam}?`),
      el('div', { role: 'radiogroup' }, knop(null, 'Het lot beslist'), Object.keys(ROLES).map((r) => { const ander = SPECIALS.includes(r) && b.spelers.find((q) => q.id !== p.id && W[q.id] === r); return knop(r, ROLES[r].naam, ander ? `Nu voor ${ander.naam}` : null); })),
      el('button', { class: 'knop stil', onclick: dicht }, 'Terug'));
  }
  // Het uitlegfilmpje speelt op de tv. Daarna worden de rollen verdeeld.
  f_uitleg(b, ik) { const m = this.kijk(b.fase.data.deel === 'rollen' ? 'Dit zijn de rollen' : 'Zo werkt het spel', 'Kijk naar de tv. Daarna krijg je hier je geheime rol.'); if (b.leider === ik.id) m.append(el('div', { class: 'voet' }, el('button', { class: 'knop stil', 'data-verder': true, onclick: () => this.stuur({ soort: 'leider', wat: 'verder', fase: b.fase.id }) }, 'Filmpje overslaan'))); return m; }
  // Na de filmpjes en voor elke nacht: pas als iedereen tikt, gaat het dorp verder.
  f_gereed(b, ik) {
    const nacht = b.fase.data.voor === 'nacht', L = b.spelers.filter((p) => p.leeft), n = b.klaar.filter((x) => this.p(x)?.leeft).length, leider = b.leider === ik.id;
    const verder = leider ? el('button', { class: 'knop stil', 'data-verder': true, onclick: () => this.stuur({ soort: 'leider', wat: 'verder', fase: b.fase.id }) }, nacht ? 'Nu naar bed, voor iedereen' : 'Nu beginnen, voor iedereen') : null;
    if (!ik.leeft) { const m = this.dood(b, ik); if (verder) m.append(el('div', { class: 'voet' }, verder)); return m; }
    return el('main', {}, el('div', { class: 'midden' }, el('h2', {}, nacht ? 'Klaar om naar bed te gaan?' : 'Klaar om te beginnen?'), el('p', {}, nacht ? 'Zodra iedereen tikt, valt de nacht.' : 'Is alles duidelijk? Vraag het nu. Daarna krijg je hier je geheime rol.'), el('p', {}, `${n} van de ${L.length} zijn klaar`)), nacht ? this.boekje(b, ik) : null,
      el('div', { class: 'voet' }, el('button', { class: 'knop', onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: !ik.klaar }) }, ik.klaar ? 'Wacht, toch nog niet' : nacht ? 'Ik ga naar bed' : 'Ik ben er klaar voor'), verder));
  }
  f_rollen(b, ik) {
    return el('main', {}, el('h2', { style: 'text-align:center' }, 'Dit ben jij'), this.rolkaart(b), el('div', { class: 'voet' }, el('button', { class: 'knop', 'data-klaar': true, disabled: ik.klaar || !this.gezienRol, onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: true }) }, ik.klaar ? 'Wachten op de rest' : 'Ik weet wie ik ben')));
  }
  // Wie dood is, speelt 's nachts verder. Rollen van levenden blijven ook voor een geest geheim.
  dood(b, ik) {
    const dag = ['ochtend', 'opvolger', 'gekozen', 'brief', 'dag', 'stem', 'uitslag'].includes(b.fase.naam), m = el('main', {}, el('div', {}, el('h2', {}, 'Je bent een geest'), el('p', { style: 'margin-top:8px' }, dag ? 'De levenden horen jou niet, dus praat niet mee over wie verdacht is. Bij de stemming kies jij wel mee. Die stem telt alleen voor de beste speurneus.' : 'Houd je telefoon bij de hand. Zo ga je het dorp in.')), this.boekje(b, ik));
    m.append(el('ul', { class: 'lijst' }, [...b.spelers].sort((x, y) => y.leeft - x.leeft).map((p) => el('li', { k: p.kleur, style: p.leeft ? null : 'opacity:.55' }, pop(p), el('span', {}, p.naam), el('small', {}, p.leeft ? [p.id === b.burgemeester && 'burgemeester', raven(b.raven?.[p.id])].filter(Boolean).join(', ') : ROLES[p.rol]?.naam || 'dood')))));
    return m;
  }
  raster(b, v, { stand = {}, maat = [], kies, keus = this.keus }) {
    const uit = v.uit.map((id) => this.p(id)); return el('div', { class: 'raster' + (uit.length > 9 ? ' vier' : '') }, uit.map((p) => el('button', { type: 'button', class: [keus.includes(p.id) && 'gekozen', maat.includes(p.id) && 'maat'].filter(Boolean).join(' ') || null, 'aria-pressed': String(keus.includes(p.id)), k: p.kleur, onclick: () => kies(p.id) }, pop(p), el('span', {}, p.naam), stand[p.id] ? el('small', {}, stand[p.id]) : null)));
  }
  kiesScherm(b, ik, titel, uitleg, o = {}) {
    const v = ik.vraag, klaar = ik.klaar && !this.wijzig, n = v.aantal;
    const kies = (id) => { if (klaar) { this.wijzig = true; this.keus = []; } this.keus = this.keus.includes(id) ? this.keus.filter((x) => x !== id) : [...this.keus, id].slice(-n); this.teken(); };
    const vol = this.keus.length === n && this.keus[0] !== '-';
    return el('main', {}, el('div', {}, el('h2', {}, titel), el('p', { class: 'uitleg', style: 'margin-top:8px' }, uitleg)), b.fase.naam === 'stem' ? this.ravenRegel(b) : null, b.fase.naam === 'stem' ? this.boekje(b, ik) : null, this.raster(b, v, { ...o, kies }),
      el('div', { class: 'voet' }, v.niemand ? el('button', { class: 'knop stil', disabled: klaar && this.keus[0] === '-', onclick: () => { this.keus = ['-']; this.wijzig = false; this.stuur({ soort: 'invoer', fase: b.fase.id, niemand: true }); } }, klaar && this.keus[0] === '-' ? 'Je stemt op niemand' : v.geest ? 'Ik weet het niet' : 'Niemand wegsturen') : null,
        el('button', { class: 'knop', disabled: klaar || !vol, onclick: () => { this.wijzig = false; this.stuur({ soort: 'invoer', fase: b.fase.id, keus: this.keus }); } }, klaar ? 'Gekozen. Tik op een ander om te wisselen' : vol ? `Kies ${lijst(this.keus.map((x) => this.p(x).naam))}` : n === 2 ? 'Kies twee mensen' : 'Kies iemand')));
  }
  // Het dorp kiest iemand die na elke stemming één briefje mag zien. Ook dit is geheim.
  f_verkiezing(b, ik) { return ik.leeft ? this.kiesScherm(b, ik, 'Kies een burgemeester', 'Wie vertrouw jij? De burgemeester ziet elke ochtend wat één willekeurige speler de dag ervoor stemde.') : this.dood(b, ik); }
  // Wie als burgemeester doodgaat of weg moet, wijst zelf een opvolger aan.
  f_opvolger(b, ik) { return ik.vraag ? this.kiesScherm(b, ik, 'Kies je opvolger', 'Jij was de burgemeester. Wie krijgt de ketting? Het hele dorp ziet wie je kiest. Kies je niemand, dan beslist het lot.') : ik.leeft ? this.kijk('Wie wordt de nieuwe burgemeester?', `${this.p(b.fase.data.oud)?.naam || 'De oude burgemeester'} kiest een opvolger. Kijk naar de tv.`) : this.dood(b, ik); }
  f_gekozen(b, ik) { const ben = b.fase.data.wie === ik.id; return ik.leeft ? this.kijk(b.fase.data.eerste ? 'Het dorp heeft gekozen' : 'Er is een opvolger', ben ? 'Kijk naar de tv. Elke ochtend na een stemming krijg jij één geheim briefje op je telefoon.' : 'Kijk naar de tv.') : this.dood(b, ik); }
  f_nacht(b, ik) { return ik.leeft ? this.kijk('De nacht valt', 'Houd je telefoon bij de hand.') : this.dood(b, ik); }
  // Overdag op het plein, voor de eerste nacht. Iedereen kiest er twee, maar alleen de keuze van de liefdesmaker telt.
  f_koppel(b, ik) { return ik.vraag.hoop ? this.kiesScherm(b, ik, 'Op wie hoop jij als koppel?', 'Kies er twee. Jouw keuze is voor de lol en heeft geen gevolgen.') : this.kiesScherm(b, ik, 'Kies een koppel', 'Jij bent de liefdesmaker. Deze twee worden verliefd. Je mag jezelf kiezen.'); }
  // Iedereen kan vasthouden om te kijken, ook wie niet verliefd is.
  f_hart(b, ik) {
    // Iedereen moet kijken, ook wie niet verliefd is. Zo verraadt niemand iets.
    const gekeken = this.hartGezien === b.fase.id, L = b.spelers.filter((p) => p.leeft), lief = ik.geliefde && this.p(ik.geliefde), l = b.ik.koppel?.map((id) => (id === ik.id ? 'jij' : this.p(id)?.naam));
    return el('main', {}, el('div', {}, el('h2', {}, 'Er hangt liefde in de lucht'), el('p', { class: 'uitleg', style: 'margin-top:8px' }, 'Ben jij verliefd? Laat niemand meekijken.')), this.vasthoud('button', { class: 'geheim' }, el('b', {}, 'Houd vast om te kijken'), (aan) => { this.w.querySelector('.boek')?.remove(); clearTimeout(this.ht); if (aan && !gekeken) this.ht = setTimeout(() => { this.hartGezien = b.fase.id; }, 500); if (!aan && this.hartGezien === b.fase.id && !gekeken) setTimeout(() => this.teken()); if (aan) this.w.append(el('div', { class: 'blad boek' }, el('h2', {}, lief ? `Jij bent verliefd op ${lief.naam}` : 'Jij bent niet verliefd'), lief ? el('p', {}, 'Kies elke nacht in welk huis je slaapt. Slapen jullie samen, dan overleven jullie de eerste aanval van de wolven. Sterft of vertrekt de één, dan gaat de ander mee.') : null, l ? el('p', {}, `Jouw koppel: ${lijst(l)}.`) : null)); }), ik.klaar ? el('p', { class: 'staat' }, `${b.klaar.filter((x) => this.p(x)?.leeft).length} van de ${L.length} hebben gekeken`) : null,
      el('div', { class: 'voet' }, el('button', { class: 'knop', disabled: !gekeken || ik.klaar, onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: true }) }, ik.klaar ? 'Wachten op de anderen' : gekeken ? 'Ik heb gekeken' : 'Kijk eerst of jij verliefd bent')));
  }
  // Niets te kiezen? Dan staat dat er meteen, met een kleine tikopdracht. Zo tikt toch iedereen.
  tikScherm(b, ik) {
    const v = ik.vraag, nog = v.keer - (this.getikt || 0), af = nog < 1, tik = (d) => { if (af || d !== v.ding) return; this.getikt = (this.getikt || 0) + 1; this.teken(); };
    return [el('div', {}, el('h2', {}, 'Je hebt nu niets te kiezen'), el('p', { class: 'uitleg', style: 'margin-top:8px;min-height:0' }, 'Tik even mee, dan valt niemand op. Het heeft geen gevolgen.')), el('p', { class: 'opdracht' }, af || nog < 1 ? 'Goed zo. Tik nu op Klaar.' : this.getikt ? `Nog ${KEER[nog]} op ${PLAAT[v.ding][0]}` : `Tik ${KEER[v.keer]} op ${PLAAT[v.ding][0]}`),
      el('div', { class: 'tikken' }, Object.entries(PLAAT).map(([d, [naam, vorm]]) => { const kn = el('button', { type: 'button', 'aria-label': naam, disabled: af, onclick: () => tik(d) }); kn.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${vorm}</svg>`; return kn; }))];
  }
  // Deel 1 van de nacht: iedereen kiest zelf wat hij doet en tikt daarna op Klaar. Tot die tik mag je
  // wisselen. De stappen zijn voor elke rol gelijk, zodat een buur niets aan je telefoon ziet.
  f_kies(b, ik) {
    const geest = !ik.leeft, v = ik.vraag, k = ik.keus || {}, naam = (id) => (id === ik.id ? 'jezelf' : id === 'toren' ? 'de sterrentoren' : this.p(id)?.naam), stuur = (o) => this.stuur({ soort: 'invoer', fase: b.fase.id, ...o });
    const huis = (id) => (id === 'toren' ? 'de sterrentoren' : id === ik.id ? 'je eigen huis' : `het huis van ${naam(id)}`), Kap = (t) => t[0].toUpperCase() + t.slice(1), kop = (t, u) => el('div', {}, el('h2', {}, t), u && el('p', { class: 'uitleg', style: 'margin-top:8px;min-height:0' }, u));
    const lief = v.bed && naam(ik.geliefde), bed = k.bed || ik.id, slaap = lief ? `Slapen in ${huis(bed)}` : geest ? 'Buiten blijven zweven' : 'Slapen';
    const plan = { thuis: slaap, wakker: 'Verstopt thuis kijken', bezoek: `Naar ${huis(k.wie)}`, toren: `In de sterrentoren de rol van ${naam(k.wie)} bekijken`, licht: `${naam(k.wie)} beschermen`, slot: `${Kap(huis(k.wie))} op slot`, jacht: `Op jacht in ${huis(k.wie)}` }[k.wat] + (lief && ['licht', 'slot'].includes(k.wat) ? `, en ${slaap.toLowerCase()}` : '');
    const roedel = Object.entries(ik.roedelKeus || {}).filter(([w]) => w !== ik.id), klaar = b.klaar.filter((x) => this.p(x)?.leeft).length, levend = b.spelers.filter((p) => p.leeft).length;
    if (ik.klaar) return el('main', {}, this.rest(), kop('Je plan ligt klaar', ik.vast ? 'De hele roedel tikte op Klaar. De keuze staat vast.' : 'Zolang nog niet iedereen klaar is, mag je wisselen.'), el('button', { type: 'button', class: 'strook', disabled: ik.vast, onclick: () => { this.wat = null; stuur({ klaar: false }); } }, el('span', {}, 'Jouw plan: ', el('b', {}, plan)), ik.vast ? null : el('em', {}, 'Wijzig')), el('p', { class: 'staat' }, `${klaar} van ${levend} zijn klaar. Zodra iedereen zover is, zie je hoe jouw nacht verliep.`));
    const nu = this.wat ?? k.wat, wie = nu === k.wat ? k.wie : null, stand = {};
    for (const [w, op] of roedel) stand[op] = stand[op] ? `${stand[op]}, ${naam(w)}` : naam(w);
    const T = {
      thuis: geest ? ['Blijf buiten zweven', 'Je ziet vannacht niets.'] : lief ? ['Alleen slapen', 'Je gebruikt je gave vannacht niet.'] : ['Blijf slapen', v.prooi ? 'Dan heb je een alibi.' : 'Je ziet wie er bij jou binnenkomt. Komen de wolven, dan sterf je.'],
      wakker: ['Verstop je in je eigen huis', 'Dit mag één keer per spel. Je bent veilig, niemand ziet jou en jij ziet wie er binnenkomt. Je stem telt morgen niet.' + (ik.rol === 'kruidenmenger' ? ' Je kunt vannacht ook niemand redden of vergiftigen.' : '')],
      bezoek: geest ? ['Zweef ergens naar binnen', 'Je ziet wie er vannacht zijn, en wie daarvan een wolf is. Niemand ziet jou.'] : ['Ga naar het huis van een ander', 'Je ziet wie er thuis is en wie er nog meer langskomt. Komen de wolven daar ook, dan sterf je. Je stem telt morgen niet.' + (b.opties.bezoek === 'een' ? ' Dit mag één keer per spel.' : '')],
      toren: ['Bekijk iemands rol', 'Je kiest één speler en ziet welke rol die heeft. Je bent vannacht dan vanzelf in de sterrentoren. Komen de wolven daar, dan sterf je.'],
      licht: ['Bescherm iemand', 'Een wolvenbeet kan diegene vannacht niet doden, waar die ook is. Tegen gif helpt het niet. Je mag iedereen maar één keer kiezen.'],
      slot: ['Doe een huis op slot', 'Niemand kan erin of eruit, ook de wolven niet. Je mag elk huis maar één keer kiezen.'],
      jacht: ['Ga op jacht', 'Iedereen die daar is, sterft. Wolven blijven leven.'],
    };
    const kies = (o) => { this.wat = null; stuur(o); this.teken(); }, lijstVan = { bezoek: v.uit, toren: v.ster, licht: v.licht, slot: v.slot, jacht: v.prooi }[nu];
    const m = el('main', {}, this.rest(), kop('Wat doe je vannacht?', lief ? `Je bent verliefd op ${lief}. Kies elk voor jezelf waar je slaapt. Op bezoek gaan of verstoppen kan niet.` : geest ? 'Kies je niets, dan blijf je buiten zweven.' : 'Houd je scherm voor jezelf. Kies je niets, dan slaap je thuis.'));
    if (lief && nu !== 'toren') m.append(el('div', { class: 'nest' }, el('p', {}, 'In welk huis slaap jij?'), el('div', {}, v.bed.map((x) => el('button', { type: 'button', class: (k.wat || k.bed) && bed === x ? 'gekozen' : null, 'aria-pressed': String(!!k.wat && bed === x), onclick: () => kies({ bed: x }) }, x === ik.id ? 'In mijn huis' : `Bij ${naam(x)}`)))));
    if (!lief || v.knoppen.length > 1) m.append(el('div', { class: 'keuzes' }, v.knoppen.map((x) => el('button', { type: 'button', class: nu === x ? 'gekozen' : null, 'aria-pressed': String(nu === x), onclick: () => { if (x === 'thuis' || x === 'wakker') return kies({ wat: x }); this.wat = x; this.teken(); this.w.querySelector('.wie')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, T[x][0], el('small', {}, T[x][1])))));
    if (lijstVan) {
      this.keus = wie ? [wie] : [];
      m.append(el('div', { class: 'wie' }, el('p', {}, { bezoek: geest ? 'Waar zweef je naar binnen?' : 'Bij wie ga je kijken?', toren: 'Van wie wil je de rol zien?', licht: 'Wie bescherm je vannacht?', slot: 'Welk huis doe je op slot?', jacht: roedel.length || (ik.roedel || []).filter((x) => this.p(x)?.leeft).length > 1 ? 'Kies allemaal dezelfde. De rand laat zien wie een andere wolf aantikt.' : 'Bij wie ga je op jacht?' }[nu]), this.raster(b, { uit: lijstVan.filter((x) => x !== 'toren') }, { ...(nu === 'jacht' ? { stand, maat: Object.keys(stand) } : {}), kies: (id) => kies({ wat: nu, wie: id }) }),
        lijstVan.includes('toren') ? el('div', { class: 'keuzes' }, el('button', { type: 'button', class: [wie === 'toren' && 'gekozen', nu === 'jacht' && stand.toren && 'maat'].filter(Boolean).join(' ') || null, onclick: () => kies({ wat: nu, wie: 'toren' }) }, 'Naar de sterrentoren', el('small', {}, geest ? 'Je ziet wie daar vannacht is.' : (stand.toren ? `Gekozen door ${stand.toren}. ` : '') + 'Is de sterrenkijker daar, dan sterft die.'))) : null));
    }
    // Een andere actie aangetikt maar nog niemand gekozen? Dan is het plan nog niet af.
    const af = !!k.wat && (!this.wat || this.wat === k.wat);
    const jaagt = af && k.wat === 'jacht', wacht = jaagt && !ik.eens, slaapt = (ik.slapers || []).filter((w) => w !== ik.id);
    if (v.prooi && slaapt.length) m.append(el('p', { class: 'staat' }, `${lijst(slaapt.map(naam))} ${slaapt.length > 1 ? 'blijven' : 'blijft'} slapen.`));
    m.append(el('div', { class: 'voet' }, el('button', { class: 'knop', disabled: !af || wacht, onclick: () => stuur({ klaar: true }) }, !af ? 'Kies wat je doet' : wacht ? 'Wacht tot jullie hetzelfde kiezen' : 'Klaar')));
    return m;
  }
  // Notities van één nacht, of van alle nachten met de nieuwste bovenaan.
  notities(b, ik, ronde) {
    const naam = (id) => (id === ik.id ? 'jou' : this.p(id)?.naam || '?'), N = ik.notities || [], r = ronde ? [ronde] : [...new Set(N.map((n) => n.ronde))].sort((x, y) => y - x);
    return r.map((x) => el('div', { class: 'nacht' }, ronde ? null : el('h3', {}, `Nacht ${x}`), N.filter((n) => n.ronde === x).map((n) => el('p', { class: ['erbij', 'langs', 'wolfin', 'ontmaskerd', 'brief', 'ster'].includes(n.k) ? 'sterk' : null }, zin(n, naam)))));
  }
  boekje(b, ik) {
    if (!ik.notities?.length) return null;
    return this.vasthoud('button', { class: 'geheim laag' }, el('b', {}, 'Houd vast voor je notities'), (aan) => { this.w.querySelector('.boek')?.remove(); if (aan) this.w.append(el('div', { class: 'blad boek' }, el('h2', {}, 'Wat jij zag'), this.notities(b, ik))); });
  }
  f_brouw(b, ik) {
    const v = ik.vraag, naam = (id) => (id === ik.id ? 'jou' : this.p(id)?.naam), eerst = [];
    if (ik.rol === 'kruidenmenger' && ik.leeft && ik.dood) eerst.push(ik.dood.length ? `De wolven vielen aan ${waar(ik.doel, naam, ik.id).replace('eigen huis', 'jouw huis').replace('het jouw', 'jouw')}. Gebeten: ${lijst(ik.dood.map((x) => (x === ik.id ? 'jijzelf' : naam(x))))}.` : 'Vannacht beten de wolven niemand.');
    if (ik.wakker) eerst.push('Jij zat verstopt. Daarom kun je vannacht niemand redden of vergiftigen.');
    // Voor iedereen even lang, even licht en zonder geluid. Wie loslaat, kijkt straks verder waar hij was.
    if (this.filmFase !== b.fase.id) { this.filmFase = b.fase.id; this.gezienFilm = null; this.film = new Nachtfilm({ spelers: b.spelers.map(({ id, plek, fig, kleur }) => ({ id, plek, fig, kleur })), roedel: (ik.roedel || []).filter((id) => this.p(id)?.leeft).length || 1, notities: (ik.notities || []).filter((n) => n.ronde === b.ronde && n.k !== 'brief'), eerst, geest: !ik.leeft, ik: this.p(ik.id), speler: (id) => this.p(id), zin: (n) => zin(n, (id) => (id === ik.id ? 'jou' : this.p(id)?.naam || '?')) }); }
    const film = this.film, vak = this.vasthoud('button', { class: 'geheim' }, el('b', {}, film.klaar ? 'Houd vast om nog eens te kijken' : film.t ? 'Houd vast om verder te kijken' : 'Houd vast: wat zag je vannacht?'), (aan) => { this.w.querySelector('.film')?.remove(); if (aan) this.w.append(film.begin()); else { film.stop(); if ((film.klaar || film.alles) && !this.gezienFilm) { this.gezienFilm = b.fase.id; return this.teken(); } vak.querySelector('b').textContent = film.klaar ? 'Houd vast om nog eens te kijken' : 'Houd vast om verder te kijken'; } });
    // Eerst de beelden, daarna pas de keuze. Ook dat gaat voor iedereen gelijk.
    if (!this.gezienFilm) { vak.classList.add('groot'); vak.prepend(el('i', { class: 'nachtmaan' })); return el('main', {}, this.rest(), el('div', {}, el('h2', {}, 'Wat deed jij vannacht?'), el('p', { class: 'uitleg', style: 'margin-top:8px;min-height:0' }, 'Houd vast en kijk wat er gebeurde. Laat niemand meekijken. Tik daarna op Gezien.')), vak, el('div', { class: 'voet' }, el('button', { class: 'knop', onclick: () => { this.gezienFilm = b.fase.id; this.teken(); } }, 'Gezien'))); }
    // Pas met deze knop ben je echt klaar. Tot dan mag je nog wisselen.
    // Valt er iets te kiezen, dan kan dat pas na een keuze. Zo sla je die niet per ongeluk over.
    const voet = (mag = true, nog = 'Maak eerst een keuze') => el('div', { class: 'voet' }, el('button', { class: 'knop', disabled: !mag, onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: true }) }, mag ? 'Klaar' : nog));
    if (ik.klaar) return el('main', {}, this.rest(), el('div', {}, el('h2', {}, 'Je bent klaar'), el('p', { class: 'uitleg', style: 'margin-top:8px;min-height:0' }, `${b.klaar.filter((x) => this.p(x)?.leeft).length} van ${b.spelers.filter((p) => p.leeft).length} zijn klaar. Kijk daarna naar de tv.`)), vak);
    let mag = true; const m = el('main', {}, this.rest(), el('h2', {}, 'Midden in de nacht'), vak);
    if (v.soort === 'brouw') {
      const P = v.red || [], lijstVan = { red: P, gif: v.uit };
      if (P.length && v.knoppen.includes('red')) m.append(el('p', { class: 'uitleg', style: 'min-height:0' }, el('b', {}, `Gebeten: ${lijst(P.map((x) => (x === ik.id ? 'jijzelf' : naam(x))))}. `), 'Je drankje helpt alleen tegen een wolvenbeet. Je kunt er één redden. Welke rol zij hebben, weet je niet.'));
      const T = { red: P.length > 1 ? 'Red één van hen' : `Red ${P[0] === ik.id ? 'jezelf' : naam(P[0])}`, gif: 'Geef iemand gif', niets: 'Doe vannacht niets' }, nu = this.knop ?? ik.keus?.[0]; mag = !!nu && ik.keus?.[0] === nu; const kies = (k) => { this.knop = k; const een = k !== 'gif' && lijstVan[k]?.length === 1; if (een) this.stuur({ soort: 'invoer', fase: b.fase.id, knop: k, doel: lijstVan[k][0] }); else if (k !== 'niets') this.keus = []; else this.stuur({ soort: 'invoer', fase: b.fase.id, knop: k }); this.teken(); };
      m.append(el('div', { class: 'keuzes' }, v.knoppen.map((k) => el('button', { type: 'button', class: nu === k ? 'gekozen' : null, 'aria-pressed': String(nu === k), onclick: () => kies(k) }, T[k]))));
      if (nu === 'gif' || lijstVan[nu]?.length > 1) { if (!this.keus.length && ik.keus?.[0] === nu) this.keus = [ik.keus[1]]; m.append(this.raster(b, { uit: lijstVan[nu] }, { kies: (id) => { this.keus = [id]; this.stuur({ soort: 'invoer', fase: b.fase.id, knop: nu, doel: id }); this.teken(); } })); }
    } else if (v.geest) {
      this.keus = ik.keus || []; mag = this.keus.length > 0; const stil = b.opties.raven === 'geen';
      m.append(el('p', { class: 'uitleg', style: 'min-height:0' }, el('b', {}, 'Wie is volgens jou een wolf? '), stil ? 'Niemand ziet wat je kiest. Kies je een echte wolf, dan telt dat mee voor de prijs van slimste geest.' : b.opties.raven === 'een' ? 'Morgenochtend zit daar een raaf op het dak. Kiezen meer geesten hetzelfde huis, dan blijft het er één. Niemand weet wie hem stuurde.' : 'Morgenochtend zit jouw raaf daar op het dak. Niemand weet dat hij van jou komt. Kies je te laat, dan vliegt hij naar een willekeurig dak.'), this.raster(b, v, { kies: (id) => { this.stuur({ soort: 'invoer', fase: b.fase.id, keus: [id] }); this.teken(); } }));
    } else return el('main', {}, this.rest(), ...this.tikScherm(b, ik), vak, voet((this.getikt || 0) >= v.keer, 'Doe eerst de tikopdracht'));
    m.append(voet(mag)); return m;
  }
  // De tv laat zien hoeveel mensen er op straat waren. Daarna wordt het ochtend.
  f_straat(b, ik) { return ik.leeft ? this.kijk('Kijk naar de tv', 'Wie was er vannacht op straat? En is er gejaagd?') : this.dood(b, ik); }
  // Voor het praten leest de burgemeester één stem van gisteren.
  f_brief(b, ik) {
    const wie = this.p(b.burgemeester)?.naam || 'De burgemeester', m = this.briefje(b, ik); if (!m) return ik.leeft ? this.kijk(`${wie} leest een stembriefje`, 'Daarna gaan jullie praten.') : this.dood(b, ik);
    m.prepend(this.rest()); m.append(el('div', { class: 'voet' }, el('button', { class: 'knop', 'data-gezien': true, disabled: ik.klaar || this.briefGezien !== b.fase.id, onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: true }) }, 'Gezien'))); return m;
  }
  f_ochtend(b, ik) { return ik.leeft ? el('main', {}, el('div', { class: 'midden' }, el('h2', {}, 'De zon komt op'), el('p', {}, 'Kijk naar de tv. Vertel straks wat je zag, of juist niet.')), this.boekje(b, ik)) : this.dood(b, ik); }
  f_dag(b, ik) {
    if (!ik.leeft) return this.dood(b, ik); const l = b.spelers.filter((p) => p.leeft).length, kl = b.klaar.length, leider = b.leider === ik.id;
    return el('main', {}, el('div', { class: 'midden' }, el('p', {}, 'Nog te praten'), el('div', { class: 'tijd', 'data-tijd': true }, ''), el('p', {}, `${kl} van de ${l} willen stemmen`), leider ? el('button', { class: 'knop stil', onclick: () => this.stuur({ soort: 'leider', wat: 'langer' }) }, 'Een minuut langer') : null), this.ravenRegel(b), this.boekje(b, ik), el('div', { class: 'voet' }, el('button', { class: 'knop', onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: !ik.klaar }) }, ik.klaar ? 'Toch nog even praten' : 'Ik ben klaar om te stemmen'), leider ? el('button', { class: 'knop stil', 'data-verder': true, onclick: () => this.stuur({ soort: 'leider', wat: 'stemmen' }) }, 'Nu stemmen, voor iedereen') : null));
  }
  // Op welke daken zit een raaf? Staat bij het praten en altijd bij het stemmen, ook als het je eigen dak is.
  ravenRegel(b) {
    if (b.opties.raven === 'geen' || b.ronde < 2) return null; const l = Object.entries(b.raven || {});
    return el('p', { class: 'staat daken' }, l.length ? `Op het dak: ${lijst(l.map(([id, n]) => `${raven(n)} bij ${id === b.ik.id ? 'jou' : this.p(id)?.naam}`))}.` : 'Er zit vandaag nergens een raaf op het dak.');
  }
  ravenStand(b) { return Object.fromEntries(Object.entries(b.raven || {}).map(([id, n]) => [id, raven(n)])); }
  f_stem(b, ik) { return !ik.leeft ? this.kiesScherm(b, ik, 'Wie is een wolf?', 'Jij bent een geest. Jouw stem telt niet mee voor wie er weg moet, maar wel voor de beste speurneus.', { stand: this.ravenStand(b) }) : this.kiesScherm(b, ik, 'Wie moet weg?', ik.slaapt ? 'Jij bent te moe van vannacht, dus jouw stem telt niet. Tik toch iemand aan: het telt wel voor de beste speurneus.' : 'Stemmen is anoniem. De burgemeester ziet morgen één willekeurige stem. Pas na het spel ziet iedereen alle stemmen. Bij een gelijke stand blijft iedereen.', { stand: this.ravenStand(b) }); }
  f_uitslag(b, ik) { return !ik.leeft && !b.fase.data.weg?.some((x) => x.id === ik.id) ? this.dood(b, ik) : this.kijk('De stemmen vliegen', 'Kijk naar de tv.'); }
  // Alleen de burgemeester krijgt dit te zien, en alleen zolang die vasthoudt.
  briefje(b, ik) {
    const n = b.burgemeester === ik.id && [...(ik.notities || [])].reverse().find((x) => x.k === 'brief'); if (!n) return null; const p = this.p(n.wie), op = n.op && n.op !== '-' ? this.p(n.op) : null;
    return el('main', {}, el('div', {}, el('h2', {}, 'Eén stem van gisteren'), el('p', { class: 'uitleg', style: 'margin-top:8px' }, 'Alleen jij ziet dit. Wat je ermee doet, bepaal je zelf. Tik op Gezien, dan begint het praten.')), this.vasthoud('button', { class: 'geheim' }, el('b', {}, 'Houd vast om het briefje te lezen'), (aan) => { this.w.querySelector('.boek')?.remove(); if (aan) { this.briefGezien = b.fase.id; const g = this.w.querySelector('[data-gezien]'); if (g) g.disabled = false; } if (aan) this.w.append(el('div', { class: 'blad boek' }, el('h2', {}, 'Het stembriefje'), el('div', { class: 'stembrief' }, el('span', { k: p.kleur }, pop(p), el('b', {}, p.naam)), el('em', {}, n.op === null ? 'heeft niet gestemd' : op ? 'stemde op' : 'stemde op niemand'), op ? el('span', { k: op.kleur }, pop(op), el('b', {}, op.id === ik.id ? 'jou' : op.naam)) : null), n.op === null ? el('p', {}, `${p.naam} was de nacht ervoor dus op bezoek of verstopt.`) : null)); }), el('p', { class: 'staat' }, 'Je vindt het later terug bij je notities.'));
  }
  zetLog(t) { this.logTekst = t; this.teken(); }
  f_einde(b, ik) {
    const won = b.fase.data.winnaars.includes(ik.id), t = { dorp: 'Het dorp is veilig', wolven: 'De wolven winnen', }[b.fase.data.kant];
    // De spelleider bladert ook op de tv mee.
    const naar = (blad) => { this.verslagBlad = blad; if (b.leider === ik.id) this.stuur({ soort: 'leider', wat: 'blad', blad }); this.teken(); scrollTo?.(0, 0); };
    if (this.verslagBlad != null) return el('main', {}, verslag(b, this.verslagBlad, naar));
    const alles = el('button', { class: 'knop stil', onclick: () => naar(b.verslag?.[0]?.ronde ?? 'stem') }, 'Bekijk nachten, stemmen en prijzen');
    // De spelleider haalt het logboek vast op, zodat bewaren straks met één tik kan.
    const leider = b.leider === ik.id; if (this.logVan !== b.fase.id) { this.logVan = b.fase.id; this.logTekst = null; this.logVraag = 0; }
    if (leider && !this.logTekst && Date.now() - this.logVraag > 9000) { this.logVraag = Date.now(); this.stuur({ soort: 'logboek' }); setTimeout(() => !this.logTekst && this.st?.fase.id === this.logVan && this.teken(), 9500); }
    const bewaar = leider && el('button', { class: 'knop stil', disabled: !this.logTekst, onclick: () => deel(this.logTekst, bestandsnaam(Date.now())) }, this.logTekst ? 'Bewaar dit potje' : 'Logboek ophalen...');
    return el('main', {}, el('div', {}, el('h2', {}, won ? 'Je hebt gewonnen!' : 'Je hebt verloren'), el('p', { style: 'margin-top:8px' }, t + '.')), el('ul', { class: 'lijst' }, b.spelers.map((p) => el('li', { k: p.kleur }, pop(p), el('span', {}, p.naam), el('small', {}, ROLES[p.rol]?.naam || '')))), alles, b.leider === ik.id ? el('div', { class: 'voet' }, bewaar, el('button', { class: 'knop', onclick: () => this.stuur({ soort: 'leider', wat: 'opnieuw' }) }, 'Nog een potje')) : el('p', { class: 'staat' }, `${this.p(b.leider)?.naam || 'De spelleider'} zet het volgende potje klaar.`));
  }
  menu(b) {
    const dicht = () => { this.menuOpen = false; this.zeker = false; this.teken(); };
    return el('div', { class: 'blad' }, el('h2', {}, 'Menu'), el('button', { class: 'knop stil', onclick: () => { if (!this.zeker) { this.zeker = true; return this.teken(); } this.stuur({ soort: 'leider', wat: 'stop' }); dicht(); } }, this.zeker ? 'Zeker weten? Tik nog een keer' : 'Stop dit potje'), el('button', { class: 'knop', onclick: dicht }, 'Terug naar het spel'));
  }
}
