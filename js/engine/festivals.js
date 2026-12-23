// Festivals as rules. Each rule names a tithi and the part of the day that tithi must cover.
// decide() lays the tithi over the days it touches and picks one, keeping every number it used,
// so the site can draw the reason instead of asserting it.
import { newMoon, lunationAt, lunarMonth, tithiSpan, dayAt, dayContaining, moonriseOf, sunIngress, dateOfDay, dayNumber } from './calendar.js'
import { segments } from './limbs.js'

const H = 1 / 24
export const WINDOWS = {
  dawn: 'before sunrise', sunrise: 'sunrise', forenoon: 'forenoon', midday: 'midday', afternoon: 'afternoon',
  sunset: 'sunset', evening: 'evening', midnight: 'midnight', moonrise: 'moonrise'
}

// m: lunar month (0 Chaitra .. 11 Phalguna, new moon to new moon). t: tithi 1..30 (15 full moon, 30 new moon).
// at: the window. both / none: which day wins when the tithi covers the window twice, or never.
const L = (id, name, hi, m, t, at, both = 'first', none = 'first', extra = {}) => ({ id, name, hi, m, t, at, both, none, ...extra })
export const FESTIVALS = [
  L('ugadi', 'Ugadi, Gudi Padwa', 'गुढी पाडवा', 0, 1, 'sunrise', 'first', 'first', { tag: 'new year', big: 1 }),
  L('ramnavami', 'Rama Navami', 'राम नवमी', 0, 9, 'midday', 'second', 'second', { big: 1 }),
  L('mahavir', 'Mahavir Jayanti', 'महावीर जयंती', 0, 13, 'sunrise', 'second', 'first', { tag: 'Jain' }),
  L('hanuman', 'Hanuman Jayanti', 'हनुमान जयंती', 0, 15, 'sunrise'),
  L('parashurama', 'Parashurama Jayanti', 'परशुराम जयंती', 1, 3, 'evening', 'second', 'second'),
  L('akshaya', 'Akshaya Tritiya', 'अक्षय तृतीया', 1, 3, 'forenoon', 'second', 'first', { big: 1 }),
  L('shankara', 'Shankaracharya Jayanti', 'शंकराचार्य जयंती', 1, 5, 'sunrise'),
  L('narasimha', 'Narasimha Jayanti', 'नृसिंह जयंती', 1, 14, 'sunset', 'second', 'second'),
  L('buddha', 'Buddha Purnima', 'बुद्ध पूर्णिमा', 1, 15, 'sunrise', 'first', 'first', { tag: 'Buddhist', big: 1 }),
  L('vatsavitri', 'Vat Savitri', 'वट सावित्री', 1, 30, 'midday', 'first', 'first'),
  L('gangadussehra', 'Ganga Dussehra', 'गंगा दशहरा', 2, 10, 'forenoon', 'first', 'first', { adhika: 'prefer' }),
  L('rath', 'Rath Yatra', 'रथ यात्रा', 3, 2, 'sunrise', 'first', 'first', { big: 1 }),
  L('gurupurnima', 'Guru Purnima', 'गुरु पूर्णिमा', 3, 15, 'sunrise', 'first', 'first', { big: 1 }),
  L('teej', 'Hariyali Teej', 'हरियाली तीज', 4, 3, 'sunrise'),
  L('nag', 'Nag Panchami', 'नाग पंचमी', 4, 5, 'sunrise'),
  L('rakhi', 'Raksha Bandhan', 'रक्षा बंधन', 4, 15, 'afternoon', 'rakhi', 'rakhi', { big: 1 }),
  L('janma-s', 'Janmashtami', 'जन्माष्टमी', 4, 23, 'midnight', 'second', 'second', { big: 1, tag: 'home' }),
  L('janma-v', 'Janmashtami, Vaishnava', 'जन्माष्टमी (वैष्णव)', 4, 23, 'sunrise', 'first', 'first', { tag: 'temple', big: 1 }),
  L('hartalika', 'Hartalika Teej', 'हरतालिका तीज', 5, 3, 'sunrise'),
  L('ganesh', 'Ganesh Chaturthi', 'गणेश चतुर्थी', 5, 4, 'midday', 'more', 'first', { big: 1 }),
  L('rishi', 'Rishi Panchami', 'ऋषि पंचमी', 5, 5, 'midday', 'first', 'first'),
  L('radha', 'Radha Ashtami', 'राधा अष्टमी', 5, 8, 'midday', 'more', 'first'),
  L('anant', 'Anant Chaturdashi', 'अनंत चतुर्दशी', 5, 14, 'sunrise', 'second', 'first'),
  L('mahalaya', 'Mahalaya', 'महालया', 5, 30, 'afternoon', 'more', 'first'),
  L('navratri', 'Navratri begins', 'नवरात्रि', 6, 1, 'sunrise', 'first', 'first', { big: 1 }),
  L('saptami', 'Durga Saptami', 'दुर्गा सप्तमी', 6, 7, 'sunrise', 'second', 'first'),
  L('ashtami', 'Durga Ashtami', 'दुर्गा अष्टमी', 6, 8, 'sunrise', 'first', 'first', { big: 1 }),
  L('navami', 'Maha Navami', 'महा नवमी', 6, 9, 'midday', 'more-late', 'first'),
  L('dussehra', 'Dussehra', 'दशहरा', 6, 10, 'afternoon', 'shravana', 'shravana', { big: 1 }),
  L('sharad', 'Sharad Purnima', 'शरद पूर्णिमा', 6, 15, 'midnight', 'first', 'first'),
  L('valmiki', 'Valmiki Jayanti', 'वाल्मीकि जयंती', 6, 15, 'sunrise'),
  L('karwa', 'Karwa Chauth', 'करवा चौथ', 6, 19, 'moonrise', 'first', 'second', { big: 1 }),
  L('ahoi', 'Ahoi Ashtami', 'अहोई अष्टमी', 6, 23, 'evening', 'first', 'first'),
  L('dhanteras', 'Dhanteras', 'धनतेरस', 6, 28, 'evening', 'second', 'first', { big: 1 }),
  L('narak', 'Naraka Chaturdashi', 'नरक चतुर्दशी', 6, 29, 'dawn', 'first', 'second'),
  L('diwali', 'Diwali', 'दीपावली', 6, 30, 'evening', 'more', 'first', { big: 1 }),
  L('govardhan', 'Govardhan Puja', 'गोवर्धन पूजा', 7, 1, 'sunset', 'second', 'first'),
  L('bhaidooj', 'Bhai Dooj', 'भाई दूज', 7, 2, 'afternoon', 'second', 'second', { big: 1 }),
  L('chhath', 'Chhath Puja', 'छठ पूजा', 7, 6, 'sunrise', 'first', 'first', { big: 1 }),
  L('nanak', 'Guru Nanak Jayanti', 'गुरु नानक जयंती', 7, 15, 'sunrise', 'first', 'first', { tag: 'Sikh', big: 1 }),
  L('gita', 'Gita Jayanti', 'गीता जयंती', 8, 11, 'sunrise', 'second', 'first'),
  L('datta', 'Dattatreya Jayanti', 'दत्तात्रेय जयंती', 8, 15, 'evening', 'second', 'first'),
  L('gobind', 'Guru Gobind Singh Jayanti', 'गुरु गोबिंद सिंह जयंती', 9, 7, 'sunrise', 'first', 'first', { tag: 'Sikh' }),
  L('basant', 'Basant Panchami', 'बसंत पंचमी', 10, 5, 'forenoon', 'more', 'first', { big: 1 }),
  L('ravidas', 'Guru Ravidas Jayanti', 'गुरु रविदास जयंती', 10, 15, 'sunrise'),
  L('dayanand', 'Dayanand Saraswati Jayanti', 'दयानंद सरस्वती जयंती', 10, 25, 'sunrise'),
  L('shivaratri', 'Maha Shivaratri', 'महाशिवरात्रि', 10, 29, 'midnight', 'second', 'second', { big: 1 }),
  L('holika', 'Holika Dahan', 'होलिका दहन', 11, 15, 'evening', 'holika', 'holika', { big: 1 }),
  L('dol', 'Dol Yatra', 'दोल यात्रा', 11, 15, 'sunrise'),
  { id: 'holi', name: 'Holi', hi: 'होली', after: 'holika', plus: 1, m: 11, t: 16, big: 1 },
  // Set by the Sun alone: the moment it enters a sign, and each region's own cut-off for "today or tomorrow".
  { id: 'makar', name: 'Makar Sankranti', hi: 'मकर संक्रांति', sign: 9, cut: 'day', big: 1 },
  { id: 'pongal', name: 'Pongal', hi: 'पोंगल', sign: 9, cut: 'sunset', tag: 'Tamil', big: 1 },
  { id: 'vaisakhi', name: 'Baisakhi', hi: 'बैसाखी', sign: 0, cut: 'day', big: 1 },
  { id: 'puthandu', name: 'Tamil New Year', hi: 'पुथांडु', sign: 0, cut: 'sunset', tag: 'new year' },
  { id: 'vishu', name: 'Vishu', hi: 'विषु', sign: 0, cut: 'sunrise', tag: 'Kerala' },
  { id: 'pohela', name: 'Bengali New Year', hi: 'पोइला बोइशाख', sign: 0, cut: 'midnight', tag: 'new year' },
  // A star group while the Sun is in a given sign
  { id: 'onam', name: 'Onam', hi: 'ओणम', sun: 4, nak: 21, at: 'sunrise', both: 'first', none: 'first', tag: 'Kerala', big: 1 },
  { id: 'karthigai', name: 'Karthigai Deepam', hi: 'कार्तिगै दीपम', sun: 7, nak: 2, at: 'evening', both: 'first', none: 'first', tag: 'Tamil' },
  { id: 'thaipusam', name: 'Thaipusam', hi: 'थाईपुसम', sun: 9, nak: 7, at: 'evening', both: 'first', none: 'first', tag: 'Tamil' }
]
export const BY_ID = Object.fromEntries(FESTIVALS.map(f => [f.id, f]))

const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c))

export function windowOf (day, at, place, rule) {
  if (at === 'moonrise') { const m = moonriseOf(day.n, place, rule); return m === null ? null : [m, m] }
  return day[at]
}
// Lay a span of time (a tithi or nakshatra) over the days it touches.
export function lay (span, at, place, rule) {
  const first = dayContaining(span[0], place, rule); const last = dayContaining(span[1] - 1e-6, place, rule)
  const days = []
  for (let n = first; n <= last + (at === 'dawn' ? 1 : 0); n++) {
    const day = dayAt(n, place, rule)
    if (!day) return null
    const w = windowOf(day, at, place, rule)
    if (!w) { days.push({ n, day, window: null, cover: 0, share: 0 }); continue }
    const instant = w[1] === w[0]
    const cover = instant ? (w[0] >= span[0] && w[0] < span[1] ? 1e-9 : 0) : overlap(w[0], w[1], span[0], span[1])
    days.push({ n, day, window: w, cover, share: instant ? (cover ? 1 : 0) : cover / (w[1] - w[0]) })
  }
  return { days, first, last }
}

function choose (f, span, place, rule) {
  const laid = lay(span, f.at, place, rule)
  if (!laid) return null
  const { days, first, last } = laid
  const hits = days.filter(d => d.cover > 0)
  const done = (n, why, more) => ({ n, why, days, hits: hits.map(h => h.n), span, ...more })
  if (SPECIAL[f.both]) return SPECIAL[f.both]({ f, span, place, rule, days, hits, first, last, done })
  if (hits.length === 1) return done(hits[0].n, 'only')
  if (hits.length > 1) {
    const [a, b] = hits
    // Maha Navami: the day with more of midday, a near tie going to the later day. Chosen because it fits the official lists.
    if (f.both === 'more-late') return done(a.share - b.share > 0.1 ? a.n : b.n, 'more')
    if (f.both === 'more') return done(b.cover - a.cover > H / 60 ? b.n : a.n, 'more')
    return done(f.both === 'second' ? b.n : a.n, 'both-' + f.both)
  }
  return done(f.none === 'second' ? last : first, 'none-' + f.none)
}

const SPECIAL = {
  // Raksha Bandhan: the full moon's first half (Bhadra) is barred. Take the second day if the full moon still has
  // three muhurtas to run after its sunrise; otherwise the first day, once Bhadra is over.
  rakhi ({ span, days, last, done }) {
    const second = days.find(d => d.n === last)
    const bhadra = [span[0], (span[0] + span[1]) / 2]
    if (days.length > 1 && span[1] - second.day.rise >= 3 * second.day.muhurta) return done(last, 'after-sunrise', { bhadra })
    return done(days[0].n, days.length > 1 ? 'too-short' : 'only', { bhadra })
  },
  // Dussehra: Dashami in the afternoon, with the star Shravana breaking ties.
  shravana ({ span, days, hits, first, last, done, place, rule }) {
    const star = segments('nakshatra', days[0].day.rise, days[days.length - 1].day.nextRise).find(s => s.index === 21)
    const nak = star && [star.start, star.end]
    const has = d => !!nak && overlap(d.window[0], d.window[1], nak[0], nak[1]) > 0
    if (days.length === 1) return done(first, 'only', { nak })
    const a = days[0]; const b = days[days.length - 1]
    if (hits.length === 1 && hits[0] === b) return done(b.n, 'only', { nak })
    if (hits.length === 1) {
      const long = span[1] - b.day.rise >= 3 * b.day.muhurta
      return long && has(b) && !has(a) ? done(b.n, 'star', { nak }) : done(a.n, 'only', { nak })
    }
    if (has(b) && !has(a)) return done(b.n, 'star', { nak })
    if (hits.length === 2 && a.share < 0.25 && b.share > 0.75) return done(b.n, 'more', { nak })
    return done(a.n, hits.length ? 'both-first' : 'none-first', { nak })
  },
  // Holika Dahan: full moon after sunset, never during Bhadra (the full moon's first half).
  holika ({ span, days, hits, first, last, done, place, rule }) {
    const bhadra = [span[0], (span[0] + span[1]) / 2]
    const b = days[days.length - 1]
    if (hits.length && hits[hits.length - 1].n === last && last !== first) return done(last, hits.length > 1 ? 'both-second' : 'only', { bhadra })
    const a = days[0]
    if (days.length === 1 || bhadra[1] <= (a.day.midnight[0] + a.day.midnight[1]) / 2) return done(a.n, 'after-bhadra', { bhadra })
    const k = lunationAt(span[0] + 0.01)
    const next = tithiSpan(k, 16)
    const lastsLong = span[1] >= b.day.rise + b.day.dayLength * 7 / 8
    if (lastsLong && next[1] - next[0] > span[1] - span[0]) return done(b.n, 'bhadra-all-evening', { bhadra })
    return done(a.n, 'before-dawn', { bhadra })
  }
}

// Which lunation carries festival month m in Gregorian year y
function lunationsOf (y, m) {
  const out = []
  const k0 = lunationAt(dayNumber(y, 1, 1) - 35)
  for (let k = k0; k < k0 + 15; k++) if (lunarMonth(k).month === m) out.push(lunarMonth(k))
  return out
}

// Everything known about one festival in one Gregorian year. Usually one result, sometimes none or two (the lunar year is short).
export function festival (id, y, place, rule) {
  const f = BY_ID[id]
  const inYear = r => r && dateOfDay(r.n).y === y
  const wrap = r => ({ ...r, id, f, date: dateOfDay(r.n) })
  if (f.after) return [y].flatMap(yy => festival(f.after, yy, place, rule)).map(r => ({ ...r, id, f, n: r.n + f.plus, date: dateOfDay(r.n + f.plus), base: r.n })).filter(inYear)
  if (f.sign !== undefined) {
    const t = sunIngress(y, f.sign)
    const n0 = dayContaining(t, place, rule)
    const d = dayAt(n0, place, rule)
    if (!d) return []
    const civil = Math.floor(t + (place.tz ?? place.lon / 15) / 24 + 0.5)
    const n = f.cut === 'day' ? n0 : f.cut === 'sunset' ? (t <= d.set ? n0 : n0 + 1) : f.cut === 'midnight' ? civil + 1 : (t <= d.rise ? n0 : n0 + 1)
    return [wrap({ n, why: 'ingress', ingress: t, days: [d, dayAt(n0 + 1, place, rule)].map(x => ({ n: x.n, day: x })), span: [t, t] })].filter(inYear)
  }
  if (f.nak !== undefined) {
    const a = sunIngress(y, f.sun); const b = sunIngress(f.sun === 11 ? y + 1 : y, (f.sun + 1) % 12)
    const from = a; const to = b < a ? sunIngress(y + 1, (f.sun + 1) % 12) : b
    const list = segments('nakshatra', from, to).filter(s => s.index === f.nak && s.end > from && s.start < to)
    const picks = list.map(s => choose(f, [s.start, s.end], place, rule)).filter(r => r && r.days[0].day.rise > from - 1 && r.days[0].day.rise < to)
    if (!picks.length) return []
    // Two in one solar month: the later one
    return [wrap(picks[picks.length - 1])].filter(inYear)
  }
  const out = []
  const months = lunationsOf(y, f.m)
  for (const mo of months) {
    if (mo.adhika) { if (f.adhika !== 'prefer') continue } else if (f.adhika === 'prefer' && months.some(o => o.adhika && o.k === mo.k - 1)) continue
    const r = choose(f, tithiSpan(mo.k, f.t), place, rule)
    if (r) out.push(wrap({ ...r, month: mo }))
  }
  return out.filter(inYear)
}

export function festivalsOf (y, place, rule, ids) {
  return (ids || FESTIVALS.map(f => f.id)).flatMap(id => festival(id, y, place, rule)).sort((a, b) => a.n - b.n)
}

// ---------- fasts that come round every month ----------
export function ekadashis (y, place, rule) {
  const out = []
  const from = dayNumber(y, 1, 1); const to = dayNumber(y + 1, 1, 1)
  for (let k = lunationAt(from - 2); newMoon(k) < to; k++) {
    for (const t of [11, 26]) {
      const r = choose({ at: 'sunrise', both: 'second', none: 'first' }, tithiSpan(k, t), place, rule)
      if (r && r.n >= from && r.n < to) out.push({ ...r, t, month: lunarMonth(k), date: dateOfDay(r.n) })
    }
  }
  return out
}
