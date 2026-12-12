import {notFound} from 'next/navigation';
import {CampaignCards} from '@/components/CampaignCards';
import {PageHead} from '@/components/ui';
import {IMAGE_CREDITS} from '@/lib/campaigns';
import {isLocale, pick} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

const copy = {
  pt: {title: 'Campanhas de pesquisa', lead: 'Conheça a pergunta e o resultado de cada campanha. Os links levam ao código e aos arquivos disponíveis.'},
  en: {title: 'Research campaigns', lead: 'Explore the question and findings of each campaign. Follow the links to available code and files.'},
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
