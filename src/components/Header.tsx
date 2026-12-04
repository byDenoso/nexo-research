import Link from 'next/link';
import {D, tr} from '@/lib/dict';
import {NAV_ROUTES, type Locale} from '@/lib/i18n';
import {getCatalogueIndex} from '@/lib/catalogue-index';
import {getPublications, getResults} from '@/lib/data';
import {href} from '@/lib/seo';
import {SiteMenu} from './SiteMenu';
import {BrandWordmark} from './BrandWordmark';
import {ThemeToggle} from './ThemeToggle';
import {LanguageSwitch} from './LanguageSwitch';

const primary = ['research', 'about'] as const;
const menuRoutes = NAV_ROUTES.filter(route => route !== 'publications');
function label(route: typeof NAV_ROUTES[number], locale: Locale) {
  if (route === 'data') return locale === 'pt' ? 'Dados e métodos' : 'Data & Methods';
  if (route === 'results') return locale === 'pt' ? 'Explorar resultados' : 'Explore results';
  return tr(D.nav[route], locale);
}

export function Header({locale}: {locale: Locale}) {
  const living = locale === 'pt' ? 'Resultado vivo' : 'Living result';
  const pt = locale === 'pt';
  const sections = [
    {href: href(locale), label: pt ? 'Início' : 'Home'},
    {href: href(locale, '/resultado-vivo'), label: living},
    {href: href(locale, '/observatorio'), label: pt ? 'Observatórios' : 'Observatories'},
    {href: href(locale, '/autor'), label: 'Dener Pereira'},
    ...menuRoutes.map(route => ({href: href(locale, '/' + route), label: label(route, locale)})),
  ];
  const shortcuts = [
    {href: href(locale, '/observatorio#estruturas'), label: 'DESI × eROSITA'},
    {href: href(locale, '/observatorio#cmb'), label: pt ? 'Planck · radiação cósmica de fundo' : 'Planck · cosmic microwave background'},
    {href: href(locale, '/research/local-group'), label: pt ? 'Via Láctea e Andrômeda' : 'Milky Way and Andromeda'},
    {href: href(locale, '/resultado-vivo#expansao-em-etapas'), label: pt ? 'Experimento de expansão' : 'Expansion experiment'},
    {href: href(locale, '/data#atlas'), label: pt ? 'Estado do atlas Pantheon+' : 'Pantheon+ atlas status'},
    {href: 'https://cosmos.denerpereira.com.br/', label: 'Cosmos do Zero'},
  ];
  const subjects = [
    {href: href(locale, '/objects/gn1242645'), label: 'GN1242645 · JWST / JADES'},
    {href: href(locale, '/research/local-group'), label: pt ? 'M31 · Andrômeda / Gaia' : 'M31 · Andromeda / Gaia'},
    {href: href(locale, '/results?survey=DESI%20DR2%20BAO'), label: 'DESI DR2 · BAO'},
    {href: href(locale, '/observatorio#cmb'), label: 'Planck · CMB / SMICA'},
  ];
  const papers = getPublications()
    .filter(paper => paper.publicAuthorized && !['pantheon-transition', 'pantheon-redshift-step'].includes(paper.id))
    .map(paper => ({href: href(locale, '/publications') + '#' + paper.id, label: paper.title, terms: pt ? 'artigo manuscrito paper ' + paper.venue : 'paper manuscript ' + paper.venue}));
  const questions = getCatalogueIndex(getResults()).map(family => ({
    href: href(locale, '/results/families/' + family.slugs[locale]),
    label: family.title[pt ? 'pt-BR' : 'en'],
    terms: pt ? 'pergunta' : 'question',
  }));
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <BrandWordmark locale={locale} />
        <nav aria-label={tr(D.navigation, locale)} className="primary-nav">
          <ul role="list">
            {primary.map(route => <li key={route}><Link href={href(locale, '/' + route)} prefetch={false}>{label(route, locale)}</Link></li>)}
            <li><Link href={href(locale, '/observatorio')} prefetch={false}>{pt ? 'Observatórios' : 'Observatories'}</Link></li>
          </ul>
        </nav>
        <div className="header-controls">
          <Link className="header-living" href={href(locale, '/results')} prefetch={false}>{label('results', locale)}</Link>
          <LanguageSwitch locale={locale} />
          <ThemeToggle label={tr(D.theme, locale)} />
          <SiteMenu locale={locale} sections={sections} tools={shortcuts} searchGroups={[
            {title: pt ? 'Objetos e sondas' : 'Objects and probes', links: subjects},
            {title: pt ? 'Perguntas de pesquisa' : 'Research questions', links: questions},
            {title: pt ? 'Artigos e manuscritos' : 'Papers and manuscripts', links: papers},
          ]} />
        </div>
      </div>
    </header>
  );
}
