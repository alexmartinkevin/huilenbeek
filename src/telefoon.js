// Het scherm op de telefoon. Tijdens de nacht ziet het er voor iedereen hetzelfde
// uit; wat geheim is, staat achter "houd vast om te lezen".
import { ROLES, SPECIALS } from './roles.js';

export function el(tag, o = {}, ...k) {
  const e = document.createElement(tag);
  for (const [n, v] of Object.entries(o)) { if (v == null || v === false) continue; if (n === 'class') e.className = v; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'k') e.style.setProperty('--k', v); else e.setAttribute(n, v === true ? '' : v); }
  e.append(...k.flat().filter((x) => x != null && x !== false)); return e;
}
export const pop = (p) => el('img', { src: `img/pop-${p.plek}.webp`, alt: '', k: p.kleur, draggable: 'false' });
const lijst = (n) => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' en ' + n[n.length - 1]);
const tijd = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const DROMEN = ['Je droomt van de beek. Het water stroomt achteruit.', 'Je hoort iets krabbelen onder het raam. Of was dat de wind?', 'Je droomt dat de molen fluistert, maar je verstaat hem niet.', 'Er liep iemand over de brug. Je zag alleen een schaduw.', 'Je droomt van warme soep en een volle maan.', 'De kerkklok sloeg dertien keer. Dat kan toch niet?', 'Je droomt dat de schapen je naam kennen.'];
const SLAAP = { a: 'Ik slaap als een roos', b: 'Ik lig wakker', c: 'Ik slaap met één oog open' };

export class Telefoon {
  constructor(wortel, stuur, { bijNaam } = {}) { this.w = wortel; this.stuur = stuur; this.bijNaam = bijNaam; this.keus = []; this.st = null; this.status = 'verbinden'; this.gezienRol = false; this.teken(); this.tel = setInterval(() => this.klok(), 250); }
  zet(b) {
    const oud = this.st; this.eind = b.rest != null ? Date.now() + b.rest : null; this.st = b;
    if (!oud || oud.fase.id !== b.fase.id) { this.keus = b.ik?.keus || []; this.knop = null; this.wijzig = false; if (b.fase.naam === 'rollen') this.gezienRol = false; this.lees = false; if (oud && ['kies', 'lied', 'brouw', 'stem'].includes(b.fase.naam)) navigator.vibrate?.(60); scrollTo?.(0, 0); }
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
    return el('main', {}, el('div', {}, el('h2', {}, titel), el('p', { class: 'uitleg', style: 'margin-top:8px' }, uitleg)), this.raster(b, v, { ...o, kies }),
      el('div', { class: 'voet' }, v.niemand ? el('button', { class: 'knop stil', disabled: klaar && this.keus[0] === '-', onclick: () => { this.keus = ['-']; this.wijzig = false; this.stuur({ soort: 'invoer', fase: b.fase.id, niemand: true }); } }, klaar && this.keus[0] === '-' ? 'Je stemt op niemand' : 'Niemand wegsturen') : null,
        el('button', { class: 'knop', disabled: klaar || !vol, onclick: () => { this.wijzig = false; this.stuur({ soort: 'invoer', fase: b.fase.id, keus: this.keus }); } }, klaar ? 'Gekozen. Tik op een ander om te wisselen' : vol ? `Kies ${lijst(this.keus.map((x) => this.p(x).naam))}` : n === 2 ? 'Kies twee mensen' : 'Kies iemand')));
  }
  f_nacht(b, ik) { return ik.leeft ? this.kijk('De nacht valt', 'Houd je telefoon bij de hand.') : this.dood(b, ik); }
  f_lied(b, ik) { return !ik.leeft ? this.dood(b, ik) : this.kiesScherm(b, ik, 'Kies er twee', ik.rol === 'speelman' ? 'Wie worden er vannacht verliefd? Je mag jezelf kiezen.' : 'Welke twee zouden een mooi stel zijn? Dit is alleen voor jou.'); }
  f_kies(b, ik) {
    if (!ik.leeft) return this.dood(b, ik); const stand = {}; if (ik.roedelKeus) for (const [w, op] of Object.entries(ik.roedelKeus)) if (w !== ik.id) stand[op] = stand[op] ? stand[op] + ', ' + this.p(w).naam : this.p(w).naam;
    const u = { wolf: 'Wie pakt de roedel vannacht? Je ziet wat je maatjes kiezen.', sterrenkijker: 'Bij wie kijk je door de sterrenkijker?', lantaarnwachter: 'Wie bewaak je vannacht?' + (ik.laatsteLicht && this.p(ik.laatsteLicht)?.leeft ? ` Niet weer ${ik.laatsteLicht === ik.id ? 'jezelf' : this.p(ik.laatsteLicht).naam}.` : '') }[ik.rol] || 'Wie verdenk jij het meest? Dit is alleen voor jou.';
    return this.kiesScherm(b, ik, 'Kies iemand', u, { stand });
  }
  f_brouw(b, ik) {
    if (!ik.leeft) return this.dood(b, ik); const v = ik.vraag, naam = (id) => (id === ik.id ? 'jou' : this.p(id)?.naam); let t = DROMEN[(b.fase.id * 7 + (this.p(ik.id)?.plek || 0) * 3) % DROMEN.length];
    if (ik.rol === 'sterrenkijker') { const g = ik.ster; t = !g ? 'Je hebt vannacht geen huis gekozen.' : `${this.p(g.wie)?.naam} is ${g.wolf ? 'een weerwolf!' : 'geen weerwolf.'}`; }
    if (ik.rol === 'kruidenmenger') t = ik.prooi ? `De wolven grepen ${naam(ik.prooi)}.` : 'Vannacht viel er niemand ten prooi.'; if (ik.geliefde && b.ronde === 1) t += ` Je bent verliefd op ${naam(ik.geliefde)}.`;
    if (ik.rol === 'wolf' && ik.roedelKeus === undefined) t = DROMEN[(b.fase.id * 5 + 1) % DROMEN.length] + (ik.geliefde && b.ronde === 1 ? ` Je bent verliefd op ${naam(ik.geliefde)}.` : '');
    let vak; vak = this.vasthoud('button', { class: 'geheim' }, el('b', {}, 'Houd vast om te lezen'), (aan) => { vak.classList.toggle('open', aan); vak.replaceChildren(el('b', {}, aan ? t : 'Houd vast om te lezen')); });
    const kruid = v.soort === 'brouw', T = kruid ? { red: `Red ${ik.prooi === ik.id ? 'jezelf' : naam(ik.prooi)}`, gif: 'Geef iemand gif', niets: 'Doe vannacht niets' } : SLAAP, nu = this.knop ?? ik.keus?.[0], kies = (k) => { this.knop = k; if (k === 'gif') { this.keus = []; this.teken(); } else this.stuur({ soort: 'invoer', fase: b.fase.id, knop: k }); this.teken(); };
    const m = el('main', {}, el('h2', {}, 'Midden in de nacht'), vak, el('div', { class: 'keuzes' }, v.knoppen.map((k) => el('button', { type: 'button', class: nu === k ? 'gekozen' : null, 'aria-pressed': String(nu === k), onclick: () => kies(k) }, T[k]))));
    if (kruid && nu === 'gif') { if (!this.keus.length && ik.keus?.[0] === 'gif') this.keus = [ik.keus[1]]; m.append(this.raster(b, v, { kies: (id) => { this.keus = [id]; this.stuur({ soort: 'invoer', fase: b.fase.id, knop: 'gif', doel: id }); this.teken(); } })); }
    m.append(el('p', { style: 'text-align:center;color:var(--zacht)' }, ik.klaar ? 'Je keuze staat vast zodra de zon opkomt.' : 'Lees, en kies daarna.')); return m;
  }
  f_ochtend(b, ik) { return ik.leeft ? this.kijk('De zon komt op', 'Kijk naar de tv.') : this.dood(b, ik); }
  f_dag(b, ik) {
    if (!ik.leeft) return this.dood(b, ik); const l = b.spelers.filter((p) => p.leeft).length, kl = b.klaar.length, leider = b.leider === ik.id;
    return el('main', {}, el('div', { class: 'midden' }, el('p', {}, 'Nog te praten'), el('div', { class: 'tijd', 'data-tijd': true }, ''), el('p', {}, `${kl} van de ${l} willen stemmen`), leider ? el('button', { class: 'knop stil', onclick: () => this.stuur({ soort: 'leider', wat: 'langer' }) }, 'Een minuut langer') : null), el('div', { class: 'voet' }, el('button', { class: 'knop', onclick: () => this.stuur({ soort: 'invoer', fase: b.fase.id, klaar: !ik.klaar }) }, ik.klaar ? 'Toch nog even praten' : 'Ik ben klaar om te stemmen'), leider ? el('button', { class: 'knop stil', onclick: () => this.stuur({ soort: 'leider', wat: 'stemmen' }) }, 'Nu stemmen, voor iedereen') : null));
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
