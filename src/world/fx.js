// Deeltjes: rook, vonken, muzieknoten, sterrenstof, blaadjes, vuurvliegjes.
import * as THREE from 'three';
import { maakRng, gloedTex, lerp } from './util.js';

const VS = `attribute vec4 kl; attribute vec3 vorm; varying vec4 vK; varying vec2 vV; uniform float H;
void main(){ vK=kl; vV=vorm.yz; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(vorm.x*H/-q.z, 420.); }`;
const FS = `varying vec4 vK; varying vec2 vV; uniform sampler2D kaart;
void main(){ vec2 p=gl_PointCoord-.5; float c=cos(vV.x),s=sin(vV.x); p=mat2(c,-s,s,c)*p+.5; if(p.x<0.||p.y<0.||p.x>1.||p.y>1.) discard;
 vec4 t=texture2D(kaart,vec2((p.x+vV.y)/4.,1.-p.y)); gl_FragColor=vec4(vK.rgb,vK.a*t.a);
 #include <colorspace_fragment>
}`;
// Plaat met vier vormen: gloed, rookwolk, muzieknoot, hart/ster
function plaat() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.drawImage(gloedTex().image, 0, 0);
  const rng = maakRng(2);
  for (let i = 0; i < 26; i++) { const a = rng() * 6.28, r = rng() * 32, q = 14 + rng() * 14, cx = 192 + Math.cos(a) * r, cy = 64 + Math.sin(a) * r, g = x.createRadialGradient(cx, cy, 0, cx, cy, q); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(128, 0, 128, 128); }
  x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 9; // noot
  x.beginPath(); x.ellipse(300, 92, 14, 10, -0.4, 0, 7); x.ellipse(342, 82, 14, 10, -0.4, 0, 7); x.fill(); x.fillRect(308, 34, 6, 58); x.fillRect(350, 24, 6, 58); x.beginPath(); x.moveTo(308, 34); x.lineTo(356, 22); x.lineTo(356, 38); x.lineTo(308, 50); x.fill();
  x.beginPath(); x.moveTo(448, 98); x.bezierCurveTo(396, 62, 410, 26, 436, 30); x.quadraticCurveTo(446, 32, 448, 44); x.quadraticCurveTo(450, 32, 460, 30); x.bezierCurveTo(486, 26, 500, 62, 448, 98); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let _pl;
class Bak {
  constructor(scene, n, optellen) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ l: 0 }));
    const g = (this.g = new THREE.BufferGeometry()); this.p = new Float32Array(n * 3); this.k = new Float32Array(n * 4); this.v = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('kl', new THREE.BufferAttribute(this.k, 4)); g.setAttribute('vorm', new THREE.BufferAttribute(this.v, 3));
    this.m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: optellen ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { kaart: { value: (_pl ||= plaat()) }, H: { value: 900 } } });
    const m = new THREE.Points(g, this.m); m.frustumCulled = false; m.renderOrder = optellen ? 6 : 5; scene.add(m);
  }
  // o: x,y,z, vx,vy,vz, kleur, maat, maat2, leven, zw (zwaarte), rem, a, vorm 0..3, draai, wieg
  uit(o) { const q = this.d[this.i]; this.i = (this.i + 1) % this.n; Object.assign(q, { vx: 0, vy: 0, vz: 0, maat: 0.3, maat2: null, leven: 1, zw: 0, rem: 0, a: 1, vorm: 0, draai: 0, dv: 0, wieg: 0, helder: 1, f: Math.random() * 6 }, o); q.l = q.leven; const c = new THREE.Color(q.kleur || '#fff'); q.r = c.r * q.helder; q.gg = c.g * q.helder; q.b = c.b * q.helder; }
  tik(dt, t) {
    this.d.forEach((q, i) => {
      if (q.l <= 0) { this.v[i * 3] = 0; this.k[i * 4 + 3] = 0; return; }
      q.l -= dt; const f = 1 - Math.max(0, q.l) / q.leven, e = Math.exp(-q.rem * dt);
      q.vx *= e; q.vz *= e; q.vy = q.vy * e - q.zw * dt; q.x += (q.vx + Math.sin(t * 2 + q.f) * q.wieg) * dt; q.y += q.vy * dt; q.z += (q.vz + Math.cos(t * 1.7 + q.f) * q.wieg) * dt; q.draai += q.dv * dt;
      this.p[i * 3] = q.x; this.p[i * 3 + 1] = q.y; this.p[i * 3 + 2] = q.z;
      this.k[i * 4] = q.r; this.k[i * 4 + 1] = q.gg; this.k[i * 4 + 2] = q.b; this.k[i * 4 + 3] = q.a * Math.min(1, f * 7) * Math.min(1, (1 - f) * 2.2);
      this.v[i * 3] = q.maat2 == null ? q.maat : lerp(q.maat, q.maat2, f); this.v[i * 3 + 1] = q.draai; this.v[i * 3 + 2] = q.vorm;
    });
    for (const a of ['position', 'kl', 'vorm']) this.g.attributes[a].needsUpdate = true;
  }
}
export function maakFx(scene) {
  const licht = new Bak(scene, 1500, true), rook = new Bak(scene, 420, false), rng = maakRng(12);
  // vallende blaadjes
  const N = 170, bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.16, 0.1, 0.02, 0, 0, 0, 0.17, -0.1, 0.02, 0], 3)); bg.setIndex([0, 1, 2, 0, 2, 3]); bg.computeVertexNormals();
  const blad = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), N), o = new THREE.Object3D(), bl = [], c = new THREE.Color();
  for (let i = 0; i < N; i++) { bl.push({ x: (rng() - 0.5) * 80, z: (rng() - 0.5) * 66, f: rng() * 20, v: 0.5 + rng() * 0.5, s: 0.9 + rng() * 0.9 }); blad.setColorAt(i, c.set(['#e08a2e', '#c9502b', '#e8b13c', '#a8452a'][i % 4])); } blad.frustumCulled = false; scene.add(blad);
  const vv = Array.from({ length: 46 }, () => ({ x: (rng() - 0.5) * 60, z: 6 + rng() * 26, y: 0.6 + rng() * 2.4, f: rng() * 9 }));
  const vg = new THREE.BufferGeometry(), vp = new Float32Array(46 * 3), vk = new Float32Array(46 * 4), vo = new Float32Array(46 * 3); vg.setAttribute('position', new THREE.BufferAttribute(vp, 3)); vg.setAttribute('kl', new THREE.BufferAttribute(vk, 4)); vg.setAttribute('vorm', new THREE.BufferAttribute(vo, 3)); const vm = new THREE.Points(vg, licht.m); vm.frustumCulled = false; scene.add(vm);
  // Blaadjes waaien alleen als het even mag, niet de hele tijd.
  let herfst = 0, wil = 0, vlieg = 1; blad.visible = false;
  return {
    herfst(v) { wil = v; }, vliegjes(aan) { vlieg = aan ? 1 : 0; }, wis() { licht.d.forEach((q) => (q.l = 0)); },
    licht: (q) => licht.uit(q), rook: (q) => rook.uit(q), H(h) { licht.m.uniforms.H.value = rook.m.uniforms.H.value = h; },
    knal(x, y, z, kleur, n = 40, k = 4, q = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.acos(2 * Math.random() - 1), v = k * (0.5 + Math.random() * 0.5); licht.uit({ x, y, z, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v, vz: Math.sin(b) * Math.sin(a) * v, kleur: Array.isArray(kleur) ? kleur[i % kleur.length] : kleur, maat: 0.45, maat2: 0.1, leven: 1 + Math.random(), rem: 1.6, zw: 1.2, helder: 1.6, ...q }); } },
    tik(dt, t, nacht, wind = 1, oog = { x: 0, y: 0, z: 99 }) {
      licht.tik(dt, t); rook.tik(dt, t);
      herfst += (wil - herfst) * Math.min(1, dt * 1.2); blad.visible = herfst > 0.02; if (blad.visible) bl.forEach((b, i) => { const h = 13 - ((t * b.v * 1.1 + b.f) % 13.5); o.position.set(((b.x + t * 0.8 * wind + Math.sin(t * 0.9 + b.f) * 1.4 + 40) % 80 + 80) % 80 - 40, Math.max(0.1, h) + (b.z < -16 ? 2 : 0), b.z + Math.cos(t * 0.7 + b.f) * 1.2); o.rotation.set(t * 1.7 * b.v + b.f, t * 1.1 + b.f, t * 0.8 * b.v); o.scale.setScalar(herfst * b.s * Math.min(1, Math.max(0, (o.position.distanceTo(oog) - 9) / 8))); o.updateMatrix(); blad.setMatrixAt(i, o.matrix); }); blad.instanceMatrix.needsUpdate = true;
      vv.forEach((q, i) => { vp[i * 3] = q.x + Math.sin(t * 0.4 + q.f) * 2.5; vp[i * 3 + 1] = q.y + Math.sin(t * 0.9 + q.f * 2) * 0.6; vp[i * 3 + 2] = q.z + Math.cos(t * 0.33 + q.f) * 2; const a = vlieg * nacht * Math.max(0, Math.sin(t * 1.4 + q.f * 3)); vk.set([1.4, 1.5, 0.45, a], i * 4); vo.set([0.42, 0, 0], i * 3); }); for (const a of ['position', 'kl', 'vorm']) vg.attributes[a].needsUpdate = true;
    },
  };
}
