import styles from '@/app/[locale]/home.module.css';

// The orbit lines belong to the cover, outside the interactive field.
export function Sidereal() {
  return <svg aria-hidden="true" className={styles.sidereal} viewBox="0 0 720 500" preserveAspectRatio="none">
    <defs>
      <linearGradient id="atlas-arc">
        <stop stopColor="#8bbdff" stopOpacity=".3"/>
        <stop offset=".34" stopColor="#639fff" stopOpacity=".09"/>
        <stop offset=".7" stopColor="#7ea9ff" stopOpacity=".25"/>
        <stop offset=".97" stopColor="#b6edff" stopOpacity="0"/>
      </linearGradient>
      <pattern id="atlas-sky" width="363" height="259" patternUnits="userSpaceOnUse">
        <path d="M10 45h1m156 28h.1m42 81h1m89-93h.5M28 232h.5M45 85h1m31 41h.2m115 104h1M277 10h1M117 6h1m122 108h.2m82 13h1m-94 94h.1M16 145h.3m292 60h1m28 39h.2M136 198h.4m120-8h.6M86 47h.2m202 53h1" stroke="#afd6ff" strokeWidth="1.3" strokeLinecap="round" opacity=".4"/>
      </pattern>
    </defs>
    <path fill="url(#atlas-sky)" d="M0 0H675V490H0z"/>
    <g fill="none" stroke="url(#atlas-arc)" strokeWidth=".8">
      <path d="M-50 498C184 527 507 363 706-55M-95 108C50-40 518-40 730 212"/>
      <path strokeDasharray="2 6" d="M-45 471C225 539 488 311 668-54"/>
      <path d="M410-70C492 61 553 287 596 526"/>
    </g>
    <g fill="#a2d4ff" opacity=".8">
      <circle cx="492" cy="101" r="1.6"/>
      <circle cx="372" cy="60" r="1.1"/>
      <circle cx="427" cy="201" r=".95"/>
      <circle cx="577" cy="154" r=".85"/>
      <circle cx="111" cy="437" r="1.15"/>
    </g>
  </svg>;
}
