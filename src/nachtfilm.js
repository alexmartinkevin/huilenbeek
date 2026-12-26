// De nacht zoals jij hem zag, op je eigen telefoon. Altijd drie scènes van gelijke
// lengte, zonder geluid en met even lichte platen, zodat een buur er niets aan ziet.
import PLEK from './platen.json';

const B = 640, H = 760, DUUR = 4.4, WISSEL = 0.5;
const klem = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), glad = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); }, meng = (a, b, t) => a + (b - a) * t;
// Hoe groot elke losse figuur in zijn plaatje staat: hoogte in meters en waar de voeten zijn.
const MAAT = { fig: [2.8, 0.971], schim: [2.6, 0.954], wolfje: [2.9, 0.914], uil: [1.9, 0.9], flesjes: [0.95, 0.9], kaars: [0.85, 0.88] };
const voorraad = new Map();
function plaatje(naam) { let i = voorraad.get(naam); if (!i) { i = new Image(); i.decoding = 'async'; i.src = naam.startsWith('pop-') ? `img/${naam}.webp` : `img/nacht/${naam}.webp`; voorraad.set(naam, i); } return i; }

// Maakt van de notities van één nacht precies drie scènes.
export function scenes({ notities: N, ster, ik, speler }) {
  const heb = (k) => N.find((n) => n.k === k), alle = (...k) => N.filter((n) => k.includes(n.k)), fig = (id) => 'fig' + (speler(id)?.plek ?? 0), huis = (id, donker) => 'huis' + (speler(id)?.plek ?? 0) + (donker ? 'd' : ''), mij = 'fig' + ik.plek, drie = (n) => n.wie.map((id) => speler(id)).filter(Boolean), S = [];
  const thuis = heb('thuis'), plek = heb('plek'), langs = heb('bezoek'), licht = heb('licht'), gast = alle('klop', 'gemist');
  // 1. de nacht begint
  S.push(thuis ? { plaat: 'straat', raam: mij, regels: [thuis] } : { plaat: 'huis' + ik.plek, wie: [{ f: mij, van: [0.45, 1], naar: [1.12, 2], t: [0.8, 4.6], lamp: 1 }], regels: [] });
  // 2. waar je was
  if (plek) S.push({ plaat: plek.plek, wie: [{ f: mij, van: [-0.25, 0], naar: [0, 0], t: [0.2, 2], lamp: 1 }, ...alle('samen').slice(0, 3).map((n, i) => ({ f: fig(n.wie), van: [1.25, 2], naar: [0, 2 - (i % 2)], schuif: i > 1 ? 0.14 : 0, t: [0.7 + i * 0.35, 2.6 + i * 0.3], lamp: 1 }))], regels: [plek, ...alle('samen', 'alleen')] });
  else if (langs || licht) {
    const n = langs || licht, id = n.wie || ik.id, dicht = !!heb('dicht');
    S.push({ plaat: huis(id, dicht), wie: [{ f: mij, van: [-0.25, 0], naar: [0, 0], t: [0.2, 1.8], lamp: 1 }, heb('open') && { f: fig(id), van: [0, 1], naar: [0, 1], op: 2.5, links: 1 }].filter(Boolean), klop: langs ? 1.9 : 0, praat: heb('stemmen') ? 2.6 : 0, spul: [heb('flesjes') && ['flesjes', 0.62, 2.7], (heb('vet') || (licht && !langs)) && ['kaars', -0.5, licht ? 2 : 2.7]].filter(Boolean), regels: [n, ...alle('open', 'dicht', 'stemmen', 'flesjes', 'vet')] });
  } else S.push({ plaat: 'straat', raam: mij, wie: gast.slice(0, 2).map((n, i) => ({ f: fig(n.wie), van: [i ? 1.2 : -0.2, 1], naar: [0, 1], schuif: i ? 0.16 : -0.06, groot: 1.7, t: [0.4 + i * 0.7, 2.6 + i * 0.6], lamp: 1, links: i })), klop: gast.length ? 2.7 : 0, regels: gast });
  // 3. het belangrijkste wat je nog meemaakte
  const jacht = heb('jacht'), schim = heb('schim'), tip = heb('tip') || heb('smoes'), weg = heb('onderweg'), rest = gast.filter(() => !thuis);
  if (jacht) S.push({ plaat: huis(jacht.wie, jacht.hoe !== 'licht'), wie: [{ f: 'schim', van: [-0.25, 0], naar: [0, 1], t: [0.3, 3], sluip: 1 }], spul: jacht.hoe === 'licht' ? [['kaars', -0.5, 0]] : [], regels: [jacht, ...alle('betrapt')] });
  else if (schim) S.push({ plaat: huis(schim.bij, true), wie: [{ f: 'schim', van: [0.42, 1], naar: [1.3, 2], t: [0.7, 3.2], sluip: 1 }], koppen: drie(schim), regels: [schim] });
  else if (ster) S.push({ plaat: 'hemel', oog: 1, koppen: [speler(ster.wie)].filter(Boolean), regels: [] });
  else if (tip) S.push({ plaat: 'hemel', uil: 1, koppen: drie(tip), regels: [tip] });
  else if (weg) S.push({ plaat: 'straat', wie: [{ f: fig(weg.wie), van: [-0.25, 1], naar: [1.25, 1], groot: 1.5, t: [0.5, 4], lamp: 1 }], regels: [weg] });
  else if (rest.length) S.push({ plaat: 'huis' + ik.plek + 'd', wie: rest.slice(0, 2).map((n, i) => ({ f: fig(n.wie), van: [i ? 1.25 : -0.25, i ? 2 : 0], naar: [0, i ? 2 : 0], t: [0.3 + i * 0.5, 2 + i * 0.5], lamp: 1 })), klop: 2.2, regels: rest });
  else S.push(thuis ? { plaat: 'hemel', raam: mij, regels: [] } : { plaat: 'huis' + ik.plek, wie: [{ f: mij, van: [1.2, 2], naar: [0, 1], t: [0.3, 3.4], lamp: 1 }], spul: heb('eigenvet') ? [['kaars', -0.5, 0]] : [], regels: alle('eigenvet') });
  return S;
}

export class Nachtfilm {
  constructor(o) {
    this.o = o; this.t = 0; this.klaar = false; this.S = scenes(o); const c = (this.c = document.createElement('canvas')); c.width = B; c.height = H; this.x = c.getContext('2d');
    // Alles vast laden, zodat elke telefoon meteen kan beginnen.
    for (const s of this.S) { plaatje(s.plaat); if (s.raam) { plaatje('raam'); plaatje(s.raam); } (s.wie || []).forEach((w) => plaatje(w.f)); (s.spul || []).forEach((q) => plaatje(q[0])); (s.koppen || []).forEach((p) => plaatje('pop-' + p.plek)); if (s.uil) plaatje('uil'); }
    this.regels = document.createElement('div'); this.regels.className = 'regels'; this.gezet = 0;
  }
  begin() {
    const v = document.createElement('div'); v.className = 'blad film'; v.append(this.c, this.regels); if (this.klaar) { this.t = 0; this.klaar = false; this.alles = true; }
    let vorig = performance.now(); const lus = (nu) => { this.af = requestAnimationFrame(lus); this.t = Math.min(DUUR * 3 + 0.01, this.t + Math.min(0.1, (nu - vorig) / 1000)); vorig = nu; this.teken(); }; this.af = requestAnimationFrame(lus); this.teken(); return v;
  }
  stop() { cancelAnimationFrame(this.af); }
  schrijf(n) {
    if (this.alles || n <= this.gezet) return; const p = (t) => { const e = document.createElement('p'); e.textContent = t; this.regels.append(e); };
    for (; this.gezet < n; this.gezet++) { if (this.gezet < 3) this.S[this.gezet].regels.forEach((r) => p(this.o.zin(r))); else { const al = new Set(this.S.flatMap((s) => s.regels)); this.o.notities.filter((r) => !al.has(r)).forEach((r) => p(this.o.zin(r))); this.o.eerst.forEach((t) => { p(t); this.regels.lastChild.className = 'sterk'; }); } }
  }
  gloed(x, y, r, kleur, a) { const c = this.x, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, kleur); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  // Zet een figuur neer op zijn voeten, met hopje, spiegeling en schaduw.
  zet(f, x, y, h, { hop = 0, kantel = 0, links = false, a = 1, lamp = 0, knijp = 0 } = {}) {
    const im = plaatje(f); if (!im.complete || !im.naturalWidth) return; const [m, v] = MAAT[f.replace(/\d+$/, '')], hh = (h * m) / 2.3, bb = (hh * im.naturalWidth) / im.naturalHeight, c = this.x;
    c.save(); c.globalAlpha = a * 0.38; c.fillStyle = '#050818'; c.beginPath(); c.ellipse(x, y + 1, h * 0.27 * (1 - hop * 0.5), h * 0.06, 0, 0, 7); c.fill(); c.restore();
    if (lamp) this.gloed(x + (links ? -1 : 1) * h * 0.24, y - h * 0.34 - hop * h * 0.13, h * 0.95, 'rgba(255,170,80,1)', 0.34 * a * (0.93 + 0.07 * Math.sin(this.t * 11)));
    c.save(); c.globalAlpha = a; c.translate(x, y - hop * h * 0.13); c.rotate(kantel); c.scale((links ? -1 : 1) * (1 - knijp * 0.05), 1 + knijp * 0.06); c.drawImage(im, -bb / 2, -hh * v, bb, hh); c.restore();
    if (lamp) { const lx = x + (links ? -1 : 1) * h * 0.25, ly = y - h * 0.27 - hop * h * 0.13; c.save(); c.globalAlpha = a; c.fillStyle = '#1d1b26'; c.fillRect(lx - h * 0.034, ly - h * 0.075, h * 0.068, h * 0.02); c.fillRect(lx - h * 0.028, ly + h * 0.045, h * 0.056, h * 0.014); c.fillStyle = '#ffd890'; c.fillRect(lx - h * 0.025, ly - h * 0.055, h * 0.05, h * 0.1); c.restore(); this.gloed(lx, ly, h * 0.2, 'rgba(255,200,120,1)', 0.6 * a); }
  }
  // Een plek is [x, i]: x = 0 betekent 'op standplaats i', anders is x een deel van de beeldbreedte op die diepte.
  plekVan([x, i], s, schuif = 0) { const p = PLEK[s.plaat][i]; return [(x || p[0]) + schuif, p[1], p[2]]; }
  teken() {
    const c = this.x, i = Math.min(2, Math.floor(this.t / DUUR)), s = this.S[i], t = this.t - i * DUUR, T = this.t, einde = this.t >= DUUR * 3; if (einde) { this.klaar = true; }
    this.schrijf(einde || this.t > DUUR * 3 - 0.9 ? 4 : i + (t > 1.6 ? 1 : 0));
    c.fillStyle = '#0b1233'; c.fillRect(0, 0, B, H); const pl = plaatje(s.plaat); c.save();
    // rustige camerabeweging: iets naar voren en opzij
    const k = t / DUUR, z = 1.05 + 0.07 * (i % 2 ? 1 - k : k), ox = (i % 2 ? 1 : -1) * (k - 0.5) * 16; c.translate(B / 2 + ox, H * 0.62); c.scale(z, z); c.translate(-B / 2, -H * 0.62);
    if (pl.complete && pl.naturalWidth) c.drawImage(pl, 0, 0, B, H);
    // sterren flonkeren en vuurvliegjes zweven
    for (let j = 0; j < 12; j++) { const a = Math.max(0, Math.sin(T * (1.1 + j * 0.13) + j * 2.1)); this.gloed(((j * 211) % 640), 20 + ((j * 97) % 190), 5 + (j % 3) * 2, 'rgba(210,225,255,1)', a * 0.7); }
    for (let j = 0; j < 9; j++) this.gloed(((j * 173) % 620) + Math.sin(T * 0.7 + j) * 26, H * 0.66 + ((j * 61) % 190) + Math.sin(T * 1.1 + j * 2) * 14, 11, 'rgba(225,240,110,1)', Math.max(0, Math.sin(T * 1.6 + j * 1.9)) * 0.55);
    if (s.oog) this.sterrenoog(t); if (s.praat && t > s.praat) for (const q of [0, 1]) this.wolkje(B * (0.36 + q * 0.2), H * (0.42 - q * 0.04), Math.sin((t - s.praat) * 3 + q * 2.6) * 0.5 + 0.5, q);
    for (const [f, dx, op] of s.spul || []) { const p = PLEK[s.plaat][1], a = glad(op, op + 0.5, t), x = p[0] * B + dx * p[2] * H, y = p[1] * H + 10; if (a) { this.gloed(x, y - 22, 80, f === 'kaars' ? 'rgba(255,180,90,1)' : 'rgba(170,130,255,1)', 0.45 * a * (0.9 + 0.1 * Math.sin(T * 9))); this.zet(f, x, y, p[2] * H * (f === 'kaars' ? 1.05 : 0.95), { a }); } }
    for (const w of [...(s.wie || [])].sort((a, b) => PLEK[s.plaat][a.naar[1]][1] - PLEK[s.plaat][b.naar[1]][1])) this.figuur(w, s, t);
    if (s.klop && t > s.klop && t < s.klop + 1.5) { const p = PLEK[s.plaat][1], u = ((t - s.klop) * 2.6) % 1; c.save(); c.strokeStyle = '#ffe6b0'; c.lineWidth = 4; c.lineCap = 'round'; c.globalAlpha = 1 - u; for (const q of [-0.6, 0, 0.6]) { const x = s.raam ? B * 0.5 : p[0] * B, y = s.raam ? H * 0.4 : p[1] * H - p[2] * H * 0.75, r = 16 + u * 20; c.beginPath(); c.moveTo(x + Math.sin(q) * r, y - Math.cos(q) * r); c.lineTo(x + Math.sin(q) * (r + 13), y - Math.cos(q) * (r + 13)); c.stroke(); } c.restore(); }
    // mist drijft voorbij
    c.save(); for (let j = 0; j < 5; j++) { const x = ((j * 190 + T * (9 + j * 3)) % 900) - 130, y = H * (0.72 + (j % 3) * 0.09), g = c.createRadialGradient(0, 0, 0, 0, 0, 150); g.addColorStop(0, 'rgba(150,165,225,.17)'); g.addColorStop(1, 'rgba(150,165,225,0)'); c.save(); c.translate(x, y); c.scale(1.5, 0.3); c.fillStyle = g; c.fillRect(-150, -150, 300, 300); c.restore(); } c.restore(); c.restore();
    if (s.raam) this.binnen(s, T);
    if (s.uil) { const a = glad(0.3, 1.1, t); this.zet('uil', B * 0.5, H * 0.5 + (1 - a) * -60, 330, { a, kantel: Math.sin(T * 1.3) * 0.03, knijp: Math.sin(T * 2) * 0.4 }); }
    if (s.koppen) this.koppen(s.koppen, t);
    // dezelfde ronde overgang als op de tv
    const d = Math.max(t < WISSEL ? 1 - t / WISSEL : 0, i < 2 && t > DUUR - WISSEL ? (t - DUUR + WISSEL) / WISSEL : 0), e = d * d * (3 - 2 * d); if (e > 0.001) { const R = meng(620, -170, e), g = c.createRadialGradient(B / 2, H / 2, Math.max(0, R), B / 2, H / 2, Math.max(1, R + 170)); g.addColorStop(0, R < 0 ? `rgba(11,18,51,${klem(-R / 170)})` : 'rgba(11,18,51,0)'); g.addColorStop(1, 'rgba(11,18,51,1)'); c.fillStyle = g; c.fillRect(0, 0, B, H); }
  }
  figuur(w, s, t) {
    const [t0, t1] = w.t || [0, 0], a = this.plekVan(w.van, s), b = this.plekVan(w.naar, s, w.schuif || 0), k = w.t ? klem((t - t0) / (t1 - t0)) : 1, u = k * k * (3 - 2 * k) * 0.35 + k * 0.65, loopt = k > 0 && k < 1, x = meng(a[0], b[0], u) * B, y = meng(a[1], b[1], u) * H, h = meng(a[2], b[2], u) * H * (w.groot || 1), p = t * (w.sluip ? 6.5 : 8.5), op = w.op != null ? glad(w.op, w.op + 0.35, t) : 1; if (!op || (w.t && t < t0 && !(a[0] < -0.1 || a[0] > 1.1) && w.f === 'schim')) return;
    const hop = loopt ? Math.pow(Math.abs(Math.sin(p)), 0.85) * (w.sluip ? 0.35 : 1) : w.op != null && t < w.op + 0.7 ? Math.sin(klem((t - w.op) / 0.7) * Math.PI) * 0.8 : 0, links = w.links ?? b[0] < a[0];
    this.zet(w.f, x, y, h, { hop, kantel: loopt ? Math.sin(p) * 0.06 : Math.sin(t * 1.6 + x) * 0.012, knijp: loopt ? hop : Math.sin(t * 2.1 + x) * 0.25, links: !!links, a: op, lamp: w.lamp });
  }
  // Binnen achter het raam: het kozijn, een flakkerend kaarsje en jij die naar buiten kijkt.
  binnen(s, T) {
    const c = this.x, r = plaatje('raam'); if (r.complete && r.naturalWidth) c.drawImage(r, 0, 0, B, H); this.gloed(B * 0.763, H * 0.705, 170, 'rgba(255,170,80,1)', 0.42 + Math.sin(T * 9) * 0.04 + Math.sin(T * 23) * 0.02); this.zet(s.raam, B * 0.24, H * 1.03, 330, { knijp: Math.sin(T * 1.8) * 0.3, kantel: Math.sin(T * 0.8) * 0.02 });
  }
  wolkje(x, y, a, q) { const c = this.x; c.save(); c.globalAlpha = 0.35 + a * 0.6; c.fillStyle = '#f8ebcb'; c.beginPath(); c.roundRect(x - 38, y - 24, 76, 44, 18); c.fill(); c.beginPath(); c.moveTo(x - 8 + q * 16, y + 18); c.lineTo(x + 8 + q * 16, y + 18); c.lineTo(x + (q ? 16 : -4), y + 34); c.fill(); c.fillStyle = '#3a2a44'; for (const j of [-1, 0, 1]) { c.beginPath(); c.arc(x + j * 18, y - 2 - Math.max(0, Math.sin(this.t * 7 - j)) * 5, 5, 0, 7); c.fill(); } c.restore(); }
  sterrenoog(t) {
    const c = this.x, P = [[-6, 0], [-3.6, 2.2], [0, 3.1], [3.6, 2.2], [6, 0], [3.4, -1.9], [0, -2.6], [-3.4, -1.9], [-6, 0]], k = glad(0.4, 2.4, t) * 8, X = (p) => [B / 2 + p[0] * 33, H * 0.27 - p[1] * 33]; c.save(); c.strokeStyle = 'rgba(190,215,255,.85)'; c.lineWidth = 3; c.beginPath(); for (let j = 0; j < 8 && j < k; j++) { const a = X(P[j]), b = X(P[j + 1]), f = klem(k - j); c.moveTo(...a); c.lineTo(meng(a[0], b[0], f), meng(a[1], b[1], f)); } c.stroke(); c.restore(); P.slice(0, 8).forEach((p, j) => j <= k && this.gloed(...X(p), 22, 'rgba(220,235,255,1)', 0.95)); this.gloed(B / 2, H * 0.27, 90, 'rgba(160,195,255,1)', 0.45 * glad(2, 3, t));
  }
  koppen(l, t) {
    const c = this.x, n = l.length, st = 176; l.forEach((p, j) => { const a = glad(1.3 + j * 0.25, 1.8 + j * 0.25, t); if (!a) return; const x = B / 2 + (j - (n - 1) / 2) * st, y = H * 0.855 + (1 - a) * 40, r = 62, im = plaatje('pop-' + p.plek); c.save(); c.globalAlpha = a; c.beginPath(); c.arc(x, y - 10, r + 6, 0, 7); c.fillStyle = '#f4e4bf'; c.fill(); c.beginPath(); c.arc(x, y - 10, r, 0, 7); c.save(); c.clip(); if (im.complete && im.naturalWidth) c.drawImage(im, x - r, y - 10 - r, r * 2, r * 2); c.restore(); c.font = '700 27px Lees, sans-serif'; c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = '#0b1233'; c.strokeText(p.naam, x, y + 84); c.fillStyle = '#f8ebcb'; c.fillText(p.naam, x, y + 84); c.restore(); });
  }
}
