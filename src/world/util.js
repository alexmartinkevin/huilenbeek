import * as THREE from 'three';

// ---------- vaste toevalsgetallen: het dorp ziet er elke keer hetzelfde uit ----------
export function maakRng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const glad = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const inUit = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const uit = (t) => 1 - Math.pow(1 - t, 3);
export const terugveer = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function ruis(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, n = 4) {
  let s = 0, a = 0.5;
  for (let i = 0; i < n; i++) { s += a * ruis(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; }
  return s;
}

// ---------- bouwer: plakt gekleurde vormen aan elkaar tot één mesh ----------
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
export class Bouwer {
  constructor(rng = Math.random) { this.pos = []; this.kl = []; this.gl = []; this.rng = rng; }
  // o: {p,r,s} plaats, draaiing, schaal; v = kleurverschil per vlak; k(x,y,z) = tintfunctie; g = gloed
  voeg(geo, kleur, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const a = g.attributes.position;
    if (o.m) _m.copy(o.m);
    else {
      _p.set(...(o.p || [0, 0, 0])); _e.set(...(o.r || [0, 0, 0])); _q.setFromEuler(_e);
      const s = o.s ?? 1; if (Array.isArray(s)) _s.set(...s); else _s.setScalar(s);
      _m.compose(_p, _q, _s);
    }
    const spiegel = _m.determinant() < 0;
    const basis = new THREE.Color(kleur), vv = o.v ?? 0.05;
    const heel = 1 + (this.rng() - 0.5) * (o.vh ?? 0);
    for (let i = 0; i < a.count; i += 3) {
      const f = heel * (1 + (this.rng() - 0.5) * 2 * vv);
      for (let j = 0; j < 3; j++) {
        const n = spiegel ? i + 2 - j : i + j;
        _v.fromBufferAttribute(a, n).applyMatrix4(_m);
        this.pos.push(_v.x, _v.y, _v.z);
        const t = f * (o.k ? o.k(_v.x, _v.y, _v.z) : 1);
        this.kl.push(basis.r * t, basis.g * t, basis.b * t);
        this.gl.push(o.g ?? 0);
      }
    }
    return this;
  }
  doos(w, h, d, kleur, o = {}) { const n = o.n || [1, 1, 1]; return this.voeg(new THREE.BoxGeometry(w, h, d, ...n), kleur, o); }
  buis(r1, r2, h, kleur, o = {}) { return this.voeg(new THREE.CylinderGeometry(r1, r2, h, o.z ?? 8, o.hz ?? 1, o.open ?? false), kleur, o); }
  bol(r, kleur, o = {}) { return this.voeg(new THREE.IcosahedronGeometry(r, o.d ?? 1), kleur, o); }
  // Een balk tussen twee punten.
  balk(a, b, dik, kleur, o = {}) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), l = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const m = new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    const geo = o.rond ? new THREE.CylinderGeometry(o.top ?? dik / 2, dik / 2, l, o.z ?? 6) : new THREE.BoxGeometry(dik, l, o.dik2 ?? dik, 1, o.nl ?? 1, 1);
    return this.voeg(geo, kleur, { ...o, m });
  }
  vervorm(fn) {
    for (let i = 0; i < this.pos.length; i += 3) {
      _v.set(this.pos[i], this.pos[i + 1], this.pos[i + 2]); fn(_v);
      this.pos[i] = _v.x; this.pos[i + 1] = _v.y; this.pos[i + 2] = _v.z;
    }
    return this;
  }
  geometrie(zacht = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.kl, 3));
    g.setAttribute('gloed', new THREE.Float32BufferAttribute(this.gl, 1));
    g.computeVertexNormals();
    if (zacht) maakZacht(g);
    return g;
  }
  mesh(mat = VERF, o = {}) {
    const m = new THREE.Mesh(this.geometrie(o.zacht), mat);
    m.castShadow = o.schaduw ?? true; m.receiveShadow = o.vangt ?? true;
    return m;
  }
}
// Gemiddelde normalen voor punten die op dezelfde plek liggen.
export function maakZacht(g, hoek = 0.5) {
  const p = g.attributes.position, n = g.attributes.normal, kaart = new Map();
  const sl = (i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  const sleutels = [];
  for (let i = 0; i < p.count; i++) { const k = sl(i); sleutels.push(k); if (!kaart.has(k)) kaart.set(k, []); kaart.get(k).push(new THREE.Vector3().fromBufferAttribute(n, i)); }
  for (let i = 0; i < p.count; i++) {
    const eigen = new THREE.Vector3().fromBufferAttribute(n, i), som = new THREE.Vector3();
    for (const q of kaart.get(sleutels[i])) if (q.dot(eigen) > hoek) som.add(q);
    som.normalize(); n.setXYZ(i, som.x, som.y, som.z);
  }
  return g;
}

// Eén verfmateriaal voor bijna alles. Hoekpunten met `gloed` geven licht,
// geregeld met de uniform uLicht. Een zachte randgloed maakt vormen los van de nacht.
export const LICHT = { uRand: { value: new THREE.Color(0.1, 0.14, 0.3) }, uTijd: { value: 0 } };
export function verf(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...o.mat });
  m.userData.licht = { value: o.licht ?? 1 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uLicht = m.userData.licht; s.uniforms.uRand = LICHT.uRand; s.uniforms.uTijd = LICHT.uTijd;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gloed; varying float vGloed; uniform float uTijd;' + (o.plek ? 'varying vec3 vPlek;' : '') + (o.kop || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloed = gloed;' + (o.wind || '') + (o.plek ? 'vPlek = position;' : ''));
    if (o.platlicht) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloed; uniform float uLicht; uniform vec3 uRand;' + (o.plek ? 'varying vec3 vPlek;' + o.plekkop : ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.plek || ''))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${o.na || ''}
        totalEmissiveRadiance += diffuseColor.rgb * max(vGloed, 0.0) * uLicht;
        float rand = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        totalEmissiveRadiance += uRand * rand * (0.35 + diffuseColor.rgb) * clamp(normal.y * 0.6 + 0.6, 0.0, 1.0);`);
  };
  m.customProgramCacheKey = () => 'verf' + (o.platlicht ? 'p' : '') + (o.wind || '') + (o.kop || '') + (o.plek || '') + (o.na || '');
  return m;
}
export const VERF = verf();

// Verf voor gebouwen en het plein. Een negatieve `gloed` zegt van welk materiaal een vlak is; het patroon wordt
// in de shader getekend, dus het kost geen extra vormen. Ver weg vervaagt het vanzelf, zodat niets gaat flikkeren.
export const STEEN = -1, PAN = -2, PLANK = -3, KEI = -4, BLOK = -5, PLEISTER = -6;
export const BOUWVERF = verf({
  kop: 'varying vec3 vNo;', wind: 'vNo = normal;',
  plekkop: `varying vec3 vNo; float bultH = 0.0;
  float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float rs(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
  // voeg: 0 in de voeg, 1 op de steen
  float vg(vec2 f, vec2 m, vec2 z){ vec2 d = min(f, 1. - f) * m; return smoothstep(0., z.x, d.x) * smoothstep(0., z.y, d.y); }
  vec3 bouw(vec3 c, float code, vec3 P, vec3 N){
    vec3 a = abs(N); vec2 q = vec2(a.x > a.z ? P.z : P.x, P.y); float w = rs(q * 1.3) * .6 + rs(q * 4.1) * .4;
    if (code > -1.5 || (code < -4.5 && code > -5.5)) { // baksteen of grote blokken
      if (a.y > .7) return c;
      vec2 m = code > -1.5 ? vec2(.4, .15) : vec2(.95, .46); float r = floor(q.y / m.y); vec2 g = vec2(q.x / m.x + mod(r, 2.) * .5, q.y / m.y); float vaag = 1. - smoothstep(.3, .85, fwidth(g.y)); vec2 id = vec2(floor(g.x), r);
      float s = vg(fract(g), m, vec2(.028)); bultH = s * .012 * vaag; float t = hs(id + 7.);
      c *= 1. + (t - .5) * mix(.05, code > -1.5 ? .17 : .22, vaag); c = mix(c * (code > -1.5 ? 1.1 : .72), c, mix(1., s, vaag * .75));
      c = mix(c, c * vec3(1.08, .93, .86), step(.82, hs(id)) * .5 * vaag);
    } else if (code > -2.5) { // dakpannen, rij over rij
      float l = P.y / max(.25, sqrt(1. - N.y * N.y)); vec2 m = vec2(.3, .27); float r = floor(l / m.y); vec2 g = vec2((a.x > a.z ? P.z : P.x) / m.x + mod(r, 2.) * .5, l / m.y), f = fract(g); float vaag = 1. - smoothstep(.3, .85, fwidth(g.y));
      float rond = .16 * pow(abs(f.x - .5) * 2., 2.), y = f.y - rond; if (y < 0.) { r -= 1.; y += 1.; } float t = hs(vec2(floor(g.x), r));
      bultH = (smoothstep(0., .2, y) * smoothstep(0., .12, 1. - y) + .8 - .8 * pow(abs(f.x - .5) * 2., 3.)) * .011 * vaag;
      c *= 1. + (t - .5) * .34 * mix(.3, 1., vaag); c *= mix(1., mix(1.16, .74, smoothstep(.1, 1., y)) * mix(.62, 1., smoothstep(0., .09, y)), vaag * .85); c = mix(c, c * vec3(.82, 1., .74), smoothstep(.55, .85, w) * .5);
    } else if (code > -3.5) { // liggende planken
      if (a.y > .7) return c;
      float g = q.y / .29, r = floor(g), f = fract(g), vaag = 1. - smoothstep(.3, .85, fwidth(g)); bultH = smoothstep(0., .2, f) * smoothstep(0., .12, 1. - f) * .012 * vaag;
      c *= 1. + (hs(vec2(r, floor(q.x / 1.7 + hs(vec2(r, 3.)) * 3.))) - .5) * .12; c *= mix(1., mix(1.05, .93, f) * mix(.7, 1., smoothstep(0., .13, f) * smoothstep(0., .05, 1. - f)) , vaag); c *= 1. + (rs(vec2(q.x * 2.2, q.y * 26.)) - .5) * .1 * vaag;
    } else if (code > -4.5) { // keien in kringen rond het vuur
      if (a.y < .5) return c;
      float R = length(P.xz), A = atan(P.x, P.z) / 6.28318 + .5, b = .47, k = floor(R / b), n = max(6., floor(6.28318 * (k + .5) * b / (.5 + .22 * hs(vec2(k, 1.))))); vec2 g = vec2(A * n + hs(vec2(k, 5.)), R / b), f = fract(g); float wx = 6.28318 * R / n, vaag = 1. - smoothstep(.25, .8, max(fwidth(g.y), fwidth(R * 6.28318 / b) * .0)); vec2 id = vec2(mod(floor(g.x), n), k);
      vec2 d = min(f, 1. - f) * vec2(wx, b); float ho = length(max(vec2(.13) - d, 0.)), s = smoothstep(.13, .085, ho) * smoothstep(0., .03, min(d.x, d.y)), t = hs(id + 3.), u = hs(id + 11.);
      bultH = s * .03 * vaag + rs(P.xz * 7.) * .006;
      vec3 k1 = mix(vec3(.37, .265, .165), vec3(.52, .395, .26), t); k1 = mix(k1, vec3(.36, .32, .29), step(.72, u) * .75);
      // een ring van rode stenen om het vuur, en verderop een grijze
      float ro = smoothstep(.06, .0, abs(R - 3.05) - .23);
      k1 = mix(k1, mix(vec3(.25, .095, .055), vec3(.34, .15, .085), t), ro * .85);
      float rn = smoothstep(.06, .0, abs(R - 7.05) - .47) ; k1 = mix(k1, mix(vec3(.17, .165, .185), vec3(.25, .24, .255), t), rn * .85);
      vec3 vo = mix(vec3(.17, .12, .075), vec3(.11, .145, .05), smoothstep(5.5, 9.4, R + rs(P.xz * 1.1) * 2.4) * .85); k1 *= .95 + .12 * rs(P.xz * 3.);
      c = mix(mix(vo, k1, .82), mix(vo, k1, s), vaag); c *= mix(.72, 1., smoothstep(1.2, 2.6, R));
    } else { c *= .93 + .14 * w; c = mix(c, c * .86, smoothstep(.72, .95, rs(vec2(q.x * 5., q.y * .5))) * .6); }
    // onderaan wat vuil en mos, zoals bij oude muren
    if (code > -3.5 && a.y < .7 && code != -2.) c *= mix(vec3(.74, .76, .66), vec3(1.), smoothstep(-.05, .95, P.y + (w - .5) * .7));
    return c;
  }`,
  plek: 'if (vGloed < -.5) diffuseColor.rgb = bouw(diffuseColor.rgb, floor(vGloed + .5), vPlek, vNo);',
  na: `if (vGloed < -.5) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(bultH) * r1 + dFdy(bultH) * r2); normal = normalize(abs(det) * normal - gr * .8); }`,
});

// ---------- SDF naar mesh (surface nets), voor organische dieren ----------
export const sd = {
  bol: (x, y, z, c, r) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r,
  ei: (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; const k = Math.hypot(a, b, d); return (k - 1) * Math.min(r[0], r[1], r[2]); },
  staaf: (x, y, z, a, b, r1, r2 = r1) => {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = klem((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
    return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(r1, r2, t);
  },
  samen: (a, b, k) => { const h = klem(0.5 + (0.5 * (b - a)) / k); return lerp(b, a, h) - k * h * (1 - h); },
};
export function sdfGeo(fn, min, max, stap, kleurFn) {
  const N = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / stap) + 1), [nx, ny, nz] = N;
  const w = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) w[id(i, j, k)] = fn(min[0] + i * stap, min[1] + j * stap, min[2] + k * stap);
  const vert = new Int32Array(nx * ny * nz).fill(-1), pos = [], ind = [];
  const H = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const R = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const d = H.map((h) => w[id(i + h[0], j + h[1], k + h[2])]);
    if (d.every((q) => q < 0) || d.every((q) => q >= 0)) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of R) if (d[a] < 0 !== d[b] < 0) {
      const t = d[a] / (d[a] - d[b]);
      sx += lerp(H[a][0], H[b][0], t); sy += lerp(H[a][1], H[b][1], t); sz += lerp(H[a][2], H[b][2], t); n++;
    }
    vert[id(i, j, k)] = pos.length / 3;
    pos.push(min[0] + (i + sx / n) * stap, min[1] + (j + sy / n) * stap, min[2] + (k + sz / n) * stap);
  }
  const vlak = (a, b, c, d, om) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; om ? ind.push(a, c, b, a, d, c) : ind.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = w[id(i, j, k)] < 0;
    if (a !== w[id(i + 1, j, k)] < 0) vlak(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !a);
    if (a !== w[id(i, j + 1, k)] < 0) vlak(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !a);
    if (a !== w[id(i, j, k + 1)] < 0) vlak(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !a);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ind);
  return g;
}

// ---------- gloedplaatje ----------
let _gloed;
export function gloedTex() {
  if (_gloed) return _gloed;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  _gloed = new THREE.CanvasTexture(c); _gloed.colorSpace = THREE.SRGBColorSpace;
  return _gloed;
}
export function gloedSprite(kleur, maat, sterkte = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedTex(), color: new THREE.Color(kleur).multiplyScalar(sterkte), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(maat); return s;
}
