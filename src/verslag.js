// Het verslag na afloop: per nacht één pagina met wie wat deed, en één pagina met alle stemmen
// en de prijzen. De tv en de telefoon tonen hetzelfde.
import { ROLES } from './roles.js';
import { el, pop } from './telefoon.js';

const rij = (n) => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' en ' + n[n.length - 1]);

export const bladen = (st) => [...(st.verslag || []).map((v) => v.ronde), 'stem'];
export const bladnaam = (b) => (b === 'stem' ? 'Stemmen en prijzen' : `Nacht ${b}`);

// Waar was iemand die nacht? Een id van een bewoner (diens huis), 'toren' of 'plein'.
export function plekVan(v, id) {
  const d = v.doen[id]; if (!d) return null;
  if (d.geest) return d.wat === 'bezoek' ? d.wie : 'plein';
  if (d.stuk) return id;
  return { jacht: v.doel, toren: 'toren', bezoek: d.wie }[d.wat] ?? (d.wat === 'wakker' ? id : d.bed || id);
}
// Wat er met iemand gebeurde, in één woord: [soort, tekst].
export function lot(v, id) {
  const uit = [], dood = (v.dood || []).find((x) => x.id === id)?.oorzaak, gered = v.brouw?.wat === 'red' && v.brouw.wie === id;
  if (Object.values(v.doen).some((x) => !x.geest && x.wat === 'licht' && x.wie === id)) uit.push(['goed', 'Beschermd']);
  if (dood === 'wolf' || gered) uit.push(['erg', 'Wolvenbeet']);
  if (v.brouw?.wat === 'gif' && v.brouw.wie === id) uit.push(['erg', 'Vergiftigd']);
  if (dood === 'stroper') uit.push(['erg', 'Pijlschot']); if (dood === 'liefde') uit.push(['erg', 'Liefdesverdriet']);
  if (gered) uit.push(['goed', 'Gered']);
  return uit;
}
const chips = (v, id) => { const l = lot(v, id); return l.length ? el('span', { class: 'chips' }, l.map(([k, t]) => el('i', { class: k }, t))) : null; };
// Wie toen al dood was, ging als geest op pad.
const rol = (v, p) => ROLES[p.rol].naam + (v.doen[p.id].geest ? ', geest' : '');
const hart = (st, v, p) => (st.koppel?.includes(p.id) && !v.doen[p.id].geest ? el('em', { class: 'lief', 'aria-label': 'verliefd' }, '♥') : null);

// Op de telefoon: een lijst, met achter iedereen waar hij was.
function nacht(st, v) {
  const naam = (id) => st.spelers.find((p) => p.id === id)?.naam || '?', plek = (id) => { const x = plekVan(v, id); return x === id ? 'Thuis' : x === 'toren' ? 'Sterrentoren' : x === 'plein' ? 'Buiten' : `Bij ${naam(x)}`; };
  return [el('ul', { class: 'daden' }, st.spelers.filter((p) => v.doen[p.id]).map((p) => el('li', { k: p.kleur, class: [p.rol === 'wolf' && 'wolf', v.doen[p.id].geest && 'geest'].filter(Boolean).join(' ') || null }, pop(p), el('div', {}, el('b', {}, p.naam), el('small', {}, rol(v, p)), hart(st, v, p), el('p', {}, plek(p.id), v.slot === p.id ? el('span', { class: 'slotje' }, 'Huis op slot') : null), chips(v, p.id)))))];
}
// Op de tv staat het echte dorp in beeld. Hier komen alleen de tekstjes; de tv zet ze bij het juiste huis.
function plaat(st, v) {
  const mens = (p) => el('li', { class: [p.rol === 'wolf' && 'wolf', v.doen[p.id].geest && 'geest', (v.dood || []).some((d) => d.id === p.id) && 'dood'].filter(Boolean).join(' ') || null }, el('b', {}, p.naam), ' ', el('small', {}, rol(v, p)), hart(st, v, p), chips(v, p.id));
  const kader = (plek, kleur) => { const L = st.spelers.filter((p) => v.doen[p.id] && plekVan(v, p.id) === plek); if (!L.length) return null; const e = el('ul', { class: `bij${L.length > 3 ? ' breed' : ''}`, 'data-plek': plek }, L.map(mens)); e.style.setProperty('--k', kleur); return e; };
  const lijnen = el('i', { class: 'lijnen' }); lijnen.innerHTML = '<svg></svg>';
  return el('div', { class: 'plaatlaag' }, lijnen, st.spelers.map((p) => kader(p.id, p.kleur)), kader('toren', '#7fb8b0'), kader('plein', '#ffb25a'), el('span', { class: 'torenbord' }, 'Sterrentoren'), v.slot ? el('span', { class: 'opslot', 'data-slot': v.slot }, 'Op slot') : null);
}

// De drie prijzen, uit het verslag berekend. `wie` zijn de winnaars; bij een gelijke stand delen ze de prijs.
//   speurneus: stemde overdag het vaakst op een echte wolf, levend of als geest. Wolven doen niet mee.
//   geest: stuurde de meeste raven naar een echte wolf. Dode wolven doen niet mee.
//   leugenaar: de wolf die de meeste stemmingen overleefde, en daarbij de minste stemmen kreeg.
export function prijzen(st) {
  const V = st.verslag || [], isWolf = (id) => st.spelers.find((p) => p.id === id)?.rol === 'wolf', mens = st.spelers.filter((p) => p.rol !== 'wolf').map((p) => p.id);
  const beste = (ids, tel) => { const top = Math.max(0, ...ids.map(tel)); return { wie: top ? ids.filter((id) => tel(id) === top) : [], n: top }; };
  const goed = Object.fromEntries(st.spelers.map((p) => [p.id, isWolf(p.id) ? 0 : V.filter((v) => isWolf(v.stem?.[p.id])).length]));
  const D = V.filter((v) => v.stem), over = (id) => D.filter((v) => v.kon.includes(id) && !v.uit.includes(id)).length;
  // Alleen stemmen die echt meetelden: niet van geesten en niet van wie zich verstopte of op bezoek was.
  const kreeg = (id) => D.reduce((n, v) => n + Object.entries(v.stem).filter(([van, op]) => op === id && v.kon.includes(van) && !v.moe.includes(van)).length, 0);
  const lang = beste(st.spelers.filter((p) => p.rol === 'wolf').map((p) => p.id), over), min = Math.min(...lang.wie.map(kreeg));
  return { goed, speurneus: beste(mens, (id) => goed[id]), geest: beste(mens, (id) => V.filter((v) => isWolf(v.raaf?.[id])).length), leugenaar: { wie: lang.wie.filter((id) => kreeg(id) === min), n: lang.n, kreeg: lang.wie.length ? min : 0 } };
}

// Eén rij per speler: op wie hij elke dag stemde. Rood is raak, en `Goed` is precies het aantal rode namen in die rij.
function stemmen(st) {
  const P = (id) => st.spelers.find((p) => p.id === id), D = (st.verslag || []).filter((v) => v.stem), W = prijzen(st), keer = (n) => `${n} keer`;
  const vak = (v, p) => {
    const op = v.stem[p.id], geest = !v.kon.includes(p.id);
    if (!op) return el('td', { class: 'uit' }, geest ? '' : 'niet gestemd');
    const q = op === '-' ? null : P(op), moe = v.moe.includes(p.id);
    return el('td', { class: q?.rol === 'wolf' && p.rol !== 'wolf' ? 'raak' : geest || moe ? 'moe' : null }, q ? q.naam : 'niemand', geest ? el('small', {}, 'geest') : moe ? el('small', {}, v.doen?.[p.id]?.wat === 'wakker' ? 'verstopt' : 'op bezoek') : null);
  };
  const prijs = (kop, { wie }, waarom, geen) => el('div', { class: wie.length ? null : 'geen' }, el('h3', {}, kop), wie.length ? el('div', { class: 'winnaars' }, wie.map(P).map((p) => el('span', { k: p.kleur }, pop(p), el('b', {}, p.naam)))) : null, el('p', {}, wie.length ? waarom : geen));
  const L = W.leugenaar, elk = (x) => (x.wie.length > 1 ? 'elk ' : '');
  return [
    el('div', { class: 'prijzen' },
      prijs('Beste speurneus', W.speurneus, `Stemde ${elk(W.speurneus)}${keer(W.speurneus.n)} op een echte wolf.`, 'Niemand stemde op een echte wolf.'),
      prijs('Beste leugenaar', L, `Overleefde als wolf ${elk(L)}${L.n} ${L.n === 1 ? 'stemming' : 'stemmingen'} en kreeg ${L.kreeg || 'geen'} ${L.kreeg === 1 ? 'stem' : 'stemmen'}.`, 'Geen wolf overleefde een stemming.'),
      st.opties?.raven === 'geen' ? prijs('Slimste geest', W.geest, `Koos ${elk(W.geest)}${W.geest.n} keer ’s nachts een echte wolf.`, 'Geen geest koos ’s nachts een echte wolf.') : prijs('Slimste geest', W.geest, `Stuurde ${elk(W.geest)}${W.geest.n} ${W.geest.n === 1 ? 'raaf' : 'raven'} naar een echte wolf.`, 'Geen geest stuurde een raaf naar een echte wolf.')),
    D.length ? el('div', { class: 'tabel' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Stemde op'), D.map((v) => el('th', {}, `Dag ${v.ronde}`)), el('th', {}, 'Goed'))),
      el('tbody', {}, st.spelers.map((p) => el('tr', {}, el('th', { k: p.kleur }, el('span', {}, p.naam), el('small', {}, ROLES[p.rol].naam)), D.map((v) => vak(v, p)), el('td', { class: 'goed' }, p.rol === 'wolf' ? '' : String(W.goed[p.id]))))),
      el('tfoot', {}, el('tr', {}, el('th', {}, 'Weggestemd'), D.map((v) => el('td', {}, v.uit.length ? rij(v.uit.map((x) => P(x)?.naam)) : 'niemand')), el('td', {}))))) : null,
    el('p', { class: 'vleg' }, 'Rood is een echte wolf. De stem van een geest of van wie op bezoek was of zich verstopte, telt alleen voor de beste speurneus.')];
}

// `naar(blad)` wisselt van pagina, `naar(null)` sluit het verslag.
export function verslag(st, blad, naar, tv = false) {
  const B = bladen(st), i = Math.max(0, B.findIndex((b) => String(b) === String(blad))), b = B[i], v = st.verslag.find((x) => x.ronde === b);
  return el('div', { class: `verslag${b === 'stem' ? ' stemmen' : tv ? ' plaat' : ''}`, style: `--n:${st.spelers.length}` },
    el('header', {}, el('h2', {}, bladnaam(b)), el('nav', {}, B.map((x) => el('button', { type: 'button', class: x === b ? 'gekozen' : null, 'aria-pressed': String(x === b), onclick: () => naar(x) }, x === 'stem' ? 'Stemmen' : `Nacht ${x}`)))),
    el('div', { class: 'inhoud' }, b === 'stem' ? stemmen(st) : tv ? plaat(st, v) : nacht(st, v)),
    el('footer', {}, el('button', { type: 'button', class: 'knop stil', disabled: i === 0, onclick: () => naar(B[i - 1]) }, 'Vorige'), el('button', { type: 'button', class: 'knop', onclick: () => naar(null) }, 'Terug'), el('button', { type: 'button', class: 'knop stil', disabled: i === B.length - 1, onclick: () => naar(B[i + 1]) }, 'Volgende')));
}
