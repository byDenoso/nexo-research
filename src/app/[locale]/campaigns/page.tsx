import {notFound} from 'next/navigation';
import {CampaignCards} from '@/components/CampaignCards';
import {PageHead} from '@/components/ui';
import {IMAGE_CREDITS} from '@/lib/campaigns';
import {isLocale, pick} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

const copy = {
  pt: {title: 'Campanhas de pesquisa', lead: 'Cada campanha é uma análise com pergunta definida, código publicado e um pacote para download.'},
  en: {title: 'Research campaigns', lead: 'Each campaign is an analysis with a stated question, published code and a package to download.'},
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
    <div className="wrap page-body">
      <CampaignCards locale={locale} heading="h2"/>
      <p className="mt-8 text-sm" style={{color: 'var(--muted)'}}>{pick(IMAGE_CREDITS, locale)}</p>
    </div>
  </>;
}
