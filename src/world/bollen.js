// Lichtbollen die neerdalen om wie een stem krijgt, en het hart van de liefdesmaker.
import * as THREE from 'three';
import { gloedSprite, klem, inUit } from './util.js';

// Elke bol is één stem. Hij zakt rustig uit de lucht en blijft in een kring om die persoon zweven.
export class Bollen {
  constructor(scene) { this.scene = scene; this.nu = []; this.l = []; this.t = 0; this.vorm = new THREE.SphereGeometry(0.23, 20, 14); this.kern = new THREE.ShaderMaterial({ fog: false, vertexShader: 'varying vec3 n,v; void main(){ n=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(position,1.); v=-q.xyz; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 n,v; void main(){ float r=1.-max(dot(normalize(n),normalize(v)),0.); vec3 c=mix(vec3(1.25,1.12,.62),vec3(1.05,.6,.05),smoothstep(.12,.6,r)); c=mix(c,vec3(.8,.27,.01),smoothstep(.62,.95,r)); gl_FragColor=vec4(c,1.); }' }); }
  // `wie` geeft de plek van de persoon, `i` de hoeveelste bol het is en `n` hoeveel het er in totaal worden.
  daal(id, wie, i, n, duur = 1.3) {
    let q = this.l[this.nu.length]; if (!q) { const g = new THREE.Group(), h = gloedSprite('#ffb63a', 1.5, 0.8), r = new THREE.Sprite(new THREE.SpriteMaterial({ map: h.material.map, color: '#ff9d1e', transparent: true, depthWrite: false, opacity: 1 })); r.scale.setScalar(1.15); g.add(r, new THREE.Mesh(this.vorm, this.kern), h); q = { g }; this.l.push(q); this.scene.add(g); }
    Object.assign(q, { id, wie, a: (i / Math.max(n, 5)) * 6.283 + 0.5, laag: 1.05 + (i % 3) * 0.42, b: this.t, d: duur, los: 0 }); q.g.visible = true; this.nu.push(q); return q;
  }
  laatLos(welke = () => true) { for (const q of this.nu) if (!q.los && welke(q)) q.los = this.t; }
  weg() { for (const q of this.l) q.g.visible = false; this.nu = []; }
  tik(t) {
    this.t = t; for (const q of this.nu) {
      const p = q.wie(), u = klem((t - q.b) / q.d), e = 1 - (1 - u) ** 3, a = q.a + t * 0.35, r = 0.95 - 0.25 * (1 - e), los = q.los ? klem((t - q.los) / 1.6) : 0;
      q.g.position.set(p.x + Math.sin(a) * r, p.y + q.laag + (1 - e) * 6.5 + Math.sin(t * 1.4 + q.a * 3) * 0.05 + los * 3, p.z + Math.cos(a) * r); q.g.scale.setScalar(Math.max(0.001, klem(u * 5) * (1 - los))); q.g.visible = los < 1;
    }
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
