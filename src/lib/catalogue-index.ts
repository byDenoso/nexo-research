import {getFamilies, type Family} from './families.ts';
import type {Result} from './schemas.ts';

const groups = [
  {
    slugs: {en:'dark-energy-robustness', pt:'robustez-da-energia-escura'},
    title: {en:'How robust is the dark-energy preference to changes in the fit?', 'pt-BR':'Quanto a preferência por energia escura variável resiste a mudanças no ajuste?'},
    description: {en:'Compare separate variants of the BAO release, tracer and redshift subsets, supernova holdouts and matter priors. Each variant has its own reference fit.', 'pt-BR':'Compare versões da amostra BAO, subconjuntos de traçadores e redshift, exclusões de supernovas e priors de matéria. Cada variante tem seu próprio ajuste de referência.'},
    families: ['bao-prior','bao-tracer-exclusion','bao-dr1-dr2','foreground-directions','supernova-holdout'],
    records: ['T-2666d450a769','T-28160180cded','T-44aff9f2cbb1','T-6b374d4280fa','T-8de9463d750d','T-9149c53edf29','T-d9c9e3fb1f2f','T-dcb222351488'],
    featured: 'T-28160180cded',
  },
  {
    slugs: {en:'nearby-supernovae', pt:'supernovas-proximas'},
    title: {en:'Which nearby supernovae influence the fit?', 'pt-BR':'Quanto as supernovas próximas influenciam o ajuste?'},
    description: {en:'In the documented rerun, removing z = 0.01–0.15 reduced the DES-SN5YR fit improvement by 94.2% with fixed DESI DR2 BAO and a matter prior of Ωm = 0.30 ± 0.01 in place of CMB. Other priors and partitions define separate comparisons.', 'pt-BR':'Na reexecução documentada, retirar z = 0,01–0,15 reduziu em 94,2% o ganho de ajuste no DES-SN5YR, com BAO DESI DR2 fixo e prior Ωm = 0,30 ± 0,01 no lugar de CMB. Outros priors e partições definem comparações distintas.'},
    families: ['redshift-exclusion','redshift-concentration'],
    records: ['T-1367215bcab5'],
    featured: 'T-05ae703af393',
  },
  {
    slugs:{en:'dark-matter-across-scales',pt:'materia-escura-em-diferentes-escalas'},
    title:{en:'Could dark-matter self-interaction depend on velocity?', 'pt-BR':'A auto-interação da matéria escura pode depender da velocidade?'},
    description:{en:'Compare constraints from galaxies, clusters and small-scale structure. The velocity-dependent case still lacks a decisive comparison with baryonic alternatives.', 'pt-BR':'Compare restrições de galáxias, aglomerados e estruturas pequenas. O caso dependente da velocidade ainda carece de uma comparação decisiva com alternativas bariônicas.'},
    families:[],
    records:['T-3357f4745632','T-979f49b40eea','T-bafb08d721ba','T-dda8417064f4'],
    featured:'T-dda8417064f4',
  },
  {
    slugs:{en:'s8-and-growth',pt:'s8-e-crescimento'},
    title:{en:'How sensitive is the S₈ trend to the most distant clusters?', 'pt-BR':'Quanto a tendência de S₈ depende dos aglomerados mais distantes?'},
    description:{en:'The eROSITA influence check and the other analyses of growth and mass calibration address different comparisons. Each retains its own data, assumptions and limits.', 'pt-BR':'O diagnóstico de influência do eROSITA e os demais testes de crescimento e de calibração de massa respondem a comparações distintas. Cada um conserva seus dados, condições e limites.'},
    families:[],
    records:['T-0e94e9e2951b','T-2205a23164a9','T-991afb0ac010','T-efe9e688a928'],
    featured:'T-0e94e9e2951b',
  },
];

export function getCatalogueGroups(results: Result[]): Family[] {
  const families = getFamilies(results);
  return groups.flatMap(group => {
    const members = families.filter(family => group.families.includes(family.slug)
      || family.records.every(record => group.records.includes(record.id)));
    const records = members.flatMap(family => family.records);
    if (!records.length) return [];
    return [{
      slug: group.slugs.en, slugs: group.slugs, title: group.title, description: group.description,
      records, lines: [...new Set(members.flatMap(member => member.lines))],
      statuses: [...new Set(members.flatMap(member => member.statuses))],
      updatedAt: members.map(member => member.updatedAt).sort().at(-1)!,
      sections: members, featured: group.featured,
    }];
  });
}

export function getCatalogueIndex(results: Result[]): Family[] {
  const groups = getCatalogueGroups(results);
  const grouped = new Set(groups.flatMap(group => group.sections!.map(section => section.slug)));
  return [...groups, ...getFamilies(results).filter(family => !grouped.has(family.slug))];
}

export const publicResearchAreas = ['expansion', 'models', 'probes', 'galaxies', 'local-group', 'reproducibility'] as const;
