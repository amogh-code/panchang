import { readFileSync } from 'node:fs'
import { festival, ekadashis } from '../js/engine/festivals.js'
const C = { lat: 23 + 11 / 60, lon: 82.5, tz: 5.5 }
const rd = f => readFileSync(new URL('../data-src/' + f, import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#')
let ok = 0; let n = 0
for (const l of rd('official-1948.txt')) { const [id, d] = l.split(' '); const [y, m, dd] = d.split('-').map(Number); const g = festival(id, y, C); const hit = g.some(x => x.date.m === m && x.date.d === dd); n++; if (hit) ok++; else console.log(id, d, g.map(x => JSON.stringify(x.date) + x.why)) }
console.log(ok + '/' + n)
const e = [...ekadashis(2026, C), ...ekadashis(2027, C)].map(x => `${x.date.y}-${String(x.date.m).padStart(2, 0)}-${String(x.date.d).padStart(2, 0)}`)
console.log('ekadashi', rd('ekadashi-1948.txt').map(d => e.includes(d) ? 1 : d).join(' '), '| 2026 has', ekadashis(2026, C).length)
for (const y of [2024, 2026, 2029]) console.log(y, festivalY(y))
function festivalY (y) { return ['ugadi', 'gangadussehra', 'vatsavitri', 'onam', 'karthigai', 'thaipusam', 'ahoi', 'dhanteras', 'radha', 'anant', 'navratri', 'vishu'].map(id => id + ' ' + festival(id, y, C).map(g => g.date.m + '-' + g.date.d)).join(', ') }
