// Where the Sun, Moon and planets are. Angles in degrees, times as Julian dates.
// "jde" is Terrestrial Time (what the orbits run on), "jd" is Universal Time (what clocks run on).
import { W1, MOON, PLANETS } from './series.js'
import { NUTATION, DELTA_T } from './earth.js'

export const J2000 = 2451545
export const D2R = Math.PI / 180
export const R2D = 180 / Math.PI
const AS = 1 / 3600
const AU_KM = 149597870.7
const LIGHT_DAYS_PER_AU = 0.0057755183

export const mod360 = x => ((x % 360) + 360) % 360
export const wrap180 = x => { const y = mod360(x); return y > 180 ? y - 360 : y }

// ---------- time ----------
const yearOf = jd => 2000 + (jd - J2000) / 365.25
export function deltaT (jd) {
  const y = yearOf(jd)
  const n = DELTA_T.length
  if (y <= DELTA_T[0][0]) return DELTA_T[0][1]
  if (y >= DELTA_T[n - 1][0]) return DELTA_T[n - 1][1]
  let lo = 0; let hi = n - 1
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (DELTA_T[m][0] <= y) lo = m; else hi = m }
  const f = (y - DELTA_T[lo][0]) / (DELTA_T[hi][0] - DELTA_T[lo][0])
  return DELTA_T[lo][1] + f * (DELTA_T[hi][1] - DELTA_T[lo][1])
}
export const toTT = jd => jd + deltaT(jd) / 86400
export const toUT = jde => jde - deltaT(jde) / 86400

// Gregorian calendar day number (the JD at 12h UT of that day)
export function dayNumber (y, m, d) {
  const a = Math.floor((14 - m) / 12)
  const yy = y + 4800 - a
  const mm = m + 12 * a - 3
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045
}
export function dateOfDay (n) {
  let a = n + 32044
  const b = Math.floor((4 * a + 3) / 146097)
  a -= Math.floor(146097 * b / 4)
  const c = Math.floor((4 * a + 3) / 1461)
  a -= Math.floor(1461 * c / 4)
  const m = Math.floor((5 * a + 2) / 153)
  return { y: 100 * b + c - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: a - Math.floor((153 * m + 2) / 5) + 1 }
}
export const weekday = n => (n + 1) % 7 // 0 = Sunday

// ---------- series ----------
const f64 = a => Float64Array.from(a)
const moonSeries = Object.fromEntries(Object.entries(MOON).map(([k, ps]) => [k, ps.map(t => t.map(f64))]))
const planetSeries = Object.fromEntries(Object.entries(PLANETS).map(([n, d]) => [n, { L: d.L.map(f64), B: d.B.map(f64), R: d.R.map(f64) }]))

function sumMoon (powers, T) {
  let total = 0
  let pow = 1
  for (const [a, b, c] of powers) {
    let s = 0
    for (let i = 0; i < a.length; i += 6) s += a[i] * Math.sin(a[i + 1] + T * (a[i + 2] + T * (a[i + 3] + T * (a[i + 4] + T * a[i + 5]))))
    for (let i = 0; i < b.length; i += 4) s += b[i] * Math.sin(b[i + 1] + T * (b[i + 2] + T * b[i + 3]))
    for (let i = 0; i < c.length; i += 3) s += c[i] * Math.sin(c[i + 1] + T * c[i + 2])
    total += s * pow
    pow *= T
  }
  return total
}
function sumPlanet (powers, t) {
  let total = 0
  let pow = 1
  for (const a of powers) {
    let s = 0
    for (let i = 0; i < a.length; i += 3) s += a[i] * Math.cos(a[i + 1] + t * a[i + 2])
    total += s * pow
    pow *= t
  }
  return total
}

// ---------- precession, nutation, obliquity ----------
const century = jde => (jde - J2000) / 36525
// General precession in longitude, IAU 2006 (arcseconds since J2000)
const precession = T => T * (5028.796195 + T * (1.1054348 + T * (0.00007964 + T * (-0.000023857 - T * 0.0000000383))))
export const meanObliquity = jde => { const T = century(jde); return (84381.406 + T * (-46.836769 + T * (-0.0001831 + T * 0.0020034))) * AS }

let nutKey = NaN; let nutVal = null
export function nutation (jde) {
  if (jde === nutKey) return nutVal
  const T = century(jde)
  const l = (485868.249036 + T * (1717915923.2178 + T * 31.8792)) * AS * D2R
  const lp = (1287104.79305 + T * (129596581.0481 - T * 0.5532)) * AS * D2R
  const F = (335779.526232 + T * (1739527262.8478 - T * 12.7512)) * AS * D2R
  const D = (1072260.70369 + T * (1602961601.209 - T * 6.3706)) * AS * D2R
  const O = (450160.398036 + T * (-6962890.5431 + T * 7.4722)) * AS * D2R
  let psi = 0; let eps = 0
  for (const n of NUTATION) {
    const a = n[0] * l + n[1] * lp + n[2] * F + n[3] * D + n[4] * O
    const s = Math.sin(a); const c = Math.cos(a)
    psi += (n[5] + n[6] * T) * s + n[7] * c
    eps += (n[8] + n[9] * T) * c + n[10] * s
  }
  nutKey = jde
  nutVal = { psi: psi / 3.6e6, eps: eps / 3.6e6 }
  return nutVal
}

// ---------- Moon ----------
// Mean ecliptic and equinox of date. Geometric unless lightTime.
export function moonGeocentric (jde, lightTime = true) {
  const T = century(lightTime ? jde - 1.2827 / 86400 : jde)
  const w1 = W1[0] + T * (W1[1] + T * (W1[2] + T * (W1[3] + T * W1[4])))
  const lon = w1 * R2D + (sumMoon(moonSeries.L, T) + precession(T)) * AS
  return { lon: mod360(lon), lat: sumMoon(moonSeries.B, T) * AS, dist: sumMoon(moonSeries.R, T) }
}
function moonLonOnly (jde) {
  const T = century(jde - 1.2827 / 86400)
  const w1 = W1[0] + T * (W1[1] + T * (W1[2] + T * (W1[3] + T * W1[4])))
  return mod360(w1 * R2D + (sumMoon(moonSeries.L, T) + precession(T)) * AS)
}

// ---------- Sun and planets ----------
// VSOP87 was built on the older IAU 1976 rate of precession: -0.29965" a century brings it to IAU 2006.
// -0.09033" moves its equinox to the FK5 one (Meeus, Astronomical Algorithms, ch. 32).
const frame = t => (-0.09033 - 0.29965 * 10 * t) * AS
function helio (name, jde) {
  const s = planetSeries[name]
  const t = (jde - J2000) / 365250
  const lon = sumPlanet(s.L, t) * R2D + frame(t)
  return { lon, lat: sumPlanet(s.B, t) * R2D, r: sumPlanet(s.R, t) }
}
// Evaluated one light-time earlier: for the Sun this is light-time and aberration in one step.
export function sunGeocentric (jde) {
  const r0 = 1.00014 - 0.01671 * Math.cos((357.529 + 0.98560028 * (jde - J2000)) * D2R)
  const e = helio('earth', jde - LIGHT_DAYS_PER_AU * r0)
  return { lon: mod360(e.lon + 180), lat: -e.lat, dist: e.r }
}
const sunLonOnly = jde => {
  const r0 = 1.00014 - 0.01671 * Math.cos((357.529 + 0.98560028 * (jde - J2000)) * D2R)
  const t = (jde - LIGHT_DAYS_PER_AU * r0 - J2000) / 365250
  return mod360(sumPlanet(planetSeries.earth.L, t) * R2D + frame(t) + 180)
}
export function planetGeocentric (name, jde) {
  let tau = 0
  let out
  for (let i = 0; i < 2; i++) {
    const p = helio(name, jde - tau)
    const e = helio('earth', jde - tau)
    const cb = Math.cos(p.lat * D2R); const ce = Math.cos(e.lat * D2R)
    const x = p.r * cb * Math.cos(p.lon * D2R) - e.r * ce * Math.cos(e.lon * D2R)
    const y = p.r * cb * Math.sin(p.lon * D2R) - e.r * ce * Math.sin(e.lon * D2R)
    const z = p.r * Math.sin(p.lat * D2R) - e.r * Math.sin(e.lat * D2R)
    const dist = Math.hypot(x, y, z)
    tau = dist * LIGHT_DAYS_PER_AU
    out = { lon: mod360(Math.atan2(y, x) * R2D), lat: Math.asin(z / dist) * R2D, dist, r: p.r, helioLon: mod360(p.lon) }
  }
  return out
}
// Rahu: the Moon's ascending node. Mean node, moving steadily backwards.
export function rahuMean (jde) {
  const T = century(jde)
  return mod360(125.0445479 + T * (-1934.1362891 + T * (0.0020754 + T / 467441)))
}
// The true (wobbling) node: the longitude where the Moon's instantaneous orbit crosses the ecliptic.
export function rahuTrue (jde) {
  const h = 0.02
  const v = t => { const m = moonGeocentric(t, false); const c = Math.cos(m.lat * D2R); return [m.dist * c * Math.cos(m.lon * D2R), m.dist * c * Math.sin(m.lon * D2R), m.dist * Math.sin(m.lat * D2R)] }
  const a = v(jde - h); const b = v(jde + h); const p = v(jde)
  const vel = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const nx = p[1] * vel[2] - p[2] * vel[1]
  const ny = p[2] * vel[0] - p[0] * vel[2]
  return mod360(Math.atan2(nx, -ny) * R2D)
}

// ---------- the sidereal zodiac ----------
// Lahiri (Chitrapaksha) ayanamsa as India's official almanac defines it: 23 deg 15' 00.658" true on 21 March 1956, 0h TT.
const T1956 = century(2435553.5)
const AYAN_1956_MEAN = 23 + 15 / 60 + 0.658 * AS - nutation(2435553.5).psi
export const ayanamsa = jde => AYAN_1956_MEAN + (precession(century(jde)) - precession(T1956)) * AS

// ---------- fast lookup ----------
// The full series cost ~20 microseconds. Each stretch of days is fitted once with Chebyshev polynomials and then read off.
function chebyshev (fn, span, deg) {
  const cache = new Map()
  const nodes = Array.from({ length: deg + 1 }, (_, k) => Math.cos(Math.PI * (k + 0.5) / (deg + 1)))
  const build = i => {
    const mid = (i + 0.5) * span
    const base = fn(mid)
    const v = nodes.map(x => wrap180(fn(mid + x * span / 2) - base))
    const c = new Float64Array(deg + 1)
    for (let j = 0; j <= deg; j++) {
      let s = 0
      for (let k = 0; k <= deg; k++) s += v[k] * Math.cos(Math.PI * j * (k + 0.5) / (deg + 1))
      c[j] = s * 2 / (deg + 1)
    }
    c[0] = c[0] / 2 + base
    return c
  }
  return jde => {
    const i = Math.floor(jde / span)
    let c = cache.get(i)
    if (!c) { if (cache.size > 40000) cache.clear(); c = build(i); cache.set(i, c) }
    const x = 2 * (jde / span - i) - 1
    let b1 = 0; let b2 = 0
    for (let j = deg; j > 0; j--) { const b = 2 * x * b1 - b2 + c[j]; b2 = b1; b1 = b }
    return mod360(x * b1 - b2 + c[0])
  }
}
export const sunLon = chebyshev(sunLonOnly, 16, 11)
export const moonLon = chebyshev(moonLonOnly, 4, 13)

// Mean-of-date longitudes above leave nutation out: it shifts Sun and Moon alike, so it cancels in every tithi,
// and the sidereal zodiac drops it too. Add it back only for the tropical longitude an ephemeris prints.
export const elongation = jde => mod360(moonLon(jde) - sunLon(jde))
export const siderealSun = jde => mod360(sunLon(jde) - ayanamsa(jde))
export const siderealMoon = jde => mod360(moonLon(jde) - ayanamsa(jde))
export const yogaSum = jde => mod360(sunLon(jde) + moonLon(jde) - 2 * ayanamsa(jde))

// ---------- turning ecliptic into sky ----------
export function equatorial (lon, lat, eps) {
  const sl = Math.sin(lon * D2R); const cl = Math.cos(lon * D2R)
  const sb = Math.sin(lat * D2R); const cb = Math.cos(lat * D2R)
  const se = Math.sin(eps * D2R); const ce = Math.cos(eps * D2R)
  return { ra: mod360(Math.atan2(sl * ce * cb - sb * se, cl * cb) * R2D), dec: Math.asin(sb * ce + cb * se * sl) * R2D }
}
// Apparent sidereal time at Greenwich, degrees
export function siderealTime (jd) {
  const d = jd - J2000
  const T = d / 36525
  const jde = toTT(jd)
  const n = nutation(Math.round(jde * 8) / 8)
  return mod360(280.46061837 + 360.98564736629 * d + T * T * (0.000387933 - T / 38710000) + n.psi * Math.cos(meanObliquity(jde) * D2R))
}
export { AU_KM }
