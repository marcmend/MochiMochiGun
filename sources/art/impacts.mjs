// Toutes les animations sont centrées sur le contact (0,0) dans un carré de 200 unités.
// Le détourage de l'atlas ne change jamais le point d'origine de l'effet.
import {
  I,
  P,
  G,
  C,
  F,
  WHITE,
  S,
  H,
  at,
  op,
  rot,
  c,
  e,
  sin,
  cos,
  PI,
  rad,
  series,
  pad,
  ln,
  p,
  spark,
  star,
  heart,
  burst,
  petal,
  sticker,
  TITLE
} from './core.mjs'
import { feather } from './toys.mjs'
import { yarn } from './motifs.mjs'
import { royalAnkh } from './melee.mjs'

const mint = '#37F7A3',
  emerald = '#146B64',
  pink = '#FF548F',
  purple = '#903BEE'
function ring(r, color, w) {
  return (
    c(0, 0, r, 'none', w + 3.5, I) + c(0, 0, r, 'none', w, color) + c(0, 0, r - 0.22 * w, 'none', 0.26 * w, WHITE)
  )
}
function spokes(n, sweep, r, draw) {
  return series(n, (j, t) => {
    let a = rad(t * 360 + sweep),
      dist = r * (j % 2 ? 0.83 : 1)
    return draw(dist * cos(a), dist * sin(a), j, (a * 180) / PI)
  })
}
function ping(x, y, r, color, deg = 0) {
  return spark(x, y, r, color, Math.min(3, 0.23 * r), I, deg) + spark(x, y, r * 0.54, WHITE, 0, I, deg)
}
function wool(i) {
  const k = [0.44, 0.95, 1.08, 0.94, 0.68, 0.47, 0.29][i]
  const r = [14, 29, 53, 66, 74, 80, 87][i]
  let s = i < 6 ? ring(r, [H, '#FF9625', F, H, G, '#FFDA76'][i], [6, 9, 13, 9, 6, 3][i]) : ''
  // Chute des nœuds, explosion de fibres et trois fils déroulés.
  if (i < 5)
    s += at(
      burst(0, 0, 66, 60, 14, '#FF792E', 4, I, 74 + i, 0.52) +
        burst(0, 0, 53, 48, 13, H, 0, I, 84, 0.58) +
        star(0, 0, 51, 14, 7, S, 0, I, 4 - i * 5),
      0,
      0,
      k,
      i * 13
    )
  if (i > 0 && i < 6)
    s += series(3, (j) =>
      rot(
        at(
          ln('M18 10C46 -12 48 24 72 5Q83 -5 75 -19', 7, I) +
            ln('M18 10C46 -12 48 24 72 5Q83 -5 75 -19', 3.3, '#FFB750'),
          0,
          0,
          0.49 + 0.13 * i
        ),
        j * 120 - 51 + i * 11
      )
    )
  s += spokes(9, i * 6 - 26, r, (x, y, j, a) => {
    let z = k * (j % 2 ? 0.8 : 1)
    return j % 3 === 0
      ? yarn(x, y + 3 * (i - 2), 14 * z, '#F4582C', H, 2.4 * z, a + 22 * i)
      : at(
          p('M-16 0L-3 -5L-4 -9L10 -4L8 0L14 -1Q10 10 -16 0Z', j % 3 === 1 ? S : '#FFAB56', 3.3),
          x,
          y,
          z,
          a + i * 8
        )
  })
  if (i < 3) s += spark(0, 0, [35, 29, 17][i], WHITE)
  return op(s, [1, 1, 1, 0.97, 0.9, 0.72, 0.53][i])
}
function ice(i) {
  const r = [0.68, 1, 0.91, 0.62, 0.34, 0.15, 0.07][i]
  const path =
    'M-91 -5L-32 -17L-41 -52L-11 -29L6 -85L17 -28L59 -52L34 -10L91 3L33 13L44 46L12 25L-5 91L-16 22L-61 47L-34 11Z'
  let s = i === 0 || i === 1 ? ring(33 + 23 * i, '#8EE9FF', 6) : ''
  if (i < 5)
    s += at(
      p(path, '#2DA3FF', 3.8) +
        at(p(path, '#8BF6FF'), 0, 0, 0.78, 3) +
        at(p(path, WHITE), 0, 0, 0.61, -3) +
        spark(0, 0, 41, WHITE),
      0,
      0,
      r,
      -14 + i * 4
    )
  if (i > 0)
    s += spokes(9, -9 + i * 2, 36 + 8 * i, (x, y, j, ang) => {
      let z = (j % 3 ? 0.8 : 1.04) * [0, 0.62, 1, 0.93, 0.8, 0.42, 0.24][i]
      return j % 3 === 2
        ? ping(x, y, z * 15, C, 9)
        : at(p('M-22 0L3 -6L13 0L5 6Z', C, 2.4) + p('M-16 0L4 -4L8 0Z', S), x, y, z, ang)
    })
  return op(s, i < 4 ? 1 : [0.87, 0.7, 0.5][i - 4])
}
function gust(i) {
  // Trois souffles qui s'écartent, puis les bouts de l'éventail se déchirent au vent.
  let s = ''
  for (let j of [-1, 0, 1]) {
    let z = i - (j === 0 ? 0 : 1)
    if (z < 0 || z >= 6) continue
    let size = [0.47, 0.84, 1, 0.95, 0.77, 0.45][z]
    let arc = 'M-81 9Q-19 -13 28 -9C74 -9 63 18 42 13Q75 29 82 -1C86 -28 0 -41 -81 9Z'
    s += rot(
      at(
        p(arc, j ? mint : '#A5FFE0', 3.3, emerald) +
          p('M-46 -1Q39 -31 67 -8Q44 -21 -46 -1Z', WHITE) +
          ln('M-51 9L11 -3', 3.2, WHITE),
        [0, -4, 1, 11, 26, 52][z],
        j * 3,
        size,
        j * 5,
        [0.66, 0.94, 1, 0.75, 0.49, 0.25][z]
      ),
      j * 25
    )
  }
  if (i < 3) s += ping(-9, 0, [33, 22, 10][i], S, 14)
  if (i > 1)
    s += series(7, (j, t) =>
      at(
        p('M-9 0Q-3 -10 12 -3Q2 7 -9 0Z', j % 2 ? '#F0FFBA' : mint, 2, emerald),
        -73 + 17 * i + 25 * sin(2 * PI * t),
        (-0.5 + t) * 23 * i,
        0.87 - 0.068 * i,
        -33 + j * 13 + 23 * i
      )
    )
  return op(s, i < 4 ? 1 : [0.85, 0.69, 0.49][i - 4])
}
function triple(i) {
  // Une taille distincte à chaque temps. Chacune a une extrémité très fine.
  let s = ''
  for (let k = 0; k < 3; k++) {
    const z = i - k * 2
    if (z < 0 || z > 5) continue
    let x = (k - 1) * 21,
      y = 8 * (k - 1)
    const cut = 'M-47 61Q-32 3 48 -68Q14 -16 -12 28L-9 13Z'
    let ink =
      p(cut, '#FF6425', 4.5, I) +
      at(p(cut, '#FFE641'), 1, -2, 0.92, 0, 1) +
      p('M-39 49Q-25 9 29 -41Q-1 -8 -39 49Z', WHITE)
    const ratio = [0.63, 0.98, 1.05, 0.96, 0.8, 0.52][z]
    s += op(
      at(ink, x + (z - 1) * 1.25, y, ratio, (k - 1) * 4, [0.57, 1, 1.05, 0.97, 0.86, 0.61][z]),
      [1, 1, 0.98, 0.92, 0.82, 0.57][z]
    )
    if (z <= 2) s += ping(x + 25 + 8 * z, y - 34 - 12 * z, 15 - 3 * z, S, 17)
    if (z > 0) s += at(p('M-4 0L13 -12L-1 6Z', H, 2), x - 37, z * 6 + 31 + y, 1, 158)
  }
  return op(s, i === 7 ? 0.65 : 1)
}
function harite(i) {
  const k = [0.47, 0.94, 1, 0.98, 0.93, 0.68, 0.35][i]
  let s =
    i < 4
      ? at(
          burst(0, 0, 76, 62, 12, '#F8972B', 4, I, 100 + i, 0.47) + burst(0, 0, 60, 53, 10, H, 0, I, 100, 0.46),
          0,
          0,
          k
        )
      : ''
  s += spokes(9, 8, 22 + 10 * i, (x, y, j, a) => {
    const z = [0.34, 0.86, 1, 0.92, 0.78, 0.62, 0.43][i]
    return at(
      p('M-20 1Q-23 -17 -7 -12Q-3 -23 10 -20Q27 -17 23 -4Q34 7 19 14Q6 21 3 12Q-15 17 -20 1Z', S, 3.8) +
        p('M-16 6Q-8 9 -3 3Q1 13 9 8Q18 14 24 5Q25 12 14 13Q7 16 3 10Q-9 15 -16 6Z', '#CEA69F'),
      x,
      y * 0.78 + 5 * i - 13,
      z,
      j * 72 + i * 4
    )
  })
  if (i < 6) s += at(sticker('ドスコイ', 0, 0, 51, H, TITLE, 168, 4.7, I, S, -8), 0, -2 - i * 2, k, -9 + 1.5 * i)
  return op(s, i <= 4 ? 1 : i === 5 ? 0.77 : 0.51)
}
function silk(i) {
  let s = ''
  if (i < 4)
    s += at(
      p('M-73 28Q33 40 77 -42Q48 60 -73 28Z', G, 3) + ln('M-47 39Q27 48 69 -8', 4, S),
      0,
      0,
      [0.4, 0.85, 1, 0.9][i],
      i * 13
    )
  let r = [13, 32, 55, 68, 76, 83, 87][i],
    k = [0.62, 0.93, 1, 0.86, 0.75, 0.54, 0.29][i]
  s += spokes(15, 9 + 4 * i, r, (x, y, j, a) => {
    let v = k * (j % 3 === 1 ? 1 : 0.72)
    x = x * (0.81 + 0.16 * sin(j * 9)) + 9 * sin(i * 0.75 + j)
    y = y * (0.6 + 0.21 * cos(j * 2.7)) + 2.1 * (i - 2) ** 2 - 18
    return j % 2 === 0
      ? ping(x, y, 18 * v, j % 3 === 1 ? H : G, a * 0.19)
      : petal(x, y, 18 * v, j % 3 === 1 ? '#FFE5EA' : P, a + 8 * i, 2.6 * v)
  })
  if (i < 3) s += ping(0, 0, 41 - i * 11, H, 11)
  return op(s, i < 5 ? 1 : i === 5 ? 0.8 : 0.57)
}
function hug(i) {
  const z = [0.56, 0.91, 1, 0.94, 0.85, 0.58, 0.29][i]
  const spiral = 'M-77 -4C-45 -68 65 -52 79 -1C97 61 -6 74 -44 30C4 65 82 48 66 -1Q35 -68 -77 -4Z'
  let s = i < 5 ? at(p(spiral, '#FFB8D5', 3, I), 0, 0, z, 12 - 17 * i) : ''
  s += spokes(9, -10 - i * 7, 16 + 10.7 * i, (x, y, j, a) => {
    x = x * (0.88 + 0.12 * cos(j * 3.4))
    y = y * (0.63 + 0.18 * sin(j * 4.3)) - 3 * i
    let k = z * (j % 3 ? 0.81 : 1)
    return j % 2 === 1
      ? feather(x, y, 0.51 * k, j % 3 ? '#FFECD4' : '#FFE9F2', a - 18 * i)
      : heart(x, y, 19 * k, j % 3 === 0 ? pink : P, 3 * k, I, 18 * sin(j + i))
  })
  if (i < 4)
    s += at(
      heart(0, 0, 36, pink, 4) + heart(-2, -2, 25, S, 1, I, 4) + pad(-1, -3, 15, P, 0),
      0,
      -i * 6,
      [0.65, 1, 0.89, 0.53][i],
      -12 + 8 * i
    )
  return op(s, i < 5 ? 1 : i === 5 ? 0.83 : 0.55)
}
// Silhouettes vectorielles de l'œil oudjat, de l'eau, de l'ankh et du soleil ailé.
function glyph(j) {
  if (j === 0) return at(royalAnkh(), 0, 0, 0.42)
  let d =
    j === 1
      ? 'M-18 2Q-3 -17 16 0Q-4 14 -18 2M0 6L1 15M-13 3Q-7 19 -15 12'
      : j === 2
        ? 'M-18 -6L-12 -13L-4 -6L4 -13L11 -6L18 -13M-18 7L-12 0L-4 7L4 0L11 7L18 0'
        : 'M-19 -8Q-12 12 0 7Q14 12 19 -8L0 -2Z'
  return ln(d, 8, I) + ln(d, 4, H) + (j === 2 ? '' : c(0, 0, j === 1 ? 4 : 8, G, 2.8))
}
function curse(i) {
  const k = [0.54, 0.9, 1, 0.97, 0.81, 0.62, 0.35][i],
    height = [0.3, 0.78, 1, 1.06, 1.08, 0.86, 0.66][i]
  let s = at(
    p('M-29 54L-42 12L-20 24L-10 -25L-24 -15L-3 -80L18 -28L9 -39L28 21L44 0L24 56Z', purple, 4) +
      p('M-14 40L-18 1L-9 8L0 -56L18 39Z', '#F0ADFC') +
      p('M-6 28L1 -40L7 28Z', S),
    0,
    2 - i * 4,
    k,
    0,
    height * 0.85
  )
  s += series(2, (j) =>
    at(
      e(0, 0, 66, 16, 'none', 11, '#511C90') +
        e(0, 0, 66, 16, 'none', 6, '#BE7CFF') +
        ln('M-47 8Q0 22 46 8', 2.9, S),
      0,
      38 - i * 7 - j * 25,
      k * (j ? 0.76 : 1),
      -13 + 3 * i
    )
  )
  if (i > 0)
    s += series(4, (j) =>
      at(glyph(j), (j % 2 ? 1 : -1) * (34 + i * 6), j < 2 ? 13 - 14 * i : 65 - 10 * i, k, j % 2 ? 13 : -13)
    )
  if (i < 4) s += ping(0, 0, 36 - 7 * i, '#EBD8FF', 8)
  return op(s, i < 5 ? 1 : i === 5 ? 0.8 : 0.5)
}
function whiff(i) {
  const k = [0.42, 0.82, 1, 0.79, 0.51][i]
  const d = 'M-43 -45C44 -35 65 35 -32 49Q95 35 45 -19Q13 -48 -43 -45Z'
  return op(
    at(
      p(d, '#E2FCFF', 3, I) + ln('M-16 -51Q9 -50 28 -39M29 30Q17 41 -1 44', 3, WHITE),
      -18 + i * 11,
      0,
      k,
      28 - i * 16
    ),
    [0.66, 0.97, 0.9, 0.63, 0.36][i]
  )
}
export const contactFx = {
  'maine-coon': wool,
  siamese: ice,
  oriental: gust,
  bengal: triple,
  'british-shorthair': harite,
  persian: silk,
  ragdoll: hug,
  sphynx: curse,
  whiff
}
