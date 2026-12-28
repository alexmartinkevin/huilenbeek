// Het verslag na afloop: per nacht één pagina met wie wat deed, en één pagina met alle stemmen
// en de beste speurneus. De tv en de telefoon tonen hetzelfde.
import { ROLES } from './roles.js';
import { el, pop } from './telefoon.js';

const rij = (n) => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' en ' + n[n.length - 1]);

export const bladen = (st) => [...(st.verslag || []).map((v) => v.ronde), 'stem'];
export const bladnaam = (b) => (b === 'stem' ? 'Stemmen en speurneus' : `Nacht ${b}`);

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
const hart = (st, v, p) => (st.koppel?.includes(p.id) && !v.doen[p.id].geest ? el('em', { class: 'lief', 'aria-label': 'verliefd' }, '♥') : null);

// Op de telefoon: een lijst, met achter iedereen waar hij was.
function nacht(st, v) {
  const naam = (id) => st.spelers.find((p) => p.id === id)?.naam || '?', plek = (id) => { const x = plekVan(v, id); return x === id ? 'Thuis' : x === 'toren' ? 'Sterrentoren' : x === 'plein' ? 'Buiten' : `Bij ${naam(x)}`; };
  return [el('ul', { class: 'daden' }, st.spelers.filter((p) => v.doen[p.id]).map((p) => el('li', { k: p.kleur, class: [p.rol === 'wolf' && 'wolf', v.doen[p.id].geest && 'geest'].filter(Boolean).join(' ') || null }, pop(p), el('div', {}, el('b', {}, p.naam), el('small', {}, ROLES[p.rol].naam), hart(st, v, p), el('p', {}, plek(p.id), v.slot === p.id ? el('span', { class: 'slotje' }, 'Huis op slot') : null), chips(v, p.id)))))];
}
// Op de tv staat het echte dorp in beeld. Hier komen alleen de tekstjes; de tv zet ze bij het juiste huis.
function plaat(st, v) {
  const mens = (p) => el('li', { class: [p.rol === 'wolf' && 'wolf', v.doen[p.id].geest && 'geest', (v.dood || []).some((d) => d.id === p.id) && 'dood'].filter(Boolean).join(' ') || null }, el('b', {}, p.naam), ' ', el('small', {}, ROLES[p.rol].naam), hart(st, v, p), chips(v, p.id));
  const kader = (plek, kleur) => { const L = st.spelers.filter((p) => v.doen[p.id] && plekVan(v, p.id) === plek); if (!L.length) return null; const e = el('ul', { class: `bij${L.length > 3 ? ' breed' : ''}`, 'data-plek': plek }, L.map(mens)); e.style.setProperty('--k', kleur); return e; };
  const lijnen = el('i', { class: 'lijnen' }); lijnen.innerHTML = '<svg></svg>';
  return el('div', { class: 'plaatlaag' }, lijnen, st.spelers.map((p) => kader(p.id, p.kleur)), kader('toren', '#7fb8b0'), kader('plein', '#ffb25a'), el('span', { class: 'torenbord' }, 'Sterrentoren'), v.slot ? el('span', { class: 'opslot', 'data-slot': v.slot }, 'Op slot') : null);
}

function stemmen(st) {
  const P = (id) => st.spelers.find((p) => p.id === id), D = (st.verslag || []).filter((v) => v.stem), top = Math.max(0, ...Object.values(st.speur || {}).map((x) => x[0])), best = st.spelers.filter((p) => top && st.speur[p.id]?.[0] === top);
  const vak = (v, p) => {
    if (!(p.id in v.stem)) return el('td', { class: 'uit' }, v.kon.includes(p.id) ? 'niet gestemd' : '');
    const op = v.stem[p.id], q = op === '-' ? null : P(op), telt = !v.moe.includes(p.id);
    return el('td', { class: [q?.rol === 'wolf' && 'raak', !telt && 'moe'].filter(Boolean).join(' ') || null }, q ? q.naam : 'niemand', telt ? null : el('small', {}, 'telde niet'));
  };
  return [
    el('div', { class: 'speur' }, el('h3', {}, best.length > 1 ? 'Beste speurneuzen' : 'Beste speurneus'), best.length ? el('p', {}, best.map((p) => el('span', { k: p.kleur }, pop(p), el('b', {}, p.naam))), `verdacht${best.length > 1 ? 'en elk' : ''} ’s nachts ${top} keer een echte wolf.`) : el('p', {}, 'Niemand verdacht ’s nachts een echte wolf.')),
    el('div', { class: 'tabel' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Stemde op'), D.map((v) => el('th', {}, `Dag ${v.ronde}`)), el('th', {}, 'Wolf verdacht'))),
      el('tbody', {}, st.spelers.map((p) => el('tr', {}, el('th', { k: p.kleur }, el('span', {}, p.naam), el('small', {}, ROLES[p.rol].naam)), D.map((v) => vak(v, p)), el('td', {}, p.rol === 'wolf' ? '' : `${st.speur?.[p.id]?.[0] || 0} van ${st.speur?.[p.id]?.[1] || 0}`)))),
      D.length ? el('tfoot', {}, el('tr', {}, el('th', {}, 'Weggestemd'), D.map((v) => el('td', {}, v.uit.length ? rij(v.uit.map((x) => P(x)?.naam)) : 'niemand')), el('td', {}))) : null)),
    el('p', { class: 'vleg' }, 'Rood: een stem op een echte wolf.')];
}

// `naar(blad)` wisselt van pagina, `naar(null)` sluit het verslag.
export function verslag(st, blad, naar, tv = false) {
  const B = bladen(st), i = Math.max(0, B.findIndex((b) => String(b) === String(blad))), b = B[i], v = st.verslag.find((x) => x.ronde === b);
  return el('div', { class: `verslag${b === 'stem' ? ' stemmen' : tv ? ' plaat' : ''}`, style: `--n:${st.spelers.length}` },
    el('header', {}, el('h2', {}, bladnaam(b)), el('nav', {}, B.map((x) => el('button', { type: 'button', class: x === b ? 'gekozen' : null, 'aria-pressed': String(x === b), onclick: () => naar(x) }, x === 'stem' ? 'Stemmen' : `Nacht ${x}`)))),
    el('div', { class: 'inhoud' }, b === 'stem' ? stemmen(st) : tv ? plaat(st, v) : nacht(st, v)),
    el('footer', {}, el('button', { type: 'button', class: 'knop stil', disabled: i === 0, onclick: () => naar(B[i - 1]) }, 'Vorige'), el('button', { type: 'button', class: 'knop', onclick: () => naar(null) }, 'Terug'), el('button', { type: 'button', class: 'knop stil', disabled: i === B.length - 1, onclick: () => naar(B[i + 1]) }, 'Volgende')));
}
