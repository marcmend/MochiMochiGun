import {
  I,
  W,
  R,
  P,
  G,
  B,
  M,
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
  rect,
  at,
  rot,
  twin,
  clip,
  sakura,
  pad,
  wave,
  series,
  label,
  JP
} from './core.mjs'
import { tassel, yarn, lantern } from './motifs.mjs'
import { cloud, pine, sakuraTree, shimenawa, torii, rocks } from './scenery.mjs'
import { fuji } from './shrine.mjs'
const lacquer = '#713347',
  mats = '#EEBC68',
  fur = '#F3A759',
  plum = '#4C2540',
  cedar = '#B65C3C',
  cord = '#D99A57'
export function salonSky() {
  let s = rect(0, 0, 1680, 720, '#66AFDC')
  s +=
    p('M0 176Q323 114 746 163T1680 142V476H0Z', '#89D1E9') + p('M0 250Q421 206 830 249T1680 214V460H0Z', '#B6E9EA')
  s +=
    c(1058, 182, 114, '#FFF1C2') +
    c(1058, 182, 99, '#FFFFDD') +
    cloud(443, 146, 1, '#FFFDDB', '#FED8AE') +
    cloud(989, 219, 0.76, '#FFFDDB', '#FFDDAC', true) +
    cloud(1330, 97, 1.15, '#FFE9BC', '#FCD3A4', true)
  s +=
    fuji(754, 177, 0.86, '#FFFADF', '#DD9287', '#AE83A0', '#9079A0') +
    rocks(252, 408, 1046, 93, '#9BBC8B', '#6B9982') +
    torii(690, 394, 0.28, false, false)
  s +=
    sakuraTree(455, 398, 0.55, 1, 1, 51) +
    sakuraTree(1210, 422, 0.57, -1, 1, 33) +
    pine(885, 412, 0.52, '#58434C', '#56736A', '#88A165')
  s += rect(0, 412, 1680, 310, '#4C3751')
  return s
}
function panel(x, side = 1) {
  let s = rect(0, 57, 329, 422, plum) + rect(14, 79, 294, 380, '#FFE2AC') + rect(14, 330, 294, 130, '#F2AB65')
  s +=
    series(5, (i) => rect(15 + i * 72, 80, 6, 382, cedar)) + series(6, (i) => rect(15, 86 + i * 71, 295, 8, cedar))
  s += rect(274, 63, 29, 418, lacquer) + rect(275, 65, 6, 413, cord) + e(289, 271, 9, 38, plum)
  return at(s, x, 0, side, 0, 1)
}
export function scrollPainting() {
  let s =
    box(-91, 10, 182, 338, 3, '#9E3044', 7, plum) +
    box(-80, 17, 160, 321, 4, G, 3, plum) +
    rect(-71, 28, 142, 298, '#FFECC1')
  s +=
    wave(-34, 304, 33, '#EBC679', 2, 1, 3) +
    twin(box(-112, 3, 112, 17, 5, cedar, 5, plum) + box(-118, -2, 18, 28, 5, G, 3, plum)) +
    box(-102, 334, 204, 17, 6, plum) +
    twin(box(-110, 332, 14, 22, 4, G, 3, plum))
  s +=
    label('必', 0, 96, 98, I, JP) +
    label('勝', 0, 194, 98, I, JP) +
    rot(box(17, 250, 42, 42, 4, R) + pad(38, 271, 19, W, -5), -11, 38, 271)
  return s
}
export function salonFar() {
  let s =
    rect(0, 0, 1680, 75, lacquer) +
    twin(
      rect(0, 40, 405, 451, '#F3B665') +
        rect(38, 61, 340, 379, '#FFD892') +
        box(365, 57, 38, 444, 2, lacquer, 6, plum) +
        rect(377, 63, 10, 424, cedar) +
        rect(0, 414, 395, 54, cedar),
      840
    )
  s += panel(403, 1) + panel(1277, -1)
  s +=
    rect(700, 366, 290, 13, lacquer) +
    rect(700, 367, 290, 3, G) +
    rect(700, 386, 290, 7, cedar) +
    series(6, (i) => rect(707 + 53 * i, 378, 9, 78, lacquer))
  s += rect(350, 428, 960, 26, plum) + rect(370, 451, 910, 37, cedar) + rect(386, 456, 889, 8, cord)
  s +=
    series(6, (i) => box(0, 467 + i * 46, 1680, 50, 0, i % 2 ? mats : '#EBAD63')) +
    series(8, (i) =>
      p(
        'M' +
          (190 + i * 189) +
          ' 465L' +
          (-557 + i * 425) +
          ' 720H' +
          (-524 + i * 425) +
          'L' +
          (201 + i * 189) +
          ' 465Z',
        '#B15E43'
      )
    )
  s += ln('M0 477H1680M0 566H1680M0 685H1680', 8, lacquer) + ln('M0 480H1680M0 570H1680M0 689H1680', 4, '#FBCD84')
  s += p('M677 464L958 465L1210 720H402Z', '#FFEC9D7A')
  s += rect(0, 27, 1680, 52, plum) + rect(0, 31, 1680, 28, cedar) + rect(0, 54, 1680, 8, '#74333B')
  s += at(scrollPainting(), 268, 74, 0.795)
  s +=
    twin(ln('M659 47V101', 4, plum), 840) +
    lantern(659, 144, 0.92, R, 5, '福') +
    lantern(1021, 144, 0.92, R, 5, '福')
  s += shimenawa(340, 48, 1000, 32, 8, cord, 7)
  return s
}
function mikan(x, y, k = 1) {
  let s =
    e(0, 0, 26, 20, '#EC6531', 4, plum) +
    e(0, -5, 24, 14, '#FFA335') +
    ln('M-16 -5L-9 -10', 4, H) +
    p('M3 -17Q10 -38 28 -28Q27 -17 3 -17Z', M, 2, plum) +
    c(-1, -18, 3, '#704235')
  return at(s, x, y, k)
}
export function kotatsu() {
  let s =
    e(0, 9, 382, 32, '#A96045') +
    p(
      'M-222 -204L-283 -119Q-290 -58 -376 -2Q-360 28 -228 11Q-159 39 -80 25Q53 42 129 30Q235 20 305 31Q391 39 402 3L311 -59L215 -211Z',
      '#AD2D46',
      6,
      plum
    )
  s += p(
    'M-200 -184L-299 -16Q-227 22 -105 -13L-91 -56L-78 3Q47 15 145 -8L131 -93L183 -5Q246 22 331 3L203 -181Z',
    '#D93E3E'
  )
  s += series(8, (i) =>
    at(p('M-12 -182L-15 2H15L12 -182Z', i % 2 ? '#F46A42' : '#B22A46'), (i - 3.5) * 75, 2, 1, -(i - 3.5) * 6.5)
  )
  s +=
    p('M-247 -148L259 -148L288 -118L-266 -118ZM-292 -80L288 -80L334 -46L-328 -46Z', '#D05345') +
    ln('M-246 -159H248M-293 -86H291M-341 -19H346', 4.5, '#FFAC59')
  s += series(5, (i) => sakura((i - 2) * 113, -103, 26, '#FFF0A3', 2, plum, G, i * 17))
  s +=
    box(-243, -239, 486, 52, 7, plum, 5, plum) +
    box(-245, -242, 490, 37, 8, cedar, 5, plum) +
    rect(-227, -229, 457, 5, '#D99454')
  s += at(
    mikan(-19, -29) +
      mikan(22, -29) +
      mikan(1, -55) +
      mikan(47, -34) +
      p('M-79 -28H76L56 2H-60Z', B, 5, plum) +
      ln('M-62 -14H61', 4, H),
    44,
    -244
  )
  s += at(
    box(-36, -68, 59, 68, 13, '#83B596', 5, plum) + box(-35, -60, 57, 10, 2, G, 3, plum) + pad(-5, -28, 20, S, -9),
    -139,
    -244
  )
  return s
}
export function carton(i = 0) {
  let s = p('M-145 -185L-4 -226L150 -181L15 -138Z', '#774738', 5, plum)
  s += at(
    p('M-85 0L-92 -61L-49 -30L-30 -54Q0 -62 20 -53L49 -30L89 -67L82 0Z', I, 5) +
      twin(i === 1 ? ln('M-42 -24Q-24 -10 -10 -24', 6, H) : e(-30, -20, 12, 16, H) + e(-28, -20, 4, 12, plum)),
    0,
    -157 + (i === 2 ? 18 : 0)
  )
  s +=
    p('M-150 -182L22 -155L150 -180V-20L29 10L-142 -7Z', '#C87936', 6, plum) +
    p('M-145 -174L18 -153L25 5L-137 -12Z', '#EC9E44')
  s += p('M-150 -184L24 -158L-7 -94L-181 -115ZM24 -158L149 -182L181 -119L68 -99Z', '#FFC365', 5, plum)
  s += pad(-37, -54, 29, lacquer, -11) + ln('M78 -59V-74M106 -63V-78M69 -46L124 -56', 5, plum)
  return s
}
export function towerToy(i = 0) {
  let s =
    e(0, 0, 181, 30, lacquer, 5, plum) +
    e(0, -14, 183, 30, '#FAA95A', 5, plum) +
    rect(-55, -395, 110, 371, '#ECB064') +
    ln('M-55 -381V-20M55 -389V-19', 6, plum)
  s += series(
    20,
    (j) =>
      ln('M-51 ' + (-30 - j * 18) + 'l101 -13', 7, lacquer) + ln('M-43 ' + (-37 - j * 18) + 'l96 -12', 4, '#FFCF74')
  )
  s += e(0, -371, 141, 42, lacquer, 6, plum) + e(0, -389, 143, 33, '#FFB651', 6, plum)
  s += p(
    'M-111 -411V-504L-116 -540L-55 -511L-11 -518L56 -509L114 -544L105 -494L102 -415Q3 -375 -111 -411Z',
    '#DE6142',
    6,
    plum
  )
  s += e(0, -445, 61, 47, I, 6, H) + twin(e(-22, -437, 9, 14, '#A5F18B') + e(-23, -437, 4, 11, I))
  s += at(ln('M0 0V117', 5, plum) + yarn(0, 143, 34, P, W, 4), -115, -367, 1, 12 * sin((i * PI) / 2 + 0.24))
  return s
}
function cushion(x, y, k, col, ang) {
  let obj =
    box(-187, -43, 374, 88, 41, col, 6, plum) +
    clip(box(-185, -40, 369, 79, 33, I), wave(-174, -12, 28, mix(col, WHITE, 0.35), 8, 4, 3))
  obj += ln('M-180 0Q0 22 177 2', 7, plum) + ln('M-180 0Q0 22 177 2', 3, G) + twin(tassel(-166, 13, 0.83, G, 4, 17))
  return at(obj, x, y, k, ang)
}
export function salonMid() {
  let s = at(kotatsu(), 906, 559, 0.945) + at(carton(), 392, 478, 0.937) + at(towerToy(), 1378, 524, 0.78)
  s +=
    cushion(368, 582, 0.93, B, -4) + cushion(299, 520, 0.94, '#C72F48', 8) + cushion(1184, 594, 1.03, '#466399', -3)
  s +=
    ln('M1175 664C1065 718 957 595 929 658S1159 729 1214 644L1280 588', 14, plum) +
    ln('M1175 664C1065 718 957 595 929 658S1159 729 1214 644L1280 588', 7, P) +
    yarn(1276, 565, 92, '#D85578', '#FFAC96', 6, -11)
  s +=
    ln('M263 645C343 582 338 694 421 661Q452 626 379 630', 11, plum) +
    ln('M263 645C343 582 338 694 421 661Q452 626 379 630', 6, '#65B9B0') +
    yarn(244, 608, 73, '#47A493', '#8EF3BF', 6, 13)
  s += at(carton(2), 1594, 658, 1.16) + at(carton(1), 53, 547, 1.07)
  return s
}
