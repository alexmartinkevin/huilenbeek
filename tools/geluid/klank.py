# Instrumenten, galm en mengtafel. Speelt noten met echte opnames:
#   VSCO-2-CE (strijkers, koper, piano, trom; CC0) en GeneralUser GS (de rest; vrij voor eigen muziek).
# SAMPLES wijst naar een map met a/ (npm @minicut/music-samples-1), b/ (idem -2) en c/ (npm generaluser), uitgepakt.
import glob, os, re, struct, subprocess, tempfile
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly

SR = 44100
S = os.environ.get('SAMPLES', '/tmp/smp')
rng = np.random.default_rng(7)
NAAM = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def nr(s):
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', s)
    return NAAM[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)


def filt(x, soort, f, orde=2):
    return sosfilt(butter(orde, f, soort, fs=SR, output='sos'), x, axis=0)


# ---------- opnames per noot ----------
SETS = {
    'cello': 'b/package/VSCO-2-CE/Strings/Cello Section/susvib/*', 'viool': 'b/package/VSCO-2-CE/Strings/Violin Section/susVib/*',
    'spic': 'b/package/VSCO-2-CE/Strings/Cello Section/spic/*', 'hoorn': 'a/package/VSCO-2-CE/Brass/F Horn/sus/*',
    'tuba': 'a/package/VSCO-2-CE/Brass/Tuba/sus/*', 'trombone': 'a/package/VSCO-2-CE/Brass/Tenor Trombone/sus/*',
    'piano': '*/package/VSCO-2-CE/Keys/Upright Piano/*',
}
_cache = {}


def bank(naam):
    if naam in _cache:
        return _cache[naam]
    b = {}
    for f in sorted(glob.glob(f'{S}/{SETS[naam]}')):
        k = os.path.basename(f)
        if naam == 'piano':
            n, v = 21 + 2 * int(k.split('_')[-1][:3]), 1
        else:
            m = re.search(r'_([A-G]#?)(\d)_v(\d)', k)
            n, v = nr(m[1] + m[2]) + 12, int(m[3])
        if naam == 'tuba' and n == 46 and v == 1:
            continue  # stille opname met ruis
        b.setdefault(n, {}).setdefault(v, []).append(f)
    _cache[naam] = b
    return b


_snd = {}


def opname(f, vast):
    if f not in _snd:
        x, sr = sf.read(f, always_2d=True)
        x = x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)
        e = np.abs(x).max(1)
        i = max(0, int(np.argmax(e > 0.12 * e.max())) - (200 if vast else 900))
        x = x[i:]
        r = np.sqrt((x[int(.05 * sr):int((1.6 if not vast else .5) * sr)] ** 2).mean()) + 1e-6
        _snd[f] = x * (0.1 / r)
    return _snd[f]


def speel_opname(naam, noten, lengte, aanzet=0.05, los=0.35):
    uit, b = np.zeros((lengte, 2)), bank(naam)
    kort = naam in ('spic', 'piano')
    for i, (t, d, n, v) in enumerate(noten):
        k = min(b, key=lambda q: abs(q - n) + (0.2 if q > n else 0))
        lagen = sorted(b[k])
        rij = b[k][lagen[min(len(lagen) - 1, int(v * len(lagen)))]]
        x = opname(rij[i % len(rij)], kort)
        sp = 2 ** ((n - k + rng.normal(0, .03)) / 12)
        duur = int(((d + los) if not kort else min(4.5, d + 2.2 if naam == 'piano' else 1.2)) * SR)
        p = np.arange(duur) * sp
        p = p[p < len(x) - 2]
        j = p.astype(int)
        fr = (p - j)[:, None]
        y = x[j] * (1 - fr) + x[j + 1] * fr
        m = len(y)
        env = np.ones(m)
        if not kort:
            a = min(m // 2, int(aanzet * SR))
            env[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
            # lichte zwelling, zodat lange tonen leven
            env *= 0.82 + 0.18 * np.sin(np.linspace(0, np.pi, m))
        r = min(m // 2, int(los * SR))
        env[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
        s = max(0, int((t + rng.normal(0, .006 if kort else .014)) * SR))
        y = y * env[:, None] * (0.25 + 0.9 * v ** 1.4)
        e = min(lengte, s + m)
        if e > s:
            uit[s:e] += y[:e - s]
    return uit


def var(n):
    b = [n & 127]
    while n > 127:
        n >>= 7
        b.insert(0, (n & 127) | 128)
    return bytes(b)


def speel_gm(prog, noten, lengte, drum=False, bank_nr=0):
    ev = []
    ch = 9 if drum else 0
    for t, d, n, v in noten:
        t = max(0, t + rng.normal(0, .007))
        ve = int(np.clip(v * 118 + rng.normal(0, 4), 8, 127))
        ev += [(t, 1, bytes([0x90 | ch, int(n), ve])), (t + max(.04, d), 0, bytes([0x80 | ch, int(n), 0]))]
    ev.sort(key=lambda e: (e[0], e[1]))
    d = b'\x00' + bytes([0xB0 | ch, 0, bank_nr]) + b'\x00' + bytes([0xC0 | ch, prog])
    nu = 0
    for t, _, e in ev:
        k = int(round(t * 960))
        d += var(max(0, k - nu)) + e
        nu = max(nu, k)
    d += var(960 * 4) + b'\xff\x2f\x00'
    mid = b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(d)) + d
    with tempfile.TemporaryDirectory() as m:
        open(m + '/a.mid', 'wb').write(mid)
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.7', '-r', str(SR), '-F', m + '/a.wav', f'{S}/c/package/GeneralUser.sf2', m + '/a.mid'], check=True, capture_output=True)
        x, _ = sf.read(m + '/a.wav', always_2d=True)
    uit = np.zeros((lengte, 2))
    n = min(lengte, len(x))
    uit[:n] = x[:n]
    return uit


# Trommels uit VSCO: echte grote trom, zacht en hard.
def speel_trom(noten, lengte):
    uit = np.zeros((lengte, 2))
    B = f'{S}/b/package/VSCO-2-CE/VSCO 1 Percussion/drums/bass/'
    for i, (t, d, n, v) in enumerate(noten):
        f = B + (f'bdrum_mp_{1 + i % 2}.wav' if v < .5 else 'bdrum_ff_1.wav' if v < .75 else f'bdrum_fff_{1 + i % 2}.wav')
        x = opname(f, True)
        s = int(t * SR)
        e = min(lengte, s + len(x))
        if e > s:
            uit[s:e] += x[:e - s] * (0.2 + v)
    return uit


# ---------- eigen klanken ----------
def sinus(noten, lengte, los=1.2):  # diepe grondtoon
    uit = np.zeros((lengte, 2))
    for t, d, n, v in noten:
        m = int((d + los) * SR)
        x = np.arange(m) / SR
        f = 440 * 2 ** ((n - 69) / 12)
        y = np.sin(2 * np.pi * f * x) + .25 * np.sin(4 * np.pi * f * x + .4)
        a, r = int(.5 * SR), int(los * SR)
        env = np.ones(m)
        env[:a] = np.linspace(0, 1, a) ** 1.5
        env[-r:] *= np.linspace(1, 0, r) ** 1.5
        s = int(t * SR)
        e = min(lengte, s + m)
        uit[s:e] += (y * env * v * .12)[:e - s, None]
    return uit


def ruisband(lengte, f, q=1.0, zaad=1):
    r = np.random.default_rng(zaad)
    x = r.normal(size=(lengte, 2))
    return filt(x, 'bandpass', [f / 2 ** (q / 2), min(20000, f * 2 ** (q / 2))])


def galm(sec=2.8, zaad=3, licht=1.0):
    n = int(sec * 1.4 * SR)
    r = np.random.default_rng(zaad)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for lo, hi, k, g in ((60, 250, 1.05, .9), (250, 1200, 1.0, 1.0), (1200, 4000, .72, .8 * licht), (4000, 11000, .4, .5 * licht)):
        b = filt(r.normal(size=(n, 2)), 'bandpass', [lo, hi])
        ir += b * (10 ** (-3 * t / (sec * k)))[:, None] * g
    vroeg = np.zeros((n, 2))
    for i in range(14):
        p = int(r.uniform(.012, .09) * SR)
        vroeg[p, i % 2] += r.choice([-1, 1]) * (1 - p / SR * 8) * 9
    a = int(.03 * SR)
    ir[:a] *= np.linspace(0, 1, a)[:, None]
    ir += vroeg
    return ir / np.sqrt((ir ** 2).sum(0))


_ir = {}


def nat(x, sec=2.8, licht=1.0):
    k = (sec, licht)
    if k not in _ir:
        _ir[k] = galm(sec, licht=licht)
    return np.stack([fftconvolve(x[:, c], _ir[k][:, c])[:len(x)] for c in (0, 1)], 1)


def pan(x, p):
    m = x.copy()
    m[:, 0] *= np.cos((p + 1) * np.pi / 4) * 1.414
    m[:, 1] *= np.sin((p + 1) * np.pi / 4) * 1.414
    return m


def warm(x, doel=-18.0, piek=.89):
    x = filt(x, 'highpass', 28)
    r = 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    x = x * 10 ** ((doel - r) / 20)
    x = np.tanh(x * 1.15) / 1.15
    m = np.abs(x).max()
    return x * min(1, piek / m)


def bewaar(naam, x, map_, q='5', mono=False):
    os.makedirs(map_, exist_ok=True)
    w = f'/tmp/_{naam}.wav'
    sf.write(w, x, SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, *(['-ac', '1'] if mono else []), '-codec:a', 'libmp3lame', '-q:a', q, f'{map_}/{naam}.mp3'], check=True)
    os.remove(w)
