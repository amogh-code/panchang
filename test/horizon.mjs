import { readFileSync } from 'node:fs'
import { sunTimes, nextMoon } from '../js/engine/horizon.js'
import { dayNumber } from '../js/engine/astro.js'
const cities = [['Chennai', 13.0833, 80.2833], ['Delhi', 28.65, 77.2167], ['Kolkata', 22.5333, 88.3667], ['Mumbai', 18.9333, 72.8333]]
const rows = readFileSync(new URL('../data-src/riseset-raw.txt', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#')
const IST = 5.5 / 24
const stat = { rise: [], set: [], moonrise: [], moonset: [] }
const per = {}
for (const l of rows) {
  const [md, ...cs] = l.split(';')
  const n = dayNumber(2026, +md.slice(0, 2), +md.slice(2))
  cs.forEach((c, i) => {
    const place = { lat: cities[i][1], lon: cities[i][2] }
    const pub = c.split(',').map(x => x === '--' ? null : x.split(' ').map(Number)).map(x => x && n - 0.5 + (x[0] * 60 + x[1]) / 1440 - IST)
    const s = sunTimes(n, place)
    stat.rise.push((s.rise - pub[0]) * 1440); stat.set.push((s.set - pub[1]) * 1440)
    ;(per[cities[i][0]] ||= []).push([(s.rise - pub[0]) * 1440, (s.set - pub[1]) * 1440])
    if (pub[2]) { const m = nextMoon(pub[2] - 0.2, place, 'rise'); stat.moonrise.push((m - pub[2]) * 1440); if (Math.abs(stat.moonrise.at(-1)) > 1) console.log('moonrise', md, cities[i][0], c, stat.moonrise.at(-1).toFixed(2)) }
    if (pub[3]) { const m = nextMoon(pub[3] - 0.2, place, 'set'); stat.moonset.push((m - pub[3]) * 1440); if (Math.abs(stat.moonset.at(-1)) > 1) console.log('moonset', md, cities[i][0], c, stat.moonset.at(-1).toFixed(2)) }
  })
}
for (const [k, d] of Object.entries(stat)) { const mean = d.reduce((a, b) => a + b, 0) / d.length; console.log(k, 'n', d.length, 'mean', mean.toFixed(3), 'sd', Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / d.length).toFixed(3), 'max', Math.max(...d.map(Math.abs)).toFixed(2)) }
for (const [c, d] of Object.entries(per)) console.log(c, 'rise', (d.reduce((a, b) => a + b[0], 0) / d.length).toFixed(2), 'set', (d.reduce((a, b) => a + b[1], 0) / d.length).toFixed(2))
