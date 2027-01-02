import test from 'node:test';
import assert from 'node:assert/strict';
import { Spel, botZet, TIK } from '../src/engine.js';
import { zin, hardop } from '../src/notities.js';
import { scene } from '../src/nachtfilm.js';
import { bladen, plekVan, lot, prijzen } from '../src/verslag.js';

// Rollen heten in de code nog lantaarnwachter (op het scherm: Beschermer) en speelman (Liefdesmaker).
function rngVan(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const D = 'dorpeling', Z = 'sterrenkijker', K = 'kruidenmenger', B = 'lantaarnwachter', S = 'stroper', M = 'slotenmaker', L = 'speelman', W = 'wolf';
function maak(n, rollen, seed = 1) {
  const klok = { t: 1000 }, s = new Spel({ rng: rngVan(seed), now: () => klok.t });
  for (let i = 0; i < n; i++) s.meedoen({ id: 'p' + i, naam: 'S' + i });
  if (rollen) { s.start(); s.s.spelers.forEach((p, i) => (p.rol = rollen[i])); s.s.burgemeester = 'p' + (n - 1); }
  return { s, klok };
}
const potje = (...rollen) => maak(rollen.length, rollen);
// De tik op 'Ik ga naar bed' heeft een eigen test. In de andere tests gaat iedereen meteen slapen.
const naarBed = Spel.prototype.naarBed; Spel.prototype.naarBed = function () { this.nieuweNacht(); };
const FILM = ['hart', 'nacht', 'gekozen', 'straat', 'ochtend', 'uitslag'];
const film = (s) => { while (FILM.includes(s.s.fase.naam)) s.s.fase.naam === 'hart' ? gekeken(s) : s.gezien(s.s.fase.id); };
const tijd = ({ s, klok }) => { klok.t += 90000; s.tik(); };
const doe = (s, id, m) => s.invoer(id, { fase: s.s.fase.id, ...m });
// Filmpjes uitkijken, en een opvolger door het lot laten kiezen als dat nodig is.
const verder = (g) => { film(g.s); if (g.s.s.fase.naam === 'opvolger') { tijd(g); film(g.s); } };
const gekeken = (s) => { const f = s.s.fase; s.gezien(f.id); for (const p of s.levend) s.invoer(p.id, { fase: f.id, klaar: true }); };
const naarKies = (g, stel) => { const { s } = g; if (stel) { s.ga('koppel', {}, 45); assert.ok(doe(s, s.metRol(L)[0].id, { keus: stel })); tijd(g); assert.equal(s.s.fase.naam, 'hart'); gekeken(s); } else s.nieuweNacht(); s.gezien(s.s.fase.id); assert.equal(s.s.fase.naam, 'kies'); };
// Speelt één nacht tot de ochtend. kies: { p0: ['jacht', 'p3'], p1: { bed: 'p2' } }, brouw: { p2: { knop, doel } }
const nacht = (g, { stel, kies = {}, brouw = {} } = {}) => {
  const { s } = g; if (s.s.fase.naam === 'nacht') { s.gezien(s.s.fase.id); } else naarKies(g, stel);
  for (const [id, k] of Object.entries(kies)) assert.ok(doe(s, id, Array.isArray(k) ? { wat: k[0], wie: k[1] } : k), `kies ${id}`);
  tijd(g); assert.equal(s.s.fase.naam, 'brouw');
  for (const [id, m] of Object.entries(brouw)) assert.ok(doe(s, id, m), `brouw ${id}`);
  tijd(g); assert.equal(s.s.fase.naam, 'straat'); s.gezien(s.s.fase.id); assert.equal(s.s.fase.naam, 'ochtend'); return s.s.fase.data.weg;
};
const stem = (g, op = {}) => { const { s } = g; verder(g); if (s.s.fase.naam === 'dag') s.naarStemmen(); assert.equal(s.s.fase.naam, 'stem'); for (const [id, k] of Object.entries(op)) assert.ok(doe(s, id, k === '-' ? { niemand: true } : { keus: [k] })); if (s.s.fase.naam === 'stem') tijd(g); };
const ids = (weg) => weg.map((d) => d.id).sort();
const soorten = (s, id) => s.speler(id).notities.map((n) => n.k);
const nota = (s, id, k) => s.speler(id).notities.findLast((n) => n.k === k);
const sterf = (s, ...l) => l.forEach((id) => { const p = s.speler(id); p.leeft = false; p.weg = { oorzaak: 'wolf', ronde: 0 }; });

// ---------- hele potjes ----------
test('duizend botpotjes lopen allemaal af, met kloppende zinnen en filmpjes', () => {
  const winst = {};
  for (let i = 0; i < 1000; i++) {
    const n = 4 + (i % 13), rng = rngVan(i * 7 + 3), { s, klok } = maak(n, null, i);
    if (i % 3 === 0) s.zetOpties({ rollen: [Z, K, B, S, L, M] });
    if (i % 5 === 0) s.zetOpties({ toonRol: false });
    assert.ok(s.start().ok);
    let stappen = 0, gezien = 0;
    while (s.s.fase.naam !== 'einde') {
      assert.ok(++stappen < 900, `loopt vast in ${s.s.fase.naam}`); film(s);
      if (s.s.fase.naam === 'brouw' && gezien !== s.s.ronde) {
        gezien = s.s.ronde; const naam = (id) => s.naam(id);
        for (const p of s.s.spelers) {
          const N = p.notities.filter((x) => x.ronde === s.s.ronde); assert.ok(N.length, `${p.rol} zag niets`);
          for (const x of N) assert.ok(zin(x, naam) && !/undefined|\?/.test(zin(x, naam)), `${x.k}: ${zin(x, naam)}`);
          for (const x of p.zeg || []) if (p.leeft) assert.ok(hardop(x, naam) && !/undefined/.test(hardop(x, naam)), x.k);
          const f = scene({ notities: N, ik: p, geest: !p.leeft, roedel: 2 }); assert.ok(['kijk', 'dicht', 'opslot', 'sterren', 'maan'].includes(f.beeld)); assert.ok(f.huis || f.wie); assert.ok(!f.bij || f.bij.every((x) => s.speler(x)));
        }
      }
      for (const p of s.s.spelers) { const m = botZet(s, p.id, rng); if (m) assert.ok(s.invoer(p.id, m), `${p.rol} ${JSON.stringify(m)}`); }
      klok.t += 5000; s.tik();
    }
    const V = s.openbaar().verslag; assert.equal(V.length, s.s.ronde); assert.deepEqual(bladen(s.openbaar()), [...V.map((_, i) => i + 1), 'stem']);
    for (const v of V) for (const p of s.s.spelers) { const plek = plekVan(v, p.id); assert.ok(['toren', 'plein'].includes(plek) || s.speler(plek), `geen plek voor ${JSON.stringify(v.doen[p.id])}`); const l = lot(v, p.id); assert.ok(l.every(([k, t]) => k && t)); if ((v.dood || []).some((d) => d.id === p.id)) assert.ok(l.some(([k]) => k === 'erg')); }
    assert.equal(V.flatMap((v) => [...(v.dood || []).map((d) => d.id), ...(v.uit || [])]).length, s.geesten.length, 'elke dode staat één keer in het verslag');
    const k = s.s.winnaar.kant; winst[k] = (winst[k] || 0) + 1;
  }
  console.log(winst);
});

// ---------- de aanval ----------
test('iedereen in het huis wordt gegrepen, en wie weg is niet', () => {
  const g = potje(W, W, D, D, D, D, D, D, D), { s } = g;
  const weg = nacht(g, { kies: { p0: ['jacht', 'p2'], p3: ['bezoek', 'p2'], p4: ['bezoek', 'p2'], p5: ['bezoek', 'p1'], p6: ['bezoek', 'p0'] } });
  assert.deepEqual(ids(weg), ['p2', 'p3', 'p4']); assert.deepEqual(Object.keys(weg[0]), ['id', 'plek', 'rol'], 'geen oorzaak'); assert.ok(weg.every((d) => d.plek === 'p2'));
  assert.deepEqual(nota(s, 'p5', 'erbij').wie, ['p1'], 'de thuisblijver heeft een alibi'); assert.equal(nota(s, 'p6', 'leeg').wie, 'p0', 'de jager is niet thuis');
  for (const x of ['p2', 'p3', 'p4']) { assert.ok(nota(s, x, 'wolfin'), 'ziet een wolf'); assert.ok(!JSON.stringify(s.speler(x).notities).includes('"p0"'), 'maar niet wie'); }
});
test('een leeg huis redt, en de toren is alleen gevaarlijk voor de sterrenkijker', () => {
  let g = potje(W, Z, D, D, D, D); assert.deepEqual(nacht(g, { kies: { p0: ['jacht', 'p2'], p2: ['bezoek', 'p3'] } }), []); assert.ok(nota(g.s, 'p2', 'kras'));
  g = potje(W, Z, D, D, D, D); assert.deepEqual(nacht(g, { kies: { p0: ['jacht', 'toren'], p1: ['toren', 'p0'] } }).map((d) => [d.id, d.plek]), [['p1', 'toren']]);
  g = potje(W, Z, D, D, D, D); assert.deepEqual(nacht(g, { kies: { p0: ['jacht', 'toren'] } }), []);
});
test('de roedel mag in het huis van een wolf jagen: bezoek sterft, wolven niet', () => {
  const g = potje(W, W, D, D, D, D, D), { s } = g; naarKies(g); assert.ok(s.vraag('p0').prooi.includes('p0') && s.vraag('p0').prooi.includes('p1'));
  g.s.s.ronde--; const weg = nacht(g, { kies: { p0: ['jacht', 'p1'], p2: ['bezoek', 'p1'] } });
  assert.deepEqual(ids(weg), ['p2']); assert.ok(s.speler('p1').leeft && s.speler('p0').leeft); assert.deepEqual(nota(s, 'p2', 'erbij').wie, ['p1'], 'de eigenaar was gewoon thuis');
  stem(g, { p0: 'p1', p3: 'p1' }); assert.deepEqual(ids(s.s.fase.data.weg), ['p1'], 'wolven kunnen elkaar wegstemmen');
});
test('de meeste stemmen van de roedel tellen, en de wolven zien elkaars keuze', () => {
  const g = potje(W, W, W, D, D, D, D, D, D), { s } = g; naarKies(g); doe(s, 'p0', { wat: 'jacht', wie: 'p3' }); doe(s, 'p1', { wat: 'jacht', wie: 'p4' }); doe(s, 'p2', { wat: 'jacht', wie: 'p4' });
  assert.deepEqual(s.voorSpeler('p0').ik.roedelKeus, { p0: 'p3', p1: 'p4', p2: 'p4' }); assert.ok(!('roedelKeus' in s.voorSpeler('p5').ik)); tijd(g); assert.equal(s.s.fase.data.doel, 'p4');
});
test('al in de eerste nacht kan er iemand sterven en op dag 1 wordt gestemd', () => {
  const g = potje(W, D, D, D, D, D); assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p2'] } })), ['p2']); assert.equal(g.s.s.ronde, 1); stem(g, {});
  assert.equal(g.s.s.fase.naam, 'uitslag');
});

// ---------- kiezen en klaar ----------
test('kiezen, wisselen en dan pas Klaar; de nacht begint als iedereen klaar is', () => {
  const g = potje(W, W, D, D, D, D), { s } = g; naarKies(g); const f = s.s.fase;
  assert.ok(!doe(s, 'p2', { klaar: true }), 'eerst iets kiezen'); assert.ok(!('quiz' in f.data)); assert.ok(!doe(s, 'p2', { wat: 'jacht', wie: 'p3' }) && !doe(s, 'p2', { wat: 'toren', wie: 'p3' }), 'geen gave van een ander');
  for (const p of s.levend) { assert.ok(doe(s, p.id, { wat: 'thuis' })); assert.ok(!f.klaar[p.id]); } assert.equal(s.s.fase, f);
  assert.ok(doe(s, 'p0', { klaar: true })); assert.ok(doe(s, 'p0', { wat: 'jacht', wie: 'p2' })); assert.ok(!f.klaar.p0, 'wie wisselt, is niet meer klaar'); assert.ok(doe(s, 'p1', { klaar: true }) && doe(s, 'p1', { klaar: false }) && !f.klaar.p1);
  for (const p of s.levend) doe(s, p.id, { klaar: true }); assert.equal(s.s.fase.naam, 'brouw', 'zonder op de klok te wachten'); assert.deepEqual(s.s.fase.data.dood, ['p2']);
});
test('voor de eerste nacht kiest iedereen een koppel, maar alleen de liefdesmaker telt', () => {
  const g = potje(W, L, K, D, D, D, D), { s } = g; s.ga('gekozen', { wie: 'p6', na: 'nacht', eerste: true }); s.gezien(s.s.fase.id); assert.equal(s.s.fase.naam, 'koppel'); assert.equal(s.s.ronde, 0, 'nog overdag');
  for (const p of s.levend) { const v = s.vraag(p.id); assert.equal(v.aantal, 2); assert.equal(v.hoop, p.id !== 'p1'); assert.ok(doe(s, p.id, { keus: p.id === 'p1' ? ['p2', 'p3'] : ['p4', 'p5'] })); }
  assert.equal(s.s.fase.naam, 'hart'); assert.deepEqual(s.s.geliefden, ['p2', 'p3']); assert.ok(!JSON.stringify(s.openbaar()).includes('geliefd'));
  { const f = s.s.fase, L = s.levend; for (const p of L.slice(1)) s.invoer(p.id, { fase: f.id, klaar: true }); s.gezien(f.id); assert.equal(s.s.fase.naam, 'hart', 'nog niet iedereen heeft gekeken'); s.invoer(L[0].id, { fase: f.id, klaar: true }); } assert.equal(s.s.fase.naam, 'nacht'); assert.equal(s.s.ronde, 1);
  const h = potje(W, D, D, D, D); h.s.ga('gekozen', { wie: 'p1', na: 'nacht', eerste: true }); h.s.gezien(h.s.s.fase.id); assert.equal(h.s.s.fase.naam, 'nacht', 'zonder liefdesmaker geen koppel');
});
test('wie niets te brouwen heeft, krijgt na de nacht een tikopdracht zonder gevolgen', () => {
  const g = potje(W, L, K, D, D, D, D), { s } = g; naarKies(g); tijd(g); assert.equal(s.s.fase.naam, 'brouw'); assert.equal(s.vraag('p2').soort, 'brouw');
  for (const id of ['p0', 'p1', 'p3', 'p6']) { const v = s.vraag(id); assert.ok(v.soort === 'tik' && TIK.includes(v.ding) && v.keer >= 1 && v.keer <= 3); assert.ok(!doe(s, id, { keus: ['p4'] })); assert.ok(doe(s, id, { klaar: true })); }
});
test('wolven kunnen pas op Klaar als ze allemaal hetzelfde kiezen, en daarna staat het vast', () => {
  const g = potje(W, W, D, D, D, D, D), { s } = g, f = () => s.s.fase; naarKies(g); assert.deepEqual(s.vraag('p0').knoppen, ['thuis', 'jacht']); assert.ok(!doe(s, 'p0', { wat: 'bezoek', wie: 'p3' }) && !doe(s, 'p0', { wat: 'wakker' }));
  doe(s, 'p0', { wat: 'jacht', wie: 'p3' }); assert.ok(!doe(s, 'p0', { klaar: true }), 'de ander koos nog niet'); doe(s, 'p1', { wat: 'jacht', wie: 'p4' }); assert.ok(!doe(s, 'p0', { klaar: true }) && !doe(s, 'p1', { klaar: true }), 'niet eens'); assert.equal(s.voorSpeler('p0').ik.eens, false);
  doe(s, 'p1', { wat: 'jacht', wie: 'p3' }); assert.equal(s.voorSpeler('p0').ik.eens, true); assert.ok(doe(s, 'p0', { klaar: true })); doe(s, 'p1', { wat: 'jacht', wie: 'p5' }); assert.ok(!f().klaar.p0, 'wisselt de een, dan is de ander ook niet meer klaar');
  doe(s, 'p1', { wat: 'jacht', wie: 'p3' }); assert.ok(doe(s, 'p0', { klaar: true }) && doe(s, 'p1', { klaar: true })); assert.ok(s.voorSpeler('p0').ik.vast); assert.ok(!doe(s, 'p0', { klaar: false }) && !doe(s, 'p1', { wat: 'thuis' }), 'definitief');
  const h = potje(W, W, D, D, D, D); naarKies(h); doe(h.s, 'p1', { wat: 'thuis' }); doe(h.s, 'p0', { wat: 'jacht', wie: 'p2' }); assert.ok(doe(h.s, 'p0', { klaar: true }), 'een slapende wolf houdt niemand tegen'); assert.deepEqual(h.s.voorSpeler('p0').ik.slapers, ['p1']);
});
test('wie thuis slaapt ziet bezoek en wolven, en ziet hetzelfde of die nu beschermd is of niet', () => {
  const kies = { p0: ['jacht', 'p2'], p3: ['bezoek', 'p2'] }, beeld = (g, id) => scene({ notities: g.s.speler(id).notities, ik: { id } }), G = [1, 2, 3].map(() => potje(W, B, D, D, D, D));
  nacht(G[0], { kies }); nacht(G[1], { kies: { ...kies, p1: ['licht', 'p2'] } }); nacht(G[2], { kies: { ...kies, p2: ['wakker'] } }); assert.deepEqual(beeld(G[0], 'p2'), beeld(G[1], 'p2')); assert.deepEqual(soorten(G[0].s, 'p2'), soorten(G[1].s, 'p2')); { const g = potje(W, K, D, D, D, D); nacht(g, { kies: { p0: ['jacht', 'p1'] }, brouw: { p1: { knop: 'red', doel: 'p1' } } }); assert.deepEqual(Object.keys(nota(g.s, 'p1', 'wolfin')).sort(), ['k', 'ronde'], 'niemand leest vooraf hoe het afloopt'); assert.ok(g.s.speler('p1').leeft); }
  assert.deepEqual(beeld(G[0], 'p2').bij, ['p2', 'p3'], 'je staat er zelf bij'); assert.deepEqual(beeld(G[2], 'p2').bij, ['p3'], 'verstopt niet'); assert.ok(G.every((g) => beeld(g, 'p2').wolf)); assert.deepEqual(beeld(G[0], 'p4'), { beeld: 'kijk', huis: 'p4', bij: ['p4'] }, 'alleen thuis');
});
test('huizen van doden zijn voor niemand te kiezen', () => {
  const g = potje(W, Z, B, M, D, D, D, D), { s } = g; sterf(s, 'p6', 'p7'); naarKies(g);
  for (const id of ['p0', 'p1', 'p2', 'p3', 'p4', 'p7']) { const v = s.vraag(id); for (const l of [v.uit, v.prooi, v.ster, v.licht, v.slot]) assert.ok(!l?.includes('p6') && !l?.includes('p7'), id); }
});

// ---------- verstoppen ----------
test('verstoppen is veilig, laat zien wie er binnenkomt en kost je stem', () => {
  const g = potje(W, W, D, D, D, D, D, D), { s } = g, weg = nacht(g, { kies: { p2: ['wakker'], p0: ['jacht', 'p2'], p3: ['bezoek', 'p2'] } });
  assert.deepEqual(ids(weg), ['p3']); assert.deepEqual(nota(s, 'p2', 'langs').wie, ['p3'], 'de wolf niet bij naam'); assert.deepEqual(Object.keys(nota(s, 'p2', 'wolfin')).sort(), ['k', 'ronde'], 'alleen dat er een wolf was'); assert.ok(!JSON.stringify(s.speler('p2').notities).includes('"p0"') && !nota(s, 'p2', 'stil'));
  assert.ok(nota(s, 'p3', 'weg') && nota(s, 'p3', 'wolfin') && !nota(s, 'p3', 'erbij'), 'bezoek ziet je niet, wel de wolf');
  verder(g); s.naarStemmen(); assert.ok(s.voorSpeler('p2').ik.slaapt); for (const x of ['p2', 'p4']) doe(s, x, { keus: [x === 'p2' ? 'p5' : 'p0'] }); tijd(g);
  assert.deepEqual(s.s.fase.data.tel, { p0: 1 });
});
test('verstoppen kan één keer per spel, voor elke rol', () => {
  const g = potje(W, S, K, D, D, D, D), { s } = g; nacht(g, { kies: { p1: ['wakker'], p2: ['wakker'] } }); assert.ok(s.isWakker('p1'), 'ook de stem van de stroper telt dan niet');
  stem(g); film(s); assert.equal(s.s.fase.naam, 'kies'); for (const x of ['p0', 'p1', 'p2']) assert.ok(!s.vraag(x).knoppen.includes('wakker') && !doe(s, x, { wat: 'wakker' })); assert.ok(s.vraag('p3').knoppen.includes('wakker'));
});

test('op bezoek gaan kost je stem, ook voor een dichte deur, maar je gave en opgesloten zitten niet', () => {
  let g = potje(W, W, D, D, D, Z, B, M, D, D), { s } = g;
  nacht(g, { kies: { p0: ['jacht', 'p4'], p1: ['jacht', 'p4'], p2: ['bezoek', 'p3'], p3: ['bezoek', 'p8'], p5: ['toren', 'p0'], p6: ['licht', 'p4'], p7: ['slot', 'p8'] } });
  assert.deepEqual(s.levend.filter((p) => s.isMoe(p.id)).map((p) => p.id), ['p2', 'p3']); assert.ok(!s.isWakker('p2'), 'niet verstopt');
  assert.ok(nota(s, 'p2', 'moe') && nota(s, 'p3', 'moe') && !nota(s, 'p5', 'moe') && !nota(s, 'p0', 'moe'));
  assert.ok(!JSON.stringify(s.openbaar()).includes('"moe"'), 'niemand anders hoort het');
  stem(g, { p2: 'p0', p3: 'p0', p5: 'p1', p0: 'p2' }); assert.deepEqual(s.s.fase.data.tel, { p1: 1, p2: 1 }); assert.deepEqual(s.s.dossier.at(-1).moe, ['p2', 'p3']); assert.equal(s.s.stembus.op.p2, null);
  // Zat je eigen deur op slot, dan ging je de straat niet op.
  g = potje(W, W, D, D, D, M, D, D); nacht(g, { kies: { p2: ['bezoek', 'p3'], p5: ['slot', 'p2'] } }); assert.ok(!g.s.isMoe('p2') && !nota(g.s, 'p2', 'moe'));
  // De nacht erna is alles weer gewoon. En is iedereen moe, dan hoeft er niemand weg.
  g = potje(W, W, D, D, D, D, D, K); nacht(g, { kies: { p2: ['bezoek', 'p3'], p7: ['bezoek', 'p3'] } }); stem(g, { p2: 'p0', p7: 'p0' }); assert.deepEqual(g.s.s.fase.data.weg, []);
  verder(g); if (g.s.s.fase.naam === 'kies') { tijd(g); } assert.ok(!g.s.isMoe('p2'));
  g = potje(W, W, D, K, D, D, D, D); naarKies(g); doe(g.s, 'p0', { wat: 'jacht', wie: 'p2' }); doe(g.s, 'p3', { wat: 'bezoek', wie: 'p4' }); tijd(g); assert.equal(g.s.vraag('p3').soort, 'brouw', 'op bezoek kan die wel brouwen');
});

// ---------- rollen ----------
test('de beschermer kiest een ander, die veilig is voor een wolvenbeet maar niet voor gif, en iedereen maar één keer', () => {
  const g = potje(W, B, K, D, D, D, D, D), { s } = g; naarKies(g); assert.ok(!s.vraag('p1').licht.includes('p1'), 'niet jezelf'); s.s.ronde--;
  assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p4'], p1: ['licht', 'p3'], p3: ['bezoek', 'p4'] }, brouw: { p2: { knop: 'gif', doel: 'p3' } } })), ['p3', 'p4'], 'wel vergiftigd'); assert.ok(nota(s, 'p3', 'wolfin'));
  { const h = potje(W, B, K, D, D, D, D, D); assert.deepEqual(ids(nacht(h, { kies: { p0: ['jacht', 'p4'], p1: ['licht', 'p3'], p3: ['bezoek', 'p4'] } })), ['p4'], 'op bezoek in het aangevallen huis'); }
  for (let i = 0; i < 2; i++) { stem(g); film(s); assert.ok(!s.vraag('p1').licht.includes('p3'), 'het hele spel niet meer'); nacht2(g); }
});
const nacht2 = (g) => { tijd(g); tijd(g); };
test('is er niemand meer te kiezen, dan vervalt de gave', () => {
  const g = potje(W, B, M, D, D, D), { s } = g; s.s.beschermd = ['p0', 'p2', 'p3', 'p4', 'p5']; s.s.opslot = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5']; naarKies(g); assert.ok(!s.vraag('p1').knoppen.includes('licht')); assert.ok(!s.vraag('p2').knoppen.includes('slot'));
});
test('de sterrenkijker ziet de rol, en alleen de sterrenkijker', () => {
  for (const [wie, rol] of [['p0', W], ['p2', B], ['p3', D]]) { const g = potje(W, Z, B, D, D, D), { s } = g; naarKies(g); doe(s, 'p1', { wat: 'toren', wie }); tijd(g); assert.equal(nota(s, 'p1', 'ster').rol, rol); assert.ok(!JSON.stringify(s.speler('p3').notities).includes('"rol"')); }
});
test('een huis op slot houdt wolven en bezoek buiten, en houdt bewoners binnen', () => {
  const R = [W, M, Z, D, D, D, D]; let g = potje(...R), { s } = g;
  assert.deepEqual(nacht(g, { kies: { p0: ['jacht', 'p3'], p1: ['slot', 'p3'], p3: ['bezoek', 'p4'], p4: ['bezoek', 'p3'] } }), []);
  assert.equal(nota(s, 'p0', 'jacht').hoe, 'slot'); assert.deepEqual(soorten(s, 'p3'), ['opslot', 'schild']); assert.deepEqual(soorten(s, 'p4'), ['dicht', 'moe']); assert.equal(scene({ notities: s.speler('p4').notities, ik: { id: 'p4' } }).beeld, 'dicht');
  stem(g); film(s); assert.ok(!s.vraag('p1').slot.includes('p3') && s.vraag('p1').slot.includes('p1') && !s.vraag('p1').slot.includes('toren'));
  g = potje(...R); s = g.s; assert.deepEqual(nacht(g, { kies: { p0: ['jacht', 'p3'], p1: ['slot', 'p0'] } }), [], 'een opgesloten wolf jaagt niet'); assert.deepEqual(soorten(s, 'p0'), ['opslot']);
  g = potje(...R); s = g.s; assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p1'], p1: ['slot', 'p2'], p2: ['toren', 'p0'] } })), ['p1'], 'de slotenmaker slaapt gewoon thuis'); assert.ok(!nota(s, 'p2', 'ster'));
});
test('de stroper sleept een jagende wolf mee, maar niet als het de laatste is', () => {
  let g = potje(W, W, S, D, D, D, D, D), weg = nacht(g, { kies: { p0: ['jacht', 'p2'], p3: ['bezoek', 'p2'] } });
  assert.deepEqual(ids(weg), ['p0', 'p2', 'p3']); assert.ok(g.s.speler('p0').weg.oorzaak === 'stroper' && weg.every((d) => !('oorzaak' in d))); assert.ok(g.s.speler('p1').leeft, 'wie niet jaagt, wordt niet meegesleept');
  g = potje(W, W, S, D, D, D, D, D); assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p3'], p2: ['bezoek', 'p3'] } })), ['p2', 'p3'], 'op bezoek sleept hij niemand mee');
  g = potje(W, D, S, D, D, D); assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p2'] } })), ['p2'], 'de laatste wolf blijft leven');
  g = potje(W, W, S, D, D, D, D, D); assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p2'], p2: ['wakker'] } })), ['p0'], 'verstopt in zijn eigen huis wel');
  g = potje(W, W, S, B, D, D, D, D); assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p2'], p3: ['licht', 'p2'] } })), ['p0'], 'beschermd ook');
  g = potje(W, W, S, B, D, D, D, D); assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p2'], p3: ['licht', 'p0'] } })), ['p0', 'p2'], 'bescherming helpt niet tegen de stroper');
  g = potje(W, W, S, D, D, D, D, D); nacht(g, { kies: { p0: ['jacht', 'p2'] } }); assert.equal(g.s.openbaar().spelers[2].rol, S, 'dood in de nacht: de rol is te zien'); assert.equal(g.s.s.kroniek.at(-1).nacht.find((d) => d.id === 'p2').rol, S); assert.ok(g.s.openbaar().spelers.every((p) => !('oorzaak' in p) && (p.rol === null) === p.leeft), 'hoe het kwam blijft geheim'); stem(g, { p1: 'p3', p4: 'p3' }); assert.equal(g.s.openbaar().spelers[3].rol, D, 'weggestemd: de rol is te zien'); g.s.s.opties.toonRol = false; assert.equal(g.s.openbaar().spelers[3].rol, null);
});
test('de kruidenmenger redt hooguit één gebetene; tegen iets anders dan een wolvenbeet helpt het drankje niet', () => {
  const R = [W, W, S, D, K, D, D, D], kies = { p0: ['jacht', 'p2'], p3: ['bezoek', 'p2'] }; let g = potje(...R), { s } = g; naarKies(g); for (const [id, [wat, wie]] of Object.entries(kies)) doe(s, id, { wat, wie }); tijd(g);
  assert.deepEqual(s.voorSpeler('p4').ik.dood.slice().sort(), ['p2', 'p3'], 'de meegesleepte wolf is niet gebeten'); assert.ok(!('dood' in s.voorSpeler('p5').ik)); assert.ok(!JSON.stringify(s.voorSpeler('p4')).includes('"wolf"'));
  g = potje(...R); assert.deepEqual(ids(nacht(g, { kies, brouw: { p4: { knop: 'red', doel: 'p3' } } })), ['p0', 'p2']);
  g = potje(...R); s = g.s; naarKies(g); for (const [id, [wat, wie]] of Object.entries(kies)) doe(s, id, { wat, wie }); tijd(g); assert.ok(!doe(s, 'p4', { knop: 'red', doel: 'p0' }), 'de meegesleepte wolf is niet te redden');
  g = potje(...R); assert.deepEqual(ids(nacht(g, { kies, brouw: { p4: { knop: 'red', doel: 'p2' } } })), ['p0', 'p3'], 'de wolf sterft toch');
  stem(g); film(g.s); tijd(g); assert.deepEqual(g.s.vraag('p4').knoppen, ['gif', 'niets'], 'redden kan één keer');
  g = potje(W, W, D, D, K, D, D, D); g.s.nieuweNacht(); g.s.gezien(g.s.s.fase.id); doe(g.s, 'p4', { wat: 'wakker' }); doe(g.s, 'p0', { wat: 'jacht', wie: 'p2' }); tijd(g); assert.equal(g.s.vraag('p4').soort, 'tik', 'verstopt kan die niets brouwen');
  g = potje(...R); s = g.s; naarKies(g); tijd(g); assert.ok(doe(s, 'p4', { knop: 'niets' })); assert.ok(!s.s.fase.klaar.p4); doe(s, 'p4', { klaar: true }); assert.ok(s.s.fase.klaar.p4 && !doe(s, 'p4', { knop: 'gif', doel: 'p0' }), 'na Gezien ligt het vast');
});

// ---------- geliefden ----------
const STEL = [W, L, W, D, D, D, D, D, D];
test('geliefden kiezen elk hun eigen bed en kunnen niet op bezoek of zich verstoppen', () => {
  const g = potje(W, L, W, D, Z, D, D, D), { s } = g; naarKies(g, ['p3', 'p4']);
  assert.deepEqual(s.vraag('p3').knoppen, ['thuis']); assert.deepEqual(s.vraag('p4').knoppen, ['thuis', 'toren']); assert.deepEqual(s.vraag('p3').bed, ['p3', 'p4']);
  assert.ok(!doe(s, 'p3', { wat: 'wakker' }) && !doe(s, 'p3', { wat: 'bezoek', wie: 'p5' }) && !doe(s, 'p3', { bed: 'p5' })); assert.ok(doe(s, 'p3', { bed: 'p4' })); assert.ok(doe(s, 'p3', { klaar: true }));
  assert.ok(!s.s.fase.keus.p4, 'de ander kiest zelf'); assert.ok(!s.vraag('p5').bed);
});
test('samen overleven ze de eerste aanval, bij de tweede sterven ze', () => {
  const g = potje(...STEL), { s } = g, kies = { p0: ['jacht', 'p3'], p4: { bed: 'p3' } }; assert.deepEqual(nacht(g, { stel: ['p3', 'p4'], kies: { ...kies, p5: ['bezoek', 'p3'] } }).map((d) => d.id), ['p5'], 'bezoek sterft wel');
  for (const x of ['p3', 'p4']) assert.ok(nota(s, x, 'wolfin') && nota(s, x, 'samen')); assert.ok(nota(s, 'p0', 'jacht').hoe === 'raak'); stem(g); film(s);
  assert.deepEqual(ids(nacht3(g, kies)), ['p3', 'p4']);
});
const nacht3 = (g, kies) => { for (const [id, k] of Object.entries(kies)) assert.ok(doe(g.s, id, Array.isArray(k) ? { wat: k[0], wie: k[1] } : k)); tijd(g); tijd(g); g.s.gezien(g.s.s.fase.id); return g.s.s.fase.data.weg; };
test('apart sterft de gegrepen geliefde meteen en gaat de ander mee', () => {
  let g = potje(...STEL); assert.deepEqual(nacht(g, { stel: ['p3', 'p4'], kies: { p0: ['jacht', 'p3'] } }).map((d) => [d.id, g.s.speler(d.id).weg.oorzaak]), [['p3', 'wolf'], ['p4', 'liefde']]);
  g = potje(...STEL); assert.deepEqual(nacht(g, { stel: ['p3', 'p4'], kies: { p0: ['jacht', 'p3'], p3: { bed: 'p4' }, p4: { bed: 'p3' } } }).map((d) => d.id), ['p4', 'p3'], 'van huis geruild is ook apart'); assert.ok(nota(g.s, 'p4', 'apart'));
  g = potje(W, L, B, D, D, D, D, D); assert.deepEqual(ids(nacht(g, { stel: ['p3', 'p4'], kies: { p0: ['jacht', 'p3'], p2: ['licht', 'p4'] } })), ['p3', 'p4'], 'ook een beschermde geliefde sterft van verdriet');
});
test('wordt een geliefde weggestemd, dan gaat de ander mee', () => {
  const g = potje(...STEL); nacht(g, { stel: ['p3', 'p4'] }); stem(g, { p0: 'p3', p2: 'p3', p5: 'p3' }); assert.deepEqual(g.s.s.fase.data.weg.map((d) => [d.id, d.oorzaak]), [['p3', 'stem'], ['p4', 'liefde']]);
});
test('een verliefde wolf houdt zijn gewone keuzes, en verliest zijn partner als de roedel in zijn huis jaagt', () => {
  let g = potje(...STEL), { s } = g; naarKies(g, ['p0', 'p4']); assert.ok(!s.vraag('p0').bed); assert.deepEqual(s.vraag('p0').knoppen, ['thuis', 'jacht'], 'een wolf slaapt of jaagt'); assert.ok(!s.vraag('p0').prooi.includes('p4') && s.vraag('p2').prooi.includes('p4')); assert.deepEqual(s.vraag('p4').bed, ['p4', 'p0']);
  g = potje(...STEL); assert.deepEqual(ids(nacht(g, { stel: ['p0', 'p4'], kies: { p2: ['jacht', 'p0'], p4: { bed: 'p0' } } })), ['p0', 'p4'], 'ook al slapen ze samen');
});
test('geliefden winnen niet samen, en is iedereen dood dan winnen de wolven', () => {
  const g = potje(W, L, D, D, D), { s } = g; nacht(g, { stel: ['p0', 'p2'], kies: { p0: ['jacht', 'p1'] } }); s.s.burgemeester = 'p2'; stem(g, { p0: 'p3', p2: 'p3' }); film(s); nacht3(g, { p0: ['jacht', 'p4'] }); film(s); assert.equal(s.s.winnaar.kant, 'wolven');
  const h = potje(W, W, D, D, D); h.s.s.spelers.forEach((p) => (p.leeft = false)); h.s.checkEinde(); assert.deepEqual([h.s.s.winnaar.kant, h.s.s.winnaar.winnaars], ['wolven', ['p0', 'p1']]);
});

// ---------- geesten ----------
test('een geest bezoekt een huis of de sterrentoren en ziet iedereen, en wie een wolf is', () => {
  const g = potje(W, W, Z, D, D, D, D, D), { s } = g; sterf(s, 'p2', 'p3', 'p4'); naarKies(g);
  assert.ok(!doe(s, 'p2', { wat: 'toren', wie: 'p0' }) && !doe(s, 'p2', { wat: 'wakker' }) && !doe(s, 'p2', { wat: 'bezoek', wie: 'p3' }));
  for (const [id, wat, wie] of [['p2', 'bezoek', 'p5'], ['p4', 'bezoek', 'p0'], ['p6', 'bezoek', 'p5'], ['p0', 'jacht', 'p5'], ['p7', 'wakker']]) assert.ok(doe(s, id, { wat, wie }), id); tijd(g);
  assert.deepEqual(nota(s, 'p2', 'erbij').wie.sort(), ['p0', 'p5', 'p6']); assert.deepEqual(nota(s, 'p2', 'ontmaskerd').wie, ['p0']); assert.ok(!nota(s, 'p4', 'ontmaskerd')); assert.deepEqual(soorten(s, 'p3'), ['hof']); assert.equal(nota(s, 'p4', 'leeg').wie, 'p0'); assert.ok(s.voorSpeler('p2').spelers.filter((p) => p.leeft).every((p) => p.rol === null));
});
test('raven zijn openbaar zonder afzender en tellen niet mee met de stemming', () => {
  const g = potje(W, W, D, D, D, D, D, D), { s } = g; sterf(s, 'p1', 'p2', 'p3'); naarKies(g); tijd(g);
  assert.ok(!doe(s, 'p2', { keus: ['p3'] }), 'geen raaf naar een dode'); assert.ok(doe(s, 'p1', { keus: ['p4'] }) && doe(s, 'p2', { keus: ['p4'] }) && !doe(s, 'p3', { niemand: true })); assert.equal(s.openbaar().raven, null, 'pas in de ochtend');
  tijd(g); film(s); const R = s.openbaar().raven, lot = s.s.dossier.at(-1).raafLot; assert.equal(Object.values(R).reduce((a, b) => a + b), 3, 'ook wie te laat is, stuurt een raaf'); assert.ok(R.p4 >= 2 && lot.p3 && !lot.p1 && s.speler(lot.p3).leeft); assert.ok(!s.s.dossier.at(-1).raaf.p3, 'een raaf van het lot telt niet voor de slimste geest'); s.naarStemmen(); assert.ok(s.vraag('p2').geest, 'een geest stemt mee'); stem(g, { p4: 'p0', p5: '-', p6: '-', p7: '-', p0: '-' }); film(s); assert.ok(s.speler('p4').leeft);
});
test('een geest kan in de sterrentoren kijken zolang de sterrenkijker leeft', () => {
  const g = potje(W, W, Z, D, D, D, D), { s } = g; sterf(s, 'p3'); naarKies(g); assert.ok(doe(s, 'p3', { wat: 'bezoek', wie: 'toren' })); assert.ok(!doe(s, 'p4', { wat: 'bezoek', wie: 'toren' }), 'een levende niet'); doe(s, 'p2', { wat: 'toren', wie: 'p5' }); doe(s, 'p0', { wat: 'jacht', wie: 'toren' }); tijd(g);
  assert.deepEqual(nota(s, 'p3', 'erbij').wie.sort(), ['p0', 'p2']); assert.deepEqual(nota(s, 'p3', 'ontmaskerd').wie, ['p0']); assert.ok(!nota(s, 'p3', 'weg')); assert.match(zin(nota(s, 'p3', 'erbij'), (x) => s.naam(x)), /in de sterrentoren/); assert.equal(scene({ notities: s.speler('p3').notities, ik: { id: 'p3' }, geest: true }).huis, 'toren');
});
test('de nacht wacht de hele bedenktijd op een geest, en niet op wie weg is', () => {
  for (const [online, wacht] of [[true, 61000], [false, 15000]]) { const g = potje(W, D, D, D, D, D), { s, klok } = g; sterf(s, 'p1'); s.speler('p1').online = online; naarKies(g); for (const p of s.levend) { doe(s, p.id, { wat: 'thuis' }); doe(s, p.id, { klaar: true }); } s.tik(); if (online) assert.equal(s.s.fase.naam, 'kies'); klok.t += wacht; s.tik(); assert.equal(s.s.fase.naam, 'brouw'); }
});

// ---------- stemmen en de burgemeester ----------
test('bij een gelijke stand gaat niemand weg en komt er geen herstemming', () => {
  for (const op of [{ p0: 'p2', p2: 'p0' }, { p0: 'p2', p2: '-' }, { p0: '-', p1: '-', p2: 'p0' }, {}]) { const g = potje(W, D, D, D, D, D), { s } = g; nacht(g); stem(g, op); assert.deepEqual(s.s.fase.data.weg, []); film(s); assert.equal(s.s.fase.naam, 'kies'); assert.equal(s.s.ronde, 2); }
});
test('de burgemeester leest elke ochtend na een stemming één briefje, en niet gestemd is altijd verstopt of op bezoek', () => {
  const zag = new Set();
  for (let i = 0; i < 60; i++) {
    const g = maak(9, [W, W, D, D, D, D, K, D, D], i), { s } = g; nacht(g, { kies: { p2: ['wakker'] } }); stem(g, { p2: 'p0', p3: 'p1', p4: '-', p8: '-' }); assert.ok(!s.speler('p8').notities.some((n) => n.k === 'brief'), 'pas de volgende ochtend'); film(s);
    if (s.s.fase.naam === 'kies') { tijd(g); tijd(g); film(s); } if (s.s.fase.naam !== 'brief') continue;
    const b = s.speler('p8').notities.filter((n) => n.k === 'brief'); assert.equal(b.length, 1); zag.add(b[0].wie); assert.equal(b[0].op, { p2: null, p3: 'p1', p4: '-' }[b[0].wie]); assert.ok(s.s.spelers.every((p) => p.id === 'p8' || !p.notities.some((n) => n.k === 'brief')));
  }
  assert.deepEqual([...zag].sort(), ['p2', 'p3', 'p4']);
});
test('het dorp kiest de eerste burgemeester, daarna kiest die zelf een opvolger', () => {
  const g = maak(7), { s, klok } = g; s.start(); s.s.spelers.forEach((p, i) => (p.rol = i ? D : W)); klok.t += 61000; s.tik(); assert.equal(s.s.fase.naam, 'verkiezing'); assert.ok(!doe(s, 'p3', { keus: ['p3'] }) && !doe(s, 'p3', { niemand: true }));
  for (const x of ['p1', 'p2', 'p4']) doe(s, x, { keus: ['p3'] }); tijd(g); assert.equal(s.openbaar().burgemeester, 'p3'); film(s); assert.equal(s.s.ronde, 1);
  // 's Nachts gestorven: eerst de opvolger, dan het gesprek.
  doe(s, 'p0', { wat: 'jacht', wie: 'p3' }); tijd(g); tijd(g); film(s); assert.equal(s.s.fase.naam, 'opvolger'); assert.deepEqual(s.openbaar().fase.data, { oud: 'p3', na: 'dag' }); assert.equal(s.vraag('p1'), null); assert.ok(!doe(s, 'p1', { keus: ['p1'] }) && !doe(s, 'p3', { keus: ['p3'] }));
  assert.ok(doe(s, 'p3', { keus: ['p5'] })); assert.equal(s.s.fase.naam, 'gekozen'); assert.equal(s.s.fase.data.lot, false); film(s); assert.equal(s.s.fase.naam, 'dag'); assert.equal(s.burgemeester, 'p5');
  // Weggestemd: geen briefje, en meteen na de uitslag een opvolger. Kiest die niet op tijd, dan loot het spel.
  stem(g, { p1: 'p5', p2: 'p5' }); assert.ok(!s.s.spelers.some((p) => p.notities.some((n) => n.k === 'brief'))); film(s); assert.equal(s.s.fase.naam, 'opvolger'); tijd(g); assert.equal(s.s.fase.data.lot, true); assert.ok(s.burgemeester); film(s); assert.equal(s.s.fase.naam, 'kies'); assert.equal(s.s.ronde, 2);
});
test('een geest stemt overdag mee, maar alleen voor de beste speurneus', () => {
  const g = potje(W, W, D, D, D, D, D, D), { s } = g; sterf(s, 'p4'); nacht(g, { brouw: { p4: { keus: ['p0'] } } }); film(s); verder(g); if (s.s.fase.naam === 'dag') s.naarStemmen();
  for (const [id, op] of [['p4', 'p0'], ['p2', 'p0'], ['p3', 'p5'], ['p5', 'p3']]) assert.ok(doe(s, id, { keus: [op] })); tijd(g);
  assert.deepEqual(s.s.fase.data.tel, { p0: 1, p5: 1, p3: 1 }, 'de stem van p4 telt niet mee'); assert.ok(s.s.fase.data.gelijk); assert.ok(!('p4' in s.s.stembus.op), 'en komt nooit op een briefje');
  s.eind('dorp', []); const w = prijzen(s.openbaar()); assert.deepEqual([w.goed.p2, w.goed.p4, w.goed.p3], [1, 1, 0], 'de raaf telt hier niet mee'); assert.deepEqual(w.speurneus, { wie: ['p2', 'p4'], n: 1 }); assert.deepEqual(w.geest, { wie: ['p4'], n: 1 });
  assert.deepEqual(w.leugenaar, { wie: ['p1'], n: 1, kreeg: 0 }, 'p0 kreeg één echte stem');
});
test('prijzen: de leugenaar overleefde de meeste stemmingen, en dode wolven winnen niets met raven', () => {
  const spelers = [['a', W], ['b', W], ['c', D], ['d', D], ['e', D]].map(([id, rol]) => ({ id, rol })), dag = (ronde, kon, stem, uit = [], o = {}) => ({ ronde, kon, stem, uit, moe: [], raaf: {}, ...o });
  let w = prijzen({ spelers, verslag: [dag(1, ['a', 'b', 'c', 'd', 'e'], { c: 'a', d: 'b', e: 'b', b: 'a' }, ['b']), dag(2, ['a', 'c', 'd'], { b: 'a', c: 'a', d: 'c', e: 'a' }, [], { moe: ['c'], raaf: { b: 'a', e: 'a' } })] });
  assert.deepEqual(w.leugenaar, { wie: ['a'], n: 2, kreeg: 2 }, 'de stem van een geest of een verstopte telt niet'); assert.deepEqual(w.speurneus, { wie: ['c', 'e'], n: 2 }); assert.deepEqual(w.geest, { wie: ['e'], n: 1 });
  w = prijzen({ spelers, verslag: [dag(1, ['a', 'c'], {}, ['a'])] }); assert.deepEqual([w.leugenaar.wie, w.speurneus.wie, w.geest.wie], [[], [], []]);
});
test('elke stap duurt 1 minuut, behalve het praten', () => {
  const { s } = potje(W, L, D, D, D, D); const duur = () => (s.s.fase.eind - s.s.fase.begin) / 1000;
  s.kiesBurgemeester('nacht'); assert.equal(duur(), 60); s.naarKies(); assert.equal(duur(), 60); s.naarStemmen(); assert.equal(duur(), 60); s.ga('dag', {}, s.s.opties.praattijd); assert.equal(duur(), 180);
});
test('de tv krijgt van de nacht alleen aantallen', () => {
  const g = potje(W, W, D, D, D, D, D, D), { s } = g; naarKies(g); tijd(g); assert.deepEqual(s.openbaar().fase.data, {}); tijd(g); assert.equal(s.s.fase.naam, 'straat'); assert.deepEqual(Object.keys(s.openbaar().fase.data).sort(), ['buiten', 'wolven']);
});
test('wie telt mee als uit huis', () => {
  // p0 jaagt, p1 op bezoek, p2 sterrentoren, p3 beschermt vanuit huis, p4 doet een deur op slot, p5 verstopt, p6 staat voor een dichte deur, p7 slaapt
  const g = potje(W, D, Z, B, M, D, D, D), { s } = g; naarKies(g); for (const [id, wat, wie] of [['p0', 'jacht', 'p5'], ['p1', 'bezoek', 'p3'], ['p2', 'toren', 'p0'], ['p3', 'licht', 'p7'], ['p4', 'slot', 'p7'], ['p5', 'wakker'], ['p6', 'bezoek', 'p7']]) assert.ok(doe(s, id, { wat, wie }), id); tijd(g); assert.equal(s.s.fase.data.buiten, 4);
});

// ---------- geheim blijven ----------
test('niets geheims in het openbare beeld of bij een ander', () => {
  const g = potje(W, Z, K, B, L, D, D), { s } = g; s.ga('koppel', {}, 45);
  const controle = () => {
    const o = JSON.stringify(s.openbaar()); for (const x of ['prooi', '"ster"', 'wakker', 'verstopt', 'slaapt', '"licht', '"keus"', 'notities', '"bed', '"zeg', 'kroniek', '"waar', 'doel', 'jacht', '"dood', '"mee', 'veilig', 'beschermd', 'opslot', 'stelAangevallen', 'jagers', '"tik']) assert.ok(!o.includes(x), `${x} lekt in ${s.s.fase.naam}`);
    assert.ok(s.openbaar().spelers.every((p) => p.rol === null)); const v = s.voorSpeler('p5'); for (const x of ['roedel', 'dood', 'gehad', 'geliefde']) assert.ok(!(x in v.ik), x);
  };
  controle(); doe(s, 'p4', { keus: ['p1', 'p2'] }); controle(); tijd(g); controle(); assert.equal(s.voorSpeler('p1').ik.geliefde, 'p2'); film(s); controle(); doe(s, 'p0', { wat: 'jacht', wie: 'p5' }); doe(s, 'p1', { wat: 'toren', wie: 'p0' }); doe(s, 'p3', { wat: 'licht', wie: 'p6' }); controle(); tijd(g); assert.equal(s.s.fase.naam, 'brouw'); controle();
  for (const p of s.levend) assert.ok(s.vraag(p.id), 'iedereen heeft iets te doen');
});

// ---------- einde en opnieuw ----------
test('één wolf tegen één dorpeling is het einde, twee tegen twee nog niet', () => {
  const g = potje(W, W, D, D, D, D), { s } = g; sterf(s, 'p2', 'p3'); assert.equal(s.checkEinde(), false); sterf(s, 'p1', 'p4'); assert.equal(s.checkEinde(), true); assert.equal(s.s.winnaar.kant, 'wolven');
});
test('na afloop zet de spelleider het volgende potje klaar, en de tv kan altijd stoppen of leegmaken', () => {
  const g = potje(W, D, D, D, D, D), { s } = g; s.speler('p2').verstopt = true; s.s.beschermd = ['p1']; s.eind('dorp', []); assert.notEqual(s.leider, 'p3'); assert.ok(s.leiderDoet('p3', { wat: 'opnieuw' }).fout); assert.equal(s.s.fase.naam, 'einde');
  s.leiderDoet(s.leider, { wat: 'opnieuw' }); assert.equal(s.s.fase.naam, 'lobby'); assert.equal(s.s.spelers.length, 6); assert.ok(!s.speler('p2').verstopt && !s.s.beschermd.length, 'alles begint opnieuw');
  assert.ok(s.start().ok); assert.ok(s.leiderDoet('p3', { wat: 'stop' }).fout); s.leegmaken(); assert.equal(s.s.fase.naam, 'lobby'); assert.equal(s.s.spelers.length, 0); assert.ok(s.meedoen({ id: 'p0', naam: 'S0' }).ok);
});

test('de wolven zien altijd bij naam wie er is, ook wie beschermd wordt, en de sterrenkijker is vanzelf in de toren', () => {
  const nm = (s) => (id) => s.naam(id);
  // De nacht van Kevin en Teun: wolf in de toren, sterrenkijker beschermd.
  let g = potje(W, Z, B, D, D, D, D), { s } = g; assert.deepEqual(nacht(g, { kies: { p0: ['jacht', 'toren'], p1: ['toren', 'p0'], p2: ['licht', 'p1'] } }), []); let j = nota(s, 'p0', 'jacht'); assert.deepEqual([j.er, j.vrij, j.raak], [['p1'], ['p1'], []]); assert.equal(s.s.waar.p1, 'toren');
  assert.equal(zin(j, nm(s)), `${j.jagers === 1 ? 'Jij sloop' : 'Jullie slopen'} naar de sterrentoren. Daar was ${s.naam('p1')}. ${s.naam('p1')} overleefde de aanval.`); assert.equal(nota(s, 'p1', 'ster').rol, 'wolf'); assert.match(hardop(nota(s, 'p1', 'ster'), nm(s)), /In nacht \d+ zag ik/);
  { const x = scene({ notities: [j], ik: { id: 'p0' } }); assert.ok(x.beeld === 'kijk' && x.bij.includes('p1') && !x.donker, 'in het filmpje staat hij er ook'); }
  // Bezoek dat sterft en bewoner die beschermd is: allebei in beeld. Wie zich verstopte, blijft onzichtbaar.
  g = potje(W, D, B, D, D, D, D); s = g.s; assert.deepEqual(ids(nacht(g, { kies: { p0: ['jacht', 'p3'], p1: ['bezoek', 'p3'], p2: ['licht', 'p3'] } })), ['p1']); j = nota(s, 'p0', 'jacht'); assert.deepEqual([...j.er].sort(), ['p1', 'p3']); assert.deepEqual(j.vrij, ['p3']);
  g = potje(W, D, D, D, D, D); s = g.s; assert.deepEqual(nacht(g, { kies: { p0: ['jacht', 'p1'], p1: { wat: 'wakker' } } }), []); assert.deepEqual([nota(s, 'p0', 'jacht').hoe, nota(s, 'p0', 'jacht').er], ['leeg', []]);
});

test('wie een jagende wolf overleeft, weet alleen dat er een wolf was, niet wie', () => {
  // Beschermd op bezoek bij een wolf die in het eigen huis jaagt.
  const g = potje(W, D, B, D, D, D, D), { s } = g; assert.deepEqual(nacht(g, { kies: { p0: ['jacht', 'p0'], p1: ['bezoek', 'p0'], p2: ['licht', 'p1'] } }), []);
  assert.ok(nota(s, 'p1', 'wolfin') && nota(s, 'p1', 'weg')); assert.ok(!nota(s, 'p1', 'erbij'), 'de jager wordt niet bij naam genoemd'); assert.match(zin(nota(s, 'p1', 'wolfin'), (x) => s.naam(x)), /^Een weerwolf kwam op bezoek\.$/);
});

// ---------- testpotje ----------
test('testpotje: de spelleider kiest rollen, alleen de spelleider ziet welke', () => {
  const { s } = maak(8), L0 = (m) => s.leiderDoet('p0', m), wens = (wie, rol) => L0({ wat: 'wens', wie, rol });
  wens('p1', W); assert.ok(!s.speler('p1').wens, 'zonder testpotje valt er niets te kiezen');
  L0({ wat: 'opties', opties: { testen: true } }); s.leiderDoet('p1', { wat: 'wens', wie: 'p1', rol: W }); assert.ok(!s.speler('p1').wens, 'alleen de spelleider kiest');
  wens('p0', L); wens('p1', W); wens('p2', K); wens('p3', K); wens('p4', 'onzin'); wens('p5', 'constructor');
  assert.deepEqual(s.voorSpeler('p0').ik.wensen, { p0: L, p1: W, p3: K }, 'een bijzondere rol verhuist');
  assert.ok(!('wensen' in s.voorSpeler('p1').ik)); assert.ok(!JSON.stringify(s.voorSpeler('p1')).includes('wens')); assert.ok(!JSON.stringify(s.openbaar()).includes('wens'));
  const sam = s.samenstelling(); assert.equal(sam.wolven + sam.bijzonder.length + sam.dorpelingen, 8); assert.equal(sam.wolven, 2);
  assert.ok(L0({ wat: 'start' }).ok); assert.deepEqual(['p0', 'p1', 'p3'].map((i) => s.speler(i).rol), [L, W, K]); assert.deepEqual(s.telling(), sam);
  s.naarLobby(); assert.equal(s.speler('p0').wens, L, 'keuzes blijven staan voor het volgende potje');
  L0({ wat: 'opties', opties: { testen: false } }); assert.ok(s.s.spelers.every((p) => !p.wens));
});
test('testpotje: elke mix van keuzes klopt met de aantallen, en te gekke mixen starten niet', () => {
  for (let i = 0; i < 2000; i++) {
    const n = 4 + (i % 13), { s } = maak(n, null, i), r = rngVan(i + 5); s.zetOpties({ testen: true });
    for (const p of s.s.spelers) if (r() < 0.6) s.zetWens(p.id, [W, D, D, Z, K, B, S, M, L][Math.floor(r() * 9)]);
    const w = Object.fromEntries(s.s.spelers.map((p) => [p.id, p.wens])), sam = s.samenstelling(), uit = s.start();
    assert.equal(sam.wolven + sam.bijzonder.length + sam.dorpelingen, n);
    if (!uit.ok) { assert.ok(uit.fout && (!sam.wolven || sam.wolven * 2 >= n)); assert.equal(s.s.fase.naam, 'lobby'); continue; }
    assert.deepEqual(s.telling(), sam); for (const p of s.s.spelers) { assert.ok(p.rol); if (w[p.id]) assert.equal(p.rol, w[p.id]); }
  }
});
test('er zijn zestien verschillende computernamen', () => { const s = new Spel(); for (let i = 0; i < 16; i++) assert.ok(s.voegBot().ok); assert.equal(new Set(s.s.spelers.map((p) => p.naam)).size, 16); assert.ok(s.s.spelers.every((p) => !/\d/.test(p.naam))); });

// ---------- verloop van de nacht ----------
test('eerst kiezen, dan zien wat je deed, dan pas de tv, de ochtend, het briefje en het praten', () => {
  const g = potje(W, W, D, D, D, D, D, D, D), { s, klok } = g; naarKies(g); assert.equal(s.s.fase.eind - s.s.fase.begin, 60000); doe(s, 'p0', { wat: 'jacht', wie: 'p2' }); tijd(g);
  assert.equal(s.s.fase.naam, 'brouw'); assert.equal(s.s.fase.eind - s.s.fase.begin, 60000); assert.deepEqual(s.openbaar().fase.data, {}, 'de tv verraadt nog niets'); for (const p of s.levend) doe(s, p.id, { klaar: true });
  assert.equal(s.s.fase.naam, 'straat', 'zodra iedereen Gezien tikte'); assert.ok(s.speler('p2').leeft && !JSON.stringify(s.openbaar()).includes('"p2","oorzaak')); s.gezien(s.s.fase.id); assert.equal(s.s.fase.naam, 'ochtend'); assert.ok(!s.speler('p2').leeft); s.gezien(s.s.fase.id);
  assert.equal(s.s.fase.naam, 'dag', 'op dag 1 is er nog geen briefje'); stem(g, { p3: 'p4', p5: 'p4', p6: 'p0' }); assert.ok(!('verslag' in s.openbaar())); assert.ok(!JSON.stringify(s.voorSpeler('p3')).includes('"stem":{')); film(s); tijd(g); tijd(g); film(s);
  assert.equal(s.s.fase.naam, 'brief'); assert.equal(s.vraag('p3'), null); assert.ok(!doe(s, 'p3', { klaar: true })); const n = s.speler('p8').notities.filter((x) => x.k === 'brief'); assert.equal(n.length, 1); assert.equal(n[0].ronde, 1); klok.t += 1000; assert.ok(doe(s, 'p8', { klaar: true })); assert.equal(s.s.fase.naam, 'dag');
  s.eind('dorp', []); const V = s.openbaar().verslag; assert.deepEqual(V[0].stem, { p3: 'p4', p5: 'p4', p6: 'p0' }); assert.deepEqual(V[0].uit, ['p4']); assert.deepEqual(lot(V[0], 'p2'), [['erg', 'Wolvenbeet']]);
  assert.ok(!s.leiderDoet('p3', { wat: 'blad', blad: 1 })?.ok); s.leiderDoet('p0', { wat: 'blad', blad: 2 }); assert.equal(s.openbaar().fase.data.blad, 2); s.leiderDoet('p0', { wat: 'blad', blad: 99 }); assert.equal(s.openbaar().fase.data.blad, null);
});
test('sliep de geliefde van een wolf bij die wolf, dan ziet die alleen of de ander er was', () => {
  const zie = (wolf) => { const g = potje(W, W, L, D, D, D, D, D); nacht(g, { stel: ['p0', 'p3'], kies: { p0: wolf, p3: { bed: 'p0' }, p1: ['thuis'] } }); return g.s.speler('p3').notities.map((n) => zin(n, (x) => (x === 'p3' ? 'jou' : g.s.naam(x)))); };
  assert.deepEqual(zie(['thuis']), ['Jij en S0 sliepen vannacht samen.']); assert.deepEqual(zie(['jacht', 'p5']), ['S0 was er vannacht niet.']);
});

test('de plaat van de nacht zet iedereen op de plek waar hij echt was', () => {
  const g = potje(W, W, S, K, B, M, D, D, Z), { s } = g; nacht(g, { kies: { p0: ['jacht', 'p2'], p3: ['bezoek', 'p2'], p4: ['licht', 'p2'], p5: ['slot', 'p6'], p6: ['bezoek', 'p7'], p8: ['toren', 'p0'] }, brouw: { p3: { knop: 'gif', doel: 'p7' } } });
  const v = s.s.dossier[0], ziel = (id) => lot(v, id).map((x) => x[1]); for (const p of s.s.spelers) if (p.leeft || v.dood.some((d) => d.id === p.id)) assert.equal(plekVan(v, p.id), s.s.waar[p.id], p.id);
  assert.deepEqual(ziel('p2'), ['Beschermd']); assert.deepEqual(ziel('p3'), ['Wolvenbeet']); assert.deepEqual(ziel('p0'), ['Pijlschot']); assert.deepEqual(ziel('p7'), ['Vergiftigd']); assert.equal(v.slot, 'p6');
});
test('elke speler kiest een eigen poppetje, en een computerspeler maakt plaats', () => {
  const s = new Spel(); assert.ok(s.meedoen({ id: 'a', naam: 'An', fig: 5 }).ok); assert.ok(s.meedoen({ id: 'b', naam: 'Bo', fig: 5 }).fout); assert.equal(s.s.spelers.length, 1); assert.ok(s.meedoen({ id: 'b', naam: 'Bo', fig: 0 }).ok);
  s.voegBot(); const bot = s.s.spelers[2]; assert.equal(bot.fig, 1); assert.ok(s.meedoen({ id: 'c', naam: 'Cas', fig: 1 }).ok); assert.notEqual(bot.fig, 1); assert.ok(s.meedoen({ id: 'b', fig: bot.fig }).ok); assert.ok(s.meedoen({ id: 'b', fig: 5 }).fout); assert.equal(s.speler('b').naam, 'Bo');
  for (const f of [99, -1, 'x', 1.5]) s.meedoen({ id: 'c', fig: f }); while (s.s.spelers.length < 16) assert.ok(s.voegBot().ok); const F = s.s.spelers.map((p) => p.fig); assert.equal(new Set(F).size, 16); assert.ok(F.every((f) => f >= 0 && f < 16)); assert.equal(new Set(s.s.spelers.map((p) => p.kleur)).size, 16);
  s.start(); s.meedoen({ id: 'a', fig: bot.fig }); assert.equal(s.speler('a').fig, 5, 'tijdens het spel niet meer');
});
test('de spelleider kiest de bedenktijd en of er eerst uitleg komt', () => {
  const s = new Spel(); for (const id of 'abcd') s.meedoen({ id, naam: id }); s.leiderDoet('a', { wat: 'opties', opties: { denktijd: 90, uitleg: true } }); s.zetOpties({ denktijd: 7 }); assert.equal(s.s.opties.denktijd, 90);
  s.start(); assert.equal(s.s.fase.naam, 'uitleg'); assert.ok(s.s.spelers.every((p) => !p.rol)); assert.ok(s.openbaar().samenstelling.wolven); s.leiderDoet('b', { wat: 'verder' }); assert.equal(s.s.fase.naam, 'uitleg');
  s.gezien(s.s.fase.id); assert.equal(s.s.fase.naam, 'gereed'); assert.ok(s.openbaar().samenstelling.wolven); for (const id of 'abcd') s.invoer(id, { fase: s.s.fase.id, klaar: true }); assert.equal(s.s.fase.naam, 'rollen'); assert.equal(s.s.fase.eind - s.s.fase.begin, 90000); assert.ok(s.s.spelers.every((p) => p.rol)); s.naarLobby(); s.start(); assert.equal(s.s.fase.naam, 'rollen', 'de uitleg komt maar één keer');
  s.naarLobby(); s.zetOpties({ uitleg: true }); s.start(); s.leiderDoet('a', { wat: 'verder' }); assert.equal(s.s.fase.naam, 'gereed'); s.leiderDoet('a', { wat: 'verder' }); assert.equal(s.s.fase.naam, 'rollen');
});
test('eerst het uitlegfilmpje, dan het rollenfilmpje, dan de rollen', () => {
  const s = new Spel(); for (const id of 'abcd') s.meedoen({ id, naam: id }); s.zetOpties({ uitleg: true, rolfilm: true }); s.start(); assert.equal(s.s.fase.data.deel, 'spel'); s.leiderDoet('a', { wat: 'verder' }); assert.equal(s.s.fase.data.deel, 'rollen'); assert.ok(s.s.spelers.every((p) => !p.rol)); s.gezien(s.s.fase.id); assert.equal(s.s.fase.naam, 'gereed'); s.leiderDoet('a', { wat: 'verder' }); assert.equal(s.s.fase.naam, 'rollen');
  s.naarLobby(); s.start(); assert.equal(s.s.fase.naam, 'rollen'); s.naarLobby(); s.zetOpties({ rolfilm: true }); s.start(); assert.equal(s.s.fase.data.deel, 'rollen');
});
test('bij de eerste verkiezing ziet het dorp hoeveel stemmen iedereen kreeg, maar niet van wie', () => {
  const g = potje(W, D, D, D, D), { s } = g; s.kiesBurgemeester('nacht'); for (const [a, b] of [['p0', 'p2'], ['p1', 'p2'], ['p2', 'p0'], ['p3', 'p1']]) assert.ok(doe(s, a, { keus: [b] })); tijd(g);
  assert.equal(s.s.fase.naam, 'gekozen'); assert.deepEqual(s.openbaar().fase.data, { wie: 'p2', lot: false, na: 'nacht', eerste: true, tel: { p2: 2, p0: 1, p1: 1 } });
});

test('na de filmpjes en voor elke nacht wacht het dorp tot iedereen die leeft heeft getikt', () => {
  const g = potje(W, D, D, D, D), { s } = g; s.speler('p4').leeft = false; naarBed.call(s); const id = s.s.fase.id, tik = (p, k = true) => s.invoer(p, { fase: id, klaar: k });
  assert.equal(s.s.fase.naam, 'gereed'); assert.equal(s.s.fase.eind, null); for (const p of ['p0', 'p1', 'p2']) assert.ok(tik(p)); assert.equal(tik('p4'), false, 'een geest hoeft niet'); tik('p0', false); tik('p3'); assert.equal(s.s.fase.naam, 'gereed', 'p0 wil toch nog even'); tik('p0'); assert.equal(s.s.fase.naam, 'nacht'); assert.equal(s.s.ronde, 1);
  naarBed.call(s); s.leiderDoet(s.leider, { wat: 'verder' }); assert.equal(s.s.fase.naam, 'nacht'); assert.equal(s.s.ronde, 2);
});
test('een verstopte kruidenmenger hoort dat hij niets kan brouwen', () => {
  const g = potje(W, K, D, D, D), { s } = g; s.nieuweNacht(); s.gezien(s.s.fase.id); doe(s, 'p1', { wat: 'wakker' }); doe(s, 'p0', { wat: 'jacht', wie: 'p2' }); tijd(g); assert.equal(s.s.fase.naam, 'brouw'); assert.equal(s.voorSpeler('p1').ik.wakker, true); assert.equal(s.voorSpeler('p2').ik.wakker, undefined);
});

test('de spelleider kiest: geen raven, elke geest één, of hoogstens één per huis', () => {
  for (const [raven, verwacht] of [['geen', {}], ['alle', { p4: 2 }], ['een', { p4: 1 }]]) {
    const g = potje(W, W, D, D, D, D, D, D), { s } = g; s.s.opties.raven = raven; for (const x of ['p2', 'p3']) s.speler(x).leeft = false; s.nieuweNacht(); s.gezien(s.s.fase.id); tijd(g); assert.equal(s.s.fase.naam, 'brouw');
    assert.equal(s.vraag('p2').soort, 'kies'); for (const x of ['p2', 'p3']) doe(s, x, { keus: ['p4'] }); tijd(g); s.gezien(s.s.fase.id); assert.equal(s.s.fase.naam, 'ochtend'); assert.deepEqual(s.openbaar().raven || {}, verwacht, raven); assert.deepEqual(s.s.dossier.at(-1).raaf, { p2: 'p4', p3: 'p4' }, 'telt altijd voor de prijs');
  }
  const s = new Spel(); assert.equal(s.s.opties.raven, 'alle'); s.zetOpties({ raven: 'een' }); s.zetOpties({ raven: 'onzin' }); assert.equal(s.s.opties.raven, 'een');
});

test('een geest moet een raaf sturen, maar mag overdag niemand kiezen; rollen zijn allemaal te zien of geen enkele', () => {
  const g = potje(W, W, D, D, D, D, D), { s } = g; s.speler('p2').leeft = false; s.nieuweNacht(); s.gezien(s.s.fase.id); tijd(g); assert.equal(s.s.fase.naam, 'brouw'); assert.equal(s.vraag('p2').niemand, false); assert.ok(!s.invoer('p2', { fase: s.s.fase.id, niemand: true })); assert.ok(doe(s, 'p2', { keus: ['p0'] })); s.naarStemmen(); assert.equal(s.vraag('p2').niemand, true);
  const h = potje(W, W, D, D, D, D, D); h.s.s.opties.toonRol = false; nacht(h, { kies: { p0: ['jacht', 'p2'] } }); assert.ok(h.s.openbaar().spelers.every((p) => p.rol === null)); assert.ok(!('rol' in h.s.s.kroniek.at(-1).nacht[0]));
});

test('de spelleider kan in elk deel met iedereen door, ook als die dood is, en nooit twee delen tegelijk', () => {
  const g = potje(W, W, K, D, D, D, D, D, D), { s } = g; sterf(s, 'p0'); s.speler('p0').rol = D; s.speler('p3').rol = W; const L0 = (o = {}) => s.leiderDoet('p0', { wat: 'verder', fase: s.s.fase.id, ...o });
  s.nieuweNacht(); assert.equal(s.leider, 'p0'); const gezien = [];
  for (let i = 0; i < 60 && s.s.fase.naam !== 'einde'; i++) { const oud = s.s.fase.id; gezien.push(s.s.fase.naam); assert.ok(!s.leiderDoet('p4', { wat: 'verder' })?.ok); assert.equal(s.s.fase.id, oud, 'een ander kan dit niet'); L0(); assert.ok(s.s.fase.id > oud, `${gezien.at(-1)} gaat door`); const nu = s.s.fase.id; L0({ fase: oud }); assert.equal(s.s.fase.id, nu, 'dubbel tikken slaat niets over'); if (s.s.ronde > 2) break; }
  for (const f of ['nacht', 'kies', 'brouw', 'straat', 'ochtend', 'dag', 'stem', 'uitslag']) assert.ok(gezien.includes(f), f);
});
test('op bezoek gaan: elke nacht, of één keer per spel', () => {
  for (const [bezoek, mag] of [['elke', true], ['een', false]]) {
    const g = potje(W, D, D, D, D, D, D), { s } = g; s.s.opties.bezoek = bezoek; naarKies(g); assert.ok(doe(s, 'p1', { wat: 'bezoek', wie: 'p2' })); tijd(g); while (s.s.fase.naam !== 'kies') { if (s.s.fase.eind) tijd(g); else s.gezien(s.s.fase.id); }
    assert.equal(s.vraag('p1').knoppen.includes('bezoek'), mag); assert.ok(s.vraag('p3').knoppen.includes('bezoek')); assert.equal(!!doe(s, 'p1', { wat: 'bezoek', wie: 'p2' }), mag);
  }
  // Voor een dichte deur staan kost het bezoek niet.
  const g = potje(W, D, M, D, D, D, D), { s } = g; s.s.opties.bezoek = 'een'; naarKies(g); doe(s, 'p1', { wat: 'bezoek', wie: 'p3' }); doe(s, 'p2', { wat: 'slot', wie: 'p3' }); tijd(g); assert.ok(!s.speler('p1').bezocht);
});
