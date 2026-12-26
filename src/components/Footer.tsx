import Link from 'next/link';
import type {Locale} from '@/lib/i18n';
import {getProfile} from '@/lib/data';
import {BrandWordmark} from './BrandWordmark';

export function Footer({locale}: {locale: Locale}) {
  const {email}=getProfile();
  return <footer className="site-footer dark-chapter">
    <div className="wrap institute-signature">
      <BrandWordmark locale={locale}/>
      {email&&<a href={'mailto:'+email}>{email}</a>}
      <Link href={'/'+locale+'#main'} prefetch={false}>{locale==='pt'?'Topo':'Top'} ↑</Link>
    </div>
  </footer>;
}
