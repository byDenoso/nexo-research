import '@/app/documents.css';
import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import {SectionNavigator} from '@/components/ExploreCollection';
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
    <PageHead kicker={tr(D.nav.about,locale)} title="NEXO Research Institute" lead={tr(D.about.lead,locale)}/>
    <div className="wrap about-layout"><SectionNavigator locale={locale} sections={ [['mission','Missão','Mission'],['integrity','Integridade','Integrity'],['direction','Direção','Leadership'],['cite','Como citar','How to cite'],['collaborate','Contato','Contact']].map(([id,pt,en])=>({id:id!,label:(locale==='pt'?pt:en)!})) }/><article className="prose-nx inst-prose"><Content/>
      <figure className="institute-film">
        <video controls playsInline preload="none" width="1280" height="720"
          poster="/brand/lente-n.jpg" src="/brand/lente-n.mp4" aria-describedby="film-description"
          aria-label={locale === 'pt' ? 'Vinheta Lente N' : 'Lente N film'} />
        <figcaption id="film-description">
          {locale === 'pt'
            ? 'Lente N · 7,5 s. Nesta animação artística, a câmera atravessa a teia cósmica. Um anel de Einstein se transforma no N do instituto. Trilha instrumental.'
            : 'Lente N · 7.5 s. In this artistic animation, the camera travels through the cosmic web. An Einstein ring becomes the institute’s N. Instrumental soundtrack.'}
        </figcaption>
      </figure>
    </article></div>
  </>;
}
