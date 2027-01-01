// Verbinding tussen tv en telefoons via openbare MQTT-brokers.
// Alles wat over de lijn gaat is versleuteld. Wat voor één speler bedoeld is,
// kan alleen die telefoon lezen (ECDH-sleutel per telefoon).
import mqtt from 'mqtt';
import { inpakken, uitpakken } from './logboek.js';

export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const te = new TextEncoder(), td = new TextDecoder(), sub = () => crypto.subtle;
const b64 = (b) => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
const on64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const nieuweCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => LETTERS[x % LETTERS.length]).join('');
export const schoneCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

async function kamer(code) {
  const h = new Uint8Array(await sub().digest('SHA-256', te.encode('huilenbeek-k7w3/1/' + code)));
  const sleutel = await sub().importKey('raw', await sub().digest('SHA-256', te.encode('sleutel-k7w3/' + code)), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { topic: 'huilenbeek-k7w3/' + Array.from(h.slice(0, 9), (x) => x.toString(16).padStart(2, '0')).join(''), sleutel };
}
async function dicht(k, o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await sub().encrypt({ name: 'AES-GCM', iv }, k, te.encode(JSON.stringify(o)))); }
async function open(k, s) { const [iv, d] = s.split('.'); return JSON.parse(td.decode(await sub().decrypt({ name: 'AES-GCM', iv: on64(iv) }, k, on64(d)))); }
const EC = { name: 'ECDH', namedCurve: 'P-256' };
async function sleutelpaar(plek) {
  try { const j = JSON.parse(localStorage.getItem(plek)); if (j) return { priv: await sub().importKey('jwk', j.priv, EC, false, ['deriveKey']), pub: j.pub }; } catch {}
  const p = await sub().generateKey(EC, true, ['deriveKey']), pub = b64(await sub().exportKey('raw', p.publicKey));
  try { localStorage.setItem(plek, JSON.stringify({ priv: await sub().exportKey('jwk', p.privateKey), pub })); } catch {}
  return { priv: p.privateKey, pub };
}
async function gedeeld(priv, pub) { return sub().deriveKey({ name: 'ECDH', public: await sub().importKey('raw', on64(pub), EC, false, []) }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }

// Praat met alle brokers tegelijk; valt er één weg, dan merkt niemand dat.
class Lijn {
  constructor(brokers, topics, bij, status) {
    this.gezien = new Map(); this.status = status;
    this.c = brokers.map((u) => {
      const c = mqtt.connect(u, { clientId: 'hb' + Math.random().toString(16).slice(2, 14), keepalive: 25, reconnectPeriod: 2500, connectTimeout: 8000, clean: true, queueQoSZero: false });
      c.on('connect', () => { c.subscribe(topics); this.meld(); }); c.on('close', () => this.meld()); c.on('error', () => {});
      c.on('message', (t, m) => { const s = m.toString(), i = s.indexOf('|'); if (i < 0 || s.length > 60000) return; const id = s.slice(0, i); if (this.gezien.has(id)) return; this.gezien.set(id, 1); if (this.gezien.size > 900) for (const k of this.gezien.keys()) { this.gezien.delete(k); if (this.gezien.size < 600) break; } bij(t, s.slice(i + 1)); });
      return c;
    });
  }
  meld() { this.status?.(this.c.filter((c) => c.connected).length); }
  stuur(t, s) { const m = Math.random().toString(36).slice(2, 12) + '|' + s; for (const c of this.c) if (c.connected) c.publish(t, m); }
  stop() { this.c.forEach((c) => c.end(true)); }
}

// ---------- kant van de tv ----------
export class Gastheer {
  constructor(spel, code, { brokers = BROKERS, status } = {}) { this.spel = spel; this.code = code; this.brokers = brokers; this.status = status; this.p = new Map(); }
  async start() {
    this.k = await kamer(this.code); this.eigen = await sleutelpaar('hb-tv-' + this.code);
    try { for (const [id, pub, seq] of JSON.parse(localStorage.getItem('hb-tel-' + this.code) || '[]')) this.p.set(id, { pub, seq, k: await gedeeld(this.eigen.priv, pub), t: Date.now() }); } catch {}
    this.lijn = new Lijn(this.brokers, [this.k.topic + '/h'], (t, m) => this.binnen(m).catch(() => {}), this.status);
    this.spel.op(() => this.duw()); this.roep(); this.tel = setInterval(() => { this.roep(); this.waak(); }, 3000);
  }
  async roep() { this.lijn.stuur(this.k.topic + '/a', await dicht(this.k.sleutel, { pub: this.eigen.pub, v: this.spel.s.v })); }
  waak() { const t = Date.now(); for (const [id, q] of this.p) this.spel.zetOnline(id, t - q.t < 22000); }
  bewaar() { try { localStorage.setItem('hb-tel-' + this.code, JSON.stringify([...this.p].map(([id, q]) => [id, q.pub, q.seq]))); } catch {} }
  async binnen(m) {
    const o = await open(this.k.sleutel, m); if (typeof o.id !== 'string' || o.id.length > 40 || o.id.startsWith('bot-') || typeof o.pub !== 'string') return;
    let q = this.p.get(o.id); if (q && q.pub !== o.pub) return; // iemand anders doet zich voor als deze speler
    if (!q) { if (this.p.size > 60) return; q = { pub: o.pub, seq: 0, k: await gedeeld(this.eigen.priv, o.pub), t: 0 }; if (this.p.has(o.id)) return; this.p.set(o.id, q); }
    const { seq = 0, l = [] } = await open(q.k, o.d); q.t = Date.now(); let fout = null;
    for (const [n, b] of l) { if (n <= q.seq) continue; q.seq = n; if (b.soort === 'fout') { this.bijFout?.(o.id, b.tekst); continue; } if (b.soort === 'logboek') { this.stuurLog(o.id); continue; } const r = b.soort === 'meedoen' ? this.spel.meedoen({ id: o.id, naam: b.naam, fig: b.fig }) : b.soort === 'leider' ? this.spel.leiderDoet(o.id, b) : b.soort === 'vertrek' ? this.spel.vertrek(o.id) : (this.spel.invoer(o.id, b), null); if (r?.fout) fout = r.fout; }
    if (l.length) this.bewaar(); this.spel.zetOnline(o.id, true); this.stuur(o.id, fout);
  }
  duw() { if (this.w) return; this.w = setTimeout(() => { this.w = null; for (const id of this.p.keys()) this.stuur(id); this.roep(); }, 70); }
  async stuur(id, fout) { const q = this.p.get(id); if (!q) return; const b = this.spel.voorSpeler(id); b.rest = b.fase.eind ? b.fase.eind - Date.now() : null; this.lijn.stuur(this.k.topic + '/p/' + id, await dicht(q.k, { v: this.spel.s.v, ack: q.seq, b, fout })); }
  // Het logboek van het potje, in stukken, alleen naar de spelleider en pas na afloop.
  async stuurLog(id) {
    const q = this.p.get(id), t = id === this.spel.leider && this.log?.(); if (!q || !t) return; const s = await inpakken(t), G = 24000, van = Math.ceil(s.length / G), nr = Date.now();
    for (let i = 0; i < van; i++) { this.lijn.stuur(this.k.topic + '/p/' + id, await dicht(q.k, { ack: q.seq, log: { nr, i, van, d: s.slice(i * G, (i + 1) * G) } })); await new Promise((r) => setTimeout(r, 60)); }
  }
  stop() { clearInterval(this.tel); this.lijn?.stop(); }
}

// ---------- kant van de telefoon ----------
export class Kanaal {
  constructor(code, { brokers = BROKERS, bijBeeld, bijStatus, bijFout, bijLog } = {}) { Object.assign(this, { code, brokers, bijBeeld, bijStatus, bijFout, bijLog }); this.wacht = []; this.v = -1; this.laatst = 0; }
  async start() {
    this.k = await kamer(this.code); this.eigen = await sleutelpaar('hb-ik-' + this.code); const pl = 'hb-id-' + this.code;
    try { this.id = localStorage.getItem(pl); this.seq = +localStorage.getItem(pl + 's') || 0; } catch {} this.seq ||= 0;
    if (!this.id) { this.id = b64(crypto.getRandomValues(new Uint8Array(9))).replace(/[^A-Za-z0-9]/g, 'x'); try { localStorage.setItem(pl, this.id); } catch {} }
    this.lijn = new Lijn(this.brokers, [this.k.topic + '/a', this.k.topic + '/p/' + this.id], (t, m) => this.binnen(t, m).catch(() => {}), () => { this.hallo(); this.meld(); });
    this.tel = setInterval(() => { this.n = (this.n || 0) + 1; if (this.wacht.length || this.n % 4 === 0) this.hallo(); this.meld(); }, 1400);
    addEventListener('visibilitychange', () => { if (!document.hidden) this.hallo(); });
  }
  meld() { this.bijStatus?.(Date.now() - this.laatst < 11000 ? 'goed' : this.lijn?.c.some((c) => c.connected) ? 'geen-tv' : 'weg'); }
  async binnen(t, m) {
    if (t.endsWith('/a')) { const a = await open(this.k.sleutel, m); this.laatst = Date.now(); if (a.pub !== this.tvPub) { this.tvPub = a.pub; this.tk = await gedeeld(this.eigen.priv, a.pub); this.v = -1; this.hallo(); } else if (a.v > this.v) this.hallo(); return this.meld(); }
    if (!this.tk) return; const o = await open(this.tk, m); this.laatst = Date.now(); this.wacht = this.wacht.filter(([n]) => n > o.ack); if (o.ack > this.seq) this.seq = o.ack; if (o.log) return this.stuk(o.log); if (o.fout) this.bijFout?.(o.fout); if (o.v >= this.v) { this.v = o.v; this.bijBeeld?.(o.b); }
  }
  async stuk({ nr, i, van, d }) { if (this.st?.nr !== nr) this.st = { nr, l: [] }; this.st.l[i] = d; if (this.st.l.filter(Boolean).length === van) { const s = this.st.l.join(''); this.st = null; this.bijLog?.(await uitpakken(s)); } }
  async hallo() { if (!this.tk) return; this.lijn.stuur(this.k.topic + '/h', await dicht(this.k.sleutel, { id: this.id, pub: this.eigen.pub, d: await dicht(this.tk, { l: this.wacht.slice(0, 12) }) })); }
  stuur(b) { this.seq++; try { localStorage.setItem('hb-id-' + this.code + 's', this.seq); } catch {} this.wacht.push([this.seq, b]); this.hallo(); }
  stop() { clearInterval(this.tel); this.lijn?.stop(); }
}
