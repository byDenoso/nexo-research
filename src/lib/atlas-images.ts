// The build and the markup use the same widths. Opening a plate still fetches the original.
export const atlasFiles = [
  {src:'/imagery/tno-belt.webp', name:'tno-belt', widths:[440,680,960,1280]},
  {src:'/images/jades-gs-z14-0-field.jpg', name:'webb', widths:[440,680,960,1440]},
  {src:'/imagery/distant-orbits.webp', name:'distant-orbits', widths:[400,680,960]},
] as const;
export function atlasSrcSet(src:string) {
  const entry=atlasFiles.find(a=>a.src===src);
  return entry?.widths.map(width=>`/imagery/responsive/${entry.name}-${width}.webp ${width}w`).join(', ');
}
