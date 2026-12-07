#!/usr/bin/env python3
"""Pergunta: a preferência por energia escura evolutiva (DESI DR2 + supernovas) persiste
quando se retira cada família de traçadores BAO?

Lê public/desi-dr2-tracer-diagnostic.json (resultados publicados do ajuste, com os
parâmetros, as fontes de dados e o SHA-256 de cada arquivo de entrada), confere que cada
retirada tem os campos esperados, e redesenha o gráfico de Δχ² por traçador retirado.

Escopo: recria a FIGURA a partir dos resultados do ajuste. Não refaz o ajuste; a receita
do ajuste está no campo "recipe" do JSON.

Uso:  python3 reproduce/bao_tracer_holdout.py [saida_dir]      (precisa de matplotlib)
"""
import json, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'reproduce' / 'out'
out.mkdir(parents=True, exist_ok=True)
data = json.loads((root / 'public' / 'desi-dr2-tracer-diagnostic.json').read_text())

rows = []
for comp in data['compilations']:
    full = comp['full']['delta_chi2']
    for hold in comp['holds']:
        for key in ('label', 'delta_chi2', 'params'):
            assert key in hold, (comp['compilation'], hold.get('label'), key)
        rows.append((comp['compilation'], hold['label'], hold['delta_chi2'], full))

print(f"{'compilação':<12}{'retirado':<14}{'Δχ²':>8}{'Δχ² (todos)':>14}{'razão':>8}")
for comp, label, d, full in rows:
    print(f'{comp:<12}{label:<14}{d:>8.2f}{full:>14.2f}{d / full:>8.2f}')
low = min(rows, key=lambda r: r[2] / r[3])
print(f'\nmenor razão: {low[1]} em {low[0]} = {low[2] / low[3]:.2f} do ajuste completo')
(out / 'bao_tracer_holdout.csv').write_text('compilation,removed,delta_chi2,delta_chi2_full\n' + ''.join(f'{a},{b},{c:.6f},{d:.6f}\n' for a, b, c, d in rows))

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
comps = sorted({r[0] for r in rows})
fig, ax = plt.subplots(figsize=(8, 4.2))
for k, comp in enumerate(comps):
    sub = [r for r in rows if r[0] == comp]
    xs = [i + (k - (len(comps) - 1) / 2) * 0.18 for i in range(len(sub))]
    ax.plot(xs, [r[2] for r in sub], 'o', label=comp)
    ax.axhline(sub[0][3], ls=':', lw=1, color=f'C{k}')
ax.set_xticks(range(len(sub))); ax.set_xticklabels([r[1] for r in sub])
ax.set_xlabel('família de traçadores retirada'); ax.set_ylabel('Δχ² (referência − alternativa)')
ax.legend(title='compilação (linha pontilhada = sem retirar)')
fig.tight_layout(); fig.savefig(out / 'bao_tracer_holdout.png', dpi=140)
print('figura:', out / 'bao_tracer_holdout.png')
