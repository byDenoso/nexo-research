import type {Metadata, Viewport} from 'next';
import {notFound} from 'next/navigation';
import localFont from 'next/font/local';
import type {ReactNode} from 'react';
import '../site.css';
import '../explore-collection.css';
import '../journal.css';
import '../nexo-motion.css';
import '../research-tools.css';
import {ReadingFlow} from '@/components/ReadingFlow';
import {Footer} from '@/components/Footer';
import {Header} from '@/components/Header';
import {MotionObserver} from '@/components/Motion';
import {SiteFX} from '@/components/SiteFX';
import {D, tr} from '@/lib/dict';
import {HTML_LANG, LOCALES, isLocale} from '@/lib/i18n';
import {SITE_URL, pageMeta} from '@/lib/seo';
import {BRAND_NAME, BRAND_SIGNATURE, BRAND_FULL_NAME} from '@/lib/brand';
import {getProfile} from '@/lib/data';


// Preload exactly the Latin variable face already used by the website.
const figtree = localFont({
  src: '../../../node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2',
  weight: '300 900',
  display: 'optional',
  preload: true,
  adjustFontFallback: false,
  variable: '--font-figtree',
});

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map(locale => ({locale}));
export const viewport: Viewport = {viewportFit: 'cover', themeColor: [{media: '(prefers-color-scheme: dark)', color: '#090f1d'}, {media: '(prefers-color-scheme: light)', color: '#f9fafb'}]};

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return {metadataBase: new URL(SITE_URL), ...pageMeta(locale, '', BRAND_FULL_NAME, tr(D.tagline, locale)), title: {default: BRAND_FULL_NAME, template: `%s · ${BRAND_NAME}`}};
}

const themeScript = `document.documentElement.dataset.js='';try{var s=localStorage.getItem('nexo-theme');var t=s==='dark'||s==='light'?s:'light';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}`;

export default async function LocaleLayout({children, stream, params}: {children: ReactNode; stream: ReactNode; params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const profile = getProfile();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {'@type': 'WebSite', '@id': `${SITE_URL}/#site`, publisher: {'@id': SITE_URL + '/#institute'}, name: BRAND_NAME, alternateName: `NEXO — ${BRAND_SIGNATURE}`, url: SITE_URL, inLanguage: LOCALES.map(code => HTML_LANG[code]), description: tr(D.tagline, locale)},
      {'@type': 'ResearchOrganization', '@id': SITE_URL + '/#institute', name: BRAND_NAME, url: SITE_URL, logo: SITE_URL + '/brand/lente-n.svg', founder: {'@id': SITE_URL + '/#director'}},
      {'@type': 'Person', '@id': `${SITE_URL}/#director`, name: profile.name, affiliation: {'@id': SITE_URL + '/#institute', '@type': 'ResearchOrganization', name: BRAND_NAME}, ...(profile.orcid ? {sameAs: [`https://orcid.org/${profile.orcid}`]} : {})}
    ]
  };
  return (
    <html className={figtree.variable} lang={HTML_LANG[locale]} suppressHydrationWarning data-theme="light">
      <head>
        <script dangerouslySetInnerHTML={{__html: themeScript}} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}} />
      </head>
      <body className="min-h-dvh flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-ink">{tr(D.skip, locale)}</a>
        <Header locale={locale} />
        <main id="main" className="flex-1" tabIndex={-1}>{stream}<ReadingFlow locale={locale}>{children}</ReadingFlow></main>
        <Footer locale={locale} />
        <MotionObserver />
        <SiteFX />
      </body>
    </html>
  );
}
