// Alle rollen van Huilenbeek. `kant` bepaalt met wie je wint.
export const ROLES = {
  wolf: {
    naam: 'Weerwolf', kant: 'wolven', kleur: '#c8452f',
    kort: 'Je hoort bij de roedel.',
    uitleg: '’s Nachts kiest de roedel samen een huis, of de sterrentoren. Pas als jullie allemaal dezelfde plek kiezen, kunnen jullie op Klaar tikken. Iedereen die daar is, sterft, behalve wie beschermd is. Wolven doden elkaar niet. Blijf je slapen, dan heb je een alibi. Jullie winnen zodra jullie in de meerderheid zijn.',
  },
  dorpeling: {
    naam: 'Dorpeling', kant: 'dorp', kleur: '#d9a441',
    kort: 'Je hebt alleen je gezond verstand.',
    uitleg: 'Kies elke nacht wat je doet: slapen, op bezoek gaan of je thuis verstoppen. Op bezoek zie je wie er is, maar komen de wolven daar ook, dan sterf je. Slaap je thuis, dan zie je wie er bij jou binnenkomt. Verstoppen mag één keer per spel. Je bent dan veilig en niemand ziet jou. Pas op: de volgende dag telt je stem niet.',
  },
  sterrenkijker: {
    naam: 'Sterrenkijker', kant: 'dorp', kleur: '#7fa8ff',
    kort: 'De sterren vertellen je wie iemand echt is.',
    uitleg: '’s Nachts kun je één speler kiezen. Je ziet dan welke rol die heeft. Je bent die nacht vanzelf in de sterrentoren. Pas op: komen de wolven die nacht naar de toren, dan sterf je.',
  },
  kruidenmenger: {
    naam: 'Kruidenmenger', kant: 'dorp', kleur: '#6fcf8a',
    kort: 'Je hebt één redmiddel en één gif.',
    uitleg: 'Je ziet elke nacht wie er door de wolven zijn gebeten, maar niet welke rol zij hebben. Eén keer per spel kun je één van hen redden, en één keer kun je iemand vergiftigen. Je redmiddel helpt alleen tegen een wolvenbeet. Verstop je je, dan kun je die nacht niets brouwen.',
  },
  lantaarnwachter: {
    naam: 'Beschermer', kant: 'dorp', kleur: '#ffb65c',
    kort: 'Wie jij kiest, is vannacht veilig voor een wolvenbeet.',
    uitleg: 'Elke nacht kies je één ander. De wolven kunnen die speler deze nacht niet doodbijten, waar diegene ook is. Tegen gif, de stroper of liefdesverdriet helpt het niet. Jezelf kiezen mag niet, en je mag iedereen maar één keer per spel kiezen. Zelf slaap je thuis.',
  },
  stroper: {
    naam: 'Stroper', kant: 'dorp', kleur: '#c98f5e',
    kort: 'Wie jou thuis aanvalt, gaat er zelf aan.',
    uitleg: 'Je hoeft hier niets voor te doen. Ben je in je eigen huis en komen de wolven daar, dan sleep je één wolf mee de dood in. Dat kan alleen als er nog minstens twee wolven leven. Ben je ergens anders, dan gebeurt dat niet.',
  },
  speelman: {
    naam: 'Liefdesmaker', kant: 'dorp', kleur: '#ef7fa3',
    kort: 'Jij maakt twee mensen verliefd.',
    uitleg: 'Voor de eerste nacht kies je een koppel. Zij kiezen elke nacht of ze thuis slapen of bij elkaar. Slapen ze samen, dan overleven ze de eerste aanval. Sterft of vertrekt de één, dan gaat de ander mee.',
  },
  slotenmaker: {
    naam: 'Slotenmaker', kant: 'dorp', kleur: '#b8c4d6',
    kort: 'Jij doet elke nacht één huis op slot.',
    uitleg: 'Niemand kan dat huis nog in of uit, ook de wolven niet. Wie er woont en op pad wilde, blijft thuis. Je mag ook je eigen huis kiezen, maar elk huis maar één keer per spel. Zelf slaap je thuis.',
  },
};
export const SPECIALS = ['sterrenkijker', 'kruidenmenger', 'lantaarnwachter', 'stroper', 'slotenmaker', 'speelman'];

// Waaruit de spelleider kan kiezen, in seconden.
export const DENKTIJDEN = [30, 45, 60, 90, 120, 180], PRAATTIJDEN = [60, 120, 180, 300, 420];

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
