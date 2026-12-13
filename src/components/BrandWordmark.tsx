import Link from 'next/link';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';

export function BrandWordmark({locale}: {locale: Locale}) {
  return (
    <Link href={href(locale)} prefetch={false} className="wordmark institutional-wordmark" lang="en">
      <span className="brand-lockup">
        <img className="lente-n" src="/brand/lente-n.svg" width="137" height="43" alt="NEXO Research Institute"/>
        <span className="brand-signature" lang="en"><strong>N</strong>ature, <strong>Ex</strong>ploration &amp; <strong>O</strong>rigins</span>
      </span>
    </Link>
  );
}
