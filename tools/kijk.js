import { Wereld, SHOTS, THREE } from '../src/world/wereld.js';
import { KLEUREN } from '../src/roles.js';
const w = new Wereld(document.getElementById('c'), { kwaliteit: 1 }); w.scherm.dicht = 0;
w.maat(innerWidth, innerHeight);
window.w = w; window.THREE = THREE; window.SHOTS = SHOTS;
window.spelers = (n) => w.zetSpelers(Array.from({ length: n }, (_, i) => ({ id: 'p' + i, plek: i, kleur: KLEUREN[i] })), true);
window.foto = (sec = 3, dt = 0.05) => { for (let t = 0; t < sec; t += dt) w.stap(dt); w.teken(); return w.renderer.info.render; };
window.klaar = true;
import { Regie } from '../src/world/regie.js';
const ui = new Proxy({}, { get: () => () => {} }); window.R = new Regie(w, ui, ui); let fid = 100;
window.st = (n, over = {}) => ({ ronde: 2, samenstelling: { wolven: 3, bijzonder: ['sterrenkijker', 'kruidenmenger', 'lantaarnwachter', 'speelman'] }, spelers: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, naam: 'N' + i, plek: i, kleur: KLEUREN[i], leeft: true })), ...over });
window.fase = (naam, data = {}, over) => { const s = st(12, over); (data.weg || []).forEach((d) => (s.spelers.find((p) => p.id === d.id).leeft = false)); s.fase = { id: fid++, naam, data }; R.update(s); };
// laat promises tussendoor lopen
window.speel = async (sec, dt = 0.05) => { for (let t = 0; t < sec; t += dt) { w.stap(dt); await new Promise((r) => setTimeout(r, 0)); } w.teken(); };
import * as Fg from '../src/world/figuren.js'; import * as Pop from '../src/world/pop.js'; import { zacht } from './figuren/figuur.js'; import { maakRol, ROL } from './figuren/rollen.js'; import { pompoen } from '../src/world/aankleding.js'; import { gloedSprite } from '../src/world/util.js'; window.Fg = Fg; window.Pop = Pop;
// ---------- portretten voor de kaarten ----------
const S = { wolf: { tijd: 'nacht', plek: 'rots' }, dorpeling: { nr: 0, tijd: 'schemer' }, sterrenkijker: { nr: 1, tijd: 'nacht', plek: 'toren' }, kruidenmenger: { nr: 2, tijd: 'nacht', plek: 'hut' }, lantaarnwachter: { nr: 3, tijd: 'nacht' }, stroper: { nr: 4, tijd: 'nacht' }, slotenmaker: { nr: 5, tijd: 'nacht' }, speelman: { nr: 6, tijd: 'schemer' } };
window.portret = async (rol) => {
  const c = S[rol], g = rol === 'wolf' ? zacht('#8a2f3a', 0, { fig: { huid: '#4a4d63', haar: '#4a4d63', oog: '#000', lijf: 'jas', vest: '#3a2630', broek: '#2f2a36', cape: 1, kapsel: 'geen', hoed: 'geen', schim: 1, arm: ['heup', 'los'], draai: 0, scheef: 0 } }) : maakRol(c.nr); w.scene.add(g); w.drift = 0; await speel(0.1); w.naarTijd(c.tijd, 0.05); w.scherm.bloed = rol === 'wolf' ? 0.35 : 0; w.kleed.groep.visible = c.plek !== 'hut'; w.vuurdoel = 0.45;
  let x = -1, z = 4.6, d = -0.12; if (c.plek === 'toren') { x = 27.6; z = -11.7; } if (c.plek === 'hut') { x = w.ketelPlek.x - 1.7; z = w.ketelPlek.z + 1.3; } if (c.plek === 'rots') { x = 16.2; z = -44.6; }
  g.position.set(x, w.grond(x, z) + (c.plek === 'rots' ? 0.42 : 0), z); g.rotation.y = d + 0.25; const y = g.position.y; const extra = [];
  if (rol === 'wolf') { const wf = Fg.maakWolf(1), hd = g.children.find((q) => q.userData.hoofd); hd.visible = false; wf.nek.position.set(0, 1.72, 0.05); wf.nek.scale.setScalar(0.98); wf.nek.rotation.set(0.05, 0.35, 0); wf.oog.children.forEach((s) => (s.material.opacity = 0.3)); g.add(wf.nek); }
  if (rol === 'speelman') for (let i = 0; i < 7; i++) w.fx.licht({ x: x - 0.62 + Math.sin(i * 1.3) * 0.2, y: y + 1.75 + i * 0.1, z: z + 0.5, vx: 0.05, vy: 0.05, kleur: ['#ffd27a', '#ff9ac0', '#a8d4ff'][i % 3], maat: 0.34, leven: 3, vorm: 2, helder: 1.1, draai: i });
  const kl = { wolf: '#ffd9c0', lantaarnwachter: '#ffb25a', kruidenmenger: '#c0ffb0', sterrenkijker: '#cfe0ff' }[rol] || '#ffdcb0'; w.extra.color.set(kl); w.extra.position.set(x + 1.4, y + 2.6, z + 2.6); w.extra.intensity = { dag: 3, dageraad: 5 }[c.tijd] || 11;
  w.shot(c.plek === 'rots' ? { p: [x + 1.35, y + 1.0, z + 6], l: [x - 0.02, y + 1.62, z], f: 14.5 } : { p: [x + 0.25, y + 1.7, z + 6.2], l: [x, y + 1.56, z], f: 14.5 }, 0); w.zetLampen(0.8); await speel(1.3); w.nab.uniforms.scherp.value = 0; w.teken(); const u = document.getElementById('c').toDataURL('image/webp', 0.86); w.scene.remove(g); w.extra.intensity = 0; return u;
};
window.kopje = async (nr) => { const p = { g: zacht(KLEUREN[nr], nr) }; w.scene.add(p.g); w.drift = 0; w.naarTijd('schemer', 0.02); p.g.position.set(0, 60, 0); p.g.rotation.y = 0.2; w.extra.color.set('#fff0dd'); w.extra.position.set(1.2, 62.6, 3); w.extra.intensity = 9; w.scene.fog.density = 0; w.shot({ p: [0, 62.0, 4.2], l: [0, 61.93, 0], f: 14.5 }, 0); await speel(0.1); w.nab.uniforms.vig.value = 0; w.teken(); const u = document.getElementById('c').toDataURL('image/webp', 0.85); w.scene.remove(p.g); return u; };
