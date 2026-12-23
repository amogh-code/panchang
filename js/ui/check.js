// The page marks its own work, live, against dates and positions published by others.
import { OFFICIAL } from '../../data/check.js'
import { BY_ID } from '../engine/festivals.js'
import { $, C, stage, at, text, round, clamp, FACE } from './kit.js'
import { G3 } from './names.js'
import { ask } from './ask.js'

const ids = Object.keys(OFFICIAL).sort((a, b) => Object.keys(OFFICIAL[b]).length - Object.keys(OFFICIAL[a]).length)
const years = Array.from({ length: 13 }, (_, i) => 2015 + i)
let got = {}; let ends = null; let jpl = null; let tip = null; let t0 = 0; let running = false
const NOTE = { 'dol@2018': 'Full moon ended 9 minutes after sunrise.', 'makar@2020': 'The Sun crossed at 2:08 am. Lists differ on whose day that is.', 'holika@2027': 'Full moon ends 25 minutes too soon for our rule.', 'holi@2027': 'Follows Holika Dahan.', 'narak@2021': 'The tithi covers dawn only on the next day.' }
const s = stage($('#marks'), (g, w, h, now) => {
  const cols = w < 640 ? 1 : w < 1000 ? 2 : 3; const per = Math.ceil(ids.length / cols); const cw = w / cols; const name = w < 640 ? 118 : Math.min(158, cw * 0.4); const T = 24; const rh = (h - T) / per; const d = (cw - name - 22) / 13
  s.cells = []; let busy = false
  for (let c = 0; c < cols; c++) for (const y of [2015, 2021, 2027]) text(g, w < 640 || cols > 1 ? '’' + String(y).slice(2) : y, c * cw + name + (y - 2015 + 0.5) * d, 14, { size: 13, color: C.ink, align: 'center' })
  ids.forEach((id, i) => {
    const c = i / per | 0; const x0 = c * cw; const y = T + (i % per + 0.5) * rh
    text(g, id === 'janma-s' ? 'Janmashtami, home' : id === 'janma-v' ? 'Janmashtami, temple' : BY_ID[id].name.split(',')[0], x0 + name - 8, y, { size: Math.min(14, rh * 0.72), color: C.ink, align: 'right', base: 'middle', max: name - 10 })
    for (const yr of years) {
      const off = OFFICIAL[id][yr]; if (!off) continue
      const x = x0 + name + (yr - 2015 + 0.5) * d; const R = Math.min(d, rh) * 0.4; const v = got[id]
      const age = v ? clamp((now - v.t - (yr - 2015) * 16) / 160, 0, 1) : 0; if (v && age < 1) busy = true
      g.strokeStyle = 'rgba(22,27,75,.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke()
      if (age) { const miss = v.row[yr].some(o => o); g.fillStyle = miss ? C.vermilion : C.ink; g.beginPath(); g.arc(x, y, R * age * (miss ? 1.35 : 1), 0, 7); g.fill() }
      s.cells.push({ x, y, id, yr, off, v })
    }
  })
  if (tip) {
    const { id, yr, off, v } = tip; const dates = off.split(' ').map(o => { const [m, d] = o.split('-').map(Number); return `${d} ${G3[m - 1]}` }).join(' and '); const miss = v?.row[yr].find(o => o)
    const a = `${BY_ID[id].name.split(',')[0]} ${yr}`; const b = `Official ${dates}` + (v ? miss ? `, ours ${Math.abs(miss)} day ${miss > 0 ? 'later' : 'earlier'}` : ', ours the same' : ''); const n = miss ? NOTE[`${id}@${yr}`] : null
    g.font = `500 15px "Anek Latin"`; const tw = Math.max(g.measureText(b).width, n ? g.measureText(n).width : 0, 120) + 28; const th = n ? 82 : 60; const x = clamp(tip.x - tw / 2, 0, w - tw); const y = tip.y > th + 14 ? tip.y - th - 12 : tip.y + 14
    g.fillStyle = C.ink; round(g, x, y, tw, th, 9); g.fill(); text(g, a, x + 14, y + 25, { size: 19, face: FACE, weight: 400 }); text(g, b, x + 14, y + 46, { size: 15 }); if (n) text(g, n, x + 14, y + 67, { size: 15, color: '#FFCB4A' })
  }
  return busy
})
const find = e => { const [x, y] = at(s.canvas, e); let b = null; for (const c of s.cells || []) { const d = Math.hypot(c.x - x, c.y - y); if (d < 14 && (!b || d < b.d)) b = { ...c, d } } const k = b && b.id + b.yr; if (k !== (tip && tip.id + tip.yr)) { tip = b; s.redraw() } }
s.canvas.addEventListener('pointermove', find); s.canvas.addEventListener('pointerdown', find); s.canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { tip = null; s.redraw() } })

// How far off, in minutes, for each printed end time
const e1 = stage($('#mins'), (g, w, h) => {
  const base = h - 26; const X = m => w / 2 + m / 1.6 * (w / 2)
  g.fillStyle = 'rgba(247,183,24,.35)'; g.fillRect(X(-1), 0, X(1) - X(-1), base)
  if (ends) { const bin = 0.1; const c = {}; for (const e of ends) { const k = Math.floor(e / bin); c[k] = (c[k] || 0) + 1 } const top = Math.max(...Object.values(c)); g.fillStyle = C.ink; for (const k in c) g.fillRect(X(k * bin) + 0.7, base - c[k] / top * (base - 12), X(bin) - X(0) - 1.4, c[k] / top * (base - 12)) }
  g.strokeStyle = C.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, base); g.lineTo(w, base); g.stroke()
  for (const [m, l] of [[-1, '1 min early'], [0, 'exact'], [1, '1 min late']]) text(g, l, X(m), h - 6, { size: 14, color: C.ink, align: 'center' })
})
// How far off, in arcseconds, across two centuries
const e2 = stage($('#arcs'), (g, w, h) => {
  const base = h - 26; const X = t => (t - 2415020) / 73050 * w; const Y = a => base / 2 - a / 0.5 * (base / 2)
  g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(w, Y(0)); g.stroke()
  if (jpl) for (const [i, col, r] of [[2, '#5876C9', 1.9], [1, C.vermilion, 1.9]]) { g.fillStyle = col; for (const p of jpl) { g.beginPath(); g.arc(X(p[0]), Y(p[i]), r, 0, 7); g.fill() } }
  text(g, '1900', 0, h - 6, { size: 14, color: C.ink }); text(g, '2100', w, h - 6, { size: 14, color: C.ink, align: 'right' })
  text(g, 'Moon', w / 2 - 8, h - 6, { size: 14, weight: 650, color: '#4562B4', align: 'right' }); text(g, 'Sun', w / 2 + 8, h - 6, { size: 14, weight: 650, color: '#C8321E' })
})
function run () {
  if (running) return
  running = true; got = {}; ends = jpl = null; t0 = performance.now(); let hit = 0; let all = 0; let q = 0
  $('#runit').disabled = true; for (const i of ['#n1', '#n2', '#n3']) $(i).textContent = '…'
  s.redraw(); e1.redraw(); e2.redraw()
  ask('check', {}, r => {
    if (r.part === 'festival') { got[r.id] = { row: r.row, t: Math.max(performance.now(), t0 + ids.indexOf(r.id) * 34) }; for (const v of Object.values(r.row).flat()) { all++; if (!v) hit++ } q++; $('#n1').textContent = `${hit} of ${all}`; s.redraw() }
    if (r.part === 'ends') { ends = r.err; const ok = ends.filter(e => Math.abs(e) <= 1).length; $('#n2').textContent = `${ok} of ${ends.length}`; e1.redraw() }
    if (r.part === 'jpl') { jpl = r.jpl; const m = Math.max(...jpl.map(p => Math.abs(p[2]))); $('#n3').textContent = `1/${(Math.floor(1865 / m / 100) * 100).toLocaleString('en')}`; $('#took').textContent = `Worked out just now in ${(r.ms / 1000).toFixed(1)} seconds, in this browser.`; e2.redraw(); running = false; $('#runit').disabled = false }
  })
}
$('#runit').onclick = run
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); run() } }, { threshold: 0.15 }).observe(s.canvas)
