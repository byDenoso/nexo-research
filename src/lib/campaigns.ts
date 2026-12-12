import type {Localized} from './i18n';

const REPO = 'https://github.com/byDenoso/nexo-campaigns';

export type CampaignState = 'done' | 'null' | 'running';
export type Campaign = {
  id: string;
  area: Localized;
  state: CampaignState;
  title: Localized;
  summary: Localized;
  image: string;
  code?: string;
  plan?: string;
  doi?: string;
};

const t = (pt: string, en: string): Localized => ({'pt-BR': pt, en});

export const CAMPAIGNS: readonly Campaign[] = [
  {
    id: 'cmb-hawking',
    area: t('Fundo cósmico de micro-ondas', 'Cosmic microwave background'),
    state: 'null',
    title: t('Busca por pontos de Hawking nos mapas do Planck', 'A search for Hawking points in the Planck maps'),
    summary: t(
      'Sete estatísticas de grande ângulo e uma busca em todo o céu, comparadas com 100 mil céus simulados.',
      'Seven large-angle statistics and an all-sky search, compared with 100,000 simulated skies.'
    ),
    image: '/imagery/planck-smica.jpg',
    code: `${REPO}/tree/main/campaigns/cmb-hawking`,
    plan: `${REPO}/blob/main/campaigns/cmb-hawking/anomalies/PREREG_ANOMALIAS_v2.md`,
    doi: '10.5281/zenodo.24908847',
  },
  {
    id: 'pantheon-step',
    area: t('Expansão', 'Expansion'),
    state: 'done',
    title: t('Degrau de calibração nas supernovas do Pantheon+', 'A calibration step in the Pantheon+ supernovae'),
    summary: t(
      'Busca por uma mudança abrupta no brilho padronizado em 62 cortes de redshift, comparada com 10 mil simulações.',
      'A search for an abrupt change in standardised brightness at 62 redshift cuts, compared with 10,000 simulations.'
    ),
    image: '/images/pantheon-volume.jpg',
    doi: '10.5281/zenodo.23934478',
  },
  {
    id: 'camb-next',
    area: t('Códigos de cosmologia', 'Cosmology codes'),
    state: 'done',
    title: t('CAMB Next: cada cálculo do CAMB com seu manifesto', 'CAMB Next: every CAMB run with its manifest'),
    summary: t(
      'Pacote em Python que registra versão, parâmetros e resultado de cada cálculo do CAMB 1.6.6. Os espectros foram comparados com o CLASS 3.4.5 em cinco cosmologias, com TT dentro de 0,18 %, EE de 0,37 % e TE de 0,24 % entre l = 30 e 2500.',
      'A Python package that records version, parameters and result of each CAMB 1.6.6 calculation. The spectra were compared with CLASS 3.4.5 in five cosmologies, with TT within 0.18 per cent, EE within 0.37 per cent and TE within 0.24 per cent for l = 30 to 2500.'
    ),
    image: '/observatory/sky/tt.svg',
    code: `${REPO}/tree/main/campaigns/camb-next`,
    doi: '10.5281/zenodo.24914948',
  },
  {
    id: 'm31',
    area: t('Grupo Local', 'Local Group'),
    state: 'running',
    title: t('O movimento próprio de Andrômeda com o Gaia DR4', 'The proper motion of Andromeda with Gaia DR4'),
    summary: t(
      'Supergigantes azuis do disco de Andrômeda usadas para medir o movimento da galáxia no céu.',
      'Blue supergiants in the disc of Andromeda used to measure the motion of the galaxy on the sky.'
    ),
    image: '/imagery/m31-unwise.jpg',
    doi: '10.5281/zenodo.24914787',
  },
  {
    id: 'lenses',
    area: t('Lentes gravitacionais', 'Gravitational lenses'),
    state: 'running',
    title: t('Lentes gravitacionais ainda não catalogadas', 'Gravitational lenses not yet catalogued'),
    summary: t(
      'Busca em metade do céu. A outra metade fica guardada para o teste final.',
      'A search over half of the sky. The other half is kept aside for the final test.'
    ),
    image: '/imagery/abell370-ls.jpg',
  },
];

export const CAMPAIGN_STATE: Record<CampaignState, Localized> = {
  done: t('Concluída', 'Finished'),
  null: t('Concluída, sem detecção', 'Finished, no detection'),
  running: t('Em andamento', 'In progress'),
};

export const IMAGE_CREDITS = t(
  'Créditos de imagem · Planck SMICA (ESA e Planck Collaboration), supernovas Pantheon+ (Scolnic et al.), espectro TT observado de Planck, ACT e SPT (NASA LAMBDA), Andrômeda no infravermelho (unWISE, NASA/JPL-Caltech) e Abell 370 (DESI Legacy Imaging Surveys DR10).',
  'Image credits · Planck SMICA (ESA and the Planck Collaboration), Pantheon+ supernovae (Scolnic et al.), observed TT spectrum from Planck, ACT and SPT (NASA LAMBDA), Andromeda in the infrared (unWISE, NASA/JPL-Caltech) and Abell 370 (DESI Legacy Imaging Surveys DR10).'
);
