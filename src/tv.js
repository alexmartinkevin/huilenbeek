// Het tv-scherm: het dorp, de teksten eroverheen en de spelleiding.
import qrcode from 'qrcode-generator';
import { Wereld, THREE, TOREN, hoogte } from './world/wereld.js';
import { Regie } from './world/regie.js';
import { Geluid } from './geluid.js';
import { Verteller, zinBij, duurVan, tweedeVan } from './verteller.js';
import { Logboek, potjes, deel, bestandsnaam } from './logboek.js';
import { Spel, botZet } from './engine.js';
import { ROLES } from './roles.js';
import { el, pop } from './telefoon.js';
import { verslag, plekVan } from './verslag.js';

const KANT = { dorp: 'Het dorp is veilig', wolven: 'De wolven winnen', };
// Filmpjes lopen iets sneller dan ze geschreven zijn, met alles erin mee.
const VLOT = 1, FILMS = ['nacht', 'hart', 'kies', 'brouw', 'straat', 'ochtend', 'uitslag', 'gekozen'];
const V = new THREE.Vector3(), klem = (x, a, b) => Math.max(a, Math.min(b, x));

export class Tv {
  constructor(wortel, { spel, code, adres, botTempo = 1, zonderKnop = false } = {}) {
    this.spel = spel; this.code = code; this.botTempo = botTempo; const w = (this.wortel = wortel); w.classList.add('tv');
    this.log = new Logboek(spel); const cv = el('canvas'); this.laag = el('div', { class: 'laag' }); w.append(cv, this.laag);
    const mk = (c, ...k) => { const e = el('div', { class: c }, ...k); this.laag.append(e); return e; };
    this.labels = mk('labels'); this.titelEl = mk('titel', el('b'), el('span')); this.onderEl = mk('onder'); this.klokEl = mk('klok', el('b'), el('span')); this.tienEl = mk('tien'); this.tienEl.textContent = 'Nog 10 seconden'; this.kaartEl = mk('kaart'); this.toestelEl = mk('toestel'); this.lobbyEl = mk('lobby'); this.eindEl = mk('eind'); this.verslagEl = mk('blader'); this.verbEl = mk('verbinding');
    this.geluid = new Geluid(); this.verteller = new Verteller(this.geluid); this.verteller.bij = (n, mis) => this.log.schrijf({ k: 'stem', n, mis }); this.wereld = new Wereld(cv, { kwaliteit: this.keuzeKwaliteit() }); this.regie = new Regie(this.wereld, this, this.geluid);
    this.knopGeluid = el('button', { onclick: () => { this.geluid.zetAan(!this.geluid.aan); if (!this.geluid.aan) this.verteller.stil(); this.knopGeluid.textContent = this.geluid.aan ? 'Geluid uit' : 'Geluid aan'; } }, 'Geluid uit');
    this.knopLog = el('button', { onclick: () => deel(JSON.stringify(Logboek.alle().map((l) => JSON.parse(Logboek.tekst(l)))), bestandsnaam(Date.now()).replace('potje', 'laatste-potjes'), false) }, 'Laatste potjes bewaren');
    this.knopStop = el('button', { class: 'stop', onclick: () => this.vraagStop() }, 'Stoppen');
    w.append(el('div', { class: 'tvknoppen' }, this.knopGeluid, el('button', { onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()?.catch(() => {})) }, 'Volledig scherm'), this.knopLog, this.knopStop));
    w.addEventListener('pointermove', () => { w.classList.add('muis'); clearTimeout(this.mt); this.mt = setTimeout(() => w.classList.remove('muis'), 2500); });
    if (adres) { const q = qrcode(0, 'M'); q.addData(adres); q.make(); this.qr = q.createSvgTag({ cellSize: 4, margin: 10, scalable: true }).replace(/fill="white"/, 'fill="#f8ebcb"').replace(/fill="black"/, 'fill="#0b1233"'); this.adres = adres.replace(/^https?:\/\//, '').replace(/#.*/, '').replace(/\/$/, ''); }
    this.log.extra.scherm = () => ({ b: this.wereld.w, h: this.wereld.h, kw: this.wereld.kw, ua: navigator.userAgent.slice(0, 160) });
    new ResizeObserver(() => this.maat()).observe(w); this.maat(); this.t = performance.now(); this.lage = 0; this.beelden = 0;
    if (!zonderKnop) { const g = el('div', { class: 'gordijn' }, el('div', {}, el('h1', {}, 'De Wolven van Huilenbeek'), el('button', { class: 'knop', onclick: () => { this.geluid.start(); g.classList.add('weg'); setTimeout(() => g.remove(), 1100); if (this.wortel.classList.contains('groot')) document.documentElement.requestFullscreen?.()?.catch(() => {}); } }, 'Open het dorp'), el('p', {}, 'Zet het geluid van de tv aan.'))); w.append(g); }
    // Bladeren door het verslag kan ook met de pijltjes.
    addEventListener('keydown', (e) => { const b = this.verslagEl.querySelectorAll('footer button'), i = { ArrowLeft: 0, Escape: 1, ArrowRight: 2 }[e.key]; if (b[i]) b[i].click(); });
    spel.op(() => this.vernieuw()); this.vernieuw();
    this.lus = () => { requestAnimationFrame(this.lus); this.beeld(); }; if (!window.__stap) requestAnimationFrame(this.lus);
    setInterval(() => { spel.tik(); this.bots(); }, 250);
  }
  keuzeKwaliteit() { const q = new URLSearchParams(location.search).get('beeld'); if (q) return { laag: 0, midden: 1, hoog: 2 }[q] ?? 2; try { const v = localStorage.getItem('hb-beeld'); if (v != null) return +v; } catch {} return 2; }
  maat() { const r = this.wortel.getBoundingClientRect(); if (r.width > 10) this.wereld.maat(Math.round(r.width), Math.round(r.height)); this.plaatOp = null; }

  beeld(vast) {
    const nu = performance.now(), dt = vast ?? Math.min(window.__maxdt || 0.06, ((nu - this.t) / 1000) * (window.__snel || 1)), echt = nu - this.t; this.t = nu; this.tempo = (this.tempo || 1) + ((FILMS.includes(this.st.fase.naam) ? VLOT : 1) - (this.tempo || 1)) * Math.min(1, dt * 2); this.wereld.stap(dt * this.tempo); if (!window.__blind) this.wereld.teken(); this.zetLabels(); this.zetPlaat(); this.zetKlok();
    // Trage tv of laptop: automatisch een stapje minder mooi.
    if (!vast && !document.hidden) { this.log.beeld(echt); this.beelden++; if (echt > 40) this.lage++; if (this.beelden === 150) { if (this.lage > 75 && this.wereld.kw > 0) { this.wereld.zetKwaliteit(this.wereld.kw - 1); this.log.schrijf({ k: 'kwaliteit', kw: this.wereld.kw }); try { localStorage.setItem('hb-beeld', this.wereld.kw); } catch {} } this.beelden = this.lage = 0; } }
  }
  vernieuw() {
    const st = (this.st = this.spel.openbaar()), f = st.fase; if (this.aantal != null && st.spelers.length > this.aantal && f.naam === 'lobby') this.geluid.speel('erbij'); this.aantal = st.spelers.length; this.regie.update(st); this.lobby(st); this.eind(st);
    this.knopLog.hidden = !['lobby', 'einde'].includes(f.naam) || !potjes().length; this.knopStop.textContent = f.naam === 'lobby' ? 'Dorp leegmaken' : 'Stoppen'; this.knopStop.hidden = f.naam === 'einde' || (f.naam === 'lobby' && !st.spelers.length); if (this.stopEl && (f.naam === 'einde' || f.naam === 'lobby') && f.id !== this.sf) this.stopEl.remove(); this.sf = f.id;
    this.klokEl.classList.toggle('aan', ['rollen', 'gereed', 'hart', 'verkiezing', 'koppel', 'opvolger', 'kies', 'brouw', 'brief', 'dag', 'stem'].includes(f.naam)); if (!f.eind || f.eind - this.spel.now() > 10500) this.tienEl.classList.remove('aan'); const l = st.spelers.filter((p) => p.leeft).length; this.klokEl.children[1].textContent = f.naam === 'dag' ? `${st.klaar.length} van ${l} willen stemmen` : f.naam === 'koppel' ? `${st.klaar.length} van ${l} hebben gekozen` : ['kies', 'brouw'].includes(f.naam) ? `${st.klaar.filter((x) => st.spelers.find((p) => p.id === x)?.leeft).length} van ${l} zijn klaar` : ['stem', 'verkiezing'].includes(f.naam) ? `${st.klaar.filter((x) => st.spelers.find((p) => p.id === x)?.leeft).length} van ${l} hebben gestemd` : '';
    const telt = ['gereed', 'hart'].includes(f.naam); this.klokEl.classList.toggle('telt', telt); if (telt) { const n = st.klaar.filter((x) => st.spelers.find((p) => p.id === x)?.leeft).length; this.kt = null; this.klokEl.classList.remove('haast'); this.klokEl.children[0].textContent = `${n} van ${l}`; this.klokEl.children[1].textContent = n === 1 ? 'is klaar' : 'zijn klaar'; }
    try { if (!this.code) return; localStorage.setItem('hb-spel', JSON.stringify({ code: this.code, t: Date.now(), s: this.spel.s })); } catch {}
  }

  // ---------- stoppen en opnieuw beginnen ----------
  // Ook zonder telefoon van de spelleider moet je hier altijd uit kunnen komen.
  knoppenOpnieuw() {
    return [el('button', { class: 'knop', onclick: () => { this.stopEl?.remove(); this.spel.naarLobby(); } }, 'Nieuw potje, zelfde spelers'), el('button', { class: 'knop stil', onclick: () => { this.stopEl?.remove(); this.spel.leegmaken(); } }, 'Afsluiten en dorp leegmaken')];
  }
  vraagStop() {
    this.stopEl?.remove(); const lobby = this.st.fase.naam === 'lobby', dicht = () => this.stopEl.remove(), [weer, leeg] = this.knoppenOpnieuw();
    this.stopEl = el('div', { class: 'stopvraag', role: 'dialog', 'aria-modal': 'true', onclick: (e) => e.target === this.stopEl && dicht(), onkeydown: (e) => e.key === 'Escape' && dicht() }, el('div', {}, el('h2', {}, lobby ? 'Het dorp leegmaken?' : 'Dit potje stoppen?'), el('p', {}, lobby ? 'Alle spelers gaan weg. Daarna kan iedereen opnieuw meedoen.' : 'Het potje is dan voor iedereen voorbij.'), lobby ? null : weer, leeg, el('button', { class: 'knop stil', onclick: dicht }, lobby ? 'Terug' : 'Verder spelen')));
    this.wortel.append(this.stopEl); this.stopEl.querySelector('.knop:last-child').focus();
  }

  // ---------- door de regie gebruikt ----------
  gezien(id) { this.spel.gezien(id); }
  leeg() { clearTimeout(this.tt); clearTimeout(this.lt); this.verteller.wis(); this.titelEl.classList.remove('aan'); this.onderEl.classList.remove('aan'); this.kaart(null); this.toestel(null); this.tel = null; }
  // Eén stap van het uitlegfilmpje: een korte kop, één of twee zinnen en soms een nagemaakte telefoon.
  uitleg(a, b, toestel) { this.titelEl.classList.toggle('lang', a.length > 30); this.titelEl.children[0].textContent = a; this.titelEl.children[1].textContent = ''; this.titelEl.classList.add('aan'); this.onderEl.classList.remove('aan');
    // Een lange uitleg komt in stukjes in beeld, gelijk met de verteller.
    const D = []; for (const z of b.split(/(?<=[.?!]) /)) { if (D.length && (D.at(-1) + ' ' + z).length < 95) D[D.length - 1] += ' ' + z; else D.push(z); } const heel = `${a}. ${b}`, sp = this.spreektijd(heel), van = sp ? tweedeVan(zinBij(heel)) : 0.9, duur = sp ? sp - van : b.split(' ').length * 0.34;
    clearTimeout(this.lt); const toon = (i) => { this.onderEl.textContent = D[i]; this.onderEl.classList.add('aan'); if (i + 1 < D.length) this.lt = setTimeout(() => toon(i + 1), (duur * D[i].length) / b.length * 1000 / (window.__snel || 1)); }; this.lt = setTimeout(() => toon(0), van * 1000 / (window.__snel || 1));
    clearTimeout(this.tt); this.toestel(toestel); this.zeg(`${a}. ${b}`); }
  toestel(soort) {
    this.toestelEl.classList.toggle('aan', !!soort); if (!soort) return; const L = this.st.spelers.slice(0, 6), kn = (t, x) => el('div', { class: `tk${x ? ' gekozen' : ''}` }, t), raster = (x) => el('div', { class: 'traster' }, L.map((p, i) => el('div', { class: i === x ? 'gekozen' : null }, pop(p), el('span', {}, p.naam))));
    if (soort.rol) { const R = ROLES[soort.rol]; this.toestelEl.replaceChildren(el('img', { class: 'groot', src: `img/rol-${soort.rol}.webp`, alt: '' }), el('b', {}, R.naam), el('span', {}, R.kant === 'wolven' ? 'Wint met de wolven' : 'Wint met het dorp'), el('span', { class: soort.mee ? 'mee' : 'niet' }, soort.mee ? 'Doet mee in dit potje' : 'Doet nu niet mee')); return; }
    this.toestelEl.replaceChildren(...({
      rol: () => [el('b', {}, 'Dit ben jij'), el('img', { class: 'groot', src: 'img/rol-sterrenkijker.webp', alt: '' }), el('span', {}, 'Bijvoorbeeld: Sterrenkijker')],
      nacht: () => [el('b', {}, 'Wat doe je vannacht?'), kn('Blijf slapen'), kn('Verstop je'), kn('Ga naar een ander', true), kn('Klaar')],
      zag: () => [el('b', {}, 'Wat deed jij vannacht?'), el('div', { class: 'tmaan' }), el('span', {}, 'Houd vast en kijk')],
      stem: () => [el('b', {}, 'Wie moet weg?'), raster(1)],
    })[soort]());
  }
  titel(a, b = '', duur = 4) { this.titelEl.classList.toggle('lang', a.length > 30); this.titelEl.children[0].textContent = a; this.titelEl.children[1].textContent = b; this.titelEl.classList.add('wacht', 'aan'); this.later(`${a}. ${b}`, () => this.titelEl.classList.remove('wacht')); clearTimeout(this.tt); if (duur && b) duur += 1.5; if (duur) this.tt = setTimeout(() => this.titelEl.classList.remove('aan'), duur * 1000); this.zeg(`${a}. ${b}`); }
  // De tweede regel komt pas in beeld als de verteller daar is.
  later(t, doe) { clearTimeout(this.lt); this.lt = setTimeout(doe, (this.spreektijd(t) ? tweedeVan(zinBij(t)) : 0.9) * 1000 / (window.__snel || 1)); }
  // Praat de verteller nog? Dan wacht het volgende beeld even.
  get praat() { return this.verteller.bezig || this.verteller.rij.length > 0; }
  onder(t) { clearTimeout(this.lt); this.onderEl.textContent = t; this.onderEl.classList.add('aan'); this.zeg(t); }
  zeg(t) { if (this.st?.opties.voorlezen && this.geluid.aan) this.verteller.zeg(t); }
  // Hoe lang de verteller over een stap van het filmpje doet. Zonder verteller 0.
  spreektijd(t) { return this.st?.opties.voorlezen && this.geluid.aan ? duurVan(zinBij(t)) : 0; }
  // Een kaart met een naam en één regel: waar iemand gevonden is, of welke rol diegene had.
  kaart(k) {
    if (!k) return this.kaartEl.classList.remove('aan');
    this.kaartEl.replaceChildren(el('i', { k: k.kleur }), el('h2', {}, k.naam), k.rol ? el('p', { class: 'wat' }, ROLES[k.rol].naam) : '', el('p', {}, k.tekst)); this.kaartEl.classList.add('aan'); this.titelEl.classList.remove('aan'); this.zeg(`${k.naam}. ${k.tekst}`);
  }
  tellers(t) { this.tel = t; }

  // ---------- lagen ----------
  lobby(st) {
    const aan = st.fase.naam === 'lobby'; this.lobbyEl.classList.toggle('aan', aan); if (!aan) return; const n = st.spelers.length, S = st.samenstelling, k = JSON.stringify([n, S, st.leider, st.opties.testen]); if (k === this.lk) return; this.lk = k;
    const rol = [`${S.wolven} ${S.wolven === 1 ? 'weerwolf' : 'weerwolven'}`, ...S.bijzonder.map((r) => 'een ' + ROLES[r].naam.toLowerCase()), S.dorpelingen ? `${S.dorpelingen} ${S.dorpelingen === 1 ? 'dorpeling' : 'dorpelingen'}` : null].filter(Boolean), qr = el('div', { class: 'qr' }); if (this.qr) { const d = el('div'); d.innerHTML = this.qr; qr.append(d.firstChild, el('div', {}, el('div', { class: 'code' }, this.code), el('div', { class: 'url' }, 'Scan, of typ deze code op ' + this.adres))); }
    this.lobbyEl.replaceChildren(el('div', { class: 'links' }, el('h1', {}, el('small', {}, 'De Wolven van'), 'Huilenbeek'), this.qr ? qr : null, el('div', { class: 'wie' }, n === 0 ? 'Het dorp is nog leeg. Wie komt er wonen?' : n < 4 ? el('span', {}, el('b', {}, `${n} ${n === 1 ? 'bewoner' : 'bewoners'}`), `, er ${4 - n === 1 ? 'moet er nog 1' : `moeten er nog ${4 - n}`} bij.`) : el('span', {}, el('b', {}, `${n} bewoners`), `, met onder hen ${rol.slice(0, -1).join(', ')} en ${rol[rol.length - 1]}.`)), st.opties.testen ? el('div', { class: 'wie' }, el('span', {}, el('b', {}, 'Testpotje.'), ' De spelleider kan rollen kiezen.')) : null));
  }
  eind(st) {
    const aan = st.fase.naam === 'einde', blad = (aan && st.fase.data.blad) ?? null; if (blad !== this.bl) {
      this.bl = blad; const v = blad && blad !== 'stem' ? st.verslag.find((x) => x.ronde === blad) : null; this.nachtV = v; this.plaatOp = null; this.eindEl.classList.toggle('stil', !!v);
      this.verslagEl.classList.toggle('aan', !!blad); this.verslagEl.classList.toggle('dorpbeeld', !!v); this.verslagEl.replaceChildren(...(blad ? [verslag(st, blad, (x) => this.spel.zetBlad(x), true)] : [])); this.regie.verslag(v ? new Set(st.spelers.filter((p) => v.doen[p.id] && !v.doen[p.id].geest).map((p) => plekVan(v, p.id))) : null, v?.raaf);
    }
    if (aan === this.ea) return; this.ea = aan; this.eindEl.classList.remove('aan'); if (!aan) return; const d = st.fase.data;
    this.eindEl.replaceChildren(el('h1', {}, KANT[d.kant]), el('div', {}, el('div', { class: 'rij', style: `--n:${st.spelers.length}` }, st.spelers.map((p) => el('div', { class: d.winnaars.includes(p.id) ? null : 'uit', k: p.kleur }, el('div', { class: 'pf' }, el('img', { src: `img/rol-${p.rol}.webp`, alt: '' })), el('b', {}, p.naam), el('span', {}, ROLES[p.rol].naam)))), el('div', { class: 'weer' }, el('button', { class: 'knop', onclick: () => this.spel.zetBlad(st.verslag[0]?.ronde ?? 'stem') }, 'Bekijk nachten, stemmen en prijzen'), el('button', { class: 'knop stil', onclick: () => { const t = this.log.nu1(); if (t) deel(t, bestandsnaam(this.log.l.begin), false); } }, 'Bewaar dit potje'), this.knoppenOpnieuw().map((k) => (k.classList.add('stil'), k)))));
    this.zeg(KANT[d.kant]); setTimeout(() => this.ea && this.eindEl.classList.add('aan'), 1800);
  }
  // Zet de tekstjes van een nacht bij de huizen: de achterste rij erboven, de voorste rij eronder, zonder overlap.
  zetPlaat() {
    const W = this.wereld, laag = this.verslagEl.querySelector('.plaatlaag'); if (!this.nachtV || !laag) return; const sl = [W.w, W.h, document.fonts?.status, ...W.cam.position.toArray().map((q) => q.toFixed(1))].join(); if (sl === this.plaatOp) return; this.plaatOp = sl;
    const in3 = (g, x, y, z) => W.naarScherm(V.set(x, y, z).applyMatrix4(g.matrixWorld)), R = laag.getBoundingClientRect(), toren = (y, z) => W.naarScherm(V.set(TOREN.x, hoogte(TOREN.x, TOREN.z) + y, TOREN.z + z)), B = [], rand = W.w * 0.008;
    const boven = this.verslagEl.querySelector('header').getBoundingClientRect().bottom - R.top + W.h * 0.012, onder = this.verslagEl.querySelector('footer').getBoundingClientRect().top - R.top - W.h * 0.012;
    for (const e of laag.querySelectorAll('.bij')) {
      const id = e.dataset.plek, p = this.st.spelers.find((q) => q.id === id), q = W.poppen.get(id); let a, op = false;
      if (q) { op = p.plek > 7; a = op ? in3(q.huis.groep, 0, q.huis.hoog + 0.9, 0) : in3(q.huis.groep, 0, 0.2, q.huis.front + 0.6); if (op) a.y -= W.h * 0.04; } else a = id === 'toren' ? toren(0.3, 3.5) : W.naarScherm(V.set(0, 0, 2.6));
      B.push({ e, a, op, kl: e.style.getPropertyValue('--k') });
    }
    // Onder welk punt staat er geen huis meer in de weg? Zo blijven alle deuren zichtbaar.
    const huizen = [...W.poppen.values()].map((q) => [in3(q.huis.groep, -1.9, 0, q.huis.front), in3(q.huis.groep, 1.9, 0, q.huis.front)]), vrij = (b) => huizen.reduce((y, [l, h]) => (h.x > b.x && l.x < b.x + b.w ? Math.max(y, l.y, h.y) : y), b.a.y);
    for (const b of B) b.e.classList.toggle('lang', b.op && b.e.children.length > 4);
    for (const op of [true, false]) {
      const L = B.filter((b) => b.op === op).sort((x, y) => x.a.x - y.a.x), g = W.w * 0.006;
      if (L.length) for (let m = 1.15; m > 0.5; m -= 0.03) {
        let past = true; for (const b of L) { b.e.style.setProperty('--m', m.toFixed(2)); b.w = b.e.offsetWidth; b.h = b.e.offsetHeight; }
        if (L.reduce((s, b) => s + b.w + g, 0) > W.w - rand * 2) { past = false; continue; }
        // Naar rechts schuiven en naar links schuiven, en daar het midden van: zo blijft elk tekstje dicht bij zijn huis.
        let x = rand; for (const b of L) { b.l = Math.max(x, b.a.x - b.w / 2); x = b.l + b.w + g; } x = W.w - rand; for (const b of [...L].reverse()) { b.r = Math.min(x - b.w, b.a.x - b.w / 2); x = b.r - g; } x = rand; for (const b of L) { b.x = Math.max(x, (b.l + b.r) / 2); x = b.x + b.w + g; } let over = x - g - (W.w - rand); for (const b of [...L].reverse()) { if (over <= 0) break; b.x -= over; const v = L[L.indexOf(b) - 1]; over = v ? v.x + v.w + g - b.x : 0; }
        for (const b of L) { b.y = op ? b.a.y - b.h - W.h * 0.012 : Math.min((b.vrij = vrij(b)) + W.h * 0.018, onder - b.h); if (op ? b.y < boven : b.y < b.vrij - W.h * 0.012) past = false; if (op) b.y = Math.max(b.y, boven); }
        if (past) break;
      }
    }
    for (const b of B) b.e.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`;
    laag.querySelector('svg').innerHTML = B.map((b) => `<line x1="${b.a.x}" y1="${b.a.y}" x2="${klem(b.a.x, b.x + 14, b.x + b.w - 14)}" y2="${b.op ? b.y + b.h : b.y}" stroke="${b.kl}"/>`).join('');
    const mid = (e, q) => { if (e) e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-50%)`; }, s = laag.querySelector('.opslot'), h = s && W.poppen.get(s.dataset.slot)?.huis;
    const tp = toren(8.6, 0), tb = laag.querySelector('.torenbord'), bw = tb.offsetWidth / 2, bh = tb.offsetHeight / 2; for (const b of [...B].sort((x, y) => x.y - y.y)) if (tp.x + bw > b.x && tp.x - bw < b.x + b.w && tp.y + bh > b.y && tp.y - bh < b.y + b.h) tp.y = b.y + b.h + bh + W.h * 0.01; mid(tb, tp); if (h) mid(s, in3(h.deur, 0.5, 1.0, 0.2));
  }
  zetLabels() {
    const st = this.st, W = this.wereld, f = st.fase.naam, wijze = f === 'lobby' || this.nachtV ? 'huis' : ['uitleg', 'gereed', 'rollen', 'verkiezing', 'koppel', 'hart', 'opvolger', 'gekozen', 'brief', 'dag', 'stem', 'uitslag', 'ochtend'].includes(f) ? 'pop' : null, gebruikt = new Set(), vast = [], dichtbij = (d) => Math.max(0.8, Math.min(1.4, 25 / d));
    for (const p of st.spelers) {
      const q = W.poppen.get(p.id); let v = null; if (!q || !wijze || (q.anoniem && f === 'uitleg') || (f === 'uitslag' && W.cam.position.z > 33)) continue; if (wijze === 'huis' && q.huis.groei > 0.6) v = V.copy(q.huis.groep.position).setY(q.huis.groep.position.y + q.huis.hoog + 0.9); if (wijze === 'pop' && q.pop.g.visible) v = V.copy(q.pop.g.position).setY(q.pop.g.position.y + (this.tel ? -0.12 : 2.95)); if (!v) continue;
      const s = W.naarScherm(v); if (s.z > 1 || s.x < (f === 'lobby' ? W.w * 0.35 : -50) || s.x > W.w + 50) continue; gebruikt.add(p.id); let e = this.lm?.get(p.id); if (!e) { (this.lm ||= new Map()).set(p.id, (e = el('div', { class: 'label', k: p.kleur }, el('i'), el('span'), el('em')))); this.labels.append(e); }
      if (e.children[1].textContent !== p.naam) e.children[1].textContent = p.naam; if (e.kl !== p.kleur) e.style.setProperty('--k', (e.kl = p.kleur)); const n = this.tel?.[p.id]; const nt = n ? String(n) : ''; if (e.children[2].textContent !== nt) e.children[2].textContent = nt; e.children[2].style.display = n ? '' : 'none'; e.classList.toggle('telt', !!n); e.classList.toggle('burg', st.burgemeester === p.id && (f !== 'gekozen' || q.pop.keten.visible)); e.classList.toggle('klaar', ['rollen', 'verkiezing', 'koppel', 'dag', 'stem'].includes(f) && st.klaar.includes(p.id));
      const sc = dichtbij(s.d), br = (e.b && e.bn === e.textContent ? e.b : ((e.bn = e.textContent), (e.b = e.offsetWidth))) * sc + 6, ho = e.offsetHeight * sc + 4; let hy = s.y + (this.tel ? ho : 0);
      for (let r = 0; r < 14; r++) { const bots = vast.find((o) => Math.abs(o.x - s.x) < (o.b + br) / 2 && Math.abs(o.y - hy) < ho); if (!bots) break; hy = this.tel ? bots.y + ho + 1 : bots.y - ho - 1; } vast.push({ x: s.x, y: hy, b: br }); e.hy = e.hy == null || Math.abs(e.hy - hy) > 200 ? hy : e.hy + (hy - e.hy) * 0.2; s.y = e.hy;
      e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-100%) scale(${dichtbij(s.d).toFixed(3)})`; e.style.zIndex = Math.round(1000 - s.d * 5); e.style.opacity = W.scherm.dicht > 0.3 || (f === 'gekozen' && this.titelEl.classList.contains('aan') && s.y < W.h * 0.27) || (this.kaartEl.classList.contains('aan') && s.x > W.w * 0.6) ? 0 : 1;
    }
    this.lm?.forEach((e, id) => { if (!gebruikt.has(id)) { e.style.opacity = 0; if (!st.spelers.some((p) => p.id === id)) { e.remove(); this.lm.delete(id); } } });
  }
  zetKlok() {
    const e = this.st.fase.eind; if (!e) return; const s = Math.max(0, Math.ceil((e - this.spel.now()) / 1000)), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (t === this.kt) return; this.kt = t; this.klokEl.children[0].textContent = t; this.klokEl.classList.toggle('haast', s <= 10); if (!this.klokEl.classList.contains('aan')) return;
    // Nog tien seconden: één zacht signaal en een tekst. De laatste drie seconden tellen af met een piep.
    if (s === 10) { this.geluid.piep(523, 0.2, 0.16); setTimeout(() => this.geluid.piep(659, 0.3, 0.16), 190); this.tienEl.classList.add('aan'); setTimeout(() => this.tienEl.classList.remove('aan'), 3500); } if (s > 0 && s <= 3) this.geluid.piep(s === 1 ? 1175 : 880, s === 1 ? 0.3 : 0.13);
  }
  verbinding(n) { this.verbEl.textContent = n ? '' : 'Geen verbinding met internet. Telefoons kunnen nu niet meedoen.'; }
  bots() { const s = this.spel, f = s.s.fase; for (const p of s.s.spelers) { if (!p.bot || f.klaar?.[p.id]) continue; const w = (f.naam === 'dag' ? 9 + Math.random() * 25 : 2 + Math.random() * 7) * this.botTempo; this.bt ||= {}; const k = p.id + f.id; this.bt[k] ??= Date.now() + w * 1000; if (Date.now() < this.bt[k]) continue; const z = botZet(s, p.id); if (z) { s.invoer(p.id, z); return; } } }
}
export { Spel };
