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

const samenvatting = (st, v) => {
  const naam = (id) => st.spelers.find((p) => p.id === id)?.naam || '?', dood = (v.dood || []).map((d) => naam(d.id)), eerste = v.ronde === 1 && st.koppel;
  const kop = [v.doel ? `De wolven gingen naar ${v.doel === 'toren' ? 'de sterrentoren' : `het huis van ${naam(v.doel)}`}.` : 'De wolven bleven thuis.', dood.length ? `${rij(dood)} ${dood.length > 1 ? 'stierven' : 'stierf'}.` : 'Niemand stierf.', eerste ? `Verliefd: ${rij(st.koppel.map(naam))}.` : ''].filter(Boolean).join(' ');
  return kop;
};

function nacht(st, v) {
  const naam = (id) => st.spelers.find((p) => p.id === id)?.naam || '?';
  return [el('p', { class: 'vkop' }, samenvatting(st, v)), el('ul', { class: 'daden' }, st.spelers.filter((p) => v.doen[p.id]).map((p) => el('li', { k: p.kleur, class: [p.rol === 'wolf' && 'wolf', v.doen[p.id].geest && 'geest'].filter(Boolean).join(' ') || null }, pop(p), el('div', {}, el('b', {}, p.naam), el('small', {}, ROLES[p.rol].naam), daden(v, p.id, naam).map((z) => el('p', { class: z.erg ? 'lot' : null }, z.tekst))))))];
}

// ---------- de nacht als plaat, voor op de tv ----------
// Waar was iemand die nacht? Een id van een bewoner (diens huis), 'toren' of 'plein'.
export function plekVan(v, id) {
  const d = v.doen[id]; if (!d) return null;
  if (d.geest) return d.wat === 'bezoek' ? d.wie : 'plein';
  if (d.stuk) return id;
  return { jacht: v.doel, toren: 'toren', bezoek: d.wie }[d.wat] ?? (d.wat === 'wakker' ? id : d.bed || id);
}
// Wat er met iemand gebeurde: [soort, tekst]. Beschermd staat er ook bij als er niemand aanviel.
export function lot(v, id) {
  const uit = [], dood = (v.dood || []).find((x) => x.id === id), d = v.doen[id] || {}, gered = v.brouw?.wat === 'red' && v.brouw.wie === id;
  if (Object.values(v.doen).some((x) => !x.geest && x.wat === 'licht' && x.wie === id)) uit.push(['schild', 'Beschermd']);
  if (d.wat === 'wakker' && !d.geest) uit.push(['oog', 'Verstopt']);
  if (gered) uit.push(['fles', 'Gebeten, maar gered']);
  if (v.brouw?.wat === 'gif' && v.brouw.wie === id) uit.push(['gif', 'Vergiftigd']);
  if (dood && dood.oorzaak !== 'gif') uit.push({ wolf: ['klauw', 'Gedood door de wolven'], stroper: ['boog', 'Meegenomen door de stroper'], liefde: ['breuk', 'Gestorven van verdriet'] }[dood.oorzaak]);
  if (!dood && !gered && v.er.includes(id)) uit.push(['hart', 'Overleefde de aanval']);
  return uit;
}
// Wat iemand zelf deed en niet al aan de plek te zien is.
function daad(v, id, naam) {
  const d = v.doen[id], uit = []; if (d.geest) { if (v.raaf?.[id]) uit.push(`Raaf naar ${naam(v.raaf[id])}`); return uit; }
  if (d.wat === 'jacht') uit.push(v.doel === v.slot ? 'Kwam er niet in' : 'Op jacht');
  if (d.wat === 'toren') uit.push(`Zag de rol van ${naam(d.wie)}`); if (d.wat === 'licht') uit.push(`Beschermde ${naam(d.wie)}`); if (d.wat === 'slot') uit.push(d.wie === id ? 'Deed de deur op slot' : `Deed ${naam(d.wie)} op slot`);
  if (d.stuk === 'opslot' && !['licht', 'slot'].includes(d.wat)) uit.push('Wilde weg, maar zat op slot'); if (d.stuk === 'dicht') uit.push(`Stond voor de dichte deur van ${naam(v.slot)}`);
  if (v.brouw?.van === id) uit.push(v.brouw.wat === 'red' ? `Redde ${v.brouw.wie === id ? 'zichzelf' : naam(v.brouw.wie)}` : `Gaf gif aan ${naam(v.brouw.wie)}`);
  return uit;
}
const TEKEN = {
  schild: '<path d="M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5z"/>', klauw: '<path d="M4 3c2 6 2 12 0 18 4-5 5-12 3-18zm6 0c2 6 2 12 0 18 4-5 5-12 3-18zm6 0c2 6 2 12 0 18 4-5 5-12 3-18z"/>',
  gif: '<path d="M9 2h6v2h-1v5l5 9a3 3 0 0 1-3 4H8a3 3 0 0 1-3-4l5-9V4H9z"/>', fles: '<path d="M9 2h6v2h-1v5l5 9a3 3 0 0 1-3 4H8a3 3 0 0 1-3-4l5-9V4H9z"/>',
  boog: '<path d="M5 2c12 3 14 14 17 17l-2 2C17 18 6 16 3 4zM3 21 15 9l-1-3 6-3-3 6-3-1L5 22z"/>', hart: '<path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/>',
  breuk: '<path d="M11 20C5 15 2 12 2 8a5 5 0 0 1 9-3l-2 5 4 3zm2 0 2-7-4-4 2-4a5 5 0 0 1 9 3c0 4-3 7-9 12z"/>', oog: '<path d="M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8z"/>',
  slot: '<path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm3 0h4V7a2 2 0 0 0-4 0z"/>', raaf: '<path d="M2 9l5-2c2-4 8-4 9 1l6 8-5-1c-2 4-7 5-10 3l-3 3 1-5c-1-2-1-4 0-6z"/>', maan: '<path d="M15 2a10 10 0 1 0 7 15A9 9 0 0 1 15 2z"/>',
};
const vorm = (html, vak, k) => { const e = el('i', { class: k }); e.innerHTML = `<svg viewBox="${vak}" aria-hidden="true" preserveAspectRatio="none">${html}</svg>`; return e; };
const teken = (n) => vorm(TEKEN[n], '0 0 24 24', 'tk');
// De daken zijn dezelfde als die in het dorp: puntdak, trapgevel en klokgevel, om en om.
const DAK = [
  '<path class="rook" d="M71 6h9v18h-9z"/><path class="muur" d="M6 50 50 7l44 43z"/><path class="lijst" d="M50 1-1 50h9L50 9l42 41h9z"/>',
  '<path class="rook" d="M74 4h9v22h-9z"/><path class="muur" d="M2 50V39h11V28h11V17h11V7h30v10h11v11h11v11h11v11z"/><path class="lijst" d="M1 36h12v4H1zm11-11h12v4H12zm11-11h12v4H23zM34 3h32v5H34zm31 11h12v4H65zm11 11h12v4H76zm11 11h12v4H87z"/>',
  '<path class="rook" d="M74 6h9v20h-9z"/><path class="muur" d="M2 50C2 36 26 40 27 24 28 9 38 5 50 5s22 4 23 19c1 16 25 12 25 26z"/><path class="lijst" d="M0 50C0 33 23 39 25 23 26 6 38 1 50 1s24 5 25 22c2 16 25 10 25 27h-4c0-13-24-9-25-27C70 10 61 6 50 6S30 10 29 23C28 41 4 37 4 50z"/>'];
// Van links naar rechts zoals de huizen in het dorp staan. De buitenste staan het dichtst bij, naast het plein.
const OP_RIJ = [15, 14, 12, 7, 5, 10, 3, 1, 8, 0, 2, 9, 4, 6, 11, 13];

function dorp(st, v) {
  const naam = (id) => st.spelers.find((p) => p.id === id)?.naam || '?', wie = (plek) => st.spelers.filter((p) => plekVan(v, p.id) === plek), lief = (p) => st.koppel?.includes(p.id) && !v.doen[p.id].geest;
  const mens = (p) => el('li', { k: p.kleur, class: [p.rol === 'wolf' && 'wolf', v.doen[p.id].geest && 'geest', (v.dood || []).some((d) => d.id === p.id) && 'dood'].filter(Boolean).join(' ') || null }, pop(p), el('div', {}, el('b', {}, p.naam), ' ', el('small', {}, ROLES[p.rol].naam), lief(p) ? el('em', {}, teken('hart'), 'verliefd') : null, daad(v, p.id, naam).map((t) => el('p', {}, t)), lot(v, p.id).map(([k, t]) => el('p', { class: 'lot ' + k }, teken(k), t))));
  const huis = (p) => {
    const er = wie(p.id), leeg = v.doen[p.id]?.geest, dicht = v.slot === p.id, raven = Object.values(v.raaf || {}).filter((x) => x === p.id).length;
    return el('section', { class: ['huis', leeg && 'verlaten', dicht && 'dicht', er.length > 3 && 'breed'].filter(Boolean).join(' '), style: `--w:${er.length > 3 ? 1.9 : er.length ? 1.15 : leeg ? 0.62 : 0.85};--k:${p.kleur}` },
      raven ? el('span', { class: 'raven' }, teken('raaf'), raven > 1 ? ` ${raven}` : null) : null, vorm(DAK[p.plek % 3], '0 0 100 50', 'dak'), el('h3', {}, el('small', {}, 'Huis van'), p.naam),
      el('ul', {}, er.length ? er.map(mens) : el('li', { class: 'niemand' }, leeg ? 'Verlaten' : 'Niemand thuis')), el('div', { class: 'pui' }, el('i', { class: 'raam' }), el('i', { class: 'deur' }, dicht ? teken('slot') : null), dicht ? el('b', {}, 'Op slot') : null));
  };
  const L = [...st.spelers].sort((a, b) => OP_RIJ.indexOf(a.plek) - OP_RIJ.indexOf(b.plek)), n = L.length, f = n < 7 ? 1 : n < 11 ? 2 : n < 14 ? 3 : 4, T = wie('toren'), P = wie('plein');
  const toren = el('section', { class: 'huis toren', style: `--w:${T.length ? 1.15 : 0.85}` }, vorm('<path class="koepel" d="M14 34C14 12 32 4 50 4s36 8 36 30z"/><path class="kier" d="M46 5h10l5 29H48z"/><path class="lijst" d="M6 34h88v8H6z"/><path class="muur" d="M12 42h76v8H12z"/>', '0 0 100 50', 'dak'), el('h3', {}, 'Sterrentoren'), el('ul', {}, T.length ? T.map(mens) : el('li', { class: 'niemand' }, 'Niemand')), el('div', { class: 'pui' }, el('i', { class: 'deur' })));
  const plein = el('section', { class: 'plein' }, P.length ? el('ul', {}, P.map(mens)) : null, vorm('<path fill="#8a4a2c" d="m18 78 60 12-2 7-60-12zm64 0L22 90l2 7 60-12z"/><path fill="#ff8a2a" d="M50 6c4 18 26 28 24 50-1 17-12 27-24 27S27 73 26 56c-1-12 7-18 10-28 3 5 5 8 6 13 6-10 10-20 8-35z"/><path fill="#ffd75e" d="M51 38c3 10 13 16 12 27-1 9-6 15-13 15s-13-6-13-15c0-8 5-11 7-18 2 3 3 5 3 8 3-5 5-10 4-17z"/>', '0 0 100 100', 'vuur'));
  return [el('p', { class: 'vkop' }, samenvatting(st, v)), el('div', { class: 'dorp' }, el('i', { class: 'maan' }), el('div', { class: 'rij achter' }, L.slice(f, n - f).map(huis), toren), el('div', { class: 'rij voor' }, L.slice(0, f).map(huis), plein, L.slice(n - f).map(huis)))];
}
// Maakt de letters net zo klein tot alles in beeld past.
export function pas(e) { const d = e.querySelector('.dorp'); if (!d) return; for (let m = 1.22; m > 0.5; m -= 0.03) { d.style.setProperty('--m', m.toFixed(2)); if (d.scrollHeight <= d.clientHeight + 1 && ![...d.querySelectorAll('.huis')].some((h) => h.scrollWidth > h.clientWidth + 2)) return; } }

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
    el('div', { class: 'inhoud' }, b === 'stem' ? stemmen(st) : tv ? dorp(st, v) : nacht(st, v)),
    el('footer', {}, el('button', { type: 'button', class: 'knop stil', disabled: i === 0, onclick: () => naar(B[i - 1]) }, 'Vorige'), el('button', { type: 'button', class: 'knop', onclick: () => naar(null) }, 'Terug'), el('button', { type: 'button', class: 'knop stil', disabled: i === B.length - 1, onclick: () => naar(B[i + 1]) }, 'Volgende')));
}
