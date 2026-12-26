// Alle muziek en geluiden worden hier live gemaakt; er zitten geen opnames in.
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (s) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 440 * 2 ** ((N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] - 4) - 9) / 12); };
const r = (a, b) => a + Math.random() * (b - a);

// Stukken: akkoorden per maat, melodie in achtsten ('.' = stilte, '-' = aanhouden).
const STUK = {
  lobby: { bpm: 92, maat: 6, stem: 'fluit', arp: 'harp', trom: 1, ak: ['D3 A3 D4 F4', 'C3 G3 C4 E4', 'Bb2 F3 Bb3 D4', 'A2 E3 A3 C#4', 'D3 A3 D4 F4', 'F3 A3 C4 F4', 'G3 Bb3 D4 G4', 'A2 E3 A3 C#4'], mel: 'D5 - E5 F5 - A5|G5 - E5 C5 - .|D5 - F5 Bb4 - D5|C#5 - - A4 - .|D5 - E5 F5 - G5|A5 - F5 C5 - .|Bb4 - D5 G5 F5 E5|D5 - C#5 D5 - .' },
  nacht: { bpm: 60, maat: 6, stem: 'doos', arp: 'harpz', pad: 1, ak: ['A2 E3 A3 C4', 'F2 C3 A3 C4', 'D3 A3 D4 F4', 'E3 G#3 B3 E4'], mel: 'E5 - - C5 - A4|. . . F5 - E5|D5 - - A4 - .|B4 - G#4 E4 - .|C5 - - E5 - A5|. . . G5 - E5|F5 - D5 A4 - .|G#4 - B4 A4 - .' },
  wolven: { bpm: 100, maat: 6, trom: 3, pad: 2, arp: 'bas', ak: ['D2 D2 A2 D3', 'D2 D2 A2 D3', 'Eb2 Eb2 Bb2 Eb3', 'D2 D2 A2 C#3'], mel: '' },
  dag: { bpm: 104, maat: 6, stem: 'fluit', arp: 'harp', ak: ['G3 B3 D4 G4', 'C3 G3 C4 E4', 'D3 A3 D4 F#4', 'G3 B3 D4 G4', 'E3 G3 B3 E4', 'C3 G3 C4 E4', 'D3 A3 C4 F#4', 'G3 D4 G4 B4'], mel: 'D5 - B4 G4 A4 B4|C5 - E5 D5 - .|A4 - D5 F#5 - E5|D5 - - . . .|G5 - F#5 E5 - B4|C5 - D5 E5 - .|F#5 - D5 A4 - C5|B4 - - G4 - .' },
  stem: { bpm: 72, maat: 6, trom: 2, pad: 1, arp: 'bas', stem: 'doos', ak: ['C3 G3 C4 Eb4', 'Ab2 Eb3 Ab3 C4', 'F2 C3 F3 Ab3', 'G2 D3 G3 B3'], mel: 'G4 - - Eb5 - D5|C5 - - Ab4 - .|F4 - G4 Ab4 - C5|B4 - - G4 - .' },
  droef: { bpm: 56, maat: 6, stem: 'fluit', arp: 'harpz', pad: 1, ak: ['A2 E3 A3 C4', 'G2 D3 G3 B3', 'F2 C3 F3 A3', 'E2 B2 E3 G#3'], mel: 'A4 - C5 E5 - -|D5 - B4 G4 - -|C5 - A4 F4 - A4|G#4 - - - - .' },
  feest: { bpm: 132, maat: 6, stem: 'fluit', arp: 'harp', trom: 1, ak: ['D3 A3 D4 F#4', 'G3 B3 D4 G4', 'A3 C#4 E4 A4', 'D3 A3 D4 F#4', 'B2 F#3 B3 D4', 'G3 B3 D4 G4', 'A3 C#4 E4 G4', 'D3 A3 D4 F#4'], mel: 'D5 F#5 A5 A5 F#5 D5|B4 D5 G5 G5 - B5|A5 G5 E5 C#5 E5 G5|F#5 - D5 D5 - .|B4 D5 F#5 F#5 E5 D5|G5 B5 G5 D5 - G5|E5 G5 A5 C#6 A5 E5|D6 - A5 D5 - .' },
  liefde: { bpm: 72, maat: 6, stem: 'doos', arp: 'harp', pad: 1, ak: ['F3 A3 C4 F4', 'D3 A3 D4 F4', 'Bb2 F3 Bb3 D4', 'C3 G3 C4 E4'], mel: 'A5 - G5 F5 - C5|D5 - F5 A5 - .|Bb5 - A5 G5 - F5|G5 - - C5 - .' },
  nar: { bpm: 126, maat: 6, stem: 'doos', arp: 'harp', trom: 1, ak: ['C3 G3 C4 E4', 'Ab2 Eb3 Ab3 C4', 'F3 A3 C4 F4', 'G2 D3 G3 B3'], mel: 'C5 . C5 E5 . G5|Eb5 . C5 Ab5 . G5|F5 . A5 C6 . A5|G5 . F5 D5 . B4' },
};

export class Geluid {
  constructor() { this.aan = true; this.nu = 'stil'; }
  start() {
    if (this.c) return this.c.resume(); const c = (this.c = new (window.AudioContext || window.webkitAudioContext)()), g = () => c.createGain();
    this.uit = g(); this.uit.gain.value = this.aan ? 0.9 : 0; const co = c.createDynamicsCompressor(); co.threshold.value = -16; co.ratio.value = 4; this.uit.connect(co); co.connect(c.destination);
    const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.1); }
    const rv = (this.rv = c.createConvolver()); rv.buffer = ir; const rg = g(); rg.gain.value = 0.34; rv.connect(rg); rg.connect(this.uit);
    this.muz = g(); this.muz.gain.value = 0.5; this.muz.connect(this.uit); this.muz.connect(rv); this.fx = g(); this.fx.gain.value = 0.8; this.fx.connect(this.uit); this.fx.connect(rv);
    const n = (this.ruis = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // achtergrond: wind en vuur
    const w = c.createBufferSource(); w.buffer = n; w.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = 0.7; const wg = g(); wg.gain.value = 0.045; const l = c.createOscillator(), lg = g(); l.frequency.value = 0.09; lg.gain.value = 0.025; l.connect(lg); lg.connect(wg.gain); l.start(); w.connect(f); f.connect(wg); wg.connect(this.uit); w.start();
    this.tel = setInterval(() => this.plan(), 90); this.stap = 0; this.volg = c.currentTime + 0.1; this.sfeer();
    if (this.wil) this.muziek(this.wil);
  }
  zetAan(v) { this.aan = v; if (this.uit) this.uit.gain.setTargetAtTime(v ? 0.9 : 0, this.c.currentTime, 0.1); }
  // één toon met een omhullende
  toon(f, t, d, { v = 0.2, vorm = 'sine', a = 0.005, uit = this.muz, naar, lp, vib } = {}) {
    const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = vorm; o.frequency.setValueAtTime(f, t); if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); let n = o; if (lp) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); n = q; }
    if (vib) { const l = c.createOscillator(), m = c.createGain(); l.frequency.value = 5.2; m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(vib, t + d * 0.5); l.connect(m); m.connect(o.frequency); l.start(t); l.stop(t + d); }
    n.connect(g); g.connect(uit); o.start(t); o.stop(t + d + 0.05); return o;
  }
  geruis(t, d, { v = 0.2, f = 800, naar, q = 1, soort = 'bandpass', a = 0.005, uit = this.fx } = {}) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruis; s.loop = true; b.type = soort; b.frequency.setValueAtTime(f, t); if (naar) b.frequency.exponentialRampToValueAtTime(naar, t + d); b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(uit); s.start(t, r(0, 1.5)); s.stop(t + d + 0.05); }
  speelt(wat, f, t, d) {
    if (wat === 'harp') { this.toon(f, t, 1.5, { v: 0.085, vorm: 'triangle' }); this.toon(f * 2, t, 0.6, { v: 0.025 }); }
    if (wat === 'harpz') { this.toon(f, t, 2.4, { v: 0.07, vorm: 'triangle' }); }
    if (wat === 'doos') { this.toon(f * 2, t, 1.9, { v: 0.085 }); this.toon(f * 8.04, t, 0.35, { v: 0.014 }); this.toon(f * 4, t, 0.9, { v: 0.022 }); }
    if (wat === 'fluit') { this.toon(f, t, d * 1.12, { v: 0.12, a: 0.06, vib: f * 0.009 }); this.toon(f * 2, t, d, { v: 0.022, a: 0.07 }); this.geruis(t, Math.min(0.25, d), { v: 0.012, f: f * 2, q: 3, a: 0.02, uit: this.muz }); }
    if (wat === 'bas') { this.toon(f, t, 0.9, { v: 0.2, vorm: 'triangle', lp: 420 }); }
  }
  muziek(n) { this.wil = n; if (!this.c || n === this.nu) return; this.nu = n; this.stap = 0; this.volg = Math.max(this.c.currentTime + 0.25, this.volg); }
  plan() {
    const S = STUK[this.nu], t0 = this.c.currentTime; if (!S) { this.volg = t0 + 0.2; return; } if (this.volg < t0) this.volg = t0 + 0.05;
    while (this.volg < t0 + 0.35) {
      const e = 60 / S.bpm / 2, m = Math.floor(this.stap / S.maat), p = this.stap % S.maat, ak = S.ak[m % S.ak.length].split(' ').map(hz), t = this.volg + r(0, 0.012);
      if (S.arp === 'bas') { if (p === 0 || p === 3) this.speelt('bas', ak[p ? 2 : 0], t); } else if (S.arp) { this.speelt(S.arp, ak[[0, 1, 2, 3, 2, 1][p]], t); if (p === 0) this.toon(ak[0] / 2, t, 1.6, { v: 0.09, vorm: 'triangle', lp: 300 }); }
      if (S.pad && p === 0) for (const f of ak.slice(S.pad === 2 ? 0 : 1)) for (const d of [-4, 5]) { const o = this.toon(f, t, e * S.maat * 1.25, { v: S.pad === 2 ? 0.03 : 0.016, vorm: 'sawtooth', a: e * 2, lp: S.pad === 2 ? 380 : 900 }); o.detune.value = d; }
      if (S.trom) { const k = S.trom === 3 ? [1, 0, 0.45, 0.8, 0, 0.5][p] : S.trom === 2 ? [1, 0, 0, 0.35, 0, 0][p] : [0.65, 0, 0.18, 0.4, 0, 0.22][p]; if (k) { this.toon(105, t, 0.3, { v: 0.32 * k, naar: 48, uit: this.muz }); this.geruis(t, 0.07, { v: 0.05 * k, f: 1500, uit: this.muz }); } }
      if (S.mel) { const mt = S.mel.split('|'), n = mt[m % mt.length].split(' '); if (/^[A-G]/.test(n[p]) && !(S === STUK.nacht && m % 16 > 7 && p > 2)) { let l = 1; while (p + l < S.maat && n[p + l] === '-') l++; this.speelt(S.stem, hz(n[p]), t, e * l); } }
      this.stap++; this.volg += e;
    }
  }
  sfeer() { // krekels en uil 's nachts, vogels overdag
    const t = this.c.currentTime; if (['nacht', 'wolven'].includes(this.nu) || (this.nu === 'stil' && this.duister)) { if (Math.random() < 0.6) { const f = r(3900, 4500); for (let i = 0; i < 4; i++) this.toon(f, t + i * 0.055, 0.045, { v: 0.012, uit: this.fx }); } if (Math.random() < 0.035) { this.toon(390, t, 0.3, { v: 0.05, a: 0.06, naar: 350, uit: this.fx }); this.toon(385, t + 0.5, 0.65, { v: 0.05, a: 0.08, naar: 330, uit: this.fx }); } }
    else if (this.nu === 'dag' && Math.random() < 0.28) { const f = r(2300, 3600); for (let i = 0; i < 2 + r(0, 4); i++) this.toon(f * r(0.9, 1.15), t + i * 0.11, 0.08, { v: 0.018, naar: f * r(1.05, 1.4), uit: this.fx }); }
    if (Math.random() < 0.5) this.geruis(t + r(0, 0.4), 0.02, { v: r(0.02, 0.06), f: r(900, 2600), q: 2 }); setTimeout(() => this.sfeer(), 480);
  }
  speel(n) {
    if (!this.c) return; const t = this.c.currentTime + 0.02, F = this.fx, T = (f, a, d, o) => this.toon(f, t + a, d, { uit: F, ...o });
    const S = {
      klok: () => { for (let k = 0; k < 3; k++) [1, 2.02, 2.76, 4.1, 5.4].forEach((h, i) => T(196 * h, k * 1.7, 3.4 / (i * 0.6 + 1), { v: 0.17 / (i + 1) })); },
      gong: () => [1, 1.48, 2.1, 2.9].forEach((h, i) => T(110 * h, 0, 3 / (i + 1), { v: 0.24 / (i + 1) })),
      huil: () => { const c = this.c; [[1, 0, 0.13], [0.75, 0.75, 0.07], [1.19, 1.15, 0.05]].forEach(([k, a, v]) => { for (const vm of ['triangle', 'sine']) { const o = c.createOscillator(), g = c.createGain(), q = c.createBiquadFilter(), s = t + a; o.type = vm; q.type = 'bandpass'; q.frequency.value = 700 * k; q.Q.value = 0.8; o.frequency.setValueAtTime(230 * k, s); o.frequency.exponentialRampToValueAtTime(520 * k, s + 0.7); o.frequency.setValueAtTime(520 * k, s + 1.6); o.frequency.linearRampToValueAtTime(495 * k, s + 2.3); o.frequency.exponentialRampToValueAtTime(260 * k, s + 3.4); const l = c.createOscillator(), m = c.createGain(); l.frequency.value = 5.5; m.gain.value = 7; l.connect(m); m.connect(o.frequency); l.start(s); l.stop(s + 3.5); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v * 1.7, s + 0.5); g.gain.setValueAtTime(v * 1.7, s + 2); g.gain.exponentialRampToValueAtTime(0.0001, s + 3.4); o.connect(q); q.connect(g); g.connect(F); o.start(s); o.stop(s + 3.5); } }); },
      grom: () => { for (let i = 0; i < 26; i++) T(r(55, 78), i * 0.055, 0.09, { v: 0.16, vorm: 'sawtooth', lp: 330 }); this.geruis(t, 1.6, { v: 0.07, f: 260, a: 0.4 }); },
      haan: () => [[620, 0, 0.13, 760], [760, 0.17, 0.12, 860], [860, 0.32, 0.2, 990], [1010, 0.55, 0.95, 560]].forEach(([f, a, d, n2]) => { T(f, a, d, { v: 0.09, vorm: 'sawtooth', naar: n2, a: 0.03, lp: 2300 }); }),
      kraai: () => [0.9, 1.35, 1.9].forEach((a) => T(560, a, 0.26, { v: 0.05, vorm: 'sawtooth', naar: 400, a: 0.02, lp: 1700 })),
      kraak: () => { this.geruis(t, 0.35, { v: 0.4, f: 900, naar: 200 }); T(150, 0, 0.28, { v: 0.35, naar: 45 }); for (let i = 0; i < 9; i++) this.geruis(t + 0.1 + i * 0.05, 0.03, { v: r(0.08, 0.2), f: r(600, 2400), q: 3 }); },
      borrel: () => { for (let i = 0; i < 34; i++) { const f = r(180, 420); T(f, i * 0.26 + r(0, 0.15), 0.12, { v: 0.1, naar: f * 2.1 }); } },
      plop: () => { T(300, 0, 0.18, { v: 0.25, naar: 900 }); this.geruis(t, 0.7, { v: 0.12, f: 2400, naar: 600 }); },
      sterren: () => ['A5', 'E6', 'C6', 'B5', 'G6', 'E6', 'A6', 'C7', 'B6', 'E7', 'A6', 'E7'].forEach((n2, i) => T(hz(n2), 3.4 + i * 0.36, 2.2, { v: 0.05 })),
      lantaarn: () => { for (let i = 0; i < 12; i++) { this.geruis(t + i * 0.7, 0.06, { v: 0.07, f: 420 }); this.geruis(t + i * 0.7 + 0.28, 0.05, { v: 0.05, f: 520 }); } ['D5', 'A5', 'F5', 'A5'].forEach((n2, i) => T(hz(n2), 0.5 + i * 2.4, 2, { v: 0.05 })); },
      stappen: () => { for (let i = 0; i < 26; i++) this.geruis(t + i * 0.37, 0.05, { v: 0.09, f: i % 2 ? 380 : 480 }); },
      lied: () => { const m = 'A4:2 C5:1 E5:2 D5:1 C5:2 B4:1 A4:3 C5:2 E5:1 A5:2 G5:1 E5:3 F5:2 E5:1 D5:2 C5:1 B4:2 G#4:1 A4:4'.split(' '); let a = 0.4; for (const x of m) { const [n2, l] = x.split(':'), d = l * 0.27, f = hz(n2); for (const [vm, v] of [['sawtooth', 0.055], ['triangle', 0.07]]) T(f, a, d * 1.25, { v, vorm: vm, a: 0.07, vib: f * 0.012, lp: 2300 }); a += d; } },
      goed: () => ['G4', 'B4', 'D5', 'G5', 'B5'].forEach((n2, i) => T(hz(n2), i * 0.11, 1.4, { v: 0.1, vorm: 'triangle' })),
      weg: () => ['A4', 'F4', 'D4', 'A3'].forEach((n2, i) => T(hz(n2), i * 0.33, 2.2, { v: 0.11, vorm: 'triangle' })),
      spook: () => { this.geruis(t, 3.2, { v: 0.09, f: 500, naar: 1300, a: 1.4 }); [[392, 0], [466, 0.5], [349, 1.3]].forEach(([f, a]) => T(f, a, 2.6, { v: 0.045, naar: f * 1.12, a: 0.9 })); },
      zucht: () => { this.geruis(t, 1.8, { v: 0.12, f: 900, naar: 300, a: 0.6 }); T(330, 0, 1.6, { v: 0.05, naar: 220, a: 0.3 }); },
      trom: () => { for (let i = 0; i < 30; i++) { T(140, i * 0.06, 0.09, { v: 0.05 + i * 0.006, naar: 90 }); this.geruis(t + i * 0.06, 0.04, { v: 0.02 + i * 0.002, f: 1800 }); } },
      stem: () => { const f = r(600, 760); T(f, 0, 0.7, { v: 0.07, naar: f * 1.5 }); T(f * 2, 0.75, 0.5, { v: 0.05 }); },
      omslag: () => { this.geruis(t, 1.1, { v: 0.4, f: 200, naar: 2600 }); T(70, 0, 1, { v: 0.4, naar: 38 }); this.speel('grom'); },
      valk: () => [0, 0.42, 0.95].forEach((a, i) => T(2500, a, 0.34 + i * 0.08, { v: 0.06, vorm: 'sawtooth', naar: 1750, a: 0.03, lp: 4200 })),
      nar: () => 'C5 E5 G5 C6 G5 E5 C5 G5 C6'.split(' ').forEach((n2, i) => T(hz(n2), i * 0.1, 0.4, { v: 0.09, vorm: 'square', lp: 1800 })),
      pijl: () => T(500, 0, 0.9, { v: 0.03, naar: 1900, a: 0.2 }), knal: () => { this.geruis(t, 1.1, { v: 0.3, f: 1300, naar: 90, soort: 'lowpass' }); T(90, 0, 0.5, { v: 0.25, naar: 35 }); },
      erbij: () => { T(520, 0, 0.16, { v: 0.12, naar: 780 }); T(1040, 0.12, 0.6, { v: 0.06 }); this.geruis(t, 0.3, { v: 0.09, f: 400 }); }, tik: () => T(1200, 0, 0.05, { v: 0.05 }),
    }[n]; try { S?.(); } catch (e) { console.warn(n, e); }
  }
}
