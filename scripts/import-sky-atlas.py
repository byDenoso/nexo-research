"""Build NEXO's comparison plates and 3-D catalogues from public numerical products.

An offline reproduction step, never part of Next builds. Python 3.12, numpy,
scipy, astropy, astropy-healpix, Pillow, requests, contourpy. Pass an empty cache directory
(~4 GB free) or reuse the original downloads. See sky/sources.json for SHA-256.
"""
import csv
import gzip
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

import astropy.units as u
import numpy as np
from contourpy import contour_generator
import requests
from astropy.coordinates import Galactocentric, SkyCoord
from astropy.io import fits
from astropy.wcs import WCS
from astropy_healpix import HEALPix
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = Path(__file__).resolve().parents[1] / 'public/observatory/sky'
CACHE = Path(sys.argv[1])
LAMBDA = 'https://lambda.gsfc.nasa.gov'
ACT = LAMBDA + '/data/act/maps/published/act_dr6.02_std_AA_night_pa5_f150_4way_coadd_map.fits'
SPT = LAMBDA + '/data/suborbital/SPT/chown_2018/maps_sptonly/spt_150ghz_calibrated_bdrymasked_reso_1p75am.fits.gz'
PLANCK = 'https://irsa.ipac.caltech.edu/data/Planck/release_2/all-sky-maps/maps/component-maps/cmb/COM_CMB_IQU-smica_1024_R2.02_full.fits'
LVDB = 'https://github.com/apace7/local_volume_database/releases/download/v1.1.3/comb_all.csv'
CF4 = 'https://leolardo.github.io/Laniakea_Backreaction/'
sources = {}
OUT.mkdir(parents=True, exist_ok=True)
CACHE.mkdir(parents=True, exist_ok=True)


def emit(name, obj):
    (OUT / (name + '.json')).write_text(json.dumps(obj, ensure_ascii=False, allow_nan=False,
        indent=2 if name == 'sources' else None, separators=(',', ':')) + '\n')


def get(name, url, byte_range=None):
    path = CACHE / name
    if not path.exists():
        headers = {'Range': 'bytes=' + byte_range} if byte_range else {}
        with requests.get(url, headers=headers, stream=True, timeout=180) as req:
            req.raise_for_status()
            if byte_range:
                assert req.headers['Content-Range'].startswith('bytes ' + byte_range + '/')
            with path.with_suffix('.part').open('wb') as f:
                for chunk in req.iter_content(512 * 1024):
                    f.write(chunk)
        path.with_suffix('.part').replace(path)
    with path.open('rb') as f:
        digest = hashlib.file_digest(f, 'sha256').hexdigest()
    if byte_range:
        sources.setdefault('ACT', {'url': url, 'bytes_sha256': {}})['bytes_sha256'][byte_range] = digest
    else:
        sources[name] = {'url': url, 'sha256': digest}
    return path


def galaxies():
    rows = []
    for r in csv.DictReader(get('catalog', LVDB).open()):
        if r['key'] in ['m_031', 'm_033']:
            group = 'm31'
        elif r['table'] in ('dwarf_mw', 'dwarf_m31'):
            group = r['table'][6:]
        elif r['table'] == 'dwarf_local_field' and float(r['distance_lg'] or 'inf') <= 1000:
            group = 'field'
        else:
            continue
        d, ra, dec = map(float, (r['distance'], r['ra'], r['dec']))
        # Some LVDB rows have zero placeholders in distance_em/ep but published modulus errors.
        def error(suffix, sign):
            value = float(r['distance_' + suffix] or 0)
            if value > 0:
                return value
            dm = float(r['distance_modulus_' + suffix] or 0)
            if dm > 0:
                return round(abs(d * (10 ** (sign * dm / 5) - 1)), 2)
            return None
        xyz = SkyCoord(ra*u.deg, dec*u.deg, distance=d*u.kpc).transform_to(
            Galactocentric(galcen_distance=8.122*u.kpc, z_sun=20.8*u.pc)).cartesian.xyz.value
        assert abs(np.linalg.norm(xyz) - float(r['distance_gc'])) < 0.02
        rows.append(dict(key=r['key'], name=r['name'], group=group, host=r['host'],
            confirmed=r['confirmed_galaxy']=='1', real=r['confirmed_real']=='1',
            ra=ra, dec=dec, xyz=xyz.round(4).tolist(), distance=d,
            minus=error('em', -1), plus=error('ep', 1), ref=r['ref_distance'],
            adopted=r['distance_measurement_method']=='host'))
    assert len(rows) == 129 and len({r['key'] for r in rows}) == len(rows)
    emit('local', rows)


def thumbnail():
    # A separate, face-on projection of the Milky Way sample for the home page.
    points=json.loads((OUT/'local.json').read_text())
    svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-240 -165 480 330"><rect x="-240" y="-165" width="480" height="330" fill="#071427"/>']
    for radius in (50,100,150,200):
        svg.append(f'<circle r="{radius}" stroke="#79a0c4" stroke-opacity=".45" fill="none"/>')
    svg.append('<path d="M-240 0H240 M0 -165V165" stroke="#365270" stroke-dasharray="4 6"/>')
    for p in points:
        if p['group']!='mw':
            continue
        x,y,z=p['xyz']
        color='#addbff' if p['confirmed'] else '#071427'
        svg.append(f'<circle cx="{x:.3f}" cy="{-y:.3f}" r="4.6" fill="{color}" stroke="#b7dfff" stroke-width="1.7"/>')
    svg.append('<circle r="13" stroke="#ffcb80" stroke-width="2" fill="none"/><circle r="7" fill="#ffcb80"/></svg>')
    (OUT/'milky-way.svg').write_text(''.join(svg)+'\n')


def basin():
    # Read numerical coordinates only. No external scripts, model fits or velocities.
    html = get('cf4pg', CF4).read_text()
    for found in re.finditer(r'Plotly\.newPlot\(\s*"[a-z0-9-]+",\s*', html):
        traces, end = json.JSONDecoder().raw_decode(html, found.end())
        if len(traces) != 1 or len(traces[0]['x']) != 4079:
            continue
        layout, _ = json.JSONDecoder().raw_decode(html[end:].lstrip(', \n\t'))
        assert layout['coloraxis']['colorbar']['title']['text'] == 'Radial velocity (km/s)'
        assert all(layout['scene'][k+'axis']['title']['text'] == 'SG'+k.upper()+' (Mpc/h)' for k in 'xyz')
        cells = np.array([traces[0][k] for k in 'xyz']).T
        assert len(np.unique(cells, axis=0)) == 4079 and np.any((cells==0).all(axis=1))
        step = 7.8125
        assert np.all(cells % step == 0)
        # Horizontal contours of the binary occupancy grid at half a cell.
        # No smoothing, extrapolation, synthetic galaxies or fitted velocity field.
        grid = (cells/step).astype(int)
        levels=[]
        for z in np.unique(grid[:,2]):
            xy = grid[grid[:,2]==z,:2]
            xx,yy = [np.arange(a.min()-1,a.max()+2) for a in xy.T]
            mask = np.zeros((len(yy),len(xx)))
            mask[xy[:,1]-yy[0],xy[:,0]-xx[0]]=1
            segments=contour_generator(x=xx,y=yy,z=mask).lines(.5)
            levels.append(dict(z=int(z),rings=[path.tolist() for path in segments]))
        emit('laniakea', {'step':step, 'cells':grid.tolist(),'levels':levels})
        # Wide projection for the observatory index, with the Milky Way at the origin.
        t,b=2.36,.69
        basis=np.array([[np.cos(t),np.sin(t),0],[-np.sin(t)*np.sin(b),np.cos(t)*np.sin(b),-np.cos(b)]])
        screen=cells@basis.T
        centre=(screen.min(0)+screen.max(0))/2
        scale=min(950/np.ptp(screen[:,0]),520/np.ptp(screen[:,1]))
        def place(v):
            return (np.array(v)@basis.T-centre)*scale+[600,300]
        lines=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600">']
        for lev in levels:
            for ring in lev['rings']:
                path=' '.join(f'{u:.1f},{v:.1f}'for u,v in place(np.array([[x,y,lev['z']]for x,y in ring])*step))
                lines.append(f'<polygon points="{path}" stroke="#7eb2f5" stroke-opacity=".48" fill="#4679b8" fill-opacity=".07"/>')
        dots=''.join(f'M{x:.1f} {y:.1f}h.01' for x,y in place(cells))
        lines.append(f'<path d="{dots}" stroke-linecap="round" stroke="#a7cbff" opacity=".6" stroke-width="3.2"/>')
        x,y=place([0,0,0])
        lines.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="9" stroke="#ffcb80" stroke-width="2" fill="none"/><circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="#ffcb80"/></svg>')
        (OUT/'laniakea.svg').write_text(''.join(lines)+'\n')
        return
    raise ValueError('Missing CF4 grid')


def spectra():
    output = {}
    for pol in ('TT','TE','EE'):
        url = f'{LAMBDA}/graphics/{pol.lower()}_spectrum/{pol}_data_2026feb_csv_format.dat'
        series = {'Planck':[], 'ACT':[], 'SPT':[]}
        for r in csv.reader(get(pol, url).open()):
            experiment = r[0].strip()
            if experiment.startswith('Planck_2018'):
                instrument = 'Planck'
            elif experiment in ('ACT_DR6_2025','SPT-3G_D1_2025'):
                instrument = experiment[:3]
            else:
                continue
            assert len(r)==8 and not r[7].strip()
            series[instrument].append([float(r[k]) for k in (2,4,5,6)])
        for v in series.values():
            v.sort()
            assert len(v) == len(set(q[0] for q in v)) and all(q[2]>0 and q[3]>0 for q in v)
        output[pol] = series
    emit('spectra', output)
    # Thumbnail of the measured TT data, a locator for the interactive figure.
    markers = []
    for name, color in zip(('Planck','ACT','SPT'), ('#bad5ff','#ffbb68','#45ded0')):
        for ell, power, lo, hi in output['TT'][name]:
            if ell > 3000:
                continue
            x, y = 30 + ell*.22, 358 - power*.046
            markers.append(f'<path d="M{x:.2f} {y+lo*.046:.2f}V{y-hi*.046:.2f}" stroke="{color}" stroke-width="2"/><circle cx="{x:.2f}" cy="{y:.2f}" r="3.6" fill="{color}"/>')
    (OUT/'tt.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 464"><rect width="720" height="464" fill="#071528"/><g opacity=".22" stroke="#bbd6ff">' +
        ''.join(f'<path d="M30 {358-i*46}h660"/>' for i in range(7)) + '</g>'+''.join(markers)+'</svg>\n')


def maps():
    # Pixel-centred tangent field. One arcminute per pixel on the tangent plane.
    field = WCS(naxis=2)
    field.wcs.ctype = ['RA---TAN', 'DEC--TAN']
    field.wcs.crval = [15, -50]
    field.wcs.crpix = [360.5, 270.5]
    field.wcs.cdelt = [-1/60, 1/60]
    y,x = np.indices((540,720))
    sky = field.pixel_to_world(x, 539-y)
    p = get('planck', PLANCK)
    gz = get('spt150', SPT)
    s = CACHE/'spt.fits'
    if not s.exists():
        with gzip.open(gz) as src, s.open('wb') as dst:
            shutil.copyfileobj(src,dst)
    with fits.open(p) as h:
        assert h[1].header['TUNIT1']=='K_CMB' and h[1].header['ORDERING']=='NESTED'
        gal = sky.galactic
        smica = HEALPix(nside=1024,order='nested').interpolate_bilinear_lonlat(gal.l,gal.b,h[1].data['I_STOKES']) * 1e6
    with fits.open(s) as h:
        assert h[1].header['NSIDE']==8192 and h[1].header['ORDERING']=='RING'
        south = HEALPix(nside=8192,order='ring').interpolate_bilinear_lonlat(sky.ra,sky.dec,h[1].data['I'].reshape(-1))
    header = fits.Header.fromstring(get('pa5',ACT,'0-2879').read_bytes())
    assert header['FREQ']=='f150' and header['ARRAY']=='pa5' and header['BUNIT']=='uK'
    ax,ay = WCS(header,naxis=2).world_to_pixel(sky)
    first = int(ay.min())//64*64
    rows = []
    for i in range(first, int(np.ceil(ay.max()))+1, 64):
        lo,n = 2880+i*43200*4,43200*4*64
        (CACHE/'pa5rows').mkdir(exist_ok=True)
        f = get(f'pa5rows/row{i}', ACT, f'{lo}-{lo+n-1}')
        rows.append(np.fromfile(f,dtype='>f4').reshape(64,43200)[:,16000:22000])
    assert ax.min()>16000 and ax.max()<21999
    atacama = map_coordinates(np.vstack(rows), [ay-first,ax-16000], order=1)
    palette = np.array([[23,41,133],[64,115,255],[242,245,250],[245,158,69],[179,41,31]])
    lut = np.column_stack([np.interp(np.linspace(0,4,256),range(5),v) for v in palette.T])
    plates, detail = [], []
    for key, arr in [('planck',smica),('act',atacama),('spt',south)]:
        assert np.isfinite(arr).all() and np.max(abs(arr))<1e6 and np.count_nonzero(arr)>arr.size*.99
        # Identical additional 3 arcmin FWHM for display, no beam deconvolution.
        arr = gaussian_filter(arr,3/np.sqrt(8*np.log(2)))
        plates.append(arr.ravel())
        fine = arr - gaussian_filter(arr, 30/np.sqrt(8*np.log(2)))
        detail.append(fine.ravel())
        for suffix, data, limit in [('', arr, 300), ('-fine', fine, 100)]:
            tile = Image.fromarray(np.rint(np.clip(data/(2*limit)+.5,0,1)*255).astype(np.uint8))
            tile.putpalette(lut.round().astype(np.uint8).tobytes())
            tile.save(OUT/(key+suffix+'.png'),optimize=True)
    print('Map registration diagnostic, Pearson r (not a cosmological test):', np.corrcoef(plates), np.corrcoef(detail))
    sources['field'] = {'crval_deg':[15,-50], 'crpix':[360.5,270.5], 'projection':'ICRS TAN',
        'size':[720,540], 'cdelt_arcmin':[-1,1], 'top':'north', 'resampling':'bilinear',
        'additional_fwhm_arcmin':3,'display_uK':[-300,300],
        'fine_subtract_gaussian_fwhm_arcmin':30, 'fine_display_uK':[-100,100]}


if __name__ == '__main__':
    galaxies()
    thumbnail()
    basin()
    spectra()
    maps()
    sources['outputs_sha256'] = {f.name:hashlib.sha256(f.read_bytes()).hexdigest()
        for f in sorted(OUT.iterdir()) if f.name!='sources.json'}
    emit('sources',sources)
