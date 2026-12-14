import {
  I,
  W,
  R,
  M,
  D,
  WHITE,
  S,
  sin,
  cos,
  PI,
  rad,
  tx,
  seed,
  p,
  ln,
  e,
  box,
  c,
  rect,
  at,
  twin,
  clip,
  within,
  series,
  label,
  JP
} from './core.mjs'
import { lantern } from './motifs.mjs'
import { cloud, haze, pine, waterLine, rocks } from './scenery.mjs'
const frost = '#D8FBFF',
  cold = '#ACEAF6',
  ink = '#2B335B',
  plum = '#4B4273',
  ice = '#89BFE6',
  glint = '#FFF6E0',
  fir = '#354E70'
export function onsenSky() {
  let s = rect(0, 0, 1680, 720, '#3D7EBD')
  s +=
    p('M0 75Q386 78 756 81T1680 66V720H0Z', '#5A9FD4') +
    p('M0 172Q378 183 722 153T1680 169V720H0Z', '#81C7E0') +
    p('M0 226L132 229L578 212L1680 230V720H0Z', '#B3DBE7') +
    p('M0 293L780 285L1680 257V720H0Z', '#FFE7C7')
  s += c(1012, 184, 147, '#9AD1E3') + c(1012, 184, 122, '#FDDDB9') + c(1012, 184, 106, '#FFF5D0')
  s +=
    cloud(426, 224, 1.71, '#A7DCF2', '#8CCBED') +
    cloud(1461, 184, 1.17, '#D6FBFB', '#9AD0E7') +
    cloud(1009, 231, 0.75, '#FFF5EA', '#F4D6C8', true)
  s += haze(658, 145, 0.76, '#82BFDA') + haze(1065, 122, 1, '#C9EEF0') + haze(810, 265, 1.08, '#D7E9E1')
  s +=
    rect(0, 429, 1680, 295, '#91D7EA') +
    p('M0 490Q580 449 1079 483L1680 519V720H0Z', '#54BAD6') +
    p('M0 504L723 541L1680 510V720H0Z', '#3684B4')
  let rng = seed(482)
  s += series(77, (i) =>
    waterLine(344 + rng() * 1100, 445 + rng() * 270, 22 + 152 * rng(), i % 3 ? cold : glint, 2 + rng() * 2, i)
  )
  return s
}
function ridge(x, y, k, flip, t = 0) {
  let d =
    'M-265 30L-214 -50L-177 -82L-126 -82L-73 -161L-43 -154L8 -239L23 -218L59 -190L95 -149L108 -143L127 -107L184 -78L202 -51L300 4L300 55H-265Z'
  return at(
    p(d, t ? '#516D9F' : '#7893C4') +
      within(
        d,
        p('M18 -251L-3 -136L14 -149L-43 -21L-20 -44L-41 56H370V-266Z', t ? '#81A8CD' : '#8FBCDE') +
          p(
            'M-191 -53L-146 -69L-112 -63L-162 25L-66 -80L-28 -99L12 -215L21 -159L14 -123L48 -167L65 -80L61 -133L95 -102L112 -55L118 -87L208 -43L123 -212L0 -275Z',
            t ? '#B0DDEF' : '#E3FAF4'
          ) +
          p('M-149 -55L-77 -148L-92 -78L-8 -154L7 -228L-86 -206Z', '#80A3D1') +
          p('M-45 33L78 -92L30 21L154 -54L117 40Z', '#6E8DBF')
      ),
    x,
    y,
    k * flip,
    0,
    k
  )
}
export function eruption(i = 0) {
  let t = (i * PI) / 2
  let s = ln('M19 140Q44 118 16 81L-5 61Q41 52 6 13L-52 -66Q-74 -106 -15 -137Q24 -159 -3 -181', 58, '#8C78A7')
  for (let j = 0; j < 16; j++) {
    let q = j / 16,
      rad = 12 + q * 63
    let x = 13 + sin(7 * q + t * 0.38) * q * 47 + cos(j * 3.1) * rad * 0.52,
      y = 151 - q * 263 + sin(t + j * 0.64) * 7
    s +=
      c(x, y, rad, '#8778A2') +
      c(x + rad * 0.18, y - rad * 0.29, rad * 0.81, '#B19ABD') +
      c(x + rad * 0.51, y - rad * 0.31, rad * 0.41, '#DABFCD')
  }
  return s
}
function volcano(x, y, k) {
  const d =
    'M-500 232L-411 184L-329 168L-221 114L-156 62L-125 53L-68 -12L-33 -1L-14 -7L9 4L40 1L62 -8L118 44L162 76L263 124L307 166L452 231L456 290H-500Z'
  let s =
    p(d, '#465586') +
    within(
      d,
      p('M45 -11L54 99L69 128L67 156L109 180L88 197L157 221L214 259H555V9Z', '#735B87') +
        p(
          'M-258 110L-188 108L-218 145L-135 110L-170 172L-83 128L-37 74L-76 149L-6 115L4 80L56 138L73 111L99 154L98 114L138 140L124 117L253 159L192 90L66 -20L-96 -37Z',
          frost
        ) +
        p('M-105 24L-156 88L-126 73L-228 160L-136 115L-151 130L-69 83L-26 24L-98 80Z', ice) +
        p('M-33 -16L-70 66L-49 57L-89 149L-1 77L23 45L61 104L55 70L88 108L86 68L197 126L83 -18Z', '#734269') +
        p('M-58 -6L-59 8L-26 12L-43 50L-19 41L-32 81L-7 58L6 22L20 16L35 40L30 18L83 52L57 -2Z', '#FF6D49') +
        p('M-14 3L-30 43L-11 26L0 8L21 23L53 5L-3 -13Z', '#FFCB62')
    )
  let smoke = at(eruption(1), -13, -136, 0.89)
  return at(smoke + s + ln('M-67 -10L-37 -2L-15 -7L10 3L37 1L62 -8', 6, '#FF9349'), x, y, k)
}
export function onsenFar() {
  let s =
    series(7, (i) => ridge(100 + i * 262, 407, 0.78 + (i % 3) * 0.1, i % 2 ? 1 : -1)) +
    volcano(679, 195, 0.99) +
    ridge(399, 435, 1.15, -1, 1) +
    ridge(1267, 451, 1.49, 1, 1)
  s = clip(rect(0, 0, 1680, 449, I), s)
  s += haze(680, 319, 1.1, '#CFE5F3') + haze(923, 375, 1.1, '#BFCEE3') + haze(1232, 311, 0.63, '#9CC4EA')
  s += rocks(0, 422, 959, 78, frost, '#60729A') + rocks(852, 432, 906, 116, '#ABD7ED', '#657299')
  let rng = seed(585)
  s += series(59, (i) =>
    pine(
      -23 + 31 * i,
      451 + 14 * sin(0.31 * i),
      0.18 + rng() * 0.26,
      '#565F8D',
      '#4D749C',
      '#96C7E4',
      i % 2 ? 1 : -1
    )
  )
  s +=
    p('M0 450Q271 409 528 434Q703 454 829 436T1103 436T1680 418V461L0 455Z', ice) +
    p('M0 462L383 434L617 463L1088 449L1353 422L1680 443V469L0 473Z', frost)
  return s
}
function inn(x, y, k) {
  let d = box(-167, -180, 334, 179, 6, '#7A4050', 5, ink)
  d += series(2, (i) =>
    at(
      rect(-143, -156, 282, 60, '#FFB969') +
        rect(-139, -156, 279, 22, '#CE6756') +
        series(8, (j) => rect(-147 + 41 * j, -162, 7, 68, ink)) +
        rect(-145, -129, 282, 4, ink) +
        box(-160, -168, 320, 9, 2, ink),
      0,
      i * 90
    )
  )
  d +=
    p('M-190 -176L-91 -240H91L190 -176Z', plum, 7, ink) +
    p(
      'M-209 -178Q-176 -212 -96 -242Q0 -252 96 -242Q188 -211 209 -178L197 -167Q185 -155 165 -171Q129 -159 116 -170Q100 -154 87 -171H-23Q-42 -159 -68 -169Q-93 -148 -129 -173Q-172 -166 -209 -178Z',
      frost,
      4,
      ink
    )
  d +=
    ln('M-154 -192Q-49 -220 56 -215', 8, WHITE) +
    box(-61, -152, 124, 158, 2, ink, 5) +
    box(-56, -146, 53, 138, 3, D) +
    box(3, -146, 53, 138, 3, D)
  d +=
    c(0, -95, 41, W) +
    label('湯', 0, -93, 60, '#A42F4C', JP) +
    lantern(-145, -136, 0.47, R, 6, '宿') +
    lantern(145, -136, 0.47, R, 6, '宿')
  return at(d, x, y, k)
}

export function snowMonkey(i = 0, towel = true) {
  let blink = i === 1,
    win = i === 3
  let s =
    e(0, 20, 61, 57, '#8C635D', 5, ink) +
    twin(c(-49, -13, 15, '#DB776C', 4, ink)) +
    e(0, -13, 50, 53, '#CB9370', 4, ink)
  s +=
    p(
      'M-43 -33Q-44 -53 -21 -52Q0 -51 1 -40C30 -75 60 -34 39 -5Q47 27 3 35Q-38 35 -39 7Q-57 -6 -43 -33Z',
      '#F47575',
      3.2,
      ink
    ) + twin(blink ? c(-20, -14, 5, ink) : ln('M-27 -12Q-19 -6 -12 -14', 5, ink))
  s += e(0, 5, 23, 18, '#FFA58C') + twin(c(-4, 0, 2.4, ink)) + ln('M-8 12Q0 17 10 11', 3, ink)
  if (towel) s += at(box(-27, -9, 58, 18, 5, S, 4, ink) + rect(10, -6, 9, 12, '#8BD7F0'), 5, -64, 1, -7 + i * 2)
  else s += p('M-14 -63L-24 -78L-4 -64L11 -78L13 -61Z', '#C28867', 3.6, ink)
  s += twin(at(e(-44, 49, 21, 10, '#FEB18A', 4, ink) + ln('M-41 48V56M-50 47V55', 2.4, ink), 0, win ? -9 : 0))
  return s
}
export function steam(i = 0) {
  let s = ''
  for (let j = 0; j < 3; j++) {
    let t = sin((i * PI) / 2 + j * 1.1)
    s += ln('M' + (33 + j * 57) + ' 206q-27 -33 4 -78t' + tx(8 + t * 12) + ' -85', 16, WHITE + 'AE')
    s += c(36 + j * 57, 24 + t * 10, 6, WHITE + '8C')
  }
  return s
}
function pool(x, y, k, sd = 3) {
  let s =
    e(0, 43, 370, 76, '#354F76') +
    e(0, 24, 370, 74, cold, 6, ink) +
    e(0, 27, 328, 53, '#52CCCF') +
    e(0, 41, 300, 42, '#39ABBA')
  let rng = seed(42 + sd)
  const rim = (cycle) =>
    series(15, (i) => {
      let t = (i / 14) * PI + cycle * PI,
        xx = cos(t) * 346,
        yy = sin(t) * 76 + 36,
        b = 28 + rng() * 28
      return (
        e(xx, yy, b + 10, b * 0.76, '#655F88', 4, ink) +
        e(xx, yy - 7, b, b * 0.57, '#8988AD') +
        e(xx, yy - 18, b, 12, glint, 3, ink)
      )
    })
  s += rim(1)
  s += series(22, (i) => waterLine(-261 + 471 * rng(), 4 + rng() * 54, rng() * 49 + 19, i % 2 ? frost : cold, 3, i))
  if (sd === 3)
    s +=
      at(snowMonkey(0), 47, -54, 1.04) +
      at(snowMonkey(2, false), 159, -20, 0.72) +
      at(snowMonkey(1), -142, -31, 0.82)
  else {
    s += at(snowMonkey(3), -29, -68, 1.23)
    for (let [x, y] of [
      [-174, 16],
      [-121, 39],
      [143, 15],
      [191, 17],
      [128, 51]
    ])
      s += e(x, y, 19, 16, '#FFB536', 3, ink) + ln('M' + x + ' ' + (y - 14) + 'l11 -7', 5, '#588636')
  }
  s += rim(0) + at(steam(1), sd === 3 ? -111 : -221, -151, 0.8) + at(steam(2), 166, -108, 0.57)
  return at(s, x, y, k)
}
export function snowfall(i = 0) {
  let r = seed(192)
  return series(100, (j) =>
    c(r() * 1680, ((r() * 790 + i * 197.5) % 790) - 23, j % 6 === 0 ? 4.7 : 1 + r() * 1.7, j % 4 ? WHITE : cold)
  )
}
export function onsenMid() {
  let s = rocks(0, 527, 555, 154, frost, '#516A98', 42) + rocks(1234, 462, 632, 85, frost, '#5C79A4', 12)
  s += inn(1315, 424, 0.92)
  for (let [x, y, k] of [
    [137, 441, 1.4],
    [251, 431, 1.13],
    [1045, 424, 0.62],
    [1513, 440, 1.42],
    [1575, 457, 1.89],
    [558, 421, 0.67]
  ])
    s += pine(x, y, k, ink, fir, frost)
  s +=
    pool(385, 455, 0.856) + pool(1396, 508, 0.679, 79) + at(steam(2), 606, 387, 0.59) + at(steam(0), 1146, 327, 0.7)
  s +=
    p('M0 487Q81 565 196 545T468 593L626 714L701 729H0Z', '#364F76') +
    p('M0 479Q99 551 220 539T475 586L580 655Q453 604 446 636Q414 632 372 613L252 639L229 633L32 596Z', frost)
  s +=
    p('M1680 485Q1517 599 1348 560L1216 608L1137 678L963 723H1680Z', '#566894') +
    p('M1690 480Q1567 588 1378 555L1236 592L1161 659L1398 606L1488 621L1663 577Z', cold)
  s += pine(57, 651, 1.76, ink, fir, glint) + pine(1614, 606, 1.43, ink, fir, frost) + snowfall(0)
  return s
}
