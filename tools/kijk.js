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
import * as Fg from '../src/world/figuren.js'; import * as Pop from '../src/world/pop.js'; import { zacht, FIG } from './figuren/figuur.js'; const KLA = [...KLEUREN, ...FIG.slice(KLEUREN.length).map((q) => q.kleur)]; import { DING, omgeving } from './figuren/rekwisieten.js'; import { pompoen } from '../src/world/aankleding.js'; import { gloedSprite } from '../src/world/util.js'; window.Fg = Fg; window.zacht = zacht; window.KL = KLA; window.FIG = FIG; window.Pop = Pop;
// ---------- portretten voor de kaarten ----------
// Elk kaartje toont één voorwerp, met het dorp vaag erachter. Alleen de weerwolf staat er zelf op.
const DECOR = { // plek, kijkrichting en licht per kaartje
  dorpeling: { tijd: 'nacht', vuur: 1 }, sterrenkijker: { tijd: 'nacht', x: 24.5, z: -9, h: 0.78, op: 0.72, f: 21, lucht: 1.1, kl: '#ffe2c0' }, kruidenmenger: { tijd: 'nacht', x: 13.6, z: 9.4, h: 1.0, op: 0.5, f: 17.5, kl: '#fff0e0', kr: 3.5 }, lantaarnwachter: { tijd: 'nacht', x: -12.4, z: 11, h: 1.0, op: 0.55, f: 18, kl: '#ffd8b0', kr: 3 }, stroper: { tijd: 'nacht', x: 16.2, z: -44.6, h: 1.0, op: 0.6, f: 23, lucht: 1, kl: '#ffe0c0' }, slotenmaker: { tijd: 'schemer', x: -3.6, z: 5.4, h: 1.1, op: 0.36, f: 16.5 }, speelman: { tijd: 'schemer', x: 3.4, z: 5.4, h: 0.9, op: 0.62, f: 19 },
};
window.portret = async (rol) => {
  const wolf = rol === 'wolf', c = wolf ? { tijd: 'nacht' } : DECOR[rol], g = new THREE.Group(); w.scene.add(g); w.drift = 0; await speel(0.1); w.naarTijd(c.tijd, 0.05); w.scherm.bloed = wolf ? 0.35 : 0; w.vuurdoel = c.vuur ? 1 : 0.45; for (const q of w.poppen.values()) { q.pop.g.visible = false; q.huis.zetLicht(0, true); } // op de kaartjes slaapt het dorp
  const x = wolf ? 16.2 : c.x || 0, z = wolf ? -44.6 : c.z || 0, y = w.grond(x, z) + (wolf ? 0.42 : c.h || 0); g.position.set(x, y, z);
  // De hele wolf, op zijn rots voor de maan. Hij kijkt je over zijn schouder aan.
  if (wolf) { const wf = Fg.maakWolf(1); g.add(wf.g); wf.g.rotation.y = 0.62; wf.tik?.(1, 0); wf.nek.rotation.y = -0.5; wf.oog.children.forEach((s) => (s.material.opacity = 0.4)); w.extra.color.set('#ffd9c0'); w.extra.position.set(x + 1.4, y + 2.6, z + 2.6); w.extra.intensity = 11; w.shot({ p: [x + 1.2, y + 0.75, z + 7.4], l: [x + 0.12, y + 1.45, z], f: 21 }, 0); }
  else if (c.vuur) { w.extra.intensity = 0; w.shot({ p: [0.6, 2.5, 8.2], l: [0, 1.5, 0], f: 25 }, 0); }
  else { omgeving(w.renderer); DING[rol](g); g.updateMatrixWorld(true); w.extra.color.set(c.kl || '#ffe0bd'); w.extra.position.set(x + 1.5, y + 2.1, z + 2.6); w.extra.intensity = c.kr || 9; w.shot({ p: [x + 0.35, y + c.op + (c.lucht ? -0.35 : 0.42), z + 5.6], l: [x, y + c.op + (c.lucht ? 0.0 : -0.02), z], f: c.f || 19 }, 0); }
  w.zetLampen(0.8); await speel(1.3); w.nab.uniforms.scherp.value = 0; w.teken(); const u = document.getElementById('c').toDataURL('image/webp', 0.88); w.scene.remove(g); w.extra.intensity = 0; return u;
};
window.kopje = async (nr) => { const p = { g: zacht(KLA[nr], nr) }; w.scene.add(p.g); w.drift = 0; w.naarTijd('schemer', 0.02); p.g.position.set(0, 60, 0); p.g.rotation.y = 0.2; w.extra.color.set('#fff0dd'); w.extra.position.set(1.2, 62.6, 3); w.extra.intensity = 9; w.scene.fog.density = 0; w.shot({ p: [0, 62.02, 4.2], l: [0, 62.0, 0], f: 9.3 }, 0); await speel(0.1);
  // Een rustige achtergrond in de eigen kleur, zodat het gezicht eruit springt.
  const ac = document.createElement('canvas'); ac.width = ac.height = 64; const ax = ac.getContext('2d'), gr = ax.createRadialGradient(32, 26, 4, 32, 32, 44), tint = (m, k) => '#' + new THREE.Color(KLA[nr]).lerp(new THREE.Color(k), m).getHexString(); gr.addColorStop(0, tint(0.72, '#fff3da')); gr.addColorStop(1, tint(0.42, '#6a5a8c')); ax.fillStyle = gr; ax.fillRect(0, 0, 64, 64);
  const at = new THREE.CanvasTexture(ac); at.colorSpace = THREE.SRGBColorSpace; const vlak = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: at, fog: false, toneMapped: false })); vlak.position.set(0, 62, -2); p.g.parent.add(vlak); w.nab.uniforms.vig.value = 0; w.teken(); const u = document.getElementById('c').toDataURL('image/webp', 0.85); w.scene.remove(p.g, vlak); return u; };
