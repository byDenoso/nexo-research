import type {Localized} from './i18n';

const REPO = 'https://github.com/byDenoso/nexo-campaigns';

export type CampaignState = 'done' | 'null' | 'running';
export type Campaign = {
  id: string;
  area: Localized;
  state: CampaignState;
  title: Localized;
  question: Localized;
  reading: Localized;
  caption: Localized;
  related?: string;
  summary: Localized;
  image: string;
  code?: string;
  plan?: string;
  doi?: string;
};

const t = (pt: string, en: string): Localized => ({'pt-BR': pt, en});

// The home page shows the first entries, so ongoing work comes first.
export const CAMPAIGNS: readonly Campaign[] = [
  {
    id: 'tnos',
    question: t('O que ainda falta encontrar além de Netuno?', 'What is still to be found beyond Neptune?'),
    reading: t('Um objeto além de Netuno anda tão devagar que, numa foto só, parece uma estrela. Ele se revela quando comparamos noites diferentes. As posições e as órbitas dos objetos enviados ficam reservadas até sair a designação.', 'An object beyond Neptune moves so slowly that it looks like a star in a single exposure. Comparing different nights gives it away. The positions and orbits of the objects we sent are withheld until they are designated.'),
    caption: t('Os objetos já catalogados além de Netuno, vistos de cima do Sistema Solar, com a órbita de Netuno em azul. Dados do Minor Planet Center.', 'Catalogued objects beyond Neptune, seen from above the Solar System, with the orbit of Neptune in blue. Data from the Minor Planet Center.'),
    area: t('Objetos transnetunianos', 'Trans-Neptunian objects'),
    state: 'running',
    title: t('Objetos além de Netuno em imagens já feitas', 'Objects beyond Neptune in existing images'),
    summary: t(
      'Busca por pontos que se movem devagar em imagens públicas de telescópios. Cinco objetos já foram enviados ao Minor Planet Center e aguardam designação.',
      'A search for slow-moving points in public telescope images. Five objects have been sent to the Minor Planet Center and await designation.'
    ),
    image: '/imagery/tno-belt.webp',
  },
  {
    id: 'planet-nine',
    question: t('Existe um planeta desconhecido além de Netuno?', 'Is there an unknown planet beyond Neptune?'),
    reading: t('Alguns objetos muito distantes parecem ter órbitas alinhadas, e um planeta ainda não visto poderia explicar isso. Testamos se o alinhamento pode vir apenas dos lugares para onde os telescópios apontaram. Também procuramos o planeta em imagens públicas. Até agora, ele não apareceu.', 'Some very distant objects seem to have aligned orbits, and an unseen planet could explain it. We test whether the alignment could come only from where telescopes have pointed. We also look for the planet in public images. It has not turned up so far.'),
    caption: t('Órbitas de 27 objetos conhecidos que nunca chegam perto de Netuno, cuja órbita é o círculo azul no centro. Dados do Minor Planet Center.', 'Orbits of 27 known objects that never come close to Neptune, whose orbit is the blue circle at the centre. Data from the Minor Planet Center.'),
    area: t('Planeta 9', 'Planet Nine'),
    state: 'running',
    title: t('O Planeta 9 nas órbitas e nas imagens', 'Planet Nine in orbits and in images'),
    summary: t(
      'Um teste do alinhamento das órbitas mais distantes do Sistema Solar e uma busca pelo planeta em imagens públicas.',
      'A test of the alignment of the most distant orbits in the Solar System and a search for the planet in public images.'
    ),
    image: '/imagery/distant-orbits.webp',
  },
  {
    id: 'neutron-stars',
    question: t('Há estrelas de nêutrons escondidas ao lado de estrelas comuns?', 'Are neutron stars hiding beside ordinary stars?'),
    reading: t('Uma estrela de nêutrons sem pulsos detectados quase não aparece nas observações. Mas ela puxa a estrela vizinha, e o Gaia mede esse balanço. A massa da companheira ajuda a distinguir uma estrela de nêutrons de uma anã branca. A análise está em andamento.', 'A neutron star with no detected pulses barely shows up in observations. But it pulls on the star beside it, and Gaia measures that wobble. The mass of the companion helps tell a neutron star from a white dwarf. The analysis is ongoing.'),
    caption: t('Esquema de uma estrela visível e uma companheira escura em torno do centro de massa comum, fora de escala. NEXO Research Institute.', 'Sketch of a visible star and a dark companion around their common centre of mass, not to scale. NEXO Research Institute.'),
    area: t('Estrelas de nêutrons', 'Neutron stars'),
    state: 'running',
    title: t('Companheiras escuras no Gaia DR4', 'Dark companions in Gaia DR4'),
    summary: t(
      'Busca por companheiras que não brilham em pares de estrelas medidos pelo Gaia.',
      'A search for companions that give off no visible light in pairs of stars measured by Gaia.'
    ),
    image: '/imagery/dark-companion.webp',
  },
  {
    id: 'transients',
    question: t('O que aparece e some no céu?', 'What appears and fades in the sky?'),
    reading: t('Comparamos observações do mesmo lugar feitas em datas diferentes. A mudança pode vir de uma supernova, de uma estrela em erupção ou de um buraco negro engolindo matéria. Também pode ser defeito da imagem, por isso cada caso é conferido em outros catálogos.', 'We compare observations of the same place taken on different dates. A change may come from a supernova, a star in outburst or a black hole swallowing matter. It may also be an image defect, so each case is checked against other catalogues.'),
    caption: t('Campo do James Webb com transientes já publicados, marcados por círculos. NASA, ESA, CSA, STScI e JADES.', 'James Webb field with published transients marked by circles. NASA, ESA, CSA, STScI and JADES.'),
    related: '/research/galaxies',
    area: t('Transientes', 'Transients'),
    state: 'running',
    title: t('Explosões e fontes que mudam de brilho', 'Explosions and sources that change in brightness'),
    summary: t(
      'Comparação de datas diferentes em dados públicos do James Webb, do ZTF e de levantamentos em rádio.',
      'A comparison of different dates in public data from James Webb, ZTF and radio surveys.'
    ),
    image: '/imagery/jades-transients-wide.webp',
  },
  {
    id: 'm31',
    question: t('Como medir o movimento de Andrômeda no céu?', 'How can we measure Andromeda’s motion across the sky?'),
    reading: t('Para estimar o movimento do centro da galáxia, precisamos separar a rotação do disco do deslocamento comum às estrelas. A campanha segue em andamento.', 'To estimate the motion of the galaxy’s centre, the analysis must separate disc rotation from the common motion of the stars. The campaign is ongoing.'),
    caption: t('Andrômeda no infravermelho. unWISE, NASA/JPL-Caltech.', 'Andromeda in the infrared. unWISE, NASA/JPL-Caltech.'),
    related: '/research/local-group#grupo-local',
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
    id: 'cmb-hawking',
    question: t('Há pontos de Hawking no céu observado pelo Planck?', 'Are there Hawking points in the Planck sky?'),
    reading: t('Os testes não detectaram um excesso que distinguisse o mapa observado dos céus simulados. O alcance do resultado depende dos perfis e das escalas angulares testados.', 'The tests found no excess that distinguished the observed map from simulated skies. The result is limited to the profiles and angular scales tested.'),
    caption: t('Temperatura da radiação de fundo no mapa SMICA. ESA e Planck Collaboration.', 'Microwave background temperature in the SMICA map. ESA and the Planck Collaboration.'),
    related: '/observatorio#cmb',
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
    id: 'lenses',
    question: t('Que lentes gravitacionais escaparam aos catálogos?', 'Which gravitational lenses have escaped the catalogues?'),
    reading: t('A forma de um arco é uma pista. Procuramos imagens da mesma fonte com cores e estruturas compatíveis. A segunda metade do céu permanece reservada para avaliar o método.', 'An arc is a clue. We look for images of the same source with consistent colours and structure. The second half of the sky is reserved to evaluate the method.'),
    caption: t('Abell 370, campo de referência para lentes. DESI Legacy Imaging Surveys DR10.', 'Abell 370, a reference lensing field. DESI Legacy Imaging Surveys DR10.'),
    related: '/research/galaxies',
    area: t('Lentes gravitacionais', 'Gravitational lenses'),
    state: 'running',
    title: t('Lentes gravitacionais ainda não catalogadas', 'Gravitational lenses not yet catalogued'),
    summary: t(
      'Busca em metade do céu. A outra metade fica guardada para o teste final.',
      'A search over half of the sky. The other half is kept aside for the final test.'
    ),
    image: '/imagery/abell370-ls.jpg',
  },
  {
    id: 'pantheon-step',
    question: t('O brilho das supernovas muda de forma abrupta?', 'Does supernova brightness change abruptly?'),
    reading: t('Em 6.480 das 10.000 simulações sem degrau, o sinal igualou ou superou o observado. Essa frequência mede a chance de uma flutuação tão forte na busca pelos 62 cortes.', 'In 6,480 of 10,000 simulations with no step, the signal matched or exceeded the observed one. This frequency accounts for the search across all 62 cuts.'),
    caption: t('Supernovas da compilação Pantheon+. Scolnic et al.', 'Supernovae from the Pantheon+ compilation. Scolnic et al.'),
    related: '#featured-result',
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
    question: t('Quanto os cálculos de CAMB e CLASS concordam?', 'How closely do CAMB and CLASS agree?'),
    reading: t('A maior diferença relativa reportada foi de 0,37% no espectro EE. A comparação cobre cinco cosmologias. O gráfico ao lado mostra observações independentes da comparação dos códigos.', 'The largest reported relative difference was 0.37% for EE. The comparison covers five cosmologies. The illustration shows observations separate from this code comparison.'),
    caption: t('Espectro TT observado por Planck, ACT e SPT. NASA LAMBDA.', 'Observed TT spectrum from Planck, ACT and SPT. NASA LAMBDA.'),
    related: '/observatorio#espectros',
    area: t('Códigos de cosmologia', 'Cosmology codes'),
    state: 'done',
    title: t('CAMB Next registra as condições de cada cálculo', 'CAMB Next records the settings of each run'),
    summary: t(
      'Pacote em Python que registra versão, parâmetros e resultado de cada cálculo do CAMB 1.6.6. Os espectros foram comparados com o CLASS 3.4.5 em cinco cosmologias, com TT dentro de 0,18 %, EE de 0,37 % e TE de 0,24 % entre l = 30 e 2500.',
      'A Python package that records version, parameters and result of each CAMB 1.6.6 calculation. The spectra were compared with CLASS 3.4.5 in five cosmologies, with TT within 0.18 per cent, EE within 0.37 per cent and TE within 0.24 per cent for l = 30 to 2500.'
    ),
    image: '/observatory/sky/tt.svg',
    code: `${REPO}/tree/main/campaigns/camb-next`,
    doi: '10.5281/zenodo.24914948',
  },
];

export const CAMPAIGN_STATE: Record<CampaignState, Localized> = {
  done: t('Concluída', 'Finished'),
  null: t('Concluída, sem detecção', 'Finished, no detection'),
  running: t('Em andamento', 'In progress'),
};

export const IMAGE_CREDITS = t(
  'Créditos de imagem · Planck SMICA (ESA e Planck Collaboration), supernovas Pantheon+ (Scolnic et al.), espectro TT observado de Planck, ACT e SPT (NASA LAMBDA), Andrômeda no infravermelho (unWISE, NASA/JPL-Caltech), Abell 370 (DESI Legacy Imaging Surveys DR10), objetos e órbitas além de Netuno (dados do Minor Planet Center) e transientes do campo JADES (NASA, ESA, CSA e STScI).',
  'Image credits · Planck SMICA (ESA and the Planck Collaboration), Pantheon+ supernovae (Scolnic et al.), observed TT spectrum from Planck, ACT and SPT (NASA LAMBDA), Andromeda in the infrared (unWISE, NASA/JPL-Caltech), Abell 370 (DESI Legacy Imaging Surveys DR10), objects and orbits beyond Neptune (data from the Minor Planet Center) and transients in the JADES field (NASA, ESA, CSA and STScI).'
);
