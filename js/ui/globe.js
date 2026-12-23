// The world on the festival's evening: dusk sweeps round, and each place takes its date as the light goes.
import { sunEquatorial } from '../engine/horizon.js'
import { siderealTime, wrap180, weekday } from '../engine/astro.js'
import { dateOfDay } from '../engine/calendar.js'
import { festival, BY_ID } from '../engine/festivals.js'
import { LAND } from '../../data/land.js'
import { $, C, el, stage, at, animate, clamp, text, still, FACE } from './kit.js'
import { G3, WEEKDAY } from './names.js'
import { ask } from './ask.js'
import { state, onPlace } from './hero.js'

const D = Math.PI / 180
const mask = (() => { // land, flat, 0.25 degree cells
  const c = document.createElement('canvas'); c.width = 1440; c.height = 720; const g = c.getContext('2d', { willReadFrequently: true })
  for (const r of LAND) { // coastlines that cross the date line are drawn whole, once on each side
    let turn = 0; const q = r.map(([x, y], i) => { if (i && y > -89) { const d = x - r[i - 1][0]; if (d > 180) turn -= 360; else if (d < -180) turn += 360 } return [x + turn, y] })
    for (const o of [-360, 0, 360]) { g.beginPath(); q.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x + o + 180) * 4, (90 - y) * 4)); g.fill() }
  }
  const d = g.getImageData(0, 0, 1440, 720).data; const m = new Uint8Array(1440 * 720); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127; return m
})()
let id = 'diwali'; let y = 2027; let map = null; let lon0 = 78; let lat0 = 14; let when = null; let halt = null; let shape = null
const COL = [[[247, 183, 24], [150, 104, 32]], [[229, 67, 45], [134, 38, 60]], [[154, 211, 236], [70, 110, 160]]]
for (const i of ['diwali', 'janma-s', 'shivaratri', 'ganesh', 'karwa']) $('#gfest').append(el('button', { type: 'button', id: 'g-' + i, textContent: BY_ID[i].name.split(',')[0], onclick: () => { id = i; load() } }))

let ticket = 0
function load () {
  halt?.(); map = null; const me = ++ticket
  for (const b of $('#gfest').children) b.setAttribute('aria-pressed', b.id === 'g-' + id)
  $('#wy').textContent = y; $('#key').textContent = 'Working out every place on Earth'
  ask('globe', { id, y }, r => { if (me !== ticket) return; prep(r.rows); if (s.seen) sweep(); else pending = true; s.redraw() })
}
let pending = false
function prep (rows) {
  for (const r of rows) r.cuts = r.cuts.filter((c, i) => (r.cuts[i + 1]?.[0] ?? 180) - c[0] > 1.5) // slivers at the date line
  const count = new Map(); const grid = new Int32Array(1440 * 720)
  const val = (row, lon) => { let v = row.first; for (const [x, n] of row.cuts) if (lon >= x) v = n; return v }
  // For each degree of latitude blend the crossing longitudes of its neighbours where both rows cross the same way
  for (let j = 0; j < 720; j++) {
    const lat = clamp(89.875 - j / 4, -60, 65); const i = Math.floor((lat + 65) / 5); const f = (lat + 65) / 5 - i; const A = rows[i]; const B = rows[Math.min(i + 1, rows.length - 1)]
    const same = A.cuts.length === B.cuts.length && A.first === B.first && A.cuts.every((c, q) => c[1] === B.cuts[q][1])
    const row = same ? { first: A.first, cuts: A.cuts.map((c, q) => [c[0] * (1 - f) + B.cuts[q][0] * f, c[1]]) } : f < 0.5 ? A : B
    for (let x = 0; x < 1440; x++) { const v = val(row, x / 4 - 179.875) ?? -1; grid[j * 1440 + x] = v; if (v > 0) count.set(v, (count.get(v) || 0) + 1) }
  }
  const days = [...count.keys()].filter(n => count.get(n) > 5000).sort((a, b) => a - b)
  map = { grid, days, sets: rows.map(r => r.set), t0: days[0] + 0.05, t1: days[days.length - 1] + 1.55 }
  const here = festival(id, y, state.place)[0]
  $('#key').replaceChildren(...days.map((n, i) => { const d = dateOfDay(n); const e = el('span', {}); e.append(el('i', { style: `background:rgb(${COL[i % 3][0]})` }), el('b', { textContent: `${d.d} ${G3[d.m - 1]}` }), WEEKDAY[weekday(n)] + (here?.n === n ? `, ${state.place.name}` : '')); return e }))
}
function sweep () {
  pending = false; if (!map) return
  halt?.(); const a = map.t0; const b = map.t1
  if (still) { when = null; s.redraw(); return }
  halt = animate(9000, p => { when = a + (b - a) * p; lon0 = duskLon(when) - 28; s.redraw() }, () => { when = null; const from = lon0; const d = wrap180(cutLon() - from); halt = animate(1400, p => { lon0 = from + d * (1 - (1 - p) ** 3); s.redraw() }) })
}
const cutLon = () => { const j = 288; const g = map.grid; let best = 78; let dist = 999; for (let x = 1; x < 1440; x++) if (g[j * 1440 + x] !== g[j * 1440 + x - 1]) { const l = x / 4 - 180; const d = Math.abs(wrap180(l - 60)); if (d < dist && Math.abs(l) < 172) { dist = d; best = l } } return best }
const duskLon = jd => wrap180(sunEquatorial(jd).ra + 90 - siderealTime(jd))

const s = stage($('#globe'), (g, w, h) => {
  const R = Math.min(w, h) / 2 - 6; const n = Math.min(900, Math.ceil(R * 2 * s.k)); const cx = w / 2; const cy = h / 2
  if (!shape || shape.n !== n) { const c = document.createElement('canvas'); c.width = c.height = n; shape = { n, c, g: c.getContext('2d') }; shape.im = shape.g.createImageData(n, n) }
  const d = shape.im.data; const sl = Math.sin(lat0 * D); const cl = Math.cos(lat0 * D); const r = n / 2 - 0.5
  const sun = when ? sunEquatorial(when) : null; const sLon = when ? wrap180(sun.ra - siderealTime(when)) * D : 0; const sd = when ? Math.sin(sun.dec * D) : 0; const cd = when ? Math.cos(sun.dec * D) : 0
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = (j * n + i) * 4; const x = (i - r) / r; const yy = (r - j) / r; const q = x * x + yy * yy
    if (q > 1) { d[k + 3] = 0; continue }
    const z = Math.sqrt(1 - q); const sinLat = yy * cl + z * sl; const lo = Math.atan2(x, z * cl - yy * sl) + lon0 * D; const la = Math.asin(clamp(sinLat, -1, 1))
    const lonD = wrap180(lo / D); const latD = la / D
    const cell = Math.min(719, (90 - latD) * 4 | 0) * 1440 + Math.min(1439, (lonD + 180) * 4 | 0); const land = mask[cell]
    let c = land ? [226, 214, 236] : [106, 66, 140]
    if (map) {
      const v = map.grid[cell]; const t = map.days.indexOf(v)
      if (t >= 0) { const set = map.sets[clamp(Math.round((latD + 65) / 5), 0, map.sets.length - 1)]; if (!when || when > v + (set ?? 0.25) - lonD / 360) c = COL[t % 3][land ? 0 : 1] }
    }
    let l = 1
    if (when) { const a = sinLat * sd + Math.cos(la) * cd * Math.cos(lonD * D - sLon); l = a < -0.12 ? 0.5 : a < 0 ? 0.5 - a / -0.12 * 0 + (1 + a / 0.12) * 0.5 : 1; if (l > 1) l = 1 }
    const edge = q > 0.985 ? (1 - q) / 0.015 : 1
    d[k] = c[0] * l; d[k + 1] = c[1] * l; d[k + 2] = c[2] * l + (1 - l) * 40; d[k + 3] = 255 * edge
  }
  shape.g.putImageData(shape.im, 0, 0); g.drawImage(shape.c, cx - R, cy - R, R * 2, R * 2)
  // you
  const p = state.place; const f = (p.lon - lon0) * D; const a = p.lat * D; const z = Math.sin(a) * sl + Math.cos(a) * cl * Math.cos(f)
  if (z > 0.05) {
    const x = cx + R * Math.cos(a) * Math.sin(f); const yy = cy - R * (Math.sin(a) * cl - Math.cos(a) * sl * Math.cos(f))
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, yy, 6, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.stroke()
    g.lineWidth = 4; g.strokeStyle = C.ink; g.font = `400 20px ${FACE}`; g.lineJoin = 'round'; g.textAlign = 'left'; g.strokeText(p.name, x + 11, yy + 6); text(g, p.name, x + 11, yy + 6, { size: 20, face: FACE, weight: 400 })
  }
})
s.onseen = v => { if (v && pending) sweep() }
let drag = null
s.canvas.addEventListener('pointerdown', e => { drag = at(s.canvas, e); s.canvas.setPointerCapture(e.pointerId); s.canvas.style.cursor = 'grabbing'; if (when) { halt?.(); when = null } })
s.canvas.addEventListener('pointermove', e => { if (!drag) return; const p = at(s.canvas, e); const k = 110 / Math.min(s.w, s.h); lon0 = wrap180(lon0 - (p[0] - drag[0]) * k); lat0 = clamp(lat0 + (p[1] - drag[1]) * k, -70, 70); drag = p; s.redraw() })
for (const e of ['pointerup', 'pointercancel']) s.canvas.addEventListener(e, () => { drag = null; s.canvas.style.cursor = 'grab' })
s.canvas.addEventListener('keydown', e => { const k = { ArrowLeft: -10, ArrowRight: 10 }[e.key]; if (k) { e.preventDefault(); lon0 = wrap180(lon0 + k); s.redraw() } })
$('#wb').onclick = () => { y = Math.max(1901, y - 1); load() }; $('#wf').onclick = () => { y = Math.min(2099, y + 1); load() }
$('#sweep').onclick = sweep
onPlace(() => { if (map) load() })
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); load() } }, { rootMargin: '900px' }).observe(s.canvas)
