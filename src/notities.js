// Wat je 's nachts zag, als zin. Een notitie is gewone JSON: { k: soort, ronde, wie?, plek?, ... }.
// Een plek is het id van een bewoner (diens huis) of 'toren'.
import { ROLES } from './roles.js';

const rij = (n, w = 'en') => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ` ${w} ` + n[n.length - 1]);
const Kap = (t) => t[0].toUpperCase() + t.slice(1);

// "bij Bram", "thuis" of "in de sterrentoren", gezien vanuit het slachtoffer zelf.
export const waar = (plek, naam, zelf) => (plek === 'toren' ? 'in de sterrentoren' : plek === zelf ? 'in het eigen huis' : `in het huis van ${naam(plek)}`);

// Wat de sterren over iemand vertellen: de rol.
const ster = (n) => (n.rol === 'dorpeling' ? 'een gewone dorpeling' : `de ${ROLES[n.rol].naam.toLowerCase()}`).replace('de weerwolf', 'een weerwolf');

// De wolven zien bij naam wie er was, ook wie beschermd werd en dus niet dood kon.
const daar = (n, naam) => { const er = n.er || n.raak || [], vrij = n.vrij || [], w = (l) => rij(l.map(naam)); return `. Daar ${er.length > 1 ? 'waren' : 'was'} ${w(er)}.` + (vrij.length ? ` ${Kap(w(vrij))} ${vrij.length > 1 ? 'overleefden' : 'overleefde'} de aanval.` : ''); };

// Een notitie als zin, voor op de telefoon van wie hem bezit.
export function zin(n, naam) {
  const w = Array.isArray(n.wie) ? rij(n.wie.map(naam)) : n.wie ? naam(n.wie) : '', mv = Array.isArray(n.wie) && n.wie.length > 1;
  switch (n.k) {
    case 'zweef': return n.wie === 'toren' ? 'Je zweefde door de muur van de sterrentoren.' : `Je zweefde door de muur van het huis van ${w}.`;
    case 'ontmaskerd': return `Een geest ziet meer: ${w} ${mv ? 'zijn weerwolven' : 'is een weerwolf'}.`;
    case 'hof': return 'Je bleef op het kerkhof.';
    case 'samen': return `Jij en ${w} sliepen vannacht samen.`;
    case 'apart': return `${Kap(w)} was er vannacht niet.`;
    case 'ster': return `De sterren tonen het: ${w} is ${ster(n)}.`;
    case 'thuis': return `Je sliep ${n.nest ? `in het huis van ${w}` : 'thuis'}${n.schrok ? ', tot je wakker schrok.' : ' en merkte niets.'}`;
    case 'wakker': return 'Je verstopte je in je eigen huis en bleef de hele nacht wakker. Overdag slaap je, dus je stem telt dan niet.';
    case 'brief': return `Stembriefje van dag ${n.ronde}: ${w} ${n.op === null ? 'heeft niet gestemd. Dan zat diegene die nacht verstopt.' : n.op === '-' ? 'stemde op niemand.' : `stemde op ${naam(n.op)}.`}`;
    case 'bezoek': return `Je ging kijken in het huis van ${w}.`;
    case 'licht': return `Je beschermde ${w}. Waar die ook was, een wolvenbeet kon vannacht geen kwaad.`;
    case 'slot': return n.zelf ? 'Je deed je eigen deur op slot.' : `Je deed het huis van ${w} op slot. Niemand kon erin of eruit.`;
    case 'opslot': return 'Je wilde weg, maar je deur zat op slot. Je bleef de hele nacht thuis.';
    case 'dicht': return `Je wilde naar het huis van ${w}, maar de deur zat op slot. Je ging terug naar huis.`;
    case 'sleutel': return 'Je hoorde een sleutel draaien. Je deur zat de hele nacht op slot.';
    case 'toren': return 'Je was in de sterrentoren.';
    case 'weg': return `${Kap(w)} was nergens te zien.`;
    case 'erbij': return `Je zag daar ${w}.`;
    case 'leeg': return 'Je zag helemaal niemand.';
    case 'langs': return `${Kap(w)} ${mv ? 'kwamen' : 'kwam'} binnen.`;
    case 'wolfin': return 'Er kwam een wolf binnen! Je kon niet zien wie het was.';
    case 'stil': return 'Er kwam niemand langs.';
    case 'schild': return 'Er krabde iets aan de deur, maar die zat op slot.';
    case 'beschermd': return 'Ineens was er een wolf binnen! Je kon niet zien wie het was. Iemand hield je veilig.';
    case 'gespaard': return `Er kwam een wolf binnen! Je kon niet zien wie het was. Jij en ${w} waren samen en konden vluchten. Een tweede keer lukt dat niet.`;
    case 'kras': return 'Er staan diepe krassen op je voordeur. Gelukkig was er niemand binnen.';
    case 'eigenfles': return 'Je werd wakker met een bittere smaak in je mond. Iemand heeft je gered.';
    case 'jacht': return (n.plek === 'toren' ? 'Jullie slopen naar de sterrentoren' : `Jullie slopen naar het huis van ${naam(n.plek)}`) + { raak: daar(n, naam), leeg: ', maar daar was niemand.', slot: ', maar de deur zat op slot.', mis: daar(n, naam) }[n.hoe];
    case 'alibi': return 'De roedel ging zonder jou op jacht.';
  }
  return '';
}
// Dezelfde notitie als iets wat iemand hardop zegt bij het vuur.
export function hardop(n, naam) {
  const w = Array.isArray(n.wie) ? rij(n.wie.map(naam)) : n.wie ? naam(n.wie) : '', mv = Array.isArray(n.wie) && n.wie.length > 1;
  switch (n.k) {
    case 'weg': return `Ik was bij ${w}. ${w} was nergens te zien!`;
    case 'erbij': return `Bij ${naam(n.plek)} zag ik ${n.wie.includes(n.plek) && !mv ? 'alleen ' : ''}${w}.`;
    case 'langs': return `Ik zat verstopt. ${w} ${mv ? 'kwamen' : 'kwam'} bij mij binnen.`;
    case 'wolfin': return 'Ik zat verstopt en er kwam een wolf binnen! Ik kon niet zien wie het was.';
    case 'stil': return 'Ik zat verstopt. Er kwam niemand binnen.';
    case 'thuis': return 'Ik sliep. Ik heb niets gemerkt.';
    case 'opslot': return 'Ik wilde weg, maar mijn deur zat op slot!';
    case 'dicht': return `Ik wilde naar ${w}, maar daar zat de deur op slot.`;
    case 'schild': return 'Er krabde iets aan de deur, maar die zat op slot.';
    case 'kras': return 'Er staan krassen op mijn deur. Ik was gelukkig weg.';
    case 'beschermd': return 'Er stond een wolf voor mijn neus, maar iemand beschermde mij! Ik zag niet wie het was.';
    case 'gespaard': return `Er kwam een wolf binnen. ${w} en ik konden vluchten!`;
    case 'ster': return `Ik ben de sterrenkijker. In nacht ${n.ronde} zag ik in de toren: ${w} is ${ster(n)}!`;
  }
  return '';
}

// Hoe verdacht is iedereen, gezien door `id`? Gebruikt eigen notities en wat
// anderen hardop zeiden. Alleen voor computerspelers en om de kansen te testen.
export function verdenk(spel, id) {
  const s = spel.s, ik = spel.speler(id), andere = spel.levend.filter((p) => p.id !== id).map((p) => p.id), V = Object.fromEntries(s.spelers.map((p) => [p.id, 0]));
  // Waar sloegen de wolven toe? Wie toen ergens anders was, ging in elk geval niet mee.
  const raak = (r) => (s.kroniek || []).find((k) => k.ronde === r)?.nacht?.find((d) => d.oorzaak === 'wolf')?.plek, eenling = spel.telling().wolven === 1;
  const geest = (r) => (ik.notities || []).some((n) => n.k === 'zweef' && n.ronde === r);
  const weeg = (n, g) => {
    const plus = (x, v) => { if (x in V) V[x] += v * g; }, plek = raak(n.ronde);
    // Een jagende wolf wordt nooit herkend. Wie bij naam gezien is, was die nacht dus niet op jacht.
    if (n.k === 'erbij' || n.k === 'langs') n.wie.forEach((x) => plus(x, g === 1 && geest(n.ronde) ? -8 : plek ? (eenling ? -2.5 : -0.9) : -0.3));
    // Een geest ziet precies wie er een wolf is, en dus ook wie niet.
    if (n.k === 'ontmaskerd') n.wie.forEach((x) => plus(x, 20));
    if (n.k === 'weg') plus(n.wie, plek ? 0.6 : 0.25);
    // Wie zich verstopte, ging die nacht niet mee op jacht.
    if (n.k === 'brief' && n.op === null && plek) plus(n.wie, eenling ? -2.5 : -0.9);
    // Wie achter een dichte deur zat, kon die nacht niet mee op jacht.
    if ((n.k === 'dicht' || n.k === 'slot') && !n.zelf) plus(n.wie, plek ? (eenling ? -2.5 : -0.9) : 0.5);
    if (n.k === 'ster') plus(n.wie, n.rol === 'wolf' ? 8 : -8);
  };
  for (const n of ik.notities || []) weeg(n, 1);
  // Een raaf is een aanwijzing, maar dode wolven sturen er ook.
  const doden = s.spelers.filter((p) => !p.leeft), eerlijk = doden.length ? doden.filter((p) => p.rol !== 'wolf').length / doden.length : 0;
  for (const k of s.kroniek || []) for (const [x, n] of Object.entries(k.raven || {})) if (x in V) V[x] += 0.45 * n * (s.opties.toonRol ? eerlijk : 0.6);
  // Lag er een slachtoffer in het huis van iemand die nog leeft, dan heeft die wat uit te leggen.
  for (const k of s.kroniek || []) for (const d of k.nacht || []) if (d.oorzaak === 'wolf' && d.plek !== d.id && spel.speler(d.plek)?.leeft) V[d.plek] += 0.9;
  const eigen = { ...V };
  for (const z of s.gezegd || []) {
    if (z.van === id) continue;
    const p = spel.speler(z.van), bekend = !p.leeft && s.opties.toonRol;
    // Woorden van een ontmaskerde wolf tellen niet meer, die van een bewezen dorpeling juist wel.
    if (z.n.k === 'beschermd') V[z.van] -= 0.8;
    weeg(z.n, bekend ? (p.rol === 'wolf' ? 0 : 1) : 0.55 / (1 + Math.exp(eigen[z.van] - 1)));
  }
  return Object.fromEntries(andere.map((x) => [x, V[x]]));
}
