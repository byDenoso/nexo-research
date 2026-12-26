import '@/app/documents.css';
import {BaoComparison} from '@/components/experiments/BaoComparison';
import {SchoolLink} from '@/components/SchoolLink';
import {notFound} from 'next/navigation';
import {ExpansionStory} from '@/components/experiments/ExpansionStory';
import {PageHead} from '@/components/ui';
import {isLocale, type Locale} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

const copy: Record<Locale, {title:string; lead:string; section:string}> = {
  pt: {
    title:'Resultado vivo',
    lead:'Acompanhe a luz de uma galáxia enquanto o Universo se expande.',
    section:'Expansão do Universo',
  },
  en: {
    title:'Living result',
    lead:'Follow light from a galaxy as the Universe expands.',
    section:'Cosmic expansion',
  },
};

export async function generateMetadata({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return pageMeta(locale,'/resultado-vivo',copy[locale].title,copy[locale].lead);
}

export default async function LivingResultPage({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const {title,lead,section} = copy[locale];
  return <>
    <PageHead kicker={section} title={title} lead={lead} />
    <ExpansionStory locale={locale}/>
    <div className="wrap"><SchoolLink locale={locale} lab="expansao"/></div>
    <BaoComparison locale={locale}/>
  </>;
}
