// Muziek, achtergronden en losse geluiden: mp3-bestanden uit geluid/ (gemaakt met tools/geluid).
// Een lus staat in zijn bestand met een halve seconde herhaling ervoor en erachter. Zo blijft de
// naad onhoorbaar, ook als een browser het begin van een mp3 net iets anders afknipt.
const RAND = 0.5;
const LUS = { lobby: 62.6087, nacht: 82.7586, sluip: 39.1837, wolven: 41.3793, geesten: 53.3333, dag: 85.3333, stem: 65.4545, droef: 64, feest: 46.4516, liefde: 54, nachtlucht: 45, daglucht: 41, vuur: 22 };
// Welke achtergrond bij een stuk hoort. Bij stilte blijft de laatste hangen.
const LUCHT = { dag: 'daglucht', feest: 'nachtlucht', lobby: 'nachtlucht', nacht: 'nachtlucht', sluip: 'nachtlucht', wolven: 'nachtlucht', geesten: 'nachtlucht', stem: 'nachtlucht', droef: 'daglucht', liefde: 'nachtlucht' };
const LOS = ['huil1', 'huil2', 'huil3', 'grom', 'gedaante', 'deur', 'slot', 'stappen', 'sluipen', 'poten', 'kraak', 'klok', 'gong', 'trom', 'omslag', 'uil', 'kraai', 'ochtend', 'schot', 'borrel', 'plop', 'sterren', 'lantaarn', 'lied', 'goed', 'weg', 'spook', 'zucht', 'keus', 'erbij', 'tik', 'pijl', 'knal'];
const STERKTE = { keus: 0.45, tik: 0.5, stappen: 0.6, sluipen: 0.7, schot: 0.8, kraai: 0.7, ochtend: 0.75, slot: 0.7, knal: 0.3, lantaarn: 0.45, trom: 0.9 };
const PRAAT = 0.13; // muziek tijdens het praten
const STUKKEN = 3; // zoveel uitgepakte muziekstukken blijven in het geheugen

export class Geluid {
  constructor() { this.aan = true; this.nu = 'stil'; this.rauw = new Map(); this.klaar = new Map(); this.stukken = []; this.huil = 0; }
  // Mag pas na een klik; daarvoor onthoudt muziek() alleen wat er moet klinken.
  start() {
    if (this.c) return this.c.resume(); const c = (this.c = new (window.AudioContext || window.webkitAudioContext)()), bus = (v, naar) => { const g = c.createGain(); g.gain.value = v; g.connect(naar); return g; };
    const rem = c.createDynamicsCompressor(); rem.threshold.value = -10; rem.ratio.value = 5; rem.attack.value = 0.005; rem.connect(c.destination);
    this.uit = bus(this.aan ? 1 : 0, rem); this.demper = bus(1, this.uit); this.muz = bus(this.praat ? PRAAT : 0.75, this.demper); this.lucht = bus(this.praat ? 0.45 : 1, this.demper); this.fx = bus(0.85, this.uit); this.spreker = bus(1.35, this.uit);
    this.achter = {}; this.zetAchter('vuur', 0.5); const w = this.wil; this.nu = 'stil'; if (w) this.muziek(w);
    // De rest vast ophalen, zodat elk geluid straks op tijd is.
    (async () => { for (const n of LOS) await this.pak(n).catch(() => {}); for (const n of Object.keys(LUS)) await this.haal(n).catch(() => {}); await this.stemmenKlaar(95); })();
  }
  zetAan(v) { this.aan = v; if (this.uit) this.uit.gain.setTargetAtTime(v ? 1 : 0, this.c.currentTime, 0.1); }
  // Muziek zachter zolang er iemand voorleest.
  demp(aan) { this.demper?.gain.setTargetAtTime(aan ? 0.4 : 1, this.c.currentTime, aan ? 0.15 : 0.6); }

  // Tijdens het gesprek overdag klinken de muziek en het omgevingsgeluid veel zachter, zodat iedereen elkaar verstaat.
  praten(aan) { this.praat = aan; this.muz?.gain.setTargetAtTime(aan ? PRAAT : 0.75, this.c.currentTime, 0.9); this.lucht?.gain.setTargetAtTime(aan ? 0.45 : 1, this.c.currentTime, 0.9); }

  haal(n) { let p = this.rauw.get(n); if (!p) { p = fetch(`geluid/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(`${n} ${r.status}`); return r.arrayBuffer(); }); p.catch(() => this.rauw.delete(n)); this.rauw.set(n, p); } return p; }
  // Uitgepakt en klaar om te spelen. Muziekstukken zijn groot, dus alleen de laatste blijven staan.
  pak(n) {
    let p = this.klaar.get(n); if (!p) { p = this.haal(n).then((b) => this.c.decodeAudioData(b.slice(0))); p.catch(() => this.klaar.delete(n)); this.klaar.set(n, p); }
    if (n in LUCHT) { this.stukken = [n, ...this.stukken.filter((x) => x !== n)]; for (const x of this.stukken.splice(STUKKEN)) this.klaar.delete(x); }
    return p;
  }
  // Een doorlopende laag die in- en uitvloeit.
  async laag(n, naar, sterkte, op) {
    const buf = await this.pak(n), c = this.c, g = c.createGain(), b = c.createBufferSource(); b.buffer = buf; b.loop = true; b.loopStart = RAND; b.loopEnd = Math.min(buf.duration, RAND + LUS[n]);
    g.gain.value = 0; b.connect(g); g.connect(naar); b.start(0, RAND); g.gain.setTargetAtTime(sterkte, c.currentTime, op / 3);
    return { weg: (d) => { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 3); b.stop(c.currentTime + d * 2.5); } };
  }
  async muziek(n) {
    this.wil = n; if (!this.c || n === this.nu) return; this.nu = n; const oud = this.stuk; this.stuk = null; oud?.weg(n === 'stil' ? 1.6 : 2.6); if (LUCHT[n]) this.zetLucht(LUCHT[n]); if (!(n in LUS)) return;
    try { const l = await this.laag(n, this.muz, 1, n === 'wolven' ? 1.2 : 2.4); if (this.nu !== n || this.stuk) l.weg(0.3); else this.stuk = l; } catch (e) { console.warn('muziek', n, e); }
  }
  zetLucht(n) { if (this.luchtNu === n) return; if (this.luchtNu) this.zetAchter(this.luchtNu, 0); this.luchtNu = n; this.zetAchter(n, 0.9); }
  async zetAchter(n, v) {
    const A = this.achter, k = (A[n] = { nr: (A[n]?.nr || 0) + 1, laag: A[n]?.laag }); k.laag?.weg(4); k.laag = null; if (!v) return;
    try { const l = await this.laag(n, this.lucht, v, 4); if (A[n] !== k) l.weg(0.3); else k.laag = l; } catch (e) { console.warn('achtergrond', n, e); }
  }
  // Eén zin van de verteller. Ingepakt bewaard en pas bij het afspelen uitgepakt, dat scheelt geheugen.
  async stem(n) {
    if (!this.c || !this.aan || document.hidden) return null; const c = this.c, buf = await c.decodeAudioData((await this.haal(`verteller/${String(n).padStart(2, '0')}`)).slice(0)), b = c.createBufferSource(); b.buffer = buf; b.connect(this.spreker); b.start(c.currentTime + 0.05); return b;
  }
  async stemmenKlaar(aantal) { for (let n = 1; n <= aantal; n++) await this.haal(`verteller/${String(n).padStart(2, '0')}`).catch(() => {}); }
  // Een kort piepje voor de laatste seconden.
  piep(hoog = 880, duur = 0.13, sterk = 0.22) {
    if (!this.c || document.hidden) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = hoog; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sterk, t + 0.01); g.gain.setValueAtTime(sterk, t + duur); g.gain.exponentialRampToValueAtTime(0.001, t + duur + 0.12); o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + duur + 0.15);
  }
  // Geeft iets terug waarmee je het geluid eerder kunt laten ophouden, zoals voetstappen van iemand die stilstaat.
  speel(n) { const h = { uit: false, stop: null }; this.laatHoren(n, h); return (d = 0.25) => { if (h.uit) return; h.uit = true; h.stop?.(d); }; }
  async laatHoren(n, h) {
    if (!this.c || document.hidden) return; if (n === 'huil') n = `huil${(this.huil = (this.huil % 3) + 1)}`; const t = this.c.currentTime;
    try { const buf = await this.pak(n), c = this.c; if (h.uit || c.currentTime - t > 1.5) return; const b = c.createBufferSource(), g = c.createGain(); b.buffer = buf; g.gain.value = STERKTE[n] || 1; if (n === 'keus' || n === 'kraai') b.playbackRate.value = 0.94 + Math.random() * 0.14; b.connect(g); g.connect(this.fx); b.start(); h.stop = (d) => { g.gain.setTargetAtTime(0, c.currentTime, d / 3); b.stop(c.currentTime + d * 2); }; } catch (e) { console.warn('geluid', n, e); }
  }
}
