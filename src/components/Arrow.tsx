export function Arrow({out = false}: {out?: boolean}) {
  return <svg className="nx-arrow" data-out={out || undefined} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    <path d={out ? 'M5 19 19 5M6 5h13v13' : 'M2 12h19m-8-8 8 8-8 8'} />
  </svg>;
}
