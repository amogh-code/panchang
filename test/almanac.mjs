// End times printed in the Rashtriya Panchang against the engine, minute by minute.
import { readFileSync } from 'node:fs'
import { segments } from '../js/engine/limbs.js'
import { dayNumber } from '../js/engine/astro.js'
const rows = readFileSync(new URL('../data-src/rp1948.txt', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|'))
const day = mmdd => { const m = +mmdd.slice(0, 2); const d = +mmdd.slice(2); return dayNumber(m < 3 || (m === 3 && d < 22) ? 2027 : 2026, m, d) }
const from = day('0322') - 0.5 - 5.5 / 24; const to = day('0321') + 1.5
const col = { tithi: 1, nakshatra: 2, yoga: 3 }
for (const kind of Object.keys(col)) {
  const pub = []
  for (const r of rows) for (const e of r[col[kind]].split(',')) if (/\d/.test(e)) { const [h, m] = e.split('-').map(Number); pub.push({ day: r[0], t: day(r[0]) - 0.5 + (h * 60 + m) / 1440 - 5.5 / 24, s: e }) }
  const seg = segments(kind, from, to)
  const diffs = []; const bad = []
  for (const p of pub) {
    let best = null
    for (const s of seg) if (!best || Math.abs(s.end - p.t) < Math.abs(best.end - p.t)) best = s
    const d = (best.end - p.t) * 1440
    diffs.push(d)
    if (Math.abs(d) > 1.01) bad.push(`${p.day} ${p.s} ${kind}#${best.index + 1} diff ${d.toFixed(2)} min`)
  }
  const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length
  const sd = Math.sqrt(diffs.reduce((a, b) => a + (b - mean) ** 2, 0) / diffs.length)
  const within = x => diffs.filter(d => Math.abs(d) <= x).length
  console.log(kind, 'n', pub.length, 'mean min', mean.toFixed(3), 'sd', sd.toFixed(3), 'max', Math.max(...diffs.map(Math.abs)).toFixed(2), '<=0.5:', within(0.5), '<=1:', within(1.01), 'segments in span', seg.length)
  bad.forEach(b => console.log('   ', b))
}
