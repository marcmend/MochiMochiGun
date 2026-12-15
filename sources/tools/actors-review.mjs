import { cats, anims } from '../art/design.mjs'
import { fullArt } from '../art/actors.mjs'
import { actorFrame as sprite } from '../art/characters.mjs'
import { render, save, at, bounds, rect, ln, label, TITLE, I, B, mix, WHITE } from '../art/core.mjs'
import path from 'node:path'
let s = ''
for (let d of cats) {
  let { idx: j } = d,
    b = fullArt(d)
  s += at(
    rect(0, 0, 270, 265, mix(d.accent, WHITE, 0.76)) + at(b, 144, 210, 1.04) + label(d.name, 134, 239, 23, I, TITLE),
    (j % 4) * 270,
    Math.floor(j / 4) * 265
  )
}
await save('../.cache/art/actors', 1350, 662, s, { vb: [0, 0, 1080, 530], crisp: false })
s = ''
for (let j of [0, 1, 2, 3]) {
  let x = 0
  for (let a of anims) {
    let spr = sprite(cats[j], a.id, Math.floor(a.count * 0.46))
    s += at(
      rect(0, 0, 256, 256, (x + j) % 2 ? '#FCE0CF' : '#AFD3F9') + spr.art + ln('M0 224H256', 1, B),
      x * 256,
      j * 256
    )
    x++
  }
}
await save('../.cache/art/movement', anims.length * 118, 472, s, {
  vb: [0, 0, anims.length * 256, 1024],
  crisp: false
})
if (process.argv.includes('--full'))
  for (let d of cats) {
    let bad = {},
      out = []
    for (let a of anims)
      for (let i = 0; i < a.count; i++) {
        let { art } = sprite(d, a.id, i),
          raw = await render(336, 336, at(art, 40, 40), { crisp: true }),
          [x, y, w, h] = bounds(raw)
        x -= 40
        y -= 40
        if (x <= 1 || y <= 1 || x + w >= 255 || y + h >= 255) (bad[a.id] ??= []).push([i, x, y, x + w, y + h])
        if (y + h !== 224 && !['knockback', 'respawn', 'fall', 'jump-air'].includes(a.id)) out.push([a.id, i, y + h])
      }
    console.log(d.id, bad, 'pieds', out)
  }
