// De nacht zoals jij hem zag, op je eigen telefoon. Altijd drie scènes van gelijke lengte, zonder geluid
// en ongeveer even licht, zodat een buur er niets aan ziet. De beelden komen uit het echte 3D-dorp.
export const DUUR = 3.8;

// Maakt van de notities van één nacht precies drie scènes. `huis` is het id van een bewoner, of 'toren'.
export function scenes({ notities: N, ik, geest, roedel = 1 }) {
  const heb = (k) => N.find((n) => n.k === k), alle = (...k) => N.filter((n) => k.includes(n.k)), mij = ik.id, S = [];
  // Waar je sliep, en of je geliefde naast je lag.
  const stel = heb('samen'), thuis = heb('thuis'), met = stel?.wie, basis = stel?.plek || (thuis?.nest ? thuis.wie : mij), saam = alle('samen', 'apart'), ster = heb('ster');
  const op = heb('bezoek'), jacht = heb('jacht'), dicht = heb('dicht'), erbij = heb('erbij'), wakker = heb('wakker'), licht = heb('licht'), aanval = heb('beschermd') || heb('gespaard'), rest = alle('schild', 'kras', 'alibi', 'eigenfles', 'sleutel');
  const onrust = heb('schild') || heb('kras') || heb('sleutel') || aanval;
  if (geest) {
    const z = heb('zweef'), begin = { beeld: 'graf', regels: alle('hof') };
    if (!z) return [begin, { beeld: 'zweef', regels: [] }, { beeld: 'maan', geest: true, regels: [] }];
    return [begin, { beeld: 'zweef', huis: z.wie, regels: [z] }, { beeld: 'kijk', huis: z.wie, bij: erbij?.wie || [], ontmaskerd: heb('ontmaskerd')?.wie || [], geest: true, donker: !erbij, regels: alle('weg', 'erbij', 'leeg', 'ontmaskerd') }];
  }
  if (wakker) {
    const gast = heb('langs')?.wie || [];
    return [{ beeld: 'verstop', huis: mij, regels: [wakker] }, { beeld: 'aankomst', huis: mij, wie: gast, donker: true, onrust: !!heb('wolfin'), regels: [] }, { beeld: 'gluur', huis: mij, bij: gast, wolf: !!heb('wolfin'), regels: alle('langs', 'wolfin', 'stil', 'schild', 'sleutel', 'eigenfles') }];
  }
  if (heb('opslot') && !licht && !heb('slot')) return [{ beeld: 'opslot', huis: mij, regels: [heb('opslot')] }, { beeld: 'bed', huis: mij, met, regels: saam }, { beeld: 'maan', huis: mij, regels: [...rest, ...alle('beschermd')] }];
  // Beschermen en op slot doen gaan altijd door. Daarna slaap je zelf.
  if (licht || heb('slot')) {
    const n = licht || heb('slot');
    return [{ beeld: 'vertrek', huis: mij, lamp: true, regels: [] }, licht ? { beeld: 'aankomst', huis: n.wie, wie: [mij], licht: true, regels: [n] } : { beeld: 'slotdoen', huis: n.zelf ? mij : n.wie, regels: [n] }, { beeld: 'droom', huis: basis, met, onrust: !!onrust, regels: [...alle('opslot', 'dicht'), ...saam, ...alle('beschermd', 'gespaard'), ...rest] }];
  }
  // 1. de nacht begint
  S.push(thuis ? { beeld: 'bed', huis: basis, met, regels: [...saam, thuis] } : { beeld: 'vertrek', huis: mij, lamp: !jacht, regels: [] });
  // 2. waar je heen ging, 3. wat je daar zag
  if (jacht) S.push({ beeld: 'roedel', n: roedel, regels: [] }, jacht.hoe !== 'slot' ? { beeld: 'kijk', huis: jacht.plek, bij: jacht.er || jacht.raak || [], wolven: Math.min(3, roedel), donker: jacht.hoe === 'leeg', regels: [jacht] } : { beeld: 'afgeweerd', huis: jacht.plek, hoe: 'slot', n: roedel, regels: [jacht] });
  else if (heb('toren')) S.push({ beeld: 'sterrenkamer', huis: 'toren', regels: alle('toren') }, { beeld: 'sterren', wie: ster?.wie, regels: [...alle('ster', 'beschermd'), ...rest] });
  else if (dicht) S.push({ beeld: 'aankomst', huis: dicht.wie, wie: [mij], slot: true, regels: [dicht] }, { beeld: 'terug', regels: [...rest, ...alle('beschermd')] });
  else if (op) {
    const donker = !!heb('weg');
    S.push({ beeld: 'aankomst', huis: op.wie, wie: [mij], donker, regels: [op, ...alle('weg')] }, { beeld: 'kijk', huis: op.wie, bij: erbij?.wie || [], donker, schrik: !!aanval, regels: [...alle('erbij', 'leeg', 'beschermd'), ...rest] });
  } else S.push({ beeld: 'maan', huis: basis, onrust: !!onrust, regels: [] }, { beeld: 'droom', huis: basis, met, onrust: !!onrust, regels: [...alle('beschermd', 'gespaard'), ...rest] });
  return S;
}

const maak = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x) e.textContent = x; return e; };
let toneel, laadt;
// Bouwt het dorp op de telefoon alvast op, in kleine stapjes, zodat elke film meteen kan beginnen.
export function warm(spelers) {
  laadt ||= import('./world/nachtbeeld.js').then((m) => (toneel = globalThis.toneel = new m.Nachtbeeld())).catch(() => null);
  return laadt.then((t) => t?.zetSpelers(spelers));
}

export class Nachtfilm {
  constructor(o) { this.o = o; this.t = 0; this.klaar = false; this.S = scenes(o); this.regels = maak('div', 'regels'); this.gezet = 0; }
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
    this.t = Math.min(DUUR * 3, this.t + dt); const i = Math.min(2, Math.floor(this.t / DUUR)), t = this.t - i * DUUR, einde = this.t >= DUUR * 3; if (einde) this.klaar = true;
    this.schrijf(einde || this.t > DUUR * 3 - 0.9 ? 4 : i + (t > 1.2 ? 1 : 0));
    if (!toneel || !this.v?.contains(toneel.canvas)) return;
    if (this.nu !== i) { this.nu = i; toneel.begin(this.S[i], this.o, t); this.namen.replaceChildren(); }
    toneel.stap(dt, t, i, einde); this.zetNamen(t);
  }
  // Naamkaartjes boven de mensen die je zag.
  zetNamen(t) {
    const l = toneel.namen(t); while (this.namen.children.length < l.length) this.namen.append(maak('b'));
    [...this.namen.children].slice(l.length).forEach((e) => (e.style.opacity = 0));
    l.forEach((q, i) => { const e = this.namen.children[i], p = this.o.speler(q.id); const nm = q.wolf ? `${p.naam}, weerwolf` : p.naam; if (e.textContent !== nm) { e.textContent = nm; e.classList.toggle('wolf', !!q.wolf); e.style.setProperty('--k', p.kleur); } e.style.opacity = q.a; e.style.transform = `translate(-50%,-100%) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; });
  }
  // Elke scène heeft zijn eigen zinnen. Heeft een scène er geen, dan blijven de vorige staan.
  schrijf(n) {
    if (n === this.gezet) return; const oud = this.gezet; this.gezet = n; const l = n > 0 && n < 4 ? this.S[n - 1].regels.map((r) => [this.o.zin(r)]) : [];
    if (n === 4) { const al = new Set(this.S.flatMap((s) => s.regels)), N = this.o.notities; l.push(...(this.S[2].regels.length ? this.S[2].regels : this.S.flatMap((s) => s.regels)).map((r) => [this.o.zin(r)]), ...N.filter((r) => !al.has(r)).map((r) => [this.o.zin(r)]), ...this.o.eerst.map((t) => [t, 'sterk'])); }
    if (!l.length && n > oud) return; const er = [...this.regels.children].map((e) => e.textContent); if (l.length === er.length && l.every((q, i) => q[0] === er[i])) return;
    this.regels.replaceChildren(...l.map(([t, k]) => { const e = maak('p', k, t); if (er.includes(t)) e.style.animation = 'none'; return e; }));
  }
}
