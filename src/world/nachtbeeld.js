// De nachtfilm op de telefoon: hetzelfde dorp als op de tv, staand in beeld, met een eigen camera per scène.
// Elke scène is een functie die iets klaarzet en een functie `(t, k)` teruggeeft die elk beeldje bijwerkt.
import { THREE, Wereld, PLEKKEN } from './wereld.js';
import { maakSpook, laadFiguur } from './pop.js';
import { maakKamer } from './kamer.js';
import { Bouwer, VERF, gloedSprite, glad, klem, lerp, maakRng } from './util.js';

// Alleen de eerste zwaait, anders wordt het zo druk.
const i0 = (l, q) => l.find((x) => x.pop.g.visible) === q;
const zij0 = (x) => (x > 0 ? 1 : -1), FILM = 5, V = (...a) => new THREE.Vector3(...a), zacht = (k) => k * k * (3 - 2 * k), PLEK = PLEKKEN[0];

// Een lantaarn die aan de hand van een poppetje hangt.
function maakLicht() {
  const g = new THREE.Group(), b = new Bouwer(maakRng(3)); b.balk([0, 0, 0], [0, -0.16, 0], 0.025, '#2b2a33'); b.voeg(new THREE.ConeGeometry(0.16, 0.14, 6), '#2b2a33', { p: [0, -0.2, 0] }); b.buis(0.105, 0.085, 0.23, '#ffc163', { p: [0, -0.38, 0], z: 6, g: 2.4 }); b.buis(0.12, 0.12, 0.04, '#2b2a33', { p: [0, -0.52, 0], z: 6 });
  const gl = gloedSprite('#ffb04a', 2, 0.5); gl.position.y = -0.38; g.add(b.mesh(VERF, { schaduw: false }), gl); g.position.set(0.39, 1.23, 0.45); return g;
}
function maakSlot() {
  const g = new THREE.Group(), b = new Bouwer(maakRng(4)); b.doos(0.42, 0.36, 0.14, '#d9a94a', { g: 0.35 }); b.voeg(new THREE.TorusGeometry(0.15, 0.04, 8, 18, Math.PI), '#c9ced8', { p: [0, 0.18, 0], g: 0.2 }); b.buis(0.05, 0.05, 0.16, '#2b2a33', { p: [0, 0.02, 0.01], r: [Math.PI / 2, 0, 0] }); b.doos(1.5, 0.14, 0.1, '#5f6577', { p: [0, 0.02, -0.12], g: 0.05 });
  const gl = gloedSprite('#ffcf6a', 1.5, 0.45); gl.position.z = 0.2; g.add(b.mesh(VERF, { schaduw: false }), gl); g.visible = false; return Object.assign(g, { gl });
}

export class Nachtbeeld {
  constructor() {
    this.canvas = document.createElement('canvas'); const w = (this.w = new Wereld(this.canvas, { kwaliteit: 0 })); w.staand = true; w.drift = 0.35; w.scherm.dicht = 0; w.kerk.groep.visible = true;
    w.renderer.setPixelRatio(1); this.k = maakKamer(); this.dorp = w.scene; this.pas = w.comp.passes[0]; this.spoken = new Map(); this.lampen = [0, 1, 2].map(maakLicht); this.slot = maakSlot(); this.dorp.add(this.slot);
    this.maan = w.lucht.u.maan.value; this.breed = 0; this.traag = 0; this.schaal = 1; this.wijs = []; this.wieg = V(0, 0, 0);
  }
  // Nieuwe bewoners krijgen één voor één een huis, met steeds een adempauze ertussen.
  async zetSpelers(l) {
    const w = this.w, weg = [...w.poppen.keys()].filter((id) => !l.some((p) => p.id === id)), nieuw = () => l.find((p) => !w.poppen.has(p.id)); l.forEach((p) => laadFiguur('pop-' + p.plek).catch(() => {})); if (weg.length) { this.opruimen(); w.zetSpelers(l.filter((p) => w.poppen.has(p.id)), true); }
    for (let p; (p = nieuw()); ) { const n = [...l.filter((q) => w.poppen.has(q.id)), p]; w.zetSpelers(n, true); const q = w.poppen.get(p.id), h = q.huis; q.deur = h.groep.worldToLocal(h.voor.clone()); await Promise.race([q.pop.klaar, new Promise((r) => setTimeout(r, 5000))]); await new Promise((r) => setTimeout(r, 30)); }
    // De eerste film mag niet haperen: laat de videokaart zijn werk vast voorbereiden.
    if (!this.warm && l.length) { this.warm = true; for (const q of [this.dorp, this.k.s]) await w.renderer.compileAsync?.(q, w.cam).catch(() => {}); }
  }
  pop(id) { return this.w.poppen.get(id); }
  // Een pop die in een kamer stond, gaat terug naar het dorp. Elk huis weer op zijn eigen plek.
  opruimen() {
    const w = this.w; w.allesBinnen(); this.lampen.forEach((l) => l.removeFromParent()); this.slot.visible = false; w.beeld.g.visible = false; w.extra.intensity = 0; w.schud = 0; w.tijdNu = 'nacht'; w.lucht.meng('nacht', 'nacht', 0); w.scherm.bloed = 0; w.kerk.groep.visible = w.toren.groep.visible = true;
    for (const q of w.poppen.values()) { w.scene.add(q.pop.g); q.pop.g.scale.setScalar(1); q.pop.g.rotation.set(0, 0, 0); q.pop.slaapt = false; q.pop.doe(null, w.t); const P = PLEKKEN[q.plek]; q.huis.groep.position.set(P.x, P.y - 0.1, P.z); q.huis.groep.rotation.y = P.draai; q.huis.groep.visible = true; q.huis.zetLicht(0.85, true); }
    for (const s of this.spoken.values()) s.g.visible = false; for (const f of w.wolven) { w.scene.add(f.g); f.g.visible = false; f.loop = 0; f.g.scale.setScalar(1.1); f.zetHuil(0); f.zetZit(0); }
    this.wijs = []; this.zs?.forEach((o) => (o.visible = false)); this.binnen = false; this.maan.set(-0.25, 0.142, -1).normalize();
  }
  // Zet het huis van iemand op de mooiste plek van het dorp, met de maan erboven. Geeft de plek van de deur.
  zetHuis(id, licht) {
    const w = this.w, q = this.pop(id) || [...w.poppen.values()][0], een = [...w.poppen.values()].find((x) => x.plek === 0), G = q.huis.groep, P = PLEKKEN[q.plek]; if (een && een !== q) { een.huis.groep.position.set(P.x, P.y - 0.1, P.z); een.huis.groep.rotation.y = P.draai; }
    G.position.set(0, PLEK.y - 0.1, PLEK.z); G.rotation.y = 0; q.huis.zetLicht(licht * 0.55, true); const d = q.deur, x = d.x, z = PLEK.z + d.z; this.maan.set(zij0(x) * -0.05, 0.47, -1).normalize(); return { q, x, z, zij: x > 0 ? 1 : -1 };
  }
  cam(p, l, f) { const c = this.w.camNu; c.p.set(...p); c.l.set(...l); c.f = f; }
  rijd(a, b, k, f) { const m = (x, y) => x.map((v, i) => lerp(v, y[i], k)); this.cam(m(a[0], b[0]), m(a[1], b[1]), lerp(f[0], f[1] ?? f[0], k)); }
  // Zet een pop op een punt van een pad, afhankelijk van de tijd. Loopt of staat hij, dan beweegt hij daarnaar.
  ga(q, c, k, om) { const u = klem(k), p = c.getPointAt(u), d = c.getTangentAt(klem(u, 0.001, 0.999)), g = (q.pop || q).g; g.visible = true; g.position.set(p.x, this.binnen ? 0 : this.w.grond(p.x, p.z), p.z); q.loop = k > 0 && k < 1 ? 1 : 0; g.rotation.y = Math.atan2(d.x, d.z) + (om || 0); }
  pad(...p) { return new THREE.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z)), false, 'centripetal'); }
  geef(q, i = 0) { this.lampen[i].position.set((q.pop.schouder || 0.2) * 1.12 + 0.155, 1.23, 0.45); q.pop.lijf.add(this.lampen[i]); q.pop.doe('wijs', this.w.t); }
  spook(p) { let s = this.spoken.get(p.id); if (!s) { s = maakSpook(p.kleur, p.plek); this.dorp.add(s.g); this.spoken.set(p.id, s); } s.g.visible = true; (this.binnen ? this.k.s : this.dorp).add(s.g); return s; }
  naarBinnen(o) { this.binnen = true; this.k.zet(o); }

  begin(s, o) { this.opruimen(); this.s = s; this.o = o; this.mij = this.pop(o.ik.id); this.w.zetLampen(0.7); this.w.lampen = 0.7; this.w.vuurdoel = this.w.vuurkracht = 0.16; this.w.wind = 1; this.tik = this['b_' + s.beeld](s) || (() => {}); this.pas.scene = this.binnen ? this.k.s : this.dorp; if (!this.binnen) for (let i = 0; i < 12; i++) this.w.stap(0.08); }
  maat() {
    const c = this.canvas, b = c.clientWidth, h = c.clientHeight; if (!b || !h) return; const H = Math.min(1180, h * Math.min(2, devicePixelRatio || 1)) * this.schaal; if (this.breed === b && this.hoog === h && this.nuH === H) return; this.breed = b; this.hoog = h; this.nuH = H; this.w.maat(Math.round((b / h) * H), Math.round(H));
  }
  stap(dt, t, einde) {
    this.maat(); const w = this.w, u = w.nab.uniforms; this.na = einde ? (this.na || 0) + dt : 0; t += this.na; this.t = t; this.tik(t, klem(t / FILM));
    // Kan de telefoon het niet bijhouden, dan wordt het beeld iets grover in plaats van schokkerig.
    if (dt > 0.045) { if (++this.traag > 14 && this.schaal > 0.55) { this.schaal *= 0.82; this.traag = 0; } } else this.traag = Math.max(0, this.traag - 1);
    w.scherm.dicht = einde ? 0 : 1 - glad(0, 0.42, t);
    for (let r = dt; r > 0; r -= 0.05) w.stap(Math.min(r, 0.05)); if (this.binnen) { this.k.tik(dt, w.t); w.renderer.toneMappingExposure = 1.12; w.lucht.u && this.rand(); }
    u.scherp.value = this.scherpte ?? 0.3; w.teken();
  }
  rand() { this.w.scene.fog && (this.w.nab.uniforms.straal.value = 0); }
  // Waar de namen in beeld horen, in schermpunten.
  namen(t) { return this.wijs.filter((n) => t > n.t).map((n) => { const v = (n.g || this.pop(n.id).pop.g).getWorldPosition(V()); v.y += n.h; v.project(this.w.cam); return { id: n.id, wolf: n.wolf, rol: n.rol, a: glad(n.t, n.t + 0.4, t), x: (v.x * 0.5 + 0.5) * this.breed, y: (-v.y * 0.5 + 0.5) * this.hoog }; }); }

  // ---------- buiten ----------
  // Je eigen deur rammelt, maar gaat niet open.
  b_opslot(s) {
    const { q, x, z, zij } = this.zetHuis(s.huis, 1); this.slot.visible = true; this.slot.position.set(x, PLEK.y + 1.25, z - 1.35);
    return (t, k) => { const r = (t > 0.8 && t < 1.7) || (t > 2.2 && t < 3); this.slot.rotation.z = r ? Math.sin(t * 40) * 0.1 : 0; this.slot.gl.material.opacity = 0.6 + 0.35 * Math.sin(t * 3); q.huis.deur.rotation.y = r ? -0.05 * Math.abs(Math.sin(t * 21)) : 0; if (r) this.w.schud = 0.025; this.rijd([[x - zij * 2, 1.7, z + 7], [x, 3, z - 2]], [[x - zij * 1, 1.6, z + 4.2], [x, 1.9, z - 2]], zacht(k), [50, 46]); };
  }
  // Een deur die niet opengaat. Alleen het huis en het slot, verder is er niemand.
  b_dicht(s) {
    const { x, z, zij } = this.zetHuis(s.huis, 0.3); this.slot.visible = true; this.slot.position.set(x, PLEK.y + 1.25, z - 1.35); this.w.extra.color.set('#ffcf8a'); this.w.extra.position.set(x + zij * 0.8, PLEK.y + 2.4, z + 1.2);
    return (t, k) => { this.w.extra.intensity = 5; this.slot.gl.material.opacity = 0.6 + 0.3 * Math.sin(t * 2.4); this.rijd([[x - zij * 1.4, 2.1, z + 10.6], [x + zij * 0.3, 3, z - 2]], [[x - zij * 0.8, 1.9, z + 7], [x + zij * 0.1, 1.95, z - 2]], zacht(k), [50, 48]); };
  }
  // Je blijft als geest op het kerkhof hangen en zweeft naar de maan.
  b_maan(s) {
    const { q, x, z, zij } = this.zetHuis(s.huis, 0), sp = this.spook(this.o.ik); this.maan.set(zij * -0.1, 0.5, -1).normalize(); q.huis.zetLicht(0.05, true);
    const pad = new THREE.CatmullRomCurve3([V(x - 2.6, 3, z + 3), V(x - 1.4, 4.8, z + 2.8), V(x + 0.2, 6.6, z + 2.4), V(x + 1.6, 8.6, z + 1)]);
    return (t, k) => { const p = pad.getPointAt(klem(k) * 0.62); sp.g.position.copy(p); sp.g.rotation.y = 0.5 + Math.sin(t) * 0.3; sp.tik(t, 0); sp.zet(1, p.y, 1); this.rijd([[x - zij * 1.8, 2.2, z + 10], [x, 3.4, z - 2]], [[x - zij * 1.2, 4.4, z + 11.4], [x, 7.2, z - 4]], zacht(k), [52]); };
  }
  // De sterren vormen een oog en daarvoor staat degene die je opzocht, met de rol erbij.
  b_sterren(s) {
    const w = this.w, B = w.beeld, q = this.pop(s.wie), g = q.pop.g, e = w.extra; B.g.visible = true; B.g.position.set(0, 58, -120); B.g.scale.setScalar(5); this.maan.set(0.6, 0.3, -1).normalize(); g.visible = true; q.loop = 0; this.wijs = [{ id: q.id, rol: s.rol, h: 2.35 * 2, t: 1.2 }]; e.color.set('#cfe0ff');
    return (t, k) => { B.zet(klem(t / 1.8) * 1.05); g.scale.setScalar(2); g.position.set(0, 11.6, -14); g.rotation.y = Math.sin(t * 0.8) * 0.25; q.pop.blik = 0; e.position.set(-2.5, 16, -6); e.intensity = 70; this.rijd([[0, 12.6, -1], [0, 14.2, -14]], [[0, 12.8, -3.2], [0, 14.4, -14]], zacht(k), [52, 48]); };
  }

  // ---------- binnen ----------
  // Je kijkt een kamer in. Wie er is, staat er echt, met naam. Is er een wolf, dan ziet iedereen die er is
  // precies hetzelfde beeld. Wie thuis slaapt staat er zelf bij, wie verstopt zit niet.
  b_kijk(s) {
    const T = s.huis === 'toren', h = this.pop(s.huis), w = this.w; this.naarBinnen({ kleur: T ? '#4a5fae' : h?.kleur, vuur: s.donker ? 0.12 : 1, lamp: s.geest ? 0.7 : s.wolven ? 0.55 : 0.8, toren: T, rood: s.wolven ? 0.6 : 0 });
    const L = s.bij.map((id) => this.pop(id)).filter(Boolean), n = L.length, rij = n > 3 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n], vol = n > 3, schuif = s.wolf ? 0.55 : s.geest && n > 2 ? -0.4 : -0.1, vermomd = [];
    L.forEach((q, i) => {
      const r = i < rij[0] ? 0 : 1, m = rij[r], j = r ? i - rij[0] : i, st = m > 3 ? 0.95 : m > 2 ? 1.12 : 1.3, x = (j - (m - 1) / 2) * st + schuif, z = vol ? (r ? 0.8 : -1.5) : -0.5 - Math.abs(j - (m - 1) / 2) * 0.5;
      // Een geest ziet de wolf zoals die echt is, met de naam van de speler erboven.
      const echt = s.ontmaskerd?.includes(q.id) ? w.wolven[5 - vermomd.length] : null, g = echt ? echt.g : q.pop.g; this.k.s.add(g); g.visible = true; g.position.set(x, 0, z); g.rotation.y = -x * 0.12; q.loop = 0;
      if (echt) { g.scale.setScalar(0.66); g.rotation.y += 0.45; echt.loop = 0; vermomd.push(echt); } q.echt = g;
    });
    this.wijs = L.map((q, i) => ({ id: q.id, g: q.echt, h: vol && i >= rij[0] ? 0.62 : s.ontmaskerd?.includes(q.id) ? 1.75 : 2.35, t: 0.9 + i * (1.1 / Math.max(3, n)), wolf: s.ontmaskerd?.includes(q.id) }));
    const W = (s.wolven ? w.wolven.slice(0, s.wolven) : []).map((f, i, l) => { this.k.s.add(f.g); f.g.visible = true; f.g.scale.setScalar(0.62); return { f, x: l.length === 1 ? -1.05 : [-1.2, 1.15, 0.05][i], z: [2.9, 2.6, 4.3][i] }; });
    const f = s.wolf && w.wolven[0], wp = this.pad([-4.2, 3.2], [-2.6, 2.1], [vol ? -1.75 : n > 2 ? -1.65 : -1.35, 1.0]); if (f) { this.k.s.add(f.g); f.g.scale.setScalar(0.72); }
    const sp = s.geest && this.spook(this.o.ik), ik = s.bezoek && this.mij; if (ik) { this.k.s.add(ik.pop.g); this.geef(ik); } const c = this.pad([1.2, 7], [0.95, 3.6]);
    return (t, k) => {
      if (ik) { this.ga(ik, c, t / 1.3); ik.pop.g.rotation.y = Math.PI + 0.25; const p = ik.pop.g.position; this.k.voor.position.set(p.x - 0.5, 1.5, p.z - 1); }
      if (sp) { sp.g.position.set(lerp(2.4, 1.05, glad(0, 1.4, t)), 0.05 + Math.sin(t * 2) * 0.1, 3.2); sp.g.rotation.y = Math.PI + 0.35; sp.tik(t, 0); sp.zet(0.85, 0.3, 1); this.k.voor.position.set(-0.6, 2, 3); }
      W.forEach(({ f, x, z }, i) => { const u = klem((t - i * 0.15) / 1.4); f.loop = u < 1 ? 1 : 0; f.g.position.set(x, 0, lerp(z + 3, z, zacht(u))); f.g.rotation.y = Math.PI + x * 0.45; });
      if (f) { const u = klem((t - 0.4) / 1.7), p = wp.getPointAt(u), d = wp.getTangentAt(klem(u, 0.01, 0.99)); f.g.visible = true; f.loop = u > 0 && u < 1 ? 1 : 0; f.g.position.set(p.x, 0, p.z); f.g.rotation.y = lerp(Math.atan2(d.x, d.z), 0.5, glad(0.8, 1, u)); }
      const bang = (s.wolven && t > 1.1) || (f && t > 1.5);
      for (const q of L) { if (bang && !q.bang) { q.pop.doe('schrik', w.t); q.bang = 1; } if (t < 1) q.bang = q.groet = 0; if (!s.wolven && !f && !s.geest && t > 1.5 && !q.groet && q !== this.mij) { q.groet = 1; if (i0(L, q)) q.pop.doe('zwaai', w.t); } q.pop.blik = Math.sin(w.t * 0.7 + q.plek) * 0.25; }
      const h2 = vol ? 0.9 : 0, v2 = vol ? 0.6 : 0; this.rijd([[-0.35, 2.5 + h2, 8.2 + v2], [0, 1.75 - v2 * 0.4, -1]], [[-0.15, 2.45 + h2, 6.9 + v2], [0, 1.6 - v2 * 0.4, -1]], zacht(k), [51]);
    };
  }
  // Je ligt in bed. De deken gaat rustig op en neer en het haardvuur dooft.
  b_bed(s) { return this.slaap(s, 1); }
  b_droom(s) { return this.slaap(s, 0); }
  slaap(s, vuur) {
    const q = this.mij, h = this.pop(s.met) || q, b = this.k.bed; this.naarBinnen({ kleur: (this.pop(s.huis) || q).kleur, vuur: vuur ? 0.8 : 0.18, lamp: 0 }); const g = q.pop.g; this.k.s.add(g); g.visible = true; q.loop = 0; if (h !== q) { this.k.s.add(h.pop.g); h.pop.g.visible = true; }
    const lig = (p, dx) => { p.g.scale.setScalar(0.92); p.g.rotation.set(-Math.PI / 2 + 0.16, 0, 0); p.g.position.set(b.x + dx, 0.74, b.z + 1.42); p.blik = 0; p.slaapt = true; };
    return (t, k) => { lig(q.pop, h !== q ? 0.3 : 0); if (h !== q) lig(h.pop, -0.3); if (vuur && t > 1.6) this.k.dim(0.2); this.zzz(t); if (vuur) this.rijd([[-1.5, 2.7, 4.8], [1.15, 1.0, -2]], [[-0.7, 2.5, 3.0], [1.75, 0.85, -2]], zacht(k), [54, 52]); else this.rijd([[0.3, 2.9, 0.9], [2.2, 0.75, -2.7]], [[-0.1, 3.1, 1.9], [1.9, 1.1, -2.8]], zacht(k), [56]); };
  }
  zzz(t) {
    this.zs ||= [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '700 52px Lees, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#e6edff'; x.fillText('z', 32, 46); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); this.k.s.add(s); return s; });
    const b = this.k.bed; this.zs.forEach((s, i) => { const u = (t * 0.33 + i / 3) % 1; s.visible = t >= 0; s.position.set(b.x - 0.2 - u * 0.5 + Math.sin(u * 7) * 0.12, 1.45 + u * 1.5, b.z + 0.2); s.scale.setScalar(0.16 + u * 0.26); s.material.opacity = Math.sin(u * Math.PI) * 0.85; });
  }
}
