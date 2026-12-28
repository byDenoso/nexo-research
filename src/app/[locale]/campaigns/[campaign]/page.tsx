import '@/app/documents.css';
import {atlasSrcSet} from '@/lib/atlas-images';
import {FieldPreview} from '@/components/FieldSurface';
import {Findings} from '@/components/AstroWeek';
import {OrbitLab} from '@/components/OrbitLab';
import {isTopic} from '@/lib/astro-week';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import {Arrow} from '@/components/Arrow';
import {CampaignLinks} from '@/components/CampaignCards';

import styles from '@/components/CampaignCards.module.css';
import {CAMPAIGNS, CAMPAIGN_STATE} from '@/lib/campaigns';
import {isLocale, LOCALES, pick} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';

type Props = {params: Promise<{locale:string; campaign:string}>};
export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.flatMap(locale =>
  CAMPAIGNS.map(c => ({locale,campaign:c.id})));

export async function generateMetadata({params}: Props) {
  const {locale,campaign} = await params;
  const study = CAMPAIGNS.find(c => c.id === campaign);
  if (!isLocale(locale) || !study) return {};
  return pageMeta(locale, '/campaigns/'+campaign, pick(study.question,locale), pick(study.summary,locale));
}

export default async function CampaignPage({params}: Props) {
  const {locale,campaign} = await params;
  const study = CAMPAIGNS.find(c => c.id === campaign);
  if (!isLocale(locale) || !study) notFound();
  const pt = locale === 'pt';
  const image = <img draggable={false} src={study.image} srcSet={atlasSrcSet(study.image)} sizes="(max-width: 48rem) 92vw, (min-width: 86rem) 37rem, 44vw"
    alt={pick(study.caption,locale).split('.')[0]} />;
  const next = CAMPAIGNS[(CAMPAIGNS.indexOf(study)+1) % CAMPAIGNS.length]!;
  return <article className={'wrap '+styles.study}>
    <nav><Link className="text-link" href={href(locale,'/campaigns')}>← {pt ? 'Campanhas' : 'Campaigns'}</Link></nav>
    <header>
      <p className={styles.meta}>{pick(study.area,locale)} <span className={styles.state} data-state={study.state}>{pick(CAMPAIGN_STATE[study.state],locale)}</span></p>
      <h1>{pick(study.question,locale)}</h1>
    </header>
    <div className={styles.spread}>
      <figure>
        {isTopic(study.id)?<FieldPreview field={study.id} locale={locale}>{image}</FieldPreview>:image}
        <figcaption>{pick(study.caption,locale)}{study.id==='compact-red' &&
          <> <a className="text-link" href="https://esawebb.org/images/jades5/">{pt?'Imagem original':'Original image'}</a></>}</figcaption>
        {study.related && <Link className="text-link" href={href(locale,study.related)}>
          {study.id === 'pantheon-step' ? (pt ? 'Ver as 10.000 simulações' : 'View the 10,000 simulations') :
            study.related === '/research/galaxies' ? (pt ? 'Pesquisa em galáxias' : 'Galaxy research') :
              (pt ? 'Explorar a observação' : 'Explore the observation')} <Arrow />
        </Link>}
      </figure>
      <div>
        <h2>{study.state === 'running' ? (pt ? 'Objetivo' : 'Research objective') : (pt ? 'Resultado' : 'Findings')}</h2>
        <p className={styles.reading}>{pick(study.reading,locale)}</p>
        <h2>{pick(study.title,locale)}</h2>
        <p>{pick(study.summary,locale)}</p>
        {!isTopic(study.id) && <CampaignLinks locale={locale} campaign={study}/>}
      </div>
    </div>
    {isTopic(study.id) && <Findings id={study.id} locale={locale}/>}
    {study.id==='tnos' && <OrbitLab locale={locale}/>}
    <nav className={styles.next}>
      <Link href={href(locale,'/campaigns/'+next.id)} className="text-link">{pt ? 'Próxima campanha' : 'Next campaign'} · {pick(next.area,locale)} →</Link>
    </nav>
  </article>;
}
