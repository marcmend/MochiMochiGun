import { save, CACHE } from '../art/core.mjs'
import { backdrop, vignette } from '../art/arenas.mjs'
for (let s of process.argv.slice(2)) {
  let i = Number(s),
    art = backdrop(i).join('')
  await save(CACHE + '/scenery-' + s, 1260, 540, art, { vb: [0, 0, 1680, 720], crisp: false })
  await save(CACHE + '/small-' + s, 640, 360, vignette(i), { vb: [0, 0, 1280, 720], crisp: false })
}
