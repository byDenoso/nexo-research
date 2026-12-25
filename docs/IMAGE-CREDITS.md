# Image attributions

The following external observations illustrate research topics on the NEXO website.
They are not NEXO findings, are not claimed to have been used as NEXO inputs,
and do not imply institutional affiliation or endorsement.

## JWST Advanced Deep Extragalactic Survey (JADES)

ESA/Webb images are released under the Creative Commons Attribution 4.0 International licence.
The files in `public/images/` are crops of the ESA/Webb "publication JPEG" files, resized and
re-encoded; nothing else was changed. The credit is shown next to each image with a link to the source.

| File | Source | Credit | Change |
|---|---|---|---|
| `jades-gs-z14-0-field.jpg` | [JADES-GS-z14-0 environment (NIRCam image)](https://esawebb.org/images/jades5/) | NASA, ESA, CSA, J. Olmsted (STScI), S. Carniani (Scuola Normale Superiore), JADES Collaboration | 3:2 crop of the lower 68%, 3200 × 2133 px |
| `jades-transients.jpg` | [Transients in JADES field](https://esawebb.org/images/JADES7/) | NASA, ESA, CSA, STScI | 4:5 crop, 1400 × 1750 px. The 83 circles are part of the source image |
| `jades-goods-south.jpg` | [GOODS-S field (NIRCam image)](https://esawebb.org/images/JADES2/) | NASA, ESA, CSA, B. Robertson (UC Santa Cruz), B. Johnson (Center for Astrophysics, Harvard & Smithsonian), S. Tacchella (University of Cambridge), M. Rieke (Univ. of Arizona), D. Eisenstein (Center for Astrophysics, Harvard & Smithsonian), A. Pagan (STScI) | 4:5 crop of the centre, 1400 × 1750 px |

The social card reuses `jades-gs-z14-0-field.jpg` with a display crop and a dark overlay.
The credit and source address appear on the card.
The Research page reuses `jades-goods-south.jpg` with a landscape display crop and the original credit.

## Hubble

- Abell 2744 Hubble Frontier Fields. [NASA Science](https://science.nasa.gov/asset/hubble/hubble-frontier-fields-image-of-abell-2744/).
  Credit: NASA, ESA, J. Lotz, M. Mountain, A. Koekemoer, HFF Team (STScI).
  Loaded from NASA Science through Next.js image optimisation.

## Home cover figure

`pantheon-volume.jpg` (2560 × 1440 px) is an original NEXO Research Institute rendering. It places the
1,543 unique supernovae of the Pantheon+ compilation at their catalogued right ascension and
declination, at comoving distances computed from the catalogued CMB-frame redshift in flat ΛCDM
with Ωm = 0.3 and H₀ = 70 km/s/Mpc. The four shells mark z = 0.1, 0.5, 1.0 and 2.0. Point colour
and brightness are illustrative and encode no measurement. Rendered with Blender (Cycles).

- Data: Scolnic et al. (2022), [arXiv:2112.03863](https://arxiv.org/abs/2112.03863), file `Pantheon+SH0ES.dat`
  from the public [Pantheon+ data release](https://github.com/PantheonPlusSH0ES/DataRelease).
- The figure illustrates the sample geometry. It is not a NEXO result.

## Campaign illustrations

`scripts/campaign-imagery.mjs` draws these files in `public/imagery/`.

| File | Content | Source |
|---|---|---|
| `tno-belt.webp` | Catalogued objects farther from the Sun than Neptune at the table epoch, projected on the ecliptic, with the orbits of the giant planets drawn as circles | [Minor Planet Center, Distant.txt](https://www.minorplanetcenter.net/iau/MPCORB/Distant.txt), downloaded on 22 December 2026 |
| `distant-orbits.webp` | Orbits of 27 catalogued objects with semi-major axis of at least 150 au, perihelion of at least 40 au and two or more oppositions | Same table |
| `dark-companion.webp` | Schematic of a visible star and a dark companion, not to scale | NEXO Research |
| `jades-transients-wide.webp` | Landscape crop of `jades-transients.jpg` | Credit in the JADES table above |

The two maps contain only published objects. No NEXO detection is plotted.

## NEXO Research Institute identity

- The [orbital mark](../src/app/icon.svg) is an original NEXO Research asset. The navigation and
  footer use its silhouette in the surrounding text colour. The social card uses the paper-white
  variant. The legacy favicon is a raster export of the same mark on paper, at 16, 32, 48 and 64 px.

## Original editorial diagrams

| Diagram | Credit | Source |
|---|---|---|
| How a test proceeds | NEXO Research | [Methods and reproducibility](../src/content/methods.en.mdx) |
| How the public archive reaches the portal | NEXO Research | [Documented data flow](../README.md#data-flow) |

The diagrams use accessible HTML and CSS in [EditorialFigures.tsx](../src/components/EditorialFigures.tsx).

## Weekly astrophysics

The Neptune plate reuses the institute's `tno-belt.webp` projection of
catalogued orbits. The Webb plate uses the JADES reference field credited
above. Neither image locates research candidates. The diagrams
`two-binaries.svg` and `dusty-giant.svg` are original NEXO schematics,
with illustrative colours and scales. The count diagrams use a linear
layout with one dot per selected candidate, independent of sky position.
The responsive build resizes the full Neptune, distant-orbit and JADES
fields for the screen, preserving the original files for magnification.

### Interactive viewing

The atlas draws a temporary layer on pointer input or explicit playback. The Neptune
effect repels brightness peaks in the displayed projection. Blended points can
share a peak. The stellar orbits and dust grains illustrate motion without a time
scale. The Webb and observatory lenses enlarge the underlying image by 2.5×.
The DESI ring highlights pixels within a band of the displayed projection.
The enlarged viewer, printed figures, counts and downloads retain the source data.
