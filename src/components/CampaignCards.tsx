import {CAMPAIGNS, CAMPAIGN_STATE} from '@/lib/campaigns';
import {pick, type Locale} from '@/lib/i18n';
import styles from './CampaignCards.module.css';

export function CampaignCards({locale, heading = 'h3'}: {locale: Locale; heading?: 'h2' | 'h3'}) {
  const pt = locale === 'pt';
  const Title = heading;
  return (
    <ul role="list" className={styles.grid}>
      {CAMPAIGNS.map((campaign, index) => (
        <li key={campaign.id} id={campaign.id} className={styles.card} data-glow data-reveal style={{'--i': index} as React.CSSProperties}>
          <div className={styles.image} style={{backgroundImage: `url(${campaign.image})`}} role="presentation" />
          <div className={styles.body}>
            <p className={styles.meta}>
              <span>{pick(campaign.area, locale)}</span>
              <span className={styles.state} data-state={campaign.state}>{pick(CAMPAIGN_STATE[campaign.state], locale)}</span>
            </p>
            <Title className={styles.title}>{pick(campaign.title, locale)}</Title>
            <p className={styles.summary}>{pick(campaign.summary, locale)}</p>
            <p className={styles.links}>
              {campaign.code && <a href={campaign.code}>{pt ? 'Código e pacote' : 'Code and package'} · {campaign.id === 'camb-next' ? 'CAMB Next' : campaign.id === 'cmb-hawking' ? 'CMB Hawking' : pick(campaign.area, locale)}</a>}
              {campaign.plan && <a href={campaign.plan}>{pt ? 'Pré-registro' : 'Analysis plan'}</a>}
              {campaign.doi && <a href={'https://doi.org/' + campaign.doi}>DOI {campaign.doi}</a>}
              {!campaign.code && !campaign.doi && <span>{pt ? 'Pacote em preparação' : 'Package in preparation'}</span>}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
