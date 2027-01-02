import test from 'node:test'; import assert from 'node:assert/strict';
import { Spel, botZet } from '../src/engine.js'; import { Logboek, inpakken, uitpakken, potjes } from '../src/logboek.js'; import { controleer } from '../tools/controleer.mjs';
const M = new Map(); globalThis.localStorage = new Proxy({ getItem: (k) => M.get(k) ?? null, setItem: (k, v) => M.set(k, String(v)), removeItem: (k) => M.delete(k) }, { ownKeys: () => [...M.keys()], getOwnPropertyDescriptor: (_, k) => ({ enumerable: true, configurable: true, value: M.get(k) }) });
const rngVan = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function speel(n, seed, stop = 900) {
  const rng = rngVan(seed), klok = { t: 1e6 + seed * 1e7 }, s = new Spel({ rng, now: () => klok.t }), log = new Logboek(s, { nu: () => klok.t }); for (let i = 0; i < n; i++) s.meedoen({ id: 'speler-' + i, naam: 'S' + i }); s.start();
  for (let k = 0; s.s.fase.naam !== 'einde' && k < stop; k++) { const f = s.s.fase; if (f.naam === 'hart') s.gezien(f.id); if (['nacht', 'gekozen', 'straat', 'ochtend', 'uitslag'].includes(f.naam)) { s.gezien(f.id); continue; } for (const p of s.s.spelers) { const m = botZet(s, p.id, rng); if (m) s.invoer(p.id, m); } if (s.s.fase === f) { klok.t += 45000; s.tik(); } }
  return { s, log };
}
test('het logboek van honderden potjes klopt met de regels', () => {
  for (let i = 0; i < 400; i++) { const { log } = speel(4 + (i % 13), i), t = log.nu1(); assert.ok(t); assert.ok(!t.includes('speler-'), 'geen lange codes'); const r = controleer(JSON.parse(t)); assert.deepEqual(r.mis, [], `potje ${i}\n${r.verloop.join('\n')}`); }
});
test('een fout in een potje valt op', () => {
  const l = JSON.parse(speel(9, 3).log.nu1()), v = l.stand.dossier.find((x) => x.uit?.length); v.uit = []; assert.ok(controleer(l).mis.length);
});
test('tijdens het potje geeft het logboek niets prijs, ook niet na een herstart', () => {
  const { s, log } = speel(8, 5, 6); assert.equal(log.nu1(), null); const n = new Logboek(new Spel({ staat: JSON.parse(JSON.stringify(s.s)) })); assert.equal(n.nu1(), null); assert.ok(n.l.regels.some((r) => r.k === 'herstart')); assert.equal(JSON.stringify(s.openbaar()).includes('potje'), false);
});
test('de laatste vijf potjes blijven bewaard en het logboek past door de lijn', async () => {
  assert.ok(potjes().length <= 5); const t = speel(16, 8).log.nu1(), p = await inpakken(t); assert.equal(await uitpakken(p), t); console.log(t.length, p.length);
});
