import { blank, place, bounds, ceil, min, max, saveRaw, json, render, nm } from './core.mjs'
import path from 'node:path'
// MaxRects sans rotation. Les couches de personnalisation partagent le même plan de coupe.
function freeRects(rects, a) {
  const { x: X, y: Y, w: W, h: H } = a
  let todo = []
  for (const b of rects) {
    let { x, y, w, h } = b
    if (x >= X + W || X >= x + w || Y >= y + h || y >= Y + H) {
      todo.push(b)
      continue
    }
    if (x < X) todo.push({ x, y, w: X - x, h })
    if (y < Y) todo.push({ x, y, w, h: Y - y })
    if (x + w > X + W) todo.push({ x: X + W, y, w: x + w - X - W, h })
    if (y + h > Y + H) todo.push({ x, y: Y + H, w, h: y + h - Y - H })
  }
  return todo.filter(
    (b, i) =>
      !todo.some(
        (other, j) =>
          i !== j &&
          other.x <= b.x &&
          other.y <= b.y &&
          other.x + other.w >= b.x + b.w &&
          other.y + other.h >= b.y + b.h &&
          (j < i || other.w * other.h > b.w * b.h)
      )
  )
}
export function pack(
  frames,
  { maxWidth = 2048, maxHeight = 2048, pad = 1, trim = true, rows = false, one = false, append = null } = {}
) {
  let list = frames.map(({ name, raw, cut }) => {
    const [x, y, w, h] = cut || (trim ? bounds(raw) : [0, 0, raw.w, raw.h]) || []
    if (!w) throw Error('Cellule vide ' + name)
    if (w + 2 * pad > maxWidth || h + 2 * pad > maxHeight) throw Error('Cellule trop grande ' + name)
    return { name, src: { x, y, w, h }, w: w + 2 * pad, h: h + 2 * pad, sw: raw.w, sh: raw.h }
  })
  if (!rows) list.sort((a, b) => max(b.h, b.w) - max(a.h, a.w) || b.w * b.h - a.w * a.h)
  // Trier les ajouts séparément pour conserver les rectangles déjà publiés.
  if (append) list.sort((a, b) => Number(append(a.name)) - Number(append(b.name)))
  let pages = []
  for (const item of list) {
    let best = null,
      { w, h } = item
    for (const page of pages)
      for (let f of page.free) {
        if (w > f.w || h > f.h) continue
        let dx = f.w - w,
          dy = f.h - h,
          score = rows ? f.y * maxWidth + f.x : min(dx, dy) * 3000 + max(dx, dy)
        if (!best || score < best.score) best = { score, page, x: f.x, y: f.y }
      }
    if (!best) {
      let page = { free: [{ x: 0, y: 0, w: maxWidth, h: maxHeight }], frames: {}, w: 0, h: 0 }
      pages.push(page)
      best = { page, x: 0, y: 0 }
    }
    let { x, y, page } = best
    page.free = freeRects(page.free, { x, y, w, h })
    page.w = max(page.w, x + w)
    page.h = max(page.h, y + h)
    page.frames[item.name] = {
      frame: { x: x + pad, y: y + pad, w: w - pad * 2, h: h - pad * 2 },
      rotated: false,
      trimmed: item.sw !== item.src.w || item.sh !== item.src.h,
      spriteSourceSize: item.src,
      sourceSize: { w: item.sw, h: item.sh }
    }
  }
  if (one && pages.length > 1) throw Error('Atlas multiple interdit pour ' + frames[0].name)
  return pages.map(({ w, h, frames }) => ({ w: ceil(w / 4) * 4, h: ceil(h / 4) * 4, frames }))
}
export async function exportPages(base, frames, pages, { pivot, exact = false, animations = {} } = {}) {
  let paths = []
  if (new Set(frames.map((f) => f.name)).size !== frames.length) throw Error('Doublon ' + base)
  for (const [index, page] of pages.entries()) {
    let name = base + (index ? '-' + nm(index + 1) : ''),
      w = exact ? 2048 : page.w,
      h = exact ? 2048 : page.h
    let data = blank(w, h),
      hash = {}
    for (const { name: key, raw } of frames) {
      let rec = page.frames[key]
      if (!rec) continue
      let { x, y, w, h } = rec.spriteSourceSize
      place(data, raw, rec.frame.x, rec.frame.y, [x, y, w, h])
      hash[key] = pivot ? { ...rec, pivot } : rec
    }
    let meta = {
      app: 'Moshi Moshi Gun',
      version: '1.0',
      format: 'RGBA8888',
      image: path.basename(name) + '.png',
      size: { w, h },
      scale: '1'
    }
    await saveRaw(name + '.png', data)
    json(name + '.json', { frames: hash, meta })
    paths.push({ image: path.basename(name) + '.png', json: path.basename(name) + '.json', keys: Object.keys(hash) })
  }
  if (Object.keys(animations).length || paths.length > 1)
    json(base + '.animations.json', { pages: paths, animations })
  return paths
}
export async function atlas(base, frames, opts = {}) {
  return exportPages(base, frames, pack(frames, opts), opts)
}
export async function sequence(base, kind, n, w, h, draw, fps, loop = true, opts = {}) {
  let frames = []
  for (let i = 0; i < n; i++)
    frames.push({ name: kind + '_' + nm(i + 1), raw: await render(w, h, draw(i, i / n), opts) })
  let cols = opts.cols || min(n, Math.floor(2048 / w))
  return atlas(base, frames, {
    pad: 0,
    trim: false,
    rows: true,
    maxWidth: cols * w,
    one: true,
    animations: { [kind]: { frames: frames.map((f) => f.name), fps, loop } }
  })
}
