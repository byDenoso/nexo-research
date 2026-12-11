import type {Locale} from '@/lib/i18n';
import type {Line} from '@/lib/schemas';
import {Arrow} from './Arrow';

const labs = {
  expansao: ['Expansão cósmica','Cosmic expansion','Mude a distância de uma galáxia e observe como varia sua velocidade de recessão.','Change a galaxy’s distance and see how its recession velocity changes.'],
  'energia-escura':['Energia escura','Dark energy','Varie a pressão da energia escura e observe quando a expansão acelera.','Vary the pressure of dark energy and see when expansion accelerates.'],
  estruturas:['Formação de estruturas','Structure formation','Aproxime partículas para explorar a relação entre separação e densidade.','Move particles closer together to explore the link between separation and density.'],
  lentes:['Lentes gravitacionais','Gravitational lensing','Desloque a fonte atrás de uma lente e observe como as imagens se separam.','Move a source behind a lens and watch the images separate.'],
  orbitas:['Mecânica orbital','Orbital motion','Mude a forma da órbita e descubra onde um planeta ganha velocidade.','Change an orbit’s shape and find where a planet speeds up.'],
  cmb:['Radiação primordial','Primordial radiation','Compare o espectro da radiação de fundo em diferentes temperaturas.','Compare the background radiation spectrum at different temperatures.'],
  rotacao:['Matéria escura','Dark matter','Compare a contribuição das estrelas e a de um halo para a rotação da galáxia.','Compare how stars and a halo contribute to the rotation of a galaxy.']
} as const;
const byLine:Partial<Record<Line,keyof typeof labs>>={expansion:'expansao',models:'energia-escura',probes:'estruturas',galaxies:'estruturas','local-group':'orbitas'};

export function SchoolLink({locale,lines,title}: {locale:Locale;lines:Line[];title:string}) {
  const pt=locale==='pt';
  const lab=/lentes? gravitacio|gravitational lens/i.test(title)?'lentes'
    : /CMB|Planck|microwave|micro-ondas/i.test(title)?'cmb'
    : /dark matter|matéria escura/i.test(title)?'rotacao'
    : /energia escura|dark energy|w₀|\bCPL\b/i.test(title)?'energia-escura'
    : byLine[lines[0]!];
  const copy=lab && labs[lab];
  return <aside className="journal-school">
    <span>Cosmos do Zero · {pt?'Simulação didática':'Educational simulation in Portuguese'}</span>
    <a href={'https://cosmos-do-zero.vercel.app/laboratorios/'+(lab?lab+'/':'')}>
      {copy?copy[pt?0:1]:pt?'Laboratórios de astronomia':'Astronomy labs'} <Arrow out />
    </a>
    <p>{copy?copy[pt?2:3]:pt?'Explore os modelos físicos nos laboratórios interativos.':'Explore physical models in interactive laboratories.'}</p>
    <small>{pt?'O laboratório ilustra a física. As observações e os ajustes desta análise estão nas fontes do NEXO.':'The laboratory illustrates the physics. See the NEXO sources for the observations and fits used here.'}</small>
  </aside>;
}
