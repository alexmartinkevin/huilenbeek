# Maakt de stiltes tussen de zinnen in de ingesproken teksten langer, zonder aan de stem te komen.
# python3 tools/adempauze.py <map met originelen>   -> geluid/verteller/*.mp3 en de tijden in src/verteller.js
import subprocess, sys, re, json, numpy as np
bron = sys.argv[1]; R = 44100; src = open('src/verteller.js').read()
Z = re.findall(r'^  (\["(?:[^"\\]|\\.)*", [\d.]+(?:, [\d.]+)?\]),$', src, re.M); uit = []
for i, z in enumerate(Z, 1):
    t = json.loads(z)[0]; f = f'{i:02d}.mp3'
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{bron}/{f}', '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], capture_output=True, check=True).stdout, np.int16).astype(float) / 32768
    n = len(re.findall(r'[.?!](?= )', t)); w = 441; e = np.array([np.sqrt(np.mean(x[k:k + w] ** 2)) for k in range(0, len(x) - w, w)]); stil = e < 10 ** (-38 / 20); P = []; k = 0
    while k < len(stil):
        if stil[k]:
            j = k
            while j < len(stil) and stil[j]: j += 1
            if k > 20 and j < len(stil) - 25: P.append((j - k, k, j))
            k = j
        else: k += 1
    een = [p for p in P if p[0] >= 20][:1]; P = sorted(een + sorted([p for p in P if p not in een], reverse=True)[:n - len(een)], key=lambda p: p[1]) if n else []
    if len(P) < n: print('LET OP', f, t, len(P), n)
    delen = []; vorig = 0; tweede = 0
    for q, (d, a, b) in enumerate(P):
        doel = 1.15 if q == 0 else 0.9; m = (a + b) // 2 * w; extra = max(0, int((doel - d / 100) * R)); s = x[vorig:m].copy(); r = min(900, len(s)); s[-r:] *= np.linspace(1, 0, r); delen += [s, np.zeros(extra)]; vorig = m
        if q == 0: tweede = (b * w + extra) / R
    s = x[vorig:].copy()
    if P: s[:900] *= np.linspace(0, 1, 900)
    y = np.concatenate(delen + [s]); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', f'geluid/verteller/{f}'], input=(np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes(), check=True)
    uit.append(json.dumps([t, round(len(y) / R, 2)] + ([round(tweede, 2)] if tweede else []), ensure_ascii=False))
for a, b in zip(Z, uit): src = src.replace('  ' + a + ',', '  ' + b + ',', 1)
open('src/verteller.js', 'w').write(src)
