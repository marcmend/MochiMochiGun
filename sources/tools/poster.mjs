import path from 'node:path'
import {
  I,
  S,
  G,
  R,
  P,
  H,
  WHITE,
  JP,
  TITLE,
  SRC,
  at,
  op,
  rect,
  e,
  c,
  p,
  wave,
  ln,
  pad,
  series,
  twin,
  sakura,
  petal,
  spark,
  rays,
  render,
  bounds,
  save,
  seed,
  preview,
  sticker,
  label,
  max
} from '../art/core.mjs'
import { shrineSky, shrineFar, shrineMid } from '../art/shrine.mjs'
import { marque, petals } from '../art/branding.mjs'
import { throne } from '../art/moshi.mjs'
import { fullArt } from '../art/actors.mjs'
import { cats } from '../art/design.mjs'
import { brush } from '../art/common.mjs'
import { hanging } from '../art/ui/ui.mjs'

const file = path.join(SRC, 'previews', 'tournoi')
const whiteEdge = (s, n) =>
  s
    .replace(/(stroke|fill)="#[a-fA-F0-9]+"/g, '$1="' + S + '"')
    .replace(
      /stroke-width="([0-9.]+)"/g,
      (_, v) => 'stroke-width="' + (Number(v) < 2.2 ? Number(v) : Number(v) + n) + '"'
    )
async function fighter(j, cx, ground, size) {
  let s = fullArt(cats[j])
  const [x, y, w, h] = bounds(await render(1200, 1200, at(s, 600, 925, 4)))
  const k = (size * 4) / max(w, h),
    mirror = cx > 840 ? -1 : 1
  let dx = (x + w * 0.5 - 600) / 4,
    dy = (y + h - 925) / 4
  const xx = cx - dx * k * mirror,
    yy = ground - dy * k
  return e(cx, ground + 3, (w * k) / 10, 15, '#18112D88') + at(whiteEdge(s, 3.8) + s, xx, yy, k * mirror, 0, k)
}
function deck(y, h, planks, vermillion) {
  const dark = vermillion ? '#73213C' : '#382046',
    light = vermillion ? '#BC3546' : '#56345F'
  let s = rect(0, y, 1680, h, dark) + p('M0 ' + y + 'h1680v' + h * 0.42 + 'H0Z', light)
  s += series(planks + 1, (i) =>
    ln('M' + (i * 1680) / planks + ' ' + y + 'l' + (i / planks - 0.5) * 122 + ' ' + h, 6, I)
  )
  s += ln('M0 ' + (y + 5) + 'h1680M0 ' + (y + h - 6) + 'h1680', 8, I)
  s += ln('M0 ' + (y + 13) + 'h1680M0 ' + (y + h - 17) + 'h1680', 4, vermillion ? '#FF905A' : '#AE6176')
  return s
}
async function poster() {
  let s = rect(0, 0, 1680, 1050, I) + shrineSky() + shrineFar() + shrineMid()
  s += op(rect(0, 0, 1680, 720, '#70112F'), 0.13)
  s += op(rays(840, 490, 1650, 1260, 50, H, 45, 0.05, 0.32, 1.9), 0.43)
  s +=
    c(840, 377, 328, '#FF945F') + c(840, 377, 315, G) + c(840, 377, 301, '#FFF1C3') + c(840, 377, 294, 'none', 5, G)
  s +=
    petals(57) +
    hanging(76, 127, 1.44, '猫') +
    hanging(219, 61, 0.96, '桜', R) +
    hanging(1604, 127, 1.44, '猫') +
    hanging(1461, 61, 0.96, '桜', R)
  s += deck(564, 89, 12, true) + rect(0, 653, 1680, 397, '#342349') + wave(-34, 705, 72, '#654067', 14, 7, 5)
  s += rect(0, 661, 1680, 9, '#BA7449') + twin(pad(58, 699, 18, G), 840)
  for (let [j, x, y, w] of [
    [5, 161, 620, 291],
    [1, 460, 594, 291],
    [3, 1210, 594, 283],
    [7, 1518, 620, 289]
  ])
    s += await fighter(j, x, y, w)
  s += deck(885, 117, 14, false) + rect(0, 1002, 1680, 48, I) + ln('M0 1013H1680', 4, G)
  s += wave(-97, 1062, 42, '#665166', 22, 2, 3.4)
  let m = throne()
  s += at(whiteEdge(m, 11) + m, 577, 277, 0.526)
  for (let [j, x, y, w] of [
    [6, 166, 952, 287],
    [2, 1497, 944, 327],
    [0, 486, 934, 330],
    [4, 1181, 940, 331]
  ])
    s += await fighter(j, x, y, w)
  s += at(marque(true), 529, 1, 0.61)
  s += at(
    brush(-202, -76, 404, 149, I) +
      sticker('モシの大会', 0, -27, 95, S, JP, 346, 5, I, G) +
      brush(-167, 29, 334, 57, R) +
      label('Le tournoi de Moshi', 0, 57, 24, S, TITLE, { max: 294 }),
    840,
    879,
    1,
    -3
  )
  s += twin(
    spark(547, 240, 29, H, 3) +
      spark(627, 181, 18, WHITE) +
      spark(625, 775, 19, H, 2) +
      spark(286, 642, 26, S, 3) +
      spark(93, 326, 14, H, 1.6) +
      spark(508, 667, 12, H, 1.6),
    840
  )
  const r = seed(6789)
  s += series(19, (i) => petal(r() * 1680, 997 + 61 * r(), 13 + r() * 18, i % 2 ? P : S, r() * 170, 1.8))
  s += twin(
    sakura(18, 1034, 60, P, 4, I, G, 19) +
      petal(148, 967, 30, P, -27, 2) +
      petal(18, 703, 22, S, 24, 1.7) +
      petal(381, 234, 28, S, -21, 2) +
      petal(557, 690, 13, P, 54, 1.5),
    840
  )
  await save(file, 3360, 2100, s, { vb: [0, 0, 1680, 1050], crisp: false, source: 'tournoi' })
  await preview(file + '.png', 1190, 'poster')
}
await poster()
