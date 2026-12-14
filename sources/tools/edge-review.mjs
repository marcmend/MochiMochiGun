import { pngRead, get, bounds, blank, place, SRC, json } from '../art/core.mjs'
import path from 'node:path'
const entries = get('manifest.json').assets
let result = {}
for (let item of entries) {
  const k = item.path
  if (
    !k.endsWith('.png') ||
    k.startsWith('mockups/') ||
    /\/(fur|details|bg_|bg-|sky|terrain|thumb|crater|water|art_hissatsu|speed-lines|hissatsu-flash|vignette-slowmo)/.test(
      k
    )
  )
    continue
  let img = await pngRead(k)
  const check = (data, key = null) => {
    let w = data.w,
      h = data.h
    let [x, y, a, b] = bounds(data)
    if (x > 0 && y > 0 && x + a < w && y + b < h) return
    let near = (len, o, s) => {
      let n = 0
      for (let i = 0; i < len; i++) if (data.data[(o + s * i) * 4 + 3] > 16) n++
      return n
    }
    let l = near(h, 0, w),
      r = near(h, w - 1, w),
      t = near(w, 0, 1),
      bottom = near(w, w * (h - 1), 1)
    if (!l && !r && !t && !bottom) return
    ;(result[k] ??= []).push({ key, frame: [w, h], left: l, top: t, right: r, bottom })
  }
  if (item.type === 'atlas') {
    for (let [key, f] of Object.entries(get(item.json).frames)) {
      let q = f.spriteSourceSize,
        { x, y, w, h } = f.frame
      let single = blank(f.sourceSize.w, f.sourceSize.h)
      place(single, img, q.x, q.y, [x, y, w, h])
      check(single, key)
    }
  } else check(img)
}
for (let [f, keys] of Object.entries(result)) {
  let a = keys[0]
  console.log(
    f,
    keys.length,
    ...[a.left, a.top, a.right, a.bottom],
    keys.length > 1 ? [...new Set(keys.map((k) => k.key.replace(/_\d+$/, '')))].join('/') : a.key || ''
  )
}
json(path.join(SRC, 'reports', 'edge-inspection.json'), result)
