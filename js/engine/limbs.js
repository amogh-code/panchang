// The five limbs of the day, as events in time: when each tithi, nakshatra, yoga and karana begins and ends.
import { elongation, siderealMoon, siderealSun, yogaSum, wrap180, toUT, toTT } from './astro.js'

// fn: an angle that keeps growing. step: degrees per segment. rate: average degrees a day.
export const KINDS = {
  tithi: { fn: elongation, step: 12, count: 30, rate: 12.1907 },
  karana: { fn: elongation, step: 6, count: 60, rate: 12.1907 },
  nakshatra: { fn: siderealMoon, step: 360 / 27, count: 27, rate: 13.1764 },
  yoga: { fn: yogaSum, step: 360 / 27, count: 27, rate: 14.162 },
  moonSign: { fn: siderealMoon, step: 30, count: 12, rate: 13.1764 },
  sunSign: { fn: siderealSun, step: 30, count: 12, rate: 0.98561 },
  sunNakshatra: { fn: siderealSun, step: 360 / 27, count: 27, rate: 0.98561 }
}

// Solve fn(t) = target near a first guess. All of these angles move forward all the time, so Newton settles fast.
export function crossing (fn, target, guess, rate) {
  let t = guess
  for (let i = 0; i < 12; i++) {
    const off = wrap180(target - fn(t))
    const h = 0.02
    const v = i < 2 ? wrap180(fn(t + h) - fn(t - h)) / (2 * h) : rate
    if (i < 2) rate = v
    const dt = off / v
    t += dt
    if (Math.abs(dt) < 1e-7) break
  }
  return t
}

// Which segment is running at an instant (jde)
export const indexAt = (kind, jde) => { const k = KINDS[kind]; return Math.floor(k.fn(jde) / k.step) % k.count }

const memo = {}
// The segment that contains jd (UT): { index, start, end } in UT
export function segmentAt (kind, jd) {
  const k = KINDS[kind]
  const jde = toTT(jd)
  const a = k.fn(jde)
  const i = Math.floor(a / k.step) % k.count
  // A steady serial number, so every segment is solved once and remembered.
  const start = edge(kind, i, jde - (a - i * k.step) / k.rate)
  const end = edge(kind, (i + 1) % k.count, jde + ((i + 1) * k.step - a) / k.rate)
  return { index: i, start: toUT(start), end: toUT(end) }
}
function edge (kind, i, guess) {
  const k = KINDS[kind]
  const m = memo[kind] || (memo[kind] = new Map())
  const turn = 360 / k.rate
  const key = Math.round((guess - i * k.step / k.rate) / turn) * k.count + i
  // The guess can be a day or two off, never half a turn, so the key is safe for all but the slow Sun kinds near a wrap.
  let v = m.get(key)
  if (v === undefined || Math.abs(v - guess) > turn / 3) {
    v = crossing(k.fn, (i % k.count) * k.step, guess, k.rate)
    if (m.size > 60000) m.clear()
    m.set(key, v)
  }
  return v
}

// Every segment that touches [from, to] (UT)
export function segments (kind, from, to) {
  const out = []
  let s = segmentAt(kind, from)
  out.push(s)
  while (s.end < to) {
    s = segmentAt(kind, s.end + 1e-4)
    out.push(s)
  }
  return out
}
