import type {Line} from './schemas.ts';

export type Laboratory = 'expansao' | 'energia-escura' | 'estruturas' | 'lentes' | 'orbitas' | 'cmb' | 'rotacao';
export const COSMOS_LABS = 'https://cosmos.denerpereira.com.br/laboratorios/';
// Stable family keys are the same for a question and its runs in either language.
const byFamily: Record<string,Laboratory> = {
  'cold-dark-matter-anomalies-and-baryonic-effects':'rotacao',
  'velocity-dependent-dark-matter-self-interaction':'rotacao',
  'dark-matter-self-interaction-in-dwarfs-and-clusters':'rotacao',
  'cutoff-scale-the-lyman-alpha-forest-and-satellite-galaxies':'estruturas',
  'the-2-3-mev-scale-in-the-holographic-derivation':'energia-escura',
  'dynamical-dark-energy-and-high-l-planck':'cmb',
  'w0-wa-with-ground-based-cmb':'cmb',
  'weak-lensing-mass-calibrations-in-erosita':'lentes',
  'growth-suppression-and-the-s8-difference-between-planck-and-lensing':'lentes',
  'fixed-expansion-growth':'estruturas',
  'onset-of-the-growth-suppression-associated-with-s8':'estruturas',
  'a-three-dimensional-desi-dr1-map-and-selection-effects':'estruturas',
  'milky-way-andromeda-close-encounters':'orbitas',
  'bao-prior':'expansao',
  'bao-dr1-dr2':'expansao',
  'desi-dr1-tracers':'expansao',
  'pantheon-plus-supernova-residuals':'expansao'
};
const byLine: Partial<Record<Line,Laboratory>> = {
  expansion:'energia-escura',models:'energia-escura',probes:'estruturas',galaxies:'estruturas','local-group':'orbitas'
};
export function familyLab(family:{slugs:{en:string};lines:Line[]}) {
  return byFamily[family.slugs.en] ?? byLine[family.lines[0]!];
}
