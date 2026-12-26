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
const pad = (s, id, m) => { if (!m.keus) return m; const wie = m.keus[0], rol = s.speler(id).rol; return rol === 'wolf' ? { prooi: wie, wat: 'jacht' } : rol === 'sterrenkijker' ? { wat: 'toren', wie } : rol === 'lantaarnwachter' ? { wat: 'licht', wie } : { wat: 'bezoek', wie }; };
// Iedereen beantwoordt eerst de vraag; `fout` zijn spelers die het mis hebben.
const antwoord = (s, fout = []) => { const f = s.s.fase; for (const p of s.levend.filter((q) => f.keus[q.id]?.antwoord == null)) { const g = f.data.quiz[p.id].goed; assert.ok(s.invoer(p.id, { fase: f.id, antwoord: fout.includes(p.id) ? (g + 1) % f.data.quiz[p.id].opties.length : g })); } };
const nacht = (g, keuzes) => { // keuzes: {kies:{p0:..}, brouw:{..}}
  const { s, klok } = g;
  if (s.s.fase.naam === 'rollen') { s.nieuweNacht(); }
  if (s.s.fase.naam === 'nacht') s.gezien(s.s.fase.id);
  for (const stap of ['lied', 'kies', 'brouw']) {
    if (s.s.fase.naam !== stap) continue;
    if (stap === 'kies') antwoord(s, keuzes.fout);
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

  g.s.gezien(g.s.s.fase.id); antwoord(g.s); assert.ok(!g.s.vraag('p1').licht.includes('p3'), 'niet twee keer hetzelfde huis');
  nacht(g, { kies: { p0: { keus: ['p4'] } }, brouw: { p2: { knop: 'red', doel: 'p4' } } });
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
    for (const x of ['prooi', 'ster"', '"licht', '"keus"', 'notities', 'quiz', 'goed', 'nest', '"zeg', 'kroniek', '"waar', 'doel', 'jacht']) assert.ok(!o.includes(x), `${x} lekt in ${s.s.fase.naam}`);
    assert.ok(s.openbaar().spelers.every((p) => p.rol === null));
    const v = s.voorSpeler('p5');
    assert.ok(!('roedel' in v.ik) && !('prooi' in v.ik) && !('alles' in v.ik));
  };
  controle();
  s.invoer('p4', { fase: s.s.fase.id, keus: ['p1', 'p2'] }); controle(); klok.t += 90000; s.tik();
  controle(); assert.ok(!('goed' in s.voorSpeler('p5').ik.vraag.quiz), 'antwoord pas na het tikken'); antwoord(s); controle();
  s.invoer('p0', { fase: s.s.fase.id, prooi: 'p5', wat: 'jacht' }); s.invoer('p1', { fase: s.s.fase.id, wat: 'toren', wie: 'p0' }); controle(); klok.t += 90000; s.tik();
  assert.equal(s.s.fase.naam, 'brouw'); controle();
  assert.deepEqual(s.voorSpeler('p2').ik.prooi, ['p5']);
  assert.deepEqual(s.voorSpeler('p1').ik.gezien, [{ wie: 'p0', wolf: true }]);
  // Elke levende speler heeft in elke nachtstap iets te doen.
  for (const p of s.levend) assert.ok(s.vraag(p.id));
});

const soorten = (s, id) => s.speler(id).notities.map((n) => n.k);
const nota = (s, id, k) => s.speler(id).notities.find((n) => n.k === k);
test('alleen met een goed antwoord mag je gaan kijken, een gave werkt altijd', () => {
  const g = maak(6, ['wolf', 'sterrenkijker', 'lantaarnwachter', 'dorpeling', 'dorpeling', 'dorpeling']), { s } = g;
  s.nieuweNacht(); s.gezien(s.s.fase.id); const f = s.s.fase;
  assert.ok(!s.invoer('p3', { fase: f.id, wat: 'thuis' }), 'eerst antwoorden');
  antwoord(s, ['p1', 'p2', 'p3', 'p0']);
  assert.ok(!s.invoer('p3', { fase: f.id, antwoord: f.data.quiz.p3.goed }), 'één kans');
  assert.ok(!s.invoer('p3', { fase: f.id, wat: 'bezoek', wie: 'p4' }));
  assert.ok(!s.invoer('p1', { fase: f.id, wat: 'bezoek', wie: 'p4' }));
  assert.ok(s.invoer('p4', { fase: f.id, wat: 'bezoek', wie: 'p3' }));
  assert.ok(s.invoer('p1', { fase: f.id, wat: 'toren', wie: 'p0' }));
  assert.ok(s.invoer('p2', { fase: f.id, wat: 'licht', wie: 'p2' }));
  assert.ok(s.invoer('p0', { fase: f.id, prooi: 'p5' }));
});
test('de wolven doden iedereen in het huis, en alleen daar', () => {
  const R = ['wolf', 'wolf', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling'];
  const g = maak(9, R), { s } = g;
  nacht(g, { kies: { p0: { prooi: 'p2', wat: 'jacht' }, p1: { prooi: 'p2', wat: 'thuis' }, p3: { wat: 'bezoek', wie: 'p2' }, p4: { wat: 'bezoek', wie: 'p2' }, p5: { wat: 'bezoek', wie: 'p1' }, p6: { wat: 'bezoek', wie: 'p0' }, p7: { wat: 'bezoek', wie: 'p3' }, p8: { wat: 'bezoek', wie: 'p3' } } });
  assert.deepEqual(s.s.fase.data.weg.map((d) => [d.id, d.oorzaak, d.plek]).sort(), [['p2', 'wolf', 'p2'], ['p3', 'wolf', 'p2'], ['p4', 'wolf', 'p2']]);
  assert.deepEqual(nota(s, 'p5', 'erbij').wie, ['p1'], 'de thuisblijver heeft een alibi');
  assert.ok(nota(s, 'p6', 'weg') && nota(s, 'p6', 'leeg'), 'de jager is niet thuis');
  assert.deepEqual(nota(s, 'p7', 'erbij').wie, ['p8']); assert.ok(nota(s, 'p7', 'weg'));
  assert.deepEqual(nota(s, 'p1', 'langs').wie, ['p5']);
});
test('leeg huis redt, en de toren is alleen gevaarlijk voor de sterrenkijker', () => {
  const R = ['wolf', 'sterrenkijker', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling'];
  let g = maak(6, R); nacht(g, { kies: { p0: { prooi: 'p2' }, p2: { wat: 'bezoek', wie: 'p3' } } });
  assert.deepEqual(g.s.s.fase.data.weg, []); assert.ok(nota(g.s, 'p2', 'kras'));
  g = maak(6, R); nacht(g, { kies: { p0: { prooi: 'toren' }, p1: { wat: 'toren', wie: 'p0' } } });
  assert.deepEqual(g.s.s.fase.data.weg.map((d) => [d.id, d.plek]), [['p1', 'toren']]);
  g = maak(6, R); nacht(g, { kies: { p0: { prooi: 'toren' } } });
  assert.deepEqual(g.s.s.fase.data.weg, []);
  g = maak(6, R); nacht(g, { kies: { p0: { prooi: 'p1' }, p1: { wat: 'toren', wie: 'p0' } } });
  assert.deepEqual(g.s.s.fase.data.weg, [], 'in de toren ben je niet thuis');
});
test('geliefden slapen samen, en het lege huis redt', () => {
  const g = maak(7, ['wolf', 'speelman', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling']), { s } = g;
  nacht(g, { lied: { p1: { keus: ['p2', 'p3'] } }, kies: { p2: { nest: 'p3' }, p0: { prooi: 'p2' }, p4: { wat: 'bezoek', wie: 'p3' } } });
  assert.deepEqual(s.s.fase.data.weg, []); assert.deepEqual(nota(s, 'p4', 'erbij').wie.sort(), ['p2', 'p3']); assert.ok(nota(s, 'p2', 'kras'));
});
test('elke vraag heeft precies één goed antwoord dat klopt met wat er gebeurde', () => {
  const soort = new Set();
  for (let i = 0; i < 300; i++) {
    const n = 4 + (i % 13), rng = rngVan(i + 9), { s, klok } = maak(n, null, i); s.start(); let k = 0;
    while (s.s.fase.naam !== 'einde' && ++k < 600) {
      film(s); const f = s.s.fase;
      if (f.naam === 'kies' && !f.gezien) { f.gezien = true; for (const p of s.levend) {
        const q = f.data.quiz[p.id], juist = q.opties[q.goed], van = (r) => s.s.kroniek.find((x) => x.ronde === r); soort.add(q.tekst.split(' ').slice(0, 2).join(' '));
        assert.ok(q.opties.length >= 3 && new Set(q.opties).size === q.opties.length, q.tekst);
        let m = /^Wie ging eruit na nacht (\d+)/.exec(q.tekst); if (m) { const d = van(+m[1]).nacht.map((x) => s.naam(x.id)); assert.deepEqual(q.opties.filter((o) => (d.length ? d.includes(o) : o === 'Niemand')), [juist]); }
        m = /^Hoeveel stemmen kreeg (\S+) bij de laatste stemming\?/.exec(q.tekst); if (m) { const st = s.s.kroniek.at(-1).stem; assert.equal(String(st.stemmen.filter((v) => s.naam(v.op) === m[1]).length), juist); }
        m = /^Op wie stemde (\S+) bij de laatste stemming\?/.exec(q.tekst); if (m) { const v = s.s.kroniek.at(-1).stem.stemmen.find((x) => s.naam(x.van) === m[1]); assert.equal(v.op === '-' ? 'Niemand' : s.naam(v.op), juist); }
      } }
      for (const p of s.s.spelers) { const m = botZet(s, p.id, rng); if (m) s.invoer(p.id, m); }
      klok.t += 5000; s.tik();
    }
  }
  assert.ok(soort.size >= 8, [...soort].join(', '));
});

// ---------- geesten ----------
const sterf = (s, ...ids) => ids.forEach((id) => { const p = s.speler(id); p.leeft = false; p.weg = { oorzaak: 'wolf', ronde: 0 }; });
const naarKies = (g) => { g.s.nieuweNacht(); g.s.gezien(g.s.s.fase.id); while (g.s.s.fase.naam !== 'kies') { g.klok.t += 90000; g.s.tik(); } };
const beantwoord = (s, id, goed) => { const f = s.s.fase, q = f.data.quiz[id]; assert.ok(s.invoer(id, { fase: f.id, antwoord: goed ? q.goed : (q.goed + 1) % q.opties.length })); };
test('een geest krijgt dezelfde vraag, bekijkt een huis en herkent de wolven niet', () => {
  const g = maak(8, ['wolf', 'wolf', 'sterrenkijker', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling']), { s, klok } = g;
  sterf(s, 'p2', 'p3', 'p4'); naarKies(g); const f = s.s.fase;
  assert.ok(!s.invoer('p2', { fase: f.id, wat: 'thuis' }), 'eerst antwoorden');
  beantwoord(s, 'p2', true); beantwoord(s, 'p3', false); beantwoord(s, 'p4', true); antwoord(s);
  assert.ok(!s.invoer('p2', { fase: f.id, wat: 'toren', wie: 'p0' }), 'de gave is weg');
  assert.ok(!s.invoer('p3', { fase: f.id, wat: 'bezoek', wie: 'p5' }), 'fout antwoord');
  assert.ok(!s.invoer('p2', { fase: f.id, wat: 'bezoek', wie: 'p3' }), 'alleen huizen van levenden');
  assert.ok(s.invoer('p2', { fase: f.id, wat: 'bezoek', wie: 'p5' }));
  assert.ok(s.invoer('p4', { fase: f.id, wat: 'bezoek', wie: 'p0' }));
  assert.ok(s.invoer('p6', { fase: f.id, wat: 'bezoek', wie: 'p5' }));
  assert.ok(s.invoer('p0', { fase: f.id, wat: 'jacht', prooi: 'p5' })); assert.ok(s.invoer('p1', { fase: f.id, wat: 'thuis' }));
  klok.t += 90000; s.tik();
  assert.deepEqual(nota(s, 'p2', 'erbij').wie.sort(), ['p0', 'p5', 'p6'], 'de wolf staat gewoon tussen de rest');
  assert.deepEqual(soorten(s, 'p2'), ['zweef', 'erbij'], 'niets wijst op wolven'); assert.ok(!JSON.stringify(s.voorSpeler('p2')).includes('"wolf":true'));
  for (const x of ['p5', 'p6']) assert.ok(!JSON.stringify(s.speler(x).notities).includes('"p0"'), 'een slachtoffer weet niet wie de moordenaar is');
  assert.deepEqual(soorten(s, 'p3'), ['hof']); assert.ok(nota(s, 'p4', 'weg'));
  assert.ok(!soorten(s, 'p5').includes('langs') || !nota(s, 'p5', 'langs').wie.includes('p2'), 'levenden zien geen geest');
  const v = s.voorSpeler('p2'); assert.ok(!('alles' in v.ik) && !('roedel' in v.ik));
  assert.ok(v.spelers.filter((p) => p.leeft).every((p) => p.rol === null));
  klok.t += 90000; s.tik(); assert.deepEqual(s.s.fase.data.weg.map((d) => d.id).sort(), ['p5', 'p6'], 'een geest sterft niet nog eens');
});
test('raven zijn openbaar zonder afzender en tellen niet mee met de stemming', () => {
  const g = maak(8, ['wolf', 'wolf', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling']), { s, klok } = g;
  sterf(s, 'p1', 'p2', 'p3'); naarKies(g); klok.t += 90000; s.tik();
  const id = s.s.fase.id; assert.equal(s.s.fase.naam, 'brouw');
  assert.ok(!s.invoer('p2', { fase: id, keus: ['p3'] }), 'geen raaf naar een dode');
  assert.ok(s.invoer('p1', { fase: id, keus: ['p4'] }), 'ook een dode wolf stuurt een raaf');
  assert.ok(s.invoer('p2', { fase: id, keus: ['p4'] })); assert.ok(s.invoer('p3', { fase: id, niemand: true }));
  assert.equal(s.openbaar().raven, null, 'pas in de ochtend');
  klok.t += 90000; s.tik(); film(s);
  assert.equal(s.s.fase.naam, 'dag'); assert.deepEqual(s.openbaar().raven, { p4: 2 });
  assert.ok(!('van' in s.openbaar().fase.data));
  s.naarStemmen(); assert.equal(s.vraag('p2'), null); assert.ok(!s.invoer('p2', { fase: s.s.fase.id, keus: ['p4'] }));
  stem(g, { p4: 'p0', p5: '-', p6: '-', p7: '-', p0: '-' }); film(s);
  assert.ok(s.speler('p4').leeft, 'twee raven zijn geen stemmen');
});
test('de nacht wacht hooguit even op een geest, en niet op wie weg is', () => {
  for (const [online, wacht] of [[true, 41000], [false, 15000]]) {
    const g = maak(6, ['wolf', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling', 'dorpeling']), { s, klok } = g;
    sterf(s, 'p1'); s.speler('p1').online = online; naarKies(g); antwoord(s);
    for (const p of s.levend) assert.ok(s.invoer(p.id, { fase: s.s.fase.id, ...(p.rol === 'wolf' ? { wat: 'jacht', prooi: 'p2' } : { wat: 'thuis' }) }));
    s.s.fase.film = true; s.tik(); if (online) assert.equal(s.s.fase.naam, 'kies');
    klok.t += wacht; s.tik(); assert.equal(s.s.fase.naam, 'brouw');
  }
});
