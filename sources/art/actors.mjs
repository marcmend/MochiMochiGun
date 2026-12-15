import {
  I,
  R,
  P,
  G,
  B,
  M,
  C,
  D,
  WHITE,
  S,
  H,
  L,
  min,
  max,
  sin,
  cos,
  PI,
  rad,
  tx,
  p,
  ln,
  e,
  box,
  c,
  gr,
  at,
  rot,
  twin,
  within,
  spark,
  star,
  heart,
  sakura,
  pad,
  round,
  abs
} from './core.mjs'
import { knot, bell, omamori, yarn, sleeping, bolt } from './motifs.mjs'
import { tone, drawHead } from './faces.mjs'
import { anims } from './design.mjs'
import { strikePose, strikeLayers } from './striking.mjs'
const blush = '#FF98AD'
export function tail(d, t = 0, kind = 'idle') {
  const { idx: j, mark, fur, cream, shade, pattern } = d,
    fluff = [0, 5, 6].includes(j)
  let w = j === 4 ? 20 : j === 7 ? 10 : 14
  let swing = kind === 'walk' ? t * 17 : t * 10
  let s = ''
  if (fluff) {
    const path =
      'M-17 -21Q-37 -2 -67 -19L-64 -25L-82 -30L-76 -34C-101 -50 -104 -78 -86 -97L-82 -88L-72 -103L-66 -92L-59 -97Q-45 -83 -53 -63Q-62 -41 -23 -51Z'
    s =
      p(path, fur, 5) +
      within(
        path,
        p('M-100 -48Q-69 -20 -56 -28L-58 -35Q-27 -25 -21 -52L-11 -7H-83Z', shade) +
          p('M-96 -55L-87 -63L-83 -56L-76 -69L-68 -60L-61 -69L-49 -65L-44 -112H-102Z', j === 6 ? mark : cream) +
          (([0].includes(j) && pattern === 'race') || pattern === 'tigre'
            ? p('M-104 -55L-67 -47L-91 -43ZM-79 -38L-54 -37L-77 -31Z', mark)
            : '')
      ) +
      ln(path, 5)
  } else {
    let path = 'M-18 -26C-52 -7 -79 -40 -70 -61Q-65 -74 -75 -84'
    if (j === 4) path = 'M-14 -30Q-45 -17 -65 -36Q-82 -50 -68 -64'
    if (j === 7) path = 'M-18 -29C-69 -2 -92 -53 -72 -72Q-55 -89 -55 -71'
    let fill = pattern === 'colorpoint' || (j === 1 && pattern === 'race') ? mark : fur
    s = ln(path, w + 10, I) + ln(path, w, fill)
    if (j === 3 && pattern === 'race') {
      s += ln('M-71 -68L-73 -81', w - 1, mark) + ln('M-77 -57L-64 -54M-73 -37L-62 -42M-56 -26L-49 -37', 5, mark)
    } else if (j === 7) s += ln('M-75 -35L-68 -40M-78 -42L-71 -46M-59 -79L-64 -70', 3, shade)
    else s += ln('M-67 -49Q-68 -36 -52 -32', 3, shade)
    if (pattern === 'tigre') {
      let d =
        j === 4
          ? 'M-82 -49L-61 -46M-68 -29L-55 -43M-43 -17L-41 -39'
          : j === 7
            ? 'M-90 -63L-67 -55M-80 -38L-68 -44M-60 -19L-57 -36M-70 -85L-58 -75'
            : 'M-77 -57L-64 -54M-73 -37L-62 -42M-56 -26L-49 -37'
      s += ln(d, 5.4, mark)
    }
  }
  return rot(s, swing, -24, -27)
}
function limb(x0, y0, x1, y1, w, f, sh, kind = 'normal', outline = 5) {
  let d = 'M' + x0 + ' ' + y0 + 'L' + x1 + ' ' + y1
  let dx = x1 - x0,
    dy = y1 - y0
  let s = ln(d, w + outline * 2, I) + ln(d, w, f)
  if (kind === 'raised' || kind === 'reach') {
    let len = Math.hypot(dx, dy),
      angle = (Math.atan2(dy, dx) * 180) / PI,
      r = w * 0.55
    let d1 =
      'M0 ' +
      -r +
      'Q' +
      len / 2 +
      ' ' +
      -r * 1.1 +
      ' ' +
      len +
      ' ' +
      -r * 1.19 +
      'C' +
      (len + 1.58 * r) +
      ' ' +
      -r * 1.21 +
      ' ' +
      (len + 1.73 * r) +
      ' ' +
      r * 1.21 +
      ' ' +
      len +
      ' ' +
      r * 1.21 +
      'Q' +
      len * 0.68 +
      ' ' +
      r * 1.22 +
      ' 0 ' +
      r +
      'A' +
      r +
      ' ' +
      r +
      ' 0 0 1 0 ' +
      -r +
      'Z'
    let sh1 =
      'M-10 2Q' +
      len * 0.6 +
      ' ' +
      r * 1.12 +
      ' ' +
      (len + r * 0.9) +
      ' ' +
      r * 0.52 +
      'L' +
      (len + r * 0.8) +
      ' 19L-10 22Z'
    let ink = p(d1, f, outline) + within(d1, p(sh1, sh)) + ln(d1, outline)
    if (kind !== 'raised')
      ink += ln('M' + (len + 4) + ' -3L' + (len + 10) + ' -3M' + (len + 4) + ' 3L' + (len + 10) + ' 3', 1.8)
    return (
      at(ink, x0, y0, 1, angle) +
      (kind === 'raised' ? at(pad(0, 0, r * 0.93, f === blush ? '#EC647B' : blush), x1, y1, 1, -17) : '')
    )
  }
  return s + ln('M' + (x1 - 4) + ' ' + (y1 + 5) + 'l2 -3M' + (x1 + 2) + ' ' + (y1 + 6) + 'l2 -3', 1.8, I)
}
function feet(d, x, y, side, tilt = 0, fly = false) {
  const { idx: j, mark, fur, pattern, cream, shade } = d
  let f = pattern === 'colorpoint' || (pattern === 'race' && (j === 1 || j === 6)) ? mark : fur
  if (pattern === 'tuxedo' || j === 0 || j === 5) f = cream
  let leg =
    ln('M' + side * 15 + ' -25L' + x + ' ' + (y - 14.2), 28, I) +
    ln('M' + side * 15 + ' -25L' + x + ' ' + (y - 14.2), 18, side < 0 ? shade : fur)
  let base = 'M-11 -18Q-1 -24 9 -20Q19 -17 18 -8Q17 -2.5 9 -2.5H-8Q-15 -3 -14 -9Z'
  let sock = p(base, f, 5) + ln('M11 -4L11 -9M5 -4L5 -8', 1.9)
  if (fly) sock = e(0, -11, 15, 12, f, 4.7) + pad(1, -11, 11, P, 7)
  return leg + at(sock, x, y, 1, tilt)
}
function torso(d) {
  let { idx: j, fur, shade, mark, cream, pattern } = d
  let body = 'M-18 -80Q-36 -69 -32 -37Q-48 -15 -19 -13L12 -12Q35 -14 29 -41L24 -76Z'
  if (j === 4) body = 'M-34 -78Q-56 -56 -48 -23Q-42 -8 19 -13Q49 -16 47 -44Q44 -71 28 -78Z'
  if ([1, 2, 7].includes(j)) body = 'M-21 -81L-24 -42Q-36 -20 -20 -15L8 -14Q32 -17 22 -43L21 -76Z'
  let art =
    p(body, fur, 5) +
    within(
      body,
      p('M-57 -87H38L37 -65Q0 -53 -18 -54L-23 -29Q-4 -24 29 -29V-6H-61Z', shade) +
        p(
          'M-2 -69Q-10 -52 -7 -35Q-3 -18 13 -18Q33 -22 27 -61Z',
          pattern === 'tuxedo' || ![2, 7].includes(j) ? cream : fur
        ) +
        (j === 3 && pattern === 'race'
          ? c(-19, -36, 5, mark) + c(-22, -45, 3, mark)
          : pattern === 'tigre'
            ? p('M-42 -54L-5 -50L-42 -45ZM-39 -36L-16 -32L-42 -29Z', mark)
            : pattern === 'calico'
              ? e(-20, -37, 12, 16, mark) + e(15, -40, 15, 11, d.calico)
              : '')
    ) +
    ln(body, 5)
  if (j === 0) {
    let mane =
      'M-41 -86L-50 -54L-39 -54L-42 -42L-29 -44L-25 -31L-17 -34L-4 -21L2 -28L14 -23L19 -38L31 -35L30 -50L40 -49L32 -77Z'
    art +=
      p(mane, cream, 4.6) +
      p('M-43 -72L-44 -59L-36 -61L-30 -49L-26 -51L-10 -44L-10 -55L1 -40L9 -50L20 -46L28 -68Z', shade) +
      ln('M-9 -38L-3 -33L1 -39', 2.2, mark) +
      bell(8, -48, 0.42, 5)
  }
  if (j === 1)
    art +=
      p('M-31 -66L-71 -55L-57 -47L-69 -37Q-37 -42 -17 -58Z', B, 4) +
      p('M-28 -70L-26 -58Q-2 -50 24 -61L26 -73Z', '#225197', 4) +
      ln('M-27 -61Q-4 -56 8 -61', 3, C) +
      box(-13, -55, 19, 10, 3, I) +
      ln('M-9 -50H2', 3, C) +
      p('M-24 -31L26 -33L22 -23L-24 -20Z', B, 3)
  if (j === 2) {
    art +=
      ln('M-35 -69C-42 -29 29 -24 34 -67', 12, I) +
      ln('M-35 -69C-42 -29 29 -24 34 -67', 5, '#4EE3C1') +
      twin(
        at(
          box(-10, -16, 20, 32, 8, I, 2) +
            box(-9, -12, 14, 24, 5, '#5CF3BC', 2.8) +
            c(-2, 1, 5, I) +
            c(-2, 1, 1.8, C),
          -25,
          -56,
          1,
          -19
        )
      ) +
      ln('M-17 -44Q-16 -18 -2 -24Q14 -31 7 -39', 2.4, I)
  }
  if (j === 3)
    art +=
      p('M-39 -77Q0 -65 33 -74L28 -58L13 -42L-23 -57Z', R, 4) +
      p('M-21 -65L9 -50L18 -56L10 -48Z', D) +
      pad(14, -56, 7, S, 21)
  if (j === 4)
    art +=
      p('M-49 -44Q5 -32 48 -46L46 -26L25 -23L20 -10H-10L-15 -23L-48 -27Z', B, 5) +
      ln('M-37 -34Q0 -28 40 -35', 3, G) +
      knot(2, -28, 0.29, G, 8)
  if (j === 5)
    art +=
      p('M-31 -77L27 -78L49 -19Q1 -2 -48 -22Z', P, 4) +
      p('M-24 -68L21 -26H1L-31 -59ZM31 -59L-2 -30H-18L22 -69Z', S, 2.4) +
      box(-35, -43, 71, 16, 5, D, 3.8) +
      sakura(8, -35, 12, G, 2) +
      sakura(-24, -21, 6, S, 1)
  if (j === 6)
    art +=
      ln('M-31 -71Q-39 -42 -53 -37', 17, I) +
      ln('M-31 -71Q-39 -42 -53 -37', 11, P) +
      p('M-41 -73Q-53 -52 -31 -52Q-25 -45 -14 -47Q-1 -38 14 -47Q44 -43 34 -68Z', '#FFB9CD', 4.6) +
      e(-52, -30, 10, 10, '#FFE9EE', 3.3) +
      sakura(5, -56, 9, S, 2)
  if (j === 7)
    art +=
      p('M-32 -75Q0 -69 27 -76L35 -51Q-2 -21 -36 -51Z', G, 4.6) +
      ln('M-31 -58Q-1 -34 29 -58', 7, '#177E8B') +
      ln('M-13 -50L-16 -58M18 -50L20 -57', 3.4, G) +
      p('M3 -56L14 -44L3 -31L-8 -44Z', '#42E2CE', 3.2)
  return art
}
function bandana(d, sinT) {
  if (d.idx !== 3) return ''
  return rot(
    p('M-28 -62Q-38 -79 -69 -73L-87 -85L-75 -52L-59 -56Q-63 -50 -82 -32Q-55 -29 -28 -62Z', R, 4.2) +
      p('M-80 -77L-56 -67L-33 -63L-74 -61Z', D) +
      ln('M-74 -71L-71 -57M-71 -37L-66 -44', 3, G),
    sinT * 9,
    -26,
    -60
  )
}
export function choreography(d, id, i) {
  const j = d.idx,
    anim = anims.find((a) => a.id === id) || { count: 1 }
  const n = anim.count,
    t = (i / n) * PI * 2,
    s = sin(t),
    q = cos(t),
    b = sin((PI * i) / (n - 1 || 1))
  let a = {
    mouth: 'neutral',
    stretch: 1,
    squash: 1,
    size: d.size,
    lean: 0,
    turn: 0,
    ear: s * 1.6,
    x: 0,
    y: 0,
    headX: 6,
    headY: j === 0 ? -97 : j === 4 ? -107 : j === 2 ? -100 : -101,
    hangle: 0,
    hk: 1,
    tail: s,
    hand: [43, -53],
    other: [-24, -36],
    front: 'reach',
    back: 'normal',
    foot1: [-20, 0],
    foot2: [20, 0],
    charm: '',
    extra: '',
    fx: '',
    air: false
  }
  if (id === 'idle') {
    a.headY += round(q * 1.55)
    a.hand[1] += round(q * 1.4)
    a.other[1] += round(q * 1.6)
    if (i === 4) a.mouth = 'blink'
  }
  if (id === 'walk') {
    a.lean = 5
    a.headY -= round(abs(s) * 3)
    a.hand = [38 + 6 * q, -54 + 4 * s]
    a.foot1 = [-17 + 13 * q, min(0, s * 13)]
    a.foot2 = [18 - 13 * q, min(0, -s * 13)]
    a.other = [-28 - 14 * q, -43 + 6 * q]
    a.ear = 4 * s
  }
  if (id === 'jump-start') {
    a.stretch = [0.81, 1.09][i]
    a.squash = [1.11, 0.94][i]
    a.lean = [10, 4][i]
    a.mouth = 'focus'
    a.other = [-48, -46 - i * 42]
  }
  if (id === 'jump-land') {
    a.stretch = [0.88, 0.76, 1][i]
    a.squash = [1.08, 1.16, 1][i]
    a.lean = [5, 11, 0][i]
    a.mouth = i === 1 ? 'blink' : 'neutral'
    a.hand = [42, -47 - i * 3]
  }
  if (id === 'jump-air') {
    a.lean = i ? 12 : -6
    a.foot1 = [-24, -11 * i, -15]
    a.foot2 = [29, -13 + i * 11, 15]
    a.hand = [46, -53 + i * 4]
    a.other = [-41, -68 + 24 * i]
    a.ear = j === 2 ? [-19, -26][i] : i ? 12 : -8
    a.y = -6
    a.air = true
  }
  if (id === 'aim') {
    a.mouth = 'focus'
    a.lean = 4
    a.hand = [54, -58 + i]
    a.other = [-14, -46]
    a.hangle = 4
    a.headY += 3
    a.tail = 0.7 * i
  }
  if (id === 'shoot') {
    let k = [0.5, 1, 0.48, 0][i]
    a.mouth = i === 1 ? 'blink' : 'fierce'
    a.lean = -12 * k
    a.squash = 1 + 0.07 * k
    a.stretch = 1 - 0.06 * k
    a.hand = [48 - 10 * k, -54 - 6 * k]
    a.hangle = -4 * k
    a.other = [-26 - k * 14, -39 - k * 9]
    a.tail = -1.2 * k
  }
  if (id === 'hit') {
    a.mouth = i === 1 ? 'ko' : 'hurt'
    a.lean = [-5, -13, -4][i]
    a.hangle = [-5, 13, 5][i]
    a.stretch = [0.97, 0.91, 1][i]
    a.hand = [40, -44 + i * 4]
    a.ear = 11 * s
    a.other = [-52, -79]
    a.extra = star(-54, -143, 13, 6, 5, G, 3) + spark(64, -103, 10, H, 2.5)
  }
  if (id === 'knockback') {
    a.mouth = i === 2 ? 'ko' : 'scream'
    a.turn = 60 * i
    a.y = -20
    a.size *= j === 2 ? 0.86 : 0.91
    a.other = [-55, -62 - 21 * q]
    a.hand = [58, -52 + 22 * q]
    a.front = a.back = 'raised'
    a.air = true
    a.foot1 = [-28, -5 + 4 * s]
    a.foot2 = [25, -12 - 9 * s]
    a.ear = 6 * s
  }
  if (id === 'fall') {
    a.mouth = 'scream'
    a.hand = [68, -113 + 16 * s]
    a.other = [-69, -108 - 13 * s]
    a.front = a.back = 'raised'
    a.air = true
    a.foot1 = [-19, -4 + 5 * s]
    a.foot2 = [19, -8 - 9 * s]
    a.ear = 4 * q
    a.lean = 4 * s
    a.size *= 0.96
  }
  if (id === 'stuck') {
    a.headY += 5 * q
    a.hangle = 4 * q
    a.tail = s + 0.37 * q
    a.mouth = i % 2 ? 'fierce' : 'panic'
    a.squash = 1 + 0.03 * s
    a.lean = 6 * s
    a.other = [-36, -49 + 9 * s]
    a.hand = [42, -44 - 11 * s]
    a.extra =
      p(
        'M-56 -3Q-72 -8 -55 -20Q-41 -26 -44 -54Q-45 -72 -34 -63Q-24 -57 -31 -43Q-35 -29 -17 -37Q-8 -42 -6 -27Q4 -17 18 -44Q26 -55 31 -43L44 -58Q51 -56 47 -42Q39 -30 53 -23Q74 -3 46 -3Z',
        '#FFFFFF',
        4.5
      ) +
      p('M-51 -10Q-31 -9 -27 -22Q-24 -8 -5 -20Q15 -4 46 -19L54 -7H-45Z', '#F7DCEB') +
      e(55, -56 + 8 * s, 5, 8, WHITE, 3)
  }
  if (id === 'respawn') {
    a.mouth = i === 5 ? 'happy' : 'shock'
    a.size = min(1, d.size) * (0.68 + 0.03 * i)
    a.y = -8 + i * 1.6
    a.hand = [55, -94]
    a.other = [-54, -94]
    a.air = i !== 5
    a.front = a.back = 'raised'
    a.foot1 = [-20, -6 + i]
    a.foot2 = [21, -1 - i]
    if (i === 5) a.foot1 = [-20, 0]
    a.ear = s * 3
    const top = -237 + i * 7
    a.charm =
      ln('M-54 -94L-84 ' + (top + 11) + 'M55 -94L85 ' + (top + 11), 4) +
      at(
        p('M-94 15C-92 -61 91 -62 94 15Q62 -4 44 14Q23 -2 0 14Q-22 -2 -43 14Q-73 -3 -94 15Z', R, 5) +
          p('M-70 3Q-59 -34 -13 -36Q-36 -26 -42 10ZM70 3Q59 -34 13 -36Q36 -26 42 10Z', S) +
          omamori(0, -14, 0.66, D, 5),
        0,
        top,
        1,
        3 * s
      )
  }
  if (id === 'taunt') {
    a.hangle = [-9, -6, -13, 8, -2, 7, 9, -3][j] * b
    a.mouth = i === 0 ? 'neutral' : ['wink', 'smug', 'laugh', 'fierce', 'bored', 'smug', 'sleep', 'focus'][j]
    a.lean = [-5, -3, 6, 5, -6, 4, -5, 0][j] * b
    a.other = [-24 - b * [31, 9, 38, 31, 20, 29, 17, 34][j], -42 - b * [36, 24, 34, 10, 16, 28, 5, 31][j] + 8 * s]
    a.back = 'raised'
    a.ear = j === 2 ? 14 * s : 4 * q
    a.hand = [44, -53 + 7 * b]
    a.tail = s * 1.4
    a.extra = [
      spark(-64, -94, 13 + 4 * s, G, 3),
      spark(-29, -105, 10 + 4 * s, C, 2),
      at(ln('M-5 -1V-27L13 -29V-6', 5) + e(-11, 0, 9, 6, C, 3) + e(7, -4, 9, 6, G, 3), 74, -108 + 12 * q),
      bolt(-62, -76, 0.4, H, 14),
      p('M-52 -63Q-78 -66 -77 -77Q-80 -93 -62 -89Q-47 -87 -52 -63Z', WHITE, 3),
      spark(65, -136, 12, G, 2.5) + spark(75, -114, 7, P, 2),
      heart(-68, -98 + 6 * s, 16, P, 3),
      star(58, -67, 19, 8, 6, G, 3)
    ][j]
    if (!i || i === 7) a.extra = ''
  }
  if (id === 'victory') {
    a.mouth = i === 4 ? 'wink' : 'happy'
    a.hangle = 6 * s
    a.lean = 5 * s
    a.hand = [62, -91 + 22 * s]
    a.other = [-62, -92 - 22 * s]
    a.front = a.back = 'raised'
    a.foot1 = [-20, -12 * max(0, s)]
    a.foot2 = [20, 12 * min(0, s)]
    a.headY -= 4 * abs(s)
    a.ear = 4 * s
    a.stretch = 1 - 0.04 * q
    a.extra = spark(-65, -132, 8 + 4 * s, G, 2) + spark(70, -137, 10 - 4 * s, H, 2.5) + star(-49, -14, 9, 4, 5, P, 2)
  }
  if (id === 'defeat') {
    a.mouth = 'cry'
    a.lean = 8
    a.headY += 12
    a.hangle = 3 * s
    a.stretch = 0.8 + 0.03 * q
    a.squash = 1.09
    a.hand = [44, -29]
    a.other = [-31, -24]
    a.ear = -6
    a.tail = -1
    a.extra = twin(at(p('M-41 0Q-59 21 -45 21Q-31 21 -41 0Z', '#74DBEA', 3), 0, -73 + 6 * s))
  }
  if (id === 'sleepy') {
    a.stretch = 0.75 + 0.04 * s
    a.lean = 5
    a.mouth = i ? 'sleep' : 'bored'
    a.headY += 16
    a.hangle = 8 + 3 * s
    a.hand = [33, -23]
    a.other = [-22, -27]
    a.extra = sleeping(50 + 6 * q, -113 + 5 * s + 3 * q, 0.421 + 0.054 * q)
    a.tail = -1 + 0.25 * s + 0.18 * q
  }
  if (id === 'melee') strikePose(d, a, i)
  if (j === 2) {
    a.squash = min(a.squash, 1.018)
    a.lean *= 0.74
    a.headX -= 3
    if (id === 'shoot' && i === 1) a.lean = -5
  }
  return a
}
export function parts(d, a, id = 'idle', prop = null) {
  let { idx: j, mark, cream, fur, shade, pattern } = d
  let sx = Math.tan(rad(a.lean)),
    xoff = (y) => -y * sx
  const joint = ([x, y]) => [x + xoff(y), y]
  let [hx, hy] = joint(a.hand),
    [ox, oy] = joint(a.other)
  let pawTone =
    pattern === 'colorpoint' || (pattern === 'race' && (j === 1 || j === 6))
      ? mark
      : [0, 5].includes(j) || pattern === 'tuxedo'
        ? cream
        : fur
  const attack = id === 'melee' ? strikeLayers(d, a, joint, prop, pawTone) : null
  let inside =
    a.charm +
    (attack?.under || '') +
    tail(d, a.tail, id) +
    (attack?.propBack || '') +
    bandana(d, a.tail) +
    feet(d, ...a.foot1.slice(0, 2), -1, a.foot1[2] || 0, a.air) +
    feet(d, ...a.foot2.slice(0, 2), 1, a.foot2[2] || 0, a.air)
  const farArm = limb(-18 + xoff(-56), -55, ox, oy, j === 4 ? 24 : 18, pawTone, shade, a.back)
  if (!attack?.both) inside += farArm
  inside += gr(torso(d), 'skewX(' + -a.lean + ')')
  let head = joint([a.headX, a.headY])
  let hold = limb(14 + xoff(-57), -57, hx, hy, attack?.frontWidth ?? (j === 4 ? 24 : 18), pawTone, shade, a.front)
  const sweepBehind = attack?.both && j === 6 && a.index === 3
  let inFront = ['victory', 'fall', 'respawn', 'taunt', 'melee'].includes(id) && !sweepBehind
  if (!inFront) inside += hold
  if (sweepBehind) inside += farArm
  inside += at(
    drawHead(d, a.mouth, { flutter: a.ear, earAngles: a.earAngles }),
    ...head,
    a.hk,
    a.hangle + a.lean * 0.42
  )
  if (attack?.both && !sweepBehind) inside += farArm
  if (inFront) inside += hold
  if ((id === 'victory' || id === 'fall' || id === 'taunt') && a.back === 'raised')
    inside += at(e(0, 0, 12, 12, pawTone, 4.2) + pad(0, 0, 9.5, j === 7 ? '#E86A90' : blush, -18), ox, oy)
  return {
    inside: inside + (attack?.over || '') + a.extra,
    grip: attack?.grip ?? [hx, hy],
    head,
    prop: attack?.transform
  }
}
export function sprite(spec, id = 'idle', i = 0, pattern = null, fit = 1, toy = null) {
  const d = tone(spec, pattern),
    a = choreography(d, id, i)
  a.size *= fit
  const { inside, grip, head, prop } = parts(d, a, id, toy)
  const px = 128 + a.x,
    py = 224 + a.y,
    kx = tx(a.size * a.squash),
    ky = tx(a.size * a.stretch)
  function toWorld(x, y) {
    let angle = rad(a.turn),
      circ = id === 'knockback' ? -85 : 0
    return [
      round(px + kx * (x * cos(angle) - (y - circ) * sin(angle))),
      round(py + ky * (circ + x * sin(angle) + (y - circ) * cos(angle)))
    ]
  }
  return {
    art: at(rot(inside, a.turn, 0, -85), px, py, kx, 0, ky),
    head: toWorld(...head),
    grip: toWorld(...grip),
    prop,
    tilt: a.turn + a.hangle + a.lean * 0.42,
    scale: tx(a.size * a.hk)
  }
}
export function fullArt(spec, id = 'full', animate) {
  const d = tone(spec),
    j = d.idx,
    a = choreography(d, 'idle', 0)
  Object.assign(a, {
    hangle: [-6, 5, -11, -6, -2, 7, -4, -4][j],
    hand: [
      [56, -53],
      [50, -54],
      [54, -56],
      [63, -48],
      [54, -42],
      [57, -31],
      [47, -45],
      [56, -49]
    ][j],
    other: [-49, -58],
    back: 'raised',
    tail: 0.55,
    mouth: ['neutral', 'focus', 'neutral', 'fierce', 'neutral', 'neutral', 'neutral', 'neutral'][j],
    foot1: [-25, 0],
    foot2: [25, 0],
    lean: [-3, 6, 5, 9, 0, -4, 4, 0][j]
  })
  if (j === 0) {
    a.other = [-60, -50]
    a.hand = [32, -35]
    a.front = 'reach'
  }
  if (j === 1) {
    a.other = [-21, -34]
    a.back = 'normal'
    a.hand = [22, -41]
  }
  if (j === 2) {
    a.other = [-54, -65]
    a.hand = [43, -53]
    a.front = 'raised'
  }
  if (j === 3) {
    a.other = [-37, -36]
    a.hand = [57, -55]
    a.front = 'raised'
    a.foot1 = [-29, -11, -17]
    a.foot2 = [20, 0]
  }
  if (j === 4) {
    a.other = [-51, -41]
    a.front = 'raised'
  }
  if (j === 5) {
    a.other = [-53, -44]
    a.hand = [29, -48]
    a.front = 'raised'
  }
  if (j === 6) {
    a.other = [-26, -36]
    a.hand = [12, -44]
    a.back = 'normal'
    a.front = 'reach'
  }
  if (j === 7) {
    a.other = [-52, -51]
    a.front = 'reach'
  }
  if (animate) animate(a)
  let { inside } = parts(d, a, 'taunt')
  if (j === 0) {
    inside =
      ln('M42 -49C96 -59 87 -9 63 -16S63 -41 92 -18', 6, I) +
      ln('M42 -49C96 -59 87 -9 63 -16S63 -41 92 -18', 3.3, R) +
      inside +
      yarn(54, -49, 24, R, '#FFB058', 4, -12) +
      spark(76, -85, 8, H, 2) +
      spark(-68, -110, 7, G, 2)
  }
  if (j === 1) {
    inside =
      p('M-16 -60C-45 -34 -71 -83 -99 -59Q-81 -59 -68 -39L-89 -38Q-61 -14 -40 -31L-8 -50Z', B, 5) +
      ln('M-75 -48L-48 -39L-26 -45', 3, C) +
      inside +
      spark(-1, -101, 10, C, 1.8) +
      spark(-9, -113, 4, S) +
      ln('M-37 -101L7 -103', 1, WHITE) +
      p('M14 -63L31 -58L34 -49L18 -52Z', B, 3) +
      ln('M18 -59L28 -55', 2.4, C)
  }
  if (j === 2) {
    inside +=
      at(ln('M-5 -1V-27L13 -29V-6', 5) + e(-11, 0, 9, 6, C, 3) + e(7, -4, 9, 6, G, 3), 71, -56, 0.82, 8) +
      at(ln('M0 0V-21L11 -14', 5) + e(-5, 0, 8, 6, P, 3), -87, -42, 0.86, -22) +
      spark(-74, -148, 6, S, 1.5) +
      spark(65, -103, 8, H, 2)
  }
  if (j === 3)
    inside =
      p('M-27 -68Q-69 -94 -99 -80L-83 -71L-97 -64Q-60 -59 -33 -44Z', R, 4) +
      inside +
      at(ln('M-7 0L5 0M-6 7L5 7M-8 -7H4', 3.6), 37, -57, 1, 86) +
      twin(spark(-70, -114, 7, G, 2)) +
      p('M62 -83L78 -108L82 -101L91 -106L81 -89L74 -92Z', G, 2.4)
  if (j === 4) inside += ln('M-52 -47L-43 -45M43 -48L47 -56', 3.5, G) + twin(spark(-69, -103, 7, G, 2))
  if (j === 5)
    inside +=
      twin(sakura(-68, -91, 10, P, 1.8, I, G, 26)) +
      spark(57, -143, 10, H, 2) +
      spark(-36, -157, 7, S, 2) +
      knot(-22, -36, 0.18, D, 11, 0)
  if (j === 6)
    inside +=
      heart(62, -134, 14, P, 3, I, 15) + heart(-50, -165, 7, P, 2, I, -17) + sakura(-24, -55, 11, P, 1.8, I, G, 31)
  if (j === 7)
    inside +=
      at(
        p('M0 -21L21 0L0 21L-21 0Z', G, 3) + p('M0 -13L12 0L0 13L-12 0Z', '#3DE5D2', 2) + spark(1, -5, 7, WHITE),
        72,
        -86,
        0.77
      ) + spark(-62, -82, 8, H, 2)
  return inside
}
