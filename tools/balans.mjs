// Speelt duizenden potjes met computerspelers en telt wie er wint.
//   node tools/balans.mjs [potjes per groepsgrootte]
// "stil": niemand vertelt iets. "praat": iedereen vertelt wat hij zag. "scherp": ook alle notities uit eerdere nachten.
import { Spel, botZet } from '../src/engine.js';
const N = +(process.argv[2] || 1500);
const rngVan = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function potje(n, seed, praat, opties) {
  const rng = rngVan(seed), klok = { t: 0 }, s = new Spel({ rng, now: () => klok.t }); let goed = 0, stemmen = 0;
  for (let i = 0; i < n; i++) s.meedoen({ id: 'p' + i, naam: 'S' + i }); if (opties) s.zetOpties(opties); s.start();
  for (let k = 0; s.s.fase.naam !== 'einde' && k < 900; k++) {
    const f = s.s.fase; if (f.naam === 'hart') s.gezien(f.id); if (['nacht', 'gekozen', 'straat', 'ochtend', 'uitslag'].includes(f.naam)) { if (f.naam === 'uitslag' && f.data.weg[0]) { stemmen++; if (s.speler(f.data.weg[0].id).rol === 'wolf') goed++; } s.gezien(f.id); continue; }
    if (f.naam === 'dag') for (const p of s.levend) { let i = 0; while (p.zeg?.length && rng() < praat && i++ < 6) s.zegIets(p.id); }
    for (const p of s.s.spelers) { const m = botZet(s, p.id, rng); if (m) s.invoer(p.id, m); }
    if (s.s.fase === f) { klok.t += 45000; s.tik(); }
  }
  return { kant: s.s.winnaar.kant, goed, stemmen, ronde: s.s.ronde };
}
if (process.argv[1].endsWith('balans.mjs')) for (const [naam, praat] of [['stil', 0], ['half', 0.5], ['praat', 1]]) {
  console.log(`\n${naam}`);
  for (const n of [4, 5, 6, 7, 8, 9, 10, 12, 14, 16]) { const w = {}; let g = 0, t = 0, r = 0, kort = 0; for (let i = 0; i < N; i++) { const p = potje(n, i * 31 + n, praat); w[p.kant] = (w[p.kant] || 0) + 1; g += p.goed; t += p.stemmen; r += p.ronde; if (p.ronde <= 2) kort++; }
    console.log(String(n).padStart(3), 'spelers', Object.entries(w).sort().map(([k, v]) => `${k} ${(v / N * 100).toFixed(0)}%`).join('  ').padEnd(56), `raak gestemd ${(g / t * 100).toFixed(0)}%  nachten ${(r / N).toFixed(1)}  klaar binnen 2 nachten ${(kort / N * 100).toFixed(0)}%`); }
}
