import {atlasSrcSet} from '@/lib/atlas-images';
import {isTopic, weekFile} from '@/lib/astro-week';
import {Arrow} from './Arrow';
import {href} from '@/lib/seo';
import Link from 'next/link';
import {CAMPAIGNS, CAMPAIGN_STATE, type Campaign} from '@/lib/campaigns';
import {COSMOS_LABS} from '@/lib/laboratories';
import {pick, type Locale} from '@/lib/i18n';
import styles from './CampaignCards.module.css';

export function CampaignCards({locale, heading = 'h3', limit, skipWeekly=false}: {locale: Locale; heading?: 'h2' | 'h3'; limit?: number; skipWeekly?: boolean}) {
  const pt = locale === 'pt';
  const Title = heading;
  return (
    <ul role="list" className={styles.grid}>
      {CAMPAIGNS.filter(c=>!skipWeekly||!isTopic(c.id)).slice(0, limit).map((campaign, index) => (
        <li key={campaign.id} id={campaign.id} className={styles.card} data-reveal style={{'--i': index} as React.CSSProperties}>
          <span className={styles.frame}><img className={styles.image} src={campaign.image}
            srcSet={atlasSrcSet(campaign.image)} sizes="(max-width: 42rem) 92vw, (min-width: 86rem) 14rem, 18vw" loading="lazy" width="240" height="155" alt="" />
            {campaign.id==='camb-next' && <small>{pt?'TT observado · NASA LAMBDA':'Observed TT · NASA LAMBDA'}</small>}
          </span>
          <div className={styles.body}>
            <p className={styles.meta}>
              <span>{pick(campaign.area, locale)}</span>
              <span className={styles.state} data-state={campaign.state}>{pick(CAMPAIGN_STATE[campaign.state], locale)}</span>
            </p>
            <Title className={styles.title}><Link href={href(locale,'/campaigns/'+campaign.id)} prefetch={false}>{pick(campaign.question, locale)} <Arrow /></Link></Title>
            <p className={styles.summary}>{pick(campaign.summary, locale)}</p>
            <CampaignLinks locale={locale} campaign={campaign} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CampaignLinks({locale,campaign}: {locale:Locale; campaign:Campaign}) {
  const pt = locale === 'pt';
  return <p className={styles.links}>
    {campaign.id==='camb-next' && <a href={'/'+locale+'/observatorio#espectros'}>{pt?'Explorar espectros observados':'Explore observed spectra'}</a>}
    {campaign.id==='m31' && <a href={'/'+locale+'/research/local-group#grupo-local'}>{pt?'Explorar o Grupo Local em 3D':'Explore the Local Group in 3D'}</a>}
    {campaign.code && <a href={campaign.code}>{pt ? 'Código e pacote' : 'Code and package'} · {campaign.id === 'camb-next' ? 'CAMB Next' : campaign.id === 'cmb-hawking' ? 'CMB Hawking' : pick(campaign.area, locale)}</a>}
    {campaign.id==='lenses' && <a href={COSMOS_LABS+'lentes/'}>
      {pt?'Cosmos do Zero · Simule como uma lente separa as imagens de uma fonte':'Cosmos do Zero · Simulate how a lens splits a source into multiple images (in Portuguese)'}
    </a>}
    {campaign.plan && <a href={campaign.plan}>{pt ? 'Pré-registro' : 'Analysis plan'}</a>}
    {campaign.doi && <a href={'https://doi.org/' + campaign.doi}>DOI {campaign.doi}</a>}
    {isTopic(campaign.id) && <a href={weekFile} download>{pt?'Contagens das campanhas (JSON)':'Campaign counts (JSON)'}</a>}
    {!isTopic(campaign.id) && !campaign.code && !campaign.doi && <span>{pt ? 'Pacote em preparação' : 'Package in preparation'}</span>}
  </p>;
}
