import {
  I,
  R,
  P,
  G,
  M,
  C,
  WHITE,
  S,
  H,
  L,
  sin,
  PI,
  mix,
  p,
  ln,
  e,
  box,
  c,
  at,
  mirror,
  rot,
  twin,
  within,
  spark
} from './core.mjs'
import { vein } from './motifs.mjs'
const cheek = '#FF827F',
  blush = '#FF8997'
export const tone = (d, pattern) => {
  if (!pattern) return { ...d, pattern: 'race' }
  const sw = (q) => '#01' + q.toString(16).padStart(2, '0') + '03'
  // L'aplat de poil est rendu avec un code de luminance réservé. La passe de séparation est sans lissage.
  return {
    ...d,
    pattern,
    fur: sw(pattern === 'tuxedo' ? 123 : 227),
    shade: sw(pattern === 'tuxedo' ? 88 : 172),
    cream: sw(253),
    mark: sw(106),
    point: sw(122),
    calico: sw(184)
  }
}
export function tuftEar(d, side, flutter = 0) {
  const { idx: j, mark, fur, shade, cream, pattern } = d,
    oriental = j === 2
  let out = '',
    col = pattern === 'colorpoint' || ((!pattern || pattern === 'race') && (j === 1 || j === 6)) ? mark : fur
  if (pattern === 'calico' && side < 0) col = mark
  if (pattern === 'calico' && side > 0) col = d.calico
  let edge,
    insert,
    pink = j === 7 ? '#D87383' : '#F18C90',
    light = '#FFBCA6'
  if (oriental) {
    edge = 'M-14 -24C-30 -57 -74 -83 -99 -83Q-106 -83 -104 -75C-98 -24 -81 6 -40 9Z'
    insert = 'M-31 -26C-44 -52 -77 -70 -94 -73Q-87 -20 -55 -8L-43 -17Z'
  } else if (j === 0) {
    edge = 'M-55 -4Q-64 -33 -59 -62L-65 -75L-54 -69L-56 -81L-41 -63Q-23 -60 -7 -28Z'
    insert = 'M-48 -15Q-55 -33 -51 -55Q-30 -49 -23 -25Z'
  } else if (j === 7) {
    edge = 'M-38 0Q-68 -11 -74 -70Q-75 -81 -64 -78Q-28 -65 -12 -32Z'
    insert = 'M-41 -14Q-60 -25 -64 -65Q-41 -52 -29 -29Z'
  } else if (j === 4 || j === 5) {
    edge = 'M-55 -4Q-60 -26 -54 -49Q-50 -56 -44 -53Q-24 -48 -11 -25Z'
    insert = 'M-46 -19L-45 -43Q-28 -40 -23 -26Z'
  } else {
    edge = 'M-45 0Q-54 -18 -50 -55Q-49 -62 -43 -59Q-27 -54 -9 -30Z'
    insert = 'M-39 -15Q-45 -31 -42 -47Q-30 -42 -22 -28Z'
  }
  out += p(edge, col, 5.2) + p(insert, pink, 2.4)
  out += within(
    insert,
    p(
      oriental
        ? 'M-100 -75Q-88 -42 -70 -36L-79 -50Q-58 -39 -57 -50L-16 -19L-39 4L-79 -6Z'
        : 'M-75 -35Q-57 -23 -5 -44L-15 0H-75Z',
      light
    )
  )
  if (oriental)
    out +=
      p('M-80 -25Q-65 -18 -68 -33L-56 -20L-58 -30L-35 -19L-43 0Z', shade, 2.7) +
      p('M-99 -79Q-74 -79 -56 -64Q-83 -75 -99 -79Z', cream)
  else if (j === 0 || j === 6 || j === 5) out += p('M-53 -15L-57 -35L-45 -29L-48 -37L-30 -24L-33 -5Z', cream, 2.6)
  else if (j === 7) out += ln('M-62 -52Q-60 -43 -51 -38M-56 -35Q-52 -28 -44 -29', 2.2, mark)
  else if (j === 3) out += ln('M-48 -51L-28 -41', 4, mark)
  out = rot(out, flutter, -28, -18)
  return side < 0 ? out : at(mirror(out), j === 2 ? 3 : 2, 0, j === 2 ? 0.935 : 0.91, 0, 0.955)
}
export function faceShape(j) {
  if (j === 0)
    return 'M-53 -6Q-53 -39 -9 -41Q41 -45 49 -6L58 5L53 5L62 19L50 20L56 28L37 30L39 37L15 38L6 46L-6 41L-17 46L-24 39L-44 39L-41 32L-62 31L-56 22L-69 19L-57 8L-64 4Z'
  if (j === 1)
    return 'M-50 2Q-53 -38 -3 -41Q41 -41 47 -8L52 2L50 10Q55 21 41 28Q24 38 8 39Q-20 38 -34 26L-47 25L-43 20L-54 15Z'
  if (j === 2 || j === 7)
    return 'M-52 -9Q-41 -39 0 -41Q34 -42 48 -13Q49 12 41 19L29 32Q23 43 7 42Q-3 42 -26 26Q-49 14 -52 -9Z'
  if (j === 3)
    return 'M-48 -7Q-44 -40 -4 -40Q40 -40 48 -7L54 1L51 7L55 16L46 17Q44 30 18 37Q-4 42 -26 31L-44 28L-41 23L-54 20L-49 12L-55 8Z'
  if (j === 4) return 'M-58 -5Q-50 -40 0 -41C53 -43 65 -9 63 12C62 38 28 44 2 44Q-65 44 -62 12Z'
  return 'M-52 -7Q-53 -42 -4 -41Q43 -43 52 -6L59 3L55 6L65 14L56 18L60 23L46 27L48 33L29 33L24 40L11 38L2 44L-6 41L-20 45L-26 39L-49 37L-45 31L-59 30L-55 22L-66 16L-57 12L-63 7Z'
}
const rosette = (x, y, r, col, mid) =>
  at(
    p('M-5 -2Q-4 -5 -1 -4L2 -6Q7 -5 5 0L6 3Q4 6 0 5Q-5 5 -5 -2Z', col) + p('M-2 -2L1 -3L3 0L1 3L-2 2Z', mid),
    x,
    y,
    r / 5,
    32
  )
export function stripes(j, mark, shade) {
  return (
    p('M-9 -44L-3 -18L1 -26L6 -16L13 -44Z', mark) +
    p('M-33 -42L-17 -21L-20 -44M34 -44L21 -22L20 -44Z', mark) +
    twin(p('M-61 -14L-33 -5L-60 0ZM-58 1L-34 9L-61 16ZM-62 19L-42 21L-50 26Z', mark))
  )
}
function markings(d) {
  const { idx: j, mark, cream, shade, fur, pattern } = d
  let kind =
    !pattern || pattern === 'race'
      ? ['mane', 'colorpoint', 'uni', 'spots', 'brit', 'snow', 'doll', 'skin'][j]
      : pattern
  let s = p('M-71 -18Q-63 27 -12 32Q30 42 57 3L78 25L8 57H-68Z', shade)
  if (j === 2 || j === 7) s += p('M-58 -17L-40 -23L-30 3L-52 10ZM54 -20L37 -18L40 6L57 0Z', shade)
  if (kind === 'colorpoint' || kind === 'doll') {
    s += p('M-55 -17Q-33 -23 -14 -21L1 -30L5 -25L14 -31L22 -22Q38 -24 52 -18Q50 22 17 34Q-28 38 -55 -17Z', mark)
    if (kind === 'doll') s += p('M-38 21Q-9 10 5 -19Q17 12 44 21L16 43H-5Z', cream)
    else s += p('M-7 32Q5 26 19 29L27 35L0 41Z', cream)
  } else if (kind === 'tigre' || kind === 'mane') {
    s += stripes(j, mark, shade) + p('M-61 14Q-46 22 -21 15Q-2 14 6 4Q13 16 31 16Q40 20 57 13L69 48H-65Z', cream)
    if (kind === 'mane')
      s +=
        p('M-4 -36L6 -15L14 -35L8 -44Z', cream) +
        p('M-57 -16L-42 -12L-54 -6ZM-52 17L-29 17L-45 26ZM39 15L56 10L45 22Z', cream)
  } else if (kind === 'spots') {
    s +=
      p('M-28 26Q-6 21 8 5Q18 19 36 20L37 42H-32Z', cream) +
      p('M-62 -11L-30 -3L-53 0ZM-60 4L-29 15L-57 12ZM-51 17L-34 21L-59 22ZM58 1L38 8L53 12Z', mark) +
      [
        [-27, -27, 4.5],
        [-13, -34, 5.8],
        [5, -24, 5.3],
        [19, -33, 4],
        [-39, -17, 4],
        [33, -21, 5],
        [-29, 24, 3.8],
        [-15, -16, 3.6]
      ]
        .map((z) => rosette(...z, mark, shade))
        .join('')
  } else if (kind === 'brit') {
    s += e(5, 18, 24, 14, cream) + twin(p('M-53 -18Q-48 -4 -52 10Q-28 8 -35 19L-62 30Z', shade))
  } else if (kind === 'tuxedo') {
    s += p('M-60 18Q-5 29 6 -16Q12 21 61 19L60 50H-62Z', cream)
  } else if (kind === 'calico') {
    s +=
      p('M-58 -54H-4Q10 10 -36 2L-64 8Z', mark) +
      p('M23 -48Q4 -29 25 -14Q46 -9 31 20L66 13V-49Z', d.calico) +
      e(-35, 18, 10, 7, d.calico) +
      e(6, 23, 19, 11, cream)
  } else if (kind === 'snow') s += p('M-58 27Q-30 31 1 -3Q9 12 58 26L44 45L-51 48Z', cream)
  else if (kind === 'skin')
    s +=
      ln(
        'M-22 -27Q4 -21 29 -29M-15 -21Q5 -16 21 -22M-34 -11Q-29 -17 -19 -15M-43 9L-35 15M-40 16L-29 23M37 18L42 11',
        2.2,
        mark
      ) + e(8, 24, 11, 8, cream)
  if (kind === 'uni') s += p('M-8 -36Q3 -41 18 -34L6 -31Z', shade)
  if (j === 7 && kind !== 'skin')
    s += ln('M-22 -27Q4 -21 29 -29M-15 -21Q5 -16 21 -22M-34 -11Q-29 -17 -19 -15M-43 9L-35 15', 2.1, I)
  return s
}
const eyeGloss = (x, y, k = 1) => at(c(-4, -6, 3.45, WHITE) + c(3.8, -1.7, 1.3, WHITE), x, y, k)
export function nekoEye(d, m, side) {
  const { idx: j, eye: iris } = d
  const wink = m === 'wink' && side === 1,
    squint = m === 'focus' || m === 'angry' || m === 'fierce' || m === 'snarl' || m === 'smug'
  const slant = j === 1 || j === 2 || j === 7 || j === 3
  let eyeball = '',
    brow = '',
    fx = ''
  const sclera = j === 1 ? '#FAFEFF' : S
  if (m === 'ko' || m === 'hurt') {
    eyeball = ln('M-8 -8L8 8M-8 8L8 -8', 5.5)
    if (m === 'hurt' && side === -1) eyeball = ln('M-10 -8L9 1L-10 7', 5.2)
  } else if (['blink', 'sleep'].includes(m)) {
    eyeball = ln('M-12 -1Q-1 8 11 0', 4.3) + ln('M-12 0L-15 -3', 2.7)
  } else if (['happy', 'laugh', 'cry'].includes(m) || wink) {
    eyeball = ln('M-11 5Q0 -11 11 4', 4.5)
    if (m === 'cry')
      fx =
        p('M-9 5Q-2 0 7 4L10 22Q5 29 2 23L2 13Q1 20 -4 20Q-11 19 -9 5Z', '#78DBFF', 2.1) +
        ln('M-4 7L-4 13', 2, WHITE)
  } else if (['shock', 'panic', 'scream'].includes(m)) {
    eyeball =
      e(0, 0, 14.4, 16, WHITE, 3.8) +
      e(1, 1, m === 'scream' ? 2 : 4.6, m === 'scream' ? 6 : 6.5, I) +
      c(2, -2, 1.3, WHITE)
    brow = ln('M-10 -19Q-2 -24 6 -22', 3.3)
  } else {
    let lid = 'M-15 -1Q-14 -14 -2 -15Q13 -16 14 -1Q15 13 1 14Q-13 15 -15 -1Z'
    if (slant) lid = 'M-17 -12Q-2 -17 13 -7Q17 4 9 10Q-6 18 -14 5Z'
    if (j === 6 || j === 5 || m === 'bored') lid = 'M-15 -6L14 -4Q16 10 1 12Q-13 12 -15 -6Z'
    if (squint)
      lid = m === 'smug' ? 'M-16 -4L14 -4Q11 14 -2 12Q-13 11 -16 -4Z' : 'M-16 -11L14 -1Q14 15 0 13Q-15 12 -16 -11Z'
    const gaze = m === 'smug' ? 2 : 4.1
    let pupil = slant ? 5.3 : 8
    let inside =
      e(gaze, -1, 13.3, 15.2, iris) +
      e(gaze, -6, 14.4, 12.4, mix(iris, I, 0.39)) +
      e(gaze, -2, pupil, 12, I) +
      p('M-6 8Q0 14 11 7Q5 14 -3 12Z', WHITE) +
      eyeGloss(gaze - 1, squint ? 4 : 0, 1.03)
    if (side > 0) inside = mirror(inside)
    eyeball = p(lid, sclera, 3.3) + within(lid, inside) + ln(lid, 3.3)
    if (slant || j === 5) eyeball += p('M-13 1L-20 -17L-6 -11Z', I)
    if (j === 5) eyeball += ln('M-11 -7L-13 -13M-7 -7L-8 -12', 2)
    if (m === 'fierce') fx += spark(4, -3, 6, H)
    if (j === 7 && m === 'neutral') fx += spark(1, -2, 6, H)
    if (j === 0 || j === 4) brow = ln('M-12 -18L-4 -20', 3.8)
    if (j === 3 || j === 1 || squint) brow = ln('M-12 -18L10 -9', 3.6)
    if (j === 2) brow = ln('M-11 -17Q-6 -20 2 -17', 2.8)
    if (m === 'cry' || m === 'sad') brow = ln('M-11 -15L4 -21', 3.4)
  }
  if (
    j === 1 &&
    side === -1 &&
    ['neutral', 'fierce', 'focus', 'smug', 'wink', 'angry', 'blink', 'bored'].includes(m)
  ) {
    fx +=
      p('M-22 -13L-13 -17L13 -13L17 -6L12 10L2 15L-17 12Z', I, 3.2) +
      p('M-17 -9L-12 -13L11 -9L14 -5L9 6L-2 10L-14 6Z', '#23659C') +
      p('M-15 -7L10 -5L1 -1L-15 2Z', C) +
      spark(6, -3, 6, WHITE)
  }
  let s = brow + eyeball + fx
  return side < 0 ? s : mirror(s)
}
export function nekoFace(d, m = 'neutral', portrait = false) {
  const { idx: j } = d
  const offset = portrait ? 4 : 9,
    joy = m === 'happy' || m === 'laugh' || m === 'wink',
    shout = ['scream', 'panic', 'laugh', 'snarl', 'cry', 'hurt'].includes(m)
  const y = j === 0 ? 2 : j === 5 ? 1 : j === 4 ? 5 : 1
  let f = '',
    mouth = ''
  if (j === 1 && ['neutral', 'fierce', 'focus', 'smug', 'angry', 'wink', 'blink', 'bored'].includes(m))
    f += ln('M-50 -13L-27 -3L-7 -11L29 -30', 5.2) + ln('M-49 -13L-29 -5', 1.8, C)
  if (j === 2 && m === 'neutral') f += p('M-29 -30L-16 -44L-13 -34L3 -43L-4 -30Z', d.fur, 2.6)
  let locL = offset - (portrait ? 24 : 23),
    locR = offset + (portrait ? 24 : 22)
  let scale = j === 7 ? 0.91 : j === 4 ? 1.14 : 1
  f +=
    at(nekoEye(d, m, -1), locL, y, scale) +
    at(nekoEye(d, m, 1), locR, y, scale * (portrait ? 0.96 : 0.81), 0, scale * (portrait ? 0.97 : 0.92))
  if (shout || joy || m === 'fierce' || (j === 3 && m === 'neutral') || (j === 2 && m === 'neutral')) {
    let d1 = shout
      ? 'M-13 12Q-4 15 0 9Q4 14 13 12Q16 33 0 32Q-16 33 -13 12Z'
      : j === 3 || m === 'fierce'
        ? 'M-15 12Q1 17 16 9Q12 26 0 26Q-13 26 -15 12Z'
        : 'M-10 12Q-3 15 0 10Q4 15 10 12Q10 26 0 26Q-11 26 -10 12Z'
    mouth =
      p(d1, '#6B1F42', 2.9) +
      within(
        d1,
        e(1, shout ? 32 : 27, 12, 8, blush) +
          (j === 3 || m === 'fierce' || m === 'snarl' ? twin(p('M-12 11L-8 20L-4 12Z', WHITE, 1.3)) : '') +
          (j === 2 ? p('M-10 12L-6 19L-3 12Z', WHITE, 1.2) : '')
      ) +
      ln(d1, 2.6)
  } else if (m === 'shock') mouth = e(0, 19, 5, 7, I)
  else if (m === 'ko') mouth = ln('M-8 17L-3 14L3 18L9 15', 2.8) + p('M-2 16L6 17Q9 25 4 25Q-3 25 -2 16Z', P, 2)
  else if (m === 'sleep') mouth = e(0, 17, 4.1, 2.5, I)
  else if (m === 'angry' || m === 'bored' || m === 'sad' || (j === 1 && m !== 'happy') || j === 7 || j === 5)
    mouth = ln('M-7 17Q0 13 7 16', 3)
  else mouth = ln('M-11 13Q-8 22 0 10Q10 23 13 11M0 10V7', 2.75)
  let muzzle = at(
    mouth + p('M-4 6Q-6 3 0 3Q6 3 4 6L1 9Q0 10 -1 9Z', j === 1 ? P : '#EF7379', 2.1),
    offset + 1,
    j === 4 ? y + 2 : y,
    j === 5 ? 0.78 : 1
  )
  f += muzzle
  if (m !== 'cry' && m !== 'ko' && j !== 1) {
    let x = j === 2 || j === 7 ? 24 : 34
    let b = e(0, 0, 7, 3.5, cheek) + ln('M-3 1L-2 -1M1 1L2 -1', 1.3, '#FFD4BD')
    f += at(b, -x + 3, 17, 0.95, -10) + at(b, x + 6, 15, 0.74, 12)
  }
  if (j !== 7 && j !== 2) f += twin(ln('M-43 11L-57 7M-42 15L-56 17', 2.35))
  if (j === 2) f += ln('M-34 12L-49 9M-34 16L-46 19M39 10L48 6', 2.2)
  if (m === 'angry' || m === 'snarl') f += vein(-31, -22, 0.38, R)
  if (m === 'panic') f += p('M-36 -30Q-54 -9 -39 -8Q-29 -10 -36 -30Z', C, 2.6) + c(-39, -14, 1.6, WHITE)
  return f
}
export function headdress(d, m, flutter = 0) {
  if (d.idx === 0) {
    let band = 'M-53 -31Q-16 -43 44 -34L50 -21Q-4 -30 -54 -16Z'
    return (
      p(band, S, 3.7) +
      p('M-51 -23L-33 -25L-50 -19Z', '#DAC1BC') +
      e(6, -30.6, 7.8, 6.6, R) +
      ln('M-44 -29L-23 -32', 1.6, R)
    )
  }
  if (d.idx === 5) {
    return at(
      p('M-23 7L-28 -17L-11 -7L0 -25L12 -7L28 -17L22 7Z', G, 3.5) +
        twin(c(-27, -17, 4.5, H, 2)) +
        c(0, -25, 4.5, H, 2) +
        p('M0 -13L8 -3L0 6L-8 -3Z', P, 2.5) +
        box(-23, 4, 46, 5.5, 2, G, 2.2) +
        spark(-17, -9, 4),
      -4,
      -46,
      0.87,
      -5
    )
  }
  if (d.idx === 7) return at(p('M-8 -1L0 -12L8 -1L0 10Z', G, 2.3) + c(0, -1, 3.5, '#3EEBD9', 1.3), 6, -35, 0.75)
  return ''
}
export function drawHead(d, m = 'neutral', opts = {}) {
  let { idx: j, fur, shade, cream, mark } = d,
    { flutter = 0, portrait = false, detail = true } = opts
  let out = '',
    face = faceShape(j)
  if (j === 0) {
    out += at(
      p('M-35 -31Q-60 -46 -78 -35L-85 -15Q-69 -20 -49 -21L-68 -1L-73 16Q-43 2 -34 -19Z', R, 4) +
        ln('M-68 -28L-48 -30', 3, G),
      0,
      0,
      1,
      flutter * 0.35
    )
  }
  out += tuftEar(d, 1, opts.earAngles?.[1] ?? -flutter * 0.62) + tuftEar(d, -1, opts.earAngles?.[0] ?? flutter * 0.8)
  out += p(face, fur, 5.2) + within(face, markings(d)) + ln(face, 5.2)
  // Mèches de liaison entre le front et l'oreille
  if (j === 7) out += twin(c(-56, -10, 5.4, G, 2.6) + p('M-56 -6L-49 4L-56 17L-63 4Z', '#42E2CF', 2.5))
  if (detail) out += nekoFace(d, m, portrait) + headdress(d, m, flutter)
  return out
}
export function portrait(d, m = 'neutral', sz = 192, i = 0) {
  let k = sz / [188, 127, 238, 129, 138, 146, 146, 173][d.idx],
    y = sz / 2 + k * [18, 8, 19, 8, 4, 12, 8, 13][d.idx]
  return at(
    drawHead(d, m, { portrait: true, flutter: sin(i * PI * 0.5) * 5 }),
    sz * 0.5 + (d.idx === 0 ? sz * 0.05 : 0),
    y,
    k,
    m === 'hurt' ? -5 : m === 'happy' ? -4 : m === 'ko' ? 5 : 0
  )
}
