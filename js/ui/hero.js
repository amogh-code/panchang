// The opening: the instrument, the date it reads, and the demo that finds the next Diwali.
import { siderealSun, elongation, siderealMoon, yogaSum, toTT, mod360, dayNumber, dateOfDay, weekday } from '../engine/astro.js'
import { sunAltitude } from '../engine/horizon.js'
import { newMoon, lunationAt, lunarMonth, dayAt, dayContaining } from '../engine/calendar.js'
import { festival, festivalsOf, BY_ID, windowOf } from '../engine/festivals.js'
import { makeDial } from './dial.js'
import { $, el, animate, skyRGB, css, inkFor, ease, lerp, clamp, still } from './kit.js'
import { PLACES, homePlace, local, offset, tithiName, NAKSHATRA, YOGA, karanaName, VARA, WEEKDAY, GREG, G3, MONTH } from './names.js'

const now = () => Date.now() / 864e5 + 2440587.5
export const state = { jd: now(), place: homePlace(), marks: [], pick: null, focus: null, sign: null, hint: null, ink: '#fff' }
const LO = dayNumber(1900, 1, 1); const HI = dayNumber(2101, 1, 1)
const root = $('#sky'); const listeners = new Set()
export const onPlace = f => listeners.add(f)

const LIMBS = [
  ['tithi', 'Tithi', 'Moon ahead of Sun, in twelfths of a sign', j => { const e = elongation(j) / 12; return [tithiName(Math.floor(e) % 30), e % 1] }],
  ['nakshatra', 'Nakshatra', 'The stars behind the Moon', j => { const e = siderealMoon(j) * 27 / 360; return [NAKSHATRA[Math.floor(e) % 27], e % 1] }],
  ['yoga', 'Yoga', 'Sun and Moon, added', j => { const e = yogaSum(j) * 27 / 360; return [YOGA[Math.floor(e) % 27], e % 1] }],
  ['karana', 'Karana', 'Half a tithi', j => { const e = elongation(j) / 6; return [karanaName(Math.floor(e) % 60), e % 1] }],
  ['vara', 'Vara', 'The weekday, sunrise to sunrise', () => { const n = dayContaining(state.jd, state.place); const d = dayAt(n, state.place); return [VARA[weekday(n)], d ? clamp((state.jd - d.rise) / (d.nextRise - d.rise), 0, 1) : 0] }]
]
LIMBS[0][2] = 'How far the Moon leads the Sun'
const limbEls = LIMBS.map(([id, name, tip]) => {
  const b = el('button', { className: 'limb', type: 'button', title: tip })
  b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16"/><circle cx="20" cy="20" r="16" class="arc" pathLength="100" transform="rotate(-90 20 20)"/></svg><span><small>${name}</small><b></b></span>`
  const focus = v => { state.focus = v; dial.redraw() }
  b.onpointerenter = () => focus(id); b.onpointerleave = () => focus(null); b.onfocus = () => focus(id); b.onblur = () => focus(null)
  $('#limbs').append(b)
  return { b, arc: b.querySelector('.arc'), name: b.querySelector('b') }
})

const dial = makeDial($('#dial'), state, {
  turn (k, dt) { pull(k, dt) },
  grab (k) { halt(); goal = state.jd; state.hint = null; state.pick = null; state.sign = null; $('#say').textContent = { moon: 'One lap of the Moon: a month', sun: 'One lap of the Sun: a year', earth: 'One turn of Earth: a day' }[k]; root.dataset.mode = 'free' },
  hover (k) { state.hint = k },
  pick (id) { const [i, y] = id.split('@'); goTo(i, +y) }
})

// Whatever is dragged lags, overshoots a little and settles. The Sun is the heaviest, the Earth the lightest.
let goal = state.jd; let speed = 0; let rolling = 0; let last = 0
const HEFT = { moon: [190, 17], sun: [95, 12], earth: [260, 21] }; let heft = HEFT.moon
function pull (k, dt) {
  if (still) { move(state.jd + dt); return }
  heft = HEFT[k]; goal = clamp(goal + dt, LO, HI)
  if (!rolling) { last = 0; rolling = requestAnimationFrame(roll) }
}
function roll (t) {
  const dt = Math.min(0.032, last ? (t - last) / 1000 : 0.016); last = t; let x = state.jd
  for (let i = 0; i < 4; i++) { speed += ((goal - x) * heft[0] - speed * heft[1]) * dt / 4; x += speed * dt / 4 }
  if (Math.abs(goal - x) < 2e-4 && Math.abs(speed) < 2e-3) { speed = 0; rolling = 0; move(goal); return }
  move(x); rolling = requestAnimationFrame(roll)
}
let lastAlt = -99; let shownYear = 0
export function move (jd) {
  state.jd = clamp(jd, LO, HI)
  paint()
}
function paint () {
  const jd = state.jd; const t = toTT(jd)
  const alt = sunAltitude(jd, state.place); const later = sunAltitude(jd + 0.004, state.place)
  if (Math.abs(alt - lastAlt) > 0.05) {
    const c = skyRGB(alt, later > alt); const ink = inkFor(c)
    root.style.setProperty('--sky', css(c)); root.style.setProperty('--ink', ink); root.style.setProperty('--on', ink === '#FFFFFF' ? '#161B4B' : '#FFFFFF')
    state.ink = ink; lastAlt = alt
  }
  const l = local(jd, state.place); const d = dateOfDay(l.n)
  $('#d').textContent = d.d; $('#my').textContent = `${GREG[d.m - 1]} ${d.y}`; $('#wk').textContent = `${WEEKDAY[weekday(l.n)]}, ${l.clock}`
  LIMBS.forEach(([, , , f], i) => { const [n, p] = f(t); const e = limbEls[i]; if (e.name.textContent !== n) e.name.textContent = n; e.arc.style.strokeDasharray = `${(p * 100).toFixed(1)} 100` })
  if (d.y !== shownYear) fillYear(d.y)
  dial.redraw()
}

// ---------- the year's festivals sit where the Sun will be on their day ----------
let filled = 1e9
function fillYear (y) {
  shownYear = y; $('#yr').textContent = y
  state.all = festivalsOf(y, state.place).filter(r => r.id !== 'janma-s').map(r => ({ id: `${r.id}@${y}`, lon: siderealSun(toTT(r.n)), label: `${r.f.name.split(',')[0]}, ${r.date.d} ${G3[r.date.m - 1]}`, big: r.f.big, n: r.n }))
  state.marks = state.all.slice(0, filled)
}

// The moment that decides a festival, and its day
export function decider (r) {
  const p = state.place
  if (r.ingress) return r.ingress
  const pick = r.days?.find(d => d.n === (r.base ?? r.n)); const w = pick && (pick.window || windowOf(dayAt(pick.n, p), BY_ID[r.f.after || r.id].at, p))
  if (!w) { const d = dayAt(r.n, p); return d ? d.rise : r.n }
  const a = Math.max(w[0], r.span[0]); const b = Math.min(w[1], r.span[1])
  return a <= b ? (a + b) / 2 : (w[0] + w[1]) / 2
}

let stop = null
const halt = () => { cancelAnimationFrame(rolling); rolling = 0; speed = 0; stop?.(); stop = null; root.classList.remove('busy') }
function fly (to, ms, step, done) {
  halt(); const from = state.jd
  stop = animate(ms, p => { move(lerp(from, to, ease(p))); step?.(p) }, () => { stop = null; done?.() })
}
export function goTo (id, y) {
  const r = festival(id, y, state.place)[0]
  if (!r) return
  state.sign = null; root.dataset.mode = 'found'
  state.pick = null
  const t = decider(r)
  say(r.f.name, r)
  fly(t, clamp(700 + Math.abs(t - state.jd) * 22, 900, 4200), null, () => { state.pick = `${id}@${y}`; dial.redraw() })
}
const WHEN = { dawn: 'before sunrise', sunrise: 'at sunrise', forenoon: 'in the forenoon', midday: 'at midday', afternoon: 'in the afternoon', sunset: 'at sunset', evening: 'after sunset', midnight: 'at midnight', moonrise: 'at moonrise' }
function ruleOf (f) {
  if (f.after) return `The morning after the full moon of ${MONTH[f.m]}`
  if (f.sign !== undefined) return `The Sun enters ${f.sign ? 'Makara' : 'Mesha'}`
  if (f.nak !== undefined) return `The Moon among the stars of ${NAKSHATRA[f.nak]} ${WHEN[f.at]}`
  return `${tithiName(f.t - 1)} of ${MONTH[f.m]}, ${WHEN[f.at]}`
}
function say (name, r) {
  $('#say').replaceChildren(el('strong', { textContent: name }), el('span', { textContent: r ? ruleOf(r.f) : '' }))
}

// ---------- the demo ----------
const wait = ms => new Promise(resolve => setTimeout(resolve, still ? Math.min(ms, 900) : ms))
const flyTo = (to, ms) => new Promise(resolve => fly(to, ms, null, resolve))
let run = 0
async function demo () {
  const me = ++run; const live = () => me === run
  halt(); root.dataset.mode = 'demo'; state.pick = null; state.sign = null
  $('#go').textContent = 'Stop'
  let y = dateOfDay(Math.floor(state.jd)).y; let r = festival('diwali', y, state.place)[0]
  if (!r || r.n < state.jd + 40) r = festival('diwali', ++y, state.place)[0]
  const line = s => $('#say').replaceChildren(el('strong', { textContent: s }))
  const near = newMoon(lunationAt(r.span[0] - 3)) // the new moon before
  filled = 0; fillYear(dateOfDay(Math.floor(state.jd)).y)
  const [set] = dayAt(r.n, state.place).evening
  if (near - state.jd > 5) { line('Let the sky run'); await flyTo(near + 0.6, 4200); if (!live()) return }
  state.sign = 6; line('The Sun must reach Tula, the scales'); dial.redraw(); await wait(1700); if (!live()) return
  line('The Moon must come round and catch it'); await flyTo(r.span[0] - 0.02, 5200); if (!live()) return
  line('Last slice. No moonlight at all'); await flyTo(r.span[0] + 0.03, 700); await wait(1600); if (!live()) return
  state.sign = null; line('Now your city must turn into the dark'); await wait(500); await flyTo(set + 0.012, 3000); if (!live()) return
  await wait(500); state.pick = `diwali@${y}`; say(`Diwali ${y}`, r)
  filled = 0; fillYear(y)
  const all = state.all; state.marks = all.filter(m => m.id === state.pick); dial.redraw()
  await wait(1800); if (!live()) return
  for (let i = 0; i < all.length; i++) { state.marks = all.filter((m, j) => j <= i || m.id === state.pick); dial.redraw(); await wait(45); if (!live()) return }
  end()
}
function end () { run++; filled = 1e9; fillYear(shownYear); if (root.dataset.mode === 'demo') root.dataset.mode = 'found'; $('#go').textContent = 'Find it again'; dial.redraw() }
$('#go').onclick = () => { if (root.dataset.mode === 'demo') { halt(); end() } else demo() }

$('#dial').addEventListener('pointerdown', () => { if (root.dataset.mode === 'demo') { halt(); end() } }, true)
const step = k => () => { halt(); if (root.dataset.mode === 'demo') end(); const y = clamp(shownYear + k, 1900, 2100); const id = state.pick?.split('@')[0]; if (id && festival(id, y, state.place)[0]) goTo(id, y); else { root.dataset.mode = 'free'; fly(state.jd + 365.25 * k, 1500) } }
$('#yb').onclick = step(-1); $('#yf').onclick = step(1)
$('#now').onclick = () => { if (root.dataset.mode === 'demo') end(); state.pick = null; root.dataset.mode = 'free'; $('#say').textContent = 'The sky this minute'; fly(now(), 1800) }

for (const s of document.querySelectorAll('select.city')) {
  const group = (label, f) => el('optgroup', { label }, ...PLACES.filter(f).map(p => el('option', { value: p.name, textContent: p.name })))
  s.append(group('India', p => p.zone === 'Asia/Kolkata'), group('Elsewhere', p => p.zone !== 'Asia/Kolkata'))
  s.value = state.place.name
  s.onchange = () => {
    state.place = PLACES.find(p => p.name === s.value)
    document.querySelectorAll('select.city').forEach(o => { o.value = s.value })
    shownYear = 0; lastAlt = -99
    const [id, y] = state.pick?.split('@') || []
    paint(); if (id) goTo(id, +y)
    listeners.forEach(f => f(state.place))
  }
}
// The dial from the keyboard: left and right a day, up and down an hour
$('#dial').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 1 / 24, ArrowDown: -1 / 24, PageUp: 29.53, PageDown: -29.53 }[e.key]; if (k) { e.preventDefault(); halt(); root.dataset.mode = 'free'; state.pick = null; move(state.jd + k) } })
paint()
// Until someone touches it, the sky keeps real time
setInterval(() => { if (!root.dataset.mode && !document.hidden) move(now()) }, 20000)
export { dial, offset, lunarMonth }
