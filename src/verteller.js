// De verteller: 95 ingesproken zinnen in geluid/verteller/01.mp3 tot en met 95.mp3.
// Namen van spelers zijn elke keer anders en zitten er dus niet in; die staan alleen op de tv.
// Per zin: de tekst, hoeveel seconden hij duurt, en na hoeveel seconden de tweede zin erin begint.
// De adempauzes zijn achteraf langer gemaakt met tools/adempauze.py.
export const ZINNEN = [
  ["Welkom in Huilenbeek. Een gezellig dorp. Maar een paar bewoners zijn stiekem weerwolven.", 6.83, 2.52],
  ["Jij krijgt een geheime rol. Je ziet hem op je telefoon. Laat hem aan niemand zien.", 5.88, 2.62],
  ["Kies samen een burgemeester. Die ziet elke ochtend één anonieme stem van de dag ervoor.", 5.88, 2.67],
  ["Kies wat je ’s nachts doet. Slaap je, verstop je je, of ga je op bezoek? Zodra je je verstopt zie je wie er die nacht in jouw huis komen, zij zien jou niet. Dit kan maar één keer. Als je op bezoek gaat zie je iedereen die in de nacht in dat huis is. Let op: na verstoppen of op bezoek gaan telt je stem de volgende dag niet mee.", 21.53, 2.18],
  ["De wolven gaan samen op jacht. Ze kiezen samen één huis. Iedereen die daar is, kan sterven.", 6.75, 2.65],
  ["Kijk daarna wat jij zag. Je ziet wie er in hetzelfde huis was als jij. Laat niemand meekijken.", 6.66, 2.42],
  ["De zon komt op. Het dorp hoort wie er dood is, en waar diegene gevonden is.", 4.27, 1.97],
  ["Praat met elkaar. Wat zag je vannacht? Wie is volgens jullie de wolf?", 4.84, 1.88],
  ["Stem wie er weg moet. Wie de meeste stemmen krijgt, verlaat het dorp. Is het gelijk, dan blijft iedereen. De stemmen zijn anoniem.", 9.03, 2.3],
  ["Dood of weggestemd? Dan speel je door als geest. Je zweeft ’s nachts binnen waar je wil en stuurt de volgende ochtend een raaf naar het huis van degene die je verdenkt.", 10.18, 2.46],
  ["Wie wint er? Het dorp wint als alle wolven weg zijn. De wolven winnen als zij de meerderheid hebben.", 6.87, 1.72],
  ["Pak je telefoon. Nu krijg je jouw geheime rol. Veel plezier!", 5.18, 1.89],
  ["Wie is wie in Huilenbeek? Er zijn acht rollen. Wat kan iedereen?", 5.35, 2.64],
  ["De dorpeling. Heeft geen gave. Slaap thuis, verstop je één keer, of ga kijken bij een ander.", 7.02, 1.8],
  ["De weerwolf. Blijf thuis of ga op jacht. De roedel kiest elke nacht samen één huis. Wie daar is, kan sterven.", 9.07, 1.76],
  ["De sterrenkijker. Kan ’s nachts in de sterrentoren de rol van één willekeurige speler zien.", 5.59, 1.95],
  ["De kruidenmenger. Heeft één drankje tegen een wolvenbeet en één gif. Elk werkt één keer.", 6.73, 1.91],
  ["De beschermer. Kiest elke nacht één ander om te beschermen tegen een wolvenbeet.", 5.13, 1.82],
  ["De stroper. Komen de wolven bij hem thuis, dan neemt hij één wolf mee in zijn graf. Dit gebeurt alleen als er nog meer dan één wolf is.", 8.52, 1.78],
  ["De slotenmaker. Doet elke nacht één ander huis op slot. Niemand kan erin of eruit, ook de wolven niet.", 7.67, 1.99],
  ["De liefdesmaker. Maakt voor de eerste nacht twee spelers verliefd. Zij kiezen vervolgens elke nacht bij wie van de twee zij slapen. De eerste wolvenaanval overleven ze als ze samen slapen. Daarna sterven ze beiden als een van de twee wordt gebeten of eruit gestemd.", 17.19, 2.0],
  ["Welke rol krijg jij? Je ziet het zo op je telefoon. Verklap het niet!", 5.33, 2.21],
  ["Kijk wie je bent. Je rol staat op je telefoon. Laat hem aan niemand zien.", 5.44, 1.96],
  ["Kies een burgemeester. Die ziet elke ochtend één anonieme stem van de dag ervoor. Kies op je telefoon wie je vertrouwt.", 7.89, 2.23],
  ["Het dorp heeft gekozen.", 1.29],
  ["Het stond gelijk. Het lot wijst de burgemeester aan.", 3.76, 1.95],
  ["Huilenbeek heeft een burgemeester!", 2.06],
  ["Elke ochtend na een stemming ziet de burgemeester de stem van één willekeurige speler.", 4.33],
  ["Er hangt liefde in de lucht. Kies een koppel op je telefoon.", 3.88, 2.44],
  ["Twee mensen zijn verliefd. Kijk op je telefoon of jij het bent.", 4.11, 2.37],
  ["Wie krijgt de ketting? De burgemeester kiest nu zelf een opvolger.", 4.29, 2.11],
  ["De opvolger is gekozen.", 1.38],
  ["Er is geen opvolger gekozen. Het lot beslist.", 3.95, 2.78],
  ["De zon gaat onder. Iedereen gaat naar huis.", 3.26, 2.06],
  ["De nacht valt. Pak je telefoon.", 2.86, 1.94],
  ["Wat doe jij vannacht? Kies op je telefoon.", 3.12, 1.96],
  ["Het dorp slaapt. Nog niet iedereen heeft gekozen.", 3.73, 2.1],
  ["Wat deed jij vannacht? Kijk op je telefoon en tik op Gezien.", 4.49, 2.05],
  ["Wie gingen er ’s nachts hun huis uit? Wolven op jacht tellen niet mee.", 4.5, 2.66],
  ["Eén mens ging stilletjes de straat op.", 1.98],
  ["Twee mensen gingen stilletjes de straat op.", 2.12],
  ["Drie mensen gingen stilletjes de straat op.", 2.25],
  ["Vier mensen gingen stilletjes de straat op.", 2.3],
  ["Vijf mensen gingen stilletjes de straat op.", 2.28],
  ["Zes mensen gingen stilletjes de straat op.", 2.35],
  ["Zeven mensen gingen stilletjes de straat op.", 2.39],
  ["Acht mensen gingen stilletjes de straat op.", 2.21],
  ["Negen mensen gingen stilletjes de straat op.", 2.55],
  ["Tien mensen gingen stilletjes de straat op.", 2.21],
  ["Elf mensen gingen stilletjes de straat op.", 2.26],
  ["Twaalf mensen gingen stilletjes de straat op.", 2.6],
  ["Dertien mensen gingen stilletjes de straat op.", 2.61],
  ["Veertien mensen gingen stilletjes de straat op.", 2.45],
  ["Vijftien mensen gingen stilletjes de straat op.", 2.52],
  ["Niemand durfde vannacht naar buiten.", 1.88],
  ["De straten bleven leeg.", 1.63],
  ["Alleen de wind liep over het plein.", 1.85],
  ["Er is vannacht gejaagd.", 1.37],
  ["Er is vannacht niet gejaagd.", 1.53],
  ["De zon komt op.", 1.0],
  ["Iedereen is er nog. Vannacht is er niemand gestorven.", 3.65, 1.89],
  ["Vannacht is er iemand gestorven.", 1.78],
  ["Vannacht zijn er twee mensen gestorven.", 2.04],
  ["Vannacht zijn er drie mensen gestorven.", 1.99],
  ["Het was een vreselijke nacht. Er zijn veel mensen gestorven.", 4.2, 2.59],
  ["Hier is iemand gevonden.", 1.2],
  ["Hier zijn meer mensen gevonden.", 1.54],
  ["Gevonden in het eigen huis.", 1.74],
  ["Gevonden in het huis van een ander.", 1.73],
  ["In de sterrentoren.", 1.17],
  ["Kon niet zonder de geliefde, en gaat mee.", 2.24],
  ["Er zit een raaf op het dak.", 1.38],
  ["Er zitten raven op het dak.", 1.44],
  ["Ook op andere daken zitten raven.", 1.94],
  ["Een stem van gisteren. De burgemeester leest één stembriefje. Daarna praten we.", 6.1, 2.25],
  ["Wie is de wolf? Vertel elkaar wat je vannacht zag. Klopt ieders verhaal?", 5.45, 2.01],
  ["Tijd om te stemmen. Wie moet Huilenbeek verlaten? Stem op je telefoon.", 5.44, 1.93],
  ["Iedereen heeft gestemd.", 1.24],
  ["Gelijke stand. Iedereen blijft.", 3.04, 2.07],
  ["De meeste mensen willen niemand wegsturen. Iedereen blijft.", 4.09, 3.14],
  ["Niemand hoeft te gaan.", 1.28],
  ["Het dorp heeft besloten. Jij moet gaan.", 3.34, 2.3],
  ["Het was een weerwolf!", 1.36],
  ["Het was een gewone dorpeling.", 1.57],
  ["Het was de sterrenkijker.", 1.35],
  ["Het was de kruidenmenger.", 1.29],
  ["Het was de beschermer.", 1.16],
  ["Het was de stroper.", 1.17],
  ["Het was de slotenmaker.", 1.4],
  ["Het was de liefdesmaker.", 1.44],
  ["Het dorp is veilig.", 1.33],
  ["De wolven winnen.", 1.26],
  ["Klaar om te beginnen? Tik op je telefoon als alles duidelijk is.", 4.19, 1.98],
  ["Klaar voor de nacht? Tik op je telefoon als je naar bed wilt.", 3.68, 1.85],
  ["Ben jij verliefd? Kijk op je telefoon en tik daarna op de knop.", 5.14, 1.91],
];
const kaal = (t) => t.toLowerCase().replace(/[^a-zà-ÿ0-9 ]/g, '').replace(/ +/g, ' ').trim(), VAST = new Map(ZINNEN.map(([t], i) => [kaal(t), i + 1]));
// Teksten die op de tv net anders staan, omdat er een naam of een getal in zit. De eerste die past, telt.
const ROL = { 'een weerwolf': 83, weerwolf: 83, dorpeling: 84, sterrenkijker: 85, kruidenmenger: 86, beschermer: 87, stroper: 88, slotenmaker: 89, liefdesmaker: 90 };
const ANDERS = [
  [/^Nacht \d+\. Pak je telefoon/, 35], [/^De zon komt op\. Dag \d+/, 60], [/^(\d+) mens(en)? ging(?:en)? stilletjes/, (m) => 39 + Math.min(15, +m[1])],
  [/^(\d+) mensen zijn dood\./, (m) => ({ 2: 63, 3: 64 })[m[1]] || 65], [/^.+ is dood\. .*gevonden/, 62],
  [/^(In het huis van .+|In de sterrentoren)\. Hier zijn \d+ mensen gevonden/, 67], [/^(In het huis van .+|In de sterrentoren)\. $/, 66],
  [/\. Gevonden in het eigen huis\.$/, 68], [/\. Gevonden in de sterrentoren\.$/, 70], [/\. Gevonden in het huis van .+\.$/, 69], [/\. Kon niet zonder de geliefde/, 71],
  [/^Er zit een raaf op het dak van /, 72], [/^Er zitten \d+ raven op het dak van /, 73], [/^Een stem van gisteren\. /, 75], [/^Wie krijgt de ketting\?/, 31],
  [/^Het stond gelijk\. Het lot/, 26], [/^Er is geen opvolger gekozen/, 33], [/^.+ heeft gekozen\. $/, 32], [/^.+ is burgemeester\. $/, 27], [/ moet gaan\.$/, 82],
];
// Welke zin hoort bij deze tekst op de tv? 0 = de verteller zwijgt.
export function zinBij(t) {
  const v = VAST.get(kaal(t)); if (v) return v;
  for (const [r, w] of ANDERS) { const m = t.match(r); if (m) return typeof w === 'function' ? w(m) : w; }
  const m = t.match(/\. ([^.]+)$/); return (m && ROL[m[1].toLowerCase()]) || 0;
}
export const duurVan = (nr) => (nr ? ZINNEN[nr - 1][1] : 0);
// Wanneer begint de verteller aan de ondertitel? Dan pas verschijnt die ook in beeld.
export const tweedeVan = (nr) => (nr && ZINNEN[nr - 1][2]) || 0.9;
const RUST = 1000; // zo lang is het stil na elke tekst

// Leest de zinnen één voor één voor. Praat de verteller nog, dan wacht de volgende zin even. Duurt dat te lang, dan vervalt hij.
export class Verteller {
  constructor(geluid) { this.g = geluid; this.rij = []; this.laatst = new Map(); this.nr = 0; }
  zeg(t) {
    let n = zinBij(t); const nu = performance.now(), net = (k, s) => nu - (this.laatst.get(k) ?? -1e9) < s * 1000;
    if ((n === 72 || n === 73) && (net(72, 20) || net(73, 20))) n = 74; // de volgende daken
    if (!n || net(n, 12)) return; this.laatst.set(n, nu); this.rij = [...this.rij.slice(-1), [n, nu]]; this.volgende();
  }
  // Wat nog wacht, hoeft niet meer: er begint een nieuw beeld.
  wis() { this.rij = []; }
  stil() { this.wis(); this.nr++; try { this.bron?.stop(); } catch {} this.bron = null; this.bezig = false; this.g.demp(false); }
  async volgende() {
    if (this.bezig || !this.rij.length) return; const [n, sinds] = this.rij.shift(); if (performance.now() - sinds > 12000) { this.bij?.(n, 'overgeslagen'); return this.volgende(); } this.bezig = true; const nr = ++this.nr;
    const klaar = () => { if (nr !== this.nr) return; this.bron = null; if (!this.rij.length) this.g.demp(false); setTimeout(() => { if (nr !== this.nr) return; this.bezig = false; this.volgende(); }, RUST); };
    try { const b = await this.g.stem(n); if (nr !== this.nr) { b?.stop(); return; } if (!b) { this.bij?.(n, 'geen geluid'); return klaar(); } this.bij?.(n); this.bron = b; this.g.demp(true); b.onended = klaar; } catch (e) { console.warn('verteller', n, e); klaar(); }
  }
}
