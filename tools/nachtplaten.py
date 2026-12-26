# Maakt alle platen even licht, zodat een telefoon niet verraadt waar iemand is, en bewaart ze als webp.
import glob, os
import numpy as np
from PIL import Image
DOEL = 0.28
os.makedirs('img/nacht', exist_ok=True)
for f in sorted(glob.glob('.shots/nacht/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f)
    if n.startswith('huis') or n in ('toren', 'molen', 'kerk', 'brug', 'hut', 'linde', 'straat', 'hemel'):
        a = np.asarray(im.convert('RGB'), dtype=np.float32) / 255; g = 1.0
        for _ in range(12):  # gamma zoeken tot het gemiddelde klopt
            m = float((a ** g).mean()); g *= np.log(DOEL) / np.log(m) if 0 < m < 1 else 1; 
        Image.fromarray((np.clip(a ** g, 0, 1) * 255).astype('uint8')).save(f'img/nacht/{n}.webp', quality=76, method=6)
    elif n == 'raam':  # binnen even licht als buiten
        a = np.asarray(im.convert('RGBA'), dtype=np.float32) / 255; a[..., :3] = np.clip(a[..., :3], 0, 1) ** 0.8; Image.fromarray((a * 255).astype('uint8')).save(f'img/nacht/{n}.webp', quality=82, method=6)
    else: im.save(f'img/nacht/{n}.webp', quality=82, method=6)
