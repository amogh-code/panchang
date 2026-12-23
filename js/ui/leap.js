// Take the leap month out and watch Diwali and Holi slide through the seasons.
import { newMoon, lunationAt, lunarMonth, sunIngress, tithiStart, dateOfDay } from '../engine/calendar.js'
import { festival } from '../engine/festivals.js'
import { dayNumber } from '../engine/astro.js'
import { $, C, stage, animate, ease, lerp, round, text, clamp, FACE } from './kit.js'
import { G3, MONTH, SIGN_HI } from './names.js'
import { state, onPlace } from './hero.js'

const Y0 = 2010; const Y1 = 2045
let off = 0; let pts = []; let halt
function build () {
  pts = []
  for (const [id, col, t] of [['diwali', C.ink, 30], ['holi', '#D6246E', 16]]) {
    const first = festival(id, Y0, state.place)[0]; const k0 = lunationAt(first.span[0] + 0.01)
    let i = 0
    for (let y = Y0; y <= Y1; y++) for (const r of festival(id, y, state.place)) { pts.push({ id, col, real: r.n, slid: Math.floor(tithiStart(k0 + 12 * i, t) + 0.9), t }); i++ }
    for (let j = 0; j < 2; j++, i++) pts.push({ ...pts[pts.length - 1], real: 1e9, slid: Math.floor(tithiStart(k0 + 12 * i, t) + 0.9) })
  }
}
const place = jd => { const n = Math.floor(jd); const { y } = dateOfDay(n); const a = dayNumber(y, 1, 1); return [y, (jd - a) / (dayNumber(y + 1, 1, 1) - a)] }
const s = stage($('#drift'), (g, w, h) => {
  const narrow = w < 640; const L = narrow ? 38 : 62; const T = 34; const rh = (h - T - 6) / (Y1 - Y0 + 1); const X = f => L + f * (w - L - 4); const R = Math.min(rh * 0.44, 9)
  // seasons
  for (const [a, b, c, n] of [[0, 59, '#CFEAF6', 'Winter'], [59, 151, '#FFD978', 'Summer'], [151, 273, '#8FD0A6', 'Monsoon'], [273, 334, '#F7BE8E', 'Autumn'], [334, 365, '#CFEAF6', '']]) {
    g.fillStyle = c; g.fillRect(X(a / 365), T - 4, X(b / 365) - X(a / 365) + 0.5, h - T + 4)
    text(g, n, (X(a / 365) + X(b / 365)) / 2, 20, { size: narrow ? 14 : 19, weight: 650, color: C.ink, align: 'center' })
  }
  for (let y = Y0; y <= Y1; y += 5) text(g, String(y), L - 8, T + (y - Y0 + 0.5) * rh, { size: narrow ? 12 : 15, color: C.ink, align: 'right', base: 'middle' })
  const trail = { diwali: [], holi: [] }
  for (const p of pts) {
    if (p.real === 1e9 && off < 1) continue
    const [y, f] = place(p.real === 1e9 ? p.slid : lerp(p.real, p.slid, off)); if (y < Y0 || y > Y1) continue
    trail[p.id].push([X(f), T + (y - Y0 + 0.5) * rh, p])
  }
  for (const id in trail) {
    g.strokeStyle = id === 'diwali' ? C.ink : '#D6246E'; g.lineWidth = 1.5; g.beginPath(); let last
    for (const [x, y] of trail[id]) { if (last && Math.abs(x - last[0]) < w * 0.4) { g.moveTo(...last); g.lineTo(x, y) } last = [x, y] } g.stroke()
    for (const [x, y, p] of trail[id]) { g.fillStyle = p.col; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill() }
    const f = trail[id][0]; if (f) { const n = id === 'diwali' ? 'Diwali' : 'Holi'; g.font = `400 ${narrow ? 17 : 24}px ${FACE}`; const tw = g.measureText(n).width; text(g, n, id === 'holi' && off < 0.02 ? f[0] - R - 7 - tw : Math.min(f[0] + R + 9, w - tw - 6), f[1] + 7, { size: narrow ? 17 : 24, face: FACE, weight: 400, color: f[2].col }) }
  }
})
const sw = $('#leap')
sw.onclick = () => {
  const on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', on); halt?.()
  const a = off; const b = on ? 0 : 1; halt = animate(2200, p => { off = lerp(a, b, ease(p)); s.redraw() })
  $('#leapsay').textContent = on ? 'With it, festivals stay in their season.' : (() => { const d = pts.filter(p => p.id === 'diwali').map(p => dateOfDay(p.slid)).find(d => d.y === 2027); return `Without it, Diwali 2027 would fall on ${d.d} ${G3[d.m - 1]}.` })()
}

// Where the extra month comes from: Sun months above, Moon months below
let y = 2026; let year
function solve () {
  const a = sunIngress(y, 11) - 6; const b = sunIngress(y + 1, 11) + 8 // from the Sun entering Mina to the next
  year = { a, b, sun: [], moon: [] }
  for (let i = -1; i < 13; i++) { const s0 = (11 + i + 12) % 12; const yy = i < 1 ? y : s0 >= 9 ? y + 1 : y; year.sun.push([sunIngress(i === -1 ? y : yy, s0), s0]) }
  year.sun.sort((p, q) => p[0] - q[0])
  for (let k = lunationAt(a); newMoon(k) < b; k++) year.moon.push(lunarMonth(k))
  const ad = year.moon.find(m => m.adhika && dateOfDay(Math.floor(m.start + 0.7)).y === y)
  $('#ly').textContent = y
  $('#lsay').textContent = ad ? `${y} has two ${MONTH[ad.month]}s: the Sun crosses no line in the red one.` : `${y}: every Moon month catches one line. No extra month.`
  c.redraw()
}
const c = stage($('#combs'), (g, w, h) => {
  if (!year) return
  const X = t => (t - year.a) / (year.b - year.a) * w; const narrow = w < 640; const mid = h * 0.5; const bh = h * 0.27
  year.sun.forEach(([t, sgn], i) => {
    const x = X(t); const x1 = i + 1 < year.sun.length ? X(year.sun[i + 1][0]) : w
    g.fillStyle = sgn % 2 ? '#F7B718' : '#FFD15C'; g.fillRect(x, mid - bh - 10, x1 - x, bh)
    text(g, narrow ? '' : SIGN_HI[sgn], (x + x1) / 2, mid - bh / 2 - 10 + 1, { size: 19, face: FACE, weight: 400, color: C.ink, align: 'center', base: 'middle' })
  })
  year.moon.forEach(m => {
    const x = X(m.start); const x1 = X(m.end)
    g.fillStyle = m.adhika ? C.vermilion : m.kshaya ? '#fff' : C.ink; round(g, x + 1.5, mid + 10, x1 - x - 3, bh, 7); g.fill()
    g.save(); g.translate((x + x1) / 2, mid + 10 + bh / 2 + 1); if (narrow) g.rotate(-Math.PI / 2)
    text(g, MONTH[m.month], 0, 0, { size: narrow ? 10 : 13.5, weight: 600, color: m.kshaya ? C.ink : '#fff', align: 'center', base: 'middle', max: narrow ? bh - 6 : x1 - x - 8 }); g.restore()
  })
  for (const [t] of year.sun) { g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(X(t), mid - 10); g.lineTo(X(t), mid + 8); g.stroke(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(X(t) - 4.5, mid + 2); g.lineTo(X(t) + 4.5, mid + 2); g.lineTo(X(t), mid + 9); g.fill() }
  if (!narrow) { text(g, 'Sun months', 0, mid - bh - 20, { size: 15, color: C.ink, weight: 600 }); text(g, 'Moon months', 0, mid + bh + 30, { size: 15, color: C.ink, weight: 600 }) }
})
const step = k => () => { y = clamp(y + k, 1901, 2099); solve() }
$('#lb').onclick = step(-1); $('#lf').onclick = step(1)
$('#lnext').onclick = () => { for (let i = 0; i < 4; i++) { y = y >= 2098 ? 1901 : y + 1; if (Array.from({ length: 13 }, (_, i) => lunarMonth(lunationAt(dayNumber(y, 1, 5)) + i)).some(m => m.adhika && dateOfDay(Math.floor(m.start + 0.7)).y === y)) break } solve() }
build(); solve(); onPlace(() => { build(); s.redraw() })
