// Zestien eenvoudige huizen, met een deur die open kan en ramen die aan en uit gaan.
import * as THREE from 'three';
import { Bouwer, VERF, BOUWVERF, STEEN, PAN, PLANK, BLOK, maakRng, lerp, klem, gloedSprite, terugveer } from './util.js';
import { hoogte } from './land.js';

// Plekken: twee rijen in een boog, als in een theater. De achterste rij staat hoger en tussen de voorste
// huizen in, en alle gevels kijken naar de camera. Zo is elk huis in één beeld te zien.
export const PLEKKEN = (() => {
  const g = Math.PI / 180, rij = (l, ring, rx, rz, z0) => l.map((a) => ({ x: Math.sin((180 + a) * g) * rx, z: Math.cos((180 + a) * g) * rz + z0, ring, a: 180 + a }));
  return [...rij([-10.5, 10.5, -31.5, 31.5, -52.5, 52.5, -73.5, 73.5], 0, 15.4, 14.6, -0.4), ...rij([0, -21, 21, -42, 42, -63, 63, 82], 1, 22.6, 21.6, -0.6)].map((p) => {
    if (Math.abs(p.a - 180) === 73.5) { p.x *= 1.09; p.z += 1.5; } // de buitenste twee staan iets verder weg, zodat ze hun buren niet raken
    p.y = hoogte(p.x, p.z); p.draai = Math.atan2(-p.x * 0.6, 24 - p.z); return p;
  });
})();

// Een eenvoudig huisje met rustige, lichte muren. De kleur van de speler zit in de deur, de luiken en de bloembak.
export function maakHuis(nr, kleur) {
  const rng = maakRng(100 + nr * 17), g = new THREE.Group(), b = new Bouwer(rng), ruit = new Bouwer(rng), type = ['punt', 'trap', 'klok'][nr % 3];
  const w = 3.7, d = 3.5, h = 2.75, dh = 2.15, front = d / 2, top = h, W = w / 2, wit = '#fffaf0', kl = new THREE.Color(kleur), zacht = kl.clone().lerp(new THREE.Color('#b9a489'), 0.22), muur = new THREE.Color('#efe0c4').lerp(kl, 0.36), dak = new THREE.Color(['#7d6a62', '#8a6a5a', '#6f6a74'][nr % 3]).lerp(kl, 0.2), glad1 = { v: 0.012, vh: 0 }, M = [PLANK, STEEN, STEEN][nr % 3], mg = { ...glad1, g: M }, pan = { ...glad1, g: PAN };
  const vlak = (punten, dik, z, kleur2) => b.voeg(new THREE.ExtrudeGeometry(new THREE.Shape(punten.map((q) => new THREE.Vector2(...q))), { depth: dik, bevelEnabled: false }), kleur2, { p: [0, 0, z], ...mg });
  b.doos(w + 0.24, 0.62, d + 0.24, '#a39a8c', { p: [0, 0.16, 0], ...glad1, g: BLOK }); b.doos(w + 0.3, 0.07, d + 0.3, '#c4b9a6', { p: [0, 0.49, 0], ...glad1 }); b.doos(w, h, d, muur, { p: [0, h / 2, 0], ...mg });
  if (M === PLANK) for (const k of [-1, 1]) for (const z of [front, -front]) b.doos(0.2, h, 0.2, wit, { p: [k * (W - 0.03), h / 2 + 0.1, z * 0.99], ...glad1 }); // witte hoekplanken
  // dak: twee gladde vlakken met een nok
  const over = type === 'punt' ? 0.3 : 0, half = W + 0.28, hell = Math.atan2(dh, W), lang = half / Math.cos(hell), L = d + over * 2 - (type === 'punt' ? 0 : 0.35);
  vlak([[-W, top], [W, top], [0, top + dh]], type === 'punt' ? d : d - 0.3, -front, muur);
  for (const k of [-1, 1]) b.doos(lang, 0.2, L, dak, { p: [k * half / 2, top + dh - (dh * half) / W / 2 + 0.12, type === 'punt' ? 0 : -0.175], r: [0, 0, -k * hell], ...pan });
  for (let i = 0, n = Math.round(L / 0.42); i < n; i++) b.buis(0.2, 0.175, L / n + 0.03, dak.clone().multiplyScalar(0.86 + (i % 2) * 0.1), { p: [0, top + dh + 0.15, -L / 2 + (i + 0.5) * (L / n) + (type === 'punt' ? 0 : -0.175)], r: [Math.PI / 2, 0, 0], z: 9, ...glad1 }); // vorstpannen
  b.buis(0.1, 0.1, L + 0.02, dak, { p: [0, top + dh + 0.16, type === 'punt' ? 0 : -0.175], r: [Math.PI / 2, 0, 0], z: 8, ...glad1 });
  let H = top + dh + 0.25;
  if (type === 'trap') { // trapgevel
    const n = 4, P = [[-W - 0.1, 0.2], [W + 0.1, 0.2]]; let x = W + 0.1, y = top - 0.1; const sb = (x - 0.5) / n, sh = (dh + 0.45) / n, Q = [[x, y]];
    for (let i = 0; i < n; i++) { Q.push([x, y + sh]); for (const k of [-1, 1]) b.doos(sb + 0.12, 0.13, 0.46, wit, { p: [k * (x - sb / 2), y + sh + 0.05, front + 0.02], ...glad1 }); x -= sb; y += sh; Q.push([x, y]); }
    Q.push([x, y + 0.35]); b.doos(x * 2 + 0.16, 0.13, 0.46, wit, { p: [0, y + 0.4, front + 0.02], ...glad1 }); vlak([...P, ...Q, ...Q.slice().reverse().map(([a, c]) => [-a, c])], 0.32, front - 0.14, muur); H = y + 0.5;
  } else if (type === 'klok') { // ronde klokgevel
    const X = W + 0.1, t = top + dh + 0.45, sh = new THREE.Shape(); sh.moveTo(-X, 0.2); sh.lineTo(X, 0.2); sh.lineTo(X, top); sh.quadraticCurveTo(X, top + 0.6, X * 0.6, top + 0.8); sh.quadraticCurveTo(X * 0.46, top + 1, X * 0.46, top + dh * 0.7); sh.quadraticCurveTo(X * 0.42, t, 0, t); sh.quadraticCurveTo(-X * 0.42, t, -X * 0.46, top + dh * 0.7); sh.quadraticCurveTo(-X * 0.46, top + 1, -X * 0.6, top + 0.8); sh.quadraticCurveTo(-X, top + 0.6, -X, top);
    b.voeg(new THREE.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: false, curveSegments: 10 }), muur, { p: [0, 0, front - 0.14], ...mg }); const pt = sh.getPoints(10).filter((q) => q.y >= top - 0.01); for (let i = 1; i < pt.length; i++) b.balk([pt[i - 1].x, pt[i - 1].y, front + 0.04], [pt[i].x, pt[i].y, front + 0.04], 0.15, wit, { dik2: 0.44, v: 0 }); H = t + 0.1;
  } else for (const k of [-1, 1]) b.balk([k * (W + 0.3), top - 0.36, front + 0.32], [0, top + dh + 0.06, front + 0.32], 0.17, wit, { v: 0 }); // witte daklijst
  const vz = type === 'punt' ? front : front + 0.18;
  // schoorsteen
  const sx = (nr % 2 ? -1 : 1) * W * 0.52, sy = top + dh * 0.62; b.doos(0.52, 1.5, 0.52, '#a8664c', { p: [sx, sy, -d * 0.2], ...glad1, g: STEEN }); b.doos(0.66, 0.12, 0.66, '#8d5441', { p: [sx, sy + 0.76, -d * 0.2], ...glad1 }); for (const k of [-0.13, 0.13]) b.buis(0.1, 0.12, 0.3, '#b9694a', { p: [sx + k, sy + 0.95, -d * 0.2], z: 9, ...glad1 }); const rook = new THREE.Vector3(sx, sy + 1.1, -d * 0.2);
  // deur met lijst en stoep
  const kant = nr % 2 ? 1 : -1, dx = kant * w * 0.22, HOUTD = zacht, deurB = new Bouwer(rng);
  deurB.doos(0.98, 1.72, 0.1, HOUTD, { p: [0.5, 0.88, 0], ...glad1 }); [0.45, 1.25].forEach((y) => deurB.doos(0.66, 0.5, 0.05, zacht.clone().multiplyScalar(0.84), { p: [0.5, y, 0.05], ...glad1 })); deurB.doos(0.5, 0.34, 0.05, '#ffcf86', { p: [0.5, 1.28, 0.065], g: 0.5, v: 0 }); for (const k of [-0.09, 0.09]) deurB.doos(0.035, 0.36, 0.03, zacht, { p: [0.5 + k, 1.28, 0.095], v: 0 }); deurB.doos(0.24, 0.07, 0.03, '#e0b04a', { p: [0.5, 0.92, 0.07], v: 0, g: 0.1 }); deurB.bol(0.07, '#ffce5a', { p: [0.87, 0.88, 0.12], d: 2, g: 0.3 });
  const deur = new THREE.Group(); deur.add(deurB.mesh()); deur.position.set(dx - 0.5, 0.2, vz + 0.08); g.add(deur);
  b.doos(1.0, 1.74, 0.05, '#1b1210', { p: [dx, 1.08, vz + 0.01] }); for (const k of [-1, 1]) b.doos(0.15, 1.86, 0.2, wit, { p: [dx + k * 0.58, 1.12, vz + 0.06], ...glad1 }); b.doos(1.44, 0.17, 0.24, wit, { p: [dx, 2.08, vz + 0.07], ...glad1 }); b.doos(1.6, 0.18, 0.72, '#cbbfad', { p: [dx, 0.1, vz + 0.4], ...glad1 }); b.doos(1.9, 0.1, 0.42, '#b3a896', { p: [dx, 0.05, vz + 0.86], ...glad1 });
  // een afdakje met pannen boven de deur, en een lantaarntje ernaast
  b.doos(1.62, 0.08, 0.62, dak, { p: [dx, 2.36, vz + 0.36], r: [0.42, 0, 0], ...glad1 }); for (let i = 0; i < 6; i++) b.doos(0.24, 0.05, 0.64, dak.clone().multiplyScalar(0.9 + (i % 2) * 0.18), { p: [dx - 0.675 + i * 0.27, 2.42, vz + 0.36], r: [0.42, 0, 0], ...glad1 }); for (const k of [-0.62, 0.62]) b.balk([dx + k, 2.0, vz + 0.06], [dx + k, 2.24, vz + 0.52], 0.07, wit, { v: 0 });
  b.balk([dx + kant * 0.86, 1.72, vz], [dx + kant * 0.86, 1.76, vz + 0.2], 0.045, '#3a342f', { v: 0 }); b.voeg(new THREE.ConeGeometry(0.11, 0.1, 6), '#3a342f', { p: [dx + kant * 0.86, 1.7, vz + 0.2], v: 0 }); ruit.buis(0.07, 0.055, 0.17, '#ffc25e', { p: [dx + kant * 0.86, 1.57, vz + 0.2], z: 6, g: 1.3, v: 0 }); b.buis(0.06, 0.06, 0.03, '#3a342f', { p: [dx + kant * 0.86, 1.47, vz + 0.2], z: 6, v: 0 });
  // ramen: één groot beneden en één klein in de top
  const raam = (x, y, rw, rh) => { b.doos(rw + 0.24, rh + 0.24, 0.1, wit, { p: [x, y, vz + 0.03], ...glad1 }); for (const i of [-1, 1]) for (const j of [-1, 1]) ruit.doos(rw / 2 - 0.05, rh / 2 - 0.05, 0.05, j > 0 ? '#ffbe62' : '#ffa544', { p: [x + (i * rw) / 4, y + (j * rh) / 4, vz + 0.08], g: 1.3, v: 0 }); b.doos(rw + 0.4, 0.12, 0.26, wit, { p: [x, y - rh / 2 - 0.12, vz + 0.12], ...glad1 }); };
  // de kleur van de speler zit in de deur, de luiken en de bloembak
  for (const k of [-1, 1]) { const x = -kant * w * 0.22 + k * 0.74; b.doos(0.34, 1.2, 0.07, zacht, { p: [x, 1.4, vz + 0.05], ...glad1 }); for (let i = 0; i < 8; i++) b.doos(0.25, 0.055, 0.05, zacht.clone().multiplyScalar(1.14), { p: [x, 0.95 + i * 0.13, vz + 0.095], r: [0.5, 0, 0], ...glad1 }); for (const y of [0.92, 1.88]) b.doos(0.12, 0.05, 0.03, '#3a342f', { p: [x + k * 0.1, y, vz + 0.11], v: 0 }); } b.doos(1.3, 0.2, 0.26, zacht, { p: [-kant * w * 0.22, 0.72, vz + 0.18], ...glad1 }); { const BL = ['#fff3e2', '#ff9fb2', '#ffd873', '#e9a7ff'][nr % 4]; for (let i = 0; i < 9; i++) { const x = -kant * w * 0.22 - 0.54 + i * 0.135; b.bol(0.09 + (i % 3) * 0.015, i % 2 ? '#6f9a48' : '#82ad58', { p: [x, 0.86, vz + 0.2 + (i % 2) * 0.05], d: 1, v: 0.05 }); if (i % 2 === 0) b.bol(0.055, BL, { p: [x + 0.03, 0.97 + (i % 4) * 0.02, vz + 0.24], d: 1, v: 0, g: 0.05 }); } }
  raam(-kant * w * 0.22, 1.4, 0.95, 0.95); raam(0, top + dh * 0.3, 0.66, 0.72);
  // klimop of een struik langs de muur, een ton of houtstapel opzij: elk huis is net even anders
  if (nr % 4 === 1 || nr % 4 === 2) { const s = -kant; for (let i = 0; i < 46; i++) { const u = rng(), y = 0.3 + u * 2.7, x = s * (W - 0.05 - (1 - u) * 0.28 * rng()); b.bol(0.1 + rng() * 0.07, ['#5c8a44', '#6d9a4c', '#4d7a3e'][i % 3], { p: [x, y, vz + 0.02 + rng() * 0.05], s: [1, 1, 0.45], d: 0, vh: 0.2 }); } }
  if (nr % 4 === 0) { b.buis(0.3, 0.27, 0.66, '#8a5f3e', { p: [-kant * (W + 0.14), 0.34, vz + 0.5], z: 12, v: 0.05 }); for (const y of [0.16, 0.52]) b.buis(0.315, 0.315, 0.05, '#4a4650', { p: [-kant * (W + 0.14), y, vz + 0.5], z: 12, v: 0 }); b.voeg(new THREE.TorusGeometry(0.285, 0.03, 6, 18), '#6f4a30', { p: [-kant * (W + 0.14), 0.69, vz + 0.5], r: [Math.PI / 2, 0, 0], v: 0 }); b.buis(0.27, 0.27, 0.03, '#5d8fb0', { p: [-kant * (W + 0.14), 0.685, vz + 0.5], z: 18, v: 0 }); } // het water ligt net boven de ton, anders flikkert het
  if (nr % 4 === 3) for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const x = -kant * (W - 0.62) + (i - (3 - r) / 2) * 0.24, y = 0.13 + r * 0.2; b.buis(0.115, 0.115, 0.5, '#7a5236', { p: [x, y, vz + 0.66], r: [Math.PI / 2, 0, 0], z: 8, vh: 0.2 }); b.buis(0.092, 0.092, 0.02, '#dcb583', { p: [x, y, vz + 0.92], r: [Math.PI / 2, 0, 0], z: 8, v: 0 }); }
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const r = 0.26 + rng() * 0.14; b.bol(r, ['#5f8c42', '#76a14f'][i % 2], { p: [k * (W + 0.2 + rng() * 0.15), r * 0.7, front - 0.3 - i * 0.55], s: [1, 0.85, 1], d: 2, vh: 0.15 }); }
  // stapstenen naar het plein
  for (let i = 0; i < 3; i++) b.buis(0.34 + rng() * 0.06, 0.38, 0.1, '#b9ae9b', { p: [dx + (rng() - 0.5) * 0.25, 0.09, vz + 1.45 + i * 0.72], r: [0, rng() * 3, 0], z: 7, s: [1.15, 1, 0.8], vh: 0.12 });
  g.add(b.mesh(BOUWVERF)); const rmat = VERF.clone(), licht = { value: 0 }, aan = { value: 1 }; // eigen lichtstand per huis
  rmat.onBeforeCompile = (s) => { VERF.onBeforeCompile(s); s.uniforms.uLicht = licht; s.uniforms.uAan = aan;
    s.fragmentShader = 'uniform float uAan;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(.03,.04,.08), diffuseColor.rgb, uAan);'); };
  rmat.customProgramCacheKey = () => 'verfruit'; g.add(ruit.mesh(rmat, { schaduw: false }));
  // Lichtplas op de grond en gloed bij het raam.
  const plas = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 5.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gloedSprite('#fff', 1).material.map, color: '#ff8c32', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 })); plas.position.set(0, 0.16, front + 1.7); g.add(plas);
  const gr = gloedSprite('#ff9030', 4.5); gr.position.set(-kant * w * 0.22, 1.5, vz + 0.6); g.add(gr);

  const P = PLEKKEN[nr]; g.position.set(P.x, P.y - 0.1, P.z); g.rotation.y = P.draai;
  g.updateMatrixWorld(true);
  const voor = g.localToWorld(new THREE.Vector3(dx, 0, front + 1.7)), drempel = g.localToWorld(new THREE.Vector3(dx, 0, front + 0.3)), binnen = g.localToWorld(new THREE.Vector3(dx, 0, front - 1));
  let doel = 1, nu = 0, groei = 0, dd = 0, dn = 0;
  return {
    nr, groep: g, hoog: H, front, voor, drempel, binnen, deur,
    rook: () => g.localToWorld(rook.clone()),
    zetLicht(v, nuMeteen) { doel = v; if (nuMeteen) nu = v; }, get licht() { return nu; },
    zetDeur(open) { dd = open ? 1 : 0; },
    zetGroei(v) { groei = v; const k = Math.max(0.001, v); g.scale.set(k < 1 ? lerp(0.6, 1, terugveer(klem(k))) : 1, terugveer(klem(k)) || 0.001, k < 1 ? lerp(0.6, 1, terugveer(klem(k))) : 1); g.visible = v > 0.01; },
    get groei() { return groei; },
    tik(dt, t, nacht) {
      nu += (doel - nu) * Math.min(1, dt * 2.2); dn += (dd - dn) * Math.min(1, dt * 7);
      const fl = 1 + 0.05 * Math.sin(t * 7 + nr * 3) + 0.03 * Math.sin(t * 17.3 + nr);
      aan.value = klem(nu * 1.6) * lerp(0.3, 1, klem(nacht * 2)); licht.value = nu * fl * lerp(0.02, 1.5, nacht); deur.rotation.y = -dn * 1.9;
      plas.material.opacity = nu * 0.42 * nacht * fl; gr.material.opacity = nu * nacht * 0.4 * fl;
    },
  };
}
