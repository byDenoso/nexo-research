import Link from 'next/link';
import {notFound} from 'next/navigation';
import {getProfile} from '@/lib/data';
import {isLocale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';

type Props = {params: Promise<{locale: string}>};
export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '/autor', 'Dener Pereira', locale === 'pt' ? 'Graduando em Física na UFRJ e pesquisador responsável pelo NEXO.' : 'Physics undergraduate at UFRJ and research lead at NEXO.') : {};
}
export default async function AuthorPage({params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const pt = locale === 'pt';
  const profile = getProfile();
  return <article className="wrap institute-page">
    <header><p className="institute-kicker">{pt ? 'Pesquisador responsável' : 'Research lead'}</p>
      <h1>{profile.name}</h1><p className="institute-intro">{pt ? 'Graduando em Física na Universidade Federal do Rio de Janeiro (UFRJ). Dirige o NEXO Research, instituto independente de pesquisa em cosmologia e astrofísica.' : 'Physics undergraduate at the Federal University of Rio de Janeiro (UFRJ). He leads NEXO Research, an independent research institute in cosmology and astrophysics.'}</p></header>
    <section><h2>{pt ? 'Pesquisa' : 'Research'}</h2><p>{pt ? 'Investiga como a calibração das supernovas e a escala acústica do Universo primordial afetam as medidas da expansão cósmica. O trabalho também abrange a dinâmica do Grupo Local e a análise de catálogos astronômicos.' : 'He studies how supernova calibration and the early Universe’s acoustic scale affect measurements of cosmic expansion. His work also covers Local Group dynamics and the analysis of astronomical catalogues.'}</p>
      <div className="institute-links"><Link href={href(locale, '/research/expansion')}>{pt ? 'Energia escura e H₀' : 'Dark energy and H₀'}</Link><Link href={href(locale, '/publications')}>{pt ? 'Publicações' : 'Publications'}</Link></div></section>
    <section><h2>{pt ? 'Identificação e contato' : 'Research profile and contact'}</h2><dl className="profile-list">
      <div><dt>ORCID</dt><dd><a href={profile.profileUrl ?? undefined}>{profile.orcid}</a></dd></div>
      {profile.email && <div><dt>{pt ? 'Contato' : 'Contact'}</dt><dd><a href={'mailto:' + profile.email}>{profile.email}</a></dd></div>}</dl></section>
  </article>;
}
