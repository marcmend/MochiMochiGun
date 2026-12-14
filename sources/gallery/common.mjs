export const D = window.MOSHI,
  $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
export const stage = $('#stage'),
  base = '../assets/',
  path = (s) => (window.MOSHI_URL ? window.MOSHI_URL(s) : s.startsWith('@') ? 'gallery/' + s.slice(1) : base + s)
export const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const img = (s, cl = '', alt = '') =>
  `<img src="${path(s)}" class="${cl}" alt="${esc(alt)}" draggable="false">`
export const ico = (s) => img('ui/icons/' + s + '.png', 'ico')
export const link = (p, t = 'Ouvrir', cl = 'btn small', dl = false) =>
  `<a class="${cl}" ${dl ? 'download="' + esc(p.split('/').pop()) + '"' : 'target="_blank" rel="noopener"'} href="${path(p)}">${t}</a>`
export const select = (id, txt, options, v) =>
  `<label class="field">${txt}<select id="${id}">${options.map(([k, label]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>`
export const check = (id, txt, on = false) =>
  `<label class="switch"><input id="${id}" type="checkbox" ${on ? 'checked' : ''}>${txt}</label>`
export const tabs = (id, opts, v) =>
  `<div class="pills" id="${id}">${opts.map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === v}" class="${v === k ? 'on' : ''}">${t}</button>`).join('')}</div>`
export const title = (head, tag = '', side = '') =>
  `<div class="heading"><div class="lead"><h1>${head}</h1>${tag ? `<span class="tag">${tag}</span>` : ''}</div>${side}</div>`
export const slug = (s) => s.split('-').join(' '),
  num = (i) => String(i).padStart(2, '0')
export const mapOpts = (a, l) => a.map((k, i) => [k, l?.[i] || slug(k)])
export const options = (d) => Object.entries(d)
export const fileSize = (b) =>
  b > 999999 ? (b / 1e6).toFixed(2).replace('.', ',') + ' Mo' : b > 999 ? Math.round(b / 1000) + ' ko' : b + ' o'
export const metadata = (k) => D.files.find((f) => f.path === k)
export const toUV = (x, y, w, h) => [x / w, y / h]
export const cap = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
export const tx = (e, val) => {
  if (e && e.textContent !== String(val)) e.textContent = val
}
export const change = (id, fn) => {
  $('#' + id).onchange = (e) => fn(e.target.type === 'checkbox' ? e.target.checked : e.target.value)
}
export function choose(id, fn) {
  for (let b of $$('#' + id + ' button'))
    b.onclick = () => {
      for (let a of $$('#' + id + ' button')) {
        a.classList.toggle('on', a === b)
        a.setAttribute('aria-pressed', String(a === b))
      }
      fn(b.dataset.k)
    }
}
export const by = (e, sel, fn) => {
  e.onclick = (event) => {
    let b = event.target.closest(sel)
    if (b && e.contains(b)) fn(b)
  }
}
let flashTimer
export function flash(t) {
  const b = $('#flash')
  b.textContent = t
  b.hidden = false
  clearTimeout(flashTimer)
  flashTimer = setTimeout(() => (b.hidden = true), 5700)
}
let clean = [],
  serial = 0
export function clear() {
  serial++
  for (let fn of clean) fn()
  clean = []
}
export const dispose = (f) => clean.push(f)
export const alive = () => {
  const v = serial
  return () => serial === v
}
export function ticker(fn, fps = 30) {
  let handle,
    tLast = -1000,
    t0 = performance.now(),
    paused = false
  function tick(t) {
    if (t - tLast >= 996 / fps) {
      if (!paused) fn((t - t0) / 1000, (t - tLast) / 1000)
      tLast = t
    }
    handle = requestAnimationFrame(tick)
  }
  handle = requestAnimationFrame(tick)
  dispose(() => cancelAnimationFrame(handle))
  return {
    reset() {
      t0 = performance.now()
    },
    setPaused(v) {
      paused = v
    }
  }
}
const loaded = new Map(),
  scripts = new Map()
export function script(file) {
  if (window.MOSHI_URL) return Promise.resolve()
  if (!scripts.has(file))
    scripts.set(
      file,
      new Promise((ok, no) => {
        const t = document.createElement('script')
        t.src = 'gallery/' + file
        t.onload = ok
        t.onerror = () => no(Error('Script manquant · ' + file))
        document.head.append(t)
      })
    )
  return scripts.get(file)
}
export function pic(file) {
  if (loaded.has(file)) return loaded.get(file)
  const value = new Promise((ok, no) => {
    const el = new Image()
    el.onload = () => ok(el)
    el.onerror = () => no(Error('Lecture impossible · ' + file))
    el.src = window.COLORS?.[file] || path(file)
  })
  loaded.set(file, value)
  if (loaded.size > 40) loaded.delete(loaded.keys().next().value)
  return value
}
export const images = (paths) =>
  Promise.all(paths.filter(Boolean).map(async (p) => [p, await pic(p)])).then(Object.fromEntries)
export const tmp = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h })
export function sprite(c, image, frame, x = 0, y = 0, k = 1) {
  const [sx, sy, sw, sh, ox, oy] = frame
  c.drawImage(image, sx, sy, sw, sh, x + ox * k, y + oy * k, sw * k, sh * k)
}
export function pageOf(set, key) {
  const file = D.sets[set].pages.find((f) => D.sheets[f][key])
  return [file, D.sheets[file][key]]
}
export const nth = (t, a) => a.frames[Math.floor(t * a.fps) % a.frames.length]
export function seq(c, bank, id, key, x = 0, y = 0, k = 1) {
  let [p, r] = pageOf(id, key)
  sprite(c, bank[p], r, x, y, k)
}
export function canvasText(c, t, x, y, size, color = '#FFF9E8', font = 'Dela Gothic One', stroke = 0) {
  c.font = `${size}px "${font}", sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = '#1B1B2F'
    c.strokeText(t, x, y)
  }
  c.fillStyle = color
  c.fillText(t, x, y)
}
export function cross(c, x, y, fill = '#3EE6FF', r = 3) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = fill
  c.strokeStyle = '#1B1B2F'
  c.lineWidth = 1.6
  c.fill()
  c.stroke()
  c.beginPath()
  c.moveTo(x - r - 4, y)
  c.lineTo(x + r + 4, y)
  c.moveTo(x, y - r - 4)
  c.lineTo(x, y + r + 4)
  c.lineWidth = 1.2
  c.stroke()
}
export function ground(c, y = 528) {
  c.save()
  c.fillStyle = '#1B1B2F2d'
  c.beginPath()
  c.ellipse(c.canvas.width / 2, y, 151, 19, 0, 0, Math.PI * 2)
  c.fill()
  c.restore()
}
export function tint(image, code, table = null) {
  const [r, g, b] = code
      .slice(1)
      .match(/../g)
      .map((s) => parseInt(s, 16)),
    canvas = tmp(image.width, image.height)
  let c = canvas.getContext('2d', { willReadFrequently: true })
  c.drawImage(image, 0, 0)
  let im = c.getImageData(0, 0, image.width, image.height),
    d = im.data
  for (let i = 0; i < d.length; i += 4) {
    const v = d[i]
    if (!d[i + 3] || v !== d[i + 1] || v !== d[i + 2] || (!table && v === 255)) continue
    let col = table?.[v]
    if (col) {
      let hex = parseInt(col.substring(1), 16)
      d[i] = hex >> 16
      d[i + 1] = (hex >> 8) & 255
      d[i + 2] = hex & 255
    } else {
      d[i] = (v * r) / 255
      d[i + 1] = (v * g) / 255
      d[i + 2] = (v * b) / 255
    }
  }
  c.putImageData(im, 0, 0)
  return canvas
}
export const compass = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function playToggle(id, state) {
  const el = $('#' + id)
  const update = () => {
    el.innerHTML = ico(state.paused ? 'play' : 'pause') + (state.paused ? 'Lire' : 'Pause')
  }
  el.onclick = () => {
    state.paused = !state.paused
    update()
  }
  update()
}
export const chevron = (dir, label) =>
  `<button id="${dir}" class="btn icon" aria-label="${label}">${ico('move-' + dir)}</button>`
export const stepper = (back = 'Image précédente', next = 'Image suivante') =>
  `<div class="flex">${chevron('left', back)}${chevron('right', next)}</div>`
export function steps(fn) {
  $('#left').onclick = () => fn(-1)
  $('#right').onclick = () => fn(1)
  const key = (e) => {
    if (e.target.matches('input,select,textarea') || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      fn(e.key === 'ArrowRight' ? 1 : -1)
    }
  }
  document.addEventListener('keydown', key)
  dispose(() => document.removeEventListener('keydown', key))
}
export function clock(playing) {
  let last = performance.now(),
    total = 0
  return {
    get() {
      const now = performance.now()
      if (!playing.paused) total += Math.min(0.11, (now - last) / 1000)
      last = now
      return total
    },
    set(t) {
      total = t
      last = performance.now()
    }
  }
}
export const updatePath = (p) => {
  if (location.hash !== '#' + p) location.hash = p
}
