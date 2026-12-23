// You be the almanac: two or three real days, one tithi lying across them, and one part of the day that counts.
import { festival, BY_ID, windowOf } from '../engine/festivals.js'
import { dayAt, dateOfDay } from '../engine/calendar.js'
import { sunAltitude } from '../engine/horizon.js'
import { weekday } from '../engine/astro.js'
import { $, C, el, stage, at, clamp, round, text, skyRGB, css, animate, lerp, FACE } from './kit.js'
import { moonSprite, onMoon } from './moon.js'
import { G3, WEEKDAY, tithiName, local } from './names.js'
import { state, onPlace } from './hero.js'

const CASES = [['diwali', 2024], ['janma-s', 2025], ['shivaratri', 2025], ['rakhi', 2025], ['karwa', 2026], ['ganesh', 2026], ['dussehra', 2023], ['ramnavami', 2026], ['holika', 2026]]
const WORD = { dawn: 'before sunrise', sunrise: 'sunrise', forenoon: 'forenoon', midday: 'midday', afternoon: 'afternoon', sunset: 'sunset', evening: 'after sunset', midnight: 'midnight', moonrise: 'moonrise' }
let id = 'diwali'; let y = 2024; let r; let pickN = null; let reveal = 0; let sky = null; let score = [0, 0]
const label = BY => BY.name.split(',')[0]
for (const [i, yy] of CASES) $('#cases').append(el('button', { type: 'button', textContent: label(BY_ID[i]), id: 'c-' + i, onclick: () => { id = i; y = yy; load() } }))

function load () {
  for (const b of $('#cases').children) b.setAttribute('aria-pressed', b.id === 'c-' + id)
  $('#gy').textContent = y
  r = festival(id, y, state.place)[0]; pickN = null; reveal = 0; sky = null
  if (!r) { $('#gq').textContent = `No ${label(BY_ID[id])} fell in ${y}`; $('#days').replaceChildren(); s.redraw(); return }
  let ds = r.days.map(d => d.n); if (ds.length === 1) ds = [ds[0] - 1, ds[0]]
  if (ds.length > 3) ds = ds.slice(0, 3)
  const p = state.place
  r.show = ds.map(n => { const d = dayAt(n, p); return { n, d, w: windowOf(d, r.f.at, p) } })
  r.from = r.show[0].d.rise - 0.1; r.to = r.show[r.show.length - 1].d.nextRise + 0.02
  $('#gq').textContent = `${label(r.f)} ${y} needs ${tithiName(r.f.t - 1)} ${r.f.at === 'midnight' || r.f.at === 'sunrise' || r.f.at === 'moonrise' || r.f.at === 'midday' ? 'at ' : r.f.at === 'evening' || r.f.at === 'dawn' ? '' : 'in the '}${WORD[r.f.at]}. Which day?`
  $('#gwhy').textContent = ''
  $('#days').replaceChildren(...r.show.map(({ n }) => { const d = dateOfDay(n); const b = el('button', { type: 'button', onclick: () => choose(n) }); b.append(el('b', { textContent: d.d }), el('span', { textContent: `${G3[d.m - 1]}, ${WEEKDAY[weekday(n)]}` })); b.dataset.n = n; return b }))
  s.redraw()
}
const WHY = {
  only: w => `Only this day’s ${w} falls inside the tithi.`, more: w => `More of this day’s ${w} falls inside.`,
  'both-first': () => 'It covers both days. The first one wins.', 'both-second': () => 'It covers both days. The second one wins.',
  'none-first': () => 'It misses both. The first day takes it.', 'none-second': () => 'It misses both. The second day takes it.',
  'after-sunrise': () => 'The first half of the full moon is barred. Enough is left after the second sunrise.',
  'too-short': () => 'Too little full moon is left after the second sunrise, so it stays on the first day.',
  'after-bhadra': () => 'The barred first half ends in time. The fire is lit after it.', 'bhadra-all-evening': () => 'The barred first half eats the whole evening. It moves a day.', 'before-dawn': () => 'The fire waits for the barred half to end, late in the night.',
  star: () => 'The star Shravana is up on this day. It breaks the tie.'
}
function choose (n) {
  if (pickN !== null || !r) return
  pickN = n; const right = n === r.n; score[1]++; if (right) score[0]++
  for (const b of $('#days').children) { b.disabled = true; b.className = +b.dataset.n === r.n ? 'yes' : +b.dataset.n === n ? 'no' : '' }
  const w = WORD[r.f.at] === 'after sunset' ? 'evening' : WORD[r.f.at] === 'before sunrise' ? 'dawn' : WORD[r.f.at]
  $('#gwhy').textContent = (right ? 'Yes. ' : 'The other day. ') + (WHY[r.why]?.(w) || '')
  $('#gscore').textContent = `${score[0]} of ${score[1]}`
  animate(900, p => { reveal = p; s.redraw() })
}

const s = stage($('#strip'), (g, w, h) => {
  if (!r || !r.show) return
  const X = t => (t - r.from) / (r.to - r.from) * w
  const top = h * 0.27; const hor = h * 0.72; const bot = h * 0.9; const u = w < 640 ? 0.72 : 1
  // sky: each sliver is the colour of the sky at that minute
  if (!sky || sky.w !== w || sky.h !== h) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * s.k); c.height = 1; const q = c.getContext('2d'); const alt = []
    for (let i = 0; i <= 480; i++) alt.push(sunAltitude(r.from + (r.to - r.from) * i / 480, state.place))
    for (let i = 0; i < c.width; i++) { const f = i / c.width * 480; const j = f | 0; const a = lerp(alt[j], alt[j + 1] ?? alt[j], f - j); q.fillStyle = css(skyRGB(a, (alt[j + 1] ?? alt[j]) > alt[j])); q.fillRect(i, 0, 1, 1) }
    sky = { c, alt, w, h }
  }
  g.save(); round(g, 0, top, w, bot - top, 14); g.clip(); g.imageSmoothingEnabled = false
  g.drawImage(sky.c, 0, top, w, bot - top)
  const Y = a => hor - a / 90 * (hor - top) * 0.95
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.setLineDash([2, 5]); g.beginPath(); sky.alt.forEach((a, i) => g[i ? 'lineTo' : 'moveTo'](i / 480 * w, Y(a))); g.stroke(); g.setLineDash([])
  for (const { d } of r.show) { const a = sunAltitude(d.noon, state.place); g.fillStyle = C.sun; g.beginPath(); g.arc(X(d.noon), Y(a), 13 * u, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke() }
  g.fillStyle = '#0D1136'; g.fillRect(0, hor, w, bot - hor); town(g, w, hor, u)
  g.restore()
  // the windows
  for (const { n, w: q } of r.show) {
    if (!q) continue
    const a = X(q[0]); const b = X(q[1]); const wide = Math.max(b - a, 4); const x0 = (a + b) / 2 - wide / 2
    g.strokeStyle = '#fff'; g.lineWidth = 3; round(g, x0, top - 4, wide, bot - top + 8, 5); g.stroke()
    const c0 = Math.max(q[0], r.span[0]); const c1 = Math.min(q[1], r.span[1]); const in_ = q[0] === q[1] ? q[0] >= r.span[0] && q[0] < r.span[1] : c1 > c0
    if (reveal && in_) { const ax = q[0] === q[1] ? x0 : X(c0); const bx = q[0] === q[1] ? x0 + wide : X(c1); g.fillStyle = C.vermilion; g.globalAlpha = 0.85; g.fillRect(ax, h * 0.2, bx - ax, (bot - h * 0.2) * reveal); g.globalAlpha = 1 }
    if (n === r.show[0].n || w > 640) text(g, WORD[r.f.at], clamp((a + b) / 2, 45, w - 45), bot + 24 * u + 2, { size: 16 * u + 2, weight: 600, color: C.ink, align: 'center' })
  }
  // the tithi
  const a = clamp(X(r.span[0]), 0, w); const b = clamp(X(r.span[1]), 0, w); const bh = h * 0.13; const by = h * 0.075
  g.fillStyle = C.ink; round(g, a, by, b - a, bh, 8); g.fill()
  const ms = bh * 0.72; const m = moonSprite(r.f.t * 12 - 6, ms * s.k); g.drawImage(m, a + 12, by + bh / 2 - ms / 2, ms, ms)
  text(g, tithiName(r.f.t - 1), a + 20 + ms, by + bh / 2 + 1, { size: 21 * u + 2, face: FACE, weight: 400, base: 'middle' })
  if (w > 640) { g.save(); round(g, a, by, b - a, bh, 8); g.clip(); text(g, `${local(r.span[0], state.place).clock} to ${local(r.span[1], state.place).clock}`, b - 14, by + bh / 2 + 1, { size: 15, align: 'right', base: 'middle' }); g.restore() }
  if (r.bhadra && reveal) { const e = X(r.bhadra[1]); g.fillStyle = 'rgba(255,255,255,.28)'; g.globalAlpha = reveal; round(g, a, by, e - a, bh, 8); g.fill(); g.globalAlpha = 1; text(g, 'barred', e - 8, by - 7, { size: 14, color: C.ink, align: 'right' }) }
})
// A small skyline so the horizon reads as a horizon
function town (g, w, y, u) {
  g.fillStyle = '#0D1136'
  const n = Math.ceil(w / (150 * u))
  for (let i = 0; i < n; i++) {
    const x = i * 150 * u + 20
    if (i % 3 === 0) { for (let k = 0; k < 5; k++) g.fillRect(x + k * 4 * u, y - (k + 1) * 7 * u, (44 - k * 8) * u, 8 * u); g.fillRect(x + 20 * u, y - 42 * u, 4 * u, 8 * u) } else if (i % 3 === 1) { g.fillRect(x, y - 13 * u, 34 * u, 14 * u); g.fillRect(x + 38 * u, y - 20 * u, 22 * u, 21 * u); g.fillRect(x + 64 * u, y - 9 * u, 30 * u, 10 * u) } else { g.fillRect(x + 20 * u, y - 24 * u, 3 * u, 25 * u); for (const q of [-0.9, -0.35, 0.35, 0.9]) { g.save(); g.translate(x + 21.5 * u, y - 24 * u); g.rotate(q); g.beginPath(); g.ellipse(0, -8 * u, 3 * u, 11 * u, 0, 0, 7); g.fill(); g.restore() } g.fillRect(x + 48 * u, y - 11 * u, 40 * u, 12 * u) }
  }
}
s.canvas.addEventListener('click', e => { if (!r?.show) return; const t = r.from + at(s.canvas, e)[0] / s.w * (r.to - r.from); const d = r.show.find(q => t >= q.d.rise && t < q.d.nextRise); if (d) choose(d.n) })
const step = k => () => { y = clamp(y + k, 1900, 2100); load() }
$('#gb').onclick = step(-1); $('#gf').onclick = step(1)
onMoon(() => s.redraw()); onPlace(load); load()
