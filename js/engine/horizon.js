// Sunrise, sunset, moonrise, moonset, and where things stand in the sky from one place on Earth.
import { D2R, R2D, AU_KM, mod360, wrap180, sunLon, moonGeocentric, nutation, meanObliquity, equatorial, siderealTime, toTT } from './astro.js'

// How sunrise is defined changes every festival window by a few minutes.
//   almanac:     upper edge on the horizon: 34' of refraction and a 16' half-disc. The standard definition, and the one
//                that fits the sunrise tables in India's Rashtriya Panchang best (its notes say 31', 13 seconds different).
//   geometric:   centre of the disc on the true horizon, no refraction (older Hindu texts, some panchangs)
export const SUNRISE = { almanac: -50 / 60, geometric: 0 }

export function sunEquatorial (jd) {
  const jde = toTT(jd)
  const n = nutation(Math.round(jde * 4) / 4)
  return equatorial(sunLon(jde) + n.psi, 0, meanObliquity(jde) + n.eps)
}
export function moonEquatorial (jd) {
  const jde = toTT(jd)
  const n = nutation(Math.round(jde * 4) / 4)
  const m = moonGeocentric(jde)
  return { ...equatorial(m.lon + n.psi, m.lat, meanObliquity(jde) + n.eps), dist: m.dist, lon: m.lon, lat: m.lat }
}
// Altitude and azimuth (from north, clockwise) of a body with the given right ascension and declination
export function horizontal (jd, place, ra, dec) {
  const H = (siderealTime(jd) + place.lon - ra) * D2R
  const p = place.lat * D2R; const d = dec * D2R
  const sinAlt = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H)
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)))
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(H))
  return { alt: alt * R2D, az: mod360(az * R2D), H: wrap180(H * R2D) }
}
export function sunAltitude (jd, place) {
  const s = sunEquatorial(jd)
  return horizontal(jd, place, s.ra, s.dec).alt
}
// The Moon is close enough that where you stand matters: parallax lowers it by up to a degree.
export function moonAltitude (jd, place) {
  const m = moonEquatorial(jd)
  const h = horizontal(jd, place, m.ra, m.dec)
  const par = Math.asin(6378.137 / m.dist)
  return { alt: h.alt - Math.asin(Math.sin(par) * Math.cos(h.alt * D2R)) * R2D, az: h.az, sd: Math.asin(1737.4 / m.dist) * R2D, H: h.H, dec: m.dec, ra: m.ra }
}

// Sunrise and sunset for a civil day (day number n) at a place. Returns UT, or null inside the polar day or night.
const sunCache = new Map()
export function sunTimes (n, place, rule = 'almanac') {
  const key = n + '|' + place.lat + '|' + place.lon + '|' + rule
  let v = sunCache.get(key)
  if (v !== undefined) return v
  const h0 = SUNRISE[rule]
  const noonGuess = n - place.lon / 360
  // solar noon
  let noon = noonGuess
  for (let i = 0; i < 2; i++) { const s = sunEquatorial(noon); noon -= wrap180(siderealTime(noon) + place.lon - s.ra) / 360.98564736629 }
  const edge = sign => {
    let t = noon + sign * 0.25
    for (let i = 0; i < 6; i++) {
      const s = sunEquatorial(t)
      const c = (Math.sin(h0 * D2R) - Math.sin(place.lat * D2R) * Math.sin(s.dec * D2R)) / (Math.cos(place.lat * D2R) * Math.cos(s.dec * D2R))
      if (c > 1 || c < -1) return null
      const H = Math.acos(c) * R2D * sign
      const now = wrap180(siderealTime(t) + place.lon - s.ra)
      const dt = (H - now) / 360.98564736629
      t += dt
      if (Math.abs(dt) < 2e-7) break
    }
    return t
  }
  const rise = edge(-1); const set = edge(1)
  v = rise === null || set === null ? null : { rise, set, noon }
  if (sunCache.size > 200000) sunCache.clear()
  sunCache.set(key, v)
  return v
}

// Moonrise or moonset after a given instant (UT). Upper edge, 34' of refraction.
export function nextMoon (from, place, what = 'rise', span = 1.3) {
  const f = t => { const m = moonAltitude(t, place); return m.alt + m.sd + 34 / 60 }
  const step = 1 / 48
  let a = from; let fa = f(a)
  for (let t = from + step; t <= from + span; t += step) {
    const fb = f(t)
    if (what === 'rise' ? (fa < 0 && fb >= 0) : (fa >= 0 && fb < 0)) {
      let lo = a; let hi = t
      for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; const v = f(m); if ((v < 0) === (fa < 0)) lo = m; else hi = m }
      return (lo + hi) / 2
    }
    a = t; fa = fb
  }
  return null
}
export { AU_KM }
