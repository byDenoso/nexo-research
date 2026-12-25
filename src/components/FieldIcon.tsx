import type {Field} from './StudySelection';

// Navigation symbols only. The full-size plates retain their original geometry.
export function FieldIcon({field}:{field:Field}) {
  return <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round">
    {field==='tnos' && <>
      <circle cx="18" cy="18" r="9.5" />
      <path d="M8.5 17C-13 37 30 22 33 9Q34 5 24 9M14 16l7-3"/>
      <circle cx="29" cy="25" r="1.7" fill="currentColor"/>
    </>}
    {field==='quadruples' && <>
      <ellipse cx="18" cy="18" rx="15" ry="8.3" transform="rotate(-28 18 18)" strokeDasharray="2 3"/>
      <circle cx="6" cy="20" r="3.6"/><circle cx="13" cy="26" r="2"/>
      <circle cx="22" cy="9" r="3.2"/><circle cx="30" cy="15" r="2.1"/>
    </>}
    {field==='dusty-giants' && <>
      <circle cx="18" cy="18" r="6.5" fill="currentColor"/>
      <circle cx="18" cy="18" r="10.4" strokeDasharray="1 3"/>
      <path d="M4 22A14.6 14.6 0 0 1 26 6m6 8A14.6 14.6 0 0 1 10 30"/>
    </>}
    {field==='compact-red' && <g strokeLinejoin="round">
      {[0,1,-1].map(row=><g key={row} transform={'translate(18 '+(18+row*7.4)+')'}>
        {(row===0?[-8.55,0,8.55]:[-4.275,4.275]).map(x=><path key={x} transform={'translate('+x+' 0)'} d="M0-5 4.28-2.5V2.5L0 5 -4.28 2.5V-2.5Z"/>)}
      </g>)}
    </g>}
    {field==='desi' && <>
      <path d="M18 17 5 10Q18-4 31 10ZM18 19 5 26Q18 40 31 26Z"/>
      <path d="M10 13Q18 4 26 13M10 23Q18 32 26 23" strokeDasharray="1 2.8"/>
    </>}
  </svg>;
}
