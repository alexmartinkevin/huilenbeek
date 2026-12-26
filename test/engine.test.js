import test from 'node:test';
import assert from 'node:assert/strict';
import { Spel, botZet } from '../src/engine.js';

function rngVan(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function maak(n, rollen, seed = 1) {
  const klok = { t: 1000 };
  const s = new Spel({ rng: rngVan(seed), now: () => klok.t });
  for (let i = 0; i < n; i++) s.meedoen({ id: 'p' + i, naam: 'S' + i });
  if (rollen) { s.start(); s.s.spelers.forEach((p, i) => (p.rol = rollen[i])); }
  return { s, klok };
}
const FILM = ['nacht', 'ochtend', 'valkuit', 'uitslag'];
const film = (s) => { while (FILM.includes(s.s.fase.naam)) s.gezien(s.s.fase.id); };
// Korte schrijfwijze: { keus: ['p3'] } wordt wat die rol met p3 doet.
const pad = (s, id, m) => { if (!m.keus) return m; const wie = m.keus[0], rol = s.speler(id).rol; return rol === 'wolf' ? { prooi: wie, wat: 'thuis' } : rol === 'sterrenkijker' ? { wat: 'toren', wie } : rol === 'lantaarnwachter' ? { wat: 'licht', wie } : { wat: 'bezoek', wie }; };
const nacht = (g, keuzes) => { // keuzes: {kies:{p0:..}, brouw:{..}}
  const { s, klok } = g;
  if (s.s.fase.naam === 'rollen') { s.nieuweNacht(); }
  if (s.s.fase.naam === 'nacht') s.gezien(s.s.fase.id);
  for (const stap of ['lied', 'kies', 'brouw']) {
    if (s.s.fase.naam !== stap) continue;
    for (const [id, m] of Object.entries(keuzes[stap] || {})) assert.ok(s.invoer(id, { fase: s.s.fase.id, ...(stap === 'kies' ? pad(s, id, m) : m) }), `${stap} ${id}`);
    klok.t += 90000; s.tik();
  }
};
const stem = (g, op) => {
  const { s, klok } = g;
  if (s.s.fase.naam === 'dag') s.naarStemmen();
  assert.equal(s.s.fase.naam, 'stem');
  for (const [id, k] of Object.entries(op)) assert.ok(s.invoer(id, { fase: s.s.fase.id, ...(k === '-' ? { niemand: true } : { keus: [k] }) }));
  if (s.s.fase.naam === 'stem') { klok.t += 90000; s.tik(); }
};

test('duizend botpotjes lopen allemaal af', () => {
  const winst = {};
  for (let i = 0; i < 1000; i++) {
    const n = 4 + (i % 13), rng = rngVan(i * 7 + 3);
    const { s, klok } = maak(n, null, i);
    if (i % 3 === 0) s.zetOpties({ rollen: ['sterrenkijker', 'kruidenmenger', 'lantaarnwachter', 'valkenier', 'speelman', 'nar'] });
    assert.ok(s.start().ok);
    let stappen = 0;
    while (s.s.fase.naam !== 'einde') {
      assert.ok(++stappen < 600, `loopt vast in ${s.s.fase.naam}`);
      film(s);
      for (const p of s.s.spelers) { const m = botZet(s, p.id, rng); if (m) assert.ok(s.invoer(p.id, m)); }
      klok.t += 5000; s.tik();
    }
    const k = s.s.winnaar.kant; winst[k] = (winst[k] || 0) + 1;
  }
  console.log(winst);
});

test('lantaarn en redmiddel houden de wolf tegen, gif niet', () => {
  const R = ['wolf', 'lantaarnwachter', 'kruidenmenger', 'dorpeling', 'dorpeling', 'dorpeling'];
  let g = maak(6, R);
  nacht(g, { kies: { p0: { keus: ['p3'] }, p1: { keus: ['p3'] } } });
  assert.deepEqual(g.s.s.fase.data.weg, []);
  film(g.s); stem(g, { p0: '-', p1: '-', p2: '-' }); film(g.s);

  assert.ok(!g.s.vraag('p1').licht.includes('p3'), 'niet twee keer hetzelfde huis');
  nacht(g, { kies: { p0: { keus: ['p4'] } }, brouw: { p2: { knop: 'red' } } });
  assert.deepEqual(g.s.s.fase.data.weg, []);
  film(g.s); stem(g, {}); film(g.s);
  nacht(g, { kies: { p0: { keus: ['p4'] }, p1: { keus: ['p5'] } }, brouw: { p2: { knop: 'gif', doel: 'p5' } } });
  assert.deepEqual(g.s.s.fase.data.weg.map((d) => d.id).sort(), ['p4', 'p5']);
});

test('geliefden gaan samen, en winnen samen als laatste twee', () => {
  const g = maak(5, ['wolf', 'speelman', 'dorpeling', 'dorpeling', 'dorpeling']);
  nacht(g, { lied: { p1: { keus: ['p0', 'p2'] } }, kies: { p0: { keus: ['p1'] } } });
  film(g.s); stem(g, { p0: 'p3', p2: 'p3' }); film(g.s);
  nacht(g, { kies: { p0: { keus: ['p4'] } } }); film(g.s);
  assert.equal(g.s.s.winnaar.kant, 'geliefden');
  const h = maak(6, ['wolf', 'speelman', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling']);
  nacht(h, { lied: { p1: { keus: ['p4', 'p2'] } }, kies: { p2: { nest: 'p2' }, p0: { keus: ['p2'] } } });
  assert.deepEqual(h.s.s.fase.data.weg.map((d) => [d.id, d.oorzaak]), [['p2', 'wolf'], ['p4', 'liefde']]);
});

test('valkenier neemt iemand mee en kan zo het spel beslissen', () => {
  const g = maak(5, ['wolf', 'valkenier', 'dorpeling', 'dorpeling', 'dorpeling']);
  nacht(g, { kies: { p0: { keus: ['p1'] } } });
  g.s.gezien(g.s.s.fase.id);
  assert.equal(g.s.s.fase.naam, 'valk');
  assert.equal(g.s.vraag('p2'), null);
  assert.ok(g.s.invoer('p1', { fase: g.s.s.fase.id, keus: ['p0'] }));
  film(g.s);
  assert.equal(g.s.s.winnaar.kant, 'dorp');
});

test('gelijke stand geeft een herstemming, daarna niemand; nar wint', () => {
  const g = maak(6, ['wolf', 'nar', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling']);
  nacht(g, {}); film(g.s);
  stem(g, { p0: 'p2', p2: 'p0' }); film(g.s);
  assert.equal(g.s.s.fase.naam, 'stem');
  assert.deepEqual(g.s.s.fase.data.uit.sort(), ['p0', 'p2']);
  stem(g, { p0: 'p2', p2: 'p0' }); film(g.s);
  assert.equal(g.s.s.ronde, 2);
  nacht(g, {}); film(g.s);
  stem(g, { p0: 'p1', p2: 'p1' }); film(g.s);
  assert.equal(g.s.s.winnaar.kant, 'nar');
});

test('niets geheims in het openbare beeld of bij een ander', () => {
  const g = maak(7, ['wolf', 'sterrenkijker', 'kruidenmenger', 'lantaarnwachter', 'speelman', 'dorpeling', 'dorpeling']);
  const { s, klok } = g; s.nieuweNacht(); s.gezien(s.s.fase.id);
  const controle = () => {
    const o = JSON.stringify(s.openbaar());
    for (const x of ['prooi', 'ster"', '"licht', '"keus"', 'notities', 'klus', 'nest', '"zeg', 'flesjes', 'jacht']) assert.ok(!o.includes(x), `${x} lekt in ${s.s.fase.naam}`);
    assert.ok(s.openbaar().spelers.every((p) => p.rol === null));
    const v = s.voorSpeler('p5');
    assert.ok(!('roedel' in v.ik) && !('prooi' in v.ik) && !('alles' in v.ik));
  };
  controle();
  s.invoer('p4', { fase: s.s.fase.id, keus: ['p1', 'p2'] }); controle(); klok.t += 90000; s.tik();
  s.invoer('p0', { fase: s.s.fase.id, prooi: 'p5', wat: 'klus' }); s.invoer('p1', { fase: s.s.fase.id, wat: 'toren', wie: 'p0' }); controle(); klok.t += 90000; s.tik();
  assert.equal(s.s.fase.naam, 'brouw'); controle();
  assert.equal(s.voorSpeler('p2').ik.prooi, 'p5');
  assert.deepEqual(s.voorSpeler('p1').ik.gezien, [{ wie: 'p0', wolf: true }]);
  // Elke levende speler heeft in elke nachtstap iets te doen.
  for (const p of s.levend) assert.ok(s.vraag(p.id));
});

const soorten = (s, id) => s.speler(id).notities.map((n) => n.k);
test('getuigen zien elkaar, en de jager blijft een van drie', () => {
  for (let seed = 1; seed < 60; seed++) {
    const g = maak(6, ['wolf', 'dorpeling', 'dorpeling', 'dorpeling', 'kruidenmenger', 'lantaarnwachter'], seed), { s } = g;
    nacht(g, { kies: { p0: { prooi: 'p3', wat: 'thuis' }, p1: { wat: 'bezoek', wie: 'p3' }, p2: { wat: 'bezoek', wie: 'p4' }, p3: { wat: 'thuis' }, p4: { wat: 'klus' }, p5: { wat: 'licht', wie: 'p2' } } });
    const schim = s.speler('p1').notities.find((n) => n.k === 'schim');
    if (schim) { assert.equal(schim.bij, 'p3'); assert.ok(schim.wie.includes('p0')); assert.equal(new Set(schim.wie).size, 3); assert.ok(!schim.wie.includes('p1')); }
    assert.ok(soorten(s, 'p3').includes('klop'));
    assert.ok(soorten(s, 'p2').includes('flesjes') && soorten(s, 'p2').includes('dicht') && soorten(s, 'p2').includes('eigenvet'));
    assert.ok(soorten(s, 'p0').includes('jacht') && soorten(s, 'p0').includes('betrapt'));
  }
});
test('geliefden kiezen samen een huis, en het lege huis redt', () => {
  const g = maak(7, ['wolf', 'speelman', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling']), { s } = g;
  nacht(g, { lied: { p1: { keus: ['p2', 'p3'] } }, kies: { p2: { nest: 'p3' }, p0: { prooi: 'p2', wat: 'thuis' }, p4: { wat: 'bezoek', wie: 'p3' }, p5: { wat: 'bezoek', wie: 'p2' } } });
  assert.deepEqual(s.s.fase.data.weg, []);
  assert.ok(soorten(s, 'p4').includes('stemmen') && soorten(s, 'p5').includes('dicht') && soorten(s, 'p2').includes('kras'));
  assert.ok(!s.invoer('p4', { fase: s.s.fase.id, nest: 'p4' }));
});
test('klusjes geven dorpelingen een ware tip en wolven een smoes', () => {
  for (let seed = 1; seed < 40; seed++) {
    const g = maak(8, ['wolf', 'wolf', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling'], seed), { s } = g;
    for (let i = 0; i < 2; i++) { nacht(g, { kies: Object.fromEntries(['p0', 'p1', 'p2', 'p3'].map((p) => [p, { wat: 'klus' }])) }); film(s); stem(g, {}); film(s); }
    const tip = s.speler('p2').notities.find((n) => n.k === 'tip'), smoes = s.speler('p0').notities.find((n) => n.k === 'smoes');
    assert.ok(tip.wie.some((x) => s.speler(x).rol === 'wolf') && !tip.wie.includes('p2'));
    assert.ok(smoes.wie.every((x) => s.speler(x).rol !== 'wolf') && !soorten(s, 'p0').includes('tip'));
  }
});
