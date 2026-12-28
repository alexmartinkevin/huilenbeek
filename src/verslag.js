// Het verslag na afloop: per nacht één pagina met wie wat deed, en één pagina met alle stemmen
// en de beste speurneus. De tv en de telefoon tonen hetzelfde.
import { ROLES } from './roles.js';
import { el, pop } from './telefoon.js';

const rij = (n) => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' en ' + n[n.length - 1]);
const STERF = { wolf: 'Gedood door de wolven', gif: 'Gestorven door gif', stroper: 'Meegesleurd door de stroper', liefde: 'Gestorven van liefdesverdriet' };

export const bladen = (st) => [...(st.verslag || []).map((v) => v.ronde), 'stem'];
export const bladnaam = (b) => (b === 'stem' ? 'Stemmen en speurneus' : `Nacht ${b}`);

// Alles wat één speler in één nacht deed, in korte zinnen. Een zin met `erg` gaat over zijn lot.
export function daden(v, id, naam) {
  const d = v.doen[id], uit = [], plek = (x) => (x === 'toren' ? 'de sterrentoren' : x === id ? 'het eigen huis' : `het huis van ${naam(x)}`); if (!d) return uit;
  const zeg = (tekst, erg = false) => uit.push({ tekst, erg }), slaap = d.bed && d.bed !== id ? `Sliep bij ${naam(d.bed)}` : 'Sliep thuis';
  if (d.geest) zeg(d.wat === 'bezoek' ? `Zweefde als geest ${d.wie === 'toren' ? 'in de sterrentoren' : `bij ${naam(d.wie)}`}` : 'Bleef als geest buiten');
  else if (d.stuk && !['licht', 'slot'].includes(d.wat)) zeg(d.stuk === 'opslot' ? 'Wilde weg, maar de eigen deur zat op slot' : `Wilde naar ${naam(v.slot)}, maar daar zat de deur op slot`);
  else zeg({ thuis: slaap, wakker: 'Zat thuis verstopt', bezoek: `Ging op bezoek bij ${naam(d.wie)}`, toren: `Bekeek de rol van ${naam(d.wie)}`, licht: `Beschermde ${naam(d.wie)}`, slot: `Deed ${plek(d.wie)} op slot`, jacht: `Jaagde ${v.doel === 'toren' ? 'in de sterrentoren' : `bij ${naam(v.doel)}`}` }[d.wat]);
  if (['licht', 'slot'].includes(d.wat) && d.bed !== id) zeg(slaap);
  if (v.brouw?.van === id) zeg(v.brouw.wat === 'red' ? `Redde ${v.brouw.wie === id ? 'zichzelf' : naam(v.brouw.wie)}` : `Gaf gif aan ${naam(v.brouw.wie)}`);
  if (v.raaf?.[id]) zeg(`Raaf naar ${naam(v.raaf[id])}`);
  const dood = (v.dood || []).find((x) => x.id === id);
  if (dood) zeg(STERF[dood.oorzaak], true);
  else if (v.brouw?.wat === 'red' && v.brouw.wie === id) zeg('Gebeten, maar gered', true);
  else if (v.er.includes(id)) zeg('Overleefde de aanval', true);
  return uit;
}

function nacht(st, v) {
  const naam = (id) => st.spelers.find((p) => p.id === id)?.naam || '?', dood = (v.dood || []).map((d) => naam(d.id)), eerste = v.ronde === 1 && st.koppel;
  const kop = [v.doel ? `De wolven gingen naar ${v.doel === 'toren' ? 'de sterrentoren' : `het huis van ${naam(v.doel)}`}.` : 'De wolven bleven thuis.', dood.length ? `${rij(dood)} ${dood.length > 1 ? 'stierven' : 'stierf'}.` : 'Niemand stierf.', eerste ? `Verliefd: ${rij(st.koppel.map(naam))}.` : ''].filter(Boolean).join(' ');
  return [el('p', { class: 'vkop' }, kop), el('ul', { class: 'daden' }, st.spelers.filter((p) => v.doen[p.id]).map((p) => el('li', { k: p.kleur, class: [p.rol === 'wolf' && 'wolf', v.doen[p.id].geest && 'geest'].filter(Boolean).join(' ') || null }, pop(p), el('div', {}, el('b', {}, p.naam), el('small', {}, ROLES[p.rol].naam), daden(v, p.id, naam).map((z) => el('p', { class: z.erg ? 'lot' : null }, z.tekst))))))];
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
export function verslag(st, blad, naar) {
  const B = bladen(st), i = Math.max(0, B.findIndex((b) => String(b) === String(blad))), b = B[i], v = st.verslag.find((x) => x.ronde === b);
  return el('div', { class: `verslag${b === 'stem' ? ' stemmen' : ''}`, style: `--n:${st.spelers.length}` },
    el('header', {}, el('h2', {}, bladnaam(b)), el('nav', {}, B.map((x) => el('button', { type: 'button', class: x === b ? 'gekozen' : null, 'aria-pressed': String(x === b), onclick: () => naar(x) }, x === 'stem' ? 'Stemmen' : `Nacht ${x}`)))),
    el('div', { class: 'inhoud' }, b === 'stem' ? stemmen(st) : nacht(st, v)),
    el('footer', {}, el('button', { type: 'button', class: 'knop stil', disabled: i === 0, onclick: () => naar(B[i - 1]) }, 'Vorige'), el('button', { type: 'button', class: 'knop', onclick: () => naar(null) }, 'Terug'), el('button', { type: 'button', class: 'knop stil', disabled: i === B.length - 1, onclick: () => naar(B[i + 1]) }, 'Volgende')));
}
