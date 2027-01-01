// Semi-major axes in au, matching the circular guides in scripts/campaign-imagery.mjs.
// The phases are illustrative. No object in the candidate sample is reconstructed.
export const giants = [
  {pt:'Júpiter',en:'Jupiter',a:5.2,phase:0.63,colour:'#f5c599'},
  {pt:'Saturno',en:'Saturn',a:9.58,phase:3.51,colour:'#f9e4a2'},
  {pt:'Urano',en:'Uranus',a:19.2,phase:2.05,colour:'#70e6db'},
  {pt:'Netuno',en:'Neptune',a:30.07,phase:5.64,colour:'#83bdff'}
] as const;

// Negligible planet masses. In solar units the period is in Earth years.
export const period = (a:number) => a ** 1.5;

export function projectOrbit(a:number, phase:number, years:number, tilt:number) {
  const theta = phase + 2*Math.PI*years/period(a);
  const y = a*Math.sin(theta);
  const angle = tilt*Math.PI/180;
  return {x:a*Math.cos(theta), y:-y*Math.cos(angle), depth:-y*Math.sin(angle)};
}
