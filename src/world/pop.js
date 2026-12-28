// Dorpelingen en nachtfiguren. De vormen zijn vooraf gebakken (figuren/*.bin, zie tools/figuren/bak.mjs);
// hier krijgen ze gewrichten: schouders, ellebogen, heupen en knieën, plus een gezicht per gevoel.
import * as THREE from 'three'; import { gunzipSync } from 'fflate';
import { Bouwer, VERF, maakRng, lerp, klem, gloedSprite, glad } from './util.js';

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
      g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(k, (q) => (q / 255) ** 2 * d.kk), 3)); g.setAttribute('gloed', new THREE.BufferAttribute(Float32Array.from(gl, (q) => q / 50), 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, B + d.ix, d.i), 1));
      if (d.bi != null) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, B + d.bi, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, B + d.bw, n * 4), 4, true)); }
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, d.bi != null ? 1 : 0.2, 0), d.bi != null ? 1.6 : 0.8); kop.vorm[d.naam] = g;
    }
    return kop;
  }).catch((e) => { kast.delete(naam); throw e; }));
  return kast.get(naam);
}
// Waar elleboog en pols heen willen, per houding. `k` is de kant, S de halve schouderbreedte.
const HOUDING = {
  los: (k, S) => [[k * (S + 0.075), 1.16, -0.03], [k * (S + 0.09), 0.92, 0.06]], heup: (k, S, q) => [[k * (S + 0.19), 1.2, -0.05], [k * (0.2 + q.br * 0.03), 1.045, 0.09]],
  buik: (k, S, q) => [[k * (S + 0.13), 1.17, 0.02], [k * 0.13, 1.09, 0.25 + q.bk * 0.07]], samen: (k, S, q) => [[k * (S + 0.1), 1.17, 0.02], [k * 0.075, 1.055 + q.bk * 0.03, 0.235 + q.bk * 0.08]],
  open: (k, S) => [[k * (S + 0.1), 1.19, 0.05], [k * (S + 0.13), 1.24, 0.3]], open2: (k, S) => [[k * (S + 0.13), 1.2, 0.03], [k * (S + 0.24), 1.36, 0.2]],
  hoog: (k, S) => [[k * (S + 0.23), 1.58, 0.02], [k * (S + 0.33), 1.82, 0.06]], wang: (k, S) => [[k * (S + 0.12), 1.2, 0.14], [k * 0.175, 1.42, 0.27]],
  laag: (k, S, q) => [[k * (S + 0.055), 1.165, 0.03], [k * 0.07, 0.95, 0.21 + q.bk * 0.12]], lamp: (k, S) => [[k * (S + 0.1), 1.2, 0.04], [k * (S + 0.13), 1.16, 0.31]],
};

function pop(naam, nr, o = {}) {
  const g = new THREE.Group(), lijf = new THREE.Group(), maat = new THREE.Group(), hoofd = new THREE.Group(), keten = new THREE.Group(), mat = o.mat || VERF, rng = maakRng(900 + nr * 31); g.add(lijf); lijf.add(maat); maat.scale.setScalar(1.12); maat.add(hoofd, keten); keten.visible = false;
  const st = { g, lijf, hoofd, keten, mat, fase: rng() * 6, x: 0, z: 0, blik: 0, knik: 0, gebaar: null, gt: 0, vorig: 0, tel: 0, gaat: 0 }, nu = { b: 0, k: 0, kz: 0, buig: 0 }; let R = null; const T = [0, 1].map(() => ({ e: null, p: null }));
  st.doe = (wat, t) => { st.gebaar = wat; st.gt = t; };
  st.laad = () => (st.klaar ||= laadFiguur(naam).then((F) => {
    const bot = Array.from({ length: 9 }, () => new THREE.Bone()), zet = (i, ouder, p, q) => { bot[i].position.set(p[0] - (q?.[0] || 0), p[1] - (q?.[1] || 0), p[2] - (q?.[2] || 0)); ouder.add(bot[i]); }, armen = [];
    maat.add(bot[0]); F.armen.forEach(([s, e, w], i) => { zet(1 + i * 2, bot[0], s); zet(2 + i * 2, bot[1 + i * 2], e, s); armen.push({ s: V(s), a: V(e).sub(V(s)), b: V(w).sub(V(e)) }); }); armen.forEach((a) => { a.la = a.a.length(); a.lb = a.b.length(); a.a.normalize(); a.b.normalize(); });
    for (const k of [-1, 1]) { const i = k < 0 ? 5 : 7, hp = [k * 0.085 + F.zw, 0.86, 0], kn = [k * 0.098 + F.zw * 0.7, 0.5, 0.03]; zet(i, bot[0], hp); zet(i + 1, bot[i], kn, hp); }
    const kl = o.tint && new THREE.Color(o.tint), M = (geo, huid) => { if (kl) { geo = geo.clone(); const c = geo.attributes.color, G = geo.attributes.gloed; for (let i = 0; i < c.count; i++) if (!(G.getX(i) > 0.3)) c.setXYZ(i, c.getX(i) * kl.r, c.getY(i) * kl.g, c.getZ(i) * kl.b); } const m = huid ? new THREE.SkinnedMesh(geo, mat) : new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = !o.mat; if (huid) m.boundingSphere = geo.boundingSphere.clone(); return m; };
    const huid = M(F.vorm.lijf, true), oud = [g.position.clone(), g.quaternion.clone(), g.scale.clone(), g.parent], sk = new THREE.Skeleton(bot); maat.add(huid); maat.updateMatrixWorld(true); sk.calculateInverses(); huid.bind(sk, huid.matrixWorld);
    hoofd.position.set(...F.nek); hoofd.add(M(F.vorm.hoofd)); const gez = {}; for (const [n, geo] of Object.entries(F.vorm)) if (n.startsWith('g-')) { const m = M(geo); m.visible = n === 'g-rust'; hoofd.add(m); gez[n.slice(2)] = m; }
    if (!o.mat) for (const l of F.lampen) { const s = gloedSprite(l.k, l.s * 1.3, 1); s.material.opacity = 0.55; s.position.set(...l.p); maat.add(s); }
    // De ketting: gouden schakels over de schouders, met een grote penning op de borst.
    if (F.keten?.length > 6) { const b = new Bouwer(maakRng(5)), K = F.keten, n = K.length; for (let i = 0; i < n; i++) { b.balk(K[i], K[(i + 1) % n], 0.024, '#c98f2a', { rond: true, z: 8, g: 0.2 }); b.bol(0.024, '#ffd766', { p: K[i], g: 0.35, d: 2 }); } const p = K[6]; b.buis(0.088, 0.088, 0.03, '#ffcf52', { p: [p[0], p[1] - 0.08, p[2] + 0.03], r: [Math.PI / 2 - 0.1, 0, 0], z: 26, g: 0.45 }); b.buis(0.055, 0.055, 0.04, '#b3262e', { p: [p[0], p[1] - 0.08, p[2] + 0.033], r: [Math.PI / 2 - 0.1, 0, 0], z: 22, g: 0.25 }); const m = b.mesh(mat, { zacht: true }); if (o.mat) m.visible = false; keten.add(m); }
    st.schouder = F.SB; R = { F, bot, armen, gez, gez0: 'rust' }; st.tik(st.vorig, 0); return st;
  }).catch((e) => { console.error('figuur', e); return st; })); if (!o.lui) st.laad();
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), D = new THREE.Vector3(), Hh = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), W = new THREE.Vector3(), P0 = new THREE.Vector3();
  // Zet een arm zo dat de pols op `p` komt en de elleboog richting `e` wijst.
  const buigArm = (i, e, p) => { const a = R.armen[i], r = a.la + a.lb; D.copy(p).sub(a.s); const d = klem(D.length(), 0.1, r * 0.995); D.normalize(); const x = (a.la * a.la - a.lb * a.lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a.la * a.la - x * x)); Hh.copy(e).sub(a.s).addScaledVector(D, -Hh.dot(D)); if (Hh.lengthSq() < 1e-5) Hh.set(i ? 1 : -1, -0.3, -0.4).addScaledVector(D, -Hh.dot(D)); Hh.normalize(); A.copy(D).multiplyScalar(x).addScaledVector(Hh, h); B.copy(D).multiplyScalar(d).sub(A).normalize(); A.normalize(); q1.setFromUnitVectors(a.a, A); q2.setFromUnitVectors(a.b, B); R.bot[1 + i * 2].quaternion.copy(q1); R.bot[2 + i * 2].quaternion.copy(q1.invert().multiply(q2)); };
  const gezicht = (n) => { if (!R.gez[n]) n = 'rust'; if (R.gez0 === n) return; R.gez[R.gez0].visible = false; R.gez[n].visible = true; R.gez0 = n; };
  st.tik = (t, loop) => {
    const dt = Math.min(0.1, Math.max(0, t - st.vorig)); st.vorig = t; st.land = false; if (!R) return void st.laad();
    const f = st.fase, w = st.gebaar, u = t - st.gt, F = R.F, S = F.SB, v = (n, d, s) => (nu[n] += (d - nu[n]) * (1 - Math.exp(-dt * s))), sin = Math.sin;
    // De benen volgen de echte snelheid, zodat voeten niet over de grond glijden.
    const af = g.position.distanceTo(P0); P0.copy(g.position); const vs = dt > 0 && af < 2 ? af / dt / (g.scale.x || 1) : 0; st.snel = lerp(st.snel || 0, loop ? klem(vs, 1.2, 6.5) : 0, 1 - Math.exp(-dt * 9)); st.gaat += ((loop ? 1 : 0) - st.gaat) * (1 - Math.exp(-dt * 8)); const ren = glad(2.2, 5.2, st.snel), pas = lerp(0.95, 1.55, ren); st.tel += (st.snel * dt * Math.PI) / pas; const p = st.tel + f, G = st.gaat;
    let hop = 0, rz = 0, kn = st.knik, kz = F.scheef * (1 - G), b = st.blik + F.draai * 0.6 * (1 - G), buig = 0, sy = 1, gz = 'rust';
    const s = sin(t * 1.9 + f), H = [0, 1].map((i) => { const k = i ? 1 : -1; return (HOUDING[st.slaapt ? 'laag' : F.arm?.[i]] || HOUDING.los)(k, S, F).map((q) => V(q)); });
    if (!st.slaapt) { sy = 1 + s * 0.006; rz = sin(t * 0.9 + f) * 0.012 * (1 - G); kn += sin(t * 1.9 + f - 0.6) * 0.02; for (const a of H) a[1].y += s * 0.006; }
    if (G > 0.01) { const zw = lerp(0.2, 0.3, ren); hop += Math.abs(sin(p)) * lerp(0.02, 0.085, ren) * G; buig += lerp(0.03, 0.13, ren) * G; rz += sin(p) * 0.025 * G; kn += (Math.cos(p * 2 - 0.8) * 0.025 - buig * 0.6) * G; H.forEach((a, i) => { const k = i ? 1 : -1, z = sin(p + (i ? Math.PI : 0)) * zw; a[0].lerp(W.set(k * (S + 0.1), 1.18, -0.06 + z * 0.35), G); a[1].lerp(W.set(k * (S + 0.07), lerp(0.96, 1.08, ren) + Math.abs(z) * 0.12, 0.09 + ren * 0.08 + z), G); }); const h = sin(p) >= 0; st.land = ren > 0.5 && h !== st.hv; st.hv = h; }
    const zet = (i, n, dx = 0, dy = 0, dz = 0) => { const k = i ? 1 : -1, q = HOUDING[n](k, S, F); H[i][0].set(...q[0]); H[i][1].set(q[1][0] + dx * k, q[1][1] + dy, q[1][2] + dz); };
    if (w === 'praat') { gz = sin(t * 17 + f) + sin(t * 11.3 + f * 2) > -0.1 ? 'praat' : 'rust'; kn += sin(t * 5 + f) * 0.045; kz += sin(t * 2.3 + f) * 0.06; if (G < 0.5) { zet(0, 'open', sin(t * 2.3 + f) * 0.05, sin(t * 3.7 + f) * 0.07, sin(t * 3 + f) * 0.04); zet(1, 'open2', sin(t * 2.9 + f) * 0.05, sin(t * 4.3 + f + 2) * 0.08, 0); } }
    if (w === 'juich') { gz = 'juich'; const j = Math.abs(sin(t * 5.2 + f)); hop += j * 0.3; sy = 0.985 + j * 0.03; zet(0, 'hoog', sin(t * 10.4 + f) * 0.06, j * 0.05); zet(1, 'hoog', -sin(t * 10.4 + f) * 0.06, j * 0.05); kn -= 0.16; }
    if (w === 'droef') { gz = 'droef'; kn = 0.2 + sin(t * 1.4 + f) * 0.03; buig += 0.05; if (G < 0.5) { zet(0, 'laag'); zet(1, 'laag'); } }
    if (w === 'schrik') { const e = Math.exp(-u * 2.6); gz = 'schrik'; hop += (u < 0.42 ? sin((u / 0.42) * Math.PI) : 0) * 0.28; buig -= e * 0.1; const tr = sin(t * 31) * 0.006; zet(0, 'wang', tr); zet(1, 'wang', tr); kn -= 0.08 * e; }
    if (w === 'zwaai') { gz = 'juich'; zet(1, 'hoog', sin(t * 8.5) * 0.11, -0.05); kz += 0.08; }
    if (w === 'wijs') { zet(1, 'lamp', 0, sin(p * 2) * 0.012 * G); }
    if (w === 'knik') kn += Math.max(0, sin(u * 7)) * 0.22;
    if (st.slaapt) { gz = 'slaap'; b = F.draai; kn = 0; kz = F.scheef; }
    else { const kn2 = (t * 0.29 + f * 1.7) % 1; if (gz === 'rust' && (kn2 < 0.03 || (kn2 > 0.07 && kn2 < 0.092 && f > 3))) gz = 'slaap'; }
    lijf.position.y = hop; lijf.scale.set(1, sy, 1); lijf.rotation.z = rz; lijf.rotation.x = v('buig', buig, 7); hoofd.rotation.set(v('k', kn, 12), v('b', klem(b, -1.05, 1.05), 5), v('kz', kz, 9)); gezicht(gz);
    if (F.arm) H.forEach((a, i) => { const q = T[i], e = 1 - Math.exp(-dt * (w === 'schrik' ? 20 : 11)); if (!q.p) { q.e = a[0].clone(); q.p = a[1].clone(); } q.e.lerp(a[0], e); q.p.lerp(a[1], e); buigArm(i, q.e, q.p); });
    // Lopen: heupen zwaaien, de knie buigt als het been naar voren komt. Onder een lange rok zijn de passen klein.
    const zwaai = lerp(0.42, 0.72, ren) * G * (F.jurk ? 0.36 : 1), knie = lerp(0.55, 1.15, ren) * G * (F.jurk ? 0.4 : 1); [0, 1].forEach((i) => { const q = p + (i ? 0 : Math.PI), B1 = R.bot[5 + i * 2], B2 = R.bot[6 + i * 2]; B1.rotation.x = -sin(q) * zwaai; B2.rotation.x = (0.08 * G + Math.max(0, Math.cos(q - 0.25)) ** 1.4 * knie); });
    if (F.jurk) R.bot[0].rotation.y = sin(p) * 0.05 * G;
  };
  return st;
}
export const maakPop = (kleur, nr = 0, o = {}) => pop('pop-' + (nr % 16), nr, o);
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
