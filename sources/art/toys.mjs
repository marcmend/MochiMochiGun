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
  sin,
  cos,
  PI,
  mix,
  p,
  ln,
  e,
  box,
  c,
  rect,
  at,
  rot,
  twin,
  op,
  clip,
  within,
  spark,
  star,
  rays,
  heart,
  sakura,
  pad,
  wave,
  series,
  save,
  json,
  bounds,
  render,
  saveRaw
} from './core.mjs'
import { knot, yarn, bolt } from './motifs.mjs'
import { cats, basket, phase } from './design.mjs'
import { atlas } from './atlas.mjs'
import { parts, choreography } from './actors.mjs'
import path from 'node:path'
const lime = '#70FAC1',
  aqua = '#72DBF7',
  deep = '#185477',
  turq = '#16A8A0',
  cream = '#FFF6D8',
  purple = '#AC5AE7',
  rose = '#FB446D',
  wood = '#B76539',
  brown = '#763444',
  smoke = '#60759B',
  steel = '#BED1EA',
  ink2 = '#353552'
export function fish(x, y, k = 1, f = R, a = 0) {
  return at(
    p('M-16 0Q-5 -19 11 -5L22 -13L19 0L22 11L11 5Q-4 18 -16 0Z', f, 2.4) +
      c(-8, -2, 2, I) +
      ln('M-1 -8Q5 0 -1 8', 2.2),
    x,
    y,
    k,
    a
  )
}
export function ballDaruma(x, y, r = 50, sw = 5) {
  let doll = 'M-42 -12Q-38 -46 0 -46Q38 -46 42 -12Q56 25 36 40Q0 54 -36 40Q-56 25 -42 -12Z'
  return at(
    p(doll, R, sw) +
      within(doll, p('M-47 -4Q-9 67 48 -22V55H-50Z', D)) +
      e(0, -10, 36, 26, S, 3) +
      twin(
        c(-15, -10, 9, WHITE, 2) +
          c(-14, -10, 6, I) +
          c(-16, -12, 1.8, WHITE) +
          p('M-3 -18Q-25 -37 -29 -16Q-22 -23 -3 -12Z', I) +
          p('M-5 0Q-23 -1 -26 4Q-16 0 -14 10Z', I) +
          ln('M-24 23L-19 34M-33 20L-31 28', 3, H)
      ) +
      c(0, -2, 3, R) +
      ln('M-6 7Q0 4 6 7', 2.8) +
      pad(0, 30, 13, G),
    x,
    y,
    r / 50
  )
}
export function feather(x, y, k, f = P, a = 0) {
  return at(
    p('M-43 12C-25 -17 10 -30 44 -12L31 2L22 1L25 6L5 12L4 7L-4 14Q-19 17 -43 12Z', f, 3.8) +
      ln('M-49 19Q-20 -2 23 -8', 3, S),
    x,
    y,
    k,
    a
  )
}
export function ankh(x, y, k = 1, a = 0) {
  const d = 'M0 40V3C-53 -56 53 -56 0 3M-28 3H28'
  return at(
    ln(d, 19, I) + ln(d, 10, G) + ln('M-8 -28Q-4 -35 5 -33', 3, H) + p('M0 -8L10 3L0 14L-10 3Z', lime, 4),
    x,
    y,
    k,
    a
  )
}
export function starBlade(x, y, k = 1, a = 0) {
  return at(
    series(4, (i) =>
      rot(p('M-15 -6L-2 -46Q6 -29 18 -14L10 -3L-2 9Z', steel, 4.2) + p('M-10 -7L-3 -33L1 3Z', smoke), i * 90)
    ) +
      c(0, 0, 14, G, 4) +
      c(0, 0, 7, I),
    x,
    y,
    k,
    a
  )
}
export function rope(x, y, k = 1, a = 0) {
  const wrap = series(4, (i) => at(p('M-4 -9L10 7L18 6L5 -8Z', '#F3BB63', 2.6), 16 * i, 0))
  return at(
    clip(
      rect(0, -12, 64, 24, I),
      rect(-3, -10, 70, 20, I) + rect(-3, -7, 70, 14, H) + wrap + at(wrap, -64, 0) + at(wrap, 64, 0)
    ),
    x,
    y,
    k,
    a
  )
}
function collar(x, y, w, h, f, sw = 5) {
  return (
    box(x - w / 2, y - h / 2, w, h, 4, f, sw) +
    ln('M' + (x - w / 4) + ' ' + (y - h / 2 + 6) + 'h' + w * 0.5, 3, S) +
    ln('M' + (x - w / 4) + ' ' + (y + h / 2 - 6) + 'h' + w * 0.5, 3, I)
  )
}
function handle(f, col = G) {
  return p('M49 57L78 62L69 106Q68 116 57 115L35 112Q28 110 34 99Z', f, 6) + ln('M46 89L56 93M42 97L52 101', 4, col)
}
function port(x, y, w, h, f = G, inside = I) {
  return (
    box(x - w, y - h / 2, w, h, 7, f, 5) +
    e(x, y, w * 0.32, h / 2, inside, 5) +
    e(x + 1, y, w * 0.155, h * 0.31, inside === I ? '#583951' : WHITE) +
    ln('M' + (x - w * 0.77) + ' ' + (y - h * 0.31) + 'v' + h * 0.37, 3, WHITE)
  )
}
function baseToy(id, u = false) {
  let art = '',
    muzzle = [240, 52],
    grip = [60, 70],
    tint = R
  if (id === 'bazooka-pelote') {
    art =
      handle(brown) +
      box(24, 28, 173, 53, 13, D, 6) +
      box(10, 21, 22, 68, 6, brown, 6) +
      collar(38, 55, 17, 75, G) +
      box(57, 26, 119, 38, 10, R, 5) +
      ln('M65 34H117', 5, '#FF8958') +
      wave(68, 73, 11, G, 4, 1, 3) +
      collar(138, 53, 16, 63, G) +
      sakura(99, 47, 19, S, 2.8, I, G, 26)
    if (u) {
      art =
        handle(D) +
        box(24, 19, 108, 72, 16, D, 6) +
        at(wave(44, 79, 12, G, 3, 1, 3), 0, 0) +
        series(
          3,
          (i) => box(131, 15 + i * 29, 93, 26, 8, [G, R, G][i], 4) + port(234, 28 + i * 29, 22, 31, [R, G, R][i])
        ) +
        collar(148, 56, 19, 95, wood, 5) +
        collar(192, 56, 16, 93, G, 5) +
        yarn(87, 45, 38, R, H, 5) +
        knot(126, 91, 0.38, G, 7)
      muzzle = [241, 57]
    } else {
      art +=
        yarn(195, 43, 35, '#FD688A', '#FFDED5', 4.6, -14) +
        p('M148 42Q178 70 219 34L222 83Q176 106 151 73Z', wood, 6) +
        ln('M166 64L179 87M184 61L196 86M199 55L210 82M158 66Q166 79 207 55M165 78Q187 85 213 68', 3, H) +
        port(233, 54, 18, 77, G)
      muzzle = [239, 54]
    }
  } else if (id === 'sniper-laser') {
    tint = C
    art =
      handle(deep, aqua) +
      p('M15 31L59 42L77 26H139L151 38L213 42V64L155 65L142 75H68L47 63L15 79Q10 77 10 69V38Z', WHITE, 6) +
      p('M16 53L40 50L50 57L16 71Z', deep) +
      p('M70 50H199V62L151 64L143 71H80Z', deep) +
      ln('M104 55H207', 5, C) +
      port(235, 52, 29, 39, '#278FCD', deep) +
      c(98, 38, 24, steel, 4) +
      p('M77 26L74 10L92 19L116 10L118 29L112 47Q98 52 84 46Z', WHITE, 5) +
      e(97, 33, 16, 11, C, 3) +
      e(99, 33, 4, 10, I) +
      spark(108, 29, 5) +
      p('M160 35L177 26H199L193 40Z', aqua, 4)
    if (u)
      art +=
        p('M72 64H165L217 76L193 91H124L136 103L78 83Z', WHITE, 5) +
        ln('M101 75H190L174 82', 6, C) +
        p('M121 28L143 9H220L190 30Z', WHITE, 4) +
        ln('M138 22L151 16H193', 5, C) +
        collar(153, 49, 12, 44, deep) +
        port(236, 52, 22, 61, WHITE, deep) +
        spark(230, 19, 13, C, 3)
    muzzle = [242, 52]
  } else if (id === 'canon-sonique') {
    tint = lime
    const horn = 'M98 31C161 32 177 20 214 10V103Q155 76 98 76Z'
    art =
      handle(ink2, lime) +
      ln('M39 59C-26 102 121 144 153 64', 13) +
      ln('M39 59C-26 102 121 144 153 64', 5, turq) +
      p(horn, lime, 6) +
      within(horn, p('M108 59Q167 61 218 36L222 103H100Z', turq) + p('M139 40L194 24L192 31L159 44Z', WHITE)) +
      box(25, 27, 84, 55, 16, steel, 5) +
      collar(101, 54, 16, 63, turq) +
      c(57, 52, 28, ink2, 5) +
      c(57, 52, 19, lime, 3) +
      c(57, 52, 11, I) +
      c(53, 49, 3, S) +
      e(213, 56, 25, 48, steel, 6) +
      e(216, 56, 17, 40, ink2, 5) +
      e(219, 56, 12, 29, turq) +
      e(223, 56, 8, 19, I) +
      ln('M125 54H133L139 41L145 67L153 47L158 54H168', 4, I)
    if (u)
      art =
        at(art, 13, 16, 0.91) +
        box(53, 13, 119, 97, 11, ink2, 6) +
        box(61, 23, 103, 75, 8, turq, 4) +
        [0, 1]
          .map(
            (i) =>
              c(88 + 51 * i, 61, 26, lime, 4) +
              c(88 + 51 * i, 61, 18, ink2, 4) +
              c(88 + 51 * i, 61, 11, purple, 3) +
              c(86 + 51 * i, 57, 3, WHITE)
          )
          .join('') +
        series(8, (i) => box(65 + i * 12, 18, 6, 6 + (i % 3) * 3, 2, i % 2 ? P : lime)) +
        ln('M123 101V113H166', 6) +
        bolt(185, 60, 0.46, G, 7)
    muzzle = [238, 58]
  } else if (id === 'smg-griffes') {
    tint = '#FFAF34'
    art =
      handle(brown) +
      p('M92 68H119L127 90L142 97L132 116H102L86 105Z', G, 5) +
      pad(116, 97, 17, brown, 5) +
      box(21, 27, 128, 50, 12, '#FFAE2B', 6) +
      box(143, 35, 75, 35, 7, brown, 6) +
      p('M21 45L61 29H144V44L127 55H19Z', G) +
      ln('M39 35L44 46M63 32L65 43M79 32L81 42', 6, brown) +
      [0, 1, 2].map((i) => at(p('M-4 8L0 -9L8 -14L5 9Z', WHITE, 3), 99 + i * 15, 50)).join('') +
      collar(155, 52, 20, 45, G) +
      port(231, 52, 35, 51, G) +
      ln('M166 46H186M168 56H182', 4, R) +
      c(47, 58, 8, wood, 4) +
      c(75, 61, 4, brown) +
      p('M33 25L47 14L68 24Z', R, 4)
    if (u) {
      art = at(art, 35, -6, 0.83) + at(art, 4, 26, 0.83) + spark(194, 50, 16, H, 3)
      muzzle = [234, 37]
      grip = [54, 84]
    } else muzzle = [242, 52]
  } else if (id === 'lance-grenades-croquettes') {
    tint = '#6499F5'
    art =
      handle(B) +
      box(18, 30, 168, 54, 15, B, 6) +
      collar(30, 57, 22, 66, G) +
      box(140, 32, 89, 44, 9, steel, 5) +
      collar(171, 53, 18, 55, B) +
      port(231, 53, 28, 63, G)
    art +=
      c(105, 54, 46, WHITE, 5) +
      c(105, 54, 34, B, 4) +
      series(7, (i, t) => c(105 + 25 * cos(t * PI * 2), 54 + 25 * sin(t * PI * 2), 6, wood, 3)) +
      fish(105, 54, 0.91, G)
    if (u)
      art +=
        p('M29 60H167L146 102H55Z', R, 5) +
        knot(101, 83, 0.52, H, 7) +
        ln('M63 26Q74 1 98 24Q124 4 138 26', 12, I) +
        ln('M63 26Q74 1 98 24Q124 4 138 26', 5, G) +
        port(233, 55, 39, 92, R) +
        collar(181, 54, 20, 73, G)
    muzzle = u ? [245, 55] : [240, 53]
  } else if (id === 'pistolets-paillettes') {
    tint = P
    let jewel =
      handle(G, S) +
      box(32, 33, 160, 40, 12, G, 6) +
      box(90, 35, 79, 21, 6, H, 4) +
      series(6, (i) => c(94 + 13 * i, 64, 5.6, WHITE, 2.3)) +
      knot(64, 46, 0.46, P, 7, -9) +
      port(217, 51, 26, 56, P) +
      spark(165, 24, 13, WHITE, 3)
    if (!u) {
      art = at(jewel, 53, -5, 0.85) + at(jewel, 3, 21, 0.86)
      grip = [55, 81]
      muzzle = [245, 38]
    } else {
      art =
        jewel +
        c(109, 56, 38, G, 6) +
        c(109, 56, 29, rose, 4) +
        series(6, (i, t) => c(109 + 19 * cos(t * PI * 2), 56 + 19 * sin(t * PI * 2), 8, WHITE, 2.3)) +
        sakura(109, 56, 15, H, 2) +
        p('M150 31L149 15L166 22L179 7L189 22L207 12L203 32Z', G, 4) +
        port(233, 51, 23, 58, G) +
        spark(221, 18, 10, H, 2)
      muzzle = [241, 51]
    }
  } else if (id === 'fusil-plumeau') {
    tint = '#FFA6C0'
    art =
      handle(wood) +
      p('M13 30L68 39L108 25L180 34L190 66L73 76L23 92Q8 89 13 30Z', '#E7A761', 6) +
      ln('M22 51L66 59L26 78M88 46L152 51', 4, brown) +
      box(117, 59, 76, 26, 10, wood, 5) +
      series(4, (i) => ln('M' + (135 + i * 12) + ' 63v15', 3, H)) +
      feather(201, 37, 0.9, P, -32) +
      feather(211, 55, 0.86, '#FFE5E1') +
      feather(197, 70, 0.85, '#FF819F', 25) +
      collar(175, 51, 18, 66, G) +
      sakura(95, 54, 19, P, 3)
    if (u)
      art +=
        ln('M64 73Q102 149 176 69', 10, I) +
        ln('M64 73Q102 149 176 69', 4, P) +
        heart(200, 59, 41, rose, 6) +
        heart(200, 59, 26, WHITE, 4) +
        p('M219 48L249 59L218 71Z', G, 3)
    muzzle = u ? [249, 59] : [248, 55]
  } else if (id === 'blaster-ankh') {
    tint = '#BB69F7'
    art =
      handle(turq) +
      box(14, 32, 207, 48, 13, G, 6) +
      box(40, 40, 146, 26, 4, turq, 4) +
      series(5, (i) => p('M' + (117 + i * 16) + ' 42l8 13l-8 9Z', G)) +
      ankh(73, 55, 1) +
      port(230, 54, 28, 73, G, purple) +
      spark(224, 51, 14, S) +
      c(36, 54, 8, purple, 3)
    if (u)
      art =
        p('M52 49L14 10L66 21L104 10L146 39Z', G, 4) +
        art +
        series(4, (i) => rot(box(118 + i * 22, 29, 22, 54, 5, S, 3), -16, 128 + i * 22, 56)) +
        p('M88 34Q118 12 158 54Q130 91 88 64Z', turq, 4) +
        c(122, 51, 15, purple, 4) +
        spark(122, 51, 13, H) +
        port(232, 55, 34, 88, G, purple)
    muzzle = [241, 54]
  } else if (id === 'kunai-gun') {
    tint = '#9D80DB'
    art =
      handle(ink2, purple) +
      p('M14 30L87 29L130 40L201 40L212 61H94L74 72H16Z', ink2, 6) +
      ln('M38 40H93L114 48', 5, purple) +
      ln('M64 53L166 12L138 51L165 103L64 53Z', 6, I) +
      p('M134 48L164 10L155 42L147 53L166 102L134 66Z', steel, 5) +
      p('M151 52L195 34L246 52L195 70Z', steel, 4) +
      p('M159 53H233L194 66Z', smoke) +
      collar(121, 54, 21, 40, R) +
      starBlade(84, 52, 0.51, 22) +
      c(18, 54, 12, G, 4) +
      c(18, 54, 5, I)
    muzzle = [246, 52]
  } else if (id === 'lance-daruma') {
    tint = R
    art =
      handle(brown) +
      box(19, 31, 188, 47, 15, D, 6) +
      collar(30, 52, 18, 65, G) +
      box(157, 27, 50, 55, 7, R, 6) +
      wave(170, 62, 12, G, 2, 1, 3) +
      port(228, 53, 27, 73, I) +
      collar(207, 53, 17, 82, G) +
      ballDaruma(107, 54, 51)
    muzzle = [237, 53]
  } else if (id === 'canon-tengu') {
    tint = '#F47437'
    art =
      handle(ink2) +
      box(18, 30, 121, 55, 15, wood, 5) +
      collar(35, 52, 21, 67, R) +
      p('M59 37L43 14L72 22L76 9L113 18L121 8L144 32L96 78L68 101L44 93L52 80L29 69Z', WHITE, 5) +
      e(113, 56, 48, 43, R, 5) +
      p('M117 36L145 30L134 46L108 53Z', WHITE, 3) +
      p('M95 25L149 26L109 43Z', I) +
      c(130, 42, 4, I) +
      p('M104 69L147 73L138 87L119 83Z', WHITE, 3) +
      ln('M117 70L119 79M134 73V81', 3) +
      box(134, 49, 108, 21, 10, R, 5) +
      ln('M156 55H226', 3, '#FF9474') +
      p('M86 10H128L117 25H91Z', I, 5) +
      c(102, 17, 6, G)
    muzzle = [243, 59]
  } else if (id === 'mochi-blaster') {
    tint = '#FFA6C9'
    art =
      handle(P, WHITE) +
      box(18, 37, 182, 46, 20, '#84ECEB', 6) +
      box(40, 10, 102, 57, 20, '#D6FFFF', 5) +
      c(66, 38, 20, S, 3) +
      c(113, 39, 20, M, 3) +
      c(90, 34, 19, P, 3) +
      e(67, 31, 8, 5, WHITE) +
      box(26, 50, 117, 25, 10, P, 5) +
      ln('M68 58H119', 4, S) +
      port(230, 57, 39, 56, rose) +
      collar(174, 56, 19, 60, G) +
      pad(47, 61, 13, WHITE)
    muzzle = [242, 57]
  } else if (id === 'shotgun-shuriken') {
    tint = steel
    art =
      handle(brown) +
      box(15, 35, 170, 50, 14, ink2, 6) +
      box(118, 23, 96, 57, 9, smoke, 6) +
      port(228, 39, 33, 33, steel) +
      port(228, 71, 33, 33, steel) +
      starBlade(92, 56, 1.07, 21) +
      collar(170, 55, 15, 66, G) +
      ln('M31 49L50 52', 5, R)
    muzzle = [239, 55]
  } else if (id === 'tanuki-launcher') {
    tint = M
    art =
      handle(wood) +
      box(24, 39, 185, 41, 14, wood, 6) +
      port(227, 54, 29, 59, G) +
      p('M46 63Q82 5 205 14Q206 61 153 88Q94 113 46 63Z', M, 5) +
      ln('M42 70Q116 43 198 18M104 46L82 36M131 42L111 76M160 34L155 51', 5, '#287252') +
      c(79, 60, 28, brown, 4) +
      p('M57 47Q82 65 101 47L100 63Q73 75 58 63Z', cream, 3) +
      c(68, 56, 4, I) +
      c(90, 56, 4, I) +
      c(79, 66, 4, I)
    muzzle = [237, 54]
  } else if (id === 'grappin-gun') {
    tint = G
    art =
      handle(wood) +
      box(16, 31, 168, 54, 17, R, 5) +
      rope(122, 57, 1.2) +
      c(90, 54, 42, I) +
      c(90, 54, 36, G) +
      c(90, 54, 25, wood, 3) +
      c(90, 54, 17, H, 4) +
      c(90, 54, 7, I) +
      collar(170, 55, 16, 58, G) +
      hook(216, 55, 0.9)
    muzzle = [246, 55]
  } else throw Error(id)
  return { art, muzzle, grip, tint }
}
export function hook(x, y, k = 1) {
  return at(
    p(
      'M-36 -6H4Q31 -13 8 -31L1 -23L-8 -46L17 -43L12 -37Q53 -28 30 0Q52 32 12 38L17 44L-8 46L1 24L8 30Q31 10 4 6H-36Z',
      steel,
      5
    ) + c(-22, 0, 8, G, 4),
    x,
    y,
    k
  )
}
export function toy(id, u = false) {
  let { art, muzzle, grip, tint } = baseToy(id, u)
  let k = u ? 2 : 1,
    body = art
  if (u) body = spark(20, 25, 14, H, 2) + spark(221, 108, 11, G, 2) + body + spark(158, 29, 9, WHITE, 2)
  let meta = {
    grip: grip.map((n) => n * k),
    muzzle: muzzle.map((n) => n * k),
    origin: grip.map((n) => n * k),
    frameSize: [256 * k, 128 * k],
    hitbox: { x: 128 * k, y: 55 * k, r: 42 * k },
    displayScale: u ? 0.206 : 0.182
  }
  if (id === 'smg-griffes' && u) meta.secondaryMuzzle = [410, 138]
  if (id === 'pistolets-paillettes' && !u) meta.secondaryMuzzle = [197, 65]
  return { art: at(body, 0, 0, k), meta, tint }
}
export function toyIcon(id, ultimate = false) {
  const { art, tint } = toy(id, ultimate)
  let shade = ultimate ? G : tint
  return (
    box(5, 9, 150, 146, 24, I, 5) +
    box(5, 4, 150, 144, 24, shade, 5) +
    box(13, 12, 134, 126, 17, S, 3) +
    clip(box(15, 14, 130, 122, 16, I), rays(75, 78, 160, 140, 17, mix(shade, S, 0.44), 18, 0.15, 0.4, 2)) +
    rot(at(art, 10, 42, ultimate ? 0.275 : 0.55), -32, 80, 78) +
    (ultimate ? star(129, 119, 19, 10, 5, G, 4) : '') +
    spark(32, 41, 11, WHITE, 2.6)
  )
}
export function hissatsu(d) {
  const j = d.idx
  let a = choreography(d, 'shoot', 0)
  Object.assign(a, {
    hand: [52, -53],
    other: [-49, -58],
    lean: 6,
    hangle: [-7, 5, -11, -6, -2, 7, -4, -4][j],
    tail: -0.4,
    mouth: ['fierce', 'focus', 'scream', 'snarl', 'fierce', 'angry', 'fierce', 'focus'][j],
    foot1: [-25, -8],
    foot2: [25, 0],
    front: 'reach',
    back: 'raised'
  })
  let actor = parts({ ...d, pattern: 'race' }, a, 'shoot').inside
  let { art, meta } = toy(d.gun, true)
  let accent = [R, C, lime, G, '#83BDFF', P, '#FFD5ED', '#E074FF'][j]
  const fan = rays(782, 492, 1100, 514, 37, accent, 193 + j, 0.25, 0.96, 2)
  let k = [5.7, 6, 5.25, 6, 5.85, 5.8, 5.9, 5.65][j]
  let pose = at(
    actor,
    [537, 539, 580, 520, 534, 510, 550, 536][j],
    [976, 940, 908, 861, 1008, 989, 974, 946][j],
    k,
    [-5, -4, -7, -3, -7, -1, 6, -2][j]
  )
  let draw = at(
    at(art, -meta.grip[0], -meta.grip[1]),
    [844, 842, 871, 810, 797, 823, 835, 854][j],
    [739, 698, 734, 696, 674, 709, 698, 693][j],
    [1.79, 1.83, 1.69, 1.82, 1.78, 1.82, 1.73, 1.8][j],
    [-21, -16, -26, -13, -10, -20, -17, -12][j]
  )
  let fragments = ''
  if (j === 0)
    fragments =
      yarn(1378, 159, 86, R, H, 10, -22) +
      yarn(1492, 626, 61, rose, S, 9, 23) +
      ln('M1442 197Q1539 270 1576 142', 12, rose)
  if (j === 1) fragments = ln('M49 435L1348 100', 10, C) + spark(385, 351, 47, WHITE, 6) + spark(1417, 612, 44, C, 6)
  if (j === 2)
    fragments = series(3, (i) =>
      rot(e(1439, 425, 65 + i * 38, 215 + i * 48, 'none', 16 - i * 3, i % 2 ? purple : lime), -26, 1439, 425)
    )
  if (j === 3) fragments = series(3, (i) => p('M' + (1202 + 85 * i) + ' 500l127 -290l-14 120Z', H, 6))
  if (j === 4) fragments = fish(1424, 241, 4.2, G, -20) + fish(226, 722, 2.4, C, 12)
  if (j === 5) fragments = sakura(1372, 215, 114, P, 9) + sakura(1208, 115, 49, G, 6) + spark(158, 456, 65, WHITE, 7)
  if (j === 6) fragments = feather(1399, 200, 2.64, P, -14) + heart(1220, 125, 65, P, 8) + heart(1519, 605, 49, P, 7)
  if (j === 7) fragments = ankh(1440, 233, 2.6, -16) + star(1226, 174, 67, 22, 6, lime, 7)
  let front = at(
    e(0, 0, 85, 68, [cream, '#493856', '#8B4F40', '#FFAF35', '#8BA3BC', S, '#956C69', '#F69D9D'][j], 21) +
      ln('M28 -43Q17 -22 31 16M-12 -54Q-20 -17 -11 9', 11),
    [845, 841, 873, 816, 796, 822, 846, 858][j],
    [758, 732, 754, 741, 712, 744, 742, 731][j],
    1,
    -17
  )
  return (
    op(fan, 0.76) +
    fragments +
    pose +
    draw +
    front +
    spark(1085, 668, 62, WHITE, 6) +
    spark(1338, 722, 33, accent, 6) +
    spark(247, 195, 43, H, 5)
  )
}
export async function makeToys() {
  let list = [],
    meta = {},
    catalog = {}
  for (let d of cats) {
    if (phase === 1 && d.phase !== 1) continue
    list.push([d.gun, false, d], [d.gun, true, d])
  }
  for (let [i, id] of basket.entries()) if (phase !== 1 || i < 4) list.push([id, false, null])
  for (let [id, u, d] of list) {
    let key = id + (u ? '_ultimate' : ''),
      name = (d ? 'guns/signature/' : 'guns/basket/') + key
    let { art, meta: m } = toy(id, u),
      [w, h] = m.frameSize
    let raw = await render(w, h, art, { crisp: true, source: name }),
      [x, y, ww, hh] = bounds(raw)
    if (x <= 0 || y <= 0 || x + ww >= w || y + hh >= h) throw Error('Cadrage jouet ' + key + ' ' + [x, y, ww, hh])
    {
      meta[key] = m
      catalog[key] = {
        id: u ? d.ult : id,
        cat: d?.id ?? null,
        icon: 'ui/icons/gun_' + key + '.png',
        phase: d?.phase ?? (basket.indexOf(id) < 4 ? 1 : 4),
        sprite: name + '.png'
      }
    }
    await saveRaw(name + '.png', raw)
    await save('ui/icons/gun_' + key, 160, 160, toyIcon(id, u), { crisp: true })
    if (u)
      await save('cats/' + d.id + '/art_hissatsu', 1600, 900, hissatsu(d), { source: 'cats/' + d.id + '/hissatsu' })
  }
  let frames = []
  for (let name of Object.keys(meta)) {
    let {
      art,
      meta: {
        frameSize: [w, h]
      }
    } = toy(name.replace('_ultimate', ''), name.endsWith('_ultimate'))
    frames.push({ name, raw: await render(w, h, art, { crisp: true }) })
  }
  await atlas('guns/guns', frames, { one: true, pad: 2, trim: false, maxWidth: phase === 1 ? 520 : 1560 })
  json('guns/guns.meta.json', meta)
  json('guns/catalog.json', catalog)
}
