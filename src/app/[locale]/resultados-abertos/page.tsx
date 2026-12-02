import {notFound} from 'next/navigation';
import {isLocale} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

const copy = {
  pt: {title: 'Resultados abertos', status: 'Esta seção está em preparação.'},
  en: {title: 'Open results', status: 'This section is in preparation.'},
};

type Props = {params: Promise<{locale: string}>};

export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  const {title, status} = copy[locale];
  return pageMeta(locale, '/resultados-abertos', title, status);
}

export default async function OpenResultsPage({params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const {title, status} = copy[locale];
  return <article className="wrap institute-page"><header>
    <h1>{title}</h1><p className="institute-intro">{status}</p>
  </header></article>;
}
