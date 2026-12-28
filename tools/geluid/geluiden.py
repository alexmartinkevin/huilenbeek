# Alle losse geluiden en achtergronden van Huilenbeek.
#   SAMPLES=/pad python3 tools/geluid/geluiden.py [naam ...]   schrijft naar geluid/
# Het gehuil is een echte opname (U.S. Fish and Wildlife Service, publiek domein). De rest is hier zelf gemaakt.
import sys
import numpy as np
from scipy.signal import resample
from klank import *
from muziek import GM, UIT

R = np.random.default_rng(11)
T = lambda d: np.arange(int(d * SR)) / SR
leeg = lambda d: np.zeros((int(d * SR), 2))


def zet(uit, x, t, v=1.0, p=0.0):
    if x.ndim == 1: x = np.repeat(x[:, None], 2, 1)
    s = int(t * SR); e = min(len(uit), s + len(x))
    if e > s: uit[s:e] += pan(x, p)[:e - s] * v
    return uit


def env(n, a, los, vorm=2.0):
    e = np.ones(n); a, r = max(1, int(a * SR)), max(1, int(los * SR))
    a, r = min(a, n), min(r, n)
    e[:a] *= np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r) ** vorm
    return e


def ruis(d, lo, hi, zaad=None): return filt(np.random.default_rng(zaad if zaad is not None else R.integers(1e9)).normal(size=int(d * SR)), 'bandpass', [lo, hi])


def golf(x, n=5, laag=0.0, zaad=0):  # langzame, onregelmatige beweging tussen laag en 1
    r = np.random.default_rng(zaad); k = r.uniform(laag, 1, n); k = np.append(k, k[0])
    u = np.linspace(0, n, x); i = np.minimum(u.astype(int), n - 1); f = u - i; f = f * f * (3 - 2 * f)
    return k[i] * (1 - f) + k[i + 1] * f


def af(naam, x, piek=.8, galm_=None, mix=.35, licht=1.0, q='5', mono=False, fade=.03):
    if galm_:
        x = np.concatenate([x, leeg(galm_ * .8)]); x = x * (1 - mix * .5) + nat(x, galm_, licht) * mix
    x = filt(x, 'highpass', 30); x = x / np.abs(x).max() * piek
    r = int(.4 * SR if galm_ else fade * SR); x[-r:] *= np.linspace(1, 0, r)[:, None]
    bewaar(naam, x, UIT, q, mono); print(naam, round(len(x) / SR, 2))


def lus(naam, x, rand=2.0, doel=-30, q='6'):  # naadloze achtergrond: begin en einde vloeien in elkaar over
    n = int(rand * SR); k = np.linspace(0, np.pi / 2, n)[:, None]
    y = x[:-n].copy(); y[:n] = y[:n] * np.sin(k) + x[-n:] * np.cos(k)
    y = warm(y, doel); r = int(.5 * SR); bewaar(naam, np.concatenate([y[-r:], y, y[:r]]), UIT, q); print(naam, round(len(y) / SR, 4))


def gm(ins, noten, d): return speel_gm(GM.get(ins, ins) if isinstance(ins, str) else ins, noten, int(d * SR))
def rij(t, s, stap, duur, v): return [(t + i * stap, duur, nr(n), v) for i, n in enumerate(s.split()) if n != '.']


# ---------- wolven ----------
def wolfopname():
    x, sr = sf.read(f'{S}/wolf.ogg', always_2d=True); x = resample_poly(x, 147, 160)
    x = filt(filt(x, 'highpass', 230, 4), 'lowpass', 5200, 3)
    return x / np.abs(x).max()
def huil_kern(f0, d, zaad):  # één wolf dichtbij: glijdende keel met boventonen, trilling en adem
    r = np.random.default_rng(zaad); t = T(d); u = t / d
    f = f0 * np.interp(u, [0, .1, .2, .5, .72, .9, 1], [.62, .84, 1.0, 1.04, .985, .86, .66]) * (1 + .006 * np.sin(2 * np.pi * (4.6 * t + .8 * t * u)) * np.clip(u * 3 - .5, 0, 1)) * (1 + .004 * golf(len(t), 24, -1, zaad))
    ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(a * np.sin(k * ph + r.uniform(0, 6)) * (1 + .25 * golf(len(t), 9, -1, zaad + k)) for k, a in enumerate([1, .42, .2, .07, .035, .015], 1))
    y += ruis(d, 500, 2600, zaad) * .05 * np.clip(np.sin(np.pi * u), 0, 1)
    return y * np.interp(u, [0, .08, .2, .6, .85, 1], [0, .45, 1, .95, .5, 0])
def huil():
    w = wolfopname()
    for i, (a, d, sn) in enumerate([(2.6, 6.2, 1.0), (13.4, 6.4, .94), (20.0, 6.6, 1.05)], 1):
        x = w[int(a * SR):int((a + d * sn) * SR)]; x = resample(x, int(d * SR)); x = x * env(len(x), .5, 2.2)[:, None]
        k = leeg(d); zet(k, huil_kern([392, 349, 415][i - 1], 4.4, i), .15, .3, -.15); zet(k, huil_kern([294, 440, 311][i - 1], 3.6, i + 9), 1.7, .1, .55)
        af(f'huil{i}', x * .75 + k, .85, 4.6, .55, .7)
def grom_kern(d, f0=47, zaad=1):
    t = T(d); r = np.random.default_rng(zaad); f = f0 * (1 + .14 * golf(len(t), int(d * 7) + 2, -1, zaad)); ph = np.cumsum(f) / SR
    puls = (1 - (ph % 1)) ** 7 * (1 + .5 * r.normal(size=len(t))) + r.normal(size=len(t)) * .12
    y = sum(filt(puls, 'bandpass', [c / 1.25, c * 1.25]) * g for c, g in ((170, 1.5), (420, 1), (930, .55), (2100, .28)))
    return y * (.55 + .45 * golf(len(t), int(d * 11) + 2, 0, zaad + 5)) * env(len(t), .35, .7)
def grom():
    x = leeg(3.6); zet(x, grom_kern(2.6, 44, 3), 0, 1, -.3); zet(x, grom_kern(2.1, 58, 8), .9, .7, .5); zet(x, grom_kern(1.6, 38, 21), 1.7, .8, 0); af('grom', x, .75, 1.6, .25)
def gedaante():  # mantel valt, botten kraken, lucht stroomt weg, en dan een grauw
    x = leeg(4.4); d = 2.0; t = T(d)
    zet(x, ruis(d, 200, 1600, 4) * (t / d) ** 2.2, 0, .5, -.2); zet(x, ruis(1.2, 90, 500, 5) * env(int(1.2 * SR), .01, 1.1), 1.95, 1.3)
    for i in range(13): zet(x, kraakje(R.uniform(500, 1900)), .5 + i * .115 + R.uniform(0, .05), R.uniform(.25, .7), R.uniform(-.6, .6))
    zet(x, np.sin(2 * np.pi * np.cumsum(np.interp(T(1.6) / 1.6, [0, 1], [82, 34])) / SR) * env(int(1.6 * SR), .01, 1.5), 1.95, .9); zet(x, grom_kern(2.2, 50, 33), 2.05, .85, .1); af('gedaante', x, .85, 2.4, .35)


# ---------- hout, steen, ijzer ----------
def kraakje(f, d=.09):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 1.73 * t) + .8 * R.normal(size=n) * np.exp(-t * 160)) * np.exp(-t * 60)
def bons(f=70, d=.4, hard=1.0):
    t = T(d); return np.sin(2 * np.pi * f * (t + .02 * (1 - np.exp(-t * 40)))) * np.exp(-t * 14) * hard + filt(R.normal(size=len(t)), 'lowpass', 900) * np.exp(-t * 45) * .9
def stap(hard=1.0, steen=True):
    n = int(.22 * SR); t = np.arange(n) / SR; y = filt(R.normal(size=n), 'lowpass', 420) * np.exp(-t * 60) * 1.6
    k = R.normal(size=n) * (R.random(n) < .05) * np.exp(-((t - .06) / .05) ** 2) * 2.2; y += filt(k, 'bandpass', [900, 5200] if steen else [1500, 7000]) * 1.3
    return (y + .5 * kraakje(R.uniform(180, 260), .22)[:n]) * hard
def piep(d, f0, f1, zaad=2):  # scharnier: schuren met resonantie
    t = T(d); r = np.random.default_rng(zaad); f = np.interp(t / d, [0, .4, 1], [f0, f1, f0 * 1.1]) * (1 + .05 * golf(len(t), 14, -1, zaad)); ph = np.cumsum(f) / SR
    z = (ph % 1) ** 3 - .25; y = sum(filt(z, 'bandpass', [c / 1.06, c * 1.06]) * g for c, g in ((640, 1), (1130, .9), (1870, .7), (2900, .35)))
    return y * (.3 + .7 * golf(len(t), 9, 0, zaad + 1)) * env(len(t), .1, .25)
def deur():
    x = leeg(2.4); zet(x, kraakje(900, .06), .05, .6, .1); zet(x, piep(1.35, 38, 74), .15, .9, .1); zet(x, bons(88, .4), 1.55, .8); zet(x, kraakje(1300, .05), 1.6, .4); af('deur', x, .6, 1.5, .3, mono=False)
def slot():  # sleutel erin, twee slagen, en de grendel valt
    x = leeg(2.6); metaal = lambda f, d=.25: sum(np.sin(2 * np.pi * f * k * T(d)) * np.exp(-T(d) * (26 + 9 * i)) for i, k in enumerate((1, 2.41, 3.9, 5.43))) * .5
    for i in range(5): zet(x, metaal(R.uniform(2300, 4200), .08), i * .055, .18, .2)
    for a in (.55, 1.05):
        for i in range(6): zet(x, kraakje(R.uniform(1500, 2600), .03), a + i * .04, .3, .1)
        zet(x, metaal(780), a + .27, .6); zet(x, bons(140, .2), a + .27, .5)
    zet(x, metaal(310, .8), 1.62, .9); zet(x, bons(66, .5), 1.62, 1.1); zet(x, metaal(1220, .5), 1.63, .35, -.2); af('slot', x, .75, 2.0, .35)
def stappen():
    x = leeg(9.8); [zet(x, stap(R.uniform(.7, 1)), i * .37 + R.uniform(-.015, .015), 1, -.3 + .025 * i) for i in range(26)]; af('stappen', x, .5, 1.4, .2)
def sluipen():
    x = leeg(7.4)
    for i in range(9): zet(x, stap(R.uniform(.5, .8)), i * .74 + (0 if i % 2 else .06), 1, -.5 + i * .1); zet(x, stap(R.uniform(.25, .5)), i * .69 + .3, 1, .6 - i * .08)
    af('sluipen', x, .4, 2.2, .35)
def poten():  # een roedel die voorbij rent
    x = leeg(3.4)
    for w in range(4):
        for i in range(12): zet(x, bons(R.uniform(80, 130), .12, R.uniform(.5, 1)) , w * .07 + i * .24 + (i % 2) * .08 + R.uniform(0, .02), np.sin(np.pi * min(1, (i + 1) / 13)), -.7 + i * .12)
    zet(x, ruis(3, 300, 1500, 8) * np.sin(np.pi * T(3) / 3) ** 2, .1, .12); zet(x, grom_kern(1.6, 52, 41), .9, .3); af('poten', x, .7, 1.5, .2)
def kraak():
    x = leeg(2.2); zet(x, bons(58, .6), 0, 1.4); zet(x, ruis(.5, 200, 3000, 3) * np.exp(-T(.5) * 9), 0, .7)
    for i in range(24): zet(x, kraakje(R.uniform(350, 2400), R.uniform(.05, .15)), abs(R.normal(0, .32)), R.uniform(.3, 1), R.uniform(-.7, .7))
    for i in range(9): zet(x, bons(R.uniform(120, 260), .12), .5 + i * .13 + R.uniform(0, .06), .35 * (1 - i / 10), R.uniform(-.6, .6))
    af('kraak', x, .8, 1.6, .25)


# ---------- klokken en slagwerk ----------
def bel(f, d, v=1.0):
    t = T(d); y = sum(a * np.sin(2 * np.pi * f * k * (t + 0) + i) * np.exp(-t * q / d * 5) * (1 + .12 * np.sin(2 * np.pi * (.7 + .3 * i) * t)) for i, (k, a, q) in enumerate(((.5, .55, .55), (1, .8, .8), (1.19, .62, .9), (1.5, .3, 1.2), (2.0, .7, 1.4), (2.52, .25, 2), (2.67, .22, 2.2), (3.01, .3, 2.6), (4.17, .2, 4), (5.43, .14, 6))))
    return (y + filt(R.normal(size=len(t)), 'bandpass', [1500, 6000]) * np.exp(-t * 60) * .5) * v * np.minimum(1, t * 900)
def klok():
    x = leeg(8.5); [zet(x, bel(196, 5.5), i * 2.05, 1 - i * .12, .15) for i in range(3)]; af('klok', x, .6, 4.2, .4, .8)
def gong():
    x = leeg(6); zet(x, bel(98, 6), 0, 1); zet(x, speel_trom([(0, 1, 36, .9)], int(4 * SR)), 0, 2.2); t = T(5); zet(x, ruis(5, 400, 5000, 6) * (t / .7) ** 1.5 * np.exp(-t / .55), .02, .25); af('gong', x, .8, 4, .4)
def trom():
    n = 34; x = speel_trom([(0 + i * .055, .1, 36, .25 + .6 * i / n) for i in range(n)], int(4 * SR)); x += gm('taiko', [(i * .055, .1, 48, .3 + .6 * i / n) for i in range(n)], 4); af('trom', x, .75, 2.0, .25)
def omslag():  # het masker valt
    x = leeg(4.6); t = T(1.0); zet(x, ruis(1.0, 300, 7000, 9) * (t) ** 3, 0, .7); y = speel_trom([(1.0, 1, 36, .95), (1.02, 1, 36, .95)], int(4.6 * SR)); x += y * 2.5
    x += speel_opname('tuba', [(1.0, 2.2, 26, .9), (1.0, 2.2, 33, .8)], len(x)) * 2.2 + speel_opname('trombone', [(1.0, 2.0, 50, .95), (1.0, 2.0, 51, .95), (1.0, 2, 56, .9)], len(x)) * 1.6 + gm('tril', [(1.0, 2.4, n, .9) for n in (62, 63, 68, 74, 75)], 4.6) * 1.5; zet(x, grom_kern(2.2, 46, 17), 1.2, 1.0); af('omslag', x, .9, 3, .35)


# ---------- dieren ----------
def uiltje(f=760, zaad=1):
    def hoe(d, a, tril_=0.0):
        t = T(d); u = t / d; g = f * (.93 + .1 * np.sin(np.pi * np.clip(u, 0, 1)) - .05 * u); y = np.sin(2 * np.pi * np.cumsum(g) / SR) + .08 * np.sin(4 * np.pi * np.cumsum(g) / SR)
        return (y * (1 - tril_ * (.5 + .5 * np.sin(2 * np.pi * 13 * t))) + ruis(d, f * .8, f * 1.4, zaad) * .06) * env(len(t), .07, d * .5) * a
    x = leeg(5.6); zet(x, hoe(.75, .8), 0); zet(x, hoe(.16, .4), 2.4); zet(x, hoe(1.5, 1, .55), 2.75); return x
def uil(): af('uil', uiltje(), .4, 4.0, .6, .6)
def kras(d, f, zaad):
    t = T(d); r = np.random.default_rng(zaad); u = t / d; ph = np.cumsum(f * (1 + .1 * np.sin(np.pi * u) - .12 * u) * (1 + .03 * r.normal(size=len(t)))) / SR; z = ((ph % 1) - .5) * (1 + .5 * np.sin(2 * np.pi * 62 * t)) + r.normal(size=len(t)) * .25
    return sum(filt(z, 'bandpass', [c / 1.18, c * 1.18]) * g for c, g in ((1150, 1), (1750, 1.1), (2900, .6), (4300, .25))) * env(len(t), .025, .12)
def kraai():
    x = leeg(3.4); [zet(x, kras(.34, f, i), a, v, p) for i, (a, f, v, p) in enumerate(((.55, 520, 1, -.2), (1.0, 500, .95, -.2), (1.48, 480, .8, -.2), (2.1, 590, .35, .6), (2.45, 575, .3, .6)))]; af('kraai', x, .5, 3, .35)
def ochtend():  # de zon komt op: een zacht klokkenspel dat omhoog loopt, met een paar vogels die wakker worden
    x = leeg(5.2); b = leeg(5.2)
    for i, (n, v) in enumerate((('D4', .7), ('A4', .6), ('D5', .7), ('F#5', .6), ('A5', .75), ('D6', .5))):
        t = T(3.2); f = 440 * 2 ** ((nr(n) - 69) / 12)
        y = sum(g * np.sin(2 * np.pi * f * h * t) * np.exp(-t * k) for h, g, k in ((1, 1, 1.5), (2, .3, 2.6), (3.01, .12, 4.5), (4.2, .05, 8)))
        zet(x, y * np.minimum(1, t / .012), .15 + i * .3, v * .5, -.4 + i * .16)
    t = T(4.8); zet(x, (np.sin(2 * np.pi * 146.8 * t) + .6 * np.sin(2 * np.pi * 220 * t)) * np.sin(np.pi * t / 4.8) ** 1.5, 0, .22)
    # Elke vogel fluit een kort wijsje: glijdende, ronde toontjes.
    for a, f, p, v, w in ((.9, 2700, -.6, .8, '0 3 -1 4'), (2.1, 3300, .6, .6, '2 2 5'), (2.9, 2500, -.3, .7, '4 0 3 -2 2'), (3.9, 3500, .7, .4, '1 4 1')):
        for i, h in enumerate(map(int, w.split())):
            m = T(.13 + .05 * (i % 2)); u = m / m[-1]; g = f * 2 ** (h / 12) * (1 + .07 * np.sin(np.pi * u)); zet(b, np.sin(2 * np.pi * np.cumsum(g) / SR) * np.sin(np.pi * u) ** 1.3, a + i * .19, v * .2, p)
    x += b * .6 + nat(b, 2.2) * .5; af('ochtend', x, .5, 3.0, .4)
def schot():  # de pees van een kruisboog, de pijl door de lucht en een doffe klap in hout
    x = leeg(2.2); t = T(.5); f = 150 * (1 + .6 * np.exp(-t * 40)); ph = 2 * np.pi * np.cumsum(f) / SR
    zet(x, (np.sin(ph) + .6 * np.sin(2.02 * ph) + .35 * np.sin(3.05 * ph)) * np.exp(-t * 13), .02, .9); zet(x, ruis(.05, 900, 6000, 4) * env(int(.05 * SR), .001, .04), .015, .9)
    zet(x, ruis(.24, 1800, 7000, 5) * env(int(.24 * SR), .08, .1), .07, .35, .2); zet(x, np.sin(2 * np.pi * 95 * T(.3)) * np.exp(-T(.3) * 22) + ruis(.3, 200, 1400, 6) * np.exp(-T(.3) * 30), .32, 1.1, .3)
    t = T(.7); zet(x, np.sin(2 * np.pi * 62 * t + 3 * np.sin(2 * np.pi * 21 * t)) * np.exp(-t * 7), .34, .3, .3); af('schot', x, .6, 1.8, .3)


# ---------- toverij en stemming ----------
def borrel():
    x = leeg(9.5)
    for i in range(120):
        d = R.uniform(.05, .13); t = T(d); f = R.uniform(170, 520); zet(x, np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * t / d)) / SR) * np.exp(-t * 22) * np.minimum(1, t * 400), R.uniform(0, 9.2), R.uniform(.2, .8), R.uniform(-.4, .4))
    t = T(9.4); zet(x, ruis(9.4, 90, 380, 3) * (.6 + .4 * golf(len(t), 20, 0, 3)), 0, .35); zet(x, vuurtje(9.4), 0, .4); af('borrel', x, .5, 1.6, .25)
def plop():
    x = leeg(2.6); t = T(.2); zet(x, np.sin(2 * np.pi * np.cumsum(240 + 2600 * t) / SR) * np.exp(-t * 16), 0, .9); zet(x, ruis(1.8, 1500, 9000, 2) * np.exp(-T(1.8) * 3.2), .05, .25); x += gm('celesta', [(.06 + i * .07, 1.2, n, .5) for i, n in enumerate((76, 83, 88, 95))], 2.6) * 1.2; af('plop', x, .55, 2.6, .4)
def sterren():
    d = 9.5; x = gm('celesta', rij(3.2, 'A5 E6 C6 B5 G6 E6 A6 C7 B6 E7 A6 E7', .36, 2, .5), d) + gm('harp', rij(1.0, 'A3 E4 A4 B4 C5 E5 G5 B5', .16, 2.5, .5), d) * .9 + gm('glas', [(0.6, 7.5, n, .4) for n in (57, 64, 71, 76)], d) * .5 + gm('oeh', [(3.0, 5, n, .4) for n in (69, 72, 76)], d) * .4
    zet(x, piep(1.8, 22, 31, 5), .6, .12, .3); zet(x, bons(48, .7), .9, .3); af('sterren', x, .5, 4.4, .55)
def lantaarn():
    x = leeg(9); [(zet(x, stap(.8), i * .62 + .2, .6, -.6 + i * .09), zet(x, piep(.22, 95, 120, i), i * .62 + .33, .1, -.6 + i * .09)) for i in range(14)]
    x += gm('harp', [(a, 2.6, nr(n), .5) for a, n in ((.5, 'D4'), (.75, 'A4'), (1, 'D5'), (2.9, 'F4'), (3.15, 'C5'), (3.4, 'F5'), (5.3, 'D4'), (5.55, 'A4'), (5.8, 'E5'), (6.05, 'F5'))], 9) * .8 + speel_opname('cello', [(.4, 3.6, 38, .4), (.4, 3.6, 45, .4), (4.4, 3.8, 38, .4), (4.4, 3.8, 48, .4)], int(9 * SR), .4, .8) * .5; af('lantaarn', x, .5, 2.8, .4)
def lied():  # het oude lied van de speelman
    m = 'A4:2 C5:1 E5:2 D5:1 C5:2 B4:1 A4:3 C5:2 E5:1 A5:2 G5:1 E5:3 F5:2 E5:1 D5:2 C5:1 B4:2 G#4:1 A4:4'.split(); a, N = .4, []
    for x in m: n, l = x.split(':'); N.append((a, float(l) * .27 * 1.02, nr(n), .75)); a += float(l) * .27
    d = a + 2; x = gm('viool1', N, d) * 1.2 + gm('fiddle', N, d) * .35 + speel_opname('viool', [(t, q, n - 12, .4) for t, q, n, v in N], int(d * SR), .12, .4) * .5
    for i, ak in enumerate('A3-E4-A4 A3-E4-C5 A3-E4-A4 E3-B3-G#4 A3-E4-C5 F3-C4-A4 G3-D4-B4 C4-E4-G4 D3-A3-F4 A3-E4-C5 E3-B3-G#4 A3-E4-A4'.split()):
        for j, n in enumerate(ak.split('-')): x += gm('harp', [(.4 + i * .81 + j * .27, 2, nr(n), .45)], d) * .8
    af('lied', x, .6, 3.4, .45)
def goed(): x = gm('harp', rij(0, 'G3 B3 D4 G4 B4 D5 G5', .075, 2, .7), 3) + gm('celesta', rij(.3, 'G5 B5 D6 G6', .1, 1.6, .5), 3) * .7 + speel_opname('hoorn', [(.35, 1.4, n, .7) for n in (55, 59, 62)], int(3 * SR), .1, .6) * .7; af('goed', x, .6, 2.8, .4)
def weg(): d = 4.6; x = speel_opname('cello', [(0, 1.3, 57, .6), (1.1, 1.3, 53, .6), (2.2, 2.0, 50, .7), (0, 4, 38, .5)], int(d * SR), .25, .8) + gm('klok', [(0, 3, 50, .5)], d) * .4 + gm('oeh', [(.4, 3.6, n, .4) for n in (57, 62, 65)], d) * .4; af('weg', x, .6, 3.6, .5)
def spook():
    d = 6; t = T(d); x = leeg(d); zet(x, ruis(d, 350, 1300, 4) * np.sin(np.pi * t / d) ** 2 * (.5 + .5 * golf(len(t), 9, 0, 6)), 0, .35)
    for f, a, p in ((392, .2, -.5), (466.2, .9, .5), (349.2, 1.8, 0)): u = T(3.8); zet(x, np.sin(2 * np.pi * np.cumsum(f * (1 + .06 * u / 3.8 + .008 * np.sin(2 * np.pi * 5 * u))) / SR) * np.sin(np.pi * u / 3.8) ** 1.5, a, .16, p)
    x += gm('koor', [(.3, 5, n, .4) for n in (55, 62, 63)], d) * .5; af('spook', x, .5, 5, .6)
def zucht():
    d = 2.4; u = T(d) / d; y = sum(filt(R.normal(size=len(u)), 'bandpass', [c / 1.15, c * 1.15]) * g for c, g in ((520, 1), (1150, .7), (2500, .35))) * np.interp(u, [0, .25, .45, 1], [0, .9, 1, 0]) ** 1.6; x = leeg(d); zet(x, y, 0, 1, -.1); zet(x, y[::-1] * .4, .3, 1, .4); af('zucht', x, .32, 3.4, .55)
def keus(): x = gm('celesta', [(0, 1, 79, .5), (.09, 1.2, 86, .5)], 1.4) + gm('harp', [(0, 1, 67, .5)], 1.4) * .6; zet(x, ruis(.7, 2500, 9000, 2) * np.sin(np.pi * T(.7) / .7) ** 2, 0, .05); af('keus', x, .35, 1.8, .4)
def erbij(): x = leeg(1.6); zet(x, bons(110, .3), 0, .7); zet(x, kraakje(500, .1), .02, .4); x += gm('hakkebord', rij(.05, 'D5 A5 D6', .08, 1, .6), 1.6) * .8; af('erbij', x, .5, 1.6, .3)
def tik(): x = leeg(.25); zet(x, kraakje(1500, .06), 0, 1); zet(x, bons(300, .08), 0, .3); af('tik', x, .3)
def pijl(): t = T(1.1); x = leeg(1.2); zet(x, (ruis(1.1, 1500, 7000, 2) * .6 + np.sin(2 * np.pi * np.cumsum(700 + 1500 * t) / SR) * .15) * env(len(t), .05, .4) * (.7 + .3 * np.sin(2 * np.pi * 19 * t)), 0, 1); af('pijl', x, .28, 1.5, .3)
def knal():
    x = leeg(3); zet(x, bons(48, .9), 0, 1.6); zet(x, ruis(1.6, 60, 1400, 2) * np.exp(-T(1.6) * 4), 0, .8)
    for i in range(50): zet(x, kraakje(R.uniform(2500, 7000), .03), .35 + R.exponential(.4), R.uniform(.05, .25), R.uniform(-.9, .9))
    af('knal', x, .7, 3.4, .4)


# ---------- achtergronden ----------
def vuurtje(d):  # laag gerommel, geruis van de vlammen en knappend hout in losse vlagen
    n = int(d * SR); r = np.random.default_rng(77); x = np.zeros((n, 2))
    for i, (lo, hi, g) in enumerate(((45, 160, 1.0), (180, 600, .34), (700, 2600, .1), (3000, 9000, .03))):
        for k in (0, 1): x[:, k] += ruis(d, lo, hi, 300 + i * 2 + k)[:n] * g * golf(n, int(d * (2 + 2 * i)), .35, 90 + i)
    x /= np.abs(x).max(); t = 0.0
    while t < d - .3:
        vlaag = r.random() < .3
        for _ in range(r.integers(3, 14) if vlaag else 1):  # een knap: een korte klik met een houten naklank
            m = int(r.uniform(.004, .03) * SR); u = np.arange(m) / m; f = r.uniform(900, 6500); k = (r.normal(size=m) * .8 + np.sin(2 * np.pi * f * np.arange(m) / SR)) * np.exp(-u * 6)
            v = min(1.0, .06 * r.pareto(1.6) + .05); zet(x, k, t, v, r.uniform(-.6, .6))
            if v > .45: zet(x, bons(r.uniform(140, 260), .12), t, v * .5)
            t += r.exponential(.035) if vlaag else 0
        t += r.exponential(.16)
    return x
def vuur(): lus('vuur', vuurtje(24), doel=-27)
def wind(d, zaad=1):
    n = int(d * SR); x = np.zeros((n, 2))
    for i, (c, g) in enumerate(((110, 1.0), (260, .8), (560, .4), (1150, .16), (2600, .07))): x += ruisband(n, c, 1.1, zaad + i) * g / np.sqrt(c / 100) * 3 * np.stack([golf(n, 7, .15, zaad + i * 3), golf(n, 7, .15, zaad + i * 3 + 1)], 1) ** 1.4
    return x
def krekels(d):
    n = int(d * SR); x = np.zeros((n, 2))
    for i in range(7):
        f, per, p, v, t = R.uniform(3900, 5100), R.uniform(.55, 1.1), R.uniform(-.9, .9), R.uniform(.12, .5), R.uniform(0, 1); g = golf(n, 6, 0, i + 50)
        while t < d - .3:
            for j in range(3 + i % 2): m = T(.026); zet(x, np.sin(2 * np.pi * f * m) * np.sin(np.pi * m / .026) ** 1.5, t + j * .043, v * g[int(t * SR)], p)
            t += per * R.uniform(.96, 1.05)
    return x
def nachtlucht():
    d = 48; x = wind(d) * .5; k = krekels(d) * .055; x += k + nat(k, 2.4) * .5; u = leeg(d); zet(u, uiltje(740), 9, .5, -.6); zet(u, uiltje(815, 2), 31, .3, .7); x += nat(u, 4.6, .6) * .2 + u * .02; lus('nachtlucht', x, 3, -31)
def daglucht():
    d = 44; x = wind(d, 20) * .3; b = leeg(d)
    for v in range(6):  # zes vogels, elk met een eigen deuntje
        f = R.uniform(2300, 5200); motief = [(R.uniform(.05, .16), R.uniform(.8, 1.35), R.uniform(.8, 1.35)) for _ in range(R.integers(3, 8))]; t, p, a = R.uniform(0, 5), R.uniform(-.9, .9), R.uniform(.15, .6)
        while t < d - 2.5:
            q = t
            for l, a0, a1 in motief: m = T(l); zet(b, np.sin(2 * np.pi * np.cumsum(np.linspace(f * a0, f * a1, len(m))) / SR) * np.sin(np.pi * m / l), q, a * R.uniform(.7, 1), p); q += l + .035
            t = q + R.uniform(2.2, 6.5)
    x += b * .05 + nat(b, 2.2) * .07; lus('daglucht', x, 3, -31)


ALLES = [huil, grom, gedaante, deur, slot, stappen, sluipen, poten, kraak, klok, gong, trom, omslag, uil, kraai, ochtend, schot, borrel, plop, sterren, lantaarn, lied, goed, weg, spook, zucht, keus, erbij, tik, pijl, knal, vuur, nachtlucht, daglucht]
if __name__ == '__main__':
    for f in ALLES:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
