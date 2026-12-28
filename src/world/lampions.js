// Eén papieren lampion per persoon: het teken dat iedereen gestemd heeft. De telling zelf staat op een bord (tv.js).
import * as THREE from 'three';
import { Bouwer, VERF, gloedSprite, klem, maakRng, inUit } from './util.js';

function maakLampion(i) {
  const g = new THREE.Group(), b = new Bouwer(maakRng(200 + i)), P = '#e8402f', R = '#ffc94d';
  for (const [r1, r2, y, h] of [[0.15, 0.24, 0.17, 0.1], [0.24, 0.24, 0.03, 0.18], [0.24, 0.15, -0.11, 0.1]]) b.buis(r1, r2, h, P, { p: [0, y, 0], z: 10, g: 0.3, v: 0.02, open: true });
  b.buis(0.246, 0.246, 0.05, R, { p: [0, 0.03, 0], z: 10, g: 0.35 }); b.buis(0.15, 0.16, 0.05, R, { p: [0, 0.24, 0], z: 10, g: 0.1 }); b.buis(0.16, 0.13, 0.05, R, { p: [0, -0.18, 0], z: 10, g: 0.1 }); b.buis(0.02, 0.035, 0.16, R, { p: [0, -0.28, 0], z: 6 });
  const gl = gloedSprite('#ffb84a', 1.0, 0.3); g.add(b.mesh(VERF, { schaduw: false }), gl); g.visible = false; return g;
}
export class Lampions {
  constructor(scene) { this.scene = scene; this.nu = []; this.l = []; this.t = 0; }
  pak(i, p) { let q = this.l[i]; if (!q) { q = this.l[i] = { g: maakLampion(i) }; this.scene.add(q.g); } q.g.position.set(p.x, p.y, p.z); q.g.visible = true; q.maat = 0; q.wil = 1; q.traag = 0; return q; }
  // Een lampion volgt een doel dat mag bewegen, en vliegt er rustig naartoe.
  naar(q, doel, duur = 1) { q.van = q.g.position.clone(); q.doel = doel; q.b = this.t; q.d = duur; return q; }
  // Boven ieder hoofd stijgt er één recht omhoog, van links naar rechts.
  op(bronnen) { this.weg(); this.nu = bronnen.map((p, i) => { const q = this.pak(i, { x: p.x, y: p.y + 2, z: p.z }); this.naar(q, () => [p.x, p.y + 5, p.z], 1.3); q.b = this.t + i * 0.06; return q; }); }
  // Eén lampion uit het vuur.
  een(p) { this.weg(); const q = this.pak(0, p); this.nu = [q]; return this.naar(q, () => [p.x, p.y + 3.6, p.z], 1.3); }
  laatLos(welke = () => true) { for (const q of this.nu.filter(welke)) { const p = q.g.position.clone(); this.naar(q, () => [p.x, p.y + 5, p.z], 2.2); q.wil = 0; q.traag = 1; } }
  weg() { for (const q of this.l) { q.g.visible = false; q.traag = 0; } this.nu = []; }
  tik(dt, t) {
    this.t = t; for (const q of this.nu) { const u = klem((t - q.b) / q.d), e = inUit(u), D = q.doel(t); q.g.position.set(q.van.x + (D[0] - q.van.x) * e, q.van.y + (D[1] - q.van.y) * e + Math.sin(t * 1.5 + q.van.x) * 0.05 * e, q.van.z + (D[2] - q.van.z) * e); if (t >= q.b) q.maat += (q.wil - q.maat) * Math.min(1, dt * (q.traag ? 1.6 : 5)); q.g.scale.setScalar(Math.max(0.001, q.maat * 1.7)); }
  }
}

// Kleine hartjes vliegen van iedereen omhoog en vormen samen één groot hart boven het plein.
export class Hart {
  constructor(scene) {
    const s = new THREE.Shape(); s.moveTo(0, -0.42); s.bezierCurveTo(-0.62, 0.02, -0.42, 0.5, -0.16, 0.42); s.quadraticCurveTo(-0.03, 0.38, 0, 0.22); s.quadraticCurveTo(0.03, 0.38, 0.16, 0.42); s.bezierCurveTo(0.42, 0.5, 0.62, 0.02, 0, -0.42);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 8 }); this.n = 84;
    this.m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: '#ff2f6d', emissiveIntensity: 0.28 }), this.n); this.m.frustumCulled = false; this.m.visible = false; const c = new THREE.Color(); for (let i = 0; i < this.n; i++) this.m.setColorAt(i, c.set(['#ff4d85', '#ff6f9c', '#e8315f', '#ff8fb0'][i % 4])); scene.add(this.m); this.o = new THREE.Object3D();
  }
  begin(bronnen, t) { this.b = t; this.los = null; this.bron = bronnen; this.f = Array.from({ length: this.n }, () => Math.random()); this.m.visible = true; }
  laatLos() { this.los = this.t; }
  weg() { this.m.visible = false; }
  tik(t) {
    this.t = t; if (!this.m.visible) return; const o = this.o, K = 1 + 0.035 * Math.max(0, Math.sin((t - this.b) * 4.2));
    for (let i = 0; i < this.n; i++) {
      const laag = i < 46 ? [1, i / 46] : i < 72 ? [0.62, (i - 46) / 26] : [0.26, (i - 72) / 12], a = laag[1] * 6.283, S = 0.215 * laag[0] * K, X = 16 * Math.sin(a) ** 3 * S, Y = 8.3 + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * S, Z = -2;
      const p = this.bron[i % this.bron.length], u = klem((t - this.b - this.f[i] * 1.8) / 2.2), e = inUit(u), los = this.los ? klem((t - this.los - this.f[i] * 0.8) / 2.6) : 0;
      o.position.set(p.x + (X - p.x) * e + Math.sin(e * 6 + i) * (1 - e) * 0.9 * e + Math.sin(i * 7) * los * 5, p.y + 1.6 + (Y - p.y - 1.6) * e + los * (2 + this.f[i] * 5), p.z + (Z - p.z) * e + los * 3); o.rotation.set(0, Math.sin(t * 1.3 + i) * 0.35, Math.sin(t * 1.1 + i * 2) * 0.12); o.scale.setScalar(Math.max(0.001, klem(u * 6) * (laag[0] < 0.5 ? 0.85 : 1) * (1 - los) * 0.95)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
