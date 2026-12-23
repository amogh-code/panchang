// The calendar layer: a place's day (sunrise to sunrise), its parts, and which lunar month a moment belongs to.
import { elongation, siderealSun, sunLon, toTT, toUT, dayNumber, dateOfDay } from './astro.js'
import { crossing, segmentAt } from './limbs.js'
import { sunTimes, nextMoon } from './horizon.js'

export const SYNODIC = 29.530588861
const NM0 = 2451550.09766 // a new moon, 6 January 2000

// ---------- new moons and lunar months ----------
const nmCache = new Map()
export function newMoon (k) { // UT instant of new moon number k
  let v = nmCache.get(k)
  if (v === undefined) { v = toUT(crossing(elongation, 0, NM0 + SYNODIC * k, 12.1907)); nmCache.set(k, v) }
  return v
}
export function lunationAt (jd) {
  let k = Math.floor((jd - NM0) / SYNODIC)
  while (newMoon(k) > jd) k--
  while (newMoon(k + 1) <= jd) k++
  return k
}
const sunSign = jd => Math.floor(siderealSun(toTT(jd)) / 30)
const monthCache = new Map()
// A lunar month runs from new moon to new moon and takes its name from the Sun:
// the month in which the Sun enters Mesha is Chaitra, and so on round. If the Sun enters no new sign
// before the next new moon, the month is a repeat (adhika). If it enters two, a name is skipped (kshaya).
export function lunarMonth (k) {
  let v = monthCache.get(k)
  if (v) return v
  const a = sunSign(newMoon(k)); const b = sunSign(newMoon(k + 1))
  const moved = (b - a + 12) % 12
  v = { k, month: (a + 1) % 12, adhika: moved === 0, kshaya: moved === 2, start: newMoon(k), end: newMoon(k + 1), signStart: a, signEnd: b }
  monthCache.set(k, v)
  return v
}
// The instant tithi t (1..30) of lunation k begins; t = 31 is the end of the month
const tithiCache = new Map()
export function tithiStart (k, t) {
  if (t === 1) return newMoon(k)
  if (t === 31) return newMoon(k + 1)
  const key = k * 32 + t
  let v = tithiCache.get(key)
  if (v === undefined) {
    const a = newMoon(k); const b = newMoon(k + 1)
    v = toUT(crossing(elongation, (t - 1) * 12, toTT(a + (b - a) * (t - 1) / 30), 12.1907))
    tithiCache.set(key, v)
  }
  return v
}
export const tithiSpan = (k, t) => [tithiStart(k, t), tithiStart(k, t + 1)]

// ---------- the day ----------
const MIN = 1 / 1440
// All the parts of the Hindu day that begins at sunrise on civil day n. Times in UT.
const dayCache = new Map()
export function dayAt (n, place, rule) {
  const key = `${n}|${place.lat}|${place.lon}|${rule || ''}`
  let d = dayCache.get(key)
  if (d !== undefined) return d
  const today = sunTimes(n, place, rule); const next = sunTimes(n + 1, place, rule)
  if (!today || !next) { dayCache.set(key, null); return null }
  const { rise, set, noon } = today
  const L = set - rise; const N = next.rise - set
  const part = (a, b) => [rise + L * a, rise + L * b]
  d = {
    n, rise, set, noon, nextRise: next.rise, dayLength: L, nightLength: N,
    sunrise: [rise, rise],
    dawn: [rise - 96 * MIN, rise], // arunodaya: four ghatis before sunrise
    nextDawn: [next.rise - 96 * MIN, next.rise],
    morning: part(0, 1 / 5),
    forenoon: part(0, 1 / 2),
    midday: part(2 / 5, 3 / 5), // madhyahna, the middle fifth
    afternoon: part(3 / 5, 4 / 5), // aparahna, the fourth fifth
    sunset: [set, set],
    evening: [set, set + N / 5], // pradosha: the first fifth of the night
    midnight: [set + N * 7 / 15, set + N * 8 / 15], // nishita: the eighth of fifteen night muhurtas
    muhurta: L / 15, nightMuhurta: N / 15
  }
  if (dayCache.size > 40000) dayCache.clear()
  dayCache.set(key, d)
  return d
}
export function moonriseOf (n, place, rule) {
  const d = dayAt(n, place, rule)
  if (!d) return null
  if (d.moonrise === undefined) d.moonrise = nextMoon(d.rise, place, 'rise', d.nextRise - d.rise)
  return d.moonrise
}
export function moonsetOf (n, place, rule) {
  const d = dayAt(n, place, rule)
  if (!d) return null
  if (d.moonset === undefined) d.moonset = nextMoon(d.rise, place, 'set', d.nextRise - d.rise)
  return d.moonset
}
// The civil day number whose sunrise-to-sunrise day contains an instant
export function dayContaining (jd, place, rule) {
  let n = Math.floor(jd + place.lon / 360 + 0.5)
  for (let i = 0; i < 2; i++) { const d = dayAt(n, place, rule); if (d && jd < d.rise) n--; else if (d && jd >= d.nextRise) n++; else break }
  return n
}
// Slices of the day ruled by the weekday, counted in eighths of daylight
const RAHU = [8, 2, 7, 5, 6, 4, 3]; const YAMA = [5, 4, 3, 2, 1, 7, 6]; const GULIKA = [7, 6, 5, 4, 3, 2, 1]
export function dayPeriods (d, weekday) {
  const e = d.dayLength / 8
  const p = i => [d.rise + e * (i - 1), d.rise + e * i]
  return {
    rahu: p(RAHU[weekday]), yamaganda: p(YAMA[weekday]), gulika: p(GULIKA[weekday]),
    abhijit: [d.rise + d.dayLength * 7 / 15, d.rise + d.dayLength * 8 / 15],
    brahma: [d.rise - 2 * 48 * MIN, d.rise - 48 * MIN]
  }
}

// ---------- the Sun's months ----------
const signCache = new Map()
// The instant the Sun enters sidereal sign s (0 = Mesha) in Gregorian year y (UT)
export function sunIngress (y, s) {
  const key = y * 12 + s
  let v = signCache.get(key)
  if (v === undefined) {
    // Mesha near 14 April; signs follow at about 30.44 days
    const guess = dayNumber(y, 4, 14) + (s <= 8 ? s : s - 12) * 30.4369
    v = toUT(crossing(siderealSun, s * 30, guess, 0.98561))
    signCache.set(key, v)
  }
  return v
}

// ---------- years ----------
export function eras (jd) {
  // The lunar year turns at the start of Chaitra, bright half.
  const { y } = dateOfDay(Math.floor(jd + 0.5))
  let k = lunationAt(jd)
  const m = lunarMonth(k)
  const mid = dateOfDay(Math.floor((m.start + m.end) / 2 + 0.5))
  const before = m.month >= 8 && mid.m <= 5 // Margashirsha..Phalguna falling early in the Gregorian year
  const saka = y - 78 - (before ? 1 : 0)
  return { saka, vikram: saka + 135, kali: saka + 3179, samvatsara: (saka + 11) % 60, k }
}
export { segmentAt, sunLon, dayNumber, dateOfDay }
