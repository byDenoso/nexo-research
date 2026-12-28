import {BRAND_NAME} from '@/lib/brand';
import {isLocale} from '@/lib/i18n';
import {institutionDescription, pageMeta} from '@/lib/seo';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return {...pageMeta(locale, '', BRAND_NAME, institutionDescription[locale]), title: {absolute: BRAND_NAME}};
}

// The index is the continuous stream. Detail routes fill a section on demand.
export default function Index(){return null;}
