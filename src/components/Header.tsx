import Link from 'next/link';
import {D, tr} from '@/lib/dict';
import {NAV_ROUTES, type Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';
import {SiteMenu} from './SiteMenu';
import {BrandWordmark} from './BrandWordmark';
import {ThemeToggle} from './ThemeToggle';
import {LanguageSwitch} from './LanguageSwitch';

const primary = ['research', 'campaigns', 'about'] as const;
function label(route: typeof NAV_ROUTES[number], locale: Locale) {
  if (route === 'data') return locale === 'pt' ? 'Dados e métodos' : 'Data & Methods';
  if (route === 'results') return locale === 'pt' ? 'Explorar resultados' : 'Explore results';
  if (route === 'about') return locale === 'pt' ? 'Instituto' : 'Institute';
  return tr(D.nav[route], locale);
}

export function Header({locale}: {locale: Locale}) {
  const living = locale === 'pt' ? 'Resultado Vivo' : 'Living result';
  const pt = locale === 'pt';
  const anchors:Partial<Record<(typeof NAV_ROUTES)[number] | 'observatorio',string>>={research:'#programmes',campaigns:'#campaigns',about:'#institute',results:'#latest',observatorio:'#observing-title'};
  const sections = [
    {href: href(locale), label: pt ? 'Início' : 'Home'},
    {href: href(locale, '/resultado-vivo'), label: living},
    {href: href(locale, '/autor'), label: 'Dener Pereira'},
    ...NAV_ROUTES.filter(route => route !== 'results' && route !== 'campaigns').map(route => ({href: href(locale, anchors[route] ?? '/'+route), label: label(route, locale)})),
  ];
  const shortcuts = [
    {href: href(locale, anchors.results), label: label('results',locale)},
    {href: href(locale, anchors.campaigns), label: label('campaigns', locale)},
    {href: href(locale, '/publications'), label: tr(D.nav.publications, locale)},
    {href: href(locale, '/results'), label: pt?'Busca e filtros':'Search and filters'},
    {href: href(locale, '/research'), label: pt?'Linhas de pesquisa':'Research areas'},
    {href: href(locale, anchors.observatorio), label: pt ? 'Observatórios' : 'Observatories'},
    {href: href(locale, '#archive'), label: pt?'Arquivo de resultados':'Results archive'},
    {href: href(locale, '/resultado-vivo#expansao-em-etapas'), label: pt ? 'Experimento de expansão' : 'Expansion experiment'},
    {href: href(locale, '/data#atlas'), label: pt ? 'Atlas de supernovas' : 'Supernova atlas'},
    {href: 'https://cosmos.denerpereira.com.br/', label: 'Cosmos do Zero'},
  ];
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <BrandWordmark locale={locale} />
        <nav aria-label={tr(D.navigation, locale)} className="primary-nav">
          <ul role="list">
            {primary.map(route => <li key={route}><Link href={href(locale, anchors[route] ?? '/'+route)} prefetch={false}>{label(route, locale)}</Link></li>)}
            <li><Link href={href(locale, anchors.observatorio)} prefetch={false}>{pt ? 'Observatórios' : 'Observatories'}</Link></li>
            <li className="nav-publications"><Link href={href(locale,'/publications')} prefetch={false}>{tr(D.nav.publications, locale)}</Link></li>
          </ul>
        </nav>
        <div className="header-controls">
          <Link className="header-living" aria-label={label('results', locale)} href={href(locale, anchors.results)} prefetch={false}>{pt ? 'Resultados' : 'Results'}</Link>
          <LanguageSwitch locale={locale} />
          <ThemeToggle label={tr(D.theme, locale)} />
          <SiteMenu locale={locale} sections={sections} tools={shortcuts} />
        </div>
      </div>
    </header>
  );
}
