'use client';

import type {ReactNode, PointerEvent} from 'react';
import styles from '@/app/[locale]/home.module.css';

// The viewfinder is decorative. The image and the link stay in place.
export function ProgrammeImage({children}:{children:ReactNode}) {
  function aim(event:PointerEvent<HTMLSpanElement>){
    if(!matchMedia('(prefers-reduced-motion: no-preference)').matches)return;
    const frame=event.currentTarget;
    const rect=frame.getBoundingClientRect();
    frame.style.setProperty('--aim-x',event.clientX-rect.left+'px');
    frame.style.setProperty('--aim-y',event.clientY-rect.top+'px');
  }
  return <span className={styles.frame} onPointerDown={aim} onPointerMove={aim} onPointerLeave={event=>{
    event.currentTarget.style.removeProperty('--aim-x');
    event.currentTarget.style.removeProperty('--aim-y');
  }}>
    {children}
    <svg aria-hidden="true" width="88" height="88" viewBox="-44 -44 88 88" fill="none" stroke="currentColor">
      <circle r="28" opacity=".75"/>
      <circle r="34" strokeDasharray="1 4.34" opacity=".78"/>
      <path d="M-40 0h18M40 0H22M0 -40v18M0 40V22" strokeWidth="1.5"/>
    </svg>
  </span>;
}
