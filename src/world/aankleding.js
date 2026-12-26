// Alles wat een dorp bewoond maakt: kraampjes, hekken, moestuinen, schapen, een bootje, een uil.
import * as THREE from 'three';
import { Bouwer, VERF, maakRng, lerp, gloedSprite } from './util.js';
import { hoogte, beekZ } from './land.js';

export const AANKLEED_PLEK = [{ x: -13.5, z: 9.2, r: 2.6 }, { x: 14, z: 10, r: 2.6 }, { x: 20, z: 4, r: 3 }, { x: -20.5, z: 15.5, r: 2.5 }, { x: 22, z: 13, r: 4 }, { x: -20, z: -1, r: 2 }];
const HOUT = '#6b4a34', DONKER = '#4a3226';

function kraam(rng, k1, waar) {
  const b = new Bouwer(rng);
  for (const x of [-1.5, 1.5]) for (const z of [-0.8, 0.8]) b.balk([x, 0, z], [x, z > 0 ? 2.3 : 2.75, z], 0.12, DONKER);
  b.doos(3.2, 0.12, 1.5, HOUT, { p: [0, 1.0, 0.1] }); b.doos(3.1, 0.75, 0.08, '#87603f', { p: [0, 0.6, 0.82] });
  for (let i = 0; i < 10; i++) { const x = -1.62 + (i + 0.5) * 0.324, kl = i % 2 ? '#f1e4c8' : k1; b.doos(0.324, 0.06, 2.3, kl, { p: [x, 2.62, 0.05], r: [0.24, 0, 0] }); b.voeg(new THREE.CylinderGeometry(0.162, 0.162, 0.05, 8, 1, false, 0, Math.PI), kl, { p: [x, 2.33, 1.17], r: [Math.PI / 2, Math.PI / 2, 0] }); }
  for (let c = 0; c < 4; c++) { const x = -1.15 + c * 0.77; b.doos(0.66, 0.2, 0.8, '#8a6342', { p: [x, 1.17, 0.2] }); for (let i = 0; i < 12; i++) b.bol(0.1 + rng() * 0.04, waar[c % waar.length], { p: [x + (rng() - 0.5) * 0.5, 1.3 + rng() * 0.08, 0.2 + (rng() - 0.5) * 0.6], d: 1, vh: 0.25 }); }
  return b.mesh();
}
export function pompoen(b, x, y, z, r, rng) {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; b.voeg(new THREE.SphereGeometry(r * 0.55, 7, 6), '#e07a26', { p: [x + Math.sin(a) * r * 0.55, y + r * 0.7, z + Math.cos(a) * r * 0.55], s: [0.85, 1.25, 0.85], vh: 0.15 }); } b.buis(r * 0.08, r * 0.14, r * 0.5, '#6d7a3a', { p: [x, y + r * 1.5, z], r: [0.2, 0, 0.2], z: 5 });
}
export function maakAankleding() {
  const g = new THREE.Group(), rng = maakRng(404), bew = [];
  const zet = (m, x, z, d = 0, dy = 0) => { m.position.set(x, hoogte(x, z) + dy, z); m.rotation.y = d; g.add(m); return m; };
  zet(kraam(rng, '#c8483a', ['#d8432f', '#e8a832', '#7fa845', '#c9762f']), -12.9, 8.4, 0.95); zet(kraam(rng, '#3f7f8c', ['#d9b98a', '#a8662f', '#e8d7a8', '#8a4a2f']), 13.6, 9.4, -0.75);
  const b = new Bouwer(rng);
  const P = (x, z, y = 0) => [x, hoogte(x, z) + y, z];
  // pompoenen
  [[-10.6, 10.6, 0.5], [-10, 11.4, 0.36], [-11.3, 11.6, 0.42], [11.2, 11.3, 0.45], [11.9, 12.1, 0.33], [2.4, 12.4, 0.4], [1.8, 13, 0.28], [-15.6, 6.4, 0.4]].forEach(([x, z, r]) => pompoen(b, x, hoogte(x, z) - 0.05, z, r, rng));
  // hekken
  const hek = (pt) => { for (let i = 0; i < pt.length - 1; i++) { const [x1, z1] = pt[i], [x2, z2] = pt[i + 1], l = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(l / 1.35)); for (let j = 0; j <= n; j++) { const x = lerp(x1, x2, j / n), z = lerp(z1, z2, j / n); b.balk(P(x, z, -0.2), P(x + (rng() - 0.5) * 0.12, z, 1.0 + rng() * 0.12), 0.15, '#7d5c42', { vh: 0.3 }); if (j < n) { const xx = lerp(x1, x2, (j + 1) / n), zz = lerp(z1, z2, (j + 1) / n); [0.42, 0.82].forEach((y) => b.balk(P(x, z, y + (rng() - 0.5) * 0.1), P(xx, zz, y + (rng() - 0.5) * 0.1), 0.1, '#8a694c', { dik2: 0.06, vh: 0.3 })); } } } };
  hek([[16.8, 7.6], [23.5, 8.6], [26.5, 12.2], [25.2, 16.3], [17.2, 16.6]]); hek([[16.8, 7.6], [15.9, 11.2]]); hek([[-14, 13.6], [-9, 14.8]]); hek([[-16.8, 13], [-19.5, 9.5]]);
  // moestuin
  for (let r = 0; r < 4; r++) { const z0 = 12.6 + r * 0.95; b.voeg(new THREE.BoxGeometry(4.4, 0.24, 0.62), '#5d4433', { p: P(-5.6, z0, 0.05), v: 0.15 }); for (let i = 0; i < 8; i++) { const x = -7.5 + i * 0.54; if (r % 2) { b.bol(0.2, '#7fae52', { p: P(x, z0, 0.28), s: [1, 0.8, 1], vh: 0.3 }); } else { for (let q = 0; q < 3; q++) b.voeg(new THREE.ConeGeometry(0.05, 0.42, 4), '#6f9a48', { p: P(x + (q - 1) * 0.05, z0, 0.36), r: [0, 0, (q - 1) * 0.45] }); } } }
  // vogelverschrikker
  b.balk(P(-3.0, 13.4, 0), P(-3.0, 13.4, 2.1), 0.1, HOUT); b.balk(P(-3.8, 13.4, 1.5), P(-2.2, 13.4, 1.55), 0.09, HOUT); b.voeg(new THREE.ConeGeometry(0.42, 1.0, 8), '#8f5f8a', { p: P(-3, 13.4, 1.2) }); b.bol(0.24, '#e0c48a', { p: P(-3, 13.4, 2.1), d: 2 }); b.buis(0.42, 0.45, 0.05, '#b98f45', { p: P(-3, 13.4, 2.25), z: 12 }); b.voeg(new THREE.ConeGeometry(0.24, 0.42, 8), '#b98f45', { p: P(-3, 13.4, 2.46) }); [-1, 1].forEach((k) => b.bol(0.03, '#201818', { p: P(-3 + k * 0.08, 13.61, 2.14) }));
  // hooikar
  const kx = 19.5, kz = 3.6; b.doos(1.7, 0.14, 2.8, HOUT, { p: P(kx, kz, 0.8), r: [0.12, 0.7, 0] }); const kb = new Bouwer(rng); [-1, 1].forEach((k) => { kb.voeg(new THREE.TorusGeometry(0.62, 0.07, 5, 16), DONKER, { p: [k * 0.98, 0.65, 0.1], r: [0, Math.PI / 2, 0] }); for (let i = 0; i < 4; i++) kb.doos(0.05, 1.2, 0.06, DONKER, { p: [k * 0.98, 0.65, 0.1], r: [(i * Math.PI) / 4, 0, 0] }); }); for (let i = 0; i < 40; i++) kb.voeg(new THREE.IcosahedronGeometry(0.42, 0), '#d9b45a', { p: [(rng() - 0.5) * 1.2, 1.15 + rng() * 0.5, (rng() - 0.5) * 2.2], r: [rng() * 3, rng() * 3, 0], vh: 0.3 }); zet(kb.mesh(), kx, kz, 0.7);
  // hooibergen in de wei
  [[17.9, 14.9, 1.1], [19.6, 15.5, 0.85]].forEach(([x, z, r]) => { for (let j = 0; j < 7; j++) b.buis(r * (1 - j * 0.12), r * (1.05 - j * 0.1), 0.32, '#cfa64e', { p: P(x, z, 0.15 + j * 0.3), z: 11, vh: 0.2, v: 0.12 }); });
  // waslijn
  b.balk(P(-21, -2.5, 0), P(-21, -2.5, 2.2), 0.1, HOUT); b.balk(P(-18.4, 0.8, 0), P(-18.4, 0.8, 2.2), 0.1, HOUT); b.balk(P(-21, -2.5, 2.1), P(-18.4, 0.8, 2.05), 0.025, '#d8ccb0');
  g.add(b.mesh());
  const was = []; [['#e8e0cf', 0.2], ['#b85a4f', 0.42], ['#6f93b8', 0.62], ['#e8c96a', 0.82]].forEach(([k, t], i) => { const q = new Bouwer(rng); q.doos(0.72, 0.95, 0.04, k, { p: [0, -0.48, 0], n: [3, 3, 1] }); const m = q.mesh(); zet(m, lerp(-21, -18.4, t), lerp(-2.5, 0.8, t), -0.9, 2.05); was.push([m, i]); });
  // schapen
  const schaap = () => { const q = new Bouwer(rng); for (let i = 0; i < 16; i++) { const a = rng() * 6.28, c = rng() * 2 - 1; q.bol(0.27, '#f1ead9', { p: [Math.sin(a) * 0.3, 0.72 + c * 0.18, Math.cos(a) * 0.5], d: 1, vh: 0.12 }); } q.voeg(new THREE.SphereGeometry(0.4, 9, 7), '#eee6d3', { p: [0, 0.72, 0], s: [1, 0.85, 1.45] }); [[-0.2, 0.35], [0.2, 0.35], [-0.2, -0.35], [0.2, -0.35]].forEach(([x, z]) => q.balk([x, 0, z], [x, 0.45, z], 0.11, '#3a3238')); const k = new Bouwer(rng); k.voeg(new THREE.SphereGeometry(0.19, 9, 7), '#3a3238', { p: [0, 0, 0.14], s: [0.85, 0.95, 1.35] }); [-1, 1].forEach((s) => { k.voeg(new THREE.SphereGeometry(0.08, 6, 5), '#3a3238', { p: [s * 0.2, 0.06, 0], s: [1.4, 0.5, 0.8], r: [0, 0, -s * 0.4] }); k.bol(0.028, '#f5f0e0', { p: [s * 0.09, 0.07, 0.33], d: 0 }); }); k.bol(0.17, '#f1ead9', { p: [0, 0.16, -0.02] }); const h = new THREE.Group(); h.add(k.mesh()); h.position.set(0, 0.92, 0.6); const s = new THREE.Group(); s.add(q.mesh(), h); return { s, h }; };
  [[18.6, 10.2, 1], [20.8, 11.6, 2.4], [22.9, 10.9, -1], [19, 13.6, 0.4], [24.2, 12.6, 4]].forEach(([x, z, d], i) => { const q = schaap(); zet(q.s, x, z, d); q.s.scale.setScalar(i === 3 ? 0.7 : 1); bew.push((t, n) => { const e = n > 0.6 ? 0.55 : Math.max(0, Math.sin(t * 0.35 + i * 2.1)) * 0.9; q.h.rotation.x += (e - q.h.rotation.x) * 0.05; q.h.position.y += (0.92 - (n > 0.6 ? 0.25 : e * 0.38) - q.h.position.y) * 0.05; q.s.position.y = hoogte(x, z) - (n > 0.6 ? 0.28 : 0); }); });
  // bootje
  const bo = new Bouwer(rng); for (let i = 0; i < 9; i++) { const z = -1.2 + i * 0.3, w = 0.62 * Math.sqrt(1 - Math.pow(z / 1.55, 2)); [-1, 1].forEach((k) => { bo.doos(0.08, 0.42, 0.32, '#8a4a34', { p: [k * w, 0.2, z], r: [0, 0, -k * 0.25], vh: 0.2 }); }); bo.doos(w * 2, 0.06, 0.31, '#6b4a34', { p: [0, 0.03, z], vh: 0.3 }); } bo.doos(1.1, 0.07, 0.25, '#b08a5a', { p: [0, 0.33, 0.1] }); bo.balk([-0.9, 0.4, 0.5], [0.9, 0.42, -0.4], 0.05, '#c9a873'); const boot = bo.mesh(); boot.position.set(-9.5, -0.6, beekZ(-9.5) + 0.4); g.add(boot); bew.push((t) => { boot.rotation.set(Math.sin(t * 0.8) * 0.04, 1.35 + Math.sin(t * 0.25) * 0.1, Math.sin(t * 1.1) * 0.06); boot.position.y = -0.58 + Math.sin(t * 0.9) * 0.04; });
  const stei = new Bouwer(rng); for (let i = 0; i < 8; i++) stei.doos(1.5, 0.1, 0.34, '#8a694c', { p: [-11.6, 0.02, beekZ(-11.6) - 3.3 + i * 0.37], vh: 0.35 }); for (const x of [-12.3, -10.9]) for (const z of [-3, -0.9]) stei.balk([x, -1.4, beekZ(-11.6) + z], [x, 0.45, beekZ(-11.6) + z], 0.16, DONKER); g.add(stei.mesh());
  // eendjes
  [0, 1, 2].forEach((i) => { const e = new Bouwer(rng), s = i ? 0.55 : 1; e.voeg(new THREE.SphereGeometry(0.24, 9, 7), i ? '#e8c552' : '#efe9dc', { s: [0.85, 0.7, 1.4] }); e.bol(0.14, i ? '#e8c552' : '#3f7a55', { p: [0, 0.27, 0.24], d: 2 }); e.voeg(new THREE.ConeGeometry(0.05, 0.16, 5), '#e88a2e', { p: [0, 0.25, 0.42], r: [1.57, 0, 0] }); const m = e.mesh(); m.scale.setScalar(s * 1.25); g.add(m); bew.push((t) => { const x = 13 + Math.sin(t * 0.09 - i * 0.1) * 6, d = Math.cos(t * 0.09 - i * 0.1); m.position.set(x, -0.52 + Math.sin(t * 2 + i) * 0.02, beekZ(x) + Math.sin(t * 0.3) * 0.4); m.rotation.y = d > 0 ? 1.5 : -1.5; }); });
  // uil met lichtende ogen op de kerkhofmuur, knippert
  const u = new Bouwer(rng); u.voeg(new THREE.SphereGeometry(0.26, 10, 8), '#8a6a4f', { s: [1, 1.3, 0.9], p: [0, 0.32, 0], v: 0.1 }); u.voeg(new THREE.SphereGeometry(0.24, 10, 8), '#a5825f', { p: [0, 0.72, 0.02], v: 0.08 }); [-1, 1].forEach((k) => { u.voeg(new THREE.ConeGeometry(0.06, 0.16, 4), '#8a6a4f', { p: [k * 0.15, 0.95, 0] }); u.voeg(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 10), '#f0dfb8', { p: [k * 0.095, 0.75, 0.22], r: [1.57, 0, 0] }); }); u.voeg(new THREE.ConeGeometry(0.035, 0.1, 4), '#e8a83c', { p: [0, 0.68, 0.27], r: [2.4, 0, 0] });
  const uil = new THREE.Group(), kop = new THREE.Group(); uil.add(u.mesh(), kop); const og = [-1, 1].map((k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd84a' })); m.position.set(k * 0.095, 0.75, 0.24); kop.add(m); return m; }); zet(uil, -9.05, 14.8, 0.4, 1.0); uil.scale.setScalar(1.3); bew.push((t, n) => { const kn = Math.sin(t * 0.9) > 0.985 || n < 0.4 ? 0.12 : 1; og.forEach((m) => (m.scale.y = kn)); uil.rotation.y = 0.4 + Math.sin(t * 0.37) * 0.35; });
  // vlaggetjes tussen de lantaarns
  const vl = new Bouwer(rng), K = ['#d8483a', '#f0b83a', '#4f9a8a', '#e8e0cc', '#8a6fb8']; [[[-10.3, 3.1, -3.2], [-8.6, 3.1, 6.4]], [[10.2, 3.1, -3.4], [9.2, 3.1, 6.0]]].forEach(([a, c]) => { let v = null; for (let i = 0; i <= 14; i++) { const t = i / 14, p = [lerp(a[0], c[0], t), a[1] - Math.sin(t * Math.PI) * 0.75, lerp(a[2], c[2], t)]; if (v) vl.balk(v, p, 0.025, '#5a4a3a'); v = p; if (i && i < 14) { const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.22, 0, 0, 0.22, 0, -0.5, 0, 0.01, 0, 0.22, 0.01, 0, -0.22, 0.01, -0.5, 0], 3)); vl.voeg(s, K[i % 5], { p }); } } }); g.add(vl.mesh());
  return { groep: g, tik(t, n) { bew.forEach((f) => f(t, n)); was.forEach(([m, i]) => (m.rotation.x = Math.sin(t * 1.6 + i) * 0.16)); } };
}
