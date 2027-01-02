import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ZINNEN, zinBij } from '../src/verteller.js';

test('elke zin van de verteller heeft een geluidsbestand en wordt herkend', () => {
  assert.equal(ZINNEN.length, 95); assert.equal(fs.readdirSync('geluid/verteller').length, 95);
  ZINNEN.forEach(([t], i) => assert.equal(zinBij(t), i + 1, t));
});
test('teksten met namen en getallen krijgen de goede zin', () => {
  for (const [t, n] of [['Nacht 3. Pak je telefoon.', 35], ['De zon komt op. Dag 2', 60], ['1 mens ging stilletjes de straat op.', 40], ['7 mensen gingen stilletjes de straat op.', 46], ['15 mensen gingen stilletjes de straat op.', 54],
    ['Anna is dood. Anna: gevonden in het eigen huis.', 62], ['2 mensen zijn dood. Anna en Bas: gevonden in het huis van Cem.', 63], ['5 mensen zijn dood. Anna: gevonden in de sterrentoren.', 65], ['In het huis van Anna. ', 66], ['In de sterrentoren. ', 70], ['In de sterrentoren. Hier zijn 2 mensen gevonden.', 67],
    ['Anna. Gevonden in het eigen huis.', 68], ['Anna. Gevonden in het huis van Bas.', 69], ['Anna. Gevonden in de sterrentoren.', 70], ['Anna. Kon niet zonder de geliefde en gaat mee.', 71], ['Er zit een raaf op het dak van Anna.', 72], ['Er zitten 3 raven op het dak van Bas. Ook bij Cem.', 73],
    ['Een stem van gisteren. Anna leest één stembriefje. Daarna praten we.', 75], ['Wie krijgt de ketting?. Anna was burgemeester en kiest nu zelf een opvolger.', 31], ['Het stond gelijk. Het lot kiest Bas.', 26], ['Er is geen opvolger gekozen. ', 33], ['Anna heeft gekozen. ', 32], ['Het dorp heeft gekozen. ', 25], ['Iedereen heeft gestemd. ', 78], ['Bas is burgemeester. ', 27], ['Bas kreeg de meeste stemmen. ', 0], ['Bas moet gaan.', 82], ['Bas. Weerwolf', 83], ['Bas. Beschermer', 87], ['De wolven winnen', 92], ['Het lot beslist. Het lot wijst de burgemeester aan.', 0]]) assert.equal(zinBij(t), n, t);
});
test('elke vaste tekst op de tv heeft een zin', () => {
  const s = fs.readFileSync('src/world/regie.js', 'utf8') + fs.readFileSync('src/world/nachtscenes.js', 'utf8'); let n = 0;
  for (const m of s.matchAll(/(?:ui\.titel|await stap)\('([^']+)', '([^']+)'/g)) { n++; assert.ok(zinBij(`${m[1]}. ${m[2]}`), m[1]); }
  for (const m of s.matchAll(/ui\.onder\('([^']+)'\)/g)) { n++; assert.ok(zinBij(m[1]), m[1]); } assert.ok(n > 30, `${n}`);
});
