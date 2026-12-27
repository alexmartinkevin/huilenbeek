# Alle muziek van Huilenbeek. Eigen composities, hier als noten uitgeschreven.
#   SAMPLES=/pad python3 tools/geluid/muziek.py [naam ...]   schrijft naar geluid/
import sys, os
import numpy as np
from klank import *

UIT = os.path.join(os.path.dirname(__file__), '..', '..', 'geluid')
RAND = .5  # seconden herhaling voor en na de lus, zodat hij naadloos loopt
GM = dict(cello1=42, harp=46, celesta=8, doos=10, blokfluit=74, fluit=73, fluitje=78, klarinet=71, fagot=70, hobo=68, althobo=69, hakkebord=15, viool1=40, fiddle=110, gitaar=24, pizz=45, tril=44, koor=52, oeh=53, glas=92, klok=14, clavecimbel=6, xylofoon=13, accordeon=21, houtblok=115, taiko=116, contrabas=43, pauk=47, marimba=12, vibrafoon=11)
AK = {'': (0, 4, 7), 'm': (0, 3, 7), 'dim': (0, 3, 6), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), '7': (0, 4, 7, 10), 'sus': (0, 5, 7), 'm9': (0, 3, 7, 14)}


def akkoord(s):
    s, _, bas = s.partition('/')
    k = 2 if len(s) > 1 and s[1] in '#b' else 1
    g = nr(s[:k] + '0') % 12
    return g, [(g + i) % 12 for i in AK[s[k:]]], (nr(bas + '0') % 12 if bas else g)


def rond(pc, laag):  # laagste toon met deze naam vanaf `laag`
    return laag + (pc - laag) % 12


class Stuk:
    def __init__(s, bpm, maat, akk, staart=5):
        s.b, s.maat, s.akk = 60 / bpm, maat, akk.split()
        s.L = len(s.akk) * maat * s.b
        s.n, s.staart, s.kan = int(s.L * SR), staart, {}

    def noot(s, k, beat, duur, toon, v=.6):
        s.kan.setdefault(k, []).append((beat * s.b, duur * s.b, toon, float(np.clip(v, .05, 1))))

    def mel(s, k, tekst, maat=0, v=.6, oct=0, legato=.95):
        for m, deel in enumerate(tekst.split('|')):
            t = (maat + m) * s.maat
            begin = t
            for x in deel.split():
                n, _, d = x.partition(':')
                d = float(d or 1)
                if n != '.':
                    s.noot(k, t, d * legato, nr(n) + 12 * oct, v * (1.08 if t == begin else 1) + .05 * np.sin((m % 4) / 4 * np.pi))
                t += d
            assert abs(t - begin - s.maat) < 1e-6, (k, deel, t - begin)

    def elk(s, van=0, tot=None):
        for m in range(van, tot if tot is not None else len(s.akk)):
            yield m, m * s.maat, *akkoord(s.akk[m])

    # lang aangehouden akkoorden; `laag` is de onderste toon
    def bed(s, k, laag, stemmen, v, van=0, tot=None, zwel=0):
        vorig = None
        for m, t, g, pcs, bas in s.elk(van, tot):
            kand = sorted(rond(p, laag) + o for p in pcs for o in (0, 12))
            vm = kand[:stemmen] if vorig is None else sorted(min(kand, key=lambda q, w=w: (abs(q - w), q)) for w in vorig)
            vm = sorted(set(vm))
            for q in kand:
                if len(vm) >= stemmen: break
                if q not in vm: vm.append(q)
            vorig = sorted(vm)
            for q in vm: s.noot(k, t, s.maat, q, v + zwel * (m - van) / max(1, (tot or len(s.akk)) - van))

    def bas(s, k, laag, v, patroon=((0, None),), van=0, tot=None):
        for m, t, g, pcs, b in s.elk(van, tot):
            for i, (w, wat) in enumerate(patroon):
                e = patroon[i + 1][0] if i + 1 < len(patroon) else s.maat
                q = rond(b, laag) if not wat else rond(pcs[2 % len(pcs)], laag) if wat == 5 else rond(b, laag) + wat
                s.noot(k, t + w, (e - w) * .92, q, v * (1 if w == 0 else .82))

    # gebroken akkoorden; volgorde in stapnummers over de tonen omhoog
    def arp(s, k, laag, orde, stap, v, van=0, tot=None, duur=None):
        for m, t, g, pcs, b in s.elk(van, tot):
            ton = sorted(rond(p, laag) for p in pcs)
            ton = ton + [x + 12 for x in ton] + [x + 24 for x in ton]
            for i, o in enumerate(orde):
                if o is None or i * stap >= s.maat: continue
                s.noot(k, t + i * stap, duur or stap * 2.2, ton[o], v * (1.1 if i == 0 else .86 + .1 * np.sin(i)))

    # mix: {kanaal: (instrument, volume, pan, galm, [laagaf])}
    def maak(s, naam, mix, doel=-19, galm_=2.8):
        n = s.n + int(s.staart * SR)
        droog, zaal = np.zeros((n, 2)), np.zeros((n, 2))
        for k, (ins, vol, p, g, *hp) in mix.items():
            N = s.kan[k]
            if ins == 'trom': x = speel_trom(N, n)
            elif ins == 'sub': x = sinus(N, n)
            elif ins in SETS: x = speel_opname(ins, N, n, aanzet=.22 if ins in ('cello', 'viool') else .08, los=.7 if ins in ('cello', 'viool') else .4)
            else: x = speel_gm(GM[ins], N, n)
            if hp: x = filt(x, 'highpass', hp[0])
            if len(hp) > 1: x = filt(x, 'lowpass', hp[1])
            r = np.sqrt((x ** 2).mean() / max(.05, (np.abs(x).max(1) > 1e-3).mean())) + 1e-9
            x = pan(x * (.06 / r) * vol, p)
            droog += x * (1 - .45 * g)
            zaal += x * g
        x = droog + nat(zaal, galm_) * 1.0
        # de uitklank valt over het begin heen: zo hoor je geen naad
        lus = x[:s.n].copy()
        lus[:n - s.n] += x[s.n:]
        lus = warm(np.concatenate([lus, lus, lus]), doel)[s.n:2 * s.n]
        r = int(RAND * SR)
        bewaar(naam, np.concatenate([lus[-r:], lus, lus[:r]]), UIT)
        print(naam, round(s.n / SR, 4), 'piek', round(float(np.abs(lus).max()), 2))
        return s.n / SR


def lobby():  # avond op het plein: een oude dorpswals
    A, A2, B = 'Dm Am Bb F Gm Dm A A', 'Dm Am Bb F Gm A Dm Dm', 'F C Gm Dm Bb F A A'
    s = Stuk(92, 3, f'{A} {A2} {B} {A2}')
    a = 'D5 F5:.5 E5:.5 D5|C5:1.5 D5:.5 E5|D5 F5 Bb5|A5:2 G5:.5 F5:.5|'
    ma = a + 'G5 F5:.5 D5:.5 G5|F5:1.5 E5:.5 D5|E5 C#5 A4|E5:3'
    ma2 = a + 'Bb5 A5:.5 G5:.5 F5|E5 F5:.5 E5:.5 C#5|D5:3|D5:2 .'
    mb = 'C5 F5 A5|G5:1.5 F5:.5 E5|D5 G5 Bb5|A5:2 F5|D5 F5:.5 G5:.5 F5|C5 A4 C5|E5:1.5 F5:.5 G5|A5:2 .'
    s.mel('fluit', ma, 0, .55); s.mel('fluit', ma2, 8, .6); s.mel('fluit', ma2, 24, .62)
    s.mel('viool1', ma2, 8, .5, -1); s.mel('viool', mb, 16, .6); s.mel('fiddle', ma2, 24, .6)
    s.mel('hoorn', 'F4:3|E4:3|D4:3|F4:3|D4:3|C4:3|C#4:3|E4:3', 16, .35)
    s.arp('harp', 50, [0, 2, 4, 3, 2, 1], .5, .5); s.arp('hak', 62, [None, 1, 2, None, 3, 2], .5, .42, 8)
    s.bas('pizz', 38, .6, ((0, None), (1, 5), (2, 5))); s.bed('cello', 48, 2, .35, 4); s.bed('viool2', 62, 2, .25, 16)
    for m in range(8, 32): s.noot('trom', m * 3, 1, 36, .28); s.noot('tik', m * 3 + 1, .3, 64, .25); s.noot('tik', m * 3 + 2, .3, 64, .2)
    return s.maak('lobby', dict(fluit=('blokfluit', .85, .15, .5), viool1=('viool1', .5, -.25, .5), viool=('viool', .8, -.2, .5), fiddle=('fiddle', .5, -.3, .4), hoorn=('hoorn', .4, .3, .7), harp=('harp', .75, .3, .4), hak=('hakkebord', .38, -.45, .4), pizz=('pizz', .8, .05, .3), cello=('cello', .5, .2, .5), viool2=('viool', .28, -.4, .7), trom=('trom', .45, 0, .4), tik=('taiko', .12, .2, .3, 300)))


def nacht():  # het dorp slaapt; een speeldoos die net niet klopt
    s = Stuk(58, 4, 'Am Fmaj7 Dm E Am Fmaj7 Bdim E C G/B Am F Dm Am E E Am Fmaj7 Dm E', 6)
    m = 'E5:1.5 C5:.5 A4 .|. E5:.5 F5:.5 E5:2|D5:1.5 F5:.5 A5 .|G#5 F5 E5:2|E5:1.5 C5:.5 A4 .|. C6:.5 B5:.5 A5:2|F5 D5 B4 D5|G#4:2 .:2'
    s.mel('doos', m, 0, .5); s.mel('doos', 'E5:1.5 C5:.5 A4 .|. E5:.5 F5:.5 E5:2|D5:1.5 F5:.5 A5 Bb5|G#5:3 .', 16, .5); s.mel('cel', 'E6:1.5 C6:.5 A5 .|. E6:.5 F6:.5 E6:2|D6:1.5 F6:.5 A6 .|G#6 F6 E6:2', 16, .3)
    s.mel('solo', 'C4:2 E4 G4|D4:3 B3|C4:2 A3:2|F3 A3 C4:2|D4:2 F4 E4|C4:3 A3|B3:2 G#3:2|E3:4', 8, .6)
    s.bed('cello', 45, 2, .3); s.bed('oeh', 57, 3, .4, 8); s.bed('hoog', 76, 1, .2, 4, 8); s.bed('hoog', 76, 1, .22, 12); s.bas('sub', 33, .8)
    s.arp('harp', 45, [0, None, 2, None, 4, None, None, None], .5, .4, 8); s.arp('harp', 45, [0, None, None, 3], .5, .3, 0, 8)
    for b in range(0, 20, 2): s.noot('trom', b * 4, 1, 36, .22); s.noot('trom', b * 4 + .6, 1, 36, .14)
    s.mel('tril', 'E5:4|G#5:4', 14, .35)
    return s.maak('nacht', dict(doos=('doos', .75, .15, .75), cel=('celesta', .35, -.3, .8), solo=('cello1', .8, -.1, .6), cello=('cello', .55, .2, .6), oeh=('oeh', .4, 0, .9), hoog=('viool', .28, -.3, .9), sub=('sub', .5, 0, 0), harp=('harp', .5, .35, .6), trom=('trom', .4, 0, .5), tril=('tril', .22, -.2, .8)), -21, 4.2)


def sluip():  # op je tenen door de straat
    s = Stuk(98, 4, 'Em Em C B Em Em Am B Am Em F#dim B Em C F#dim B')
    s.mel('fagot', 'E3:.5 .:.5 G3:.5 F#3:.5 E3:.5 .:.5 B2|E3:.5 F#3:.5 G3:.5 A3:.5 Bb3 .|C4:.5 B3:.5 .:.5 G3:.5 E3 .|D#3:.5 F#3:.5 A3:.5 C4:.5 B3 .|E3:.5 .:.5 G3:.5 F#3:.5 E3:.5 .:.5 B3|Bb3:.5 A3:.5 G3:.5 F#3:.5 E3 .|A3:.5 C4:.5 E4:.5 C4:.5 A3 .|B3:.5 A3:.5 F#3:.5 D#3:.5 B2 .', 0, .6, 0, .6)
    s.mel('klar', 'C5:1.5 A4:.5 E4:2|B4:1.5 G4:.5 E4:2|A4:.5 C5:.5 F#5:.5 E5:.5 C5 A4|B4:3 .|G5:.5 .:.5 E5:.5 F#5:.5 G5 B5|G5:.5 F#5:.5 E5 C5 .|A4:.5 C5:.5 E5:.5 F#5:.5 A5 C6|B5:1.5 A5:.5 F#5 D#5', 8, .5)
    for m, t, g, pcs, b in s.elk():
        for i, w in enumerate((0, 7, 0, 1) if m % 4 == 3 else (0, 7, 0, 5)): s.noot('pizz', t + i, .4, rond(b, 40) + w, .65 if i % 2 == 0 else .5)
        for i in (.5, 1.5, 2.5, 3.5): s.noot('tik', t + i, .1, 76, .3 if i != 3.5 else .45)
        s.noot('pizz2', t + 1.5, .3, rond(pcs[1], 64), .4); s.noot('pizz2', t + 3.5, .3, rond(pcs[2], 64), .4)
        if m % 2 == 0: s.noot('trom', t, 1, 36, .25)
    s.arp('cel', 76, [None, None, None, None, 0, 1, 2, 3], .5, .35, 8); s.bed('viool', 64, 2, .22, 8); s.bas('cello', 40, .3, van=0)
    return s.maak('sluip', dict(fagot=('fagot', .9, -.2, .4), klar=('klarinet', .75, .25, .5), pizz=('pizz', .95, 0, .4), pizz2=('pizz', .4, .4, .5), tik=('houtblok', .13, -.5, .6), cel=('celesta', .3, .5, .7), viool=('viool', .32, -.3, .8), cello=('cello', .3, .2, .7), trom=('trom', .45, 0, .5)), -20)


def wolven():  # de jacht
    s = Stuk(116, 4, 'Dm Dm Eb Dm Dm Dm Eb C#dim Gm Dm Eb Dm Gm Eb C#dim A Dm Eb Dm C#dim')
    for m, t, g, pcs, b in s.elk():
        l = rond(b, 38)
        for i, w in enumerate((0, 0, 12, 0, 0, 13, 0, 12)):
            q = l + w if not (w == 13 and pcs[1] != (g + 3) % 12) else l + 12
            s.noot('spic', t + i * .5, .4, q, .95 if i in (0, 3, 6) else .55); s.noot('spic2', t + i * .5, .4, q - 0 + 7 * (i in (2, 5)), .6 if i in (0, 3, 6) else .3)
            if m >= 8: s.noot('spic', t + i * .5 + .25, .2, l, .35)
        for i, v in ((0, .95), (1.5, .6), (3, .75)): s.noot('trom', t + i, 1, 36, v)
        for i, v in ((0, .8), (.75, .4), (1.5, .6), (3, .7), (3.5, .5)): s.noot('taiko', t + i, .5, 45 if i != 3.5 else 50, v)
        s.noot('tuba', t, 3.6, rond(b, 26), .6 if m % 2 == 0 else .75); s.noot('trb', t + 2, 1.9, l, .7); s.noot('trb', t + 2, 1.9, rond(pcs[2], l), .6)
    s.mel('hoorn', 'D4:1.5 A4:.5 Bb4:2|A4:3 .|G4:1.5 Bb4:.5 G4:2|F4:3 .|D4:1.5 A4:.5 D5:2|C5:1.5 A4:.5 F4:2|G4:2 Bb4:2|E4:3 .|D5:2 Bb4:2|A4:1.5 F4:.5 D4:2|Eb4 G4 Bb4 Eb5|D5:4|D5:2 G4:2|Bb4:2 Eb5:2|E5:4|C#5:4|D5:1.5 A4:.5 F4:2|Eb5:2 Bb4:2|A4:1.5 F4:.5 D4:2|C#4:4', 0, .85)
    s.bed('koor', 57, 3, .6, 4); s.bed('tril', 74, 2, .45, 0, zwel=.3); s.bas('sub', 26, .8)
    return s.maak('wolven', dict(spic=('spic', 1.1, .15, .3), spic2=('spic', .5, -.3, .4), trom=('trom', .95, 0, .4), taiko=('taiko', .7, -.1, .4), tuba=('tuba', .55, .1, .5), trb=('trombone', .5, .3, .5), hoorn=('hoorn', .85, -.3, .6), koor=('koor', .5, 0, .8), tril=('tril', .35, -.2, .6), sub=('sub', .35, 0, 0)), -16.5, 2.6)


def geesten():  # het kerkhof ademt
    s = Stuk(54, 4, 'Em9 Cmaj7 Am9 B Em9 G F#dim B Cmaj7 Am9 F#dim B'.replace('Em9', 'Em').replace('Am9', 'Am'), 7)
    s.mel('oeh', 'B4:3 G4|E5:2 D5:2|C5:3 E5|D#5:4|B4:2 E5 G5|D5:3 B4|C5:2 A4:2|F#4:4|G4:2 E5:2|E5:3 C5|A4:2 C5:2|B4:4', 0, .6)
    s.mel('cel', '.:2 B5:.5 E6:.5 G6|.:3 B6|.:2 A5:.5 C6:.5 E6|. F#6 D#6 .|.:2 G5:.5 B5:.5 E6|.:2 D6 B5|. C6:.5 A5:.5 F#5 .|.:2 D#6:.5 F#6:.5 B6|.:2 G6:.5 E6:.5 C6|. E6 C6 A5|.:3 F#6|. D#6:.5 B5:.5 F#5:2', 0, .4)
    s.bed('glas', 64, 2, .4); s.bed('koor', 52, 3, .35); s.bed('cello', 40, 2, .3); s.bed('viool', 76, 1, .2); s.bas('sub', 28, .8); s.arp('harp', 52, [0, 1, 2, 3, 4, 5], .5, .35)
    return s.maak('geesten', dict(oeh=('oeh', .8, 0, .9), cel=('celesta', .45, .3, .85), glas=('glas', .4, -.3, .8), koor=('koor', .35, .1, .9), cello=('cello', .5, .2, .7), viool=('viool', .22, -.4, .9), sub=('sub', .45, 0, 0), harp=('harp', .4, -.35, .7)), -20, 4.6)


def dag():  # rond het vuur; warm, met een beetje argwaan. Blijft op de achtergrond, want er wordt gepraat
    s = Stuk(90, 4, 'G D/F# Em C G Bm C D Am Em F C Am C D D G D/F# Em C Eb Bb C D Am Em F C Am Bm C D')
    s.arp('git', 50, [0, 2, 3, 4, 3, 2, 3, 2], .5, .5); s.bas('bas', 36, .5, ((0, None), (2.5, 5)))
    s.mel('fluit', '. D5:.5 E5:.5 G5:2|F#5:1.5 E5:.5 D5:2|. G5:.5 F#5:.5 E5 B4|C5:3 .|. D5:.5 E5:.5 G5 B5|A5:1.5 F#5:.5 D5:2|E5 G5:.5 E5:.5 C5:2|D5:3 .', 0, .45)
    s.mel('klar', 'C5:2 E5:2|D5:1.5 B4:.5 G4:2|A4 C5 F5 E5|C5:3 .|C5:2 E5 A5|G5:1.5 E5:.5 C5:2|D5:2 F#5:2|A5:3 .', 8, .45)
    s.mel('viool1', '. D5:.5 E5:.5 G5:2|F#5:1.5 E5:.5 D5:2|. G5:.5 A5:.5 B5 G5|E5:3 .|G5:1.5 F5:.5 Eb5:2|F5:1.5 D5:.5 Bb4:2|E5 G5 C6:2|A5:3 .', 16, .42)
    s.mel('fluit', 'C5:2 E5:2|D5:1.5 B4:.5 G4:2|A4 C5 F5 E5|C5:3 .|E5:2 A5:2|F#5:2 D5:2|E5 G5:.5 E5:.5 C5:2|D5:2 F#5:2', 24, .45)
    s.bed('cello', 48, 2, .25, 8); s.bed('viool', 62, 2, .2, 16); s.arp('hak', 67, [None, None, None, 1, None, None, 2, 0], .5, .3, 16)
    for m in range(8, 32):
        s.noot('trom', m * 4, 1, 36, .22)
        for i in (1, 3): s.noot('tik', m * 4 + i, .2, 60, .2)
    return s.maak('dag', dict(git=('gitaar', .8, .2, .3), bas=('contrabas', .55, 0, .25), fluit=('fluit', .6, .3, .5), klar=('klarinet', .55, -.3, .5), viool1=('viool1', .45, -.2, .55), cello=('cello', .4, .2, .5), viool=('viool', .25, -.4, .6), hak=('hakkebord', .25, -.5, .4), trom=('trom', .35, 0, .4), tik=('taiko', .1, .2, .3, 300)), -21.5)


def stem():  # de klok tikt
    s = Stuk(88, 4, 'Cm Cm Ab Ab Fm Fm G G Cm Cm Db Db Fm Fm G G Ab Bb Cm Cm Fm Db G G')
    for m, t, g, pcs, b in s.elk():
        l = rond(b, 36)
        for i in range(8): s.noot('spic', t + i * .5, .3, l + (12 if i in (3, 6) else 0), (.55 if i % 4 == 0 else .3) + .012 * m)
        for i in range(4): s.noot('tik', t + i, .1, 79 if i % 2 == 0 else 74, .5 if i % 2 == 0 else .38)
        s.noot('trom', t, 1, 36, .3 + .015 * m)
        if m >= 8: s.noot('trom', t + 2.5, 1, 36, .22 + .01 * m)
        s.noot('piano', t, 3, l - 12, .5); s.noot('piano', t, 3, l, .4)
    s.mel('piano2', 'G5 Eb5:.5 D5:.5 C5:2|.:4|Eb5 C5:.5 Bb4:.5 Ab4:2|.:4|C5 Ab5:.5 G5:.5 F5:2|.:4|D5 B4:.5 C5:.5 D5:2|.:4', 0, .42)
    s.mel('viool', 'G4:4|C5:2 Eb5:2|F5:4|Ab5:4|C5:2 F5:2|Ab5:3 G5|G5:4|B5:4|C6:2 Ab5:2|Bb5:2 F5:2|G5:4|Eb5:4|F5:2 C6:2|Db6:2 Ab5:2|G5:4|B5:4', 8, .55)
    s.mel('hoorn', 'Eb4:4|F4:4|G4:4|C4:4|Ab4:4|F4:4|D4:4|G4:4', 16, .5); s.bed('cello', 48, 2, .35, 4, zwel=.25); s.bas('sub', 36, .5); s.bed('tril', 72, 2, .25, 12, zwel=.3)
    return s.maak('stem', dict(spic=('spic', .8, .15, .35), tik=('houtblok', .16, -.2, .5), trom=('trom', .65, 0, .4), piano=('piano', .5, -.1, .4), piano2=('piano', .5, .25, .6), viool=('viool', .65, -.25, .6), hoorn=('hoorn', .5, .3, .6), cello=('cello', .5, .2, .5), sub=('sub', .35, 0, 0), tril=('tril', .22, -.3, .6)), -19)


def droef():  # iemand is weg
    s = Stuk(60, 4, 'Dm Bb Gm A Dm F Gm A Bb F Gm Dm Bb Gm A Dm', 6)
    s.mel('solo', 'A3:3 F3|D4:2 C4 Bb3|Bb3:1.5 A3:.5 G3:2|A3:3 .|A3:2 D4 F4|E4:1.5 C4:.5 A3:2|Bb3 D4 G4:2|E4:2 C#4:2', 0, .7)
    s.mel('viool', 'D5:3 F5|C5:2 A4:2|Bb4 D5 G5:2|F5:3 E5|D5:2 F5:2|Bb5:1.5 A5:.5 G5:2|A5:2 E5 C#5|D5:4', 8, .65); s.mel('solo', 'F3:4|A3:2 C4:2|D4:2 Bb3:2|A3:4|Bb3:2 D4:2|D4:4|C#4:2 A3:2|D3:4', 8, .5)
    s.arp('harp', 50, [0, 1, 2, 3, 4, 3, 2, 1], .5, .4); s.bed('cello', 45, 2, .3); s.bed('oeh', 57, 3, .35, 8); s.bas('bas', 38, .4); s.mel('hobo', '.:4|.:2 D5 F5|.:4|C#5:2 E5:2', 4, .35)
    s.noot('klok', 0, 4, 50, .35); s.noot('klok', 32, 4, 50, .3)
    return s.maak('droef', dict(solo=('cello1', .95, -.15, .55), viool=('viool', .8, -.25, .6), harp=('harp', .6, .35, .5), cello=('cello', .5, .2, .6), oeh=('oeh', .35, 0, .9), bas=('contrabas', .4, 0, .4), hobo=('althobo', .4, .3, .7), klok=('klok', .3, 0, .9)), -20, 3.8)


def feest():  # het dorp is veilig: een jig
    A = 'D D G A D G A D'; B = 'Bm G D A Bm G A D'
    s = Stuk(186, 3, f'{A} {A} {B} {B} {A} {B}')
    a = 'D5:.5 F#5:.5 A5:.5 A5 F#5:.5|D5:.5 E5:.5 F#5:.5 A5:1.5|B5:.5 A5:.5 G5:.5 B5 G5:.5|A5:.5 G5:.5 E5:.5 C#5:1.5|D5:.5 F#5:.5 A5:.5 D6 A5:.5|B5:.5 D6:.5 B5:.5 G5:1.5|A5:.5 G5:.5 F#5:.5 E5 C#5:.5|D5:1.5 D5:1.5'
    b = 'B5 D6:.5 F#5 B5:.5|D6:.5 B5:.5 G5:.5 B5:1.5|A5:.5 F#5:.5 D5:.5 F#5 A5:.5|E5:.5 A5:.5 C#6:.5 E6:1.5|D6 B5:.5 F#5 B5:.5|G5:.5 B5:.5 D6:.5 G6:1.5|E6:.5 C#6:.5 A5:.5 G5 E5:.5|D5:.5 F#5:.5 A5:.5 D6:1.5'
    s.mel('fid', a, 0, .75); s.mel('fid', a, 8, .8); s.mel('fluitje', a, 8, .6); s.mel('fid', b, 16, .8); s.mel('viool', b, 24, .7); s.mel('fid', b, 24, .8); s.mel('fluitje', a, 32, .65); s.mel('fid', a, 32, .75); s.mel('viool', a, 32, .6); s.mel('fid', b, 40, .85); s.mel('fluitje', b, 40, .6); s.mel('viool', b, 40, .7)
    s.bas('bas', 38, .75, ((0, None), (1.5, 5))); s.arp('acc', 57, [None, 0, 1, None, 1, 2], .5, .5, 0, None, .3); s.arp('hak', 62, [0, 2, 3, 4, 3, 2], .5, .45, 16); s.bed('cello', 50, 2, .45, 16); s.bed('hoorn', 57, 2, .4, 32)
    for m in range(48):
        s.noot('trom', m * 3, 1, 36, .5); s.noot('trom', m * 3 + 1.5, 1, 36, .35)
        for i in range(6): s.noot('tik', m * 3 + i * .5, .1, 67, .6 if i in (2, 5) else .3)
        if m >= 8: s.noot('klap', m * 3 + 1.5, .1, 72, .7)
    return s.maak('feest', dict(fid=('fiddle', .95, -.2, .35), fluitje=('fluitje', .5, .35, .4), viool=('viool', .5, -.35, .5), bas=('contrabas', .7, 0, .25), acc=('accordeon', .42, .3, .3), hak=('hakkebord', .4, -.45, .35), cello=('cello', .4, .2, .4), hoorn=('hoorn', .35, .3, .5), trom=('trom', .75, 0, .35), tik=('taiko', .18, .3, .3, 350), klap=('houtblok', .1, -.3, .4)), -17.5, 2.0)


def liefde():
    s = Stuk(80, 3, 'F C/E Dm Bb F Gm C C F Am Bb F Bb F/A Gm C Dm Am Bb F Gm C F F')
    s.arp('harp', 48, [0, 2, 3, 4, 3, 2], .5, .5); s.mel('viool', 'A5:2 G5|E5 F5 G5|F5:2 A5|D5:3|C5 F5 A5|Bb5:2 A5|G5:3|E5:2 .|F5:2 A5|E5:2 C5|D5 F5 Bb5|A5:3', 0, .55)
    s.mel('fluit', 'Bb5:2 A5|F5 G5 A5|G5:2 D5|E5:3|F5:2 A5|C6:2 A5|Bb5:1.5 A5:.5 G5|F5:3|G5 Bb5 D6|C6:2 Bb5|A5:3|F5:2 .', 12, .5); s.mel('viool', 'D5:3|C5:3|Bb4:3|C5:3|A4:3|C5:3|D5:3|C5:3|Bb4:3|E5:3|C5:3|A4:2 .', 12, .4)
    s.bed('cello', 48, 2, .3); s.bas('bas', 38, .4); s.bed('oeh', 60, 2, .3, 12); s.mel('doos', '.:3|.:3|. A5:.5 D6:.5 F6|.:3|.:3|.:3|. G5:.5 C6:.5 E6|.:3', 0, .35)
    return s.maak('liefde', dict(harp=('harp', .8, .25, .5), viool=('viool', .8, -.2, .55), fluit=('fluit', .7, .2, .55), cello=('cello', .5, .2, .5), bas=('pizz', .5, 0, .4), oeh=('oeh', .25, 0, .9), doos=('doos', .35, -.4, .7)), -19, 3.4)


ALLES = [lobby, nacht, sluip, wolven, geesten, dag, stem, droef, feest, liefde]
if __name__ == '__main__':
    for f in ALLES:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
