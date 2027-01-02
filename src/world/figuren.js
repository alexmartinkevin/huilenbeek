// Wolven, raven, graven en losse spullen. De mensen staan in pop.js.
import * as THREE from 'three';
import { Bouwer, VERF, verf, maakRng, sd, sdfGeo, lerp, klem, gloedSprite, fbm, glad } from './util.js';

export const sleutel = (b, [x, y, z], h, kl = '#d9a94a', g = 0.08) => { b.balk([x, y, z], [x, y + h, z], h * 0.075, kl, { rond: true, z: 8, g }); b.voeg(new THREE.TorusGeometry(h * 0.17, h * 0.045, 8, 20), kl, { p: [x, y + h * 1.15, z], g }); for (const k of [0.04, 0.17]) b.doos(h * 0.2, h * 0.07, h * 0.07, kl, { p: [x + h * 0.1, y + h * k, z], g }); };
export const ring = (b, [x, y, z]) => { b.voeg(new THREE.TorusGeometry(0.13, 0.018, 6, 20), '#c9ced8', { p: [x, y, z], r: [0.2, 0.3, 0] }); [-0.08, 0, 0.08].forEach((d, i) => { b.balk([x + d, y - 0.11, z + 0.02], [x + d * 1.6, y - 0.36 + i * 0.03, z + 0.05], 0.03, ['#c9ced8', '#e8c471', '#b08a5a'][i], { rond: true }); b.doos(0.07, 0.035, 0.02, ['#c9ced8', '#e8c471', '#b08a5a'][i], { p: [x + d * 1.6 + 0.03, y - 0.34 + i * 0.03, z + 0.05] }); }); };
// Een kruisboog van de kolf `a` naar de punt `c`, met een pijl erop. `rol` kantelt hem om zijn eigen lengte.
export const kruisboog = (b, a, c, rol = 0) => {
  const A = new THREE.Vector3(...a), C = new THREE.Vector3(...c), D = C.clone().sub(A), Z = new THREE.Vector3(0, 1, 0).cross(D).normalize().applyAxisAngle(D.clone().normalize(), rol), H = D.clone().cross(Z).normalize(), op = (k, z = 0, h = 0) => A.clone().addScaledVector(D, k).addScaledVector(Z, z).addScaledVector(H, h).toArray();
  b.balk(op(0), op(0.95), 0.1, '#6e4527', { rond: true, z: 8 }); b.balk(op(0), op(0.22), 0.16, '#59361f', { rond: true, z: 8 }); b.balk(op(0.42, 0, -0.02), op(0.4, 0, -0.16), 0.04, '#c9ced8', { rond: true });
  for (const k of [-1, 1]) { b.balk(op(0.88), op(0.82, k * 0.26), 0.075, '#8a5a30', { rond: true }); b.balk(op(0.82, k * 0.26), op(0.68, k * 0.42), 0.055, '#8a5a30', { rond: true }); b.balk(op(0.68, k * 0.42), op(0.45, 0, 0.05), 0.018, '#f0e4c4', { rond: true }); }
  b.balk(op(0.45, 0, 0.07), op(1.12, 0, 0.07), 0.03, '#e6cf9a', { rond: true, g: 0.15 }); b.balk(op(1.12, 0, 0.07), op(1.24, 0, 0.07), 0.075, '#dfe6f2', { rond: true, top: 0.005, g: 0.35 }); for (const k of [-1, 1]) b.balk(op(0.46, k * 0.02, 0.07), op(0.55, k * 0.05, 0.12), 0.03, '#d8483a', { rond: true });
};
export const vedel = (b, p = [-0.12, 1.12, 0.42]) => {
  const [x, y, z] = p; b.voeg(new THREE.SphereGeometry(0.17, 10, 7), '#a5502a', { p: [x, y, z], s: [1, 1.15, 0.4] }); b.voeg(new THREE.SphereGeometry(0.13, 10, 7), '#b55c30', { p: [x - 0.12, y + 0.17, z], s: [1, 1.1, 0.4] }); b.balk([x - 0.18, y + 0.25, z + 0.03], [x - 0.42, y + 0.6, z + 0.03], 0.055, '#2e1d18'); b.bol(0.05, '#2e1d18', { p: [x - 0.44, y + 0.62, z + 0.03] }); b.balk([x - 0.45, y - 0.1, z + 0.12], [x + 0.55, y + 0.22, z + 0.12], 0.025, '#e6d7b0');
};

// ---------- vacht en veren ----------
const kleurG = (geo, k) => { const b = new Bouwer(maakRng(4)); b.voeg(geo, '#ffffff', { v: 0.1 }); const c = new THREE.Color(); for (let i = 0; i < b.pos.length; i += 3) { k(c, b.pos[i], b.pos[i + 1], b.pos[i + 2]); b.kl[i] *= c.r; b.kl[i + 1] *= c.g; b.kl[i + 2] *= c.b; } return b; };
// Lagen losse plukken vacht over het gladde lijf: donker bij de wortel, licht aan de punt, en allemaal met de wind mee.
const vacht = (b, { n, l = 0.26, br = 0.055, naar, waar = () => 1, seed = 3 }) => {
  const rng = maakRng(seed), g = b.geometrie(true), N = g.attributes.normal, vk = b.pos.length / 9, vd = b.pos.length / 3, nm = [], c = [0, 0, 0], no = new THREE.Vector3(), r = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const f = Math.floor(rng() * vk) * 9; for (let j = 0; j < 3; j++) c[j] = (b.pos[f + j] + b.pos[f + 3 + j] + b.pos[f + 6 + j]) / 3; const m = waar(...c); if (!m) continue; no.fromBufferAttribute(N, f / 3); r.set(...naar(...c)); r.x += (rng() - 0.5) * 0.5; r.y += (rng() - 0.5) * 0.4; r.addScaledVector(no, -r.dot(no)); if (r.lengthSq() < 0.01) continue; r.normalize(); s.crossVectors(r, no).normalize(); const L1 = l * m * (0.7 + rng() * 0.6), w = br * m * (0.7 + rng() * 0.6), op = L1 * (0.2 + rng() * 0.18), k = 0.72 + rng() * 0.42;
    const A = [0, 1, 2].map((j) => c[j] - s.getComponent(j) * w - no.getComponent(j) * 0.012), B = [0, 1, 2].map((j) => c[j] + s.getComponent(j) * w - no.getComponent(j) * 0.012), T = [0, 1, 2].map((j) => c[j] + r.getComponent(j) * L1 + no.getComponent(j) * op), M = [0, 1, 2].map((j) => c[j] + r.getComponent(j) * L1 * 0.4 + no.getComponent(j) * (op * 0.4 + w * 0.6));
    for (const [P, q] of [[A, 0.7], [M, 1], [T, 1.45], [M, 1], [B, 0.7], [T, 1.45]]) { b.pos.push(...P); b.kl.push(b.kl[f] * k * q, b.kl[f + 1] * k * q, b.kl[f + 2] * k * q); b.gl.push(0); nm.push(no.x + r.x * 0.25, no.y + r.y * 0.25, no.z + r.z * 0.25); }
  }
  const u = b.geometrie(); u.attributes.normal.array.set(N.array, 0); u.attributes.normal.array.set(nm, vd * 3); return u;
};

// ---------- wolf ----------
let wolfDelen;
function wolfGeo() {
  if (wolfDelen) return wolfDelen;
  const lijfF = (x, y, z) => {
    let d = sd.staaf(x, y, z, [0, 1.22, 0.5], [0, 1.16, -0.65], 0.46, 0.31);
    d = sd.samen(d, sd.ei(x, y, z, [0, 1.13, 0.52], [0.4, 0.52, 0.42]), 0.15);
    d = sd.samen(d, sd.staaf(x, y, z, [0, 1.42, 0.7], [0, 1.78, 1.08], 0.37, 0.27), 0.18);
    d = sd.samen(d, sd.ei(x, y, z, [0, 1.18, -0.68], [0.33, 0.36, 0.36]), 0.12);
    for (const k of [-1, 1]) { d = sd.samen(d, sd.staaf(x, y, z, [k * 0.25, 1.05, 0.55], [k * 0.25, 0.75, 0.5], 0.2, 0.15), 0.1); d = sd.samen(d, sd.staaf(x, y, z, [k * 0.21, 1.05, -0.7], [k * 0.22, 0.75, -0.72], 0.24, 0.16), 0.1); }
    // vacht: grove plukken langs nek en rug
    return d - 0.03 * (fbm(x * 5 + 3, z * 4 + y * 5, 2) - 0.35);
  };
  const kopF = (x, y, z) => {
    let d = sd.ei(x, y, z, [0, 0.03, 0.02], [0.27, 0.25, 0.3]);
    d = sd.samen(d, sd.staaf(x, y, z, [0, 0.0, 0.2], [0, -0.075, 0.72], 0.135, 0.07), 0.09);
    for (const k of [-1, 1]) { d = sd.samen(d, Math.max(sd.staaf(x, y, z, [k * 0.17, 0.19, -0.05], [k * 0.245, 0.61, -0.1], 0.135, 0.018), -sd.staaf(x, y, z, [k * 0.19, 0.3, 0.075], [k * 0.24, 0.56, -0.015], 0.085, 0.02)), 0.05); d = sd.samen(d, sd.staaf(x, y, z, [k * 0.2, -0.05, -0.02], [k * 0.33, -0.2, -0.2], 0.15, 0.03), 0.07); }
    d = sd.samen(d, sd.staaf(x, y, z, [k0(x) * 0.1, 0.13, 0.22], [k0(x) * 0.19, 0.17, 0.14], 0.05), 0.04);
    return d;
  };
  const k0 = (x) => (x < 0 ? -1 : 1);
  const kaakF = (x, y, z) => sd.staaf(x, y, z, [0, 0, 0], [0, 0.035, 0.4], 0.085, 0.045);
  const staartF = (x, y, z) => { let d = sd.staaf(x, y, z, [0, 0, 0], [0, -0.22, -0.4], 0.1, 0.2); d = sd.samen(d, sd.staaf(x, y, z, [0, -0.22, -0.4], [0, -0.4, -0.95], 0.2, 0.03), 0.1); return d - 0.02 * (fbm(x * 6, z * 5 + y * 4, 2) - 0.35); };
  const ROZE = new THREE.Color('#9c6f78'), MOND = new THREE.Color('#3d161c'), D = new THREE.Color('#565c7c'), L = new THREE.Color('#c9c2cf'), Z = new THREE.Color('#2b2d3d');
  const lijf = kleurG(sdfGeo(lijfF, [-0.75, 0.3, -1.25], [0.75, 2.35, 1.6], 0.075), (c, x, y, z) => c.copy(D).lerp(L, glad(1.15, 0.8, y) * 0.8 + glad(0.7, 1.05, z) * glad(1.55, 1.2, y) * 0.8).lerp(Z, glad(1.45, 1.7, y) * 0.55)), lijfG = vacht(lijf, { n: 2600, naar: (x, y, z) => (z > 0.75 ? [x * 0.8, -1, -0.35] : [0, -0.35 - Math.abs(x), -1]), waar: (x, y, z) => (y < 0.8 ? 0.45 : z > 0.5 && y > 1.1 ? 1.3 : y > 1.35 ? 1.1 : 0.8) });
  const kopB = kleurG(sdfGeo(kopF, [-0.5, -0.4, -0.45], [0.5, 0.68, 0.85], 0.036), (c, x, y, z) => {
    const a = Math.abs(x), wenk = glad(0.075, 0.0, Math.abs(y - 0.155 - (a - 0.13) * 0.45)) * glad(0.03, 0.08, a) * glad(0.25, 0.19, a) * glad(0.1, 0.2, z), oor = glad(0.27, 0.36, y) * glad(-0.035, 0.0, z + (y - 0.3) * 0.27) * glad(0.085, 0.05, Math.abs(a - 0.17 - (y - 0.19) * 0.18));
    c.copy(D).lerp(L, glad(0.0, -0.12, y) * 0.9 + glad(0.3, 0.42, z) * glad(0.075, 0.12, a) * 0.35).lerp(Z, glad(0.2, 0.42, y) * 0.75 + glad(0.45, 0.7, z) * 0.3 + wenk * 0.85).lerp(ROZE, oor * 0.75); if (y < -0.135 && a < 0.055 && z > 0.2) c.copy(MOND); }); const kopV = vacht(kopB, { n: 1500, l: 0.17, br: 0.035, seed: 5, naar: (x, y, z) => [x * 2.2, y > 0.1 ? 0.5 : -0.5, -1], waar: (x, y, z) => (y > 0.32 ? (z < -0.1 ? 0.3 : 0) : z > 0.3 ? (z < 0.62 && y > -0.1 ? 0.32 : 0) : y < 0.05 && Math.abs(x) > 0.12 ? 1.5 : 0.75) }), kopN = kopV.attributes.normal.array.slice(), kopE = kopB.pos.length / 3;
  kopB.voeg(new THREE.SphereGeometry(0.066, 20, 14), '#17161f', { p: [0, -0.035, 0.775], s: [1.08, 0.82, 0.78], v: 0 }); kopB.voeg(new THREE.SphereGeometry(0.02, 10, 8), '#8d8ea6', { p: [0.008, 0.008, 0.8], s: [1.3, 0.4, 0.6], v: 0 }); [-1, 1].forEach((k) => {
    kopB.voeg(new THREE.SphereGeometry(0.014, 10, 8), '#050509', { p: [k * 0.033, -0.04, 0.822], s: [1, 0.8, 0.6], v: 0 }); kopB.voeg(new THREE.SphereGeometry(0.064, 18, 12), '#14121b', { p: [k * 0.126, 0.084, 0.25], s: [1.2, 0.74, 0.66], r: [0, 0, k * 0.38], v: 0 }); kopB.voeg(new THREE.SphereGeometry(0.06, 18, 10), '#373b54', { p: [k * 0.13, 0.136, 0.262], s: [1.25, 0.42, 0.72], r: [0.25, 0, k * 0.44], v: 0.02 });
    for (let i = 0; i < 3; i++) kopB.voeg(new THREE.ConeGeometry(0.011, 0.034, 8), '#e6dfcc', { p: [k * (0.064 + (2 - i) * 0.008), -0.138 - i * 0.005, 0.4 + i * 0.06], r: [Math.PI, 0, 0], v: 0 });
    kopB.voeg(new THREE.SphereGeometry(0.052, 18, 12), '#ffc02e', { p: [k * 0.125, 0.085, 0.275], s: [1.15, 0.68, 0.6], r: [0, 0, k * 0.38], g: 2.2, v: 0 }); kopB.voeg(new THREE.SphereGeometry(0.02, 8, 6), '#1a0f08', { p: [k * 0.128, 0.085, 0.302], s: [0.6, 1.5, 0.5], v: 0 }); kopB.voeg(new THREE.ConeGeometry(0.019, 0.1, 10), '#f6efe0', { p: [k * 0.056, -0.175, 0.615], r: [Math.PI, 0, 0], v: 0 }); });
  const kaak = kleurG(sdfGeo(kaakF, [-0.2, -0.2, -0.2], [0.2, 0.2, 0.55], 0.03), (c, x, y, z) => { c.copy(D).lerp(L, 0.45).multiplyScalar(0.85); if (y > 0.03 + z * 0.06 && Math.abs(x) < 0.05) c.copy(MOND); });
  kaak.voeg(new THREE.SphereGeometry(1, 14, 10), '#c4636c', { p: [0, 0.085, 0.24], s: [0.045, 0.02, 0.17], r: [0.02, 0, 0], v: 0.02 }); for (const k of [-1, 1]) { kaak.voeg(new THREE.ConeGeometry(0.015, 0.075, 9), '#f6efe0', { p: [k * 0.038, 0.105, 0.395], v: 0 }); for (let i = 0; i < 4; i++) kaak.voeg(new THREE.ConeGeometry(0.01, 0.036, 7), '#efe8d6', { p: [k * (0.052 + (3 - i) * 0.006), 0.088, 0.14 + i * 0.055], v: 0 }); }
  const staart = kleurG(sdfGeo(staartF, [-0.4, -0.7, -1.2], [0.4, 0.3, 0.3], 0.07), (c, x, y, z) => c.copy(D).lerp(Z, glad(-0.6, -0.95, z))), staartG = vacht(staart, { n: 700, l: 0.24, br: 0.045, seed: 9, naar: () => [0, -0.4, -1] }); const kopG = kopB.geometrie(); kopG.attributes.normal.array.set(kopN, 0);
  // Elke poot is één doorlopende vorm, met vacht tot over de knie en vier zachte tenen.
  const poot = (voor) => {
    const J = voor ? [[0, 0.12, 0], [0, -0.17, -0.07], [0, -0.55, 0]] : [[0, 0.12, 0.02], [0, -0.14, 0.13], [0, -0.48, -0.13]], pw = voor ? 0.03 : -0.05, S = (x, y, z, a, b, r, q) => sd.staaf(x, y, z, a, b, r, q);
    const f = (x, y, z) => { let d = S(x, y, z, J[0], J[1], voor ? 0.17 : 0.215, voor ? 0.125 : 0.135); d = sd.samen(d, S(x, y, z, J[1], J[2], voor ? 0.118 : 0.122, voor ? 0.074 : 0.066), 0.07); d = sd.samen(d, S(x, y, z, J[2], [0, -0.78, pw], voor ? 0.074 : 0.066, 0.07), 0.05); d = sd.samen(d, sd.ei(x, y, z, [0, -0.805, pw + 0.05], [0.105, 0.075, 0.135]), 0.05); for (let i = 0; i < 4; i++) { const u = i - 1.5; d = sd.samen(d, sd.ei(x, y, z, [u * 0.052, -0.822, pw + 0.165 - Math.abs(u) * 0.022], [0.036, 0.05, 0.062]), 0.014); } return Math.max(d, -0.872 - y); };
    const b = kleurG(sdfGeo(f, [-0.32, -0.92, -0.36], [0.32, 0.42, 0.42], 0.034), (c, x, y, z) => c.copy(D).lerp(L, glad(-0.35, -0.75, y) * 0.34 + glad(0.02, 0.2, -z) * 0.12).lerp(Z, glad(-0.8, -0.86, y) * 0.35));
    const v = vacht(b, { n: 900, l: 0.17, br: 0.036, seed: voor ? 21 : 23, naar: (x, y, z) => [x * 0.4, -1, -0.45], waar: (x, y) => (y < -0.62 ? 0 : 0.35 + 0.85 * glad(-0.62, 0.0, y)) }), n0 = v.attributes.normal.array.slice(), e0 = b.pos.length / 3;
    const kl = new Bouwer(maakRng(8)); for (let i = 0; i < 4; i++) { const u = i - 1.5; kl.voeg(new THREE.ConeGeometry(0.014, 0.05, 8), '#d9d0c4', { p: [u * 0.052, -0.836, pw + 0.232 - Math.abs(u) * 0.022], r: [1.85, 0, 0], v: 0 }); } b.pos.push(...kl.pos); b.kl.push(...kl.kl); b.gl.push(...kl.gl);
    // vacht en nagels in één geometrie, met per punt het gewicht van heup, knie en enkel
    const n1 = kl.geometrie(true).attributes.normal.array, G = b.geometrie(); G.attributes.normal.array.set(n0, 0); G.attributes.normal.array.set(n1, n0.length); const P = G.attributes.position, si = new Uint8Array(P.count * 4), sw = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = glad(J[1][1] + 0.12, J[1][1] - 0.12, y), e = glad(J[2][1] + 0.09, J[2][1] - 0.09, y); si.set([0, 1, 2, 0], i * 4); sw.set([1 - k, k * (1 - e), k * e, 0], i * 4); }
    G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.3, 0), 1.1); return { G, J };
  };
  return (wolfDelen = { lijf: lijfG, kop: kopG, kaak: kaak.geometrie(true), staart: staartG, voor: poot(true), achter: poot(false) });
}
// Zes wolven die je uit elkaar houdt: ieder een eigen vacht, oren, bouw en blik. Ze delen dezelfde vorm.
const ROEDEL = [
  { k: [0.4, 0.38, 0.42], borst: [0.62, 0.58, 0.56], oor: 1.02, litteken: 1, hap: 1, oog: [1, 0.55, 0.35], gloed: '#ff7a1c', bouw: [1.15, 1.06, 1.05], staart: 1.1 }, // de leider: bijna zwart, met een litteken en een hap uit zijn oor
  { k: [1, 1, 1], oor: 1, bouw: [1, 1, 1], staart: 1 }, // de grijze
  { k: [1.75, 0.95, 0.5], borst: [1.25, 1.0, 0.72], oor: 1.14, bouw: [0.9, 1.02, 0.98], staart: 1.22 }, // de rosse: slank, met grote oren
  { k: [2.3, 2.2, 1.75], borst: [1.25, 1.25, 1.15], oor: 0.9, bouw: [1.06, 0.99, 1.02], staart: 1.15, oog: [0.75, 1, 1.2], gloed: '#ffd873', masker: 1 }, // de zilveren: licht, met een donker masker
  { k: [1.15, 0.86, 0.62], borst: [0.95, 0.82, 0.68], oor: 1, knak: 1, bouw: [0.98, 0.97, 0.95], staart: 0.92 }, // de bruine: één oor hangt om
  { k: [0.62, 0.78, 1.15], borst: [0.85, 0.95, 1.15], oor: 1.06, bouw: [0.94, 1.03, 1.04], staart: 1.05, streep: 1 }, // de blauwe: hoog op de poten, met een lichte streep over de rug
], roedel = new Map();
function roedelGeo(nr) {
  if (roedel.has(nr)) return roedel.get(nr); const d = wolfGeo(), W = ROEDEL[nr], uit = {};
  const verfd = (geo, deel) => {
    const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(geo.attributes)) g.setAttribute(n, a); g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere;
    const P0 = geo.attributes.position, C = geo.attributes.color.clone(), G = geo.attributes.gloed, P = deel === 'kop' ? P0.clone() : P0; g.setAttribute('color', C); g.setAttribute('position', P); const b = W.borst || [1, 1, 1];
    for (let i = 0; i < C.count; i++) {
      let x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), r = C.getX(i), v = C.getY(i), q = C.getZ(i); const l = r * 0.3 + v * 0.6 + q * 0.1, gl = G ? G.getX(i) : 0;
      if (gl > 0.5) { if (W.oog) C.setXYZ(i, r * W.oog[0], v * W.oog[1], q * W.oog[2]); } else if (l > 0.012 && l < 0.72 && !(r > v * 1.45 && r > q * 1.2)) {
        const h = glad(0.16, 0.45, l); let m = [0, 1, 2].map((j) => lerp(W.k[j], b[j], h));
        if (W.masker && deel === 'kop') { const t = glad(0.02, 0.13, y) * glad(0.02, 0.14, z) * glad(0.27, 0.2, y); m = m.map((s) => lerp(s, 0.42, t)); }
        if (W.streep && deel === 'lijf') { const t = glad(0.2, 0.05, Math.abs(x)) * glad(1.38, 1.5, y); m = m.map((s) => lerp(s, 2.6, t)); }
        r *= m[0]; v *= m[1]; q *= m[2];
        if (W.litteken && deel === 'kop') { const t = klem((0.27 - y) / 0.34), lx = 0.17 - 0.045 * t, a = Math.abs(x - lx); if (z > 0.1 && y < 0.27 && y > -0.07 && a < 0.021) { r = 0.62; v = 0.33; q = 0.32; } }
        C.setXYZ(i, Math.min(1, r), Math.min(1, v), Math.min(1, q));
      }
      if (deel === 'kop' && y > 0.3 && z < 0.16) { // de oren
        const k = x < 0 ? -1 : 1; y = 0.3 + (y - 0.3) * W.oor; if (W.knak && k > 0 && y > 0.42) { const e = y - 0.42; y = 0.42 + e * 0.12 - e * e * 1.6; x += e * 0.62; z += e * 0.55; }
        if (W.hap && k > 0 && y > 0.4 && y < 0.5 && x > 0.2) x -= 0.055 * Math.sin(((y - 0.4) / 0.1) * Math.PI); P.setXYZ(i, x, y, z);
      }
    }
    return g;
  };
  for (const n of ['lijf', 'kop', 'kaak', 'staart']) uit[n] = verfd(d[n], n); for (const n of ['voor', 'achter']) uit[n] = { G: verfd(d[n].G, 'poot'), J: d[n].J }; roedel.set(nr, uit); return uit;
}
export function maakWolf(schaal = 1.15, nr = 1) {
  const W = ROEDEL[nr % ROEDEL.length], d = nr === 1 ? wolfGeo() : roedelGeo(nr % ROEDEL.length), g = new THREE.Group(), romp = new THREE.Group(), nek = new THREE.Group(), kaak = new THREE.Group(), staart = new THREE.Group();
  const M = (geo) => { const m = new THREE.Mesh(geo, VERF); m.castShadow = true; m.receiveShadow = true; return m; };
  romp.add(M(d.lijf)); nek.add(M(d.kop)); nek.position.set(0, 1.9, 1.18); kaak.add(M(d.kaak)); kaak.position.set(0, -0.135, 0.17); nek.add(kaak); staart.add(M(d.staart)); staart.position.set(0, 1.32, -0.92); staart.scale.setScalar(W.staart); romp.add(nek, staart); const bouw = new THREE.Group(); bouw.scale.set(...W.bouw); bouw.add(romp); g.add(bouw);
  const oog = new THREE.Group(); for (const k of [-1, 1]) { const s = gloedSprite(W.gloed || '#ffa820', 0.36, 0.55); s.position.set(k * 0.13, 0.085, 0.36); oog.add(s); } nek.add(oog);
  // stap: volgorde bij sluipen (één poot tegelijk), ren: volgorde in galop (achter samen, dan voor samen)
  const poten = [[-0.24, 0.62, 0.25, 0.46], [0.24, 0.62, 0.75, 0.58], [-0.22, -0.7, 0, 0], [0.22, -0.7, 0.5, 0.12]].map(([x, z, stap, ren]) => {
    const voor = z > 0, { G, J } = voor ? d.voor : d.achter, a = new THREE.Group(), B = J.map(() => new THREE.Bone()); B[0].position.set(...J[0]); for (const i of [1, 2]) { B[i].position.set(...J[i].map((q, j) => q - J[i - 1][j])); B[i - 1].add(B[i]); } a.add(B[0]); const m = new THREE.SkinnedMesh(G, VERF); m.castShadow = m.receiveShadow = true; m.boundingSphere = G.boundingSphere.clone(); a.add(m); a.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); a.position.set(x, 0.9, z); romp.add(a); return { a, B, stap, ren, voor };
  });
  g.scale.setScalar(schaal);
  let huil = 0, hd = 0, zit = 0, zd = 0, g1 = 0, g2 = 0, fase = 0, snel = 0; const vorig = new THREE.Vector3(), TAU = Math.PI * 2;
  return {
    g, nek, oog, get huil() { return huil; }, zetHuil: (v) => (hd = v), zetZit: (v) => (zd = v),
    tik(dt, t, gang) { // gang: 0 stil, 1 sluipen, 2 rennen
      const naar = (n, d, s) => n + (d - n) * (1 - Math.exp(-dt * s)); huil = naar(huil, hd, 2.5); zit = naar(zit, zd, 3); g1 = naar(g1, gang === 1 ? 1 : 0, 5); g2 = naar(g2, gang === 2 ? 1 : 0, 6);
      // De poten volgen de afgelegde weg: harder lopen is grotere, niet hoekigere passen.
      const af = vorig.distanceTo(g.position), S = g.scale.x || 1; vorig.copy(g.position); snel = naar(snel, gang ? klem(dt > 0 && af < 2 ? af / dt / S : 0, gang === 2 ? 6 : 1.4, gang === 2 ? 11 : 5) : 0, 7); const r = g2 / (g1 + g2 + 1e-4), sterk = Math.min(1, g1 + g2); fase = (fase + (dt * snel) / lerp(1.75, 4.6, r)) % 1;
      const A = lerp(0.36, 0.74, r) * sterk, til = lerp(0.62, 1.05, r) * sterk, S1 = (q) => Math.sin(q * TAU);
      for (const p of poten) {
        const f0 = fase + lerp(p.stap, p.ren, r), f = f0 + 0.055 * S1(f0) * (1 - r * 0.5), z = -Math.cos(f * TAU), hef = Math.max(0, -Math.sin(f * TAU)), h = hef * hef * (3 - 2 * hef), na = Math.max(0, Math.sin(f * TAU)) * A;
        if (p.voor) { p.B[0].rotation.x = z * A - h * 0.22 * til + zit * 0.42; p.B[1].rotation.x = -0.12 * A + h * 1.0 * til - zit * 0.06; p.B[2].rotation.x = h * 0.95 * til - na * 0.18; }
        else { p.B[0].rotation.x = z * A * 0.92 - h * 0.35 * til - zit * 0.98; p.B[1].rotation.x = 0.1 * A + h * 0.95 * til + zit * 1.62; p.B[2].rotation.x = -0.08 * A - h * 0.75 * til - z * A * 0.25 - zit * 0.28; }
      }
      romp.position.y = (0.5 - 0.5 * Math.cos((fase + 0.32) * TAU)) * 0.17 * g2 + Math.sin(fase * TAU * 2) * 0.018 * g1 - g1 * 0.05 + Math.sin(t * 2) * 0.01 * (1 - sterk) - zit * 0.17;
      romp.rotation.x = Math.sin((fase + 0.12) * TAU) * 0.085 * g2 - zit * 0.42; romp.rotation.z = Math.sin(fase * TAU) * 0.022 * g1; romp.rotation.y = Math.sin(fase * TAU + 0.8) * 0.035 * g1;
      romp.scale.set(1 + Math.sin(t * 2.1) * 0.012 * (1 - sterk), 1, 1); nek.rotation.x = lerp(Math.sin(t * 1.3) * 0.05 * (1 - sterk) + (0.23 + Math.sin(fase * TAU * 2 - 0.6) * 0.035) * g1 - (Math.sin((fase + 0.06) * TAU) * 0.08 - 0.02) * g2, -0.95, huil) + zit * 0.38 * (1 - huil); nek.rotation.y = (1 - huil) * Math.sin(t * 0.8) * lerp(0.22, 0.05, g2); kaak.rotation.x = huil * 0.5 + 0.06;
      staart.rotation.x = lerp(0.1 + Math.sin(t * 1.7) * 0.06, 0.62 + Math.sin(fase * TAU - 0.9) * 0.16, g2) + zit * 0.35; staart.rotation.y = Math.sin(t * 2.4) * 0.2 * (1 - g2 * 0.6);
    },
  };
}

// Het verhoogje waarop het dorp zijn burgemeester kiest: ronde treden, een rode loper en twee vaandels.
export function maakPodium() {
  const g = new THREE.Group(), b = new Bouwer(maakRng(77));
  b.buis(2.05, 2.15, 0.26, '#7a5236', { p: [0, 0.13, 0], z: 24, v: 0.06 }); b.buis(1.5, 1.6, 0.3, '#94653f', { p: [0, 0.4, 0], z: 24, v: 0.06 }); for (const [r, y] of [[2.08, 0.26], [1.53, 0.55]]) { const q = Math.asin(0.5 / r); b.voeg(new THREE.TorusGeometry(r, 0.05, 6, 48, Math.PI * 2 - q * 2), '#e0b04a', { p: [0, y, 0], r: [Math.PI / 2, 0, Math.PI / 2 + q], g: 0.12 }); } // de rand laat een opening voor de loper
  b.buis(1.12, 1.12, 0.03, '#b3262e', { p: [0, 0.565, 0], z: 24, v: 0.03 }); { const L = [[1.0, 0.585], [1.635, 0.585], [1.635, 0.29], [2.185, 0.29], [2.185, 0.03], [2.9, 0.03]]; for (let i = 1; i < L.length; i++) { const [z0, y0] = L[i - 1], [z1, y1] = L[i], op = y0 !== y1; b.doos(0.95, op ? y0 - y1 + 0.04 : 0.04, op ? 0.04 : z1 - z0 + 0.04, op ? '#a02028' : '#b3262e', { p: [0, (y0 + y1) / 2, (z0 + z1) / 2], v: 0.02 }); if (!op) for (const k of [-1, 1]) b.doos(0.05, 0.045, z1 - z0 + 0.03, '#e0b04a', { p: [k * 0.43, y0, (z0 + z1) / 2], v: 0, g: 0.08 }); } } // een loper die netjes over de treden valt, met een gouden bies
  g.add(b.mesh()); g.visible = false; return { g };
}
// Raaf die een geest stuurt. `open` = 1 vliegt, 0 zit.
// Een echte raaf: lang en zwart, met een zware kromme snavel, een ruige keel en een koude blik. Alle raven delen dezelfde vorm.
let raafDelen;
function raafGeo() {
  if (raafDelen) return raafDelen;
  const Z = new THREE.Color('#1a1c2a'), L = new THREE.Color('#3a4468'), P = new THREE.Color('#0d0d15');
  const lijfF = (x, y, z) => { let d = sd.ei(x, y, z, [0, 0, -0.02], [0.185, 0.2, 0.42]); d = sd.samen(d, sd.staaf(x, y, z, [0, 0.03, 0.2], [0, 0.15, 0.34], 0.17, 0.125), 0.09); return sd.samen(d, sd.ei(x, y, z, [0, -0.02, -0.68], [0.13, 0.035, 0.34]), 0.1); };
  const kopF = (x, y, z) => { let d = sd.ei(x, y, z, [0, 0.05, 0.04], [0.118, 0.115, 0.165]); d = sd.samen(d, sd.staaf(x, y, z, [0, -0.12, -0.08], [0, 0.02, 0], 0.125, 0.11), 0.07); for (const k of [-1, 1]) d = sd.samen(d, sd.staaf(x, y, z, [k * 0.05, 0.115, 0.15], [k * 0.1, 0.13, 0.05], 0.022), 0.03); return d; };
  const lijfB = kleurG(sdfGeo(lijfF, [-0.3, -0.3, -1.1], [0.3, 0.34, 0.52], 0.032), (c, x, y, z) => c.copy(Z).lerp(L, glad(0.05, 0.19, y) * 0.55).lerp(P, glad(-0.35, -0.7, z)));
  const lijf = vacht(lijfB, { n: 1900, l: 0.13, br: 0.024, seed: 21, naar: (x, y, z) => [x * 0.5, z > 0.2 ? -1 : -0.3, -1], waar: (x, y, z) => (z < -0.5 ? 1.25 : z > 0.22 && y < 0.1 ? 1.5 : 0.95) });
  // spitse keelveren, als een ruige baard
  const kopB = kleurG(sdfGeo(kopF, [-0.2, -0.28, -0.24], [0.2, 0.22, 0.26], 0.024), (c, x, y) => c.copy(Z).lerp(L, glad(0.08, 0.17, y) * 0.5).lerp(P, glad(0, -0.1, y) * 0.5)), kop = vacht(kopB, { n: 760, l: 0.085, br: 0.016, seed: 23, naar: (x, y, z) => (y < 0 ? [x * 0.6, -1, 0.1] : [x * 0.5, -0.2, -1]), waar: (x, y, z) => (z > 0.14 && y > -0.02 ? 0.35 : y < -0.02 ? 1.9 : 0.85) });
  // Vleugel: lange losse slagpennen die aan het eind uit elkaar staan als vingers.
  const pen = (w, x, z, l, br, draai, kl) => { const g = new THREE.SphereGeometry(1, 10, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getZ(i); p.setX(i, p.getX(i) * (q < -0.3 ? 1 + (q + 0.3) * 0.95 : 1)); } w.voeg(g, kl, { p: [x, 0, z], r: [0, draai, 0], s: [br, 0.014, l], v: 0.03, vh: 0.1 }); };
  const vl = [-1, 1].map((k) => { const w = new Bouwer(maakRng(9)); for (let i = 0; i < 12; i++) { const u = i / 11; pen(w, k * (0.06 + u * 1.02 + (i > 7 ? (i - 7) * 0.035 : 0)), -0.17 - 0.1 * Math.sin(u * 2.6) + (i > 7 ? (i - 7) * 0.035 : 0), 0.3 + 0.08 * Math.sin(u * 3), i > 7 ? 0.05 : 0.078, -k * (i > 7 ? (i - 7) * 0.2 : 0), i < 5 ? '#242a42' : i < 8 ? '#191c2c' : '#101119'); }
    const d = kleurG(sdfGeo((x, y, z) => sd.staaf(x, y, z, [k * 0.02, 0.01, 0.04], [k * 0.95, 0.02, 0.0], 0.07, 0.03), k < 0 ? [-1.05, -0.12, -0.16] : [-0.12, -0.12, -0.16], k < 0 ? [0.12, 0.14, 0.2] : [1.05, 0.14, 0.2], 0.036), (c) => c.copy(Z).lerp(L, 0.35)), v = vacht(d, { n: 520, l: 0.12, br: 0.026, seed: 25, naar: () => [k * 0.2, 0, -1] }); return [w.mesh(VERF).geometry, v]; });
  // In rust liggen de vleugels strak langs het lijf, met de punten gekruist over de staart.
  const dicht = [-1, 1].map((k) => { const b = kleurG(sdfGeo((x, y, z) => { const X = x - k * (0.165 + 0.06 * z), Y = y - 0.04 - z * 0.1; return sd.samen(sd.ei(X, Y, z, [0, 0, 0.02], [0.05, 0.14, 0.27]), sd.staaf(X, Y, z, [0, 0, 0], [-k * 0.05, -0.03, -0.72], 0.085, 0.018), 0.08); }, k < 0 ? [-0.34, -0.26, -0.86] : [-0.06, -0.26, -0.86], k < 0 ? [0.06, 0.26, 0.36] : [0.34, 0.26, 0.36], 0.032), (c, x, y, z) => c.copy(Z).lerp(L, 0.5 * glad(-0.25, 0.15, z)).lerp(P, glad(-0.1, -0.5, z) * 0.9)); return vacht(b, { n: 620, l: 0.16, br: 0.03, seed: 27, naar: () => [0, -0.18, -1], waar: (x, y, z) => (z < -0.3 ? 1.35 : 0.9) }); });
  // zware snavel met een haak, kleine koude ogen onder een frons
  const h = new Bouwer(maakRng(50)), sn = '#26242e';
  [[0.052, 0.14, 0.085], [0.05, 0.22, 0.078], [0.043, 0.3, 0.066], [0.028, 0.37, 0.048], [0.004, 0.415, 0.03], [-0.03, 0.43, 0.011]].forEach((q, i, l) => { if (i) h.balk([0, l[i - 1][0], l[i - 1][1]], [0, q[0], q[1]], l[i - 1][2] * 2, sn, { rond: true, z: 10, top: q[2], v: 0.02 }); });
  h.balk([0, -0.015, 0.13], [0, -0.022, 0.36], 0.095, '#1b1922', { rond: true, z: 9, top: 0.014, v: 0.02 });
  [-1, 1].forEach((k) => { h.voeg(new THREE.SphereGeometry(0.03, 14, 10), '#c4502a', { p: [k * 0.088, 0.078, 0.135], s: [0.7, 0.85, 0.9], g: 0.9, v: 0 }); h.voeg(new THREE.SphereGeometry(0.017, 12, 9), '#050408', { p: [k * 0.1, 0.078, 0.146], s: [0.7, 1, 0.8], v: 0 }); h.balk([k * 0.06, 0.1, 0.185], [k * 0.118, 0.122, 0.085], 0.034, '#12131d', { rond: true, z: 7, v: 0 }); });
  const poot = new Bouwer(maakRng(60)); [-1, 1].forEach((k) => { poot.balk([k * 0.08, -0.1, 0.0], [k * 0.085, -0.24, 0.02], 0.1, '#171926', { rond: true, z: 8, top: 0.025 }); poot.balk([k * 0.085, -0.22, 0.02], [k * 0.09, -0.41, 0.05], 0.036, '#2c2a33', { rond: true, z: 7 }); for (const a of [-0.5, 0, 0.5, 3.14]) { const e = [k * 0.09 + Math.sin(a) * 0.13, -0.41, 0.05 + Math.cos(a) * 0.14]; poot.balk([k * 0.09, -0.405, 0.05], e, 0.032, '#2c2a33', { rond: true, z: 6 }); poot.balk(e, [e[0] + Math.sin(a) * 0.04, -0.435, e[2] + Math.cos(a) * 0.045], 0.024, '#0c0b10', { rond: true, z: 5, top: 0.002 }); } });
  return (raafDelen = { lijf, kop, vl, dicht, snavel: h.mesh().geometry, poten: poot.mesh().geometry });
}
export function maakRaaf(schaal = 0.95, nr = 0) {
  const g = new THREE.Group(), lijf = new THREE.Group(), kop = new THREE.Group(), R = raafGeo(), M = (geo) => { const m = new THREE.Mesh(geo, VERF); m.castShadow = m.receiveShadow = true; return m; }, poten = M(R.poten);
  kop.add(M(R.kop), M(R.snavel)); kop.position.set(0, 0.2, 0.36); lijf.add(M(R.lijf), kop); g.add(lijf, poten);
  const vl = R.vl.map((d, i) => { const a = new THREE.Group(), k = i ? 1 : -1; a.add(...d.map(M)); a.position.set(k * 0.12, 0.1, 0.12); lijf.add(a); return a; });
  const rust = R.dicht.map(M); lijf.add(...rust);
  g.scale.setScalar(schaal); let open = 1;
  return { g, nr, zet(v) { open = v; }, tik(t) {
    const sl = Math.sin(t * 13 + nr) * 0.75, o = open, kras = Math.max(0, Math.sin(t * 0.55 + nr * 2.3) - 0.93) * 14;
    vl.forEach((v, i) => { const k = i ? 1 : -1; v.rotation.z = k * (o * sl - (1 - o) * 1.25); v.rotation.y = k * (1 - o) * 1.1; v.scale.x = 0.42 + 0.58 * o; v.visible = o > 0.45; rust[i].visible = !v.visible; });
    const nu = t * 0.5 + nr * 1.7, kijk = Math.round(Math.sin(nu) * 2) * 0.42; this.hk = (this.hk ?? kijk) + (kijk - (this.hk ?? kijk)) * 0.22; // de kop draait met korte rukjes, zoals bij een echte raaf
    lijf.rotation.x = -(1 - o) * 0.42 + Math.sin(t * 1.4 + nr) * 0.02 * (1 - o); poten.visible = o < 0.6; kop.rotation.set((1 - o) * 0.62 + kras * 0.35, (1 - o) * this.hk, (1 - o) * Math.sin(nu * 0.7) * 0.18);
  } };
}


// Het grote hangslot op een dichte deur.
export function maakSlot() {
  const g = new THREE.Group(), b = new Bouwer(maakRng(4)); b.doos(0.42, 0.36, 0.14, '#d9a94a', { g: 0.35 }); b.voeg(new THREE.TorusGeometry(0.15, 0.04, 8, 18, Math.PI), '#c9ced8', { p: [0, 0.18, 0], g: 0.2 }); b.buis(0.05, 0.05, 0.16, '#2b2a33', { p: [0, 0.02, 0.01], r: [Math.PI / 2, 0, 0] }); b.doos(1.5, 0.14, 0.1, '#5f6577', { p: [0, 0.02, -0.12], g: 0.05 });
  const gl = gloedSprite('#ffcf6a', 1.5, 0.45); gl.position.z = 0.2; g.add(b.mesh(VERF, { schaduw: false }), gl); g.visible = false; return Object.assign(g, { gl });
}
