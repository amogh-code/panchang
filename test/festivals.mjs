import { readFileSync } from 'node:fs'
import { festival, BY_ID } from '../js/engine/festivals.js'
const CENTRAL = { lat: 23 + 11 / 60, lon: 82.5, tz: 5.5 }
const quiet = process.argv.includes('-q')
let ok = 0; let n = 0; const miss = {}
const t0 = performance.now()
for (const line of readFileSync(new URL('../data-src/official.txt', import.meta.url), 'utf8').split('\n')) {
  if (!line || line[0] === '#') continue
  const [ys, rest] = line.split(': ')
  const y = +ys; const w = rest.split(' ')
  for (let i = 0; i < w.length; i += 2) {
    const id = w[i]; const [m, d] = w[i + 1].split('-').map(Number)
    const got = festival(id, y, CENTRAL)
    const hit = got.some(g => g.date.m === m && g.date.d === d)
    n++; if (hit) ok++; else (miss[id] ||= []).push(`${y}: official ${w[i + 1]}, got ${got.map(g => `${g.date.m}-${g.date.d} (${g.why}) ${fmt(g.span[0])}..${fmt(g.span[1])}`)}`)
  }
}
function fmt (jd) { const x = new Date((jd - 2440587.5) * 864e5 + 5.5 * 36e5); return x.toISOString().slice(5, 16).replace('T', ' ') }
console.log(`${ok}/${n} official dates reproduced in ${(performance.now() - t0).toFixed(0)} ms`)
if (!quiet) for (const [id, l] of Object.entries(miss)) { console.log(id, BY_ID[id].at || BY_ID[id].cut); l.forEach(x => console.log('   ', x)) }
