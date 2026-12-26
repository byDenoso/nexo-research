import {BRAND_NAME} from '@/lib/brand';
import {isLocale} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return {...pageMeta(locale, '', BRAND_NAME, locale==='pt'
    ? 'Astrofísica e cosmologia no NEXO. Objetos transnetunianos, sistemas múltiplos, evolução estelar e galáxias distantes.'
    : 'Astrophysics and cosmology at NEXO. Trans-Neptunian objects, multiple stars, stellar evolution and distant galaxies.'), title: {absolute: BRAND_NAME}};
}

// The index is the continuous stream. Detail routes fill a section on demand.
export default function Index(){return null;}
