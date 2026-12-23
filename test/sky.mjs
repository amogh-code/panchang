// Moon phases, sign entries and planet longitudes from the Positional Astronomy Centre against the engine.
import { readFileSync } from 'node:fs'
import * as A from '../js/engine/astro.js'
import { crossing } from '../js/engine/limbs.js'
import { ekadashis } from '../js/engine/festivals.js'
const read = f => readFileSync(new URL('../data-src/' + f, import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#')
const ist = (d, t) => { const [y, m, dd] = d.split('-').map(Number); const [h, mi] = t.split(':').map(Number); return A.dayNumber(y, m, dd) - 0.5 + (h * 60 + mi) / 1440 - 5.5 / 24 }
const say = (n, l) => { const a = l.map(x => Math.abs(x)); console.log(n.padEnd(16), 'n', l.length, 'mean', (l.reduce((s, x) => s + x, 0) / l.length).toFixed(3), 'max', Math.max(...a).toFixed(3)) }
const P = { N: 0, Q: 90, F: 180, L: 270 }; const d = []
for (const l of read('phases-raw.txt')) { const [p, dt, t] = l.split(' '); const pub = ist(dt, t); d.push((A.toUT(crossing(A.elongation, P[p], A.toTT(pub), 12.19)) - pub) * 1440); if (Math.abs(d.at(-1)) > 1) console.log('  ', l, d.at(-1).toFixed(2)) }
say('phases, min', d)
const S = 'Mesha Vrisha Mithuna Karkata Simha Kanya Tula Vrischika Dhanus Makara Kumbha Mina'.split(' ')
const by = {}
for (const l of read('transits-raw.txt')) {
  const [b, s0, dt, t] = l.split(" "); const s = s0.replace("(R)", "").replace("Vrishchika", "Vrischika"); const i = S.indexOf(s); if (i < 0) { console.log('?', l); continue }
  if (b === 'Jupiter' && dt === '2026-06-25') { console.log('   left out, 23 days from any crossing, likely a misprint or typing slip:', l); continue }
  const back = l.includes('(R)'); const pub = ist(dt, t); const target = ((i + (back ? 1 : 0)) % 12) * 30
  const name = b.toLowerCase()
  const f = b === 'Sun' ? A.siderealSun : b === 'Moon' ? A.siderealMoon : b.startsWith('Rahu') ? null : j => A.mod360(A.planetGeocentric(name, j).lon - A.ayanamsa(j))
  if (!f) continue
  const j = A.toTT(pub); const off = A.wrap180(f(j) - target); const v = A.wrap180(f(j + 0.05) - f(j - 0.05)) / 0.1
  ;(by[b] ||= []).push(-off / v * 1440); if (Math.abs(off / v * 1440) > (b === 'Sun' || b === 'Moon' ? 1.2 : 20)) console.log('  ', l, (-off / v * 1440).toFixed(1), 'min')
}
for (const b in by) say(b + ' entry, min', by[b])
const cols = ['mars', 'mercury', 'jupiter', 'venus', 'saturn']; const pl = {}
for (const l of read('planets-raw.txt')) { const [dt, ...c] = l.split('|'); const j = A.toTT(ist(dt, '5:30')); c.forEach((x, i) => { const [s, g, m, q] = x.split(' ').map(Number); const e = A.wrap180(A.planetGeocentric(cols[i], j).lon - A.ayanamsa(j) - (s * 30 + g + m / 60 + q / 3600)) * 3600; (pl[cols[i]] ||= []).push(e); if (Math.abs(e) > 5) console.log('  ', dt, cols[i], e.toFixed(1)) }) }
for (const b in pl) say(b + ', arcsec', pl[b])
for (const y of [2025, 2026, 2027]) console.log(y, 'ekadashis', ekadashis(y, { lat: 23.18, lon: 82.5, tz: 5.5 }).length)
