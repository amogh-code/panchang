export const TITHI = ['Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dvadashi', 'Trayodashi', 'Chaturdashi']
export const tithiName = i => i === 14 ? 'Purnima' : i === 29 ? 'Amavasya' : TITHI[i % 15] // i: 0..29
export const NAKSHATRA = ['Ashvini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Svati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati']
export const YOGA = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti']
const K7 = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti']
export const karanaName = i => i === 0 ? 'Kimstughna' : i >= 57 ? ['Shakuni', 'Chatushpada', 'Naga'][i - 57] : K7[(i - 1) % 7] // i: 0..59
export const SIGN = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Mina']
export const SIGN_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन']
export const SIGN_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
export const MONTH = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashvina', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna']
export const VARA = ['Ravivara', 'Somavara', 'Mangalavara', 'Budhavara', 'Guruvara', 'Shukravara', 'Shanivara']
export const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const GREG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const G3 = GREG.map(m => m.slice(0, 3))

const P = (name, lat, lon, zone) => ({ name, lat, lon, zone })
export const PLACES = [
  P('Ahmedabad', 23.02, 72.57, 'Asia/Kolkata'), P('Bengaluru', 12.97, 77.59, 'Asia/Kolkata'), P('Chennai', 13.08, 80.27, 'Asia/Kolkata'),
  P('Delhi', 28.61, 77.21, 'Asia/Kolkata'), P('Guwahati', 26.14, 91.74, 'Asia/Kolkata'), P('Hyderabad', 17.39, 78.49, 'Asia/Kolkata'),
  P('Jaipur', 26.91, 75.79, 'Asia/Kolkata'), P('Kochi', 9.93, 76.27, 'Asia/Kolkata'), P('Kolkata', 22.57, 88.36, 'Asia/Kolkata'),
  P('Mumbai', 19.08, 72.88, 'Asia/Kolkata'), P('Ujjain', 23.18, 75.78, 'Asia/Kolkata'), P('Varanasi', 25.32, 82.97, 'Asia/Kolkata'),
  P('Colombo', 6.93, 79.86, 'Asia/Colombo'), P('Dubai', 25.2, 55.27, 'Asia/Dubai'), P('Durban', -29.86, 31.02, 'Africa/Johannesburg'),
  P('Kathmandu', 27.72, 85.32, 'Asia/Kathmandu'), P('Kuala Lumpur', 3.14, 101.69, 'Asia/Kuala_Lumpur'), P('London', 51.51, -0.13, 'Europe/London'),
  P('Nairobi', -1.29, 36.82, 'Africa/Nairobi'), P('New York', 40.71, -74.01, 'America/New_York'), P('Port of Spain', 10.65, -61.5, 'America/Port_of_Spain'),
  P('San Francisco', 37.77, -122.42, 'America/Los_Angeles'), P('Singapore', 1.35, 103.82, 'Asia/Singapore'), P('Suva', -18.14, 178.44, 'Pacific/Fiji'),
  P('Sydney', -33.87, 151.21, 'Australia/Sydney'), P('Toronto', 43.65, -79.38, 'America/Toronto')
]
// Offset from UT in hours, daylight saving included
const fmt = new Map()
export function offset (zone, jd) {
  let f = fmt.get(zone)
  if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }); fmt.set(zone, f) }
  const ms = Math.round((jd - 2440587.5) * 1440) * 60000
  const p = {}; for (const x of f.formatToParts(ms)) p[x.type] = +x.value
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms) / 36e5
}
for (const p of PLACES) p.tz = offset(p.zone, 2461041.5)
export function homePlace () {
  const z = Intl.DateTimeFormat().resolvedOptions().timeZone
  const by = n => PLACES.find(p => p.name === n)
  if (z === 'Asia/Calcutta' || z === 'Asia/Kolkata') return by('Bengaluru')
  return PLACES.find(p => p.zone === z) || by('Delhi')
}
// Wall-clock date and time at a place
export function local (jd, place) {
  const t = jd + offset(place.zone, jd) / 24 + 0.5 + 1e-9
  const n = Math.floor(t); const mins = Math.floor((t - n) * 1440)
  const h = Math.floor(mins / 60)
  return { n, h, min: mins % 60, clock: `${h % 12 || 12}:${String(mins % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }
}
