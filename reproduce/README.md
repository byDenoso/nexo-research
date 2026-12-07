# Reproduzir os gráficos

Cada script lê um arquivo público deste repositório, confere o conteúdo, imprime os números
e redesenha o gráfico. Não usam números aleatórios: duas execuções dão o mesmo CSV.

| Pergunta | Script | Entrada | Escopo |
|---|---|---|---|
| A preferência por energia escura evolutiva persiste ao retirar cada família de traçadores BAO? | `bao_tracer_holdout.py` | `public/desi-dr2-tracer-diagnostic.json` | recria a figura a partir dos resultados do ajuste; o ajuste em si usa a receita citada no JSON |
| Onde estão as supernovas do Pantheon+ no céu e em redshift? | `pantheon_sky.py` | `public/pantheon-positions.csv` | contagem e mapa completos a partir do catálogo de posições |

```
pip install numpy matplotlib
python3 reproduce/bao_tracer_holdout.py
python3 reproduce/pantheon_sky.py
```

As saídas vão para `reproduce/out/` (ignorado pelo git).
