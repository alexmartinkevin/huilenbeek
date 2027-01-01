// Vaste bakens in en rond het dorp: kerk, molen, sterrentoren, kruidenhut, brug, poort en kampvuur.
import * as THREE from 'three';
import { Bouwer, VERF, verf, BOUWVERF, BLOK, maakRng, lerp, klem, gloedSprite, glad } from './util.js';
import { hoogte, beekZ, PAD_X, TOREN, MOLEN, KERK, HUT, maakLinde } from './land.js';

const HOUT = '#4a3226', STEEN = '#8f8a80';
const op = (g, p, draai = 0) => { g.position.set(p.x, hoogte(p.x, p.z) - 0.15, p.z); g.rotation.y = draai; return g; };
function lichtMat() { const m = verf({ licht: 1 }); return m; }

function steenring(b, rng, r1, r2, y0, y1, kleur, n = 15, rh = 0.55) {
  const rijen = Math.round((y1 - y0) / rh);
  for (let j = 0; j < rijen; j++) {
    const t = j / rijen, r = lerp(r1, r2, t), w = (2 * Math.PI * r) / n;
    for (let i = 0; i < n; i++) { const a = ((i + (j % 2) / 2) / n) * 6.2832; b.doos(w * 0.97, rh * 0.96, 0.42, kleur, { p: [Math.sin(a) * r, y0 + (j + 0.5) * rh, Math.cos(a) * r], r: [0, a, 0], vh: 0.3, v: 0.03, k: (x, y) => 0.7 + 0.3 * glad(0, 2, y) }); }
  }
}
function boograam(b, l, x, y, z, w, h, r, kleur = '#ffb455', g = 1.4) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * 0.6); s.quadraticCurveTo(w / 2, h, 0, h * 1.08); s.quadraticCurveTo(-w / 2, h, -w / 2, h * 0.6);
  const m = new THREE.Matrix4().makeRotationY(r).setPosition(x, y, z);
  const s2 = s.clone(); const rand = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 5 });
  b.voeg(rand, '#e4dac3', { m: m.clone().multiply(new THREE.Matrix4().makeScale(1.3, 1.16, 1)).multiply(new THREE.Matrix4().makeTranslation(0, -0.06 * h, -0.04)) });
  l.voeg(new THREE.ShapeGeometry(s2, 5), kleur, { m: m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.13)), g, v: 0.06 });
  b.voeg(new THREE.BoxGeometry(0.06, h, 0.05), '#2a2322', { m: m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h / 2, 0.14)) });
  [0.3, 0.6].forEach((q) => b.voeg(new THREE.BoxGeometry(w, 0.05, 0.05), '#2a2322', { m: m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h * q, 0.14)) }));
}
function leien(b, rng, r, h, y, kleur, n = 8, rijen = 9, spits = 0.02) {
  for (let j = 0; j < rijen; j++) {
    const t = j / rijen, a = lerp(r, spits, t), c = lerp(r, spits, (j + 1.25) / rijen);
    b.voeg(new THREE.CylinderGeometry(Math.max(c, 0.01), a, (h / rijen) * 1.2, n, 1), kleur, { p: [0, y + (j + 0.55) * (h / rijen), 0], r: [0, Math.PI / n, 0], v: 0.09, vh: 0.18 });
  }
}

export function maakKerk() {
  const rng = maakRng(21), g = new THREE.Group(), b = new Bouwer(rng), l = new Bouwer(rng);
  const muur = '#a99a86';
  b.doos(5.6, 5, 9.5, muur, { g: BLOK, p: [2.2, 2.5, -4], n: [4, 5, 6], k: (x, y) => 0.65 + 0.35 * glad(0, 2.5, y) });
  // schip met zadeldak
  for (const k of [-1, 1]) for (let r = 0; r < 9; r++) for (let s = 0; s < 18; s++) { const t = (r + 0.5) / 9; b.doos(0.62, 0.14, 0.55, new THREE.Color('#4d566b').multiplyScalar(0.8 + rng() * 0.4), { p: [2.2 + k * 3.15 * (1 - t), 4.75 + 3.9 * t, -8.95 + s * 0.57], r: [0, 0, -k * 0.82] }); }
  const gv = new THREE.Shape([[-2.8, 0], [2.8, 0], [0, 3.5]].map((q) => new THREE.Vector2(...q)));
  b.voeg(new THREE.ExtrudeGeometry(gv, { depth: 0.2, bevelEnabled: false }), muur, { g: BLOK, p: [2.2, 5, 0.6] });
  for (let i = 0; i < 4; i++) { const z = -7.6 + i * 2.3; b.doos(0.5, 4.2, 0.6, '#8f8272', { p: [5.2, 2.1, z + 1.15], n: [1, 3, 1] }); boograam(b, l, 5.03, 1.7, z, 0.75, 2, Math.PI / 2); boograam(b, l, -0.63, 1.7, z, 0.75, 2, -Math.PI / 2); }
  boograam(b, l, 3, 2.1, 0.78, 1, 2.3, 0);
  // toren
  b.doos(3.4, 10.5, 3.4, muur, { g: BLOK, p: [-1.6, 5.25, 0.6], n: [3, 9, 3], k: (x, y) => 0.62 + 0.38 * glad(0, 4, y) });
  for (const x of [-3.2, 0]) for (const z of [-1, 2.2]) for (let y = 0.3; y < 10.4; y += 0.6) b.doos(0.62, 0.5, 0.62, '#c2b397', { p: [x, y, z], vh: 0.25 });
  [3.8, 8.05, 10.5].forEach((y) => b.doos(3.95, 0.28, 3.95, '#c9bb9f', { p: [-1.6, y, 0.6] }));
  boograam(b, l, -1.6, 4.25, 2.33, 0.75, 0.95, 0); boograam(b, l, -1.6, 8.4, 2.33, 1.0, 1.25, 0, '#3a2c28', 0); boograam(b, l, 0.12, 8.4, 0.6, 1.0, 1.25, Math.PI / 2, '#3a2c28', 0); boograam(b, l, -3.32, 8.4, 0.6, 1.0, 1.25, -Math.PI / 2, '#3a2c28', 0);
  const bs = new Bouwer(rng); leien(bs, rng, 2.75, 7.2, 10.6, '#4b5870', 4, 11);
  bs.vervorm((v) => { const t = klem((v.y - 10.6) / 7.2), k = 1 - 0.32 * Math.sin(t * Math.PI); v.x *= k; v.z *= k; });
  bs.vervorm((v) => { v.x -= 1.6; v.z += 0.6; }); g.add(bs.mesh());
  b.balk([-1.6, 17.6, 0.6], [-1.6, 19.2, 0.6], 0.09, '#d5a640', { g: 0.1 }); b.voeg(new THREE.ConeGeometry(0.28, 0.9, 4), '#d5a640', { p: [-1.35, 19, 0.6], r: [0, 0, -1.57], s: [1, 1, 0.3], g: 0.1 }); b.bol(0.17, '#d5a640', { p: [-1.6, 17.9, 0.6] });
  // deur
  b.doos(1.5, 2.3, 0.2, '#5a3926', { p: [-1.6, 1.15, 2.35] }); b.voeg(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 12, 1, false, 0, Math.PI), '#5a3926', { p: [-1.6, 2.3, 2.35], r: [Math.PI / 2, Math.PI / 2, 0] });
  // wijzerplaat
  l.voeg(new THREE.CylinderGeometry(0.84, 0.84, 0.1, 32), '#ffe0a0', { p: [-1.6, 6.78, 2.36], r: [Math.PI / 2, 0, 0], g: 0.75, v: 0 });
  b.voeg(new THREE.TorusGeometry(0.87, 0.09, 6, 32), '#3b3230', { p: [-1.6, 6.78, 2.4] });
  const wijzer = (len, dik) => { const w = new Bouwer(rng); w.doos(dik, len, 0.05, '#2a2020', { p: [0, len / 2 - 0.1, 0] }); const m = w.mesh(); m.position.set(-1.6, 6.78, 2.46); g.add(m); return m; };
  const uur = wijzer(0.52, 0.11), min = wijzer(0.77, 0.07);
  const klok = new THREE.Group(), kb = new Bouwer(rng);
  kb.voeg(new THREE.LatheGeometry([[0.05, 0], [0.3, -0.05], [0.36, -0.5], [0.55, -0.85], [0.5, -0.88]].map((q) => new THREE.Vector2(...q)), 12), '#c08f3c'); kb.bol(0.12, '#6a4a22', { p: [0, -0.9, 0] }); klok.add(kb.mesh()); klok.position.set(-1.6, 9.7, 1.9); g.add(klok);
  const mat = lichtMat(); g.add(b.mesh(BOUWVERF), l.mesh(mat, { schaduw: false }));
  op(g, KERK, 0.12);
  return { groep: g, mat, klok, uur, min };
}

export function maakMolen() {
  const rng = maakRng(31), g = new THREE.Group(), b = new Bouwer(rng), l = new Bouwer(rng);
  steenring(b, rng, 2.75, 2.35, 0, 2.8, '#9a5a45', 16, 0.35); b.buis(2.2, 2.6, 2.8, '#6e4236', { p: [0, 1.4, 0], z: 16 });
  // omloop
  b.buis(3.7, 3.7, 0.16, '#6b4a34', { p: [0, 2.85, 0], z: 12 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, c = ((i + 1) / 12) * 6.283, x = Math.sin(a) * 3.55, z = Math.cos(a) * 3.55; b.balk([x, 2.9, z], [x, 3.75, z], 0.1, '#e4d9c2'); b.balk([x, 3.7, z], [Math.sin(c) * 3.55, 3.7, Math.cos(c) * 3.55], 0.08, '#e4d9c2'); b.balk([x, 2.8, z], [Math.sin(a) * 2.5, 1.5, Math.cos(a) * 2.5], 0.12, '#6b4a34'); }
  // achtkante romp van riet
  for (let j = 0; j < 9; j++) { const t = j / 9; b.voeg(new THREE.CylinderGeometry(lerp(2.25, 1.45, t + 0.11) , lerp(2.4, 1.6, t), 0.66, 8, 1), '#7d6a4c', { p: [0, 3.2 + j * 0.6, 0], v: 0.1, vh: 0.14 }); }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283 - Math.PI / 8; b.balk([Math.sin(a) * 2.4, 2.9, Math.cos(a) * 2.4], [Math.sin(a) * 1.5, 8.4, Math.cos(a) * 1.5], 0.16, '#e4d9c2'); }
  b.buis(1.85, 1.75, 0.3, '#e4d9c2', { p: [0, 8.45, 0], z: 12 });
  const kap = new Bouwer(rng); kap.voeg(new THREE.SphereGeometry(1.75, 12, 7, 0, 6.3, 0, 1.6), '#5c4b3c', { s: [1, 1.15, 1.25], p: [0, 8.55, 0], v: 0.1 }); g.add(kap.mesh());
  [[0, 4.6, 0], [1.571, 5.8, 0], [-1.571, 5.8, 0], [0, 6.6, 0]].forEach(([a, y]) => { const r = lerp(2.25, 1.5, (y - 3.2) / 5.4) * 0.95; boograam(b, l, Math.sin(a) * r, y - 0.4, Math.cos(a) * r, 0.5, 0.75, a); });
  b.doos(1.05, 1.8, 0.2, '#3f6a50', { p: [0, 1, 2.68] }); b.doos(1.3, 0.15, 0.3, '#e4d9c2', { p: [0, 1.95, 2.68] });
  // wieken
  const wiek = new THREE.Group(), w = new Bouwer(rng);
  w.buis(0.22, 0.28, 1.4, '#4a3428', { p: [0, 0, -0.5], r: [Math.PI / 2, 0, 0] }); w.bol(0.34, '#c8452f', { p: [0, 0, 0.25] });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Matrix4().makeRotationZ((i * Math.PI) / 2), z = (geo, kl, x, y, zz) => w.voeg(geo, kl, { m: m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, zz)), v: 0.04 });
    z(new THREE.BoxGeometry(0.2, 6.2, 0.16), '#e4d9c2', 0, 3.1, 0.1);
    for (let j = 0; j < 12; j++) z(new THREE.BoxGeometry(1.25, 0.06, 0.06), '#8a6a4a', 0.55, 1.2 + j * 0.42, 0.12);
    [0.4, 0.8, 1.15].forEach((x) => z(new THREE.BoxGeometry(0.06, 4.75, 0.05), '#8a6a4a', x, 3.55, 0.14));
    z(new THREE.BoxGeometry(1.0, 4.4, 0.03), '#d8c6a2', 0.6, 3.5, 0.2);
  }
  wiek.add(w.mesh()); wiek.position.set(0, 9.1, 2.6); g.add(wiek);
  const mat = lichtMat(); g.add(b.mesh(), l.mesh(mat, { schaduw: false })); op(g, MOLEN, 0.62);
  return { groep: g, mat, wiek };
}

export function maakToren() {
  const rng = maakRng(41), g = new THREE.Group(), b = new Bouwer(rng), l = new Bouwer(rng);
  steenring(b, rng, 2.15, 1.65, 0, 8.6, '#87889a', 13); b.buis(1.6, 2.1, 8.6, '#4c4c58', { p: [0, 4.3, 0], z: 13 });
  for (let i = 0; i < 40; i++) { const a = -0.5 + i * 0.24, r = lerp(2.3, 1.85, i / 40), y = 0.3 + i * 0.2; if (a > 8) break; b.doos(0.7, 0.14, 0.75, '#a5a3ae', { p: [Math.sin(a) * (r + 0.3), y, Math.cos(a) * (r + 0.3)], r: [0, a, 0], vh: 0.2 }); }
  b.buis(2.55, 1.9, 0.7, '#a5a3ae', { p: [0, 8.9, 0], z: 14 }); b.buis(2.7, 2.7, 0.16, '#bdb9bd', { p: [0, 9.32, 0], z: 14 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; b.balk([Math.sin(a) * 2.55, 9.3, Math.cos(a) * 2.55], [Math.sin(a) * 2.55, 10, Math.cos(a) * 2.55], 0.09, '#caa44c', { g: 0.05 }); const c = ((i + 1) / 14) * 6.283; b.balk([Math.sin(a) * 2.55, 10, Math.cos(a) * 2.55], [Math.sin(c) * 2.55, 10, Math.cos(c) * 2.55], 0.08, '#caa44c', { g: 0.05 }); }
  b.buis(1.75, 1.75, 1.1, '#6d6f86', { p: [0, 9.85, 0], z: 16 });
  [[0.5, 2.4], [-0.7, 4.7], [0.2, 6.6], [2, 5.5], [-1.9, 3]].forEach(([a, y]) => { const r = lerp(2.15, 1.65, y / 8.6) + 0.17; boograam(b, l, Math.sin(a) * r, y, Math.cos(a) * r, 0.5, 0.95, a, '#ffcf86', 1.2); });
  b.doos(0.95, 1.7, 0.3, '#3d4a86', { p: [0.7, 0.9, 2.15], r: [0, 0.3, 0] });
  // koepel in twee helften die openschuiven
  const helft = (k) => {
    const h = new THREE.Group(), q = new Bouwer(rng);
    q.voeg(new THREE.SphereGeometry(1.95, 9, 7, 0, Math.PI, 0, Math.PI / 2), '#3f6f7c', { v: 0.09 }); q.voeg(new THREE.SphereGeometry(1.86, 9, 6, 0, Math.PI, 0, Math.PI / 2), '#22304a', { s: [-1, 1, 1] });
    for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI; for (let j = 0; j < 5; j++) { const t1 = (j / 5) * 1.5, t2 = ((j + 1) / 5) * 1.5, P = (t) => [Math.cos(a) * -1.98 * Math.cos(t), 1.98 * Math.sin(t), 1.98 * Math.sin(a) * Math.cos(t)]; q.balk(P(t1), P(t2), 0.09, '#caa44c', { g: 0.05 }); } }
    h.add(q.mesh()); h.rotation.y = k > 0 ? 0 : Math.PI; const o = new THREE.Group(); o.add(h); return o;
  };
  const koepel = new THREE.Group(), k1 = helft(1), k2 = helft(-1); koepel.add(k1, k2); koepel.position.y = 10.4; g.add(koepel);
  const kijker = new THREE.Group(), t = new Bouwer(rng);
  t.buis(0.42, 0.34, 1.9, '#c79a45', { p: [0, 1, 0], z: 12, g: 0.06 }); t.buis(0.3, 0.24, 1.3, '#b58938', { p: [0, -0.4, 0], z: 12 }); t.buis(0.5, 0.5, 0.2, '#e8c471', { p: [0, 1.95, 0], z: 12, g: 0.1 }); t.buis(0.38, 0.38, 0.12, '#e8c471', { p: [0, 0.1, 0], z: 12 });
  t.voeg(new THREE.CircleGeometry(0.42, 14), '#bfe0ff', { p: [0, 2.06, 0], r: [-Math.PI / 2, 0, 0], g: 0.8 });
  const buis = new THREE.Group(); buis.add(t.mesh()); kijker.add(buis); kijker.position.y = 10.6; g.add(kijker);
  const mat = lichtMat(); g.add(b.mesh(), l.mesh(mat, { schaduw: false }));
  op(g, TOREN, -0.5);
  let open = 0, doel = 0;
  return { groep: g, mat, kijker, buis, zetOpen: (v) => (doel = v), tik(dt) { open += (doel - open) * Math.min(1, dt * 1.6); k1.rotation.x = open * 1.25; k2.rotation.x = -open * 1.25; buis.rotation.x = lerp(0, 0.75, open); kijker.position.y = 9.5 + open * 1.7; } };
}

export function maakHut() {
  const rng = maakRng(51), g = new THREE.Group(), b = new Bouwer(rng), l = new Bouwer(rng);
  // scheef houten hutje met puntdak
  for (let i = 0; i < 8; i++) for (let s = 0; s < 4; s++) { const a = (i / 8) * 6.283, m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(-0.66 + s * 0.44, 1.5, 1.85)); b.voeg(new THREE.BoxGeometry(0.42, 3, 0.14, 1, 3, 1), '#77563f', { m, vh: 0.4, k: (x, y) => 0.6 + 0.4 * glad(0, 1.5, y) }); }
  b.buis(1.8, 1.8, 3, '#3c2a22', { p: [0, 1.5, 0], z: 8 });
  const dak = new Bouwer(rng);
  for (let j = 0; j < 12; j++) { const t = j / 12, r = lerp(3.0, 0.12, Math.pow(t, 0.8)), n = Math.max(5, Math.round(r * 6)); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) / 2) / n) * 6.283; dak.doos(((2 * Math.PI * r) / n) * 1.02, 0.6, 0.12, new THREE.Color(rng() < 0.22 ? '#6b8a45' : '#5a4a62').multiplyScalar(0.75 + rng() * 0.5), { p: [Math.sin(a) * r, 2.85 + t * 4.3, Math.cos(a) * r], r: [-0.62, a, 0, 'YXZ'] }); } }
  const dg = dak; dg.vervorm((v) => { const t = klem((v.y - 2.8) / 4.6); v.x += t * t * 1.5; v.y -= t * t * t * 0.7; });
  b.vervorm((v) => { v.x += Math.sin(v.y * 0.6) * 0.14; });
  boograam(b, l, -0.75, 1.1, 1.85, 0.7, 1, -0.3, '#a5f07a', 1.5); boograam(b, l, 1.75, 1.2, 0.8, 0.6, 0.9, 1.15, '#a5f07a', 1.5); boograam(b, l, -1.9, 1.2, -0.3, 0.6, 0.9, -1.6, '#a5f07a', 1.5);
  b.doos(0.95, 1.8, 0.16, '#5b3a55', { p: [0.65, 0.95, 1.92], r: [0, 0.25, 0.03] });
  b.doos(0.5, 2.6, 0.5, STEEN, { p: [-1.1, 5.1, -0.6], r: [0, 0, 0.12], n: [1, 5, 1], v: 0.12 });
  // hangende kruiden
  for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.42, x = Math.sin(a) * 2.35, z = Math.cos(a) * 2.35; b.balk([x, 2.85, z], [x, 2.4, z], 0.03, '#3a2c22'); b.voeg(new THREE.ConeGeometry(0.13, 0.5, 5), ['#7f9a4a', '#a867a5', '#c9a04a'][i % 3], { p: [x, 2.2, z] }); }
  // ketel op het vuur
  const ketel = new THREE.Group(), k = new Bouwer(rng), kl = new Bouwer(rng);
  k.voeg(new THREE.SphereGeometry(0.85, 14, 9, 0, 6.3, 0.75, 2.2), '#33333d', { p: [0, 0.95, 0] }); k.voeg(new THREE.TorusGeometry(0.62, 0.1, 6, 16), '#45454f', { p: [0, 1.55, 0], r: [Math.PI / 2, 0, 0] });
  [0, 2.1, 4.2].forEach((a) => { k.balk([Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3], [0, 3, 0], 0.1, HOUT, { rond: true }); }); k.balk([0, 2.95, 0], [0, 1.9, 0], 0.04, '#222');
  for (let i = 0; i < 6; i++) k.balk([Math.sin(i) * 0.8, 0.06, Math.cos(i) * 0.8], [Math.sin(i) * 0.1, 0.25, Math.cos(i) * 0.1], 0.14, '#4a3020', { rond: true });
  for (let i = 0; i < 8; i++) k.bol(0.18, STEEN, { p: [Math.sin(i * 0.785) * 1.05, 0.08, Math.cos(i * 0.785) * 1.05] });
  kl.voeg(new THREE.CircleGeometry(0.6, 16), '#7dff6a', { p: [0, 1.54, 0], r: [-Math.PI / 2, 0, 0], g: 1.5, v: 0.1 }); for (let i = 0; i < 6; i++) kl.voeg(new THREE.ConeGeometry(0.16, 0.5, 5), '#ff8a30', { p: [Math.sin(i * 2) * 0.3, 0.3, Math.cos(i * 2) * 0.3], g: 1.6 });
  const kmat = lichtMat(); ketel.add(k.mesh(), kl.mesh(kmat, { schaduw: false })); ketel.position.set(-3.1, 0.1, 2.6); g.add(ketel);
  const gl = gloedSprite('#7dff6a', 7, 0.7); gl.position.set(-3.1, 1.8, 2.6); g.add(gl);
  const mat = lichtMat(); g.add(b.mesh(), dg.mesh(), l.mesh(mat, { schaduw: false })); op(g, HUT, -0.75);
  return { groep: g, mat, kmat, ketel, gloed: gl };
}

// Een houten boogbrug. Het dek loopt aan beide kanten vloeiend uit op het pad, dus nergens zit een gat.
export function maakBrug() {
  const rng = maakRng(61), g = new THREE.Group(), b = new Bouwer(rng), z0 = beekZ(PAD_X), H = 6.5, PLANK = '#9a6b42', BALK = '#6b4730', PAAL = '#573825';
  const rand = [-1, 1].map((k) => hoogte(PAD_X, z0 + k * H) + 0.05), dek = (z) => lerp(rand[0], rand[1], (z + H) / (2 * H)) + 1.3 * Math.cos((z / H) * Math.PI / 2) ** 2, helling = (z) => Math.atan((dek(z + 0.05) - dek(z - 0.05)) / 0.1);
  // losse planken dwars op de looprichting, elk net iets anders van kleur en lengte
  const n = 36, st = (2 * H) / n; for (let i = 0; i < n; i++) { const z = -H + (i + 0.5) * st; b.doos(3.3 + (rng() - 0.5) * 0.14, 0.13, st - 0.035, PLANK, { p: [(rng() - 0.5) * 0.05, dek(z) - 0.065, z], r: [-helling(z), (rng() - 0.5) * 0.02, 0], vh: 0.3, v: 0.12 }); }
  const lijn = (x, dy, van, tot, stuks, dik, kleur) => { for (let i = 0; i < stuks; i++) { const a = lerp(van, tot, i / stuks), c = lerp(van, tot, (i + 1) / stuks); b.balk([x, dek(a) + dy, a], [x, dek(c) + dy, c], dik, kleur); } };
  for (const x of [-1.4, 0, 1.4]) { lijn(x, -0.28, -H, H, 18, 0.3, BALK); lijn(x, -0.5, -5, 5, 14, 0.24, BALK); }
  // twee jukken in het water en een zware balk op elke oever
  for (const k of [-1, 1]) {
    const z = k * 1.9, y = dek(z) - 0.55; for (const x of [-1.4, 1.4]) b.balk([x * 1.12, -2.4, z], [x, y + 0.1, z], 0.3, PAAL, { rond: true, z: 8 }); b.balk([-1.75, y, z], [1.75, y, z], 0.28, PAAL); b.balk([-1.45, -1.3, z], [1.35, y - 0.1, z], 0.13, BALK); b.balk([1.45, -1.3, z], [-1.35, y - 0.1, z], 0.13, BALK);
    const o = k * 4.05, t = dek(o) - 0.14; b.doos(3.2, 1.6, 0.45, PAAL, { p: [0, t - 0.8, o], vh: 0.2 });
  }
  // leuning: palen, een dikke bovenregel en een dunne tussenregel
  for (const x of [-1.6, 1.6]) {
    for (let i = 0; i < 7; i++) { const z = lerp(-4.9, 4.9, i / 6), eind = i === 0 || i === 6; if (!eind) b.balk([x, dek(z) - 0.45, z], [x, dek(z) + 0.98, z], 0.17, PAAL); }
    lijn(x, 0.98, -4.9, 4.9, 16, 0.15, BALK); lijn(x, 0.52, -4.9, 4.9, 16, 0.09, BALK);
  }
  // op elke hoek een stevige paal met een lantaarn
  const lich = new Bouwer(rng), lampen = [];
  for (const x of [-1.6, 1.6]) for (const k of [-1, 1]) {
    const z = k * 4.9, y = dek(z); b.balk([x, y - 1.2, z], [x, y + 1.25, z], 0.32, PAAL); b.doos(0.44, 0.1, 0.44, BALK, { p: [x, y + 1.3, z] }); b.balk([x, y + 1.34, z], [x, y + 1.62, z], 0.08, '#26232a'); b.voeg(new THREE.ConeGeometry(0.28, 0.25, 6), '#26232a', { p: [x, y + 2.16, z] });
    lich.buis(0.17, 0.13, 0.42, '#ffbe5c', { p: [x, y + 1.82, z], z: 6, g: 1.35, v: 0 }); const s = gloedSprite('#ff9d40', 3.4); s.position.set(x, y + 1.82, z); g.add(s); lampen.push(s);
  }
  const mat = lichtMat(); g.add(b.mesh(), lich.mesh(mat, { schaduw: false }));
  g.position.set(PAD_X, 0, z0);
  return { groep: g, mat, lampen, hoogte: (z) => (Math.abs(z - z0) < H ? dek(z - z0) : -9) };
}

// De houten dorpspoort aan de overkant.
export function maakPoort() {
  const rng = maakRng(63), g = new THREE.Group(), b = new Bouwer(rng);
  for (const x of [-2.4, 2.4]) { b.balk([x, -0.3, 0], [x * 0.97, 4.3, 0], 0.48, HOUT, { rond: true, top: 0.19, z: 7 }); for (let i = 0; i < 9; i++) b.bol(0.26, STEEN, { p: [x + Math.sin(i * 0.7) * 0.42, 0.05, Math.cos(i * 0.7) * 0.42], vh: 0.3 }); }
  b.balk([-3.2, 4.15, 0], [3.2, 4.3, 0], 0.36, HOUT); b.balk([-1.9, 3.1, 0], [-2.35, 4.1, 0], 0.18, HOUT); b.balk([1.9, 4.2, 0], [2.35, 3.1, 0], 0.18, HOUT);
  for (const k of [-1, 1]) for (let i = 0; i < 13; i++) b.doos(0.52, 0.09, 0.85, '#7a4a38', { p: [-3.1 + i * 0.52, 4.78, k * 0.33], r: [k * 0.7, 0, 0], vh: 0.35 });
  g.add(b.mesh());
  // naambord
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  const teken = () => { x.fillStyle = '#5a3c29'; x.fillRect(0, 0, 512, 128); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(30,16,8,${0.08 + rng() * 0.12})`; x.fillRect(0, rng() * 128, 512, 1 + rng() * 3); } x.fillStyle = '#f3dfae'; x.font = '700 92px "Grenze Gotisch"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Huilenbeek', 256, 66); tex.needsUpdate = true; };
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; teken(); document.fonts?.load('700 92px "Grenze Gotisch"').then(teken).catch(() => {});
  for (const k of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.875), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.9 })); p.position.set(0, 3.45, k * 0.08); p.rotation.y = k > 0 ? 0 : Math.PI; g.add(p); }
  const pb = new Bouwer(rng); pb.doos(3.7, 1.0, 0.13, '#3d281c', { p: [0, 3.45, 0] }); [-1.3, 1.3].forEach((q) => pb.balk([q, 3.9, 0], [q, 4.2, 0], 0.05, '#222')); g.add(pb.mesh());
  const zz = beekZ(PAD_X) + 8.5; g.position.set(PAD_X + 0.6, hoogte(PAD_X + 0.6, zz) - 0.1, zz);
  return { groep: g };
}

// Het kampvuur: een ring van ronde stenen, gestapelde blokken, gloeiende kooltjes en getekende vlammen.
// Het kampvuur is iets kleiner dan het ooit getekend is; de vlammen en vonken gaan mee.
export const VUURMAAT = 0.76;
export function maakBron() {
  const g = new THREE.Group(), rng = maakRng(71), b = new Bouwer(rng);
  b.voeg(new THREE.CircleGeometry(1.75, 28), '#3a2a22', { p: [0, 0.11, 0], r: [-Math.PI / 2, 0, 0], v: 0.02 });
  for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283; b.bol(0.36 + (i % 3) * 0.035, ['#a9a39c', '#98928c', '#b7afa4'][i % 3], { p: [Math.sin(a) * 1.72, 0.2, Math.cos(a) * 1.72], d: 2, s: [1.08, 0.82, 0.9], r: [0, a, 0], v: 0.02, vh: 0.08 }); }
  const blok = (p, q, dk) => { b.balk(p, q, dk, '#7a4c30', { rond: true, z: 9, vh: 0.12, v: 0.03 }); const n = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...n); for (const [m, k] of [[p, -1], [q, 1]]) b.balk([m[0], m[1], m[2]], [m[0] + (n[0] / l) * 0.02 * k, m[1] + (n[1] / l) * 0.02 * k, m[2] + (n[2] / l) * 0.02 * k], dk * 0.86, '#e2b982', { rond: true, z: 9, v: 0 }); };
  for (const [a, y] of [[0.4, 0.28], [1.45, 0.5], [2.5, 0.72]]) { const s = Math.sin(a), c = Math.cos(a); for (const k of [-0.3, 0.3]) blok([s * 0.95 + c * k, y, c * 0.95 - s * k], [-s * 0.95 + c * k, y, -c * 0.95 - s * k], 0.25); }
  // halve boomstammen als bankjes, links en rechts van het vuur
  for (const a of [1.25, -1.25]) { const r = 4.1, x = Math.sin(a) * r, z = Math.cos(a) * r, s = Math.sin(a + 1.57), c = Math.cos(a + 1.57); blok([x - s * 1.25, 0.42, z - c * 1.25], [x + s * 1.25, 0.42, z + c * 1.25], 0.4); b.balk([x - s * 1.24, 0.58, z - c * 1.24], [x + s * 1.24, 0.58, z + c * 1.24], 0.06, '#c8996a', { dik2: 0.4, v: 0.02 }); for (const k of [-0.8, 0.8]) blok([x + s * k - Math.sin(a) * 0.24, 0.12, z + c * k - Math.cos(a) * 0.24], [x + s * k + Math.sin(a) * 0.24, 0.12, z + c * k + Math.cos(a) * 0.24], 0.3); }
  const gl = new Bouwer(rng); for (let i = 0; i < 46; i++) { const a = rng() * 6.28, r = Math.sqrt(rng()) * 1.25; gl.bol(0.09 + rng() * 0.09, i % 3 ? '#ff6a20' : '#ffb03c', { p: [Math.sin(a) * r, 0.16, Math.cos(a) * r], d: 1, g: 0.6 + rng() * 1.6 }); }
  // vlammen: twee vlakken die altijd naar de camera draaien
  const u = { t: { value: 0 }, k: { value: 1 } }, vm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 u; uniform float t; attribute float nr; varying float N; void main(){ u=uv; N=nr; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; varying float N; uniform float t,k; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float vl(vec2 p,float s,float o){ float w=(n(vec2(p.x*3.+o,p.y*2.6-t*2.6+o))-.5)*.5*p.y+(n(vec2(p.x*7.,p.y*5.-t*4.3+o))-.5)*.2*p.y; float x=abs(p.x+w)/s, y=p.y/s; float b=sqrt(max(0.,y))*1.5*(1.-smoothstep(.15,1.02,y))+.12*(1.-y); return smoothstep(.0,.05,b*.62-x); }
    void main(){ vec2 p=vec2((u.x-.5)*1.5,u.y*1.05); float z=.82+.18*k, a=vl(p,.98*z,N*9.), b=vl(p-vec2(0.,.0),.72*z,N*9.+3.), c=vl(p,.44*z,N*9.+7.); vec3 q=mix(vec3(1.,.36,.07),vec3(1.,.66,.13),b); q=mix(q,vec3(1.,.95,.66),c); q*=1.18; gl_FragColor=vec4(q,a*min(1.,k*1.6)*(.94-.25*u.y)); if(gl_FragColor.a<.01) discard; }` });
  const vlam = [0, 1].map((i) => { const q = new THREE.PlaneGeometry(2.5, 2.7); q.translate(0, 1.35, 0); q.setAttribute('nr', new THREE.BufferAttribute(new Float32Array(4).fill(i), 1)); const m = new THREE.Mesh(q, vm); m.position.set(i ? 0.3 : -0.12, 0.3, i ? -0.25 : 0.12); m.scale.set(i ? 0.72 : 1, i ? 0.8 : 1, 1); m.renderOrder = 4 - i; g.add(m); return m; });
  const mat = lichtMat(); g.add(b.mesh(), gl.mesh(mat, { schaduw: false })); g.position.y = 0.05; g.scale.setScalar(VUURMAAT);
  return { groep: g, mat, tik(t, k, cam) { u.t.value = t; u.k.value = k; vlam.forEach((m) => { m.visible = k > 0.04; m.rotation.y = Math.atan2(cam.x - m.position.x, cam.z - m.position.z); }); } };
}

export function maakLantaarn(rng) {
  const g = new THREE.Group(), b = new Bouwer(rng), l = new Bouwer(rng);
  b.buis(0.2, 0.28, 0.35, '#2b2a33', { p: [0, 0.17, 0] }); b.buis(0.07, 0.1, 2.9, '#2b2a33', { p: [0, 1.7, 0] }); b.bol(0.13, '#2b2a33', { p: [0, 1.4, 0] }); b.balk([0, 2.9, 0], [0.55, 3.15, 0], 0.07, '#2b2a33'); b.balk([0.55, 3.15, 0], [0.55, 2.98, 0], 0.05, '#2b2a33');
  b.voeg(new THREE.ConeGeometry(0.33, 0.28, 6), '#2b2a33', { p: [0.55, 2.9, 0] }); b.buis(0.16, 0.16, 0.06, '#2b2a33', { p: [0.55, 2.3, 0], z: 6 });
  l.buis(0.22, 0.15, 0.44, '#ffbe5c', { p: [0.55, 2.54, 0], z: 6, g: 1.35, v: 0 });
  const mat = lichtMat(), s = gloedSprite('#ff9d40', 4.2); s.position.set(0.55, 2.55, 0); g.add(b.mesh(), l.mesh(mat, { schaduw: false }), s);
  const plas = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: s.material.map, color: '#ff8c32', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.4 })); plas.position.set(0.55, 0.17, 0); g.add(plas);
  return { groep: g, mat, gloed: s, plas };
}

export { lichtMat, maakLinde };
