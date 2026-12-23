// The Moon, lit from any side. Surface: NASA's Lunar Reconnaissance Orbiter colour map, near side facing us.
import { stage } from './kit.js'
let tex = null; const waiting = new Set()
const img = new Image()
img.onload = () => {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0)
  tex = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }
  shapes.clear(); sprites.clear(); waiting.forEach(f => f())
}
img.src = new URL('../../img/moon.jpg', import.meta.url)
export const onMoon = f => { waiting.add(f); if (tex) f() }

// For a disc of a given size: each pixel's surface normal and colour, worked out once.
const shapes = new Map()
function shape (n) {
  let s = shapes.get(n)
  if (s) return s
  const N = new Float32Array(n * n * 3); const col = new Float32Array(n * n * 3); const a = new Uint8ClampedArray(n * n)
  const R = n / 2 - 0.5
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) / R; const y = (n / 2 - j - 0.5) / R; const r = Math.hypot(x, y); const k = j * n + i
    if (r > 1 + 1.2 / R) continue
    a[k] = Math.min(1, Math.max(0, (1 - r) * R + 0.5)) * 255
    const q = Math.min(r, 0.999); const sx = r ? x / r * q : 0; const sy = r ? y / r * q : 0; const z = Math.sqrt(1 - q * q)
    N.set([sx, sy, z], k * 3)
    if (tex) {
      const u = (Math.atan2(sx, z) / (2 * Math.PI) + 0.5) * tex.w; const v = (0.5 - Math.asin(sy) / Math.PI) * tex.h
      const p = (Math.min(tex.h - 1, v | 0) * tex.w + Math.min(tex.w - 1, u | 0)) * 4
      for (let c = 0; c < 3; c++) col[k * 3 + c] = Math.min(255, (tex.d[p + c] / 255) ** 0.95 * 330 * [1.02, 1, 0.94][c])
    } else col.fill(215, k * 3, k * 3 + 3)
  }
  s = { N, col, a, n }; shapes.set(n, s); return s
}
// elong: Moon minus Sun in degrees. toward: screen angle of the lit side (0 = right, anticlockwise).
export function paintMoon (canvas, size, elong, toward) {
  const s = shape(size)
  if (canvas.width !== size) canvas.width = canvas.height = size
  const g = canvas.getContext('2d'); const im = g.createImageData(size, size); const d = im.data
  const e = elong * Math.PI / 180; const lx = Math.abs(Math.sin(e)) * Math.cos(toward); const ly = Math.abs(Math.sin(e)) * Math.sin(toward); const lz = -Math.cos(e)
  const dark = [40, 47, 104]
  for (let k = 0, m = s.a.length; k < m; k++) {
    if (!s.a[k]) continue
    const q = k * 3; let l = (s.N[q] * lx + s.N[q + 1] * ly + s.N[q + 2] * lz) * 5
    l = l < 0 ? 0 : l > 1 ? 1 : l
    for (let c = 0; c < 3; c++) d[k * 4 + c] = dark[c] * (1 - l) + s.col[q + c] * l
    d[k * 4 + 3] = s.a[k]
  }
  g.putImageData(im, 0, 0); return canvas
}
// Cached Moon as it looks from the northern half of the world: waxing lit on the right.
const sprites = new Map()
export function moonSprite (elong, size) {
  size = Math.max(8, Math.round(size)); const e = Math.round(elong / 2) * 2 % 360; const key = size * 1000 + e
  let c = sprites.get(key)
  if (!c) { if (sprites.size > 900) sprites.clear(); c = paintMoon(document.createElement('canvas'), size, e, e <= 180 ? 0 : Math.PI); sprites.set(key, c) }
  return c
}
export { stage }
