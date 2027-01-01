// Het logboek van een potje: alles wat er gebeurde, om later fouten te kunnen zoeken.
// Het blijft op het apparaat van de tv staan. Het gaat nergens heen, tenzij iemand het zelf bewaart en deelt.
const SL = 'hb-log-', MAX = 5, LANG = 4000, kort = (x) => JSON.parse(JSON.stringify(x ?? null));
const lees = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const potjes = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith(SL)).sort(); } catch { return []; } };

export class Logboek {
  constructor(spel, { nu = () => Date.now() } = {}) {
    this.spel = spel; this.nu = nu; this.l = null; this.online = {}; this.snel = { n: 0, traag: 0, ergst: 0 }; this.extra = {};
    if (spel.s.potje && spel.s.fase.naam !== 'lobby') { this.l = lees(SL + spel.s.potje); this.schrijf({ k: 'herstart' }); this.fase = spel.s.fase; }
    for (const k of ['invoer', 'leiderDoet', 'meedoen']) { const o = spel[k].bind(spel); spel[k] = (...a) => { const r = k === 'leiderDoet' && a[1]?.wat === 'blad' ? null : this.schrijf({ k: { invoer: 'in', leiderDoet: 'leider', meedoen: 'mee' }[k], ...(k === 'meedoen' ? { wie: a[0].id, m: { naam: a[0].naam } } : { wie: a[0], m: kort(a[1]) }) }), uit = o(...a); if (r) { if (uit?.fout) r.fout = uit.fout; else if (k === 'invoer' && !uit) r.nee = 1; } return uit; }; }
    spel.op((s) => this.stand(s)); this.stand(spel.s);
  }
  schrijf(o) {
    if (!this.l || this.l.einde) return null; if (this.l.regels.length > LANG) return null; o.t = this.nu() - this.l.begin; this.l.regels.push(o); return o;
  }
  stand(s) {
    const f = s.fase; if (this.fase && this.fase.id === f.id) return this.wie(s);
    if (f.naam !== 'lobby' && (!this.l || this.l.potje !== s.potje || !s.potje)) { s.potje = this.nu(); this.l = { versie: 1, potje: s.potje, begin: s.potje, opties: kort(s.opties), scherm: this.extra.scherm?.() ?? null, regels: [] }; this.fase = null; }
    if (!this.l) { this.fase = f; return; }
    if (this.fase && this.fase.naam !== 'lobby') this.schrijf({ k: 'klaar', f: this.fase.naam, keus: kort(this.fase.keus), beeld: this.snel.n ? { ...this.snel, ergst: Math.round(this.snel.ergst) } : undefined });
    this.snel = { n: 0, traag: 0, ergst: 0 };
    if (f.naam === 'lobby') { this.schrijf({ k: 'gestopt' }); this.bewaar(); this.l = null; this.fase = f; return; }
    this.schrijf({ k: 'fase', f: f.naam, r: s.ronde, d: kort(f.data), duur: f.eind ? Math.round((f.eind - f.begin) / 1000) : undefined }); this.fase = f; this.wie(s);
    const { v, fase, opties, ...rest } = s; this.l.stand = kort(rest); if (f.naam === 'einde') this.l.einde = this.nu() - this.l.begin; this.bewaar();
  }
  wie(s) { for (const p of s.spelers) { const o = p.online !== false; if ((this.online[p.id] ?? true) !== o) this.schrijf({ k: 'lijn', wie: p.id, aan: o }); this.online[p.id] = o; } }
  beeld(ms) { if (ms > 2000) return; const b = this.snel; b.n++; if (ms > 40) b.traag++; if (ms > b.ergst) b.ergst = ms; }
  fout(tekst, wie) { if (!this.l || (this.l.fouten = (this.l.fouten || 0) + 1) > 60) return; this.schrijf({ k: 'fout', wie, tekst: String(tekst).slice(0, 600) }); this.bewaar(); }
  bewaar() {
    if (!this.l) return; const k = SL + this.l.potje, oud = potjes().filter((x) => x !== k); while (oud.length >= MAX) localStorage.removeItem(oud.shift());
    for (;;) { try { localStorage.setItem(k, JSON.stringify(this.l)); return; } catch { if (!oud.length) return; localStorage.removeItem(oud.shift()); } }
  }
  // Tekst om te delen. De lange codes van de telefoons worden p0, p1, p2...
  static tekst(l) {
    let t = JSON.stringify(l); for (const p of l.stand?.spelers || []) t = t.replaceAll(JSON.stringify(p.id), `"p${p.plek}"`); return t;
  }
  // Alleen als het potje klaar is: er staat in wie welke rol had.
  nu1() { return this.l?.einde ? Logboek.tekst(this.l) : null; }
  static alle() { return potjes().map(lees).filter(Boolean); }
}
export const bestandsnaam = (t) => { const d = new Date(t), q = (x) => String(x).padStart(2, '0'); return `huilenbeek-potje-${d.getFullYear()}-${q(d.getMonth() + 1)}-${q(d.getDate())}-${q(d.getHours())}${q(d.getMinutes())}.txt`; };
// Bewaart een bestand. Op een telefoon opent het deelscherm, op een computer wordt het gedownload.
export async function deel(tekst, naam, delen = true) {
  const f = new File([tekst], naam, { type: 'text/plain' });
  if (delen && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Potje Huilenbeek' }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = naam; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
}
// Klein maken om van de tv naar de telefoon te sturen.
const door = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
export async function inpakken(t) { const b = new TextEncoder().encode(t), z = globalThis.CompressionStream ? await door(b, new CompressionStream('gzip')) : b; let s = z === b ? 'r' : 'z'; for (const x of z) s += String.fromCharCode(x); return s[0] + btoa(s.slice(1)); }
export async function uitpakken(s) { const b = Uint8Array.from(atob(s.slice(1)), (c) => c.charCodeAt(0)); return new TextDecoder().decode(s[0] === 'z' ? await door(b, new DecompressionStream('gzip')) : b); }
