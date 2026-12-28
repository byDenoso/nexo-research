import '@/app/documents.css';
import {notFound} from 'next/navigation';
import {CampaignCards} from '@/components/CampaignCards';
import {PageHead} from '@/components/ui';
import {CAMPAIGNS, IMAGE_CREDITS} from '@/lib/campaigns';
import {isLocale, pick} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

const copy = {
  pt: {title: 'Campanhas de pesquisa', lead: 'Sistema Solar, estrelas, galáxias e cosmologia.'},
  en: {title: 'Research campaigns', lead: 'Solar System, stars, galaxies and cosmology.'},
};

type Props = {params: Promise<{locale: string}>};

export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '/campaigns', copy[locale].title, copy[locale].lead) : {};
}

export default async function CampaignsPage({params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  return <>
    <PageHead title={t.title} lead={t.lead}/>
    <nav className="wrap campaign-index" aria-label={locale==='pt'?'Ir para uma campanha':'Jump to a campaign'}>
      <details>
        <summary>{locale==='pt'?'Escolher uma campanha':'Choose a campaign'} ({CAMPAIGNS.length})</summary>
        <ol>{CAMPAIGNS.map(study => <li key={study.id}><a href={'#'+study.id}>{pick(study.area,locale)}</a></li>)}</ol>
      </details>
    </nav>
    <div className="wrap page-body">
      <CampaignCards locale={locale} heading="h2"/>
      <details className="mt-8 text-sm"><summary>{locale==='pt'?'Créditos das imagens':'Image credits'}</summary>{pick(IMAGE_CREDITS, locale)}</details>
    </div>
  </>;
}
