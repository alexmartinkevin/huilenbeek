// Wat er 's nachts te zien is: de plekken, de klusjes en de zinnen in ieders
// notitieboekje. Een notitie is gewone JSON: { k: soort, ronde, wie?, plek?, ... }.
export const PLEKKEN_NACHT = {
  toren: 'bij de sterrentoren', molen: 'bij de molen', kerk: 'bij de kerk',
  brug: 'op de brug', hut: 'bij de kruidenhut', linde: 'bij de oude linde',
};
export const KLUSSEN = [
  { plek: 'toren', tekst: 'Breng nieuwe kaarsen naar de sterrentoren' },
  { plek: 'toren', tekst: 'Veeg de trap van de sterrentoren' },
  { plek: 'molen', tekst: 'Smeer de wieken van de molen' },
  { plek: 'molen', tekst: 'Haal stiekem een zak meel bij de molen' },
  { plek: 'kerk', tekst: 'Zet de kerkklok gelijk' },
  { plek: 'kerk', tekst: 'Leg bloemen op het kerkhof' },
  { plek: 'brug', tekst: 'Haal de fuik op bij de brug' },
  { plek: 'brug', tekst: 'Zoek je verloren ring bij de brug' },
  { plek: 'hut', tekst: 'Haal hoestdrank bij de kruidenhut', flesjes: true },
  { plek: 'hut', tekst: 'Breng paddenstoelen naar de kruidenhut' },
  { plek: 'linde', tekst: 'Zoek het weggelopen schaap bij de oude linde' },
  { plek: 'linde', tekst: 'Begraaf je spaargeld onder de oude linde' },
];
// Zoveel klusjes moet je doen voor je een tip krijgt.
export const KLUS_NODIG = 2;

const rij = (n, w = 'en') => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ` ${w} ` + n[n.length - 1]);

// Een notitie als zin, voor op de telefoon van wie hem bezit.
export function zin(n, naam) {
  const w = Array.isArray(n.wie) ? n.wie.map(naam) : n.wie ? naam(n.wie) : '', p = PLEKKEN_NACHT[n.plek];
  switch (n.k) {
    case 'plek': return `Je was ${p}.`;
    case 'bezoek': return `Je ging langs bij ${w}.`;
    case 'thuis': return n.nest ? `Je bleef binnen, in het huis van ${w}.` : 'Je bleef thuis.';
    case 'licht': return n.zelf ? 'Je bewaakte je eigen huis.' : `Je bewaakte het huis van ${w}.`;
    case 'samen': return `${w} was ook ${p}.`;
    case 'onderweg': return `Onderweg zag je ${w} over straat lopen.`;
    case 'alleen': return 'Je kwam daar niemand tegen.';
    case 'open': return `${w} deed open.`;
    case 'dicht': return `Er deed niemand open bij ${w}.`;
    case 'stemmen': return `Je hoorde twee stemmen in het huis van ${w}.`;
    case 'flesjes': return `Er stonden drankflesjes in het huis van ${w}.`;
    case 'vet': return `Er lag vers kaarsvet op de stoep van ${w}.`;
    case 'schim': return `Bij het huis van ${naam(n.bij)} sloop iemand weg. Het was ${rij(w, 'of')}.`;
    case 'klop': return `${w} klopte bij je aan.`;
    case 'gemist': return `${w} klopte bij je aan toen je weg was.`;
    case 'eigenvet': return 'Er ligt vers kaarsvet op je stoep. Iemand waakte over je huis.';
    case 'eigenfles': return 'Er staan drankflesjes op je vensterbank. Iemand heeft je gered.';
    case 'kras': return 'Er staan diepe krassen op je voordeur. Gelukkig sliep je ergens anders.';
    case 'klus': return `Je klusje is gelukt. Nog ${n.nog} en je krijgt een tip.`;
    case 'tip': return `Een uil fluistert: onder ${rij(w)} zit zeker een wolf.`;
    case 'smoes': return `Smoes die je kunt vertellen: een uil fluisterde dat er onder ${rij(w)} zeker een wolf zit.`;
    case 'jacht': return n.hoe === 'raak' ? `Jij sloop naar het huis van ${w}.` : n.hoe === 'leeg' ? `Jij sloop naar het huis van ${w}, maar daar was niemand.` : `Jij sloop naar het huis van ${w}, maar er brandde een licht.`;
    case 'betrapt': return `${w} liep daar rond en heeft je misschien gezien.`;
  }
  return '';
}
// Dezelfde notitie als iets wat iemand hardop zegt bij het vuur.
export function hardop(n, naam) {
  const w = Array.isArray(n.wie) ? n.wie.map(naam) : n.wie ? naam(n.wie) : '', p = PLEKKEN_NACHT[n.plek];
  switch (n.k) {
    case 'samen': return `Ik zag ${w} ${p}.`;
    case 'onderweg': return `Ik zag ${w} over straat lopen.`;
    case 'open': return `${w} was gewoon thuis.`;
    case 'dicht': return `${w} was vannacht niet thuis!`;
    case 'stemmen': return `Bij ${w} hoorde ik twee stemmen.`;
    case 'schim': return `Bij ${naam(n.bij)} sloop iemand weg. ${rij(w, 'of')}!`;
    case 'klop': return `${w} klopte bij mij aan.`;
    case 'gemist': return `${w} stond bij mij voor de deur.`;
    case 'tip': return `Een uil zei: ${rij(w, 'of')} is een wolf.`;
    case 'ster': return n.wolf ? `De sterren zeggen: ${w} is een wolf!` : `Volgens de sterren is ${w} te vertrouwen.`;
  }
  return '';
}

// Hoe verdacht is iedereen, gezien door `id`? Gebruikt eigen notities en wat
// anderen hardop zeiden. Alleen voor computerspelers en om de kansen te testen.
export function verdenk(spel, id) {
  const s = spel.s, ik = spel.speler(id), andere = spel.levend.filter((p) => p.id !== id).map((p) => p.id), V = Object.fromEntries(s.spelers.map((p) => [p.id, 0]));
  const weeg = (n, g) => {
    const plus = (x, v) => { if (x in V) V[x] += v * g; };
    if (n.k === 'tip') n.wie.forEach((x) => plus(x, 0.75));
    if (n.k === 'schim') { const raak = spel.speler(n.bij)?.weg; const wolf = raak?.oorzaak === 'wolf' && raak.ronde === n.ronde; n.wie.forEach((x) => plus(x, wolf ? 1.2 : 0.15)); }
    if (n.k === 'dicht') plus(n.wie, 0.15);
    if (n.k === 'open') plus(n.wie, -0.3);
    if (n.k === 'ster') plus(n.wie, n.wolf ? 5 : -3);
  };
  for (const n of ik.notities || []) weeg(n, 1);
  for (const g of ik.gezien || []) V[g.wie] += g.wolf ? 9 : -9;
  const eigen = { ...V };
  for (const z of s.gezegd || []) {
    if (z.van === id) continue;
    const p = spel.speler(z.van), bekend = !p.leeft && s.opties.toonRol;
    // Woorden van een ontmaskerde wolf tellen niet meer, die van een bewezen dorpeling juist wel.
    weeg(z.n, bekend ? (p.rol === 'wolf' ? 0 : 1) : 0.55 / (1 + Math.exp(eigen[z.van] - 1)));
  }
  return Object.fromEntries(andere.map((x) => [x, V[x]]));
}
