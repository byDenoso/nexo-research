#!/usr/bin/env python3
"""Pergunta: onde estão, no céu e em redshift, as supernovas do Pantheon+ usadas nos testes?

Lê public/pantheon-positions.csv (CID, RA, Dec, zCMB), confere o arquivo, imprime contagens
por faixa de redshift e redesenha o mapa do céu (projeção de Mollweide) e o histograma.
Determinístico: não usa números aleatórios.

Uso:  python3 reproduce/pantheon_sky.py [saida_dir]      (precisa de numpy e matplotlib)
"""
import csv, sys, pathlib, hashlib
import numpy as np

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'reproduce' / 'out'
out.mkdir(parents=True, exist_ok=True)
path = root / 'public' / 'pantheon-positions.csv'
print('sha256', hashlib.sha256(path.read_bytes()).hexdigest())
rows = list(csv.DictReader(path.open()))
ra = np.array([float(r['RA_deg']) for r in rows]); dec = np.array([float(r['DEC_deg']) for r in rows]); z = np.array([float(r['zCMB']) for r in rows])
assert np.all((ra >= 0) & (ra <= 360)) and np.all(np.abs(dec) <= 90) and np.all(z > 0)
print(f'{len(rows)} supernovas ({len({r["CID"] for r in rows})} identificadores únicos), z de {z.min():.4f} a {z.max():.3f}')
edges = [0, 0.01, 0.05, 0.1, 0.3, 0.6, 1.0, 2.5]
for a, b in zip(edges, edges[1:]):
    print(f'  {a:>5} ≤ z < {b:<5}: {int(((z >= a) & (z < b)).sum())}')

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
fig = plt.figure(figsize=(9, 6))
ax = fig.add_subplot(211, projection='mollweide')
lon = np.radians(np.where(ra > 180, ra - 360, ra))
sc = ax.scatter(lon, np.radians(dec), c=np.log10(z), s=4, cmap='viridis')
ax.grid(True, lw=.3); fig.colorbar(sc, ax=ax, label='log10 zCMB', shrink=.8)
ax2 = fig.add_subplot(212)
ax2.hist(np.log10(z), bins=40); ax2.set_xlabel('log10 zCMB'); ax2.set_ylabel('supernovas')
fig.tight_layout(); fig.savefig(out / 'pantheon_sky.png', dpi=140)
print('figura:', out / 'pantheon_sky.png')
