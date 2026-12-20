"""Build illustrative Local Group textures, never the measured coordinate catalogue.

Textures: python scripts/local-group-art.py --textures  (NumPy, SciPy, Pillow)
Types:    python scripts/local-group-art.py --catalog /path/to/v1.1.3.tar.gz  (PyYAML)
Source: https://github.com/apace7/local_volume_database/tree/v1.1.3/data_input
All orientations, sizes, emission and resolved features are invented for the atlas.
"""
import argparse
import hashlib
import json
from pathlib import Path
import tarfile

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'local_volume_database-1.1.3/data_input/'
ARCHIVE_SHA = 'a305b791e8e3e6ddc91dc1c6ce52ebd823173b22d55dbacf88bda4e446051b95'


def types(path):
    import yaml
    if hashlib.sha256(path.read_bytes()).hexdigest() != ARCHIVE_SHA:
        raise ValueError('Expected the pinned v1.1.3 codeload archive')
    rows = json.loads((ROOT / 'public/observatory/sky/local.json').read_text())
    result = {}
    with tarfile.open(path) as tar:
        for row in rows:
            key = row['key']
            doc = yaml.safe_load(tar.extractfile(PREFIX + key + '.yaml'))
            if 'type' in doc['name_discovery']:
                result[key] = doc['name_discovery']['type']
    (ROOT / 'src/lib/local-galaxy-types.json').write_text(json.dumps(result, sort_keys=True, indent=2) + '\n')


def textures():
    import numpy as np
    from PIL import Image
    from scipy.ndimage import gaussian_filter
    size = 384
    coord = (np.arange(size) + .5 - size / 2) / (size / 2)
    x, y = np.meshgrid(coord, coord)
    r = np.hypot(x, y)
    phi = np.arctan2(y, x)
    out = ROOT / 'public/imagery/local-group'
    out.mkdir(parents=True, exist_ok=True)
    for seed, kind in enumerate(('spiral', 'spheroid', 'elliptical', 'irregular', 'transition')):
        rng = np.random.default_rng(83451 + seed)
        noise = rng.normal(size=r.shape)

        def grit(sigma):
            v = gaussian_filter(noise, sigma)
            return np.clip(v / v.std(), -2.5, 2.5)

        def blob(px, py, w, h):
            return np.exp(-((x-px)**2/w**2 + (y-py)**2/h**2)/2)

        taper = np.clip((1-r)/.15, 0, 1)**2
        galaxy = np.zeros((*r.shape, 3))
        def add(v, rgb):
            galaxy[:] += v[..., None] * rgb

        if kind == 'spiral':
            # Logarithmic, broken stellar arms. Dust is an absence of light, not a black stroke.
            phase = 2*(phi - 2.1*np.log1p(5.4*r) - .11*np.sin(3*phi+.8))
            arms = np.exp(4.0*(np.cos(phase)-1))
            dust = np.exp(9*(np.cos(phase-.52)-1))
            arms2 = np.exp(6*(np.cos(3*phi - 7*np.log1p(4*r)+1.7)-1))
            disk = np.exp(-3.6*r)*taper
            young = disk*(2.4*arms + .38*arms2)*(1-np.exp(-r*r/.027))
            young *= np.clip(1+.23*grit(4)+.18*grit(1.3), .25, 2)
            old = disk*(.74+.24*arms)*(1-.44*dust)
            add(old, [1.0,.86,.76]); add(young, [.87,1.2,1.62])
            add(np.exp(-r/.12), [2.7,2.1,1.45])
            add(np.exp(-r/.043), [1.8,1.65,1.58])
            density = .12*disk + young + .48*np.exp(-r/.12)
        elif kind in ('spheroid', 'elliptical'):
            compact = kind == 'elliptical'
            rr = np.hypot(x, y*(1.07 if compact else 1.15))
            body = (1+(rr/(.16 if compact else .27))**2)**(-1.18 if compact else -1.45)*taper
            add(body*(1+.10*grit(2.4)), [1.8,1.55,1.26] if compact else [1.08,1.12,1.10])
            add(body**2, [1.45,1.16,.9] if compact else [.68,.64,.61])
            density = body
        else:
            transition = kind == 'transition'
            body = (blob(-.09,.04,.34,.28)*.70+blob(.13,-.11,.22,.13)*.65)*taper
            clouds = np.zeros_like(r)
            for _ in range(30 if transition else 50):
                px,py = rng.normal(0,[.30,.20]); w = rng.uniform(.018,.12)
                clouds += blob(px,py,w,w*rng.uniform(.55,1.3))*rng.uniform(.1,.7)
            clouds *= (1+.19*grit(1.7))*taper
            add(body, [1.23,1.05,.82] if transition else [.7,.78,.98])
            add(clouds*(.39 if transition else .8), [.77,1.07,1.37])
            density = (body + clouds)*taper
        # Unresolved stars in the common template; no star is a catalogue measurement.
        stars = np.zeros_like(galaxy)
        prob = density.ravel()/density.sum()
        loc = rng.choice(size*size, 12500, p=prob)
        intensity = .13 + 1.8*rng.power(.43, len(loc))
        temp = rng.random(len(loc)); tint = np.stack([1.20-.34*temp, .96+.07*temp, .70+.65*temp], axis=1)
        for c in range(3):
            np.add.at(stars.reshape(-1,3)[:,c],loc,intensity*tint[:,c])
        galaxy += .95*gaussian_filter(stars,(.61,.61,0)) + .38*gaussian_filter(stars,(1.8,1.8,0))
        rgb = 1-np.exp(-np.maximum(galaxy,0)*1.72)
        alpha = np.max(rgb,axis=2)
        straight = rgb/np.maximum(alpha[...,None],1e-7)
        image = np.clip(np.dstack([straight,alpha])*255+.5,0,255).astype('uint8')
        Image.fromarray(image).save(out/(kind+'.webp'), quality=87, method=6, alpha_quality=95)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--catalog',type=Path)
    args.add_argument('--textures',action='store_true')
    options = args.parse_args()
    if options.catalog: types(options.catalog)
    if options.textures: textures()
