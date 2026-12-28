// Een huiskamer van binnen, zoals je die ziet als je in de deuropening staat: haard, raam met maanlicht,
// bed, tafel en een kleed in de kleur van de bewoner. Staat in een eigen scène, los van het dorp.
import * as THREE from 'three';
import { Bouwer, VERF, maakRng, gloedSprite, gloedTex, lerp, klem } from './util.js';
import { pompoen } from './aankleding.js';

const B = 3.3, D = 3.6, H = 4.5, HOUT = '#5a3b29', DONKER = '#3b271f';

// Uitzicht door het raam: nachtlucht, maan en daken.
function uitzicht() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d'), rng = maakRng(12), g = x.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, '#14225c'); g.addColorStop(0.7, '#3f5bb0'); g.addColorStop(1, '#8c9fe0'); x.fillStyle = g; x.fillRect(0, 0, 256, 320);
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(230,238,255,${0.3 + rng() * 0.7})`; x.beginPath(); x.arc(rng() * 256, rng() * 210, 0.6 + rng() * 1.3, 0, 7); x.fill(); }
  const h = x.createRadialGradient(150, 100, 20, 150, 100, 130); h.addColorStop(0, 'rgba(255,240,200,.75)'); h.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = h; x.fillRect(0, 0, 256, 320); x.fillStyle = '#fff4d6'; x.beginPath(); x.arc(150, 100, 38, 0, 7); x.fill(); x.fillStyle = 'rgba(214,190,140,.4)'; for (const [a, b, r] of [[138, 90, 9], [162, 112, 12], [158, 84, 5]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  x.fillStyle = '#1b2658'; for (const [a, w, t] of [[-10, 90, 60], [66, 70, 84], [128, 80, 52], [196, 80, 74]]) { x.beginPath(); x.moveTo(a, 320); x.lineTo(a, 320 - t * 0.55); x.lineTo(a + w / 2, 320 - t * 1.25); x.lineTo(a + w, 320 - t * 0.55); x.lineTo(a + w, 320); x.fill(); }
  x.fillStyle = '#ffc870'; x.fillRect(92, 292, 9, 12); x.fillRect(222, 294, 8, 11);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Een zacht dekbed dat over het hele lichaam ligt, van de voeten tot net onder de kin, met een omgeslagen rand.
function dekbed(k, bx, bz) {
  const n = 22, m = 30, g = new THREE.PlaneGeometry(1, 1, n, m), q = g.attributes.position, z0 = bz - 1.0, z1 = bz + 1.22;
  for (let i = 0; i < q.count; i++) {
    const u = q.getX(i) * 2, v = 0.5 - q.getY(i), rand = 1 - Math.pow(Math.abs(u), 5), kop = Math.min(1, v * 14), voet = 1 - Math.pow(Math.max(0, (v - 0.86) / 0.14), 3);
    const top = lerp(1.2, 0.98, Math.min(1, v * 1.15)) + Math.sin(v * 9 + u * 2) * 0.012 + Math.sin(u * 7 + v * 4) * 0.01; q.setXYZ(i, bx + u * (0.7 + 0.08 * (1 - rand)), lerp(0.5, top, Math.pow(rand, 0.55) * (0.72 + 0.28 * kop) * (0.35 + 0.65 * voet)), lerp(z0, z1, v));
  }
  g.computeVertexNormals(); k.voeg(g, '#ffffff', { v: 0.012 }); k.doos(1.5, 0.3, 2.2, '#e8e8e8', { p: [bx, 0.6, bz + 0.12], v: 0.02 });
}
export function maakKamer() {
  const s = new THREE.Scene(), rng = maakRng(314), b = new Bouwer(rng), vuurstof = new Bouwer(rng); s.background = new THREE.Color('#070a1c'); s.fog = new THREE.FogExp2('#101838', 0.012);
  // vloer van brede planken, muren van leem met balken
  for (let i = 0; i < 12; i++) { const x = -B + (i + 0.5) * (B * 2 / 12); let z = -D; while (z < 7) { const l = 2 + rng() * 2.4; b.doos(B * 2 / 12 - 0.025, 0.12, l - 0.03, '#7a5238', { p: [x, -0.06, z + l / 2], vh: 0.42, v: 0.05 }); z += l; } }
  const raam = { x: 0.95, y: 2.35, w: 1.3, h: 1.65 }, muur = '#b89f82', vak = (x0, x1, y0, y1) => b.doos(x1 - x0, y1 - y0, 0.3, muur, { p: [(x0 + x1) / 2, (y0 + y1) / 2, -D - 0.15], n: [5, 5, 1], v: 0.05 });
  vak(-B, raam.x - raam.w / 2, 0, H); vak(raam.x + raam.w / 2, B, 0, H); vak(raam.x - raam.w / 2, raam.x + raam.w / 2, 0, raam.y - raam.h / 2); vak(raam.x - raam.w / 2, raam.x + raam.w / 2, raam.y + raam.h / 2, H);
  for (const k of [-1, 1]) b.doos(0.3, H, D + 7, muur, { p: [k * (B + 0.15), H / 2, (7 - D) / 2], n: [1, 6, 12], v: 0.05 });
  b.doos(B * 2, 0.2, D + 7, '#6b4a34', { p: [0, H + 0.1, (7 - D) / 2], n: [8, 1, 8], v: 0.1 }); for (let i = 0; i < 6; i++) b.balk([-B, H - 0.15, -D + 0.5 + i * 1.7], [B, H - 0.15 + (rng() - 0.5) * 0.08, -D + 0.5 + i * 1.7], 0.3, HOUT, { v: 0.08 });
  for (const x of [-B + 0.1, -0.15]) b.balk([x, 0, -D + 0.03], [x + (rng() - 0.5) * 0.08, H, -D + 0.03], 0.22, HOUT, { v: 0.07 }); b.balk([-B, 1.15, -D + 0.02], [0.2, 1.15, -D + 0.02], 0.16, HOUT); b.balk([-B, 3.45, -D + 0.02], [0.2, 3.45, -D + 0.02], 0.2, HOUT); b.balk([-B, 3.4, -D + 0.02], [-0.15, 1.2, -D + 0.02], 0.13, HOUT);
  // rechts van het raam is de muur leeg: met balken leek het net een deur achter het bed
  for (const k of [-1, 1]) for (const z of k > 0 ? [1.6, 3.8] : [-1.4, 1, 3.4]) b.balk([k * (B - 0.03), 0, z], [k * (B - 0.03), H, z], 0.22, HOUT, { v: 0.07 }); for (const k of [-1, 1]) b.doos(0.1, 0.32, D + 7, HOUT, { p: [k * (B - 0.03), 0.16, (7 - D) / 2] });
  // raamkozijn, roeden, vensterbank en gordijnen
  const { x: rx, y: ry, w: rw, h: rh } = raam; for (const k of [-1, 1]) { b.doos(0.12, rh + 0.2, 0.42, HOUT, { p: [rx + k * (rw / 2 + 0.02), ry, -D - 0.08] }); b.doos(rw + 0.26, 0.12, 0.42, HOUT, { p: [rx, ry + k * (rh / 2 + 0.02), -D - 0.08] }); } b.doos(0.06, rh, 0.07, HOUT, { p: [rx, ry, -D - 0.12] }); b.doos(rw, 0.06, 0.07, HOUT, { p: [rx, ry + 0.12, -D - 0.12] }); b.doos(rw + 0.5, 0.1, 0.5, '#6b4630', { p: [rx, ry - rh / 2 - 0.08, -D + 0.12] });
  b.balk([rx - rw / 2 - 0.5, ry + rh / 2 + 0.28, -D + 0.22], [rx + rw / 2 + 0.5, ry + rh / 2 + 0.28, -D + 0.22], 0.06, '#c79a4a', { rond: true });
  b.buis(0.13, 0.1, 0.2, '#b5653f', { p: [rx - 0.4, ry - rh / 2 + 0.07, -D + 0.16] }); for (let i = 0; i < 7; i++) b.balk([rx - 0.4, ry - rh / 2 + 0.15, -D + 0.16], [rx - 0.4 + Math.sin(i * 0.9) * 0.2, ry - rh / 2 + 0.42 + (i % 3) * 0.07, -D + 0.16 + Math.cos(i * 0.9) * 0.1], 0.04, '#5f8a4a', { rond: true, top: 0.005 });
  // haard met schouw tegen de linkermuur
  const hx = -B + 0.55, hz = -1.7; for (let y = 0; y < 8; y++) for (const z of [-0.95, 0.95]) b.doos(1.05, 0.24, 0.42, '#8b8190', { p: [hx, 0.13 + y * 0.25, hz + z + (y % 2) * 0.03], vh: 0.35 }); for (let i = 0; i < 9; i++) b.doos(0.12, 0.24, 0.26, '#6f6676', { p: [hx - 0.45, 0.14 + (i % 3) * 0.6 + 0.2, hz - 0.6 + i * 0.15], vh: 0.4 });
  b.doos(1.02, 2, 1.6, '#1a1416', { p: [hx - 0.6, 1, hz], v: 0.02 }); b.doos(1.25, 0.2, 2.6, '#6b4630', { p: [hx + 0.05, 2.12, hz] }); b.voeg(new THREE.CylinderGeometry(0.62, 1.32, H - 2.2, 4, 3), '#a58f7a', { p: [hx - 0.15, 2.2 + (H - 2.2) / 2, hz], r: [0, Math.PI / 4, 0], s: [0.72, 1, 1.05], v: 0.06 }); b.doos(1.5, 0.08, 2.5, '#77707f', { p: [hx + 0.2, 0.03, hz], v: 0.09 });
  for (const [a, z] of [[0.35, -0.3], [-0.4, 0.25], [0.1, 0]]) b.balk([hx + 0.1 - a * 0.4, 0.17, hz - 0.45 + z * 0.3], [hx + 0.1 + a * 0.4, 0.3, hz + 0.45 + z * 0.3], 0.17, '#4a2f22', { rond: true });
  for (let i = 0; i < 9; i++) vuurstof.bol(0.08 + rng() * 0.06, '#ff6a1e', { p: [hx + 0.1 + (rng() - 0.5) * 0.4, 0.17, hz + (rng() - 0.5) * 0.7], g: 2.4 });
  b.balk([hx + 0.15, 1.85, hz], [hx + 0.15, 1.35, hz], 0.03, '#2b2a33', { rond: true }); b.voeg(new THREE.SphereGeometry(0.3, 14, 9, 0, 6.3, 1.1, 2), '#2b2a33', { p: [hx + 0.15, 1.2, hz] }); b.voeg(new THREE.TorusGeometry(0.27, 0.03, 6, 18), '#3b3a46', { p: [hx + 0.15, 1.33, hz], r: [Math.PI / 2, 0, 0] });
  [['#d9a94a', 0.2, -0.9], ['#6f8fb5', 0.26, -0.5], ['#b5653f', 0.18, 0.45], ['#e8dcc0', 0.3, 0.85]].forEach(([k, h, z]) => b.buis(0.1, 0.12, h, k, { p: [hx + 0.28, 2.22 + h / 2, hz + z], z: 10 }));
  // bed langs de rechterwand, met kussen
  const bx = B - 0.85, bz = -1.75; for (const [z, h] of [[-1.72, 1.02], [1.3, 0.72]]) { b.doos(1.55, h - 0.3, 0.12, '#a5714a', { p: [bx, h / 2 + 0.15, bz + z], v: 0.02 }); for (const k of [-1, 1]) { b.balk([bx + k * 0.75, 0, bz + z], [bx + k * 0.75, h + 0.18, bz + z], 0.13, '#8a5b3a', { rond: true }); b.bol(0.09, '#c79a4a', { p: [bx + k * 0.75, h + 0.24, bz + z], d: 2 }); } } for (const k of [-1, 1]) b.doos(0.1, 0.32, 3, '#8a5b3a', { p: [bx + k * 0.72, 0.42, bz - 0.2] });
  b.doos(1.36, 0.28, 2.95, '#e6dcc6', { p: [bx, 0.6, bz - 0.2], n: [4, 1, 6] }); b.voeg(new THREE.SphereGeometry(0.5, 16, 10), '#f3ead6', { p: [bx, 0.86, bz - 1.3], s: [1.1, 0.34, 0.6], v: 0.02 });
  // tafeltje met kaars, brood en kruik; krukje; ton; kist
  const tx = -1.65, tz = -2.85; b.buis(0.62, 0.62, 0.1, '#80543a', { p: [tx, 0.92, tz], z: 18 }); b.buis(0.1, 0.16, 0.9, HOUT, { p: [tx, 0.45, tz] }); b.voeg(new THREE.SphereGeometry(0.2, 12, 8), '#c98a4a', { p: [tx + 0.2, 1.03, tz + 0.2], s: [1.2, 0.6, 0.8] }); b.buis(0.12, 0.15, 0.34, '#7a93b5', { p: [tx - 0.3, 1.13, tz - 0.05], z: 12 }); b.buis(0.05, 0.05, 0.24, '#f4ead0', { p: [tx + 0.12, 1.1, tz - 0.22], g: 0.25 });
  // plank met potten, kruiden aan de balk, schilderijtje
  b.doos(1.5, 0.07, 0.34, '#6b4630', { p: [-1.6, 2.35, -D + 0.2] }); for (let i = 0; i < 6; i++) b.buis(0.1, 0.11, 0.2 + (i % 3) * 0.07, ['#b5653f', '#7a93b5', '#5f8a6a', '#d9a94a', '#9a7ab5', '#e0d5bd'][i], { p: [-2.2 + i * 0.24, 2.49 + (i % 3) * 0.035, -D + 0.2], z: 10 });
  for (let i = 0; i < 4; i++) { const x = -2.2 + i * 1.35, z = -D + 2.2; b.balk([x, H - 0.3, z], [x, H - 0.6, z], 0.03, '#c9b48a'); for (let j = 0; j < 7; j++) b.balk([x, H - 0.55, z], [x + Math.sin(j) * 0.2, H - 1.05 - (j % 3) * 0.08, z + Math.cos(j) * 0.14], 0.07, ['#6f8a4a', '#8a6fa5', '#a58a4a', '#5f7a5a'][i], { rond: true, top: 0.012 }); }
  pompoen(b, B - 0.55, 0.25, 0.35, 0.3, rng); pompoen(b, B - 1.0, 0.18, 0.62, 0.2, rng);
  s.add(b.mesh(VERF)); const kool = VERF.clone(); kool.onBeforeCompile = VERF.onBeforeCompile; const gm = vuurstof.mesh(VERF, { schaduw: false }); s.add(gm);
  // alles in de kleur van de bewoner: kleed, deken, gordijnen
  const kleurmat = new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }), k = new Bouwer(maakRng(5));
  k.voeg(new THREE.CylinderGeometry(1.75, 1.75, 0.03, 40), '#ffffff', { p: [0.05, 0.02, 0.2], v: 0.03 }); dekbed(k, bx, bz);
  for (const z of [-1, 1]) for (let i = 0; i < 5; i++) k.buis(0.085, 0.1, rh + 0.55, '#ffffff', { p: [rx + z * (rw / 2 + 0.08 + i * 0.09), ry - 0.02, -D + 0.2 + (i % 2) * 0.06], z: 8, vh: 0.25 });
  const stof = k.mesh(kleurmat); s.add(stof);
  const r = new Bouwer(maakRng(6)); for (const [q, d, kl] of [[1.5, 0.05, '#f1e4c4'], [1.1, 0.03, '#f1e4c4'], [0.5, 0.05, '#f1e4c4']]) r.voeg(new THREE.TorusGeometry(q, d, 4, 44), kl, { p: [0.05, 0.035, 0.2], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.3] }); s.add(r.mesh());
  // sterrentoren: kijker en hemelbol, alleen zichtbaar als deze kamer de toren is
  const toren = new THREE.Group(), q = new Bouwer(maakRng(7)); for (const a of [0, 2.1, 4.2]) q.balk([0.55 + Math.sin(a) * 0.55, 0, -2.1 + Math.cos(a) * 0.55], [0.55, 1.35, -2.1], 0.09, HOUT, { rond: true }); q.balk([0.35, 1.05, -1.35], [0.95, 2.05, -3.1], 0.34, '#c79a45', { rond: true, top: 0.24, z: 14, g: 0.08 }); q.balk([0.3, 0.96, -1.2], [0.38, 1.1, -1.45], 0.22, '#e8c471', { rond: true, z: 12, g: 0.15 }); q.balk([0.93, 2.0, -3.0], [0.97, 2.12, -3.2], 0.56, '#e8c471', { rond: true, z: 14, g: 0.15 });
  q.voeg(new THREE.SphereGeometry(0.42, 18, 12), '#2f4a8a', { p: [-1.2, 1.25, -2.5], g: 0.15 }); for (const a of [0, 0.9, 1.9]) q.voeg(new THREE.TorusGeometry(0.55, 0.025, 6, 32), '#e8c471', { p: [-1.2, 1.25, -2.5], r: [a, a * 0.7, 0], g: 0.3 }); q.balk([-1.2, 0, -2.5], [-1.2, 0.75, -2.5], 0.12, HOUT, { rond: true }); toren.add(q.mesh()); s.add(toren);
  // het raam zelf en de maanstraal die naar binnen valt
  const glas = new THREE.Mesh(new THREE.PlaneGeometry(rw + 0.1, rh + 0.1), new THREE.MeshBasicMaterial({ map: uitzicht(), fog: false })); glas.position.set(rx, ry, -D - 0.29); s.add(glas);
  const straal = new THREE.Group(), sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float a; void main(){ float e=smoothstep(0.,.3,u.x)*smoothstep(1.,.7,u.x); gl_FragColor=vec4(vec3(.42,.58,1.)*e*pow(u.y,1.4)*a*.12,1.); }' });
  for (let i = 0; i < 5; i++) { const g = new THREE.BufferGeometry(), dx = (i - 2) * 0.13, Y = ry - rh / 2 + (i / 4) * rh; g.setAttribute('position', new THREE.Float32BufferAttribute([rx - rw / 2, Y, -D, rx + rw / 2, Y, -D, rx - 1.7 - rw * 0.7 + dx, 0.05, 0.4 + i * 0.35, rx - 1.7 + rw * 0.7 + dx, 0.05, 0.4 + i * 0.35], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 1, 2, 3]); straal.add(new THREE.Mesh(g, sm)); } s.add(straal);
  // licht: maan met schaduw, haardvuur, kaars en wat blauw rondom
  const maan = new THREE.SpotLight('#a9c2ff', 160, 16, 0.5, 0.5, 1.6); maan.position.set(rx + 1.1, 5.1, -D - 4.2); maan.target.position.set(rx - 1.1, 0.2, 0.7); maan.castShadow = true; maan.shadow.mapSize.setScalar(1024); maan.shadow.bias = -0.002; maan.shadow.normalBias = 0.05; s.add(maan, maan.target);
  const haard = new THREE.PointLight('#ff8a3c', 0, 13, 1.5); haard.position.set(hx + 0.85, 0.95, hz + 0.15); s.add(haard);
  const kaars = new THREE.PointLight('#ffb765', 0, 7, 1.6); kaars.position.set(tx + 0.12, 1.65, tz + 0.15); s.add(kaars);
  const voor = new THREE.PointLight('#ffb25a', 0, 12, 1.4); voor.position.set(0, 1.4, 3.4); s.add(voor);
  const omg = new THREE.HemisphereLight('#6f8ae0', '#3a2a3a', 1); s.add(omg);
  const vlam = Array.from({ length: 9 }, (_, i) => { const v = gloedSprite(['#ff6a1a', '#ff9a30', '#ffd070'][i % 3], 0.6, 1.3); s.add(v); return v; }), kv = gloedSprite('#ffc060', 0.55, 1.5), hg = gloedSprite('#ff8030', 3.6, 0.5); kv.position.set(tx + 0.12, 1.3, tz - 0.22); hg.position.set(hx + 0.4, 0.8, hz); s.add(kv, hg);
  // stofjes die in de maanstraal zweven
  const n = 60, sp = new Float32Array(n * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const stofjes = new THREE.Points(sg, new THREE.PointsMaterial({ map: gloedTex(), color: '#c9d8ff', size: 0.06, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); s.add(stofjes);
  let warm = 1; const doel = { vuur: 1, lamp: 0 }, nu = { vuur: 1, lamp: 0 };
  return {
    s, bed: { x: bx, y: 0.86, z: bz - 1.18 }, voor, maan,
    zet({ kleur = '#a33', vuur = 1, lamp = 0, toren: tt = false, rood = 0 }) { kleurmat.color.set(kleur).multiplyScalar(0.8); toren.visible = tt; doel.vuur = nu.vuur = vuur; doel.lamp = nu.lamp = lamp; warm = 1 - rood; maan.color.set(rood ? '#ff9a86' : '#a9c2ff'); },
    dim(v) { doel.vuur = v; }, lamp(v) { doel.lamp = v; },
    tik(dt, t) {
      for (const q of ['vuur', 'lamp']) nu[q] += (doel[q] - nu[q]) * Math.min(1, dt * 4); const f = nu.vuur * (0.88 + 0.12 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.05 * Math.sin(t * 23));
      haard.intensity = f * 30; kaars.intensity = nu.vuur * (7 + Math.sin(t * 13) * 0.6); voor.intensity = nu.lamp * (13 + Math.sin(t * 11) * 0.7); omg.intensity = 1.15 + nu.vuur * 0.35; kv.material.opacity = nu.vuur; hg.material.opacity = f * 0.55; gm.visible = nu.vuur > 0.1;
      vlam.forEach((v, i) => { const u = (t * (0.9 + (i % 4) * 0.13) + i / 9) % 1; v.position.set(hx + 0.22 + Math.sin(i * 7 + t * 2) * 0.1, 0.25 + u * 0.85, hz + Math.sin(i * 2.4) * 0.35 * (1 - u * 0.6)); v.scale.setScalar(lerp(0.75, 0.12, u)); v.material.opacity = f * klem(u * 6) * (1 - u) * 1.1; });
      for (let i = 0; i < n; i++) { const u = ((i * 0.618) % 1), w = ((i * 0.377 + t * 0.012) % 1); sp[i * 3] = rx - u * 2.6 + Math.sin(t * 0.4 + i) * 0.3; sp[i * 3 + 1] = lerp(2.6, 0.2, w) + Math.sin(t * 0.5 + i * 2) * 0.15; sp[i * 3 + 2] = -D + 0.4 + u * 3.6 + Math.cos(t * 0.3 + i) * 0.2; } sg.attributes.position.needsUpdate = true;
    },
  };
}
