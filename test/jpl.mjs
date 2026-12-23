import { readFileSync } from 'node:fs'
import * as A from '../js/engine/astro.js'
const f = process.argv[2]
const ref = JSON.parse(readFileSync(f))
const names = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']
const lo = +(process.argv[3] || 0); const hi = +(process.argv[4] || 1e9)
for (const n of names) {
  const e = []; const b = []; const slope = []
  ref.jde.forEach((jde, i) => {
    if (jde < lo || jde > hi) return
    const [lon, lat] = ref[n][i]
    const p = n === 'Sun' ? A.sunGeocentric(jde) : n === 'Moon' ? A.moonGeocentric(jde) : A.planetGeocentric(n.toLowerCase(), jde)
    e.push([A.wrap180(p.lon + A.nutation(jde).psi - lon) * 3600, (jde - 2451545) / 36525])
    b.push((p.lat - lat) * 3600)
  })
  const mean = e.reduce((s, x) => s + x[0], 0) / e.length
  const tm = e.reduce((s, x) => s + x[1], 0) / e.length
  const sl = e.reduce((s, x) => s + (x[0] - mean) * (x[1] - tm), 0) / e.reduce((s, x) => s + (x[1] - tm) ** 2, 0)
  const rms = Math.sqrt(e.reduce((s, x) => s + x[0] ** 2, 0) / e.length)
  const max = Math.max(...e.map(x => Math.abs(x[0])))
  const bm = Math.max(...b.map(Math.abs))
  console.log(n.padEnd(8), 'n', e.length, 'lon mean', mean.toFixed(3), 'slope/cy', sl.toFixed(3), 'rms', rms.toFixed(3), 'max', max.toFixed(3), '| lat max', bm.toFixed(3))
}
let t = performance.now(); let s = 0
for (let i = 0; i < 2000; i++) s += A.moonGeocentric(2451545 + i * 3.7).lon
console.log('moon full us', (performance.now() - t) / 2); t = performance.now()
for (let i = 0; i < 2000; i++) s += A.sunGeocentric(2451545 + i * 3.7).lon
console.log('sun full us', (performance.now() - t) / 2); t = performance.now()
let me = 0; let se = 0
for (let i = 0; i < 3000; i++) { const j = 2451545 + i * 3.3713; me = Math.max(me, Math.abs(A.wrap180(A.moonLon(j) - A.moonGeocentric(j).lon))); se = Math.max(se, Math.abs(A.wrap180(A.sunLon(j) - A.sunGeocentric(j).lon))) }
console.log('cheb err arcsec moon', me * 3600, 'sun', se * 3600)
