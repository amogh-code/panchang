// Small shared pieces: canvas stages, colours, dragging, easing.
export const C = { night: '#141A47', deep: '#0F1440', belt: '#1D2560', turmeric: '#F7B718', sun: '#FFC629', vermilion: '#E5432D', saffron: '#F58A1F', plum: '#4B2468', sky: '#9AD3EC', white: '#FFFFFF', ink: '#161B4B' }
export const TAU = Math.PI * 2
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const ease = t => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches
export const FONT = '"Anek Latin", system-ui, sans-serif'
export const FACE = '"Rozha One", Georgia, serif'
export const $ = (s, el = document) => el.querySelector(s)
export function el (tag, props = {}, ...kids) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) k in e && k !== 'list' ? (e[k] = v) : e.setAttribute(k, v)
  e.append(...kids); return e
}

// A canvas that redraws only when asked, and only while on screen.
export function stage (canvas, draw) {
  const ctx = canvas.getContext('2d')
  const s = { canvas, ctx, w: 0, h: 0, seen: false, dirty: true, redraw () { s.dirty = true; if (s.seen && !s.raf) s.raf = requestAnimationFrame(tick) } }
  function tick (t) {
    s.raf = 0
    if (!s.dirty || !s.w) return
    s.dirty = false
    ctx.setTransform(s.k, 0, 0, s.k, 0, 0)
    ctx.clearRect(0, 0, s.w, s.h)
    if (draw(ctx, s.w, s.h, t)) s.redraw()
  }
  new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    s.k = Math.min(devicePixelRatio || 1, 2); s.w = r.width; s.h = r.height
    canvas.width = Math.round(r.width * s.k); canvas.height = Math.round(r.height * s.k)
    s.dirty = true
    if (s.seen) { cancelAnimationFrame(s.raf); tick(performance.now()) }
  }).observe(canvas)
  new IntersectionObserver(e => { s.seen = e[e.length - 1].isIntersecting; if (s.seen) s.redraw(); s.onseen?.(s.seen) }, { rootMargin: '80px' }).observe(canvas)
  document.fonts?.ready.then(() => s.redraw())
  return s
}
export const at = (canvas, e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }

// Run a value over time. Returns a stop function.
export function animate (ms, step, done) {
  if (still) ms = 1
  let raf; const t0 = performance.now()
  const f = t => { const p = clamp((t - t0) / ms, 0, 1); step(p); if (p < 1) raf = requestAnimationFrame(f); else done?.() }
  raf = requestAnimationFrame(f)
  return () => cancelAnimationFrame(raf)
}

// ---------- the colour of the sky ----------
// One flat colour for each height of the Sun, morning and evening apart. Festival windows are these colours.
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const AM = [[-19, '#141A47'], [-13, '#2C2A73'], [-8, '#5B4699'], [-3, '#C56A97'], [0, '#F08C5F'], [5, '#F8BE77'], [14, '#C3DFE6'], [30, '#8CCBE9'], [55, '#63B4E3']].map(([a, c]) => [a, hex(c)])
const PM = [[-19, '#141A47'], [-14, '#2B2163'], [-9, '#5A2C7C'], [-4, '#A83B70'], [0, '#E8593A'], [6, '#F7A541'], [15, '#F3D79A'], [30, '#8CCBE9'], [55, '#63B4E3']].map(([a, c]) => [a, hex(c)])
export function skyRGB (alt, morning) {
  const s = morning ? AM : PM
  if (alt <= s[0][0]) return s[0][1]
  for (let i = 1; i < s.length; i++) if (alt < s[i][0]) { const t = (alt - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return s[i][1].map((c, j) => Math.round(lerp(s[i - 1][1][j], c, t))) }
  return s[s.length - 1][1]
}
export const css = c => `rgb(${c[0]} ${c[1]} ${c[2]})`
const lum = c => { const f = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2] }
export const inkFor = c => { const l = lum(c); return 1.05 / (l + 0.05) > (l + 0.05) / (lum(hex(C.ink)) + 0.05) ? '#FFFFFF' : C.ink }

export function round (g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)) }
export function text (g, s, x, y, { size = 14, weight = 500, face = FONT, color = '#fff', align = 'left', base = 'alphabetic', max } = {}) {
  g.font = `${weight} ${size}px ${face}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y, max)
}
