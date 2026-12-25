import week from '../../public/astrophysics-2026-12-25.json' with {type:'json'};
import type {Locale} from './i18n.ts';

export {week};
export const weekFile = '/astrophysics-' + week.period.through + '.json';
export const weekTable = weekFile.replace('.json', '.csv');
export const weekDates = {pt: '19 a 25 de dezembro de 2026', en: '19–25 December 2026'};
export const topics = ['tnos','quadruples','dusty-giants','compact-red'] as const;
export type Topic = typeof topics[number];
export const isTopic = (id: string): id is Topic => topics.some(key => key === id);
export const fields = week.tnos.stages.reduce((total, stage) => total + stage.fields, 0);
export const receipts = week.tnos.mpc.cfht + week.tnos.mpc.decam;
export const eclipsing = Object.values(week.quadruples.twoEclipsingPairs).reduce((a,b) => a+b);
export const instruments = {tnos:'CFHT',quadruples:'OGLE + Gaia','dusty-giants':'WISE + Gaia','compact-red':'JWST'} as const;
export const counts = {
  tnos: week.tnos.stages.reduce((total, stage) => total + stage.selected, 0),
  quadruples: eclipsing + week.quadruples.widePairs,
  'dusty-giants': week.giants.rapidNoCloseCompanionDetected.dust,
  'compact-red': week.compactRed.firstSample.candidates,
};
export const number = (value: number, locale: Locale, places = 0) =>
  value.toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-GB', {minimumFractionDigits: places, maximumFractionDigits: places});

export const sources = {
  tnos: [
    ['CFHT · MegaCam','https://www.cadc-ccda.hia-iha.nrc-cnrc.gc.ca/en/cfht/'],
    ['Minor Planet Center','https://docs.minorplanetcenter.net/mpc-ops-docs/apis/submission-status/']
  ],
  quadruples: [
    ['OGLE','https://ogle.astrouw.edu.pl/cont/4_main/var/ogleiv/ecl_ms/'],
    ['Gaia','https://gea.esac.esa.int/archive/']
  ],
  'dusty-giants': [
    ['WISE · IRSA','https://irsa.ipac.caltech.edu/Missions/wise.html'],
    ['Gaia','https://gea.esac.esa.int/archive/']
  ],
  'compact-red': [['JWST · MAST','https://archive.stsci.edu/missions-and-data/jwst']]
} as const;
