import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import {SectionNavigator} from '@/components/ExploreCollection';
import {BRAND_NAME} from '@/lib/brand';
import {D,tr} from '@/lib/dict';
import {isLocale} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

export async function generateMetadata({params}:{params:Promise<{locale:string}>}) {
  const {locale}=await params;
  return isLocale(locale)?pageMeta(locale,'/about',tr(D.about.title,locale),tr(D.about.lead,locale)):{};
}
export default async function AboutPage({params}:{params:Promise<{locale:string}>}){
  const {locale}=await params;
  if(!isLocale(locale))notFound();
  const Content=locale==='pt'?(await import('@/content/about.pt.mdx')).default:(await import('@/content/about.en.mdx')).default;
  return <>
    <PageHead kicker={tr(D.nav.about,locale)} title={BRAND_NAME} lead={tr(D.about.lead,locale)}/>
    <div className="wrap about-layout"><SectionNavigator locale={locale} sections={ [['mission','Missão','Mission'],['integrity','Integridade','Integrity'],['direction','Direção','Leadership'],['cite','Como citar','How to cite'],['collaborate','Contato','Contact']].map(([id,pt,en])=>({id:id!,label:(locale==='pt'?pt:en)!})) }/><article className="prose-nx inst-prose"><Content/></article></div>
  </>;
}
