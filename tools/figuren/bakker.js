// Maakt één figuur, vereenvoudigt de vormen en legt vast welk punt met welk gewricht meebeweegt.
import * as THREE from 'three'; import { MeshoptSimplifier as MS } from 'meshoptimizer';
globalThis.document ||= { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
import { zacht, FIG, krom } from './figuur.js'; import { maakRol } from './rollen.js'; import { KLEUREN } from '../../src/roles.js'; import { glad, klem } from '../../src/world/util.js';
const ROLNR = { kruiden: 2, wachter: 3, stroper: 4, slotenmaker: 5, speelman: 6, schim: 7, mantel: 7 };
// 0 romp, 1 en 2 linkerarm, 3 en 4 rechterarm, 5 en 6 linkerbeen, 7 en 8 rechterbeen, 9 en 10 polsen, 11 en 12 vingers
const RUST = (F) => { const SB = 0.205 - (F.vrouw ? 0.03 : 0) + (F.breed || 0) * 0.03 + (F.buik || 0) * 0.01; return [[SB + 0.17, 1.22, -0.005], [SB + 0.295, 0.995, 0.03]]; };
const V = (a) => new THREE.Vector3(...a);

function plat(root, kies) { // alle vormen met dit label, in de ruimte van `root`
  const L = []; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert();
  root.traverse((m) => { if (!m.isMesh) return; const tag = m.userData.tag || 'spul'; if (!kies(tag)) return; let g = m.geometry.clone(); g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); L.push({ g, tag }); }); return L;
}
function lichter(g, fout, deel) {
  if (!g.index) { const p = g.attributes.position, k = new Map(), id = [], nieuw = []; for (let i = 0; i < p.count; i++) { const n = g.attributes.normal, c = g.attributes.color, s = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i) * 0.02, n.getY(i) * 0.02, n.getZ(i) * 0.02, c.getX(i) * 0.05].map((q) => Math.round(q * 2000)).join(); let j = k.get(s); if (j == null) { j = nieuw.length; k.set(s, j); nieuw.push(i); } id.push(j); } const h = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'color', 'gloed']) { const A = g.attributes[a], u = new Float32Array(nieuw.length * A.itemSize); nieuw.forEach((q, i) => { for (let d = 0; d < A.itemSize; d++) u[i * A.itemSize + d] = A.array[q * A.itemSize + d]; }); h.setAttribute(a, new THREE.BufferAttribute(u, A.itemSize)); } h.setIndex(id); g = h; }
  const P = new Float32Array(g.attributes.position.array), K = g.attributes.color.array, ix = new Uint32Array(g.index.array), n = P.length / 3, at = new Float32Array(n * 6), N = g.attributes.normal.array;
  for (let i = 0; i < n; i++) at.set([K[i * 3], K[i * 3 + 1], K[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], i * 6);
  const [r] = MS.simplifyWithAttributes(ix, P, 3, at, 6, [0.007, 0.007, 0.007, 0.0016, 0.0016, 0.0016].map((q) => q / MS.getScale(P, 3) ), null, Math.min(ix.length, Math.max(36, Math.floor((ix.length * deel) / 3) * 3)), fout, ['ErrorAbsolute']);
  return { g, r };
}
// Zachte schaduw in plooien en kieren: onder de hoedrand, in de kraag, onder de riem. Elk punt kijkt hoeveel stof er vlakbij in de weg zit.
function kierschaduw(alle, doel) {
  const R = 0.17, vak = new Map(), sl = (x, y, z) => `${Math.floor(x / R)},${Math.floor(y / R)},${Math.floor(z / R)}`, a = V([0, 0, 0]), b = V([0, 0, 0]), c = V([0, 0, 0]), n = V([0, 0, 0]);
  for (const m of alle) for (let i = 0; i < m.ix.length; i += 3) { [a, b, c].forEach((q, j) => q.fromArray(m.pos, m.ix[i + j] * 3).applyMatrix4(m.M)); n.crossVectors(b.clone().sub(a), c.clone().sub(a)); const o = n.length() / 2; if (o < 1e-9) continue; n.normalize(); const q = a.clone().add(b).add(c).divideScalar(3), k = sl(q.x, q.y, q.z); if (!vak.has(k)) vak.set(k, []); vak.get(k).push([q.x, q.y, q.z, n.x, n.y, n.z, o]); }
  for (const m of doel) {
    const N = m.pos.length / 3, ao = new Float32Array(N), nm = new THREE.Matrix3().getNormalMatrix(m.M);
    for (let i = 0; i < N; i++) {
      a.fromArray(m.pos, i * 3).applyMatrix4(m.M); n.fromArray(m.nor, i * 3).applyMatrix3(nm).normalize(); a.addScaledVector(n, 0.004); let s = 0; const gx = Math.floor(a.x / R), gy = Math.floor(a.y / R), gz = Math.floor(a.z / R);
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const q of vak.get(`${gx + x},${gy + y},${gz + z}`) || []) { const dx = q[0] - a.x, dy = q[1] - a.y, dz = q[2] - a.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R * R || d2 < 1e-7) continue; const d = Math.sqrt(d2), cv = (n.x * dx + n.y * dy + n.z * dz) / d, ct = -(q[3] * dx + q[4] * dy + q[5] * dz) / d; if (cv <= 0.05 || ct <= 0) continue; s += (q[6] * cv * ct) / (Math.PI * d2 + q[6]) * (1 - d / R); }
      ao[i] = klem(s * 1.25, 0, 0.85);
    }
    for (let r = 0; r < 2; r++) { const som = new Float32Array(N), t = new Float32Array(N); for (let i = 0; i < m.ix.length; i += 3) for (let j = 0; j < 3; j++) { const p = m.ix[i + j], q = m.ix[i + (j + 1) % 3]; som[p] += ao[q]; t[p]++; som[q] += ao[p]; t[q]++; } for (let i = 0; i < N; i++) if (t[i]) ao[i] = ao[i] * 0.5 + (som[i] / t[i]) * 0.5; }
    for (let i = 0; i < N; i++) if (m.gl[i] < 0.2) { m.kl[i * 3] *= 1 - ao[i] * 0.72; m.kl[i * 3 + 1] *= 1 - ao[i] * 0.86; m.kl[i * 3 + 2] *= 1 - ao[i] * 0.84; }
  }
}
// Van welk materiaal is elk punt? 1 huid, 2 stof, 3 broekstof, 4 leer, 5 haar. De shader tekent daar de weving, de plooien en de glans bij.
function soorten(m, F) {
  const K = (k) => { const c = new THREE.Color(k), l = Math.hypot(c.r, c.g, c.b) || 1; return [c.r / l, c.g / l, c.b / l, l]; }, lijkt = (c, q, e = 0.05) => q && Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) < e, hu = K(F.huid), ha = F.haar && K(F.haar), br = F.broek && K(F.broek), le = ['#5d3a25', F.leer || '#5a3a28', '#4a2f20', '#6b4128'].map(K);
  m.so = m.tg.map((tag, i) => { const r = m.kl[i * 3], g = m.kl[i * 3 + 1], b = m.kl[i * 3 + 2], l = Math.hypot(r, g, b) || 1, c = [r / l, g / l, b / l, l]; if (m.gl[i] > 0.04) return 0; if (tag === 'gezicht') return l < 0.12 && !lijkt(c, hu) ? 5 : lijkt(c, hu, 0.22) ? 1 : 0; if (tag.startsWith('hand') || lijkt(c, hu, 0.035)) return 1; if (tag === 'hoofd') return lijkt(c, ha, 0.09) ? 5 : 2; if (tag.startsWith('been')) return lijkt(c, br, 0.07) ? 3 : m.pos[i * 3 + 1] < 0.45 ? 4 : 3; if (le.some((q) => lijkt(c, q, 0.06))) return 4; return tag === 'stof' || tag === 'cape' ? 2 : 0; });
}
export async function bak(naam) {
  await MS.ready; const nr = naam.startsWith('pop-') ? +naam.slice(4) : ROLNR[naam], speler = naam.startsWith('pop-');
  const maak = (gevoel) => speler ? zacht(KLEUREN[nr] || FIG[nr].kleur, nr, { gevoel, arm: RUST }) : maakRol(nr, { gevoel, arm: null, leeg: naam === 'mantel' });
  const fig = maak('rust'), D = fig.userData, { F, SB } = D, hd = fig.children.find((c) => c.isGroup && c.userData.hoofd); fig.scale.setScalar(1); fig.updateMatrixWorld(true);
  const kop = { delen: [], tot: 0 }, meshes = [];
  const armas = [0, 1].map((i) => ({ S: V(D.sch[i]), E: V(D.elle[i]), W: V(D.pols[i]) }));
  const gew = (tag, x, y, z) => { // gewicht per gewricht
    const w = new Array(13).fill(0); if (speler && (tag === 'handL' || tag === 'handR')) { const i = tag === 'handL' ? 0 : 1, a = armas[i], t = V([x, y, z]).sub(a.W).dot(a.W.clone().sub(a.E).normalize()), h = glad(-0.045, 0.0, t), v = glad(0.078, 0.112, t); w[2 + i * 2] = 1 - h; w[9 + i] = h * (1 - v); w[11 + i] = h * v; return w; } if (tag === 'beenL' || tag === 'beenR') { const b = tag === 'beenL' ? 5 : 7, k = glad(0.56, 0.44, y), h = glad(0.93, 0.8, y); w[b] = (1 - k) * h; w[b + 1] = k * h; w[0] = 1 - h; return w; } if (tag === 'star' || !speler && tag === 'spul') { w[0] = 1; return w; }
    let rest = 1; if (speler) for (const [i, a] of armas.entries()) { const p = V([x, y, z]), as = a.E.clone().sub(a.S), L = as.length(); as.normalize(); const u = p.clone().sub(a.S).dot(as), dw = p.clone().sub(a.S).addScaledVector(as, -klem(u, 0, L)).length(), fo = a.W.clone().sub(a.E), t = klem(p.clone().sub(a.E).dot(fo) / fo.lengthSq()), df = p.clone().sub(a.E).addScaledVector(fo, -t).length(), af = Math.min(dw, df);
      if (tag === 'cape') { const q = 0.4 * glad(SB - 0.03, SB + 0.1, x * (i ? 1 : -1)); w[1 + i * 2] = q; rest -= q; continue; }
      // Hoort dit punt bij de arm of bij de romp? Zo blijft de stof onder de oksel strak om de arm en trekt de romp niet mee omhoog.
      const q = glad(-0.03, 0.085, u) * glad(0.155, 0.095, af) * glad(-0.02, 0.028, D.romp(x, y, z) - (af - 0.074)); if (q <= 0) continue; const bis = as.clone().add(fo.clone().normalize()).normalize(), v = glad(-0.05, 0.05, p.clone().sub(a.E).dot(bis)); w[1 + i * 2] = q * (1 - v); w[2 + i * 2] = q * v; rest -= q; }
    if (tag === 'stof' && F.lijf !== 'jurk') { const q = rest * 0.62 * glad(0.98, 0.72, y), r = glad(-0.09, 0.09, x); w[5] += q * (1 - r); w[7] += q * r; rest -= q; } w[0] += rest; return w;
  };
  const voeg = (naam, L, huid, fout, deel) => { const pos = [], nor = [], kl = [], gl = [], bi = [], bw = [], ix = [], plek = [], tg = []; for (const { g: g0, tag } of L) { const { g, r } = lichter(g0, ...((g0.computeBoundingSphere(), g0.boundingSphere.radius < (huid ? 0.24 : 0.075)) ? [fout * (huid ? 0.45 : 0.3), deel] : tag === 'hoofd' && F.kapsel === 'krullen' ? [0.0011, 0.16] : [fout, deel])), k = new Map(); for (const q of r) { let j = k.get(q); if (j == null) { j = pos.length / 3; k.set(q, j); const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, x = P.getX(q), y = P.getY(q), z = P.getZ(q); pos.push(x, y, z); nor.push(N.getX(q), N.getY(q), N.getZ(q)); kl.push(C.getX(q), C.getY(q), C.getZ(q)); gl.push(g.attributes.gloed.getX(q)); tg.push(tag); if (huid) { const w = gew(tag, x, y, z).map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = w.reduce((a, b) => a + b[0], 0) || 1; bi.push(...w.map((q) => q[1])); bw.push(...w.map((q) => q[0] / s)); } } ix.push(j); } plek.push(tag); }
    meshes.push({ naam, pos, nor, kl, gl, bi, bw, ix, tg }); };
  const isKop = (t) => t === 'gezicht' || t === 'hoofd', spulKop = new Set(); hd.traverse((m) => m.isMesh && (m.userData.tag || 'spul') === 'spul' && (m.userData.tag = 'hoofd'));
  const ho2 = D.hang?.g; if (ho2) ho2.removeFromParent(); const lijf = plat(fig, (t) => !isKop(t)); voeg('lijf', lijf, true, 0.0034, 0.04);
  if (ho2) { ho2.position.set(0, 0, 0); voeg('hang', plat(ho2, () => true), false, 0.0022, 0.2); }
  voeg('hoofd', plat(hd, (t) => t === 'hoofd'), false, 0.0032, 0.05);
  const stand = speler ? ['rust', 'praat', 'juich', 'schrik', 'droef', 'slaap'] : ['rust']; for (const s of stand) { const f = s === 'rust' ? fig : maak(s), h = f.children.find((c) => c.isGroup && c.userData.hoofd); f.updateMatrixWorld(true); voeg('g-' + s, plat(h, (t) => t === 'gezicht'), false, 0.0015, 0.06); }
  if (speler) { // materialen en zachte schaduw in de kieren
    fig.updateMatrixWorld(true); const ik = new THREE.Matrix4(), hm = hd.matrixWorld.clone(); for (const m of meshes) { m.M = m.naam === 'lijf' ? ik : hm; soorten(m, F); }
    const vast = meshes.filter((m) => m.naam === 'lijf' || m.naam === 'hoofd'), rust = meshes.find((m) => m.naam === 'g-rust'); kierschaduw([...vast, rust].map((m) => ({ ...m })), [...vast, ...meshes.filter((m) => m.naam.startsWith('g-'))]); }
  // De ketting van de burgemeester volgt de schouders en de borst.
  if (speler) { const zij = [], ray = new THREE.Raycaster(); const T = meshes[0], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3)); const arm = (i) => { let s = 0; for (let j = 0; j < 4; j++) if ((T.bi[i * 4 + j] > 0 && T.bi[i * 4 + j] < 5) || T.bi[i * 4 + j] > 8) s += T.bw[i * 4 + j]; return s; }, ix = []; for (let i = 0; i < T.ix.length; i += 3) if (Math.max(arm(T.ix[i]), arm(T.ix[i + 1]), arm(T.ix[i + 2])) < 0.6) ix.push(T.ix[i], T.ix[i + 1], T.ix[i + 2]); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const raak = (o, d) => { ray.set(V(o), V(d).normalize()); return ray.intersectObject(m, false)[0]?.point; }, b = 0.155 + (F.breed || 0) * 0.02, NV = 13; for (let i = 0; i < NV; i++) { const t = (i / (NV - 1)) * 2 - 1, p = raak([t * b, 1.475 - 0.27 * Math.cos((t * Math.PI) / 2) ** 0.9, 1], [0, 0, -1]); if (p) zij.push([p.x, p.y, p.z + 0.012]); } for (const [x, z] of [[1, 0.0], [0.85, -0.06], [0.45, -0.1], [-0.45, -0.1], [-0.85, -0.06], [-1, 0.0]]) { const p = raak([x * b, 2.4, z], [0, -1, 0]); if (p) zij.push([p.x, p.y + 0.01, p.z]); } D.keten = zij; }
  // Wie krom staat, buigt vanaf de heupen naar voren: het lijf, de armen, de nek en de ketting schuiven mee.
  if (speler && F.krom) { const L = meshes[0]; for (let i = 0; i < L.pos.length; i += 3) { const y = L.pos[i + 1], h = (krom(F, y + 0.005) - krom(F, y - 0.005)) / 0.01; L.pos[i + 2] += krom(F, y); const n = V([L.nor[i], L.nor[i + 1] - h * L.nor[i + 2], L.nor[i + 2]]).normalize(); L.nor[i] = n.x; L.nor[i + 1] = n.y; L.nor[i + 2] = n.z; } for (const a of armas) for (const q of [a.S, a.E, a.W]) q.z += krom(F, q.y); hd.position.z += krom(F, 1.62); for (const q of D.keten || []) q[2] += krom(F, q[1]); }
  const kleine = []; fig.traverse((m) => { if (m.isSprite) { const p = m.getWorldPosition(V([0, 0, 0])); kleine.push({ p: p.toArray(), k: '#' + new THREE.Color().copy(m.material.color).multiplyScalar(2).getHexString(), s: m.scale.x }); } });
  const kop0 = { naam, v: F.vrouw ? 1 : 0, SB, br: D.br, bk: D.bk, arm: speler ? FIG[nr].arm : null, draai: F.draai || 0, maat: speler ? F.maat : null, krom: speler ? F.krom || 0 : 0, hang: D.hang ? { arm: D.hang.arm, t: D.hang.t, uit: D.hang.uit || 0 } : null, scheef: F.scheef || 0, jurk: F.lijf === 'jurk' ? 1 : 0, nek: hd.position.toArray(), armen: armas.map((a) => [a.S, a.E, a.W].map((q) => q.toArray())), keten: D.keten || null, lampen: kleine, zw: D.zw, delen: [] };
  const stuk = []; let off = 0; const duw = (T, a) => { const u = Buffer.from(new T(a).buffer), p = (4 - (off % 4)) % 4; if (p) { stuk.push(Buffer.alloc(p)); off += p; } const o = off; stuk.push(u); off += u.length; return o; };
  for (const m of meshes) { const n = m.pos.length / 3, kk = Math.max(1, ...m.kl), d = { naam: m.naam, n, i: m.ix.length, kk, p: duw(Int16Array, m.pos.map((q) => Math.round(q * 10000))), no: duw(Int8Array, m.nor.map((q) => Math.round(q * 127))), k: duw(Uint8Array, m.kl.map((q) => Math.round(Math.sqrt(Math.max(0, q) / kk) * 255))), g: duw(Uint8Array, m.gl.map((q) => Math.round(q * 50))), ix: duw(Uint16Array, m.ix) }; if (m.so) d.so = duw(Uint8Array, m.so); if (n > 65535) throw new Error('te veel punten'); if (m.bi.length) { d.bi = duw(Uint8Array, m.bi); d.bw = duw(Uint8Array, m.bw.map((q) => Math.round(q * 255))); } kop0.delen.push(d); }
  const js = Buffer.from(JSON.stringify(kop0)), pad = (4 - ((js.length + 4) % 4)) % 4, len = Buffer.alloc(4); len.writeUInt32LE(js.length + pad); return { buf: Buffer.concat([len, js, Buffer.alloc(pad, 32), ...stuk]), info: meshes.map((m) => `${m.naam}:${m.ix.length / 3}`).join(' ') };
}
