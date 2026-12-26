// Wat je 's nachts zag, als zin. Een notitie is gewone JSON: { k: soort, ronde, wie?, plek?, ... }.
// Een plek is het id van een bewoner (diens huis) of 'toren'.
const rij = (n, w = 'en') => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ` ${w} ` + n[n.length - 1]);
const Kap = (t) => t[0].toUpperCase() + t.slice(1);

// "bij Bram", "thuis" of "in de sterrentoren", gezien vanuit het slachtoffer zelf.
export const waar = (plek, naam, zelf) => (plek === 'toren' ? 'in de sterrentoren' : plek === zelf ? 'in het eigen huis' : `in het huis van ${naam(plek)}`);

// Een notitie als zin, voor op de telefoon van wie hem bezit.
export function zin(n, naam) {
  const w = Array.isArray(n.wie) ? rij(n.wie.map(naam)) : n.wie ? naam(n.wie) : '', mv = Array.isArray(n.wie) && n.wie.length > 1;
  switch (n.k) {
    case 'zweef': return `Je zweefde door de muur van het huis van ${w}.`;
    case 'hof': return 'Je bleef op het kerkhof.';
    case 'thuis': return n.nest ? `Je sliep in het huis van ${w} en merkte niets.` : 'Je sliep thuis en merkte niets.';
    case 'wakker': return 'Je verstopte je in je eigen huis en bleef de hele nacht wakker. Overdag slaap je, dus je stem telt dan niet.';
    case 'brief': return `Stembriefje van dag ${n.ronde}: ${w} ${n.op === null ? 'heeft niet gestemd. Dan bleef diegene die nacht wakker.' : n.op === '-' ? 'stemde op niemand.' : `stemde op ${naam(n.op)}.`}`;
    case 'bezoek': return `Je ging kijken in het huis van ${w}.`;
    case 'licht': return n.zelf ? 'Je bewaakte je eigen huis.' : `Je bewaakte het huis van ${w}.`;
    case 'toren': return 'Je was in de sterrentoren.';
    case 'weg': return `${Kap(w)} was nergens te zien.`;
    case 'erbij': return `Je zag daar ${w}.`;
    case 'leeg': return 'Je zag helemaal niemand.';
    case 'langs': return `${Kap(w)} ${mv ? 'kwamen' : 'kwam'} binnen.`;
    case 'stil': return 'Er kwam niemand langs.';
    case 'schild': return 'Er krabde iets aan de deur, maar de lantaarn hield het buiten.';
    case 'kras': return 'Er staan diepe krassen op je voordeur. Gelukkig was er niemand binnen.';
    case 'eigenfles': return 'Je werd wakker met een bittere smaak in je mond. Iemand heeft je gered.';
    case 'jacht': return (n.plek === 'toren' ? 'Jullie slopen naar de sterrentoren' : `Jullie slopen naar het huis van ${naam(n.plek)}`) + { raak: `. Daar ${n.raak.length > 1 ? 'waren' : 'was'} ${rij(n.raak.map(naam))}.`, leeg: ', maar daar was niemand.', licht: ', maar er brandde een lantaarn.' }[n.hoe];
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
    case 'langs': return `Ik bleef wakker. ${w} ${mv ? 'kwamen' : 'kwam'} bij mij binnen.`;
    case 'stil': return 'Ik bleef wakker. Er kwam niemand binnen.';
    case 'thuis': return 'Ik sliep. Ik heb niets gemerkt.';
    case 'schild': return 'Er krabde iets aan de deur, maar er brandde een lantaarn.';
    case 'kras': return 'Er staan krassen op mijn deur. Ik was gelukkig weg.';
    case 'ster': return n.wolf ? `De sterren zeggen: ${w} is een wolf!` : `Volgens de sterren is ${w} te vertrouwen.`;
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
    if (n.k === 'erbij' || n.k === 'langs') n.wie.forEach((x) => plus(x, plek && plek !== n.plek ? (eenling ? -2.5 : -0.9) : -0.3));
    if (n.k === 'weg') plus(n.wie, plek ? 0.6 : 0.25);
    // Wie wakker bleef, ging die nacht niet mee op jacht.
    if (n.k === 'brief' && n.op === null && plek) plus(n.wie, eenling ? -2.5 : -0.9);
    if (n.k === 'ster') plus(n.wie, n.wolf ? 5 : -3);
  };
  for (const n of ik.notities || []) {
    weeg(n, 1);
    // Een geest zag ook de wolven staan. Wie een aanval in dat huis overleefde, is dus zeer verdacht.
    if (n.k === 'erbij' && geest(n.ronde) && raak(n.ronde) === n.plek) for (const x of n.wie) V[x] += 4;
  }
  for (const g of ik.gezien || []) V[g.wie] += g.wolf ? 9 : -9;
  // Een raaf is een aanwijzing, maar dode wolven sturen er ook.
  const doden = s.spelers.filter((p) => !p.leeft), eerlijk = doden.length ? doden.filter((p) => p.rol !== 'wolf').length / doden.length : 0;
  for (const k of s.kroniek || []) for (const [x, n] of Object.entries(k.raven || {})) if (x in V) V[x] += 0.45 * n * (s.opties.toonRol ? eerlijk : 0.6);
  const eigen = { ...V };
  for (const z of s.gezegd || []) {
    if (z.van === id) continue;
    const p = spel.speler(z.van), bekend = !p.leeft && s.opties.toonRol;
    // Woorden van een ontmaskerde wolf tellen niet meer, die van een bewezen dorpeling juist wel.
    weeg(z.n, bekend ? (p.rol === 'wolf' ? 0 : 1) : 0.55 / (1 + Math.exp(eigen[z.van] - 1)));
  }
  return Object.fromEntries(andere.map((x) => [x, V[x]]));
}
