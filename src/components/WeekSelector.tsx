'use client';

import type {ReactNode} from 'react';
import type {Topic} from '@/lib/astro-week';
import {useStudy} from './StudySelection';
import type {Locale} from '@/lib/i18n';
import styles from './AstroWeek.module.css';

// All scientific text and charts come from the server. With scripting off,
// the four links still take the reader directly to the corresponding studies.
export function WeekSelector({locale, entries}: {
  locale: Locale;
  entries: {id:Topic; url:string; label:ReactNode; panel:ReactNode}[];
}) {
  const {topic,choose} = useStudy();
  const selected = entries.find(entry=>entry.id===topic) ?? entries[0]!;
  return <>
    <div className={styles.choices} role="group" aria-label={locale==='pt'?'Escolha um resultado':'Choose a finding'}>
      {entries.map((entry) => <div key={entry.id}>
        <button type="button" aria-pressed={selected===entry} aria-controls="week-display"
          onClick={event=>{
            choose(entry.id);
            // Bring the result into view when a reader taps the edge of the screen.
            const choices=event.currentTarget.closest('[role="group"]');
            if (choices && choices.getBoundingClientRect().bottom>innerHeight-180) {
              choices.scrollIntoView({block:'start'});
            }
          }}>{entry.label}</button>
        <noscript><a href={entry.url}>{entry.label}</a></noscript>
      </div>)}
    </div>
    <div id="week-display" aria-live="polite" aria-relevant="additions">
      <div key={selected.id} className={styles.panel}>{selected.panel}</div>
    </div>
  </>;
}
