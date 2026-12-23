// The instrument: the sky seen from above Earth's north pole. Earth in the middle, the Moon, the Sun, and the real stars behind them.
// Everything turns anticlockwise, as it does up there. Angles are true sidereal longitudes; distances are not to scale.
import { siderealSun, siderealMoon, sunLon, moonGeocentric, wrap180, mod360, toTT, siderealTime, planetGeocentric, ayanamsa } from '../engine/astro.js'
import { sunEquatorial } from '../engine/horizon.js'
import { STARS, FIGURES } from '../../data/sky.js'
import { LAND } from '../../data/land.js'
import { C, TAU, FONT, FACE, stage, at, clamp, text } from './kit.js'
import { paintMoon, onMoon } from './moon.js'
import { SIGN_HI, SIGN_EN, NAKSHATRA } from './names.js'

const D = Math.PI / 180
const PLANETS = [['mercury', '#C9CCD6', 2.6], ['venus', '#FFF3D0', 4.2], ['mars', '#FF7A55', 3.4], ['jupiter', '#FFDDA6', 4.4], ['saturn', '#E8D59A', 3.6]]

export function makeDial (canvas, state, on) {
  // state: { jd, place, marks:[{lon,label,id,big}], pick, focus, spot }
  const moonC = document.createElement('canvas'); let back = null; let earth = null
  let G = {}
  const ang = lon => -(lon + 90) * D // Mesha begins at the top; anticlockwise on screen
  const P = (lon, r) => [G.x + r * Math.cos(ang(lon)), G.y + r * Math.sin(ang(lon))]
  const s = stage(canvas, draw)
  onMoon(() => s.redraw())

  function layout (w, h) {
    const S = Math.min(w, h); const room = S > 560 ? Math.min(118, S * 0.15) : S * 0.045
    const R = S / 2 - room
    if (G.R === R && G.w === w && G.h === h) return
    G = { w, h, x: w / 2, y: h / 2, R, room, names: S > 560, starIn: R * 0.77, signR: R * 0.725, sunR: R * 0.60, moonR: R * 0.385, moonD: clamp(R * 0.2, 34, 88), sunD: R * 0.062, earthR: R * 0.15 }
    back = earth = null
  }
  // The star belt never changes, so it is drawn once.
  function belt () {
    const k = s.k; const c = document.createElement('canvas'); c.width = G.w * k; c.height = G.h * k
    const g = c.getContext('2d'); g.scale(k, k)
    g.fillStyle = C.deep; g.beginPath(); g.arc(G.x, G.y, G.R, 0, TAU); g.fill()
    g.fillStyle = C.belt; g.beginPath(); g.arc(G.x, G.y, G.R, 0, TAU); g.arc(G.x, G.y, G.starIn, 0, TAU, true); g.fill()
    const mid = (G.R + G.starIn) / 2; const per = (G.R - G.starIn) / 25
    const Q = (lon, lat) => P(lon, mid + lat * per)
    g.save(); g.beginPath(); g.arc(G.x, G.y, G.R, 0, TAU); g.arc(G.x, G.y, G.starIn, 0, TAU, true); g.clip()
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; g.lineJoin = 'round'
    for (const f of FIGURES) for (const l of f) { g.beginPath(); l.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...Q(...p))); g.stroke() }
    const u = clamp(G.R / 330, 0.62, 1.2)
    for (const [lon, lat, mag, bv] of STARS) {
      const r = Math.max(0.35, (5.9 - mag) * 0.44) * u; const [x, y] = Q(lon, lat)
      g.fillStyle = bv > 1.2 ? '#FFD2A3' : bv > 0.6 ? '#FFF0D6' : bv < 0 ? '#CFE0FF' : '#FFFFFF'
      g.globalAlpha = clamp(1.25 - mag * 0.14, 0.4, 1); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
    }
    g.restore(); g.globalAlpha = 1
    // 27 star groups, 12 signs
    g.strokeStyle = 'rgba(255,255,255,.55)'
    for (let i = 0; i < 27; i++) { const a = i * 360 / 27; g.lineWidth = 1; g.beginPath(); g.moveTo(...P(a, G.starIn)); g.lineTo(...P(a, G.starIn + 6 * u)); g.stroke() }
    for (let i = 0; i < 12; i++) {
      g.lineWidth = 1; g.beginPath(); g.moveTo(...P(i * 30, G.starIn)); g.lineTo(...P(i * 30, G.starIn - G.R * 0.075)); g.stroke()
      turned(g, i * 30 + 15, G.signR, () => text(g, SIGN_HI[i], 0, 0, { size: G.R * 0.05, face: FACE, weight: 400, color: 'rgba(255,255,255,.72)', align: 'center', base: 'middle' }))
    }
    return c
  }
  function turned (g, lon, r, f) { // upright for the reader on both halves
    const a = ang(lon); g.save(); g.translate(G.x + r * Math.cos(a), G.y + r * Math.sin(a))
    g.rotate(Math.sin(a) > 0.02 ? a - Math.PI / 2 : a + Math.PI / 2); f(); g.restore()
  }
  // Earth from above the pole. Greenwich points along +x before turning.
  function globe () {
    const n = Math.ceil(G.earthR * 2 * s.k); const c = document.createElement('canvas'); c.width = c.height = n
    const g = c.getContext('2d'); const r = n / 2; g.translate(r, r)
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = '#2E7FC4'; g.fill(); g.clip(); g.fillStyle = '#F2E3B3'
    for (const ring of LAND) {
      if (!ring.some(p => p[1] > 0)) continue
      g.beginPath(); ring.forEach(([lo, la], i) => { const q = la > 0 ? r * Math.cos(la * D) : r * 1.02; g[i ? 'lineTo' : 'moveTo'](q * Math.cos(lo * D), -q * Math.sin(lo * D)) }); g.fill()
    }
    return c
  }
  function sector (g, a, b, r0, r1) { g.beginPath(); g.arc(G.x, G.y, r1, ang(a), ang(b), true); g.arc(G.x, G.y, r0, ang(b), ang(a), false); g.closePath() }

  function draw (g, w, h) {
    layout(w, h)
    back ||= belt(); earth ||= globe()
    const t = toTT(state.jd); const S = siderealSun(t); const M = siderealMoon(t); const E = mod360(M - S)
    G.S = S; G.M = M
    g.drawImage(back, 0, 0, w, h)
    const f = state.focus
    const u = clamp(G.R / 330, 0.62, 1.2)
    // The Sun's sign and the Moon's star group
    if (state.sign != null) { g.fillStyle = 'rgba(247,183,24,.32)'; sector(g, state.sign * 30, state.sign * 30 + 30, G.starIn - G.R * 0.09, G.R); g.fill() }
    const nk = Math.floor(M / (360 / 27)); const nw = 360 / 27
    g.fillStyle = f === 'nakshatra' ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.13)'; sector(g, nk * nw, nk * nw + nw, G.starIn, G.R); g.fill()

    // Thirty slices of twelve degrees, starting at the Sun
    const r0 = G.earthR * 1.16; const r1 = G.moonR + G.moonD * 0.62
    const done = Math.floor(E / 12)
    if (f !== 'yoga') {
      for (let i = 0; i < 30; i++) {
        const a = S + i * 12; const b = S + Math.min(E, i * 12 + 12)
        if (i <= done) {
          g.fillStyle = i === done ? C.vermilion : i % 2 ? '#F7B718' : '#FFCB4A'
          if (f && f !== 'tithi' && f !== 'karana') g.globalAlpha = 0.35
          sector(g, a, b, r0, r1); g.fill(); g.globalAlpha = 1
        }
        g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(...P(a, i > done ? r0 : r1)); g.lineTo(...P(a, i > done ? r1 : r1)); g.stroke()
      }
      if (f === 'karana') { const a = S + Math.floor(E / 6) * 6; g.fillStyle = '#fff'; sector(g, a, S + E, r0, r1); g.fill() }
    } else { // yoga: the two journeys from Mesha, added together
      g.fillStyle = '#F7B718'; sector(g, 0, S || 0.1, r0, (r0 + r1) / 2 - 1); g.fill()
      g.fillStyle = '#DDE3F2'; sector(g, 0, M || 0.1, (r0 + r1) / 2 + 1, r1); g.fill()
    }
    // Orbits
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1
    g.beginPath(); g.arc(G.x, G.y, G.sunR, 0, TAU); g.stroke()
    // Planets sit in front of their stars
    for (const [n, col, r] of PLANETS) {
      const p = planetGeocentric(n, t); const q = P(p.lon - ayanamsa(t), (G.R + G.starIn) / 2 + p.lat * (G.R - G.starIn) / 25)
      g.fillStyle = col; g.beginPath(); g.arc(...q, r * u * 1.15, 0, TAU); g.fill()
      if (G.names) text(g, n[0].toUpperCase() + n.slice(1), q[0], q[1] - 8 * u, { size: 10.5, color: '#fff', align: 'center' })
    }
    // Sun
    const [sx, sy] = P(S, G.sunR)
    g.fillStyle = C.sun; g.save(); g.translate(sx, sy); g.rotate(ang(S))
    for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(G.sunD * 1.12, -G.sunD * 0.24); g.lineTo(G.sunD * 1.62, 0); g.lineTo(G.sunD * 1.12, G.sunD * 0.24); g.fill() }
    g.beginPath(); g.arc(0, 0, G.sunD, 0, TAU); g.fill(); g.restore()
    // Earth, its night, and you
    const sun = sunEquatorial(state.jd)
    const H = wrap180(siderealTime(state.jd) + state.place.lon - sun.ra) // the Sun's hour angle: 0 at noon
    const you = S + H; const gw = ang(you - state.place.lon)
    g.save(); g.translate(G.x, G.y)
    g.save(); g.rotate(gw); g.drawImage(earth, -G.earthR, -G.earthR, G.earthR * 2, G.earthR * 2); g.restore()
    g.rotate(ang(S)); g.beginPath(); g.arc(0, 0, G.earthR + 0.5, Math.PI / 2, -Math.PI / 2, false)
    const bulge = G.earthR * Math.sin(sun.dec * D) // the edge of night leans with the season
    g.ellipse(0, 0, Math.abs(bulge), G.earthR + 0.5, 0, -Math.PI / 2, Math.PI / 2, bulge > 0)
    g.fillStyle = 'rgba(12,14,52,.72)'; g.fill(); g.restore()
    const yr = G.earthR * (state.place.lat > 0 ? Math.cos(state.place.lat * D) : 1)
    const [yx, yy] = P(you, yr)
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.fillStyle = C.vermilion; g.beginPath(); g.arc(yx, yy, 5.5 * u + 1, 0, TAU); g.fill(); g.stroke()
    // Moon
    const [mx, my] = P(M, G.moonR); const px = Math.round(G.moonD * s.k)
    paintMoon(moonC, px, E, Math.atan2(-(sy - my), sx - mx))
    g.drawImage(moonC, mx - G.moonD / 2, my - G.moonD / 2, G.moonD, G.moonD)
    G.hit = { moon: [mx, my, G.moonD * 0.75], sun: [sx, sy, G.sunD * 2.2], earth: [G.x, G.y, G.earthR * 1.15] }
    if (state.hint) for (const k of ['moon', 'sun', 'earth']) { const [x, y, r] = G.hit[k]; if (hover === k || state.hint === k) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r * (k === 'moon' ? 0.8 : k === 'sun' ? 0.95 : 1.02), 0, TAU); g.stroke() } }
    marks(g, u)
  }
  function marks (g) {
    const ink = state.ink || '#fff'
    G.spots = []
    // labels need elbow room: push neighbours apart
    const list = (state.marks || []).map(m => ({ ...m, a: m.lon })).sort((a, b) => a.a - b.a)
    const named = list.filter(m => G.names && (m.big || m.id === state.pick)); const gap = 14.5 / (G.R + 12) / D
    for (let k = 0; k < 60; k++) { let moved = false; for (let i = 0; i < named.length && named.length > 1; i++) { const a = named[i]; const b = named[(i + 1) % named.length]; const d = mod360(b.a - a.a); if (d < gap || d > 330) { const e = (gap - (d > 330 ? d - 360 : d)) / 2 + 0.01; a.a -= e; b.a += e; moved = true } } if (!moved) break }
    for (const m of list) {
      const on = m.id === state.pick || m.id === hover
      const [x, y] = P(m.lon, G.R - 1)
      g.fillStyle = on ? C.vermilion : m.big ? C.sun : 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x, y, on ? 6 : m.big ? 3.6 : 2, 0, TAU); g.fill()
      if (m.a !== m.lon || named.includes(m)) {
        const a = mod360(m.a); const th = ang(a); const left = Math.cos(th) < 0
        g.strokeStyle = ink; g.globalAlpha = 0.45; g.lineWidth = 1; g.beginPath(); g.moveTo(...P(m.lon, G.R + 3)); g.lineTo(...P(m.a, G.R + 10)); g.stroke(); g.globalAlpha = 1
        g.save(); g.translate(G.x, G.y); g.rotate(left ? th + Math.PI : th)
        text(g, m.label, (left ? -1 : 1) * (G.R + 13), 0, { size: on ? 14.5 : 12.5, weight: on ? 700 : 500, color: ink, align: left ? 'right' : 'left', base: 'middle', max: G.room - 14 })
        g.restore()
      }
      G.spots.push({ id: m.id, lon: m.a, x, y, named: named.includes(m) })
    }
  }

  // ---------- hands ----------
  let hover = null; let drag = null
  const angleAt = ([x, y]) => mod360(-Math.atan2(y - G.y, x - G.x) / D - 90)
  function what (p) {
    if (!G.hit) return null
    for (const k of ['moon', 'sun', 'earth']) { const [x, y, r] = G.hit[k]; if (Math.hypot(p[0] - x, p[1] - y) < Math.max(r, 24)) return k }
    const r = Math.hypot(p[0] - G.x, p[1] - G.y); const a = angleAt(p)
    if (r > G.R - 14) { let best = null; for (const m of G.spots || []) { if (r > G.R + 8 && !m.named) continue; const d = Math.abs(wrap180(a - (r > G.R + 8 ? m.lon : m.lon))) * D * G.R; if (d < 11 && (!best || d < best.d)) best = { d, id: m.id } } if (best) return best.id }
    return null
  }
  canvas.addEventListener('pointerdown', e => {
    const p = at(canvas, e); const k = what(p)
    if (!k) return
    if (!['moon', 'sun', 'earth'].includes(k)) { on.pick?.(k); return }
    e.preventDefault(); canvas.setPointerCapture(e.pointerId); drag = { k, a: angleAt(p) }; canvas.style.cursor = 'grabbing'; on.grab?.(k)
  })
  canvas.addEventListener('pointermove', e => {
    const p = at(canvas, e)
    if (!drag) { const k = what(p); if (k !== hover) { hover = k; canvas.style.cursor = !k ? '' : ['moon', 'sun', 'earth'].includes(k) ? 'grab' : 'pointer'; on.hover?.(k); s.redraw() } return }
    const a = angleAt(p); const d = wrap180(a - drag.a); drag.a = a
    on.turn?.(drag.k, d / { moon: 13.1764, sun: 0.98561, earth: 360.98565 }[drag.k])
  })
  const drop = () => { if (drag) { drag = null; canvas.style.cursor = ''; on.drop?.() } }
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop)
  canvas.addEventListener('touchstart', e => { const t = e.touches[0]; if (t && ['moon', 'sun', 'earth'].includes(what(at(canvas, t)))) e.preventDefault() }, { passive: false })
  canvas.addEventListener('pointerleave', () => { if (!drag && hover) { hover = null; on.hover?.(null); s.redraw() } })
  return { redraw: s.redraw, stage: s }
}
export { sunLon, moonGeocentric, SIGN_EN, NAKSHATRA }
