// Heavy sums, off the main thread: the date map of the globe and the accuracy check.
import { festival, BY_ID } from './engine/festivals.js'
import { segments } from './engine/limbs.js'
import { sunLon, moonLon, moonGeocentric, sunGeocentric, nutation, wrap180, dayNumber } from './engine/astro.js'
import { dayAt } from './engine/calendar.js'
import { OFFICIAL, ENDS, JPL } from '../data/check.js'

const CENTRAL = { lat: 23 + 11 / 60, lon: 82.5, tz: 5.5 }
const jobs = {
  // Which day the festival falls on, along each line of latitude, with the longitudes where it flips
  globe ({ id, y }, tell) {
    const day = (lat, lon) => { const r = festival(id, y, { lat, lon })[0]; return r ? r.n : null }
    const rows = []; let mid = null
    for (let lat = -65; lat <= 70; lat += 5) {
      const cuts = []; let a = -180; let va = day(lat, -179.99); const first = va
      for (let b = -165; b <= 180; b += 15) {
        const vb = day(lat, b === 180 ? 179.99 : b)
        if (vb !== va) { let lo = a; let hi = b; let vh = vb; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; const v = day(lat, m); if (v === va) lo = m; else { hi = m; vh = v } } cuts.push([(lo + hi) / 2, vh]); if (vh !== vb) cuts.push([b - 0.01, vb]) }
        a = b; va = vb
      }
      if (first !== null) mid ??= first
      const d = first === null ? null : dayAt(first, { lat, lon: 0 })
      rows.push({ lat, first, cuts, set: d && d.set - first })
    }
    tell({ rows })
  },
  check (_, tell) {
    const t0 = performance.now()
    for (const [id, years] of Object.entries(OFFICIAL)) {
      const row = {}
      for (const [y, md] of Object.entries(years)) {
        const got = festival(id, +y, CENTRAL)
        row[y] = md.split(' ').map(s => { // two dates when the lunar year brings a festival round twice
          const [m, d] = s.split('-').map(Number); const n = dayNumber(+y, m, d)
          return got.reduce((b, g) => Math.abs(g.n - n) < Math.abs(b - n) ? g.n : b, Infinity) - n
        })
      }
      tell({ part: 'festival', id, row })
    }
    const day = s => { const m = +s.slice(0, 2); const d = +s.slice(2, 4); return dayNumber(m < 3 || (m === 3 && d < 22) ? 2027 : 2026, m, d) }
    const err = []
    for (const kind in ENDS) {
      const seg = segments(kind, day('0322') - 1, day('0321') + 1.5).map(s => s.end); let i = 0
      for (const e of ENDS[kind]) {
        const [dd, t] = e.split(' '); const [h, m] = t.split('-').map(Number); const pub = day(dd) - 0.5 + (h * 60 + m) / 1440 - 5.5 / 24
        while (i + 1 < seg.length && Math.abs(seg[i + 1] - pub) <= Math.abs(seg[i] - pub)) i++
        err.push((seg[i] - pub) * 1440)
      }
    }
    tell({ part: 'ends', err })
    const jpl = JPL.map(([t, s, m]) => { const p = nutation(t).psi; return [t, wrap180(sunGeocentric(t).lon + p - s) * 3600, wrap180(moonGeocentric(t).lon + p - m) * 3600] })
    tell({ part: 'jpl', jpl, ms: performance.now() - t0 })
  }
}
onmessage = e => { const { job, key, ...rest } = e.data; jobs[job](rest, r => postMessage({ job, key, ...r })) }
export { BY_ID, sunLon, moonLon }
