// A lunar month laid out flat: thirty tithis as wide as they are long, and the sunrises that name the days.
import { newMoon, lunationAt, lunarMonth, tithiSpan, dayAt, dayContaining, dateOfDay } from '../engine/calendar.js'
import { moonGeocentric, elongation, toTT } from '../engine/astro.js'
import { $, C, stage, at, clamp, round, text } from './kit.js'
import { moonSprite, paintMoon, onMoon } from './moon.js'
import { MONTH, tithiName, G3, local } from './names.js'
import { state, onPlace } from './hero.js'

let k = lunationAt(state.jd); let t = state.jd; let M
const big = $('#bigmoon')
function build () {
  const m = lunarMonth(k); const p = state.place; const T = []
  for (let i = 1; i <= 30; i++) {
    const [a, b] = tithiSpan(k, i); T.push({ i, a, b, dist: moonGeocentric(toTT((a + b) / 2)).dist, rises: [] })
  }
  for (let n = dayContaining(m.start, p); n <= dayContaining(m.end, p); n++) { const d = dayAt(n, p); if (!d) continue; const c = T.find(x => d.rise >= x.a && d.rise < x.b); if (c) c.rises.push({ n, t: d.rise }) }
  M = { ...m, T }
  $('#mname').textContent = (m.adhika ? 'Adhika ' : '') + MONTH[m.month]
  const f = n => { const d = dateOfDay(n); return `${d.d} ${G3[d.m - 1]}` }
  $('#mspan').textContent = `${f(local(m.start, p).n)} to ${f(local(m.end, p).n)} ${dateOfDay(local(m.end, p).n).y}`
  t = clamp(t, m.start + 1e-4, m.end - 1e-4); s.redraw()
}
const s = stage($('#month'), (g, w, h) => {
  if (!M) return
  const rows = 2; const rh = h / rows; const narrow = w < 640
  M.boxes = []
  for (let r = 0; r < rows; r++) {
    const T = M.T.slice(r * 15, r * 15 + 15); const a0 = T[0].a; const span = T[14].b - a0
    const longest = Math.max(M.T[14].b - M.T[0].a, M.T[29].b - M.T[15].a); const pad = narrow ? 9 : 12; const X = x => pad + (x - a0) / longest * (w - pad * 2)
    const y0 = r * rh; const my = y0 + rh * 0.24; const by = y0 + rh * 0.45; const bh = rh * 0.19; const dy = by + bh + rh * 0.13
    for (const c of T) {
      const x0 = X(c.a); const x1 = X(c.b); const cw = x1 - x0; const now = t >= c.a && t < c.b
      const near = (406000 - c.dist) / 50000 // 0 far .. 1 near; size difference drawn larger than life
      const size = Math.min(cw * (narrow ? 0.86 : 0.8), rh * 0.36) * (0.66 + 0.34 * clamp(near, 0, 1))
      g.drawImage(moonSprite(c.i * 12 - 6, size * s.k), (x0 + x1) / 2 - size / 2, my - size / 2, size, size)
      const odd = c.rises.length
      g.fillStyle = odd === 0 ? C.vermilion : odd > 1 ? '#FFFFFF' : c.i % 2 ? '#F7B718' : '#FFCB4A'
      round(g, x0 + 1, by, cw - 2, bh, 4); g.fill()
      text(g, String(c.i > 15 ? c.i - 15 : c.i), (x0 + x1) / 2, by + bh / 2 + 1, { size: narrow ? 11 : 17, weight: 650, color: odd === 0 ? '#fff' : C.ink, align: 'center', base: 'middle' })
      if (now) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; round(g, x0 - 1, by - 3, cw + 2, bh + 6, 6); g.stroke() }
      for (const q of c.rises) {
        const x = X(q.t); const R = narrow ? 5 : 7
        g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, by + bh); g.lineTo(x, dy - R); g.stroke()
        g.fillStyle = C.sun; g.beginPath(); g.arc(x, dy, R, Math.PI, 0); g.fill()
        const d = dateOfDay(q.n); const go = q.n === Math.floor(dayContaining(t, state.place))
        text(g, String(d.d), x, dy + (narrow ? 14 : 21), { size: narrow ? 11 : 16, weight: go ? 750 : 450, color: '#fff', align: 'center' })
      }
      M.boxes.push({ c, x0, x1, y0, y1: y0 + rh })
    }
    const c = T.find(c => t >= c.a && t < c.b)
    if (c) { const x = X(t); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, by - 8); g.lineTo(x, dy); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 6, by - 14); g.lineTo(x + 6, by - 14); g.lineTo(x, by - 5); g.fill() }
  }
  readout()
})
function readout () {
  const c = M.T.find(c => t >= c.a && t < c.b); if (!c) return
  const e = elongation(toTT(t)); paintMoon(big, 440, e, e <= 180 ? 0 : Math.PI)
  const dist = moonGeocentric(toTT(t)).dist
  big.style.setProperty('--s', 0.82 + 0.18 * clamp((406700 - dist) / 50300, 0, 1))
  const hrs = (c.b - c.a) * 24; const H = Math.floor(hrs)
  $('#tname').textContent = tithiName(c.i - 1)
  $('#tlen').textContent = `${H} h ${String(Math.round((hrs - H) * 60) % 60).padStart(2, '0')} min`
  $('#tfate').textContent = c.rises.length === 0 ? 'No sunrise inside. No day gets its name.' : c.rises.length > 1 ? 'Two sunrises inside. Two days share its name.' : (() => { const d = dateOfDay(c.rises[0].n); return `Names ${d.d} ${G3[d.m - 1]}` })()
}
onMoon(() => s.redraw())
let held = false
const seek = e => {
  const [x, y] = at(s.canvas, e); const r = clamp(Math.floor(y / (s.h / 2)), 0, 1)
  const b = M.boxes.filter((_, i) => (i / 15 | 0) === r); const c = b.find(b => x < b.x1) || b[14]
  t = c.c.a + clamp((x - c.x0) / (c.x1 - c.x0), 0.001, 0.999) * (c.c.b - c.c.a); s.redraw()
}
s.canvas.addEventListener('pointerdown', e => { held = true; seek(e) })
addEventListener('pointerup', () => { held = false })
s.canvas.addEventListener('pointermove', e => { if (held || e.pointerType === 'mouse') seek(e) })
s.canvas.addEventListener('keydown', e => { const d = { ArrowRight: 0.25, ArrowLeft: -0.25 }[e.key]; if (d) { e.preventDefault(); t = clamp(t + d, M.start + 1e-4, M.end - 1e-4); s.redraw() } })
const go = d => () => { const f = (t - M.start) / (M.end - M.start); k += d; t = newMoon(k) + f * (newMoon(k + 1) - newMoon(k)); build() }
$('#mb').onclick = go(-1); $('#mf').onclick = go(1)
onPlace(build); build()
