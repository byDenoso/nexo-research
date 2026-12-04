import Link from 'next/link';
import {BRAND_NAME} from '@/lib/brand';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';

export function BrandWordmark({locale}: {locale: Locale}) {
  return (
    <Link href={href(locale)} prefetch={false} className="wordmark institutional-wordmark" lang="en" aria-label={BRAND_NAME}>
      <span className="brand-lockup">
        <span className="brand-main">
          <span className="brand-nexo">NEXO</span>{' '}
          <span className="brand-descriptor">Research</span>
        </span>{' '}
        <span className="brand-signature" lang="en"><strong>N</strong>ature, <strong>Ex</strong>ploration &amp; <strong>O</strong>rigins</span>
      </span>
    </Link>
  );
}
