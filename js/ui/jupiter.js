// Jupiter's walk through the signs since 1974, one lap wider each time round. The Haridwar Kumbh comes when it stands in Kumbha in April.
import { planetGeocentric, ayanamsa, mod360, toTT } from '../engine/astro.js'
import { sunIngress, dateOfDay } from '../engine/calendar.js'
import { $, C, TAU, stage, clamp, text, FACE, animate } from './kit.js'
import { SIGN_HI, SIGN } from './names.js'

const Y0 = 1974; const Y1 = 2046
const lon = jd => { const t = toTT(jd); return mod360(planetGeocentric('jupiter', t).lon - ayanamsa(t)) }
let path = null; const fairs = []
function build () {
  path = []; let turn = 0; let last = null
  const a = sunIngress(Y0, 0) - 60; const b = sunIngress(Y1, 0)
  for (let t = a; t <= b; t += 8) { const l = lon(t); if (last !== null && l - last < -180) turn++; if (last !== null && l - last > 180) turn--; last = l; path.push([t, l + turn * 360]) }
  for (let y = Y0; y < Y1; y++) { const t = sunIngress(y, 0); if (Math.floor(lon(t + 0.5) / 30) === 10) fairs.push({ y, t }) }
}
let now = null
const range = $('#jr'); range.min = Y0; range.max = Y1 - 1; range.step = 'any'
const s = stage($('#jupiter'), (g, w, h) => {
  if (!path) { build(); now = Date.now() / 864e5 + 2440587.5; range.value = Y0 + (now - sunIngress(Y0, 0)) / 365.2564 }
  const R = Math.min(w, h) / 2 - 8; const x = w / 2; const y = h / 2; const base = path[0][1]; const tot = path[path.length - 1][1] - base
  const r0 = R * 0.2; const rOf = l => r0 + (l - base) / tot * (R * 0.8 - r0); const A = l => -(l + 90) * Math.PI / 180
  g.fillStyle = C.ink; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill()
  g.fillStyle = C.vermilion; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R, A(300), A(330), true); g.fill()
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1
  for (let i = 0; i < 12; i++) {
    g.beginPath(); g.moveTo(x + r0 * 0.6 * Math.cos(A(i * 30)), y + r0 * 0.6 * Math.sin(A(i * 30))); g.lineTo(x + R * Math.cos(A(i * 30)), y + R * Math.sin(A(i * 30))); g.stroke()
    const a = A(i * 30 + 15); g.save(); g.translate(x + R * 0.905 * Math.cos(a), y + R * 0.905 * Math.sin(a)); g.rotate(Math.sin(a) > 0.02 ? a - Math.PI / 2 : a + Math.PI / 2); text(g, SIGN_HI[i], 0, 0, { size: R * 0.075, face: FACE, weight: 400, align: 'center', base: 'middle' }); g.restore()
  }
  g.fillStyle = '#3F8FD0'; g.beginPath(); g.arc(x, y, r0 * 0.36, 0, TAU); g.fill()
  g.strokeStyle = '#FFDDA6'; g.lineWidth = Math.max(1.6, R * 0.007); g.lineJoin = 'round'; g.beginPath(); let end = path[0]
  for (const p of path) { if (p[0] > now) break; const r = rOf(p[1]); g.lineTo(x + r * Math.cos(A(p[1])), y + r * Math.sin(A(p[1]))); end = p }
  g.stroke()
  const u = clamp(R / 300, 0.66, 1.15)
  for (const f of fairs) {
    if (f.t > now) break
    let p = path[0]; for (const q of path) { if (q[0] > f.t) break; p = q }
    const r = rOf(p[1]); const px = x + r * Math.cos(A(p[1])); const py = y + r * Math.sin(A(p[1]))
    g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 6 * u, 0, TAU); g.fill()
    const lx = px + 11 * u; const ly = py + 6 * u; g.font = `400 ${20 * u}px ${FACE}`; g.strokeStyle = C.vermilion; g.lineWidth = 5; g.strokeText(f.y, lx, ly); text(g, String(f.y), lx, ly, { size: 20 * u, face: FACE, weight: 400 })
  }
  const r = rOf(end[1]); const jx = x + r * Math.cos(A(end[1])); const jy = y + r * Math.sin(A(end[1])); const q = R * 0.052
  g.save(); g.beginPath(); g.arc(jx, jy, q, 0, TAU); g.fillStyle = '#F3D3A2'; g.fill(); g.clip(); g.fillStyle = '#C98A5A'; for (const [a, b] of [[-0.62, 0.2], [-0.2, 0.26], [0.32, 0.2]]) g.fillRect(jx - q, jy + a * q, q * 2, b * q); g.fillStyle = '#B4482E'; g.beginPath(); g.ellipse(jx + q * 0.3, jy + q * 0.46, q * 0.24, q * 0.14, 0, 0, TAU); g.fill(); g.restore()
  $('#jy').textContent = dateOfDay(Math.floor(end[0])).y; $('#js').textContent = SIGN[Math.floor(mod360(end[1]) / 30)]
})
let stop = null
range.oninput = () => { stop?.(); if (path) { now = sunIngress(Y0, 0) + (range.value - Y0) * 365.2564 + 0.01; s.redraw() } }
$('#jplay').onclick = () => { stop?.(); if (!path) build(); const a = sunIngress(Y0, 0); const b = sunIngress(Y1 - 1, 0) + 1; stop = animate(14000, p => { now = a + (b - a) * p; range.value = Y0 + (Y1 - 1 - Y0) * p; s.redraw() }) }
