// Alle rollen van Huilenbeek. `kant` bepaalt met wie je wint.
export const ROLES = {
  wolf: {
    naam: 'Weerwolf', kant: 'wolven', kleur: '#c8452f',
    kort: 'Je hoort bij de roedel.',
    uitleg: 'Elke nacht kiest de roedel samen één slachtoffer. Eén van jullie sluipt erheen en kan gezien worden, dus zorg voor een alibi. Jullie winnen zodra er evenveel wolven als andere dorpelingen over zijn.',
  },
  dorpeling: {
    naam: 'Dorpeling', kant: 'dorp', kleur: '#d9a441',
    kort: 'Je hebt alleen je gezond verstand.',
    uitleg: '’s Nachts doe je geheime klusjes of ga je bij iemand langs. Zo zie je wie er op pad is. Vergelijk overdag de verhalen.',
  },
  sterrenkijker: {
    naam: 'Sterrenkijker', kant: 'dorp', kleur: '#7fa8ff',
    kort: 'De sterren vertellen je wie een wolf is.',
    uitleg: '’s Nachts loop je naar de toren en richt je de kijker op één huis. Zo weet je of daar een weerwolf woont. Maar wie jou ziet lopen, gaat vragen stellen.',
  },
  kruidenmenger: {
    naam: 'Kruidenmenger', kant: 'dorp', kleur: '#6fcf8a',
    kort: 'Je hebt één redmiddel en één gif.',
    uitleg: 'Je hoort elke nacht wie de wolven te pakken kregen. Eén keer per spel kun je iemand redden, en één keer kun je iemand vergiftigen. In jouw huis staan altijd flesjes.',
  },
  lantaarnwachter: {
    naam: 'Lantaarnwachter', kant: 'dorp', kleur: '#ffb65c',
    kort: 'Waar jouw licht brandt, komt geen wolf.',
    uitleg: 'Elke nacht bewaak je één huis, dat mag ook je eigen huis zijn. De wolven kunnen daar niet naar binnen, maar je laat wel kaarsvet achter. Je mag niet twee nachten achter elkaar hetzelfde huis kiezen.',
  },
  valkenier: {
    naam: 'Valkenier', kant: 'dorp', kleur: '#c98f5e',
    kort: 'Als jij gaat, gaat er iemand met je mee.',
    uitleg: 'Verlaat je het spel, hoe dan ook, dan stuur je je valk nog één keer op pad. Jij kiest wie hij meeneemt.',
  },
  speelman: {
    naam: 'Speelman', kant: 'dorp', kleur: '#ef7fa3',
    kort: 'Jouw lied maakt twee mensen verliefd.',
    uitleg: 'In de eerste nacht kies je twee geliefden. Ze slapen samen en kiezen in welk huis. Gaat de één, dan gaat de ander ook. Zitten ze in verschillende kampen, dan winnen ze samen als laatste twee.',
  },
  nar: {
    naam: 'Nar', kant: 'nar', kleur: '#b98cf0',
    kort: 'Jij wílt weggestemd worden.',
    uitleg: 'Je speelt voor jezelf. Stemt het dorp jou weg, dan win je in je eentje en is het spel meteen voorbij.',
  },
};
export const SPECIALS = ['sterrenkijker', 'kruidenmenger', 'lantaarnwachter', 'valkenier', 'speelman', 'nar'];

export const MIN_SPELERS = 4;
export const MAX_SPELERS = 16;

export function wolvenVoor(n) {
  return n <= 6 ? 1 : n <= 10 ? 2 : n <= 14 ? 3 : 4;
}
const VANAF = { sterrenkijker: 4, kruidenmenger: 6, lantaarnwachter: 7, valkenier: 8, speelman: 9, nar: 10 };
export function standaardRollen(n) {
  return SPECIALS.filter((r) => n >= VANAF[r]);
}

// Zestien kleuren die op tv ook in het donker uit elkaar te houden zijn.
export const KLEUREN = [
  '#e2483d', '#3f8fe0', '#f2b632', '#3fae6a', '#a765d8', '#f07f2e', '#38b9b3', '#ec6fa6',
  '#8fbf3a', '#5a63d6', '#c98a55', '#d93b7c', '#6fc7f2', '#b7a7f2', '#e9e2cf', '#7d8794',
];
