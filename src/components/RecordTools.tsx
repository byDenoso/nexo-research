import type {Result} from '@/lib/schemas';
import {type Locale, pick} from '@/lib/i18n';
import {pathSlug} from '@/lib/families';
import {href, SITE_URL} from '@/lib/seo';
import {BRAND_NAME} from '@/lib/brand';
import {getDossier, lastDossierCorrection} from '@/lib/data';
import {BibtexButton} from './Bibtex';

export function RecordTools({item, locale}: {item: Result; locale: Locale}) {
  const pt = locale === 'pt';
  const url = SITE_URL + href(locale, '/results/' + pathSlug(item, locale));
  const version = [item.updatedAt.slice(0,10), lastDossierCorrection(getDossier(item.id)) ?? ''].sort()[1]!;
  const title = pick(item.question, locale).replace(/[{}\\]/g, '').replace(/([%&_#])/g, '\\$1');
  const bib = '@misc{nexo' + item.id.slice(2) + ',\n' +
    '  author = {{' + BRAND_NAME + '}},\n  title = {{' + title + '}},\n' +
    '  year = {' + version.slice(0,4) + '},\n  url = {' + url + '},\n' +
    '  note = {NEXO ' + item.id + ', ' + version + '}\n}';
  return <div className="record-tools">
    <h3>{pt ? 'Citar esta ficha' : 'Cite this record'}</h3>
    <p>{item.id} · {version}</p>
    <BibtexButton bibtex={bib} label={pt ? 'Copiar BibTeX' : 'Copy BibTeX'} done={pt ? 'Citação copiada' : 'Citation copied'} />
    <a className="text-link" download href={'/records/' + item.id + '.json'}>{pt ? 'Baixar ficha e fontes (JSON)' : 'Download record and sources (JSON)'}</a>
  </div>;
}
