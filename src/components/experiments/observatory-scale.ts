import manifest from '../../../public/observatory/provenance.json';

// Orthographic span in clip space is two units. Inputs may be CSS or backing pixels.
export function pixelsPerMpc(width: number, height: number) {
  return Math.min(width * 0.94 / manifest.display_half_extents_Mpc[0]!,
    height * 0.92 / manifest.display_half_extents_Mpc[1]!) / 2;
}

export function scaleBar(pixels: number) {
  const maximum = 94 / pixels;
  const unit = 10 ** Math.floor(Math.log10(maximum));
  const mpc = (maximum >= 5 * unit ? 5 : maximum >= 2 * unit ? 2 : 1) * unit;
  return {mpc, width: mpc * pixels};
}

// Line-of-sight comoving distance in the catalogue's flat matter + Λ model (Hogg 1999, eq. 15).
export function radialMpc(z: number) {
  const {Omega_m, H0_km_s_Mpc} = manifest.cosmology;
  const inverseE = (a: number) => 1 / Math.sqrt(Omega_m * (1 + a) ** 3 + 1 - Omega_m);
  const intervals = 16, dz = z / intervals;
  let sum = inverseE(0) + inverseE(z);
  for (let i = 1; i < intervals; i++) sum += (i % 2 ? 4 : 2) * inverseE(i * dz);
  return 299792.458 / H0_km_s_Mpc * dz * sum / 3;
}
