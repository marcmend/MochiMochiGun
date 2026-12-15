import {
  I,
  W,
  R,
  P,
  G,
  B,
  M,
  C,
  F,
  D,
  WHITE,
  S,
  H,
  L,
  O,
  cap,
  min,
  max,
  sin,
  cos,
  PI,
  seed,
  p,
  ln,
  e,
  box,
  c,
  rect,
  at,
  rot,
  op,
  poly,
  spark,
  star,
  rays,
  burst,
  sakura,
  petal,
  pad,
  series,
  JP,
  sticker,
  save,
  json,
  nm,
  bounds,
  render,
  round,
  abs
} from './core.mjs'
import { knot, omamori, yarn } from './motifs.mjs'
import { feather } from './toys.mjs'
import { exportPages, pack } from './atlas.mjs'
import { phase, cats } from './design.mjs'
import { contactFx } from './impacts.mjs'
import path from 'node:path'
const aqua = '#9DF6FA',
  mint = '#55F8B5',
  lilac = '#C5BDC2',
  gray = '#88778D',
  gold = '#FFCF36'
export const typographs = [
  ['doon', 'ドーン', H],
  ['baan', 'バーン', '#FF8251'],
  ['gyaa', 'ギャー', P],
  ['kiraan', 'キラーン', C],
  ['zudon', 'ズドン', G],
  ['byuun', 'ビューン', mint],
  ['nyaa', 'ニャー', P],
  ['pon', 'ポン', H],
  ['becha', 'ベチャ', WHITE],
  ['bashi', 'バシッ!', '#FFAD55'],
  ['dosukoi', 'ドスコイ!', H],
  ['shakiin', 'シャキーン!', '#FFDF57'],
  ['pechin', 'ペチン!', mint],
  ['gyu', 'ギュッ!', P],
  ['poi', 'ポイッ!', '#FFB7DD'],
  ['gon', 'ゴンッ!', aqua],
  ['kira', 'キラッ!', G]
]
export function impactText(text, w, h, color, face = JP) {
  let sh = sticker(text, 0, 0, h * 0.64, color, face, w * 0.856, 10, I, WHITE, -12)
  return at(sh, w / 2, h * 0.492, 1, -9)
}
function puff(x, y, r, fill = S, shadow = lilac, edge = I, lw = 3) {
  return at(
    c(0, 0, 46, fill, (lw * 46) / r, edge) +
      p('M-42 5Q-4 38 25 12L27 17Q39 9 43 -5Q39 40 6 43Q-33 47 -42 5Z', shadow) +
      p('M-35 -13Q-29 -33 -11 -34Q-26 -21 -35 -13Z', WHITE),
    x,
    y,
    r / 46
  )
}
function circleSeries(n, r0, r1, func, seedVal = 49, angle = 0) {
  let rng = seed(seedVal)
  return series(n, (i, z) => {
    let r = r0 + rng() * (r1 - r0),
      a = z * PI * 2 + angle + (rng() - 0.5) * 0.24
    return func(r * cos(a), r * sin(a), rng(), a, i)
  })
}
// Chaque effet de zone est défini dans [-100,100]². L'instant final reste visible.
export function explosion(z, kind = 'm') {
  let s = '',
    f = z / 0.42,
    sz = z < 0.3 ? min(1, 0.21 + z * 2.7) : max(0.1, 1 - (z - 0.3) * 1.59)
  if (z < 0.13) {
    return rot(
      star(0, 0, 88 * (0.7 + z), 23, 9, H, 5, I, -83) +
        star(0, 0, 71 * (0.7 + z), 16, 9, WHITE, 0, I, -83) +
        c(0, 0, 23 + z * 213, WHITE),
      z * 83
    )
  }
  if (z < 0.72)
    s +=
      burst(0, 0, 93, 92, 16, R, 5, I, 18 + round(z * 4), 0.45) +
      burst(0, 0, 90, 90, 13, G, 0, I, 12 + round(z * 4), 0.4)
  let smokef = cap((z - 0.3) / 0.28, 0, 1) * cap((1.11 - z) / 0.41, 0, 1)
  if (smokef > 0)
    s += circleSeries(
      8,
      24 + z * 30,
      42 + z * 29,
      (x, y, r, a, i) => puff(x, y - 7 * z, (18 + 10 * r) * smokef, i % 2 ? W : lilac, gray, I, 2.9),
      6,
      z * 0.35
    )
  if (z < 0.77) {
    let outline = circleSeries(8, 35, 48, (x, y, r) => c(x, y, 18 + r * 10, F, 7), 2)
    let fireballs = circleSeries(8, 35, 48, (x, y, r) => c(x, y, 18 + r * 10, F), 2)
    let flame = circleSeries(8, 25, 32, (x, y, r) => c(x, y, 18 + r * 8, G), 2)
    s += at(
      outline + c(0, 0, 54, F) + fireballs + flame + c(0, 0, 31, G) + burst(0, 0, 50, 53, 9, WHITE, 0, I, 2, 0.52),
      0,
      0,
      sz,
      7 * f
    )
  }
  s += circleSeries(
    11,
    58 + z * 11,
    80 + z * 7,
    (x, y, r, a, i) =>
      z < 0.72
        ? at(p('M-8 -3L8 -2L-2 4Z', i % 2 ? G : WHITE, 1.5, I), x, y, 0.6 + r * 0.6, (a * 180) / PI)
        : c(x, y, (2 + r * 6) * smokef, gray),
    18,
    z * 0.4
  )
  if (kind === 'l' && z > 0.28 && z < 0.77) s += rot(sticker('爆', 0, -2, 89, H, JP, 107, 6, I, R, -8), -10 + z * 5)
  return s
}
const muzzles = {
  normal: [G, F],
  laser: [WHITE, C],
  magic: ['#F4ADF7', '#9535E7'],
  wool: ['#FFECCC', R],
  feather: [WHITE, P],
  sonic: [mint, C]
}
function muzzle(type, z) {
  let [base, outer] = muzzles[type],
    q = sin(z * PI),
    h = 1 - 0.5 * z
  let s = at(star(-4, 0, 66, 21, 8, outer, 5, I, -6) + spark(-2, 0, 56, base, 0, I, 17), 0, 0, h)
  if (type === 'sonic')
    s = series(3, (i) =>
      op(e(-38 + i * 35 + z * 26, 0, 11 + 4 * i, 28 + i * 14, 'none', 9, i % 2 ? mint : C), 1 - i * 0.19)
    )
  else if (type === 'wool') s += yarn(19 + z * 37, -16, 16 - z * 4, R, W, 3, z * 92)
  else if (type === 'laser') s += p('M-81 0L45 -14L94 0L45 14Z', C) + ln('M-68 0H82', 8, WHITE)
  else if (type === 'magic') s += star(14, 0, 58, 18, 5, base, 4, I, 16 + z * 39)
  else if (type === 'feather') s += feather(28 + z * 21, -33, 1, P, -17 - z * 50)
  else s += p('M-53 0L25 -23L89 0L36 24Z', base) + p('M-58 0L14 -8L64 0L16 8Z', WHITE)
  return (
    s +
    circleSeries(
      7,
      53 + z * 11,
      74 + z * 11,
      (x, y, r, a, i) => spark(x, y, (5 + 8 * r) * (1.08 - 0.6 * z), i % 2 ? base : outer, 1.6, I, a * 32),
      15
    )
  )
}
function flash(z) {
  if (z === 0) return rect(0, 0, 1680, 720, WHITE)
  return (
    op(rect(0, 0, 1680, 720, H), 0.72 * (1 - z)) +
    op(
      rays(828, 356, 1460, 865, 39, G, 445, 0.03 + 0.36 * z, 0.04 + 0.46 * z, 2.25) +
        rays(828, 356, 1460, 865, 22, WHITE, 215, 0.15 + 0.17 * z, 0.5 + 0.28 * z, 1.4),
      0.98 - 0.6 * z
    )
  )
}
export function speed(z, main = I) {
  let s = ''
  let rng = seed(456 + round(z * 3))
  for (let i = 0; i < 122; i++) {
    let at1 = rng() * 2 * PI,
      x = cos(at1) * 850,
      y = sin(at1) * 380
    let side = 1 / max(abs(cos(at1)), abs(sin(at1))),
      l = side * (0.42 + 0.54 * rng()),
      a = rng() < 0.13 ? 0.017 : 0.003 + rng() * 0.006
    s += poly(
      [
        [840 + x * l, 360 + y * l],
        [840 + cos(at1 - a) * 1400, 360 + sin(at1 - a) * 760],
        [840 + cos(at1 + a) * 1400, 360 + sin(at1 + a) * 760]
      ],
      i % 5 === 0 ? WHITE : main
    )
  }
  return s
}
export function bento(i) {
  let lidAngle = i < 2 ? 0 : -17 - (i - 2) * 14
  let v = i > 1 ? i - 1 : 0
  let under =
    p('M-67 -15L-57 46Q-52 59 0 62Q50 60 57 46L67 -15Z', D, 6) +
    p('M-57 17Q0 41 59 17L56 42Q3 67 -54 42Z', R) +
    ln('M-57 35Q0 56 56 35', 4, G) +
    box(-13, -12, 26, 70, 2, G, 4) +
    e(0, -14, 64, 15, ink, 6) +
    e(0, -15, 54, 10, H)
  let lid = rot(
    at(
      box(-72, -29, 144, 31, 8, R, 6) +
        ln('M-62 -7H60', 4, G) +
        p('M-12 -4L-8 -31L-30 -54Q-7 -67 2 -44Q13 -67 34 -55L13 -31L16 -4Z', '#4DA79B', 5) +
        knot(2, -32, 0.63, '#57C8B2', 6),
      0,
      -min(41, v * 9)
    ),
    lidAngle,
    -10,
    -20
  )
  let shine =
    i < 2
      ? ''
      : series(4, (j) => spark((j - 1.6) * 34, -20 - v * 7 - (j % 2) * 18, 8 + 3 * ((i + j) % 3), j % 2 ? H : S, 2))
  return at(under + (v < 5 ? lid : '') + shine + omamori(3, 19, 0.49, D, 7), 0, i === 1 ? 10 : 17, 0.98)
}
const ink = '#33243D'
function splash(z) {
  let k = 1 - (2 * z - 1) ** 2,
    f = 1 - 0.84 * z
  let s =
    e(0, 56, 40 + 53 * z, 9 + 12 * (1 - z), 'none', 6 * f + 1, WHITE) +
    e(0, 65, 57 + 32 * z, 16, 'none', 4 * f + 2, C)
  let body =
    'M-76 53Q-36 37 -66 -23Q-50 -19 -31 2Q-8 -9 -27 -80Q-2 -62 12 -23Q25 -69 52 -74Q33 -44 39 5Q71 -27 76 -14Q53 19 75 54Q19 81 -76 53Z'
  s += at(
    p(body, '#4EB9F6', 4, '#225D9A') +
      p('M-68 53Q-46 39 -56 6L-25 34Q-4 23 -15 -24Q5 -8 12 13L32 -21Q27 11 41 35L58 17L61 49Z', aqua) +
      ln('M-65 -20Q-36 2 -30 16M-26 -78Q1 -54 12 -22M49 -69Q32 -42 37 -1', 7, WHITE),
    0,
    53 * (1 - k),
    0.69 + 0.38 * z,
    0,
    0.11 + k * 0.96
  )
  return (
    s +
    series(12, (i) => {
      let r = seed(i * 81723 + 41217),
        x = (r() - 0.5) * 155,
        y = 57 - (60 + r() * 74) * k + (r() - 0.5) * 16
      return rot(e(x * (0.55 + z * 0.55), y, 3 + f * 3, 5 + f * 6, WHITE, 2, C), x * 0.4, x * (0.55 + z * 0.55), y)
    })
  )
}
function arcAura(z, rank) {
  let col = ['#FFC442', '#FF5925', '#E71635'][rank - 1]
  let s = '',
    k = rank * 0.24 + 0.26
  s += op(e(0, 12, 68, 60, 'none', 9 + rank * 3, col), 0.46) + op(e(0, 12, 64, 58, 'none', 3, H), 0.61)
  for (let j = 0; j < 13; j++) {
    let a = (j / 13) * PI * 2,
      x = 70 * cos(a),
      y = 73 * sin(a),
      fl = sin(PI * 2 * z + a * 3)
    if (y < 0) y += 25
    let sign = x < 0 ? -1 : 1,
      sz = (0.65 + fl * 0.26) * k
    s += at(
      p(
        'M-13 9Q-25 2 -19 -21L-10 -13Q-15 -38 -3 -59Q-4 -41 11 -29L16 -42Q31 -3 13 9Z',
        col,
        3,
        rank === 3 ? '#780E43' : D
      ) + p('M-10 5Q-11 -7 -3 -24L7 -12L10 -19Q19 -4 7 6Z', rank === 3 ? F : H),
      x,
      y,
      sz * sign,
      -sign * 12,
      sz
    )
  }
  s += e(0, 78, 65, 8, 'none', 4 + rank, col)
  return op(s, 0.74 + 0.06 * rank)
}
export function fxArt(id, i, n) {
  if (id.startsWith('melee-')) return contactFx[id.slice(6)](i)
  const z = i / max(1, n - 1),
    t = i / n,
    amp = sin(t * PI),
    fade = 1 - 0.79 * z
  if (id.startsWith('explosion')) return explosion(z, id.slice(-1))
  if (id.startsWith('muzzle-')) return muzzle(id.slice(7), z)
  if (id === 'hit-spark')
    return (
      circleSeries(
        8,
        25 + 30 * z,
        45 + 40 * z,
        (x, y, r, a, j) => at(p('M-18 0L9 -6L16 0L11 6Z', j % 2 ? G : S, 3.8, D), x, y, fade, (a * 180) / PI),
        20
      ) + star(0, 0, 70 * fade, 16 * fade, 8, WHITE, 4 * fade, G, 23 + 17 * i)
    )
  if (id === 'dust-puff')
    return op(
      series(7, (j) =>
        puff(
          (j - 3) * (8 + z * 17),
          32 - z * 26 + sin(j * 3.1) * 12 - [0, 4, 8, 24, 7, 9, 0][j] * amp,
          8 + 14 * amp + [0, 5, 11, 16, 10, 3, 0][j] * fade,
          '#FFEDC3',
          '#E4B285',
          O,
          2.4
        )
      ) + circleSeries(6, 43, 69, (x, y, r) => c(x, y * amp + 20, 4 * fade + r * 3, H), 16, z * 0.6),
      1 - z * 0.67
    )
  if (id === 'smoke-trail')
    return op(
      at(
        puff(0, 0, 68 - 34 * z, WHITE, lilac, gray, 5) + puff(-32, 33, 37 - z * 16, WHITE, lilac, gray, 5),
        0,
        0,
        1,
        13 * i
      ),
      1 - z * 0.67
    )
  if (id === 'sparkle-trail')
    return star(0, 0, 71 - 39 * z, 16, 5, i % 2 ? P : G, 6, I, i * 13) + spark(34, -47, 22, WHITE, 4, G)
  if (id === 'laser-beam')
    return (
      rect(0, 7 - i, 64, 18 + 2 * i, '#1A8CEA99') +
      rect(0, 9 - i, 64, 14 + 2 * i, C) +
      rect(0, 12, 64, 8, WHITE) +
      p('M' + (2 + i * 14) + ' 8l8 -7l1 7Z', WHITE)
    )
  if (id === 'water-splash') return splash(z)
  if (id === 'ring-out-star')
    return at(
      spark(0, 0, 89, H, 7, I) +
        spark(0, 0, 56, WHITE) +
        circleSeries(4, 58, 62, (x, y) => spark(x, y, 17, WHITE, 3, B), 48, 0.74),
      0,
      0,
      0.21 + amp * 0.78,
      i * 16
    )
  if (id.startsWith('furie-aura')) return arcAura(t, Number(id.slice(-1)))
  if (id === 'sakura-petals') return petal(0, 0, 84, [P, '#FFB2CB', '#FFE0D9'][i], i * 32, 7)
  if (id === 'wind-streak') return p('M0 10Q53 0 128 9Q77 8 0 14Z', WHITE)
  if (id === 'mochi-splat')
    return at(
      burst(0, 0, 89, 87, 9, '#FFFBF4', 5, I, 23 + i, 0.54) +
        circleSeries(8, 63, 80, (x, y, r) => c(x, y, 6 + 6 * r, WHITE, 4, I), 12) +
        e(0, 5, 39, 32, '#FFE9EE') +
        e(0, -4, 40, 31, WHITE),
      0,
      0,
      0.41 + 0.53 * amp,
      3 * i
    )
  if (id === 'tengu-gust')
    return rot(
      ln(
        'M-88 -10Q-53 -90 23 -77Q82 -64 69 6C42 86 -65 41 -24 -2Q-9 -21 12 -6M-29 -60C-101 -41 -77 60 -15 76Q30 83 63 58',
        15,
        '#2FB8D7'
      ) +
        ln(
          'M-88 -10Q-53 -90 23 -77Q82 -64 69 6C42 86 -65 41 -24 -2Q-9 -21 12 -6M-29 -60C-101 -41 -77 60 -15 76Q30 83 63 58',
          8,
          WHITE
        ),
      t * 360
    )
  if (id === 'speed-lines') return speed(t)
  if (id === 'hissatsu-flash') return flash(z)
  if (id === 'vignette-slowmo')
    return series(9, (j) =>
      p(
        'M0 0H1680V720H0ZM' +
          (j * 64 - 78) +
          ' 360a' +
          (918 - j * 64) +
          ' ' +
          (475 - j * 28) +
          ' 0 1 0 ' +
          (1836 - 128 * j) +
          ' 0a' +
          (918 - j * 64) +
          ' ' +
          (475 - j * 28) +
          ' 0 1 0 ' +
          (-1836 + j * 128) +
          ' 0',
        I + '23',
        0,
        I,
        ' fill-rule="evenodd"'
      )
    )
  if (id === 'crate-bento-idle') return bento(i)
  if (id === 'crate-bento-open') return at(bento(i + 2), 0, 3, 0.94)
  if (id === 'crate-bento-parachute')
    return (
      ln('M-81 -10L-12 88M-3 -21L7 88M81 -16L3 88', 4) +
      p('M-86 -14C-86 -110 86 -110 86 -14Q44 -35 29 -15Q0 -32 -28 -15Q-55 -34 -86 -14Z', R, 5) +
      p('M-44 -25Q-34 -73 -7 -77L-17 -25ZM44 -25Q34 -73 7 -77L17 -25Z', S) +
      pad(0, -49, 19, G)
    )
  if (id === 'respawn-halo')
    return op(
      e(0, 20, 78, 32, 'none', 9, G) +
        e(0, 18, 78, 29, 'none', 4, WHITE) +
        e(0, 3, 62, 20, 'none', 5, H) +
        circleSeries(8, 40, 78, (x, y, r) => spark(x, y - 7, 6 + r * 11, H, 2, G), 27, t * PI),
      0.45 + 0.53 * amp
    )
  if (id === 'confetti')
    return rot(p('M-58 -52L16 -74L53 64L-18 78Z', G, 6, I) + p('M-58 -52L16 -74L36 7L-42 10Z', R), 24)
  throw Error(id)
}
export const effectList = [
  ['explosion-s', 8, 256, 20],
  ['explosion-m', 10, 384, 20],
  ['explosion-l', 12, 512, 20],
  ...Object.keys(muzzles).map((id) => [
    'muzzle-' + id,
    3,
    128,
    24,
    false,
    null,
    ['magic', 'feather'].includes(id) ? 4 : 1
  ]),
  ['hit-spark', 5, 128, 24],
  ['dust-puff', 6, 128, 16],
  ['smoke-trail', 4, 64, 16],
  ['sparkle-trail', 4, 64, 16],
  ['laser-beam', 4, 64, 16, true, 32],
  ['water-splash', 8, 384, 17],
  ['ring-out-star', 6, 128, 12],
  ...[1, 2, 3].map((n) => ['furie-aura-' + n, 6, 256, 12, true]),
  ['sakura-petals', 3, 32, 1],
  ['wind-streak', 1, 128, 1, false, 16],
  ['mochi-splat', 5, 256, 14],
  ['tengu-gust', 8, 384, 18],
  ['speed-lines', 3, 1680, 12, true, 720],
  ['vignette-slowmo', 1, 1680, 1, false, 720],
  ['hissatsu-flash', 4, 1680, 16, false, 720],
  ['crate-bento-idle', 2, 160, 4, true],
  ['crate-bento-open', 6, 160, 15],
  ['crate-bento-parachute', 1, 160, 1],
  ['respawn-halo', 6, 256, 14],
  ['confetti', 1, 32, 1],
  ...cats.map((d) => ['melee-' + d.id, d.idx === 3 ? 8 : 7, 256, 20, false, null, d.phase]),
  ['melee-whiff', 5, 256, 20]
]
export async function makeEffects() {
  let frames = [],
    animations = {}
  for (let [id, count, w, fps, loop = false, height, part = 1] of effectList) {
    if (phase === 1 && part > 1) continue
    let h = height || w
    let keys = []
    for (let i = 0; i < count; i++) {
      let key = id + '_' + nm(i + 1)
      let art = fxArt(id, i, count),
        flat = w !== h || w === 1680
      let raw = await render(w, h, art, {
        vb: flat ? [0, 0, w, h] : [-100, -100, 200, 200],
        crisp: true,
        source: id.startsWith('melee-') ? 'vfx/melee/' + key : undefined
      })
      let bound = bounds(raw)
      if (!bound) throw Error('Effet invisible ' + key)
      if (!flat && (bound[0] === 0 || bound[1] === 0 || bound[0] + bound[2] >= w || bound[1] + bound[3] >= h))
        console.log('Extrémité', key, bound)
      frames.push({ name: key, raw, cut: flat ? [0, 0, w, h] : undefined })
      keys.push(key)
    }
    animations[id] = { frames: keys, fps, loop, ...(id === 'laser-beam' ? { repeatX: 64 } : {}), phase: part }
  }
  // Séparer le combat courant, le ralenti et le Hissatsu pour libérer les grandes textures.
  // Les deux premières pages restent utilisables sans charger les quatre pages plein écran.
  const impact = [],
    melee = [],
    common = [],
    slow = [],
    special = []
  for (const frame of frames) {
    if (frame.name.startsWith('melee-')) melee.push(frame)
    else if (/^(explosion-|muzzle-)/.test(frame.name)) impact.push(frame)
    else if (frame.name.startsWith('hissatsu-flash_')) special.push(frame)
    else if (frame.raw.w === 1680) slow.push(frame)
    else common.push(frame)
  }
  const layout = [
    ...pack(impact, { maxWidth: 2040, one: true, pad: 2 }),
    ...pack(common, { maxWidth: 1560, one: true, pad: 2 }),
    ...pack(slow, { maxWidth: 1684, rows: true, pad: 2 }),
    ...pack(special, { maxWidth: 1684, rows: true, pad: 2 }),
    ...pack(melee, { one: true, pad: 2 })
  ]
  const pages = await exportPages('vfx/vfx', frames, layout, { animations })
  console.log(
    frames.length,
    'frames',
    pages.map((p) => [p.image, p.keys.length])
  )
  for (const [id, s, col] of typographs) {
    await save('vfx/sfx-text/' + id, 512, 256, impactText(s, 512, 256, col), { source: 'vfx/' + id })
  }
  json('vfx/sfx-text/index.json', Object.fromEntries(typographs.map(([id, text]) => [text, id + '.png'])))
}
