// All three plates use the same ICRS TAN projection. Fractions run from edge to edge.
export function skyPosition(x: number, y: number) {
  const rad = Math.PI / 180;
  const xi = (.5 - x) * 12 * rad, eta = (.5 - y) * 9 * rad;
  const lat = -50 * rad;
  const a = Math.cos(lat) - eta * Math.sin(lat);
  return {
    ra: 15 + Math.atan2(xi, a) / rad,
    dec: Math.atan2(Math.sin(lat) + eta * Math.cos(lat), Math.hypot(a, xi)) / rad,
  };
}

export const instruments = ['Planck', 'ACT', 'SPT'] as const;
export const spectra = ['TT', 'TE', 'EE'] as const;
export type Instrument = typeof instruments[number];
export type Spectrum = typeof spectra[number];
export type Band = {instrument: Instrument; ell: number; power: number; minus: number; plus: number};
export type Coordinates = {x: number; y: number};

export function bands(data:Record<Instrument, number[][]>):Band[] {
  return instruments.flatMap(instrument=>data[instrument].map(row=>({
    instrument, ell:row[0]!, power:row[1]!, minus:row[2]!, plus:row[3]!,
  }))).sort((a,b)=>a.ell-b.ell);
}

export const clamp = (n:number, min:number, max:number)=>Math.min(max,Math.max(min,n));
