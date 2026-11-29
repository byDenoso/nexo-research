import {notFound} from 'next/navigation';
import {LivingSections} from '@/components/LivingSections';
import {ExpansionStory} from '@/components/experiments/ExpansionStory';
import {LiveResult} from '@/components/LiveResult';
import {PageHead} from '@/components/ui';
import {isLocale, type Locale} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

const copy: Record<Locale, {title:string; lead:string; section:string}> = {
  pt: {
    title:'Resultado vivo',
    lead:'Explore como quatro formas de observar o Universo concordam ou divergem. Experimente diferentes hipóteses e veja o efeito nas medidas.',
    section:'Expansão do Universo',
  },
  en: {
    title:'Living result',
    lead:'Explore where four ways of observing the Universe agree or differ. Try different assumptions and see their effects on the measurements.',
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
    <LivingSections locale={locale} comparison={<div className="wrap page-body"><LiveResult locale={locale}/></div>} experiment={<ExpansionStory locale={locale}/>}/>
  </>;
}
