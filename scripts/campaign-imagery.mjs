// Draw the solar-system campaign images from the public MPC table of distant objects.
// Usage: node scripts/campaign-imagery.mjs Distant.txt
// Source: https://www.minorplanetcenter.net/iau/MPCORB/Distant.txt
import {readFileSync} from 'node:fs';
import sharp from 'sharp';

const [W, H] = [1800, 1160];
const rad = Math.PI / 180;
const field = (row, from, to) => row.slice(from, to).trim();
const objects = readFileSync(process.argv[2], 'utf8').split('\n').filter(row => row.length > 130).map(row => ({
  M: +field(row, 26, 35) * rad, w: +field(row, 37, 46) * rad, node: +field(row, 48, 57) * rad,
  i: +field(row, 59, 68) * rad, e: +field(row, 70, 79), a: +field(row, 92, 103),
  oppositions: /\d{4}-\d{4}/.test(row.slice(127, 136)) ? +field(row, 123, 126) : 1,
})).filter(o => o.a > 0 && o.e < 1);

// Heliocentric position projected on the ecliptic, in au, for eccentric anomaly E.
function project(o, E) {
  const u = o.a * (Math.cos(E) - o.e), v = o.a * Math.sqrt(1 - o.e ** 2) * Math.sin(E);
  const [cw, sw, cn, sn, ci] = [Math.cos(o.w), Math.sin(o.w), Math.cos(o.node), Math.sin(o.node), Math.cos(o.i)];
  return [u * (cw * cn - sw * sn * ci) - v * (sw * cn + cw * sn * ci), u * (cw * sn + sw * cn * ci) - v * (sw * sn - cw * cn * ci)];
}
function anomaly(o) {
  let E = o.e > 0.8 ? Math.PI : o.M;
  for (let k = 0; k < 60; k++) E -= (E - o.e * Math.sin(E) - o.M) / (1 - o.e * Math.cos(E));
  return E;
}
const sun = r => `<circle cx="${W / 2}" cy="${H / 2}" r="${r * 7}" fill="url(#sun)"/><circle cx="${W / 2}" cy="${H / 2}" r="${r}" fill="#fff3d6"/>`;
const svg = body => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><radialGradient id="sun"><stop offset="0" stop-color="#ffd58a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient>
  <radialGradient id="star"><stop offset="0" stop-color="#cfe6ff" stop-opacity=".8"/><stop offset=".35" stop-color="#6fa8ff" stop-opacity=".28"/><stop offset="1" stop-color="#6fa8ff" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="#05070b"/>${body}</svg>`);
const save = (name, body) => sharp(svg(body)).webp({quality: 74}).toFile(`public/imagery/${name}.webp`);
const at = ([x, y], s) => `${(W / 2 + x * s).toFixed(1)},${(H / 2 - y * s).toFixed(1)}`;

// Known objects farther from the Sun than Neptune at the epoch of the table, with the orbits of the giant planets.
const beyond = objects.filter(o => o.a * (1 - o.e * Math.cos(anomaly(o))) > 30.07);
const near = 11.4;
const planets = [5.2, 9.58, 19.2, 30.07].map((a, k) => `<circle cx="${W / 2}" cy="${H / 2}" r="${a * near}" fill="none" stroke="#5cc8ff" stroke-opacity="${k === 3 ? 0.9 : 0.35}" stroke-width="${k === 3 ? 3 : 1.6}"/>`).join('');
const dots = beyond.map(o => { const [x, y] = at(project(o, anomaly(o)), near).split(','); return `<circle cx="${x}" cy="${y}" r="2.5"/>`; }).join('');
await save('tno-belt', planets + `<g fill="#e8f1ff" fill-opacity=".72">${dots}</g>` + sun(7));

// Orbits that stay beyond Neptune and reach far out, from objects seen at two or more oppositions.
const extreme = objects.filter(o => o.a >= 150 && o.a * (1 - o.e) >= 40 && o.oppositions >= 2);
const far = 0.62;
const paths = extreme.map(o => `<path d="M${Array.from({length: 361}, (_, k) => at(project(o, k * rad), far)).join('L')}Z"/>`).join('');
await save('distant-orbits', `<g fill="none" stroke="#9fc4ff" stroke-opacity=".62" stroke-width="2.2">${paths}</g><circle cx="${W / 2}" cy="${H / 2}" r="${30.07 * far}" fill="none" stroke="#5cc8ff" stroke-width="2.5"/>` + sun(4));

// Schematic: a visible star and a dark companion around their common centre of mass.
const c = [W / 2, H / 2];
await save('dark-companion', `<g fill="none" transform="rotate(-16 ${c})">
  <ellipse cx="${c[0]}" cy="${c[1]}" rx="300" ry="135" stroke="#9fc4ff" stroke-width="3"/>
  <ellipse cx="${c[0]}" cy="${c[1]}" rx="640" ry="288" stroke="#9fc4ff" stroke-opacity=".5" stroke-width="2.4" stroke-dasharray="4 14" stroke-linecap="round"/>
  <path d="M${c[0] - 12} ${c[1]}h24M${c[0]} ${c[1] - 12}v24" stroke="#e8f1ff" stroke-width="2.4"/>
  <circle cx="${c[0] - 300}" cy="${c[1]}" r="210" fill="url(#star)"/><circle cx="${c[0] - 300}" cy="${c[1]}" r="46" fill="#eef6ff"/>
  <circle cx="${c[0] + 640}" cy="${c[1]}" r="17" fill="#05070b" stroke="#9fc4ff" stroke-width="3"/></g>`);

await sharp('public/images/jades-transients.jpg').extract({left: 0, top: 380, width: 1400, height: 903}).webp({quality: 82}).toFile('public/imagery/jades-transients-wide.webp');
console.log({beyondNeptune: beyond.length, extreme: extreme.length});
