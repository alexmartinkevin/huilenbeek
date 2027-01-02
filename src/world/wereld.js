// De hele wereld bij elkaar, met camera, klok en nabewerking.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { LICHT, gloedTex, maakRng, lerp, klem, inUit, glad } from './util.js';
import { maakGrond, maakPlein, maakRots, maakNatuur, hoogte, beekZ, PAD_X, TOREN, MOLEN, KERK, HUT, ROTS, KUIPEN } from './land.js';
import { maakHuis, PLEKKEN } from './huis.js';
import * as G from './gebouwen.js';
import { maakWolf, maakRaaf, maakPodium } from './figuren.js';
import { maakPop, maakSchim } from './pop.js';
import { KLEUREN } from '../roles.js';
import { maakLucht, MAAN, OCHTENDZON } from './lucht.js';
import { maakAankleding, AANKLEED_PLEK, DICHT } from './aankleding.js';
import { maakFx } from './fx.js';
import { Bollen, Hart } from './bollen.js';

const KLEURPAS = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, px: { value: new THREE.Vector2() }, scherp: { value: 1 }, midden: { value: 0.52 }, vig: { value: 1 }, dicht: { value: 0 }, bloed: { value: 0 }, nacht: { value: 1 }, bron: { value: new THREE.Vector2() }, straal: { value: 0 }, straalkl: { value: new THREE.Color() }, stappen: { value: 14 } },
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float t,scherp,midden,vig,dicht,bloed,nacht,straal,stappen; uniform vec2 px,bron; uniform vec3 straalkl;
  void main(){
    float b=smoothstep(.2,.56,abs(u.y-midden))*scherp; vec3 c=texture2D(tDiffuse,u).rgb;
    if(b>.02){ float w=1.; for(int i=0;i<14;i++){ float a=float(i)*2.4, r=sqrt(float(i)+.6)*1.35*b; c+=texture2D(tDiffuse,u+vec2(cos(a),sin(a))*r*px).rgb; w+=1.; } c/=w; }
    // lichtbundels: het licht van zon of maan strijkt langs bomen en torens
    if(straal>.01){ float ra=px.y/px.x, s=0., j=fract(sin(dot(u,vec2(12.9898,78.233)))*43758.5453); for(int i=0;i<18;i++){ if(float(i)>=stappen) break; vec2 q=mix(u,bron,(float(i)+j)/stappen*.92), d=(q-bron)*vec2(ra,1.); if(q.y>1.||q.x<0.||q.x>1.) continue; s+=smoothstep(.45,1.,dot(texture2D(tDiffuse,q).rgb,vec3(.4,.45,.15)))*exp(-dot(d,d)*26.); } vec2 e=(u-bron)*vec2(ra,1.); c+=straalkl*(s/stappen)*straal*exp(-length(e)*1.7)*(1.-c*.75); }
    float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,mix(1.2,1.16,nacht));
    c=mix(c,c*c*(3.-2.*c),mix(.42,.28,nacht)); c+=vec3(.012,.008,.03)*(1.-l)*nacht;
    vec2 q=u-.5; q.x*=1.05; float v=smoothstep(.86,.28,length(q)*1.05); c*=mix(vec3(1.),mix(mix(vec3(.72,.74,.86),vec3(.42,.42,.46),nacht),vec3(1.),v),vig);
    c=mix(c,c*vec3(1.12,.62,.62),bloed*.5);
    c+=(fract(sin(dot(u*vec2(1920.,1080.)+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
    // overgang: een zachte ronde opening die dichttrekt en weer opengaat, als een ouderwets prentenboek
    vec2 iq=(u-.5)*vec2(px.y/px.x,1.); float il=length(iq), R=mix(1.4,-.34,dicht), im=smoothstep(R,R-.26,il); if(dicht<.004) im=1.;
    c=mix(vec3(.018,.026,.085),c,im)+vec3(1.,.68,.32)*exp(-pow((il-R+.16)*9.,2.))*.2*smoothstep(0.,.15,dicht)*(1.-dicht);
    gl_FragColor=vec4(c,1.);
  }`,
};

export const SHOTS = {
  dorp: { p: [-1, 12.5, 47], l: [0, 6.4, -8], f: 35 },
  verslag: { p: [3.5, 15, 54], l: [3.5, 4.6, -8], f: 34 },
  lobby: { p: [-13, 11, 47], l: [-7.5, 6.4, -8], f: 38 },
  plein: { p: [0, 7.8, 26], l: [0, 2.9, -4], f: 39 },
  kring: { p: [1.5, 4.6, 17.5], l: [0, 2.2, -2], f: 38 },
};

export const PODIUM_Z = 5.6;
const LANTAARNS = [[-9.6, 7.2, 2.4], [9.9, 7.9, 0.9], [-5.2, 16.2, 0.5], [6.8, 15.8, 3.14]];
// Waar niemand doorheen loopt. De huizen en het podium komen er tijdens het lopen bij.
const OBSTAKELS = [{ x: 0, z: 0, r: 1.75 }, ...KUIPEN.map((d) => ({ x: Math.sin((d * Math.PI) / 180) * 10.7, z: Math.cos((d * Math.PI) / 180) * 10.7, r: 0.6 })), ...LANTAARNS.map(([x, z]) => ({ x, z, r: 0.3 })), ...DICHT];
export class Wereld {
  constructor(canvas, { kwaliteit = 2, vast = false } = {}) {
    this.vast = vast; this.t = 0; this.wachters = []; this.tweens = [];
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
    const s = (this.scene = new THREE.Scene()); this.cam = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 700);
    this.lucht = maakLucht(s); this.tijdNu = 'nacht'; this.lucht.meng('nacht', 'nacht', 0);
    this.rots = maakRots(); s.add(maakGrond(), maakPlein(), this.rots);
    this.kerk = G.maakKerk(); this.molen = G.maakMolen(); this.toren = G.maakToren(); this.hut = G.maakHut(); this.brug = G.maakBrug(); this.poort = G.maakPoort(); this.vuur = G.maakBron();
    s.add(...[this.kerk, this.molen, this.toren, this.hut, this.brug, this.poort, this.vuur].map((q) => q.groep));
    const verboden = [...PLEKKEN.map((p) => ({ x: p.x, z: p.z, r: 3.7 })), { ...TOREN, r: 5.5 }, { ...MOLEN, r: 6.5 }, { x: KERK.x + 1, z: KERK.z - 3, r: 9 }, { ...HUT, r: 5.5 }, { x: HUT.x - 4, z: HUT.z + 2, r: 4 }, { ...ROTS, r: 11 }, { x: ROTS.x + 3, z: ROTS.z + 11, r: 8 }, { x: ROTS.x + 5.5, z: ROTS.z + 20, r: 5 }, { x: PAD_X, z: 28, r: 5 }, ...AANKLEED_PLEK];
    s.add((this.natuur = maakNatuur(verboden)));
    this.kleed = maakAankleding(); s.add(this.kleed.groep);
    this.lantaarns = LANTAARNS.map(([x, z, a], i) => { const l = G.maakLantaarn(maakRng(i)); l.groep.position.set(x, hoogte(x, z), z); l.groep.rotation.y = a; s.add(l.groep); return l; });
    this.linde = G.maakLinde(); this.linde.position.set(-20.5, 0, 15.5); s.add(this.linde);
    this.vuurlicht = new THREE.PointLight('#ff8a3c', 0, 34, 1.5); this.vuurlicht.position.set(0, 2.4, 0); s.add(this.vuurlicht);
    this.extra = new THREE.PointLight('#fff', 0, 30, 1.4); s.add(this.extra);
    this.fx = maakFx(s); this.vogels = maakVogels(s);
    this.huizen = PLEKKEN.map((_, i) => null); this.poppen = new Map(); this.gasten = new Map(); this.figuren = new Set();
    // vaste nachtfiguranten
    this.wolven = [1.2, 1.12, 1.05, 1.1, 1.08, 1.15].map((k, i) => maakWolf(k, i)); this.wolven.forEach((w) => { w.g.visible = false; s.add(w.g); });
    this.schimmen = []; this.bollen = new Bollen(s); this.hart = new Hart(s); this.zonY = 0.12; this.maanY = MAAN.y;
    this.beeld = maakSterrenbeeld(); s.add(this.beeld.g);
    this.podium = maakPodium(); this.podium.g.position.set(0, 0.14, PODIUM_Z); s.add(this.podium.g);
    this.raven = [];
    this.camNu = { p: new THREE.Vector3(...SHOTS.dorp.p), l: new THREE.Vector3(...SHOTS.dorp.l), f: 34 }; this.drift = 1; this.schud = 0;
    this.vuurkracht = 1; this.lampen = 1; this.wind = 1;
    this.scherm = { dicht: 1, bloed: 0 };
    this.zetKwaliteit(kwaliteit);
  }

  zetKwaliteit(k) {
    this.kw = k; this.natuur.userData.dichtheid(k); const r = this.renderer; r.setPixelRatio(Math.min(window.devicePixelRatio || 1, k === 2 ? 1.5 : 1) * (k === 0 ? 0.66 : 1));
    this.lucht.zon.shadow.mapSize.setScalar(k === 2 ? 3072 : k === 1 ? 2048 : 1024); this.lucht.zon.shadow.map?.dispose(); this.lucht.zon.shadow.map = null;
    this.comp?.dispose();
    const c = (this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: k ? 4 : 2 })));
    c.addPass(new RenderPass(this.scene, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(16, 16), 0.42, 0.75, 0.82); c.addPass(this.bloom); c.addPass(new OutputPass()); this.nab = new ShaderPass(KLEURPAS); c.addPass(this.nab);
    this.maat(this.w || 1280, this.h || 720);
  }
  maat(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; this.renderer.setSize(w, h, false); this.comp.setPixelRatio(this.renderer.getPixelRatio()); this.comp.setSize(w, h); this.bloom.resolution?.set(w / 2, h / 2); this.nab.uniforms.px.value.set(1 / w, 1 / h); }

  // Naamloze figuren met een lantaarn, zoveel als er nodig zijn.
  schim(i) { return (this.schimmen[i] ||= this.figurant(maakSchim(i))); }
  get figuranten() { return this.schimmen.filter(Boolean); }
  figurant(f) { f.g.visible = false; this.scene.add(f.g); return f; }

  zetLampen(v) { this.lampdoel = v; }
  // ---------- tijd en overgangen ----------
  wacht(sec) { return new Promise((r) => this.wachters.push({ t: this.t + sec, r })); }
  tween(duur, fn, ease = inUit) { return new Promise((r) => this.tweens.push({ b: this.t, d: duur, fn, ease, r })); }
  naarTijd(naam, duur = 4) { const van = this.tijdNu; this.tijdNu = naam; if (van === naam) return Promise.resolve(); const z = this.zonY, m = this.maanY, Z = { dag: 0.165, dageraad: 0.115, schemer: 0.12 }[naam] ?? -0.1, M = naam === 'nacht' || naam === 'rood' ? 0.142 : -0.1;
    // Bij het vallen van de avond zakt de zon achter de bergen; daarna klimt de maan omhoog.
    const n = (this.tijdNr = (this.tijdNr || 0) + 1); return this.tween(duur, (k) => { if (n !== this.tijdNr) return; this.lucht.meng(van, naam, k); this.zonY = lerp(z, Z, k); this.maanY = lerp(m, M, klem(k * 1.6 - 0.6)); }, (x) => x); }
  shot(s, duur = 3, ease = inUit) {
    if (typeof s === 'string') s = SHOTS[s];
    const id = (this.camId = (this.camId || 0) + 1), a = { p: this.camNu.p.clone(), l: this.camNu.l.clone(), f: this.camNu.f }, b = { p: new THREE.Vector3(...s.p), l: new THREE.Vector3(...s.l), f: s.f || 34 };
    if (!duur) { this.camNu.p.copy(b.p); this.camNu.l.copy(b.l); this.camNu.f = b.f; return Promise.resolve(); }
    const boog = s.boog ?? 0;
    return this.tween(duur, (k) => { if (this.camId !== id) return; this.camNu.p.lerpVectors(a.p, b.p, k); this.camNu.p.y += Math.sin(k * Math.PI) * boog; this.camNu.l.lerpVectors(a.l, b.l, k); this.camNu.f = lerp(a.f, b.f, k); }, ease);
  }
  // Een shot vanuit richting `r` dat precies ver genoeg weg staat om alle punten in beeld te krijgen.
  passend(r, punten, f = 36, rand = 0.88) {
    const c = (this.pascam ||= new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 700)), R = new THREE.Vector3(...r).normalize(), doos = new THREE.Box3().setFromPoints(punten.map((p) => new THREE.Vector3(...p))), l = doos.getCenter(new THREE.Vector3()), v = new THREE.Vector3();
    c.aspect = this.cam.aspect; c.fov = c.aspect < 1.6 ? 2 * Math.atan(Math.tan((f * Math.PI) / 360) * (1.6 / c.aspect)) * 180 / Math.PI : f; c.updateProjectionMatrix();
    for (let d = 11; d < 46; d += 0.4) { c.position.copy(l).addScaledVector(R, d); c.lookAt(l); c.updateMatrixWorld(); if (punten.every((p) => { v.set(...p).project(c); return v.z < 1 && Math.abs(v.x) < rand && Math.abs(v.y) < rand - 0.03; })) break; }
    return { p: c.position.toArray(), l: l.toArray(), f };
  }
  snij() { this.camId = (this.camId || 0) + 1; }
  async zwart(aan, duur = 0.6) { const a = this.scherm.dicht, n = (this.zwartNr = (this.zwartNr || 0) + 1); await this.tween(duur, (k) => { if (n === this.zwartNr) this.scherm.dicht = lerp(a, aan ? 1 : 0, k); }); } // alleen de laatste overgang telt

  // ---------- dorpelingen ----------
  grond(x, z) { return Math.max(hoogte(x, z), Math.abs(x - PAD_X) < 1.8 ? this.brug.hoogte(z) : -9, Math.hypot(x, z) < 9.8 ? 0.14 : -9, this.podium.g.visible ? this.podiumHoogte(Math.hypot(x, z - PODIUM_Z)) : -9); }
  // Hoe hoog staat een wolf hier op de huilrots? Kijkt recht naar beneden waar de stenen zitten, ook onder de voorpoten
  // en achterpoten, zodat niemand door een steen heen steekt.
  rotsY(x, z, draai = 0, lang = 0.75) {
    this.rots.updateMatrixWorld(); const st = (this.rotsstraal ||= new THREE.Raycaster()), neer = new THREE.Vector3(0, -1, 0); let y = hoogte(x, z);
    for (const k of [-1, 0, 1]) { const px = x + Math.sin(draai) * k * lang, pz = z + Math.cos(draai) * k * lang; st.set(new THREE.Vector3(px, 60, pz), neer); const r = st.intersectObject(this.rots, false)[0]; y = Math.max(y, hoogte(px, pz), r ? r.point.y : -9); }
    return y + 0.02;
  }
  podiumHoogte(d) { return d < 1.5 ? 0.71 : d < 2.05 ? 0.41 : -9; }
  zetPodium(aan) { this.podium.g.visible = aan; }
  // Alleen de burgemeester draagt de ketting.
  zetKetting(id) { for (const q of this.poppen.values()) q.pop.keten.visible = q.id === id; }
  zetSpelers(lijst, direct = false) {
    // Koos iemand een ander poppetje, dan komt er ook een nieuw huis in die kleur.
    const ids = new Map(lijst.map((p) => [p.id, p.fig]));
    for (const [id, q] of this.poppen) if (!ids.has(id) || ids.get(id) !== q.fig) { this.scene.remove(q.pop.g); this.scene.remove(q.huis.groep); this.huizen[q.plek] = null; this.poppen.delete(id); }
    for (const p of lijst) {
      if (this.poppen.has(p.id)) continue;
      const huis = maakHuis(p.plek, p.kleur), pop = maakPop(p.kleur, p.fig ?? p.plek); this.huizen[p.plek] = huis; this.scene.add(huis.groep, pop.g); pop.g.visible = false;
      const q = { id: p.id, fig: p.fig, plek: p.plek, kleur: p.kleur, huis, pop, loop: false, buiten: false, weg: false }; this.poppen.set(p.id, q); this.zetPop(q, huis.voor.x, huis.voor.z, 0);
      if (direct) huis.zetGroei(1); else { huis.zetGroei(0); this.tween(1.1, (k) => huis.zetGroei(k), (x) => x); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = 2 + Math.random() * 1.6; this.fx.rook({ x: PLEKKEN[p.plek].x + Math.sin(a) * r, y: PLEKKEN[p.plek].y + 0.4, z: PLEKKEN[p.plek].z + Math.cos(a) * r, vx: Math.sin(a) * 2.4, vz: Math.cos(a) * 2.4, vy: 0.8, rem: 2, kleur: '#cbb79a', maat: 1.2, maat2: 3.2, leven: 1.1 + Math.random() * 0.6, a: 0.5, vorm: 1, draai: Math.random() * 6 }); } this.fx.knal(PLEKKEN[p.plek].x, 6, PLEKKEN[p.plek].z, p.kleur, 26, 5); }
    }
  }
  zetPop(q, x, z, draai) { q.pop.x = x; q.pop.z = z; q.pop.g.position.set(x, this.grond(x, z), z); if (draai != null) q.pop.g.rotation.y = draai; }
  pad(huis) { // van de voordeur om de binnenring heen naar het plein
    const P = PLEKKEN[huis.nr], v = huis.voor, w = [[v.x, v.z]]; if (P.ring) { const gaten = [180, 159, 201, 138, 222, 117, 243, 95, 265], a = gaten.reduce((b, c) => (Math.abs(c - P.a) < Math.abs(b - P.a) ? c : b)) * Math.PI / 180; w.push([Math.sin(a) * 18.4, Math.cos(a) * 17.6], [Math.sin(a) * 11, Math.cos(a) * 10.4]); } return w;
  }
  // Een wijde boog om het vuur. Iedereen staat even ver uit elkaar, ook aan de zijkanten, zodat niemand
  // achter een ander verdwijnt en de stemmen boven elk hoofd los te zien zijn.
  kringPlek(i, n) { const X = Math.min(8.7, 2.1 + n * 0.62), u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, z0 = n > 9 ? -6.4 : -5.5, x = -u * X, z = z0 + (n > 9 ? 7.6 : 5.4) * u * u * Math.min(1, n / 6), r = Math.hypot(x, z) || 1; return [x, z, Math.atan2((-x / r) * 0.7, 1.5 - (z / r) * 0.5)]; }
  // Niemand loopt door het kampvuur: zet een extra punt ernaast als een stuk te dichtbij komt.
  omVuur(punten) {
    const uit = [punten[0]]; for (let i = 1; i < punten.length; i++) { const [ax, az] = punten[i - 1], [bx, bz] = punten[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, k = -(ax * dx + az * dz) / L; if (k > 0.02 && k < 0.98) { let x = ax + dx * k, z = az + dz * k, d = Math.hypot(x, z); if (d < 3) { if (d < 0.2) { x = -dz; z = dx; d = Math.hypot(x, z); } uit.push([(x / d) * 3.7, (z / d) * 3.5]); } } uit.push(punten[i]); } return uit;
  }
  // Iedereen kijkt naar deze plek (of speler), tot het weer null is.
  kijkNaar(wie) { this.kijkt = wie; }
  gebaar(id, wat, duur) { const q = this.poppen.get(id); if (!q) return; const n = (q.gb = (q.gb || 0) + 1); q.pop.doe(wat, this.t); if (duur) this.wacht(duur).then(() => { if (q.gb === n) q.pop.doe(null, this.t); }); }
  spreekt(id, duur = 3) { this.gebaar(id, 'praat', duur); const n = (this.spr = (this.spr || 0) + 1); this.kijkt = id; this.wacht(duur).then(() => { if (this.spr === n && this.kijkt === id) this.kijkt = null; }); }
  // Hoofden draaien naar wat er gebeurt, of zomaar even naar een buur.
  blikken(t) {
    const zie = [...this.poppen.values()].filter((q) => q.pop.g.visible), K = this.kijkt, mik = K?.isVector3 ? K : K ? this.poppen.get(K)?.pop.g.position : null;
    for (const q of zie) {
      const p = q.pop, g = p.g; if (!(q.kt > t)) { q.kt = t + 1.6 + Math.random() * 3.6; q.buur = Math.random() < 0.65 ? zie[Math.floor(Math.random() * zie.length)] : null; }
      const d = mik && q.id !== K ? mik : !q.loop && q.buur && q.buur !== q ? q.buur.pop.g.position : null; let b = 0, k = 0;
      if (d) { const dx = d.x - g.position.x, dz = d.z - g.position.z, a = Math.atan2(dx, dz) - g.rotation.y; b = Math.atan2(Math.sin(a), Math.cos(a)); b = Math.abs(b) > 2.3 ? 0 : klem(b, -1.05, 1.05); k = klem(-(d.y - g.position.y) / (Math.hypot(dx, dz) + 1) * 0.8, -0.5, 0.2); }
      p.blik = b; p.knik = k;
      if (p.land && this.cam.position.distanceTo(g.position) < 26) for (let i = 0; i < 3; i++) this.fx.rook({ x: g.position.x + (Math.random() - 0.5) * 0.6, y: g.position.y + 0.08, z: g.position.z + (Math.random() - 0.5) * 0.6, vx: (Math.random() - 0.5) * 1.1, vz: (Math.random() - 0.5) * 1.1, vy: 0.25, rem: 2.5, kleur: this.lucht.nu.nacht > 0.4 ? '#8f86a8' : '#d9c8a6', maat: 0.28, maat2: 0.8, leven: 0.6, a: 0.2, vorm: 1, draai: Math.random() * 6 });
    }
  }
  // Buigt een route om alles heen wat in de weg staat: het vuur, kuipen, lantaarns, pompoenen, hekken, huizen en
  // het podium. Waar iemand begint of eindigt, telt niet mee: zo kan iedereen zijn eigen huis in en het podium op.
  wijk(kr) {
    const RUIM = 0.45, L = kr.getLength(), n = Math.max(2, Math.ceil(L / 0.35)); let P = kr.getSpacedPoints(n).map((p) => [p.x, p.z]), raak = false; const a = P[0], b = P[n];
    const O = [...OBSTAKELS, ...this.huizen.flatMap((h, i) => (h ? [{ x: PLEKKEN[i].x, z: PLEKKEN[i].z, r: 2.25 }] : [])), ...(this.podium.g.visible ? [{ x: 0, z: PODIUM_Z, r: 2.2 }] : [])].flatMap((o) => { const d = Math.min(Math.hypot(a[0] - o.x, a[1] - o.z), Math.hypot(b[0] - o.x, b[1] - o.z)); return d <= o.r ? [] : [{ ...o, r: Math.min(o.r + RUIM, d - 0.02) }]; });
    for (let keer = 0; keer < 4; keer++) {
      let weer = false;
      for (const o of O) {
        const d = P.map(([x, z]) => Math.hypot(x - o.x, z - o.z)), i0 = d.findIndex((q) => q < o.r - 0.01); if (i0 < 1) continue; let i1 = d.findLastIndex((q) => q < o.r - 0.01); if (i1 >= P.length - 1) continue; raak = weer = true;
        // Loop over de rand van de cirkel, langs de kant waar de route al het dichtst bij was.
        const m = d.indexOf(Math.min(...d)), hoek = ([x, z]) => Math.atan2(x - o.x, z - o.z), A = hoek(P[i0 - 1]), B = hoek(P[i1 + 1]), TAU = Math.PI * 2, om = (v) => ((v % TAU) + TAU) % TAU; let plus = om(B - A); if (d[m] > 0.05 ? om(hoek(P[m]) - A) > plus : plus > Math.PI) plus -= TAU;
        const k = Math.max(2, Math.ceil((Math.abs(plus) * o.r) / 0.35)), boog = Array.from({ length: k + 1 }, (_, j) => { const h = A + (plus * j) / k; return [o.x + Math.sin(h) * o.r, o.z + Math.cos(h) * o.r]; }); P = [...P.slice(0, i0), ...boog, ...P.slice(i1 + 1)];
      }
      if (!weer) break;
    }
    if (!raak) return kr;
    for (let keer = 0; keer < 3; keer++) P = P.map((p, i) => (i && i < P.length - 1 ? [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4] : p));
    const uit = P.filter((p, i) => i === 0 || i === P.length - 1 || i % 2 === 0), w = new THREE.CatmullRomCurve3(uit.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); w.arcLengthDivisions = 400; return w;
  }
  // Het dichtstbijzijnde punt waar niets staat.
  vrijPunt([x, z]) { for (let k = 0; k < 12; k++) for (const o of OBSTAKELS) { const d = Math.hypot(x - o.x, z - o.z), R = o.r + 0.6; if (d < R) { const q = d || 1; x = o.x + ((d ? x - o.x : 1) / q) * R; z = o.z + ((z - o.z) / q) * R; } } return [x, z]; }
  // Laat een figuur langs punten lopen.
  loop(f, punten, snel = 4.2, gang = 1, bij) {
    const pt = this.omVuur(punten).map((p) => new THREE.Vector3(p[0], 0, p[1])), kr = this.wijk(pt.length > 2 ? new THREE.CatmullRomCurve3(pt, false, 'centripetal') : new THREE.LineCurve3(pt[0], pt[1])), L = kr.getLength() || 0.01; f.loop = gang; const g = f.pop ? f.pop.g : f.g; const id = (f.loopId = (f.loopId || 0) + 1);
    return this.tween(L / snel, (k) => { if (f.loopId !== id) return; const p = kr.getPointAt(klem(k)), d = kr.getTangentAt(klem(k)); g.position.set(p.x, this.grond(p.x, p.z), p.z); const doel = Math.atan2(d.x, d.z); let v = doel - g.rotation.y; v = Math.atan2(Math.sin(v), Math.cos(v)); g.rotation.y += v * 0.22; bij?.(k, g.position); }, (x) => x).then(() => { if (f.loopId === id) f.loop = 0; });
  }
  draai(f, naar, duur = 0.4) { const g = f.pop ? f.pop.g : f.g, a = g.rotation.y, v = Math.atan2(Math.sin(naar - a), Math.cos(naar - a)); return this.tween(duur, (k) => (g.rotation.y = a + v * k)); }
  async naarBuiten(q, plek, snel = 4.6) { const mijn = this.beurt; q.buiten = true; q.huis.zetDeur(true); await this.wacht(0.25); if (this.beurt !== mijn || q.weg) return; q.pop.g.visible = true; this.zetPop(q, q.huis.binnen.x, q.huis.binnen.z, q.huis.groep.rotation.y); const w = this.pad(q.huis); await this.loop(q, [[q.huis.binnen.x, q.huis.binnen.z], ...w, plek], snel); if (this.beurt !== mijn) return; q.huis.zetDeur(false); this.draai(q, plek[2]); }
  async naarHuis(q, snel = 5) { if (!q.pop.g.visible) return; const mijn = this.beurt, w = this.pad(q.huis).reverse(); await this.loop(q, [[q.pop.g.position.x, q.pop.g.position.z], ...w], snel); if (this.beurt !== mijn) return; q.huis.zetDeur(true); await this.loop(q, [w[w.length - 1], [q.huis.binnen.x, q.huis.binnen.z]], snel); if (this.beurt !== mijn) return; q.pop.g.visible = false; q.buiten = false; q.huis.zetDeur(false); }
  allesBinnen() { this.beurt = (this.beurt || 0) + 1; for (const q of this.poppen.values()) { q.loopId = (q.loopId || 0) + 1; q.loop = 0; q.pop.g.visible = false; q.buiten = false; q.huis.zetDeur(false); } this.gastenWeg(); }
  // Een dorpeling die niemand als karakter heeft, voor in de filmpjes. Nummer 0 en 1 zijn altijd twee verschillende.
  gast(nr) {
    const bezet = new Set([...this.poppen.values()].map((q) => q.fig ?? q.plek)), vrij = KLEUREN.map((k, i) => i).filter((i) => !bezet.has(i)), fig = vrij[nr % vrij.length];
    let q = this.gasten.get(fig); if (!q) { q = { fig, pop: maakPop(KLEUREN[fig], fig), loop: 0 }; q.pop.g.visible = false; this.scene.add(q.pop.g); this.gasten.set(fig, q); } return q;
  }
  gastenWeg() { for (const q of this.gasten.values()) { q.loopId = (q.loopId || 0) + 1; q.loop = 0; q.pop.g.visible = false; q.pop.doe(null, this.t); } }
  // ---------- raven op de daken ----------
  // Zoekt een plekje op de voorgevel, zodat je de raven vanaf het plein ziet zitten.
  dakplek(q, i) {
    const g = q.huis.groep, st = new THREE.Raycaster(), F = q.huis.front, [x, z] = [[0, F - 0.1], [-1.15, F - 0.1], [1.15, F - 0.1], [0, F - 1.7], [-2, F - 0.1], [2, F - 0.1], [0, F - 3]][i % 7], v = g.localToWorld(new THREE.Vector3(x, 30, z)), d = []; g.updateMatrixWorld(true); g.traverse((m) => m.isMesh && m.visible && d.push(m));
    st.set(v, new THREE.Vector3(0, -1, 0)); const r = st.intersectObjects(d, false)[0]; return { p: new THREE.Vector3(v.x, (r ? r.point.y : g.position.y + q.huis.hoog) + 0.39, v.z), draai: g.rotation.y + (i % 2 ? -0.5 : 0.35) };
  }
  zetRaaf(id, i, van, duur = 2.6) {
    const q = this.poppen.get(id); if (!q) return Promise.resolve(); const r = maakRaaf(0.95, this.raven.length), d = this.dakplek(q, i), P = d.p; this.scene.add(r.g); this.raven.push(r); r.id = id;
    if (!van) { r.zet(0); r.g.position.copy(P); r.g.rotation.y = d.draai; return Promise.resolve(); }
    const a = new THREE.Vector3(...van), m = a.clone().lerp(P, 0.55).add(new THREE.Vector3((r.nr % 2 ? 1 : -1) * 5, 5.5, 4)), oud = a.clone(); r.g.position.copy(a);
    return this.tween(duur, (k) => { const u = 1 - k; r.g.position.set(u * u * a.x + 2 * u * k * m.x + k * k * P.x, u * u * a.y + 2 * u * k * m.y + k * k * P.y, u * u * a.z + 2 * u * k * m.z + k * k * P.z); const dx = r.g.position.x - oud.x, dz = r.g.position.z - oud.z; if (dx * dx + dz * dz > 1e-5) r.g.rotation.y = Math.atan2(dx, dz); oud.copy(r.g.position); r.zet(1 - glad(0.9, 1, k)); if (k > 0.94) r.g.rotation.y = d.draai; }, (x) => 1 - (1 - x) * (1 - x) * (1 - x * 0.3)).then(() => { for (let j = 0; j < 7; j++) this.fx.rook({ x: P.x, y: P.y - 0.3, z: P.z, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2, vy: 0.6, rem: 2, kleur: '#2c3152', maat: 0.2, maat2: 0.6, leven: 1, a: 0.6, vorm: 1, draai: j }); });
  }
  ravenWeg(direct) {
    const l = this.raven; this.raven = []; if (direct) return l.forEach((r) => this.scene.remove(r.g)); this.vertrek = [...(this.vertrek || []), ...l];
    l.forEach((r, i) => this.wacht(i * 0.18).then(() => { const p = r.g.position.clone(), h = r.g.rotation.y; this.tween(3.4, (k) => { r.zet(1); r.g.position.set(p.x + Math.sin(h) * k * 14 - k * k * 16, p.y + k * 15, p.z + Math.cos(h) * k * 9 - k * k * 30); r.g.rotation.y = h + k * 2.4; }, (x) => x * x * 0.4 + x * 0.6).then(() => { this.scene.remove(r.g); this.vertrek = this.vertrek.filter((q) => q !== r); }); }));
  }

  // Wie weg is: het huis blijft donker en de bewoner komt niet meer naar buiten.
  zetWeg(id) { const q = this.poppen.get(id); if (!q || q.weg) return; q.weg = true; q.huis.zetLicht(0); q.pop.g.visible = false; q.buiten = false; }
  terugZetten() { this.ravenWeg(true); for (const q of this.poppen.values()) { q.weg = false; q.huis.zetLicht(1); q.pop.g.scale.setScalar(1); } this.allesBinnen(); }

  naarScherm(v) { const p = v.clone().project(this.cam); return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h, z: p.z, d: v.distanceTo(this.cam.position) }; }

  // ---------- elke tel ----------
  stap(dt) {
    this.t += dt; const t = this.t, L = this.lucht, n = L.nu.nacht;
    for (let i = this.tweens.length - 1; i >= 0; i--) { const w = this.tweens[i], k = klem((t - w.b) / w.d); w.fn(w.ease(k)); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.r(); } }
    const klaar = this.wachters.filter((w) => w.t <= t); if (klaar.length) { this.wachters = this.wachters.filter((w) => w.t > t); klaar.forEach((w) => w.r()); }
    LICHT.uTijd.value = t; this.lampen += ((this.lampdoel ?? 1) - this.lampen) * Math.min(1, dt * 2.5); this.vuurkracht += ((this.vuurdoel ?? 1) - this.vuurkracht) * Math.min(1, dt * 1.5);
    // vuur
    const fl = 0.86 + 0.14 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.08 * Math.sin(t * 23), vk = this.vuurkracht; this.vuur.mat.userData.licht.value = 0.3 + vk * fl; this.vuurlicht.intensity = vk * fl * lerp(16, 84, n); this.vuurlicht.position.x = Math.sin(t * 7) * 0.12;
    if (vk > 0.05) { this.vuurrest = (this.vuurrest || 0) + dt * 15 * vk; while (this.vuurrest > 1) { this.vuurrest--; const a = Math.random() * 6.28, r = Math.random() * 0.48; this.fx.licht({ x: Math.sin(a) * r, y: 0.42 + Math.random() * 0.25, z: Math.cos(a) * r, vx: -Math.sin(a) * r * 0.6, vz: -Math.cos(a) * r * 0.6, vy: 1.45 + Math.random() * 1.3, kleur: ['#ff5a14', '#ff8a24', '#ffb03c'][Math.floor(Math.random() * 3)], maat: 0.62, maat2: 0.16, leven: 0.55 + Math.random() * 0.45, a: 0.5 * vk, helder: 1.1 }); if (Math.random() < 0.4) this.fx.licht({ x: Math.sin(a) * r, y: 1, z: Math.cos(a) * r, vy: 2.5 + Math.random() * 2, kleur: '#ffb050', maat: 0.13, maat2: 0.06, leven: 2 + Math.random() * 1.5, wieg: 1.2, helder: 3 }); } }
    // huizen, rook
    this.rookrest = (this.rookrest || 0) + dt;
    const rk = this.rookrest > 0.33; if (rk) this.rookrest = 0;
    for (const h of this.huizen) if (h) { h.tik(dt, t, n); if (rk && h.licht > 0.3 && h.groei >= 1 && (h.nr * 7) % 5 < 3) { const p = h.rook(); this.fx.rook({ x: p.x, y: p.y, z: p.z, vx: 0.35 * this.wind, vy: 0.75, wieg: 0.25, kleur: n > 0.5 ? '#7f8dc4' : '#e9e4de', maat: 0.55, maat2: 2.3, leven: 4.6, a: 0.24, vorm: 1, draai: Math.random() * 6, dv: 0.3 }); } }
    this.vuur.tik(t, vk, this.cam.position);
    // bakens
    this.molen.wiek.rotation.z -= dt * 0.42 * this.wind; this.molen.mat.userData.licht.value = this.kerk.mat.userData.licht.value = lerp(0.25, 1.25, n); this.toren.mat.userData.licht.value = lerp(0.3, 1.4, n); this.toren.tik(dt); this.toren.kijker.rotation.y = Math.sin(t * 0.13) * 0.8 - 0.4;
    this.hut.mat.userData.licht.value = lerp(0.2, 0.75, n) * (1 + 0.12 * Math.sin(t * 5)); this.hut.kmat.userData.licht.value = lerp(0.3, 1.3, n); this.hut.gloed.material.opacity = n * (0.3 + 0.08 * Math.sin(t * 3)); this.brug.mat.userData.licht.value = lerp(0.1, 1, n) * this.lampen; this.brug.lampen.forEach((s) => (s.material.opacity = n * 0.75 * this.lampen));
    this.lantaarns.forEach((l, i) => { const q = this.lampen * n * (1 + 0.06 * Math.sin(t * 6 + i * 2)); l.mat.userData.licht.value = 0.1 + q; l.gloed.material.opacity = q * 0.75; l.plas.material.opacity = q * 0.5; });
    // figuren
    for (const q of this.poppen.values()) { if (q.pop.g.visible) q.pop.tik(t, q.loop); }
    for (const q of this.gasten.values()) if (q.pop.g.visible) q.pop.tik(t, q.loop);
    for (const f of this.figuranten) if (f.g.visible) f.tik(t, f.loop);
    this.blikken(t); this.vogels.tik(t, n);
    this.wolven.forEach((w, i) => { if (!w.g.visible) return; w.tik(dt, t + i * 0.37, w.loop || 0); const P = w.g.position, r = w.g.rotation.y, s = w.g.scale.x;
      if (w.loop === 2 && Math.random() < dt * 26) this.fx.rook({ x: P.x + (Math.random() - 0.5), y: P.y + 0.1, z: P.z + (Math.random() - 0.5), vx: -Math.sin(r) * 1.5, vz: -Math.cos(r) * 1.5, vy: 0.7, rem: 1.6, kleur: '#7a5566', maat: 0.5, maat2: 1.9, leven: 0.9, a: 0.3, vorm: 1, draai: Math.random() * 6 });
      // De adem komt uit de bek en gaat de kant op waar de snuit heen wijst, dus ook omhoog tijdens het huilen.
      const hl = w.huil > 0.5; if (w.loop !== 2 && (hl || (w.huil < 0.15 && Math.sin(t * 2.6 + i * 2) > 0.55)) && Math.random() < dt * (hl ? 14 : 22)) { const v = w.nek.localToWorld((this.tmp ||= new THREE.Vector3()).set(0, -0.12, 0.8)), q = w.nek.localToWorld((this.tmpb ||= new THREE.Vector3()).set(0, -0.12, 1.8)).sub(v).normalize(); this.fx.rook({ x: v.x, y: v.y, z: v.z, vx: q.x * 0.9, vz: q.z * 0.9, vy: q.y * 0.9 + 0.25, rem: 1.4, kleur: '#c9c3e6', maat: 0.14, maat2: 0.8, leven: 1.1, a: 0.045, vorm: 1, draai: Math.random() * 6 }); } }); this.raven.forEach((r) => r.tik(t)); this.vertrek?.forEach((r) => r.tik(t));
    this.beeld.tik(t); this.kleed.tik(t, n);
    this.fx.H(this.h * this.renderer.getPixelRatio() / (2 * Math.tan((this.cam.fov * Math.PI) / 360))); this.fx.tik(dt, t, n, this.wind, this.cam.position);
    if (!this.staand) { L.u.zd.value.set(0.17, this.zonY, -1).normalize(); L.u.maan.value.set(-0.25, this.maanY, -1).normalize(); } this.bollen.tik(t); this.hart.tik(t);
    L.pas(this.scene, t, this.renderer, LICHT.uRand.value); L.u.bloed.value = this.scherm.bloed;
    // camera met lichte ademhaling
    const c = this.camNu, d = this.drift, a = c.p.distanceTo(c.l) * 0.012 * d; this.cam.position.set(c.p.x + Math.sin(t * 0.21) * a * 2.2, c.p.y + Math.sin(t * 0.17 + 1) * a, c.p.z + Math.cos(t * 0.13) * a);
    const mg = hoogte(this.cam.position.x, this.cam.position.z) + 0.7; if (this.cam.position.y < mg) this.cam.position.y = mg;
    if (this.schud > 0.001) { this.cam.position.x += (Math.random() - 0.5) * this.schud; this.cam.position.y += (Math.random() - 0.5) * this.schud; this.schud *= Math.exp(-dt * 3); }
    // op een smal of staand scherm verder uitzoomen
    this.cam.fov = this.cam.aspect < 1.6 && !this.staand ? 2 * Math.atan(Math.tan((c.f * Math.PI) / 360) * (1.6 / this.cam.aspect)) * 180 / Math.PI : c.f; this.cam.updateProjectionMatrix(); this.cam.lookAt(c.l); this.cam.updateMatrixWorld();
    const u = this.nab.uniforms; u.t.value = t % 10; u.dicht.value = this.scherm.dicht; u.bloed.value = this.scherm.bloed; u.nacht.value = n; u.scherp.value = glad(9, 42, c.p.distanceTo(c.l)); this.bloom.strength = lerp(0.14, 0.46, Math.min(1, n * 1.5)); this.bloom.threshold = lerp(1.0, 0.92, n);
    // waar staat de zon of de maan op het scherm?
    const lg = L.nu.laag, br = (this.tmp3 ||= new THREE.Vector3()).copy(lg > 0.4 ? OCHTENDZON : MAAN).multiplyScalar(300).add(this.cam.position).project(this.cam), voor = br.z < 1 ? glad(1.5, 0.9, Math.max(Math.abs(br.x), Math.abs(br.y))) : 0; u.bron.value.set(br.x * 0.5 + 0.5, br.y * 0.5 + 0.5); u.straal.value = this.kw ? voor * Math.max(lg * 0.75, glad(0.6, 1, n) * 0.2) : 0; u.straalkl.value.set(lg > 0.4 ? '#ffb866' : this.tijdNu === 'rood' ? '#ff8a70' : '#b9ccff'); u.stappen.value = this.kw === 2 ? 18 : 10;
  }
  // De schaduw wordt bij elk beeldje opnieuw getekend, anders loopt hij achter op wie beweegt.
  teken() { this.comp.render(); }
}

// Overdag een zwerm vogels, 's nachts een paar vleermuizen.
function maakVogels(s) {
  const N = 11, g = new THREE.Group(), geo = (k) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.32, 0, 0, -0.3, k * 0.75, 0.04, 0.02, k * 0.75, 0.04, 0.02, 0, 0, -0.3, k * 1.25, 0, -0.32], 3)); q.computeVertexNormals(); return q; }, m = new THREE.MeshBasicMaterial({ color: '#2b2a44', side: THREE.DoubleSide }), G = [geo(-1), geo(1)];
  const V = Array.from({ length: N }, (_, i) => { const v = new THREE.Group(), w = G.map((q) => { const x = new THREE.Mesh(q, m); v.add(x); return x; }); g.add(v); return { v, w, i, dx: ((i % 2 ? 1 : -1) * Math.ceil(i / 2)) * 1.9, dz: -Math.ceil(i / 2) * 1.5 }; }); s.add(g);
  return { tik(t, n) { const nacht = n > 0.6; for (const q of V) { q.v.visible = !nacht || q.i < 4; if (!q.v.visible) continue; const u = nacht ? t * 0.62 + q.i * 1.9 : t * 0.085, R = nacht ? 9 + q.i * 3 : 44, h = nacht ? 13 + Math.sin(t * 1.7 + q.i * 2) * 2.4 : 23 + Math.sin(t * 0.3) * 2, a = u + (nacht ? Math.sin(t * 0.9 + q.i) * 0.4 : 0); q.v.position.set(Math.sin(a) * R + (nacht ? 0 : Math.cos(a) * q.dz + Math.sin(a) * q.dx) - 2, h + (nacht ? 0 : Math.sin(t * 0.8 + q.i) * 0.5), Math.cos(a) * R * 0.62 - 20 + (nacht ? 0 : -Math.sin(a) * q.dz + Math.cos(a) * q.dx)); q.v.rotation.set(0, a + Math.PI / 2, nacht ? 0.3 : 0.12); q.v.scale.setScalar(nacht ? 0.55 : 0.8); const sl = nacht ? Math.sin(t * 17 + q.i) * 0.8 : Math.sin(t * 7 + q.i * 0.7) * 0.6 * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.7 + q.i * 0.4))); q.w[0].rotation.z = -sl; q.w[1].rotation.z = sl; } } };
}

// Sterrenbeeld in de vorm van een oog, dat zichzelf tekent.
function maakSterrenbeeld() {
  const g = new THREE.Group(), P = [[-6, 0], [-3.6, 2.2], [0, 3.1], [3.6, 2.2], [6, 0], [3.4, -1.9], [0, -2.6], [-3.4, -1.9], [0, 1.4], [1.35, 0.2], [0, -1.1], [-1.35, 0.2]], E = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [8, 9], [9, 10], [10, 11], [11, 8]];
  const u = { k: { value: 0 }, t: { value: 0 } }, pos = [], a = [], uv = [], id = [];
  E.forEach(([i, j], n) => { const [x1, y1] = P[i], [x2, y2] = P[j], dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = (-dy / l) * 0.09, ny = (dx / l) * 0.09, b = pos.length / 3, sx = dx / l * 0.35, sy = dy / l * 0.35; pos.push(x1 + sx + nx, y1 + sy + ny, 0, x1 + sx - nx, y1 + sy - ny, 0, x2 - sx + nx, y2 - sy + ny, 0, x2 - sx - nx, y2 - sy - ny, 0); a.push(n / 12, n / 12, (n + 1) / 12, (n + 1) / 12); uv.push(0, 1, 0, 1); id.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); });
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('a', new THREE.Float32BufferAttribute(a, 1)); ge.setAttribute('z', new THREE.Float32BufferAttribute(uv, 1)); ge.setIndex(id);
  g.add(new THREE.Mesh(ge, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, vertexShader: 'attribute float a,z; varying float A,Z; void main(){ A=a; Z=z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float A,Z; uniform float k; void main(){ float r=smoothstep(.5,.0,abs(Z-.5)); gl_FragColor=vec4(vec3(.62,.8,1.4)*r*step(A,k)*.9,1.); }' })));
  const st = P.map(([x, y], i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedTex(), color: '#dfeaff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.position.set(x, y, 0.01); g.add(s); return s; });
  g.position.set(46, 62, -150); g.scale.setScalar(5); g.visible = false; let k = 0;
  return { g, zet(v) { k = v; g.visible = v > 0; u.k.value = v; }, tik(t) { if (!g.visible) return; st.forEach((s, i) => { const v = klem((k * 12 - i) * 2 + 1); s.scale.setScalar((0.8 + 0.18 * Math.sin(t * 3 + i * 2)) * v * (i > 7 ? 1.2 : 1) + 0.001); }); }, doof(q) { u.k.value = q; k = q; } };
}
export { THREE, hoogte, beekZ, PAD_X, TOREN, MOLEN, KERK, HUT, ROTS, PLEKKEN, MAAN };
