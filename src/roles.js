// Alle rollen van Huilenbeek. `kant` bepaalt met wie je wint.
export const ROLES = {
  wolf: {
    naam: 'Weerwolf', kant: 'wolven', kleur: '#c8452f',
    kort: 'Je hoort bij de roedel.',
    uitleg: 'Vanaf de tweede nacht kiest de roedel samen een huis, of de sterrentoren. Eén van de mensen die daar zijn, sterft. Wie van jullie iets anders doet, heeft een alibi. Jullie winnen zodra jullie in de meerderheid zijn.',
  },
  dorpeling: {
    naam: 'Dorpeling', kant: 'dorp', kleur: '#d9a441',
    kort: 'Je hebt alleen je gezond verstand.',
    uitleg: 'Kies elke nacht wat je doet: slapen, je thuis verstoppen of naar het huis van een ander gaan. Daar kom je alleen binnen als je een vraag goed hebt. Komen de wolven daar ook, dan kun je sterven. Verstop je je, dan telt je stem de volgende dag niet.',
  },
  sterrenkijker: {
    naam: 'Sterrenkijker', kant: 'dorp', kleur: '#7fa8ff',
    kort: 'De sterren vertellen je waar iemand was.',
    uitleg: '’s Nachts kun je naar de sterrentoren gaan en één speler volgen. Je ziet of die sliep, zich verstopte of naar een ander huis ging. Waarom diegene daar was, zie je niet. Pas op: komen de wolven die nacht naar de toren, dan kun je sterven.',
  },
  kruidenmenger: {
    naam: 'Kruidenmenger', kant: 'dorp', kleur: '#6fcf8a',
    kort: 'Je hebt één redmiddel en één gif.',
    uitleg: 'Je hoort elke nacht wie de wolven te pakken kregen. Eén keer per spel kun je diegene redden, en één keer kun je iemand vergiftigen. Dat laatste kan niet in de eerste nacht.',
  },
  lantaarnwachter: {
    naam: 'Lantaarnwachter', kant: 'dorp', kleur: '#ffb65c',
    kort: 'Waar jouw licht brandt, komt geen wolf.',
    uitleg: 'Elke nacht bewaak je één huis, dat mag ook je eigen huis zijn. Iedereen die daar is, ook jijzelf, is veilig voor de wolven. Je mag niet twee nachten achter elkaar hetzelfde huis kiezen.',
  },
  stroper: {
    naam: 'Stroper', kant: 'dorp', kleur: '#c98f5e',
    kort: 'Wie bij jou binnensluipt, loopt gevaar.',
    uitleg: 'Verstop je ’s nachts in je huis en kijk wie er binnenkomt. Eén keer per spel mag je op een van hen schieten. Ook wolven op jacht zie je binnenkomen, maar je ziet niet dat het wolven zijn. Raak je er een, dan vlucht de rest. Jij bent gewend aan de nacht: je stem telt overdag gewoon mee.',
  },
  speelman: {
    naam: 'Speelman', kant: 'dorp', kleur: '#ef7fa3',
    kort: 'Jouw lied maakt twee mensen verliefd.',
    uitleg: 'In de eerste nacht kies je twee geliefden. Zij zijn elke nacht samen en maken samen één plan. Sterft de één ’s nachts, dan sterft de ander ook. Stuurt het dorp er één weg, dan blijft de ander in leven. Zitten ze in verschillende kampen, dan winnen ze samen als laatste twee.',
  },
  slotenmaker: {
    naam: 'Slotenmaker', kant: 'dorp', kleur: '#b8c4d6',
    kort: 'Jij doet elke nacht één huis op slot.',
    uitleg: 'Niemand kan dat huis nog in of uit, ook de wolven niet. Wie er woont en op pad wilde, blijft thuis. Daarna slaap je zelf thuis. Je mag ook je eigen huis kiezen, maar niet twee nachten achter elkaar hetzelfde huis.',
  },
};
export const SPECIALS = ['sterrenkijker', 'kruidenmenger', 'lantaarnwachter', 'stroper', 'slotenmaker', 'speelman'];

export const MIN_SPELERS = 4;
export const MAX_SPELERS = 16;

export function wolvenVoor(n) {
  return n <= 6 ? 1 : n <= 12 ? 2 : 3;
}
const VANAF = { sterrenkijker: 4, kruidenmenger: 6, lantaarnwachter: 7, stroper: 7, slotenmaker: 9, speelman: 10 };
export function standaardRollen(n) {
  return SPECIALS.filter((r) => n >= VANAF[r]);
}

// Zestien kleuren die op tv ook in het donker uit elkaar te houden zijn.
export const KLEUREN = [
  '#e2483d', '#3f8fe0', '#f2b632', '#3fae6a', '#a765d8', '#f07f2e', '#38b9b3', '#ec6fa6',
  '#8fbf3a', '#5a63d6', '#c98a55', '#d93b7c', '#6fc7f2', '#b7a7f2', '#e9e2cf', '#7d8794',
];
// Hoe die kleuren heten, en welke te veel op elkaar lijken om samen in een vraag te staan.
export const KLEURNAAM = ['Rood', 'Blauw', 'Geel', 'Groen', 'Paars', 'Oranje', 'Turquoise', 'Roze', 'Lichtgroen', 'Donkerblauw', 'Bruin', 'Framboos', 'Lichtblauw', 'Lila', 'Wit', 'Grijs'];
export const LIJKT_OP = [[11, 5], [9, 12], [5, 10], [8, 6], [13, 9, 11], [0, 10, 2], [3, 12], [11, 13], [3], [1, 4, 13], [5, 2], [0, 7, 4], [1, 6], [4, 7, 9], [15], [14]];
