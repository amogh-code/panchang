// One background worker, shared. ask(job, data, onPart) calls back for every message of that job.
let w; let n = 0; const open = new Map()
export function ask (job, data, f) {
  if (!w) { w = new Worker(new URL('../worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => open.get(e.data.key)?.(e.data) }
  const key = ++n; open.set(key, f); w.postMessage({ job, key, ...data })
}
