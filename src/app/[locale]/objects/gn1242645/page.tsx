import Link from 'next/link';
import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import {isLocale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';

const path = '/objects/gn1242645';
const catalogue = 'https://doi.org/10.5281/zenodo.18306484';
const paper = 'https://arxiv.org/abs/2601.15959';
const title = 'GN1242645';
const copy = {
  pt: {
    lead: 'Candidata fotométrica a galáxia de alto redshift no campo GOODS-N, catalogada pelo levantamento JADES.',
    measurements: 'Identificação e redshift',
    rows: [
      ['Identificador no catálogo', 'GN+189.30913+62.35933'],
      ['Coordenadas ICRS (ascensão reta, declinação)', '189,30913°, +62,35933°'],
      ['Melhor ajuste fotométrico EAZY', 'z = 13,80'],
      ['Percentis 16, 50 e 84 do ajuste', '12,94 · 13,70 · 14,49'],
      ['Redshift espectroscópico', 'Sem valor no catálogo'],
    ],
    limit: 'O redshift vem de um ajuste à fotometria. Os percentis são condicionados aos modelos do catálogo, e a classificação da fonte ainda requer confirmação espectroscópica.',
    sources: 'Fontes públicas',
    catalogue: 'Catálogo JADES DR5 de candidatos com z > 8',
    paper: 'Artigo do JADES DR5 por Hainline et al.',
    back: 'Voltar à página inicial',
  },
  en: {
    lead: 'Photometric high-redshift galaxy candidate in GOODS-N, catalogued by the JADES survey.',
    measurements: 'Identification and redshift',
    rows: [
      ['Catalogue identifier', 'GN+189.30913+62.35933'],
      ['ICRS coordinates (right ascension, declination)', '189.30913°, +62.35933°'],
      ['EAZY best-fit photometric redshift', 'z = 13.80'],
      ['16th, 50th and 84th fit percentiles', '12.94 · 13.70 · 14.49'],
      ['Spectroscopic redshift', 'No value in the catalogue'],
    ],
    limit: 'The redshift comes from a fit to the photometry. The percentiles are conditional on the catalogue models, and the source classification still requires spectroscopic confirmation.',
    sources: 'Public sources',
    catalogue: 'JADES DR5 catalogue of z > 8 candidates',
    paper: 'JADES DR5 paper by Hainline et al.',
    back: 'Back to the homepage',
  },
} as const;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, path, title, copy[locale].lead) : {};
}

export default async function Gn1242645Page({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];

  return (
    <>
      <PageHead kicker="JADES DR5" title={title} lead={t.lead} />
      <article className="wrap prose-nx inst-prose">
        <h2>{t.measurements}</h2>
        <dl>
          {t.rows.map(([label, value]) => (
            <div key={label}>
              <dt><strong>{label}</strong></dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>{t.limit}</p>
        <h2>{t.sources}</h2>
        <ul>
          <li><a href={catalogue}>{t.catalogue}</a></li>
          <li><a href={paper}>{t.paper}</a></li>
        </ul>
        <p><Link href={href(locale)} prefetch={false}>{t.back}</Link></p>
      </article>
    </>
  );
}
