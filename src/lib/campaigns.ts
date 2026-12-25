import {counts, fields, number, week, eclipsing} from './astro-week.ts';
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
    question: t('Como encontrar um objeto além de Netuno?', 'How do we find an object beyond Neptune?'),
    reading: t(
      'Numa imagem isolada, um objeto transnetuniano (TNO) pode parecer uma estrela. Quando comparamos noites diferentes, o ponto muda de posição em relação às estrelas. Ajustamos uma órbita e procuramos o objeto onde ela prevê que ele estaria em outras imagens.',
      'In one image, a trans-Neptunian object (TNO) can look like a star. Compare different nights and it shifts against the stars. We fit an orbit and look for the object where that orbit predicts it should appear in other images.'
    ),
    caption: t('Objetos já catalogados além de Netuno, em projeção sobre o plano do Sistema Solar. A órbita de Netuno aparece em azul. Dados do Minor Planet Center.', 'Catalogued objects beyond Neptune projected onto the plane of the Solar System. The blue ring marks Neptune’s orbit. Data from the Minor Planet Center.'),
    area: t('Objetos transnetunianos', 'Trans-Neptunian objects'),
    state: 'running',
    title: t('Busca de TNOs no arquivo do CFHT', 'TNO search in the CFHT archive'),
    summary: t(
      `Selecionamos ${counts.tnos} candidatos em ${fields} campos do telescópio Canadá–França–Havaí (CFHT). A contagem exclui os objetos que já tinham identificação no catálogo consultado.`,
      `We selected ${counts.tnos} candidates in ${fields} fields from the Canada–France–Hawaii Telescope (CFHT). The count excludes objects identified in the catalogue we checked.`
    ),
    image: '/imagery/tno-belt.webp',
  },
  {
    id: 'quadruples',
    question: t('Como reconhecer quatro estrelas em dois pares?', 'How can we recognise four stars in two pairs?'),
    reading: t(
      'Quando uma estrela passa à frente de outra, o brilho do par diminui. Dois ritmos de eclipses no mesmo ponto do céu sugerem dois pares. Em outra busca, procuramos dois pontos separados que se movem juntos e apresentam sinais de uma companheira em cada um.',
      'When one star passes in front of another, the pair dims. Two eclipse rhythms at the same spot in the sky suggest two pairs. In a separate search we looked for two sources moving together, each showing signs of a companion.'
    ),
    caption: t('Esquema de um sistema quádruplo. Cada par tem sua própria órbita e os dois pares giram em torno de um centro de massa comum. NEXO, fora de escala.', 'Diagram of a quadruple system. Each pair has its own orbit and both pairs orbit a common centre of mass. NEXO, not to scale.'),
    area: t('Sistemas quádruplos', 'Quadruple systems'),
    state: 'running',
    title: t('Estrelas quádruplas no OGLE e no Gaia', 'Quadruple stars in OGLE and Gaia'),
    summary: t(
      `Dos ${number(counts.quadruples,'pt')} sistemas candidatos, ${eclipsing} apresentam dois sinais de eclipses. Outros ${week.quadruples.widePairs} são pares separados no céu, com indícios de que cada componente seja uma binária.`,
      `Of the ${number(counts.quadruples,'en')} candidates, ${eclipsing} show two sets of eclipses. The other ${week.quadruples.widePairs} are wide pairs with evidence that each component is itself a binary.`
    ),
    image: '/imagery/two-binaries.svg',
  },
  {
    id: 'dusty-giants',
    question: t('Por que algumas estrelas gigantes giram tão depressa?', 'Why do some giant stars spin so fast?'),
    reading: t(
      'Ao se expandir, uma estrela tende a girar mais devagar. Uma companheira próxima pode acelerar esse giro. Outra possibilidade é que a gigante tenha engolido um corpo em órbita. A poeira ao redor da estrela pode guardar pistas desse processo.',
      'Stars tend to spin more slowly as they expand. A close companion can spin a giant up. Another possibility is that the giant swallowed an orbiting body. Dust around the star may hold clues to that process.'
    ),
    caption: t('Ilustração esquemática de uma estrela gigante e da poeira ao seu redor. NEXO, fora de escala.', 'Schematic view of a giant star and surrounding dust. NEXO, not to scale.'),
    area: t('Gigantes com poeira', 'Dusty giants'),
    state: 'running',
    title: t('Rotação e poeira em estrelas gigantes', 'Rotation and dust around giant stars'),
    summary: t(
      `Identificamos poeira em ${counts['dusty-giants']} das ${number(week.giants.rapidNoCloseCompanionDetected.sample,'pt')} gigantes de rotação rápida sem companheira próxima detectada. Entre as que têm uma companheira próxima, apenas uma apresentou o sinal.`,
      `We found dust around ${counts['dusty-giants']} of ${number(week.giants.rapidNoCloseCompanionDetected.sample,'en')} rapidly rotating giants with no detected close companion. Only one rapid rotator with a close companion showed the signal.`
    ),
    image: '/imagery/dusty-giant.svg',
  },
  {
    id: 'compact-red',
    question: t('Quantas fontes vermelhas podem estar no Universo jovem?', 'How many red sources could lie in the early Universe?'),
    reading: t(
      'A gravidade de aglomerados de galáxias amplia a luz de fontes distantes. Nas imagens do telescópio James Webb, procuramos pontos vermelhos e compactos cujas cores sugerem um desvio para o vermelho acima de 7. Galáxias mais próximas com poeira e supernovas podem produzir cores parecidas.',
      'The gravity of galaxy clusters magnifies light from distant sources. We searched James Webb Space Telescope images for compact red sources whose colours suggest a redshift above 7. Nearer dusty galaxies and supernovae can have similar colours.'
    ),
    caption: t('Campo de referência do Webb, JADES-GS-z14-0. A contagem usa outros campos, na direção de aglomerados. NASA, ESA, CSA, J. Olmsted (STScI), S. Carniani (Scuola Normale Superiore) e JADES.', 'Webb reference field, JADES-GS-z14-0. The counts come from separate fields towards clusters. NASA, ESA, CSA, J. Olmsted (STScI), S. Carniani (Scuola Normale Superiore) and JADES.'),
    area: t('Universo jovem', 'Early Universe'),
    state: 'running',
    title: t('Fontes vermelhas compactas no Webb', 'Compact red sources in Webb images'),
    summary: t(
      `Em ${week.compactRed.firstSample.clusterFields} campos de aglomerados, selecionamos ${counts['compact-red']} candidatas com base nas cores. Entre os cenários testados, a maior média prevista de fontes que imitam essas cores foi ${number(week.compactRed.firstSample.upperModelMean,'pt',2)}.`,
      `We selected ${counts['compact-red']} candidates by colour in ${week.compactRed.firstSample.clusterFields} galaxy cluster fields. Across the scenarios tested, the highest predicted mean number of sources mimicking those colours was ${number(week.compactRed.firstSample.upperModelMean,'en',2)}.`
    ),
    image: '/images/jades-gs-z14-0-field.jpg',
    related: '/research/galaxies',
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
  'Créditos de imagem · Planck SMICA (ESA e Planck Collaboration), supernovas Pantheon+ (Scolnic et al.), espectro TT observado de Planck, ACT e SPT (NASA LAMBDA), Andrômeda no infravermelho (unWISE, NASA/JPL-Caltech), Abell 370 (DESI Legacy Imaging Surveys DR10), objetos e órbitas além de Netuno (dados do Minor Planet Center), estrelas em esquema (NEXO) e campos JADES (NASA, ESA, CSA, STScI, J. Olmsted, S. Carniani e JADES).',
  'Image credits · Planck SMICA (ESA and the Planck Collaboration), Pantheon+ supernovae (Scolnic et al.), observed TT spectrum from Planck, ACT and SPT (NASA LAMBDA), Andromeda in the infrared (unWISE, NASA/JPL-Caltech), Abell 370 (DESI Legacy Imaging Surveys DR10), objects and orbits beyond Neptune (data from the Minor Planet Center), stellar diagrams (NEXO) and JADES fields (NASA, ESA, CSA, STScI, J. Olmsted, S. Carniani and JADES).'
);
