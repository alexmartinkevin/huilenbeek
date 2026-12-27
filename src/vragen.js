// De vraag die je goed moet hebben om 's nachts ergens binnen te komen. Ze zijn bewust makkelijk:
// alleen dingen die net op tv te zien waren, drie antwoorden die duidelijk verschillen en twee kansen.
import { KLEURNAAM, LIJKT_OP, ROLES } from './roles.js';

const AANTAL = 3;

// Geeft { sleutel, tekst, opties, goed } voor deze speler. `goed` is de plek van
// het juiste antwoord en mag nooit naar de telefoon voordat de vraag klaar is.
export function maakVraag(spel, id) {
  const s = spel.s, kies = (a) => a[Math.floor(spel.rng() * a.length)], naam = (x) => spel.naam(x), ik = spel.speler(id);
  const allen = s.spelers.map((p) => p.id), anderen = allen.filter((x) => x !== id), laatste = (soort) => (s.kroniek || []).filter((k) => k[soort]).at(-1);
  // `fout` zijn mogelijke foute antwoorden; het juiste zit er nooit bij.
  const maak = (sleutel, tekst, juist, fout) => {
    const rest = spel.schud([...new Set(fout)].filter((x) => x !== juist)).slice(0, AANTAL - 1);
    if (rest.length < AANTAL - 1) return null;
    const opties = spel.schud([juist, ...rest]);
    return { sleutel, tekst, opties, goed: opties.indexOf(juist) };
  };
  const namen = (...a) => { const v = maak(...a); if (v) v.opties = v.opties.map((x) => (x === '-' ? 'Niemand' : naam(x))); return v; };
  const plek = (x) => (x === 'toren' ? 'In de sterrentoren' : `Bij ${naam(x)}`), kleur = (p) => KLEURNAAM[p.plek], ver = (p) => (q) => q !== p.plek && !LIJKT_OP[p.plek].includes(q);

  const V = [];
  // Ieders kleur staat op tv en op je eigen telefoon.
  const deur = () => { const p = spel.speler(kies(anderen)); return maak('deur' + p.id, `Welke kleur hoort bij ${p.naam}?`, kleur(p), KLEURNAAM.filter((_, i) => ver(p)(i))); };
  const wie = () => { const p = spel.speler(kies(anderen)); return namen('wie' + p.id, `Wie woont in het huis met de kleur ${kleur(p).toLowerCase()}?`, p.id, s.spelers.filter((q) => q.id !== id && ver(p)(q.plek)).map((q) => q.id)); };
  V.push(deur, wie);
  if (spel.burgemeester) V.push(() => namen('burg' + s.ronde, 'Wie is nu de burgemeester?', spel.burgemeester, spel.levend.map((p) => p.id)));
  const st = laatste('stem'), nt = laatste('nacht');
  // Wie door de valk werd meegenomen, hoort niet bij de stemming of de nacht. Die zit dus nooit bij de foute antwoorden.
  const valk = (r) => s.spelers.filter((p) => p.weg?.oorzaak === 'valk' && p.weg.ronde === r).map((p) => p.id);
  if (st) V.push(() => namen('dag' + st.ronde, 'Wie stuurde het dorp de vorige dag weg?', st.stem.weg || '-', [...anderen.filter((x) => !st.stem.gingen.includes(x) && !valk(st.ronde).includes(x)), '-']));
  if (nt) {
    const dood = nt.nacht.map((d) => d.id), d = dood.length && kies(nt.nacht);
    V.push(() => namen('nacht' + nt.ronde, 'Wie overleefde de vorige nacht niet?', dood.length ? kies(dood) : '-', [...anderen.filter((x) => !dood.includes(x) && !valk(nt.ronde).includes(x)), ...(dood.length ? ['-'] : [])]));
    if (d) {
      V.push(() => maak('waar' + d.id, `Waar werd ${naam(d.id)} gevonden?`, plek(d.plek), [...allen, 'toren'].filter((x) => x !== d.plek).map(plek)));
      if (s.opties.toonRol) { const p = spel.speler(d.id), kan = ['wolf', 'dorpeling', 'sterrenkijker', 'lantaarnwachter', 'speelman']; V.push(() => maak('was' + p.id, `Wat was de rol van ${p.naam}?`, ROLES[p.rol].naam, kan.map((r) => ROLES[r].naam))); }
    }
  }
  // Nooit twee keer dezelfde vraag als het anders kan.
  const gehad = ik.gehad || []; let v = null;
  for (let i = 0; i < 40; i++) { const n = kies(V)(); if (n) { v = n; if (!gehad.includes(n.sleutel)) break; } }
  return v;
}
