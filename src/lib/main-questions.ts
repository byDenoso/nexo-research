// Perguntas principais do catálogo. Cada pergunta relacionada é reunida sob a principal na lista;
// nenhum registro e nenhuma página são removidos: as perguntas reunidas continuam acessíveis por link.
// Chave = slug em inglês da família; valor = slug da pergunta principal.
const group = (main: string, members: string[]): [string, string][] => members.map(member => [member, main]);

export const MAIN_OF: Record<string, string> = Object.fromEntries([
  ...group('bao-tracer-exclusion', [
    'foreground-directions', 'bao-prior',
    'bao-tracer-groups-pantheon-plus-and-des-sn5yr-omega-m-0-3-plus-minus-0-01',
    'bao-tracer-groups-pantheon-plus-and-des-sn5yr-omega-m-0-315-plus-minus-0-03',
    'bao-tracer-groups-pantheon-plus-and-des-sn5yr-omega-m-0-33-plus-minus-0-01',
    'bao-tracer-groups-pantheon-plus-and-union3-omega-m-0-315-plus-minus-0-03',
    'desi-dr2-bao-bins-des-sn5yr-and-union3',
    'desi-dr2-bao-bins-pantheon-plus-and-union3-omega-m-0-315-plus-minus-0-007',
    'desi-dr2-bao-bins-pantheon-plus-and-union3-omega-m-0-315-plus-minus-0-03',
    'desi-dr2-bao-bins-pantheon-plus-and-union3-omega-m-0-33-plus-minus-0-01'
  ]),
  ...group('redshift-concentration', ['redshift-exclusion', 'supernova-holdout', 'where-the-dark-energy-signal-sits-in-the-supernova-data']),
  ...group('dynamical-dark-energy-and-high-l-planck', ['w0-wa-with-ground-based-cmb']),
  ...group('literature-precedents-for-the-complete-theoretical-chain', [
    'citation-networks-of-the-partial-precedents', 'holography-the-mev-scale-and-a-local-effective-theory-in-the-literature', 'reference-and-citation-search-for-the-theoretical-chain'
  ]),
  ...group('quantum-corrections-and-r-1-in-the-minimal-bosonic-model', ['r-1-in-the-classical-derivation-of-the-effective-theory', 'supersymmetry-and-the-protection-of-r-1']),
  ...group('growth-suppression-and-the-s8-difference-between-planck-and-lensing', ['onset-of-the-growth-suppression-associated-with-s8']),
  ...group('erosita-s8-as-a-function-of-redshift', ['weak-lensing-mass-calibrations-in-erosita']),
  ...group('dark-matter-self-interaction-in-dwarfs-and-clusters', ['velocity-dependent-dark-matter-self-interaction']),
  ...group('cold-dark-matter-anomalies-and-baryonic-effects', ['cutoff-scale-the-lyman-alpha-forest-and-satellite-galaxies'])
]);
