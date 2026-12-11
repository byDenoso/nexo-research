import type {Locale} from '@/lib/i18n';
import type {Line} from '@/lib/schemas';

const labs: Record<Line,string> = {
  expansion:'expansao', models:'energia-escura', probes:'estruturas', galaxies:'lentes',
  'local-group':'orbitas', anomalies:'', reproducibility:''
};

export function SchoolLink({locale, lines, title}: {locale: Locale; lines: Line[]; title: string}) {
  const pt = locale === 'pt';
  const lab = /CMB|Planck|microwave|micro-ondas/i.test(title) ? 'cmb'
    : /dark matter|matéria escura/i.test(title) ? 'rotacao'
    : /energia escura|dark energy/i.test(title) ? 'energia-escura'
    : labs[lines[0]!] ?? '';
  return <aside className="journal-school">
    <span>Cosmos do Zero</span>
    <a href={'https://cosmos-do-zero.vercel.app/laboratorios/' + (lab ? lab+'/' : '')}>
      {pt ? 'Entenda a física no laboratório' : 'Explore the physics in the lab (Portuguese)'} ↗
    </a>
    <small>{pt ? 'Simulação didática com parâmetros ajustáveis.' : 'Educational simulation with adjustable parameters.'}</small>
  </aside>;
}
