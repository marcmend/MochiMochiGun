import {
  I,
  W,
  R,
  P,
  G,
  B,
  M,
  C,
  WHITE,
  S,
  H,
  NAVY,
  p,
  ln,
  box,
  c,
  at,
  twin,
  within,
  spark,
  sakura,
  series,
  label,
  JP,
  json,
  bounds,
  render,
  saveRaw
} from './core.mjs'
import { knot, tassel, bell } from './motifs.mjs'
import { cats } from './design.mjs'
export const wear = [
  ['hachimaki', 'Hachimaki', [0, -25], 0.917, 0],
  ['kitsune-mask', 'Masque kitsune', [-34, -31], 0.526, -18],
  ['bell', 'Clochette', [6, 45], 0.36, 0],
  ['sakura-flower', 'Fleur de cerisier', [-37, -26], 0.428, -16],
  ['festival-band', 'Bandeau de festival', [0, -25], 0.948, -4],
  ['sunglasses', 'Lunettes de soleil', [7, 0], 0.797, 1],
  ['straw-hat', 'Chapeau de paille', [0, -49], 1.22, -7],
  ['crown', 'Couronne', [3, -50], 0.633, 8]
].map(([id, name, offset, scale, angle]) => ({ id, name, offset, scale, angle }))
export function headwear(id) {
  let s = ''
  if (id === 'hachimaki') {
    let d = 'M9 55Q68 46 118 53L121 76Q72 69 8 81Z'
    s =
      p('M18 65L9 98L29 90L38 64Z', R, 5) +
      p(d, W, 5) +
      within(d, p('M-3 72Q46 61 136 65V0H-6Z', WHITE) + c(69, 62, 11, R)) +
      ln(d, 5) +
      ln('M18 63L45 60M93 60L109 60', 2.4, '#CBB8CA')
  }
  if (id === 'kitsune-mask') {
    const d = 'M9 13Q18 7 44 31Q60 23 84 31Q110 7 119 13L115 54Q126 95 64 118Q2 97 13 54Z'
    s =
      p(d, S, 6) +
      within(
        d,
        twin(p('M16 19L42 42L24 45L32 51L18 60ZM13 74L38 80L16 83ZM15 90L47 91L41 95L17 102Z', R), 64) +
          p('M56 19L64 32L72 19L64 51Z', R) +
          p('M48 33L60 42L52 50Z M80 33L68 42L76 50Z', G) +
          twin(
            p('M23 56Q38 50 54 68Q30 76 23 56Z', I) + p('M28 56L48 67Q34 70 28 56Z', G) + ln('M35 46L49 51', 3.3, R),
            64
          ) +
          p('M57 81L64 88L71 81Z', R, 3.8) +
          twin(ln('M64 88Q58 98 47 93', 3.4), 64) +
          ln('M58 106L64 110L70 106', 4, R)
      ) +
      ln(d, 6)
  }
  if (id === 'bell') {
    s = at(
      knot(64, 27, 0.91, R, 6) +
        ln('M63 26V58', 10) +
        ln('M63 26V59', 4, G) +
        bell(64, 79, 1.56, 4.7) +
        spark(34, 52, 15, S, 2.4),
      0,
      1
    )
  }
  if (id === 'sakura-flower') {
    s = at(
      p('M47 64Q78 15 114 11Q130 53 73 73Q102 62 118 72Q91 127 48 90Z', M, 5) +
        ln('M70 60L105 29M76 90L102 80', 3, I) +
        tassel(44, 94, 0.54, G, 7, 5) +
        sakura(53, 53, 49, P, 4.3, I, G, -6) +
        spark(79, 24, 13, WHITE, 2),
      1,
      -1,
      0.958
    )
  }
  if (id === 'festival-band') {
    s = ln('M14 68Q50 56 113 69', 22) + ln('M14 68Q50 56 113 69', 13, S)
    s += series(8, (i) =>
      at(p('M-8 -7L1 -8L9 7L-1 7Z', i % 2 ? R : B), 16 + 13.5 * i, 62 + 0.0025 * (i * 13.5 - 48) ** 2)
    )
    s += at(knot(0, 0, 0.37, R, 8) + twin(tassel(-6, 8, 0.35, G, 7, 22)), 29, 64)
    s += at(box(-15, -16, 30, 32, 3, S, 3) + label('祭', 0, 0, 24, R, JP, { stroke: 0.6, line: R }), 69, 62, 1, 1)
  }
  if (id === 'sunglasses') {
    let d = 'M9 44Q30 39 56 46Q61 63 48 77Q35 89 19 75Q7 64 9 44Z'
    s =
      twin(
        p(d, NAVY, 6) +
          within(
            d,
            p('M10 58L21 48H49L14 76ZM40 77L60 52L50 74Z', '#465795') +
              ln('M19 54L29 51M22 65L41 51', 3.5, '#9ADFFF')
          ),
        64
      ) +
      ln('M54 52Q64 48 73 52', 7) +
      ln('M8 48H19M108 48H120', 6) +
      spark(99, 47, 12, WHITE, 2.4)
  }
  if (id === 'straw-hat') {
    let d = 'M24 64C24 7 98 2 105 63Z'
    s =
      p(d, G, 5) +
      within(
        d,
        p('M7 56L120 32V65H0Z', '#DB913D') +
          series(8, (i) => ln('M' + (21 + i * 12) + ' 63l-8 -41', 2.4, '#B8693C')) +
          p('M14 43Q64 53 110 43L112 62H13Z', R, 3)
      )
    s +=
      p('M26 61Q65 67 103 61Q134 70 113 83Q64 102 14 83Q-7 73 26 61Z', G, 5) +
      ln('M18 75Q60 92 110 75', 3, '#AF5635') +
      ln('M39 36Q49 22 65 23', 3.3, S) +
      sakura(92, 56, 12, P, 1.8)
  }
  if (id === 'crown') {
    let d = 'M13 33L41 57L64 16L84 56L115 31L105 93H23Z'
    s =
      p(d, G, 6) +
      within(d, p('M13 35L65 105H29ZM65 31V91H75L73 46Z', H) + p('M107 67Q64 94 18 68L16 97L110 113Z', '#CE762E')) +
      ln(d, 5) +
      box(21, 83, 86, 19, 6, H, 5) +
      twin(c(14, 32, 9, P, 4), 64) +
      c(64, 16, 10, R, 5) +
      p('M64 52L75 65L64 78L53 65Z', R, 4) +
      twin(c(38, 93, 4, C, 2), 64) +
      spark(93, 56, 13, S, 2)
  }
  if (!s) throw Error(id)
  return s
}
export function attach(d, item) {
  let { id, offset, scale, angle } = item
  let [x, y] = offset
  if (id === 'crown' && d.idx === 5) {
    scale = 0.714
    y = -53
  }
  if (id === 'sunglasses' && d.idx === 4) scale = 0.893
  if (id === 'sunglasses' && d.idx === 2) scale = 0.815
  if (id === 'festival-band' && d.idx === 0) y = -27
  if (id === 'straw-hat' && d.idx === 5) y = -61
  if (id === 'bell' && d.idx === 4) y = 50
  return { offset: [x, y], scale, angle }
}
export function applyHeadwear(d, item, frame) {
  const { offset, scale, angle } = attach(d, item)
  let s = at(at(headwear(item.id), -64, -64), ...offset, scale, angle)
  return at(s, ...frame.head, frame.scale, frame.tilt)
}
export async function makeWear() {
  const root = 'cats/accessories/',
    byId = {}
  for (let item of wear) {
    let r = await render(128, 128, headwear(item.id), { source: 'accessories/' + item.id, crisp: false })
    let [x, y, w, h] = bounds(r)
    if (!x || !y || x + w === 128 || y + h === 128) console.log('Accessoire à vérifier', item.id, [x, y, w, h])
    await saveRaw(root + item.id + '.png', r)
    byId[item.id] = {
      file: item.id + '.png',
      name: item.name,
      attach: 'head',
      anchor: [64, 64],
      cats: Object.fromEntries(cats.map((d) => [d.id, attach(d, item)]))
    }
  }
  json(root + 'accessories.json', byId)
}
