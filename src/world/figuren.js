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
    for (const k of [-1, 1]) { d = sd.samen(d, sd.staaf(x, y, z, [k * 0.17, 0.2, -0.06], [k * 0.25, 0.68, -0.13], 0.125, 0.015), 0.05); d = sd.samen(d, sd.staaf(x, y, z, [k * 0.2, -0.05, -0.02], [k * 0.33, -0.2, -0.2], 0.15, 0.03), 0.07); }
    d = sd.samen(d, sd.staaf(x, y, z, [k0(x) * 0.1, 0.13, 0.22], [k0(x) * 0.19, 0.17, 0.14], 0.05), 0.04);
    return d;
  };
  const k0 = (x) => (x < 0 ? -1 : 1);
  const kaakF = (x, y, z) => sd.staaf(x, y, z, [0, 0, 0], [0, 0.035, 0.4], 0.085, 0.045);
  const staartF = (x, y, z) => { let d = sd.staaf(x, y, z, [0, 0, 0], [0, -0.22, -0.4], 0.1, 0.2); d = sd.samen(d, sd.staaf(x, y, z, [0, -0.22, -0.4], [0, -0.4, -0.95], 0.2, 0.03), 0.1); return d - 0.02 * (fbm(x * 6, z * 5 + y * 4, 2) - 0.35); };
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
  const D = new THREE.Color('#565c7c'), L = new THREE.Color('#c9c2cf'), Z = new THREE.Color('#2b2d3d');
  const lijf = kleurG(sdfGeo(lijfF, [-0.75, 0.3, -1.25], [0.75, 2.35, 1.6], 0.075), (c, x, y, z) => c.copy(D).lerp(L, glad(1.15, 0.8, y) * 0.8 + glad(0.7, 1.05, z) * glad(1.55, 1.2, y) * 0.8).lerp(Z, glad(1.45, 1.7, y) * 0.55)), lijfG = vacht(lijf, { n: 2600, naar: (x, y, z) => (z > 0.75 ? [x * 0.8, -1, -0.35] : [0, -0.35 - Math.abs(x), -1]), waar: (x, y, z) => (y < 0.8 ? 0.45 : z > 0.5 && y > 1.1 ? 1.3 : y > 1.35 ? 1.1 : 0.8) });
  const kopB = kleurG(sdfGeo(kopF, [-0.5, -0.4, -0.45], [0.5, 0.65, 0.85], 0.055), (c, x, y, z) => c.copy(D).lerp(L, glad(0.0, -0.12, y) * 0.9).lerp(Z, glad(0.2, 0.42, y) * 0.8 + glad(0.45, 0.7, z) * 0.3)); const kopV = vacht(kopB, { n: 900, l: 0.17, br: 0.035, seed: 5, naar: (x, y, z) => [x * 2.2, y > 0.1 ? 0.5 : -0.5, -1], waar: (x, y, z) => (z > 0.3 || y > 0.32 ? 0 : y < 0.05 && Math.abs(x) > 0.12 ? 1.5 : 0.75) }), kopN = kopV.attributes.normal.array.slice(), kopE = kopB.pos.length / 3; for (const k of [-1, 1]) { kopB.voeg(new THREE.ConeGeometry(0.075, 0.36, 4), '#8a6470', { p: [k * 0.215, 0.42, -0.035], r: [0.12, 0, -k * 0.14], s: [1, 1, 0.35], v: 0.04 }); kopB.balk([k * 0.05, 0.12, 0.31], [k * 0.21, 0.19, 0.22], 0.055, '#2b2d3d', { rond: true, z: 7 }); }
  kopB.voeg(new THREE.SphereGeometry(0.068, 12, 9), '#121118', { p: [0, -0.035, 0.78], s: [1.1, 0.85, 0.8], v: 0 }); [-1, 1].forEach((k) => { kopB.voeg(new THREE.SphereGeometry(0.052, 12, 8), '#ffc02e', { p: [k * 0.125, 0.085, 0.275], s: [1.15, 0.68, 0.6], r: [0, 0, k * 0.38], g: 2.2, v: 0 }); kopB.voeg(new THREE.SphereGeometry(0.02, 8, 6), '#1a0f08', { p: [k * 0.128, 0.085, 0.302], s: [0.6, 1.5, 0.5], v: 0 }); kopB.voeg(new THREE.ConeGeometry(0.02, 0.09, 4), '#f6efe0', { p: [k * 0.06, -0.19, 0.6], r: [Math.PI, 0, 0] }); });
  const kaak = kleurG(sdfGeo(kaakF, [-0.2, -0.2, -0.2], [0.2, 0.2, 0.55], 0.05), (c) => c.copy(D).lerp(L, 0.35).multiplyScalar(0.8));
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
export function maakWolf(schaal = 1.15) {
  const d = wolfGeo(), g = new THREE.Group(), romp = new THREE.Group(), nek = new THREE.Group(), kaak = new THREE.Group(), staart = new THREE.Group();
  const M = (geo) => { const m = new THREE.Mesh(geo, VERF); m.castShadow = true; m.receiveShadow = true; return m; };
  romp.add(M(d.lijf)); nek.add(M(d.kop)); nek.position.set(0, 1.9, 1.18); kaak.add(M(d.kaak)); kaak.position.set(0, -0.135, 0.17); nek.add(kaak); staart.add(M(d.staart)); staart.position.set(0, 1.32, -0.92); romp.add(nek, staart); g.add(romp);
  const oog = new THREE.Group(); for (const k of [-1, 1]) { const s = gloedSprite('#ffa820', 0.42, 0.6); s.position.set(k * 0.13, 0.085, 0.36); oog.add(s); } nek.add(oog);
  // stap: volgorde bij sluipen (één poot tegelijk), ren: volgorde in galop (achter samen, dan voor samen)
  const poten = [[-0.24, 0.62, 0.25, 0.46], [0.24, 0.62, 0.75, 0.58], [-0.22, -0.7, 0, 0], [0.22, -0.7, 0.5, 0.12]].map(([x, z, stap, ren]) => {
    const voor = z > 0, { G, J } = voor ? d.voor : d.achter, a = new THREE.Group(), B = J.map(() => new THREE.Bone()); B[0].position.set(...J[0]); for (const i of [1, 2]) { B[i].position.set(...J[i].map((q, j) => q - J[i - 1][j])); B[i - 1].add(B[i]); } a.add(B[0]); const m = new THREE.SkinnedMesh(G, VERF); m.castShadow = m.receiveShadow = true; m.boundingSphere = G.boundingSphere.clone(); a.add(m); a.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); a.position.set(x, 0.9, z); romp.add(a); return { a, B, stap, ren, voor };
  });
  g.scale.setScalar(schaal);
  let huil = 0, hd = 0, zit = 0, zd = 0, g1 = 0, g2 = 0, fase = 0, snel = 0; const vorig = new THREE.Vector3(), TAU = Math.PI * 2;
  return {
    g, nek, oog, zetHuil: (v) => (hd = v), zetZit: (v) => (zd = v),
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
      nek.rotation.x = lerp(Math.sin(t * 1.3) * 0.05 * (1 - sterk) + (0.23 + Math.sin(fase * TAU * 2 - 0.6) * 0.035) * g1 - (Math.sin((fase + 0.06) * TAU) * 0.08 - 0.02) * g2, -0.95, huil) + zit * 0.38 * (1 - huil); nek.rotation.y = (1 - huil) * Math.sin(t * 0.8) * lerp(0.22, 0.05, g2); kaak.rotation.x = huil * 0.5 + 0.06;
      staart.rotation.x = lerp(0.1 + Math.sin(t * 1.7) * 0.06, 0.62 + Math.sin(fase * TAU - 0.9) * 0.16, g2) + zit * 0.35; staart.rotation.y = Math.sin(t * 2.4) * 0.2 * (1 - g2 * 0.6);
    },
  };
}

// Het verhoogje waarop het dorp zijn burgemeester kiest: ronde treden, een rode loper en twee vaandels.
export function maakPodium() {
  const g = new THREE.Group(), b = new Bouwer(maakRng(77)), doek = [];
  b.buis(2.05, 2.15, 0.26, '#7a5236', { p: [0, 0.13, 0], z: 24, v: 0.06 }); b.buis(1.5, 1.6, 0.3, '#94653f', { p: [0, 0.4, 0], z: 24, v: 0.06 }); for (const [r, y] of [[2.08, 0.26], [1.53, 0.55]]) b.voeg(new THREE.TorusGeometry(r, 0.05, 5, 32), '#e0b04a', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], g: 0.12 });
  b.buis(1.12, 1.12, 0.03, '#b3262e', { p: [0, 0.565, 0], z: 24, v: 0.03 }); b.doos(0.95, 0.03, 0.62, '#b3262e', { p: [0, 0.565, 1.24] }); b.doos(0.95, 0.31, 0.03, '#a02028', { p: [0, 0.41, 1.6] }); b.doos(0.95, 0.03, 0.55, '#b3262e', { p: [0, 0.275, 1.86] }); b.doos(0.95, 0.27, 0.03, '#a02028', { p: [0, 0.13, 2.15] });
  for (const k of [-1, 1]) { b.balk([k * 1.95, 0.1, -0.5], [k * 1.95, 3.2, -0.5], 0.09, '#5b3d29', { rond: true }); b.bol(0.14, '#ffd766', { p: [k * 1.95, 3.3, -0.5], d: 2, g: 0.5 }); b.balk([k * 1.95 - 0.36, 2.95, -0.42], [k * 1.95 + 0.36, 2.95, -0.42], 0.06, '#e0b04a', { rond: true });
    const v = new Bouwer(maakRng(78)); v.voeg(new THREE.PlaneGeometry(0.86, 2, 4, 10), '#a3222b', { v: 0.03 }); v.voeg(new THREE.CircleGeometry(0.27, 20), '#ffd766', { p: [0, 0.3, 0.02], g: 0.35, v: 0 }); v.voeg(new THREE.CircleGeometry(0.21, 20), '#a3222b', { p: [0.1, 0.36, 0.03], v: 0 }); for (const x of [-0.4, 0.4]) v.doos(0.045, 2, 0.02, '#e0b04a', { p: [x, 0, 0.01], g: 0.15 }); v.voeg(new THREE.ConeGeometry(0.43, 0.42, 2), '#a3222b', { p: [0, -1.2, 0], r: [Math.PI, 0, 0], s: [1, 1, 0.03] }); const m = v.mesh(), a = new THREE.Group(); m.position.y = -1; a.add(m); a.scale.setScalar(0.72); a.position.set(k * 1.95, 2.94, -0.36); g.add(a); doek.push(a); }
  g.add(b.mesh()); g.visible = false; return { g, tik(t) { doek.forEach((d, i) => { d.rotation.x = Math.sin(t * 1.3 + i) * 0.05 - 0.02; d.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.025; }); } };
}
// Een bewoner als doorschijnende geest: zelfde hoed en kleur, met een lichtrand en zonder voeten.
// Raaf die een geest stuurt: groot genoeg om op een dak te herkennen. `open` = 1 vliegt, 0 zit.
export function maakRaaf(schaal = 1.9, nr = 0) {
  const g = new THREE.Group(), lijf = new THREE.Group(), kop = new THREE.Group(), b = new Bouwer(maakRng(40 + nr)), h = new Bouwer(maakRng(50 + nr)), Z = '#2c3458', Z2 = '#465594', Z3 = '#1f2540', bol = (w, kl, p, m) => w.voeg(new THREE.SphereGeometry(1, 11, 8), kl, { p, s: m, v: 0.06 });
  bol(b, Z, [0, 0, 0], [0.21, 0.22, 0.4]); bol(b, Z2, [0, -0.05, 0.17], [0.17, 0.18, 0.22]); for (let i = -2; i <= 2; i++) b.doos(0.1, 0.03, 0.46, i % 2 ? Z2 : Z3, { p: [i * 0.06, 0.02, -0.52 + Math.abs(i) * 0.05], r: [0.1, i * 0.12, 0] });
  for (let i = 0; i < 5; i++) b.voeg(new THREE.ConeGeometry(0.05, 0.17, 4), Z3, { p: [(i - 2) * 0.06, -0.02 - (i % 2) * 0.05, 0.33], r: [2.7, 0, (i - 2) * 0.15] });
  bol(h, Z, [0, 0.06, 0.05], [0.16, 0.16, 0.18]); h.voeg(new THREE.ConeGeometry(0.06, 0.26, 6), '#4a4654', { p: [0, 0.04, 0.31], r: [1.68, 0, 0], v: 0.03 }); [-1, 1].forEach((k) => { h.bol(0.026, '#ffe08a', { p: [k * 0.115, 0.1, 0.14], g: 0.7 }); h.voeg(new THREE.ConeGeometry(0.04, 0.13, 4), Z2, { p: [k * 0.05, 0.2, -0.05], r: [-0.9, 0, 0] }); });
  const poot = new Bouwer(maakRng(60)); [-1, 1].forEach((k) => { poot.balk([k * 0.08, -0.17, 0.02], [k * 0.08, -0.4, 0.06], 0.035, '#5b5560'); poot.doos(0.07, 0.03, 0.17, '#5b5560', { p: [k * 0.08, -0.4, 0.11] }); }); const poten = poot.mesh();
  kop.add(h.mesh()); kop.position.set(0, 0.2, 0.3); lijf.add(b.mesh(), kop); g.add(lijf, poten);
  const vl = [-1, 1].map((k) => { const a = new THREE.Group(), w = new Bouwer(maakRng(9)); for (let i = 0; i < 9; i++) w.doos(0.17, 0.03, 0.56 - i * 0.025, i < 5 ? Z2 : Z3, { p: [k * (0.08 + i * 0.13), 0, -0.1 - i * 0.035], r: [0, k * i * 0.08, 0], vh: 0.15 }); a.add(w.mesh()); a.position.set(k * 0.12, 0.08, 0.1); lijf.add(a); return a; });
  g.scale.setScalar(schaal); let open = 1;
  return { g, nr, zet(v) { open = v; }, tik(t) {
    const sl = Math.sin(t * 13 + nr) * 0.75, o = open, kras = Math.max(0, Math.sin(t * 0.55 + nr * 2.3) - 0.93) * 14;
    vl.forEach((v, i) => { const k = i ? 1 : -1; v.rotation.z = k * (o * sl - (1 - o) * 1.25); v.rotation.y = k * (1 - o) * 1.1; v.scale.x = 0.42 + 0.58 * o; });
    lijf.rotation.x = -(1 - o) * 0.5 + Math.sin(t * 1.4 + nr) * 0.03 * (1 - o); poten.visible = o < 0.6; kop.rotation.set((1 - o) * 0.45 + kras * 0.25, (1 - o) * Math.round(Math.sin(t * 0.7 + nr * 1.7) * 2) * 0.35 + Math.sin(t * 5 + nr) * 0.03, 0);
  } };
}

export function maakGraf(kleur, nr) {
  const rng = maakRng(700 + nr), g = new THREE.Group(), b = new Bouwer(rng);
  const s = new THREE.Shape(); s.moveTo(-0.36, 0); s.lineTo(0.36, 0); s.lineTo(0.36, 0.7); s.quadraticCurveTo(0.36, 1.1, 0, 1.1); s.quadraticCurveTo(-0.36, 1.1, -0.36, 0.7);
  b.voeg(new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), '#9a9a9f', { r: [-0.07, 0, (rng() - 0.5) * 0.12], v: 0.07 });
  b.doos(0.4, 0.09, 0.05, kleur, { p: [0, 0.72, 0.19], r: [-0.07, 0, 0], g: 0.25 }); b.doos(0.09, 0.32, 0.05, kleur, { p: [0, 0.68, 0.19], r: [-0.07, 0, 0], g: 0.25 });
  b.voeg(new THREE.SphereGeometry(0.5, 10, 5, 0, 6.3, 0, 1.57), '#5a4a38', { p: [0, 0, 0.75], s: [0.85, 0.35, 1.35] });
  b.buis(0.06, 0.07, 0.2, '#f1e7cf', { p: [0.42, 0.1, 0.35] }); b.voeg(new THREE.ConeGeometry(0.035, 0.12, 5), '#ffb03a', { p: [0.42, 0.27, 0.35], g: 3 });
  g.add(b.mesh()); const gl = gloedSprite('#ff9a3c', 1.6, 0.9); gl.position.set(0.42, 0.3, 0.4); g.add(gl); return g;
}
