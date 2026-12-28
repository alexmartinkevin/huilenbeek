// Zestien eenvoudige huizen, met een deur die open kan en ramen die aan en uit gaan.
import * as THREE from 'three';
import { Bouwer, VERF, maakRng, lerp, klem, gloedSprite, terugveer } from './util.js';
import { hoogte } from './land.js';

// Plekken: twee rijen in een boog, als in een theater. De achterste rij staat hoger en tussen de voorste
// huizen in, en alle gevels kijken naar de camera. Zo is elk huis in één beeld te zien.
export const PLEKKEN = (() => {
  const g = Math.PI / 180, rij = (l, ring, rx, rz, z0) => l.map((a) => ({ x: Math.sin((180 + a) * g) * rx, z: Math.cos((180 + a) * g) * rz + z0, ring, a: 180 + a }));
  return [...rij([-10.5, 10.5, -31.5, 31.5, -52.5, 52.5, -73.5, 73.5], 0, 15.4, 14.6, -0.4), ...rij([0, -21, 21, -42, 42, -63, 63, 82], 1, 22.6, 21.6, -0.6)].map((p) => {
    p.y = hoogte(p.x, p.z); p.draai = Math.atan2(-p.x * 0.6, 24 - p.z); return p;
  });
})();

// Een eenvoudig huisje met rustige, lichte muren. De kleur van de speler zit in de deur, de luiken en de bloembak.
export function maakHuis(nr, kleur) {
  const rng = maakRng(100 + nr * 17), g = new THREE.Group(), b = new Bouwer(rng), ruit = new Bouwer(rng), type = ['punt', 'trap', 'klok'][nr % 3];
  const w = 3.7, d = 3.5, h = 2.75, dh = 2.15, front = d / 2, top = h, W = w / 2, wit = '#fffaf0', kl = new THREE.Color(kleur), zacht = kl.clone().lerp(new THREE.Color('#b9a489'), 0.22), muur = new THREE.Color('#efe0c4').lerp(kl, 0.36), dak = new THREE.Color(['#7d6a62', '#8a6a5a', '#6f6a74'][nr % 3]).lerp(kl, 0.2), glad1 = { v: 0.012, vh: 0 };
  const vlak = (punten, dik, z, kleur2) => b.voeg(new THREE.ExtrudeGeometry(new THREE.Shape(punten.map((q) => new THREE.Vector2(...q))), { depth: dik, bevelEnabled: false }), kleur2, { p: [0, 0, z], ...glad1 });
  b.doos(w + 0.22, 0.36, d + 0.22, '#b8ab98', { p: [0, 0.1, 0], ...glad1 }); b.doos(w, h, d, muur, { p: [0, h / 2, 0], ...glad1 });
  // dak: twee gladde vlakken met een nok
  const over = type === 'punt' ? 0.3 : 0, half = W + 0.28, hell = Math.atan2(dh, W), lang = half / Math.cos(hell), L = d + over * 2 - (type === 'punt' ? 0 : 0.35);
  vlak([[-W, top], [W, top], [0, top + dh]], type === 'punt' ? d : d - 0.3, -front, muur);
  for (const k of [-1, 1]) b.doos(lang, 0.2, L, dak, { p: [k * half / 2, top + dh - (dh * half) / W / 2 + 0.12, type === 'punt' ? 0 : -0.175], r: [0, 0, -k * hell], ...glad1 });
  b.buis(0.15, 0.15, L + 0.02, dak, { p: [0, top + dh + 0.16, type === 'punt' ? 0 : -0.175], r: [Math.PI / 2, 0, 0], z: 8, ...glad1 });
  let H = top + dh + 0.25;
  if (type === 'trap') { // trapgevel
    const n = 4, P = [[-W - 0.1, 0.2], [W + 0.1, 0.2]]; let x = W + 0.1, y = top - 0.1; const sb = (x - 0.5) / n, sh = (dh + 0.45) / n, Q = [[x, y]];
    for (let i = 0; i < n; i++) { Q.push([x, y + sh]); for (const k of [-1, 1]) b.doos(sb + 0.12, 0.13, 0.46, wit, { p: [k * (x - sb / 2), y + sh + 0.05, front + 0.02], ...glad1 }); x -= sb; y += sh; Q.push([x, y]); }
    Q.push([x, y + 0.35]); b.doos(x * 2 + 0.16, 0.13, 0.46, wit, { p: [0, y + 0.4, front + 0.02], ...glad1 }); vlak([...P, ...Q, ...Q.slice().reverse().map(([a, c]) => [-a, c])], 0.32, front - 0.14, muur); H = y + 0.5;
  } else if (type === 'klok') { // ronde klokgevel
    const X = W + 0.1, t = top + dh + 0.45, sh = new THREE.Shape(); sh.moveTo(-X, 0.2); sh.lineTo(X, 0.2); sh.lineTo(X, top); sh.quadraticCurveTo(X, top + 0.6, X * 0.6, top + 0.8); sh.quadraticCurveTo(X * 0.46, top + 1, X * 0.46, top + dh * 0.7); sh.quadraticCurveTo(X * 0.42, t, 0, t); sh.quadraticCurveTo(-X * 0.42, t, -X * 0.46, top + dh * 0.7); sh.quadraticCurveTo(-X * 0.46, top + 1, -X * 0.6, top + 0.8); sh.quadraticCurveTo(-X, top + 0.6, -X, top);
    b.voeg(new THREE.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: false, curveSegments: 10 }), muur, { p: [0, 0, front - 0.14], ...glad1 }); const pt = sh.getPoints(10).filter((q) => q.y >= top - 0.01); for (let i = 1; i < pt.length; i++) b.balk([pt[i - 1].x, pt[i - 1].y, front + 0.04], [pt[i].x, pt[i].y, front + 0.04], 0.15, wit, { dik2: 0.44, v: 0 }); H = t + 0.1;
  } else for (const k of [-1, 1]) b.balk([k * (W + 0.3), top - 0.36, front + 0.32], [0, top + dh + 0.06, front + 0.32], 0.17, wit, { v: 0 }); // witte daklijst
  const vz = type === 'punt' ? front : front + 0.18;
  // schoorsteen
  const sx = (nr % 2 ? -1 : 1) * W * 0.52, sy = top + dh * 0.62; b.doos(0.52, 1.5, 0.52, '#b98d72', { p: [sx, sy, -d * 0.2], ...glad1 }); b.doos(0.68, 0.14, 0.68, wit, { p: [sx, sy + 0.78, -d * 0.2], ...glad1 }); const rook = new THREE.Vector3(sx, sy + 1.1, -d * 0.2);
  // deur met lijst en stoep
  const kant = nr % 2 ? 1 : -1, dx = kant * w * 0.22, HOUTD = zacht, deurB = new Bouwer(rng);
  deurB.doos(0.98, 1.72, 0.1, HOUTD, { p: [0.5, 0.88, 0], ...glad1 }); [0.45, 1.25].forEach((y) => deurB.doos(0.66, 0.5, 0.05, zacht.clone().multiplyScalar(0.84), { p: [0.5, y, 0.05], ...glad1 })); deurB.bol(0.07, '#ffce5a', { p: [0.87, 0.88, 0.12], d: 2, g: 0.3 });
  const deur = new THREE.Group(); deur.add(deurB.mesh()); deur.position.set(dx - 0.5, 0.2, vz + 0.08); g.add(deur);
  b.doos(1.0, 1.74, 0.05, '#1b1210', { p: [dx, 1.08, vz + 0.01] }); for (const k of [-1, 1]) b.doos(0.15, 1.86, 0.2, wit, { p: [dx + k * 0.58, 1.12, vz + 0.06], ...glad1 }); b.doos(1.44, 0.17, 0.24, wit, { p: [dx, 2.08, vz + 0.07], ...glad1 }); b.doos(1.6, 0.18, 0.72, '#cbbfad', { p: [dx, 0.1, vz + 0.4], ...glad1 });
  // ramen: één groot beneden en één klein in de top
  const raam = (x, y, rw, rh) => { b.doos(rw + 0.24, rh + 0.24, 0.1, wit, { p: [x, y, vz + 0.03], ...glad1 }); for (const i of [-1, 1]) for (const j of [-1, 1]) ruit.doos(rw / 2 - 0.05, rh / 2 - 0.05, 0.05, j > 0 ? '#ffbe62' : '#ffa544', { p: [x + (i * rw) / 4, y + (j * rh) / 4, vz + 0.08], g: 1.3, v: 0 }); b.doos(rw + 0.4, 0.12, 0.26, wit, { p: [x, y - rh / 2 - 0.12, vz + 0.12], ...glad1 }); };
  // de kleur van de speler zit in de deur, de luiken en de bloembak
  for (const k of [-1, 1]) b.doos(0.3, 1.2, 0.08, zacht, { p: [-kant * w * 0.22 + k * 0.72, 1.4, vz + 0.05], ...glad1 }); b.doos(1.3, 0.2, 0.26, zacht, { p: [-kant * w * 0.22, 0.72, vz + 0.18], ...glad1 }); for (let i = 0; i < 6; i++) b.bol(0.1, i % 2 ? '#7fa258' : '#fff3e2', { p: [-kant * w * 0.22 - 0.5 + i * 0.2, 0.86, vz + 0.2], d: 1, v: 0 });
  raam(-kant * w * 0.22, 1.4, 0.95, 0.95); raam(0, top + dh * 0.3, 0.66, 0.72);
  g.add(b.mesh()); const rmat = VERF.clone(), licht = { value: 0 }, aan = { value: 1 }; // eigen lichtstand per huis
  rmat.onBeforeCompile = (s) => { VERF.onBeforeCompile(s); s.uniforms.uLicht = licht; s.uniforms.uAan = aan;
    s.fragmentShader = 'uniform float uAan;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(.03,.04,.08), diffuseColor.rgb, uAan);'); };
  rmat.customProgramCacheKey = () => 'verfruit'; g.add(ruit.mesh(rmat, { schaduw: false }));
  // Lichtplas op de grond en gloed bij het raam.
  const plas = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 5.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gloedSprite('#fff', 1).material.map, color: '#ff8c32', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); plas.position.set(0, 0.16, front + 1.7); g.add(plas);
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
