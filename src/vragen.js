// De vraag die je goed moet hebben om 's nachts op onderzoek te mogen. Alles wat
// gevraagd wordt, was op tv te zien: voordeuren, hoeveel stemmen iemand kreeg, wie er weg is en waar.
import { KLEURNAAM, LIJKT_OP, ROLES, SPECIALS } from './roles.js';

const AANTAL = 4;

// Geeft { sleutel, tekst, opties, goed } voor deze speler. `goed` is de plek van
// het juiste antwoord en mag nooit naar de telefoon voordat er geantwoord is.
export function maakVraag(spel, id) {
  const s = spel.s, kies = (a) => a[Math.floor(spel.rng() * a.length)], naam = (x) => spel.naam(x), ik = spel.speler(id);
  const allen = s.spelers.map((p) => p.id), anderen = allen.filter((x) => x !== id), K = s.kroniek || [];
  // `fout` zijn mogelijke foute antwoorden; het juiste zit er nooit bij.
  const maak = (sleutel, tekst, juist, fout) => {
    const rest = spel.schud([...new Set(fout)].filter((x) => x !== juist)).slice(0, AANTAL - 1);
    if (rest.length < 2) return null;
    const opties = spel.schud([juist, ...rest]);
    return { sleutel, tekst, opties, goed: opties.indexOf(juist) };
  };
  const getal = (sleutel, tekst, n, max) => {
    const laag = Math.max(0, Math.min(n - Math.floor(spel.rng() * AANTAL), Math.max(0, max - AANTAL + 1)));
    const v = maak(sleutel, tekst, n, Array.from({ length: AANTAL }, (_, i) => laag + i));
    if (!v) return null;
    const juist = v.opties[v.goed]; v.opties.sort((a, b) => a - b); v.goed = v.opties.indexOf(juist); v.opties = v.opties.map(String);
    return v;
  };
  const namen = (sleutel, tekst, juist, fout) => { const v = maak(sleutel, tekst, juist, fout); if (v) v.opties = v.opties.map((x) => (x === '-' ? 'Niemand' : naam(x))); return v; };
  const plek = (x) => (x === 'toren' ? 'In de sterrentoren' : `Bij ${naam(x)}`);

  const deuren = () => {
    const p = spel.speler(kies(anderen)), n = KLEURNAAM[p.plek], ver = (q) => q !== p.plek && !LIJKT_OP[p.plek].includes(q);
    if (spel.rng() < 0.5) return maak('deur' + p.id, `Welke kleur heeft de voordeur van ${p.naam}?`, n, KLEURNAAM.filter((_, i) => ver(i)));
    return namen('wie' + p.id, `Wie heeft een voordeur in de kleur ${n.toLowerCase()}?`, p.id, s.spelers.filter((q) => q.id !== id && ver(q.plek)).map((q) => q.id));
  };
  const begin = () => {
    const niet = SPECIALS.filter((r) => !spel.inSpel(r)), wel = SPECIALS.filter((r) => spel.inSpel(r));
    if (niet.length && wel.length > 1 && spel.rng() < 0.6) { const r = kies(niet); return maak('rol' + r, 'Welke rol doet dit potje niet mee?', ROLES[r].naam, wel.map((x) => ROLES[x].naam)); }
    return getal('wolven', 'Met hoeveel weerwolven begon dit potje?', spel.metRol('wolf').length, Math.max(4, Math.floor(allen.length / 2)));
  };
  // Wie door de valk werd meegenomen, hoort niet bij de nacht of de stemming.
  const valk = (r) => s.spelers.filter((p) => p.weg?.oorzaak === 'valk' && p.weg.ronde === r).map((p) => p.id);
  const oud = [], burgen = K.filter((k) => k.burg).length;
  K.forEach((k, i) => {
    const vers = i === K.length - 1 ? 2 : 1, erbij = (f) => { for (let j = 0; j < vers; j++) oud.push(f); };
    if (k.stem) {
      const dag = i === K.length - 1 ? 'bij de laatste stemming' : `bij de laatste stemming van dag ${k.ronde}`, kon = k.stem.konden, som = Object.values(k.stem.tel).reduce((a, b) => a + b, 0);
      if (kon.length > 2) erbij(() => { const x = kies(kon.filter((y) => y !== id)); return x && getal(`tel${k.ronde}${x}`, `Hoeveel stemmen kreeg ${naam(x)} ${dag}?`, k.stem.tel[x] || 0, Math.max(4, som)); });
      erbij(() => namen(`dag${k.ronde}`, `Wie stuurde het dorp weg op dag ${k.ronde}?`, k.stem.weg || '-', [...anderen.filter((x) => !k.stem.gingen.includes(x) && !valk(k.ronde).includes(x)), '-']));
    }
    if (k.burg && burgen > 1) erbij(() => namen(`burg${k.ronde}`, k.ronde ? `Wie werd burgemeester op dag ${k.ronde}?` : 'Wie was de eerste burgemeester?', k.burg, allen));
    if (k.raven) erbij(() => { const x = kies(Object.keys(k.raven)); return getal(`raaf${k.ronde}${x}`, `Hoeveel raven zaten er na nacht ${k.ronde} op het dak van ${naam(x)}?`, k.raven[x], 4); });
    if (k.nacht) {
      const doden = k.nacht, dood = doden.map((d) => d.id);
      erbij(() => namen(`nacht${k.ronde}`, `Wie ging eruit na nacht ${k.ronde}?`, dood.length ? kies(dood) : '-', [...anderen.filter((x) => !dood.includes(x) && !valk(k.ronde).includes(x)), ...(dood.length ? ['-'] : [])]));
      if (allen.length > 5) erbij(() => getal(`hoeveel${k.ronde}`, `Hoeveel mensen werden er gevonden na nacht ${k.ronde}?`, doden.length, 4));
      const d = doden.length && kies(doden);
      if (d) erbij(() => maak(`waar${d.id}`, `Waar werd ${naam(d.id)} gevonden?`, plek(d.plek), [...allen, 'toren'].filter((x) => x !== d.plek).map(plek)));
    }
  });
  for (const p of s.opties.toonRol ? s.spelers.filter((q) => !q.leeft) : []) oud.push(() => maak('was' + p.id, `Wat was de rol van ${p.naam}?`, ROLES[p.rol].naam, ['wolf', 'dorpeling', ...SPECIALS].map((r) => ROLES[r].naam)));

  // Liefst iets wat al gebeurd is, en nooit twee keer dezelfde vraag als het anders kan.
  const gehad = ik.gehad || []; let v = null;
  for (let i = 0; i < 40; i++) {
    const p = spel.rng(), n = (oud.length && p < 0.75 ? kies(oud) : p > 0.93 || (!oud.length && p < 0.12) ? begin : deuren)();
    if (n) { v = n; if (!gehad.includes(n.sleutel)) break; }
  }
  return v;
}
