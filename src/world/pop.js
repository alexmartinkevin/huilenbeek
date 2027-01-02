// Dorpelingen en nachtfiguren. De vormen zijn vooraf gebakken (figuren/*.bin, zie tools/figuren/bak.mjs);
// hier krijgen ze gewrichten: schouders, ellebogen, heupen en knieën, plus een gezicht per gevoel.
import * as THREE from 'three'; import { gunzipSync } from 'fflate';
import { Bouwer, VERF, verf, maakRng, lerp, klem, gloedSprite, glad } from './util.js';

const V = (a) => new THREE.Vector3(...a), kast = new Map(), wacht = (ms) => new Promise((r) => setTimeout(r, ms)), VERSIE = typeof FIGV === 'undefined' ? '0' : FIGV;
async function haal(naam) {
  for (let n = 0; ; n++) try { const r = await fetch(`figuren/${naam}.bin?v=${VERSIE}`); if (!r.ok) throw new Error(`${naam}: ${r.status}`); const u = new Uint8Array(await r.arrayBuffer()), v = u[0] === 0x1f && u[1] === 0x8b ? gunzipSync(u) : u; return v.byteOffset || v.byteLength !== v.buffer.byteLength ? v.slice().buffer : v.buffer; } catch (e) { if (n > 3) throw e; await wacht(400 * 2 ** n); }
}
// Leest één figuur. Dezelfde figuur wordt maar één keer opgehaald en uitgepakt.
export function laadFiguur(naam) {
  if (!kast.has(naam)) kast.set(naam, haal(naam).then((buf) => {
    const L = new DataView(buf).getUint32(0, true), kop = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, L))), B = 4 + L; kop.vorm = {};
    for (const d of kop.delen) {
      const g = new THREE.BufferGeometry(), n = d.n, p = new Int16Array(buf, B + d.p, n * 3), k = new Uint8Array(buf, B + d.k, n * 3), gl = new Uint8Array(buf, B + d.g, n);
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, (q) => q / 10000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(buf, B + d.no, n * 3), (q) => q / 127), 3));
      g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(k, (q) => (q / 255) ** 2 * d.kk), 3)); g.setAttribute('gloed', new THREE.BufferAttribute(Float32Array.from(gl, (q) => q / 50), 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, B + d.ix, d.i), 1)); g.setAttribute('soort', new THREE.BufferAttribute(d.so != null ? Float32Array.from(new Uint8Array(buf, B + d.so, n)) : new Float32Array(n), 1));
      if (d.bi != null) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, B + d.bi, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, B + d.bw, n * 4), 4, true)); }
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, d.bi != null ? 1 : 0.2, 0), d.bi != null ? 1.6 : 0.8); kop.vorm[d.naam] = g;
    }
    return kop;
  }).catch((e) => { kast.delete(naam); throw e; }));
  return kast.get(naam);
}
// Huid, geweven stof, spijkerstof, leer en haar: elk materiaal krijgt zijn eigen plooien, weving en glans.
// Het patroon zit vast aan het lijf, dus het beweegt mee. Fijne draadjes vervagen zodra iemand verder weg staat.
const KLEDING = verf({
  kop: 'attribute float soort; flat varying float vSoort; varying vec3 vNo;', wind: 'vSoort = soort; vNo = normal;',
  plekkop: `flat varying float vSoort; varying vec3 vNo; float bultH = 0.0, glansK = 0.0;
  float hk(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float rk(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hk(i), hk(i + vec2(1, 0)), f.x), mix(hk(i + vec2(0, 1)), hk(i + vec2(1, 1)), f.x), f.y); }
  float r3(vec3 p){ float k = floor(p.y), f = fract(p.y); f = f * f * (3. - 2. * f); return mix(rk(p.xz + k * 17.3), rk(p.xz + (k + 1.) * 17.3), f); }
  // Patronen die in de stof geweven zitten: ruit, stippen, batik, krijtstreep en een geweven sierband.
  float baan(float v, float a, float b, float w){ v = fract(v); return smoothstep(a - w, a + w, v) * (1. - smoothstep(b - w, b + w, v)); }
  vec3 patroon(vec3 c, float s, vec3 P, vec3 N){
    bool mouw = abs(P.x) > .232; vec3 n = abs(N); vec2 m = n.z > n.x && n.z > n.y ? P.xy : n.x > n.y ? P.zy : P.xz; // mouwen: kijk per kant recht op de stof
    float h = atan(P.x, P.z) / 6.28318, w = length(fwidth(P)); vec3 creme = vec3(.92, .8, .56);
    if (s < 6.5) { float u = mouw ? m.x / .085 : h * 10., v = mouw ? m.y / .1 : P.y / .1, d = w * (mouw ? 12. : 9.), a = baan(u, .08, .5, d), b = baan(v, .08, .5, w * 10.); c *= mix(1., .42, a * .75) * mix(1., .42, b * .75); c = mix(c, creme, .5 * max(baan(u, .72, .78, d), baan(v, .72, .78, w * 10.))); return c; }
    if (s < 7.5) { float u = mouw ? m.x / .056 : h * 22., v = (mouw ? m.y : P.y) / .056; u += .5 * mod(floor(v), 2.); vec2 q = vec2(fract(u) - .5, fract(v) - .5); return mix(c, vec3(1., .9, .7), 1. - smoothstep(.2 - w * 14., .2 + w * 14., length(q))); }
    if (s < 8.5) { vec2 q = P.xy - vec2(0., 1.16); float r = length(q), a = atan(q.y, q.x) / 6.28318, t = fract(r * 4.6 + a * 2. + rk(P.xy * 24. + P.z * 9.) * .24 + rk(P.xy * 70.) * .07) * 4.; vec3 k0 = vec3(.42, .62, .03), k1 = vec3(.95, .74, .06), k2 = vec3(.9, .3, .05), k3 = vec3(.05, .4, .36); vec3 k = t < 1. ? mix(k0, k1, smoothstep(.55, 1., t)) : t < 2. ? mix(k1, k2, smoothstep(.55, 1., t - 1.)) : t < 3. ? mix(k2, k3, smoothstep(.55, 1., t - 2.)) : mix(k3, k0, smoothstep(.55, 1., t - 3.)); return k * mix(.75, 1.1, dot(c, vec3(.9))); }
    if (s < 9.5) { float u = mouw ? (m.x + (n.z > n.x ? abs(P.y - 1.4) * .5 * sign(P.x) : 0.)) / .03 : h * 40.; return mix(c, vec3(.62, .68, .85), .5 * baan(u, .44, .56, w * (mouw ? 34. : 34.))); }
    if (s < 10.5) { float u = mouw ? P.z / .04 : h * 30., v = mouw ? fract(length(P.xz) * 12. + P.y * 6.) : fract(P.y / .06), z = abs(fract(u) - .5) * 2.; float d = w * 26.; c = mix(c, vec3(.95, .85, .62), smoothstep(.16 - d, .16 + d, .3 - abs(abs(v - .5) * 2. - z * .8))); return c; }
    return c;
  }
  vec3 stofje(vec3 c, float s, vec3 P, vec3 N){
    if (s > 12.5) { float pl = r3(P * vec3(6., 11., 6.)); bultH = pl * .017 + r3(P * 75.) * .0006; c *= .88 + .24 * pl; glansK = .5; return c; } // glad leer
    if (s > 5.5) { c = patroon(c, s, P, N); s = 2.; }
    // Voor en opzij vloeien in elkaar over, anders loopt er een streep over de naad.
    float kant = smoothstep(.35, .65, abs(N.x) / (abs(N.x) + abs(N.z) + .001)), fw = length(fwidth(P)) * 1.25, dicht = 1. - smoothstep(.0022, .0062, fw); vec2 q = vec2(P.x + P.z, P.y);
    if (s < .5) { float rand = 1. - abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition))); c = mix(c, c * vec3(1.14, .87, .82), rand * rand * .5); glansK = .1; return c; } // huid kleurt warmer langs de randen
    if (s < 1.5) { c *= .97 + .06 * rk(q * 22.); glansK = .16; return c; }
    if (s < 2.5) { // geweven stof met zachte valplooien
      vec2 rn = normalize(P.xz + vec2(.0001)); float pl = r3(vec3(rn.x * 3.1 + 7., P.y * 2.1 + 4., rn.y * 3.1 + 7.)) * .65 + r3(vec3(P.x * 17. + P.y * 6., P.y * 8., P.z * 17.)) * .35; bultH = pl * .026; c *= .86 + .28 * pl;
      vec3 w = P * 460.; float dr = mix(sin(w.x + w.y) + sin(w.x - w.y), sin(w.z + w.y) + sin(w.z - w.y), kant) * .5; c *= 1. + dr * .11 * dicht; return c; }
    if (s < 3.5) { // stevige broekstof: schuine draad, lichte knieën, dwarsplooien bij de knie
      float kn = exp(-pow((P.y - .5) * 7.5, 2.)), pl = r3(vec3(P.x * 9. + 3., P.y * 24., P.z * 9.)) * (.35 + kn * .65) + r3(vec3(P.x * 21., P.y * 5., P.z * 21.)) * .35; bultH = pl * .017; c *= .88 + .24 * pl; c = mix(c, c * 1.16 + .012, kn * .35 * smoothstep(.0, .4, N.z));
      c *= 1. + mix(sin((P.x + P.y) * 560.), sin((P.z + P.y) * 560.), kant) * .12 * dicht; return c; }
    if (s < 4.5) { float pl = r3(P * vec3(26., 44., 26.)) * .6 + r3(P * 70.) * .4; bultH = pl * .006 + r3(P * vec3(7., 24., 7.)) * .007; c *= .84 + .32 * pl; glansK = .5; return c; } // leer
    float st = r3(vec3(P.x * 80., P.y * 7., P.z * 80.)); bultH = st * .005; c *= .78 + .44 * st; glansK = .3; return c; // haar
  }`,
  plek: 'diffuseColor.rgb = stofje(diffuseColor.rgb, vSoort, vPlek, vNo);',
  na: `roughnessFactor = mix(roughnessFactor, .42, glansK); if (vSoort > .5) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(bultH) * r1 + dFdy(bultH) * r2); normal = normalize(abs(det) * normal - gr * .75); }
  { float rl = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += diffuseColor.rgb * (rl * rl * rl) * .3; } // zacht randlicht, zodat iedereen loskomt van de achtergrond`,
});
// Houdingen: waar de elleboog en de pols heen willen, waar de handpalm heen kijkt, hoe ver de vingers
// krommen en hoe ver de hand in de pols buigt. `k` is de kant, S de halve schouderbreedte.
const HOUDING = {
  los: (k, S) => ({ e: [k * (S + 0.075), 1.16, -0.03], p: [k * (S + 0.09), 0.92, 0.06], h: [-k, 0, -0.25], v: 0.55, b: 0.1 }),
  heup: (k, S, q) => ({ e: [k * (S + 0.19), 1.2, -0.05], p: [k * (0.235 + q.br * 0.03), 1.06, 0.11], h: [-k * 0.4, -0.2, -1], v: 0.5, b: 0.55 }),
  buik: (k, S, q) => ({ e: [k * (S + 0.13), 1.17, 0.02], p: [k * 0.13, 1.09, 0.25 + q.bk * 0.07], h: [0, 0.1, -1], v: 0.35, b: 0.15 }),
  samen: (k, S, q) => ({ e: [k * (S + 0.1), 1.17, 0.02], p: [k * 0.09, 1.055 + q.bk * 0.03 + (k > 0 ? 0.012 : 0), 0.235 + q.bk * 0.08 + (k > 0 ? 0.03 : 0)], h: [0, 0.25, -1], v: 0.55, b: 0.1 }),
  open: (k, S) => ({ e: [k * (S + 0.1), 1.19, 0.05], p: [k * (S + 0.11), 1.23, 0.29], h: [-k * 0.55, 1, 0.1], v: 0.4, b: -0.15 }),
  open2: (k, S) => ({ e: [k * (S + 0.13), 1.2, 0.03], p: [k * (S + 0.2), 1.31, 0.22], h: [-k * 0.35, 0.9, 0.5], v: 0.3, b: -0.25 }),
  hoog: (k, S) => ({ e: [k * (S + 0.23), 1.58, 0.05], p: [k * (S + 0.31), 1.82, 0.1], h: [0, 0, 1], v: 0.2, b: -0.05 }),
  vuist: (k, S) => ({ e: [k * (S + 0.25), 1.48, 0.07], p: [k * (S + 0.27), 1.73, 0.14], h: [-k * 0.6, 0, 0.8], v: 2.45, b: -0.1 }),
  klap: (k) => ({ e: [k * 0.31, 1.27, 0.14], p: [k * 0.075, 1.4, 0.34], h: [-k, 0, 0], v: 0.25, b: -0.62 }),
  wang: (k, S) => ({ e: [k * (S + 0.09), 1.27, 0.17], p: [k * 0.205, 1.535, 0.19], h: [-k, 0, -0.55], v: 0.42, b: -0.3 }),
  mond: (k, S) => ({ e: [k * (S + 0.07), 1.25, 0.17], p: [k * 0.1, 1.51, 0.3], h: [-k * 0.35, 0, -1], v: 0.4, b: 0.2 }),
  borst: (k, S) => ({ e: [k * (S + 0.14), 1.2, 0.05], p: [k * 0.13, 1.29, 0.21], h: [0, 0, -1], v: 0.25, b: 0.15 }),
  weg: (k, S) => ({ e: [k * (S + 0.15), 1.24, 0.08], p: [k * (S + 0.12), 1.45, 0.27], h: [-k * 0.15, -0.1, 1], v: 0.12, b: -0.35 }),
  laag: (k, S, q) => ({ e: [k * (S + 0.055), 1.165, 0.03], p: [k * 0.085, 0.95, 0.21 + q.bk * 0.12 + (k > 0 ? 0.03 : 0)], h: [0, 0.3, -1], v: 0.6, b: 0.1 }),
  lamp: (k, S) => ({ e: [k * (S + 0.1), 1.2, 0.04], p: [k * (S + 0.13), 1.16, 0.31], h: [-k, 0, 0], v: 2.1, b: 0 }),
};

function pop(naam, nr, o = {}) {
  const g = new THREE.Group(), lijf = new THREE.Group(), maat = new THREE.Group(), hoofd = new THREE.Group(), keten = new THREE.Group(), mat = o.mat || KLEDING, rng = maakRng(900 + nr * 31); g.add(lijf); lijf.add(maat); maat.scale.setScalar(1.12); maat.add(hoofd, keten); keten.visible = false;
  const st = { g, lijf, hoofd, keten, mat, fase: rng() * 6, x: 0, z: 0, blik: 0, knik: 0, gebaar: null, gt: 0, vorig: 0, tel: 0, gaat: 0 }, nu = { b: 0, k: 0, kz: 0, buig: 0 }; let R = null; const T = [0, 1].map(() => ({ e: null, p: null, h: null, v: 0.5, b: 0 }));
  st.doe = (wat, t) => { st.gebaar = wat; st.gt = t; };
  st.laad = () => (st.klaar ||= laadFiguur(naam).then((F) => {
    const bot = Array.from({ length: 13 }, () => new THREE.Bone()), zet = (i, ouder, p, q) => { bot[i].position.set(p[0] - (q?.[0] || 0), p[1] - (q?.[1] || 0), p[2] - (q?.[2] || 0)); ouder.add(bot[i]); }, armen = [];
    maat.add(bot[0]); F.armen.forEach(([s, e, w], i) => { zet(1 + i * 2, bot[0], s); zet(2 + i * 2, bot[1 + i * 2], e, s); armen.push({ s: V(s), a: V(e).sub(V(s)), b: V(w).sub(V(e)) });
      // De hand hangt recht aan de onderarm: de handpalm kijkt naar het lichaam en de vingers krommen daarheen.
      const ri = V(w).sub(V(e)).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), ri), a = armen.at(-1), k = i ? 1 : -1; a.ri = ri; a.palm = new THREE.Vector3(-k, 0, 0).applyQuaternion(Q); a.as = new THREE.Vector3(0, 0, -k).applyQuaternion(Q);
      const kn = V(w).addScaledVector(ri, 0.096).toArray(); zet(9 + i, bot[2 + i * 2], w, e); zet(11 + i, bot[9 + i], kn, w); }); armen.forEach((a) => { a.la = a.a.length(); a.lb = a.b.length(); a.a.normalize(); a.b.normalize(); });
    for (const k of [-1, 1]) { const i = k < 0 ? 5 : 7, hp = [k * 0.085 + F.zw, 0.86, 0], kn = [k * 0.098 + F.zw * 0.7, 0.5, 0.03]; zet(i, bot[0], hp); zet(i + 1, bot[i], kn, hp); }
    const kl = o.tint && new THREE.Color(o.tint), M = (geo, huid) => { if (kl) { geo = geo.clone(); const c = geo.attributes.color, G = geo.attributes.gloed; for (let i = 0; i < c.count; i++) if (!(G.getX(i) > 0.3)) c.setXYZ(i, c.getX(i) * kl.r, c.getY(i) * kl.g, c.getZ(i) * kl.b); } const m = huid ? new THREE.SkinnedMesh(geo, mat) : new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = !o.mat; if (huid) m.boundingSphere = geo.boundingSphere.clone(); return m; };
    const huid = M(F.vorm.lijf, true), oud = [g.position.clone(), g.quaternion.clone(), g.scale.clone(), g.parent], sk = new THREE.Skeleton(bot); maat.add(huid); maat.updateMatrixWorld(true); sk.calculateInverses(); huid.bind(sk, huid.matrixWorld);
    { // Het lichaam mag langer, breder of kleiner zijn; het hoofd blijft bij iedereen even groot en zit er los op.
      const m = F.maat || [1, 1, 1]; maat.scale.set(m[0] * 1.12, m[1] * 1.12, m[2] * 1.12); lijf.add(hoofd); hoofd.scale.setScalar(1.12); hoofd.position.set(F.nek[0], F.nek[1], F.nek[2]).multiply(maat.scale); }
    if (F.vorm.hang) { st.hang = M(F.vorm.hang); maat.add(st.hang); } const hm = M(F.vorm.hoofd); hm.receiveShadow = false; hoofd.add(hm); /* Het hoofd vangt geen eigen schaduw: die gaf vlekjes onder de neus en op de hoedrand. */ const gez = {}; for (const [n, geo] of Object.entries(F.vorm)) if (n.startsWith('g-')) { const m = M(geo); m.visible = n === 'g-rust'; m.receiveShadow = false; hoofd.add(m); gez[n.slice(2)] = m; }
    if (!o.mat) for (const l of F.lampen) { const s = gloedSprite(l.k, l.s * 1.3, 1); s.material.opacity = 0.55; s.position.set(...l.p); maat.add(s); }
    // De ketting: gouden schakels over de schouders, met een grote penning op de borst.
    if (F.keten?.length > 6) { const b = new Bouwer(maakRng(5)), K = F.keten, n = K.length; for (let i = 0; i < n; i++) { b.balk(K[i], K[(i + 1) % n], 0.024, '#c98f2a', { rond: true, z: 8, g: 0.2 }); b.bol(0.024, '#ffd766', { p: K[i], g: 0.35, d: 2 }); } const p = K[6]; b.buis(0.088, 0.088, 0.03, '#ffcf52', { p: [p[0], p[1] - 0.08, p[2] + 0.03], r: [Math.PI / 2 - 0.1, 0, 0], z: 26, g: 0.45 }); b.buis(0.055, 0.055, 0.04, '#b3262e', { p: [p[0], p[1] - 0.08, p[2] + 0.033], r: [Math.PI / 2 - 0.1, 0, 0], z: 22, g: 0.25 }); const m = b.mesh(o.mat || VERF, { zacht: true }); if (o.mat) m.visible = false; keten.add(m); }
    st.schouder = F.SB; R = { F, bot, armen, gez, gez0: 'rust' }; st.tik(st.vorig, 0); return st;
  }).catch((e) => { console.error('figuur', e); return st; })); if (!o.lui) st.laad();
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), D = new THREE.Vector3(), Hh = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), W = new THREE.Vector3(), P0 = new THREE.Vector3(), q3 = new THREE.Quaternion(), N1 = new THREE.Vector3(), N2 = new THREE.Vector3(), As = new THREE.Vector3();
  // Zet een arm zo dat de pols op `p` komt en de elleboog richting `e` wijst.
  const buigArm = (i, e, p) => { const a = R.armen[i], r = a.la + a.lb; D.copy(p).sub(a.s); const d = klem(D.length(), 0.1, r * 0.995); D.normalize(); const x = (a.la * a.la - a.lb * a.lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a.la * a.la - x * x)); Hh.copy(e).sub(a.s).addScaledVector(D, -Hh.dot(D)); if (Hh.lengthSq() < 1e-5) Hh.set(i ? 1 : -1, -0.3, -0.4).addScaledVector(D, -Hh.dot(D)); Hh.normalize(); A.copy(D).multiplyScalar(x).addScaledVector(Hh, h); B.copy(D).multiplyScalar(d).sub(A).normalize(); A.normalize(); q1.setFromUnitVectors(a.a, A); q2.setFromUnitVectors(a.b, B); R.bot[1 + i * 2].quaternion.copy(q1); R.bot[2 + i * 2].quaternion.copy(q1.invert().multiply(q2)); };
  // Draait de hand zo dat de palm naar `h` kijkt, buigt de pols en kromt de vingers.
  const zetHand = (i, h, v, b, zij) => { const a = R.armen[i]; q3.copy(R.bot[1 + i * 2].quaternion).multiply(R.bot[2 + i * 2].quaternion); As.copy(a.ri).applyQuaternion(q3); N1.copy(a.palm).applyQuaternion(q3); N1.addScaledVector(As, -N1.dot(As)); N2.copy(h).addScaledVector(As, -h.dot(As)); let dr = 0; if (N1.lengthSq() > 1e-4 && N2.lengthSq() > 0.02) { N1.normalize(); N2.normalize(); dr = Math.atan2(W.crossVectors(N1, N2).dot(As), N1.dot(N2)); }
    q1.setFromAxisAngle(a.ri, dr); q2.setFromAxisAngle(a.as, b); q1.multiply(q2); q2.setFromAxisAngle(a.palm, zij); R.bot[9 + i].quaternion.copy(q1.multiply(q2)); R.bot[11 + i].quaternion.setFromAxisAngle(a.as, v); };
  const gezicht = (n) => { if (!R.gez[n]) n = 'rust'; if (R.gez0 === n) return; R.gez[R.gez0].visible = false; R.gez[n].visible = true; R.gez0 = n; };
  st.tik = (t, loop) => {
    const dt = Math.min(0.1, Math.max(0, t - st.vorig)); st.vorig = t; st.land = false; if (!R) return void st.laad();
    const f = st.fase, w = st.gebaar, u = t - st.gt, F = R.F, S = F.SB, v = (n, d, s) => (nu[n] += (d - nu[n]) * (1 - Math.exp(-dt * s))), sin = Math.sin;
    // De benen volgen de echte snelheid, zodat voeten niet over de grond glijden.
    const af = g.position.distanceTo(P0); P0.copy(g.position); const vs = dt > 0 && af < 2 ? af / dt / (g.scale.x || 1) : 0; st.snel = lerp(st.snel || 0, loop ? klem(vs, 1.2, 6.5) : 0, 1 - Math.exp(-dt * 9)); st.gaat += ((loop ? 1 : 0) - st.gaat) * (1 - Math.exp(-dt * 8)); const ren = glad(2.2, 5.2, st.snel), pas = lerp(0.95, 1.55, ren) * (F.jurk && F.jurk < 1 ? 0.72 : 1); st.tel += (st.snel * dt * Math.PI) / pas; const p = st.tel + f, G = st.gaat;
    let hop = 0, rz = 0, kn = st.knik, kz = F.scheef * (1 - G), b = st.blik + F.draai * 0.6 * (1 - G), buig = 0, sy = 1, gz = 'rust';
    const s = sin(t * 1.9 + f), stand = (i, n) => { const q = (HOUDING[n] || HOUDING.los)(i ? 1 : -1, S, F); if (F.krom) for (const c of [q.e, q.p]) c[2] += F.krom * glad(0.82, 1.62, c[1]); return { e: V(q.e), p: V(q.p), h: V(q.h), v: q.v, b: q.b, z: 0 }; }, H = [0, 1].map((i) => stand(i, st.slaapt ? 'laag' : F.arm?.[i])); let vlot = 10;
    if (!st.slaapt) { sy = 1 + s * 0.006; rz = sin(t * 0.9 + f) * 0.012 * (1 - G); kn += sin(t * 1.9 + f - 0.6) * 0.02; for (const a of H) a.p.y += s * 0.006; }
    if (G > 0.01) {
      hop += Math.abs(sin(p)) * lerp(0.02, 0.075, ren) * G; buig += lerp(0.03, 0.13, ren) * G; rz += sin(p) * 0.025 * G; kn += (Math.cos(p * 2 - 0.8) * 0.025 - buig * 0.6) * G; vlot = lerp(10, 26, G);
      // Armen zwaaien vanuit de schouder, om en om met de benen. De onderarm volgt iets later en buigt mee naar voren.
      if (R.armen) H.forEach((a, i) => { const k = i ? 1 : -1, A0 = R.armen[i], z = sin(p + (i ? Math.PI : 0) - 0.12), na = sin(p + (i ? Math.PI : 0) - 0.65), th = z * lerp(0.36, 0.62, ren) + lerp(0.02, -0.12, ren), fl = lerp(0.3, 1.35, ren) + (na * 0.5 + 0.5) * lerp(0.32, 0.4, ren), wijd = F.jurk ? 0.3 : 0.2, in1 = lerp(0.02, 0.22, ren) * (na * 0.5 + 0.5);
        W.set(k * wijd, -Math.cos(th), sin(th)).normalize().multiplyScalar(A0.la).add(A0.s); a.e.lerp(W, G); D.set(k * (wijd * 0.55 - in1), -Math.cos(th + fl), sin(th + fl)).normalize().multiplyScalar(A0.lb).add(W); a.p.lerp(D, G); a.h.lerp(W.set(-k, 0, -0.15), G); a.v = lerp(a.v, lerp(0.6, 1.15, ren), G); a.b = lerp(a.b, 0.12 - Math.cos(p + (i ? Math.PI : 0) - 0.65) * 0.2, G); });
      const h = sin(p) >= 0; st.land = ren > 0.5 && h !== st.hv; st.hv = h; }
    const zet = (i, n, dx = 0, dy = 0, dz = 0, meer) => { const k = i ? 1 : -1; H[i] = stand(i, n); H[i].p.x += dx * k; H[i].p.y += dy; H[i].p.z += dz; Object.assign(H[i], meer); }, soort = nr % 4, erin = 1 - Math.exp(-u * 7);
    if (w === 'praat') { gz = sin(t * 17 + f) + sin(t * 11.3 + f * 2) > -0.1 ? 'praat' : 'rust'; kn += sin(t * 5 + f) * 0.04; kz += sin(t * 2.3 + f) * 0.06;
      // Eén hand praat mee, de andere rust. Af en toe wisselen ze.
      if (G < 0.5) { const wis = sin(t * 0.7 + f) > 0 ? 1 : 0, a = sin(t * 3.1 + f), c = sin(t * 4.3 + f + 1); zet(wis, a > 0.2 ? 'open2' : 'open', a * 0.05, c * 0.05, a * 0.03, { b: -0.2 + c * 0.25, v: 0.35 + a * 0.15 }); if (soort > 1) zet(1 - wis, 'open', c * 0.03, a * 0.03, 0); } }
    if (w === 'juich') { gz = 'juich'; kn -= 0.12; const c = t * 6 + f, a = sin(c), op = Math.abs(sin(c / 2)); vlot = 16;
      // Vier manieren van juichen, zodat niet iedereen hetzelfde doet.
      if (soort === 0) { hop += op * 0.16; sy = 0.985 + op * 0.03; rz += sin(c / 2) * 0.05; [0, 1].forEach((i) => { const q = Math.max(0, i ? a : -a); zet(i, 'vuist', 0.02 * q, q * 0.2 - 0.05, q * 0.02); H[i].e.y += q * 0.1 - 0.05; }); }
      if (soort === 1) { hop += op * 0.1; rz += sin(c / 2) * 0.07; kz += sin(c / 2 - 0.5) * 0.08; [0, 1].forEach((i) => { const k = i ? 1 : -1, q = sin(c / 2); zet(i, 'hoog', 0, -0.03 * q * k, 0, { z: -sin(c / 2 - 0.9) * 0.45 * k, b: -0.1 }); H[i].p.x += q * 0.1; H[i].e.x += q * 0.04; }); }
      if (soort === 2) { hop += op * 0.04; kz += sin(c / 3) * 0.07; const uitel = Math.max(0, sin(t * 11 + f)) ** 0.7; [0, 1].forEach((i) => { zet(i, 'klap', uitel * 0.11, 0.04 + uitel * 0.02, 0, { b: -0.62 - uitel * 0.15 }); H[i].e.x += (i ? 1 : -1) * uitel * 0.03; }); vlot = 30; }
      if (soort === 3) { hop += op * 0.12; sy = 0.985 + op * 0.03; rz += 0.03; zet(1, 'vuist', 0.0, 0.05 + op * 0.15, 0); H[1].e.y += op * 0.08; zet(0, 'heup'); } }
    if (w === 'droef') { gz = 'droef'; kn = 0.2 + sin(t * 1.4 + f) * 0.03; buig += 0.05; if (G < 0.5) { zet(0, 'laag'); zet(1, 'laag'); } }
    if (w === 'schrik') { gz = 'schrik'; vlot = 13;
      // Eerst een klein dipje, dan een sprongetje naar achteren, en daarna langzaam bijkomen.
      const dip = u < 0.12 ? sin((u / 0.12) * Math.PI) : 0, sp = u > 0.1 && u < 0.46 ? sin(((u - 0.1) / 0.36) * Math.PI) : 0, na = Math.exp(-Math.max(0, u - 0.35) * 1.6), adem = sin(t * 5.5 + f) * 0.008 * erin; sy = 1 - dip * 0.05 + sp * 0.03; hop += sp * 0.13; buig -= 0.13 * na * erin; kn += (0.05 - 0.1 * na) * erin; kz += (soort % 2 ? 1 : -1) * 0.05 * erin;
      if (u > 0.08) { if (soort === 0 || soort === 3) { zet(0, 'wang', 0, adem); zet(1, 'wang', 0, adem); } if (soort === 1) { zet(1, 'mond', 0, adem); zet(0, 'borst', 0, adem); } if (soort === 2) { zet(0, 'weg', 0.03 * na, adem + 0.05 * na); zet(1, 'weg', 0.03 * na, adem + 0.05 * na); } } }
    if (w === 'zwaai') { gz = 'juich'; const q = sin(t * 7.5); zet(1, 'hoog', 0.02 + q * 0.07, -0.05, 0.03, { z: -sin(t * 7.5 - 0.8) * 0.4, v: 0.12 }); H[1].e.x += q * 0.015; kz += 0.08; }
    if (w === 'wijs') { zet(1, 'lamp', 0, sin(p * 2) * 0.012 * G); }
    if (w === 'knik') kn += Math.max(0, sin(u * 7)) * 0.22;
    if (st.slaapt) { gz = 'slaap'; b = F.draai; kn = 0; kz = F.scheef; }
    else { const kn2 = (t * 0.29 + f * 1.7) % 1; if (gz === 'rust' && (kn2 < 0.03 || (kn2 > 0.07 && kn2 < 0.092 && f > 3))) gz = 'slaap'; }
    lijf.position.y = hop; lijf.scale.set(1, sy, 1); lijf.rotation.z = rz; lijf.rotation.x = v('buig', buig, 7); hoofd.rotation.set(v('k', kn, 12), v('b', klem(b, -1.05, 1.05), 5), v('kz', kz, 9)); gezicht(gz);
    // Elk gewricht heeft een eigen vaart: de pols komt iets na de elleboog aan, en de hand weer na de pols.
    if (F.arm) H.forEach((a, i) => { const q = T[i], x = (n) => 1 - Math.exp(-dt * vlot * n); if (!q.p) { q.e = a.e.clone(); q.p = a.p.clone(); q.h = a.h.clone(); q.v = a.v; q.b = a.b; q.z = 0; } q.e.lerp(a.e, x(1.15)); q.p.lerp(a.p, x(1)); q.h.lerp(a.h, x(0.9)); q.v += (a.v - q.v) * x(0.9); q.b += (a.b - q.b) * x(0.8); q.z += (a.z - q.z) * x(0.9); buigArm(i, q.e, q.p); if (st.hang && F.hang.arm === i) { const a0 = R.armen[i], h = st.hang; h.position.copy(a0.s).addScaledVector(A, a0.la).addScaledVector(B, a0.lb * F.hang.t); h.position.x += F.hang.uit * (i ? 1 : -1); h.rotation.set(Math.sin(t * 1.7 + f) * 0.04 + Math.sin(p - 0.6) * 0.3 * G, 0, Math.sin(t * 1.3 + f) * 0.05); h.visible = !st.slaapt; } zetHand(i, q.h, q.v - 0.35, q.b, q.z); });
    // Lopen: heupen zwaaien, de knie buigt als het been naar voren komt. Onder een lange rok zijn de passen klein.
    const zwaai = lerp(0.42, 0.72, ren) * G * (F.jurk === 1 ? 0.36 : F.jurk || 1), knie = lerp(0.55, 1.15, ren) * G * (F.jurk === 1 ? 0.4 : F.jurk || 1); [0, 1].forEach((i) => { const q = p + (i ? 0 : Math.PI), B1 = R.bot[5 + i * 2], B2 = R.bot[6 + i * 2]; B1.rotation.x = -sin(q) * zwaai; B2.rotation.x = (0.08 * G + Math.max(0, Math.cos(q - 0.25)) ** 1.4 * knie); });
    if (F.jurk) R.bot[0].rotation.y = sin(p) * 0.05 * G;
  };
  return st;
}
export const maakPop = (kleur, nr = 0, o = {}) => pop('pop-' + (nr % 64), nr, o);
export const maakKruidenvrouw = () => pop('kruiden', 20, { lui: true }), maakWachter = () => pop('wachter', 21, { lui: true }), maakStroper = () => pop('stroper', 22, { lui: true }), maakSlotenmaker = () => pop('slotenmaker', 23, { lui: true }), maakSpeelman = () => pop('speelman', 24, { lui: true });
// Naamloze wandelaars: één zwarte mantel tot op de grond met een diepe kap. Ze zijn allemaal precies gelijk,
// dus aan de vorm is niet te zien wie het is of wat iemand draagt.
let mantel;
export function maakSchim(nr) {
  const g = new THREE.Group(), lijf = new THREE.Group(), M = new THREE.MeshBasicMaterial({ color: '#05060c' });
  mantel ||= new THREE.LatheGeometry([[0.44, 0], [0.43, 0.25], [0.37, 0.8], [0.31, 1.15], [0.29, 1.34], [0.2, 1.46], [0.21, 1.56], [0.245, 1.7], [0.225, 1.86], [0.13, 1.99], [0, 2.05]].map((q) => new THREE.Vector2(...q)), 20);
  const m = new THREE.Mesh(mantel, M); m.castShadow = true; const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.2, 8), new THREE.MeshBasicMaterial({ color: '#ffc566' })), kapje = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 8), M), arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.42, 8), M), gl = gloedSprite('#ffb04a', 1.15, 0.7);
  arm.position.set(0.3, 1.14, 0.22); arm.rotation.set(1.15, 0, -0.5); lamp.position.set(0.4, 0.9, 0.42); kapje.position.set(0.4, 1.05, 0.42); gl.position.copy(lamp.position); lijf.add(m, arm, lamp, kapje, gl); g.add(lijf);
  return { g, lijf, tik(t, loop) { const u = t * (loop ? 7 : 1.6) + nr * 1.7; lijf.position.y = loop ? Math.abs(Math.sin(u)) * 0.045 : 0; lijf.rotation.z = Math.sin(u) * (loop ? 0.035 : 0.01); } };
}
export function maakSpook(kleur, nr) {
  const u = { k: { value: new THREE.Color('#a9c8ff') }, a: { value: 1 }, voet: { value: 0 }, maat: { value: 1 } };
  const M = new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexColors: true,
    vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 n,v,c; varying float y; void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n n=normalMatrix*objectNormal; vec4 w=modelMatrix*vec4(transformed,1.); vec4 q=viewMatrix*w; v=-q.xyz; y=w.y; c=color; gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform vec3 k; uniform float a,voet,maat; varying vec3 n,v,c; varying float y; void main(){ float r=pow(1.-abs(dot(normalize(n),normalize(v))),1.7), h=smoothstep(.15,1.15,(y-voet)/maat); vec3 l=mix(c,k*.55,.38)*(.55+.3*normalize(n).y)+k*r*.95; gl_FragColor=vec4(l,(.5+r*.45)*h*a); if(gl_FragColor.a<.01) discard; }' });
  const f = maakPop(kleur, nr, { mat: M }), gl = gloedSprite('#8fb6ff', 4.2, 0.5); gl.position.y = 1.2; f.g.add(gl);
  return { ...f, tik: f.tik, zet(a, voet, maat) { u.a.value = a; u.voet.value = voet; u.maat.value = maat; gl.material.opacity = 0.32 * a; } };
}
