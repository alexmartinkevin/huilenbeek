import { ROLES } from './roles.js';
// De nacht zoals jij hem zag, op je eigen telefoon. Altijd één beeld van gelijke lengte, zonder geluid en
// ongeveer even licht, zodat een buur er niets aan ziet. De beelden komen uit het echte 3D-dorp.
export const DUUR = 6;
// Wie je beschermde of wat je op slot deed, weet je zelf al. Dat staat alleen in je notities, niet onder het beeld.
const STIL = ['licht', 'slot'];

// Maakt van de notities van één nacht precies één beeld. `huis` is het id van een bewoner, of 'toren'.
export function scene({ notities: N, ik, geest, roedel = 1 }) {
  const heb = (k) => N.find((n) => n.k === k), mij = ik.id, erbij = heb('erbij'), leeg = heb('leeg'), weg = heb('weg'), langs = heb('langs'), wolf = !!heb('wolfin'), jacht = heb('jacht');
  if (geest) return erbij || leeg ? { beeld: 'kijk', huis: erbij?.plek ?? leeg.wie, bij: erbij?.wie || [], ontmaskerd: heb('ontmaskerd')?.wie || [], geest: true, donker: !erbij } : { beeld: 'maan', huis: mij };
  if (jacht) return jacht.hoe === 'slot' ? { beeld: 'dicht', huis: jacht.plek } : { beeld: 'kijk', huis: jacht.plek, bij: jacht.er || [], wolven: Math.min(3, jacht.jagers ?? roedel), donker: jacht.hoe === 'leeg' };
  if (heb('ster')) return { beeld: 'sterren', wie: heb('ster').wie, rol: heb('ster').rol };
  // Op bezoek: je staat er zelf bij, net als thuis.
  if (erbij || leeg || (weg && wolf)) return { beeld: 'kijk', huis: erbij?.plek ?? (leeg || weg).wie, bij: [mij, ...(erbij?.wie || [])], wolf, donker: !erbij };
  // Thuis komt er iemand binnen: dan sta je er zelf bij, behalve als je verstopt zit.
  const samen = heb('samen'), apart = heb('apart'), basis = samen?.plek ?? apart?.wie ?? mij, verstopt = !!heb('wakker');
  if (langs || wolf || verstopt) return { beeld: 'kijk', huis: langs?.plek ?? basis, bij: [...(verstopt ? [] : [mij]), ...(samen ? [samen.wie] : []), ...(langs?.wie || [])], wolf, donker: verstopt && !langs };
  if (heb('opslot')) return { beeld: 'opslot', huis: mij };
  if (heb('dicht')) return { beeld: 'dicht', huis: heb('dicht').wie };
  return { beeld: 'kijk', huis: basis, bij: [mij, ...(samen ? [samen.wie] : [])] };
}

const maak = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x) e.textContent = x; return e; };
let toneel, laadt;
// Bouwt het dorp op de telefoon alvast op, in kleine stapjes, zodat elke film meteen kan beginnen.
export function warm(spelers) {
  laadt ||= import('./world/nachtbeeld.js').then((m) => (toneel = globalThis.toneel = new m.Nachtbeeld())).catch(() => null);
  return laadt.then((t) => t?.zetSpelers(spelers));
}

export class Nachtfilm {
  constructor(o) { this.o = o; this.t = 0; this.klaar = false; this.S = scene(o); this.regels = maak('div', 'regels'); this.gezet = 0; }
  begin() {
    const v = maak('div', 'blad film'), n = maak('div', 'namen'); if (this.klaar) { this.t = 0; this.klaar = false; this.alles = true; }
    v.append(n, this.regels); this.v = v; this.namen = n; this.nu = -1; let vorig = performance.now();
    warm(this.o.spelers).then(() => { if (this.v === v && toneel) v.prepend(toneel.canvas); });
    const lus = (nu) => { this.af = requestAnimationFrame(lus); const dt = Math.min(0.25, Math.max(0, (nu - vorig) / 1000)); vorig = nu; this.beeld(dt); };
    this.af = requestAnimationFrame(lus); return v;
  }
  stop() { cancelAnimationFrame(this.af); this.v = null; }
  // De film loopt op de klok, niet op het aantal beeldjes: zo duurt hij op elke telefoon even lang.
  beeld(dt) {
    this.t = Math.min(DUUR, this.t + dt); if (this.t >= DUUR) this.klaar = true;
    if (this.t > 0.9 && !this.gezet) { this.gezet = 1; this.regels.replaceChildren(...this.o.notities.filter((r) => !STIL.includes(r.k)).map((r) => [this.o.zin(r)]).concat(this.o.eerst.map((t) => [t, 'sterk'])).map(([t, k]) => maak('p', k, t))); }
    if (!toneel || !this.v?.contains(toneel.canvas)) return;
    if (this.nu < 0) { this.nu = 0; toneel.begin(this.S, this.o); this.namen.replaceChildren(); }
    toneel.stap(dt, this.t, this.klaar); this.zetNamen(this.t);
  }
  // Naamkaartjes boven de mensen die je zag.
  zetNamen(t) {
    const l = toneel.namen(t); while (this.namen.children.length < l.length) this.namen.append(maak('b'));
    [...this.namen.children].slice(l.length).forEach((e) => (e.style.opacity = 0));
    l.forEach((q, i) => { const e = this.namen.children[i], p = this.o.speler(q.id); const nm = q.id === this.o.ik.id && !q.wolf ? 'Jij' : q.rol ? `${p.naam}, ${ROLES[q.rol].naam.toLowerCase()}` : p.naam; if (e.textContent !== nm) { e.textContent = nm; e.classList.toggle('wolf', !!q.wolf || q.rol === 'wolf'); e.style.setProperty('--k', p.kleur); } e.style.opacity = q.a; e.style.transform = `translate(-50%,-100%) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; });
  }
}
