import {
  I,
  R,
  G,
  B,
  M,
  C,
  WHITE,
  S,
  H,
  L,
  mix,
  p,
  ln,
  e,
  box,
  c,
  at,
  rot,
  twin,
  clip,
  within,
  spark,
  pad,
  series,
  label,
  JP,
  TITLE
} from './core.mjs'
export function knot(x, y, k = 1, f = R, sw = 5, a = 0) {
  let loop = 'M-5 -3 C-28 -29 -55 -34 -64 -10 C-73 19 -44 32 -5 5 L-11 0 Q-50 13 -46 -6 Q-43 -17 -5 3Z'
  return at(
    twin(p(loop, f, sw) + ln('M-54 -12Q-44 -28 -21 -7', sw * 0.4, '#FFFFFF55')) +
      c(0, 0, 13, G, sw) +
      spark(-4, -5, 6),
    x,
    y,
    k,
    a
  )
}
export function tassel(x, y, k = 1, f = R, sw = 4, a = 0) {
  return at(
    p('M-10 7Q-21 25 -21 54Q-7 65 21 54 Q21 25 10 7Z', f, sw) +
      ln('M-8 54L-6 28M4 57L3 33M13 54L10 41', sw * 0.65) +
      box(-13, -3, 26, 15, 7, G, sw) +
      ln('M-7 1H-3', sw * 0.6, WHITE),
    x,
    y,
    k,
    a
  )
}
export function bell(x, y, k = 1, sw = 4) {
  return at(
    c(0, 0, 26, G, sw) +
      p('M-24 5Q-16 20 -4 18Q15 18 22 3Q19 27 -3 24Q-20 23 -24 5', '#DB7833') +
      ln('M-26 -2Q-4 -9 26 -2M0 10V25', sw * 0.9) +
      c(0, 7, 5, I) +
      e(-8, -14, 8, 4, WHITE),
    x,
    y,
    k
  )
}
export function omamori(x, y, k = 1, color = R, sw = 5, broken = false, face = true) {
  let base = 'M-17 -41H17L32 -26V39Q32 47 24 47H-24Q-32 47 -32 39V-26Z'
  let grab = twin(ln('M-1 -39C-36 -64 -8 -74 0 -41', sw * 1.6) + ln('M-1 -39C-36 -64 -8 -74 0 -41', sw * 0.6, G))
  let art =
    grab +
    p(base, color, sw) +
    p('M-30 20L30 -5V39Q30 45 21 45H-21Q-30 45 -30 39Z', '#1B1B2F29') +
    ln('M-24 -20V38H24V-20', sw * 0.5, H) +
    knot(0, -29, 0.32, H, sw * 1.85)
  if (face) art += pad(0, 10, 19, H, -9)
  if (broken) {
    let edge = 'L-34 2L-18 12L-7 -4L6 10L18 -8L34 -1'
    let top = 'M-60 -80' + edge + 'L60 -80Z',
      bottom = 'M-60 70' + edge + 'L60 70Z'
    art =
      at(within(top, art) + ln(edge.replace(/^L/, 'M'), sw), -4, -3, 1, -9) +
      at(within(bottom, art) + ln(edge.replace(/^L/, 'M'), sw), 5, 4, 1, 13)
  }
  return at(art, x, y, k)
}
export function yarn(x, y, r, f = '#F35268', hi = '#FFB6A8', sw = 5, angle = 0) {
  const sh = mix(f, I, 0.32)
  return at(
    c(0, 0, 50, f, (sw * 50) / r) +
      clip(
        c(0, 0, 49, I),
        p('M-60 6Q-7 52 41 -24L60 5L49 55H-50Z', sh) +
          ln(
            'M-50 -40Q-31 -8 16 15M-56 -27Q-34 4 3 21M-49 -7Q-37 13 -10 28M-42 14L-25 34M-10 51Q19 13 59 12M-30 51Q-4 12 60 -2M11 53Q26 33 60 26M-37 -46Q-15 -13 28 9M-14 -53Q9 -22 43 2M8 -55Q30 -29 56 -14',
            5,
            hi
          ) +
          ln('M-2 -59Q-4 -15 -45 -3M11 -52Q11 -20 -12 -10M22 -45Q26 -31 17 -19', 7, sh)
      ) +
      c(-28, -20, 6, WHITE) +
      c(-17, -28, 3, WHITE),
    x,
    y,
    r / 50,
    angle
  )
}
export function sushi(x, y, k = 1, a = 0) {
  return at(
    box(-45, -8, 90, 35, 13, S, 5) +
      p('M-44 9Q-19 20 41 8Q41 25 32 25H-33Q-41 24 -44 9', '#DFD1C9') +
      p('M-54 1C-54 -24 -34 -29 -12 -29H23Q49 -29 54 -6Q56 0 42 -3Q-6 -9 -45 7Q-55 11 -54 1Z', '#FF6F56', 5) +
      ln('M-42 -1Q-37 -16 -22 -23M-24 -8Q-21 -19 -9 -26M26 -9L32 -22', 4, '#FFC091') +
      p('M-5 -29H14L19 27H1Z', I) +
      p('M1 -26H10L10 -10L4 -9Z', '#526376') +
      spark(-34, -29, 12, H, 2),
    x,
    y,
    k,
    a
  )
}
export function vein(x, y, k = 1, col = R) {
  return (
    at(twin(twin(p('M-4 -25 Q-3 -5 -25 -4 Q-12 -11 -14 -19Z', col, 2, I)) + ''), x, y, k) +
    at(rot(twin(p('M-4 -25 Q-3 -5 -25 -4 Q-12 -11 -14 -19Z', col, 2, I)), 180), x, y, k)
  )
}
export function sleeping(x, y, k = 1) {
  return at(
    label('Z', 0, 0, 40, B, TITLE, { stroke: 3, line: WHITE, angle: 13 }) +
      label('Z', 34, -39, 56, B, TITLE, { stroke: 4, line: WHITE, angle: -10 }) +
      label('Z', 70, -101, 75, B, TITLE, { stroke: 5, line: WHITE, angle: 12 }),
    x,
    y,
    k
  )
}
export function carp(x, y, k = 1, power = 2, main = R) {
  let z = power === 0 ? 36 : power === 1 ? 17 : 0
  let tail =
    'M14 -26Q58 -35 105 ' +
    (z - 15) +
    'L138 ' +
    (z - 29) +
    'L127 ' +
    z +
    'L138 ' +
    (z + 29) +
    'L105 ' +
    (z + 17) +
    'Q45 41 14 26Z'
  let s =
    p(tail, main, 5) +
    within(
      tail,
      ln('M45 -26Q64 -3 44 30', 6, WHITE) +
        series(4, (i) =>
          at(ln('M0 -25Q15 -15 1 -5Q15 6 0 16Q13 24 -1 34', 4, WHITE), 58 + i * 15, ((i + 1) * z) / 5)
        ) +
        ln('M22 18Q52 29 108 ' + (z + 8), 5, G)
    ) +
    e(11, 0, 8, 27, S, 5) +
    c(32, -4, 12, WHITE, 4) +
    c(30, -5, 7, I) +
    c(28, -8, 2, WHITE) +
    p('M46 7L65 14L48 20Z', G, 3)
  return at(s, x, y, k)
}
export function lantern(x, y, k = 1, color = R, sw = 5, kanji = '') {
  let d = 'M-23 -43C-49 -37 -50 31 -24 43H24C50 31 49 -37 23 -43Z'
  return at(
    ln('M0 -70V-44M0 42V67', sw) +
      tassel(0, 54, 0.43, G, sw * 1.7) +
      p(d, color, sw) +
      within(
        d,
        p('M-42 3Q-15 58 26 -49H61V55H-50Z', '#751B373B') +
          series(6, (i) => ln('M-44 ' + (-32 + i * 13) + 'q42 8 88 0', 3, '#691C394D')) +
          ln('M-22 -30Q-32 -22 -31 -7', 7, '#FFE9A7')
      ) +
      box(-25, -51, 50, 12, 3, I) +
      box(-25, 40, 50, 12, 3, I) +
      (kanji ? label(kanji, 0, 3, 39, S, JP) : pad(2, 2, 22, S, -9)),
    x,
    y,
    k
  )
}
export function bolt(x, y, k = 1, col = G, a = 0) {
  return at(p('M4 -44L-33 9L-6 6L-14 44L33 -12L7 -9L19 -44Z', col, 5), x, y, k, a)
}
