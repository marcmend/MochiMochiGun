import {
  I,
  P,
  G,
  M,
  C,
  WHITE,
  S,
  H,
  max,
  tx,
  mix,
  seed,
  p,
  ln,
  box,
  c,
  rect,
  at,
  twin,
  clip,
  spark,
  pad,
  series,
  label,
  TITLE,
  BODY
} from './core.mjs'
import { cloud, haze } from './scenery.mjs'
const ink = '#201839',
  mid = '#413173',
  neon = '#FF5EAA',
  violet = '#9D77FF',
  aqua = '#41E9F9'
const saturated = ['#36346A', '#433575', '#592E75', '#2D3668', '#463677']
export function neonKanji(text, x, y, w, h, fg = C, bg = ink) {
  let outer = mix(fg, I, 0.52)
  return (
    box(x - 3, y - 3, w + 6, h + 6, 10, ink, 5, outer) +
    box(x, y, w, h, 8, bg, 4, fg) +
    box(x + 7, y + 6, w - 14, h - 12, 6, 'none', 1.8, outer) +
    label(text, x + w * 0.5, y + h * 0.49, h * 0.64, fg, BODY, { max: w - 29, stroke: 2.55, line: fg })
  )
}
function windows(x, y, n, m, dx, dy, col, sd = 309) {
  let rng = seed(sd)
  return series(n, (i) =>
    series(m, (j) =>
      box(
        x + i * dx,
        y + j * dy,
        dx * 0.68,
        dy * 0.48,
        0.6,
        rng() > 0.57 ? col : rng() > 0.26 ? '#312E66' : '#664390'
      )
    )
  )
}
function skyline(y, k, sd, pal, n) {
  let r = seed(sd),
    s = '',
    x = -40
  for (let i = 0; i < n; i++) {
    let h = (45 + 176 * r()) * k,
      w = (30 + r() * 80) * k
    let b = i % 5
    let d = rect(x, y - h, w, h + 232, pal[b]) + rect(x, y - h, w * 0.18, h + 218, pal[(b + 4) % 5])
    if (i % 3)
      d +=
        box(x + w * 0.16, y - h - 23 * k, w * 0.52, 34 * k, 1, pal[b]) +
        rect(x + w * 0.22, y - h - 49 * k, 3 * k, 33 * k, pal[b]) +
        c(x + w * 0.22, y - h - 51 * k, 2.4 * k, neon)
    if (i % 4)
      d += series(7, (j) =>
        r() < 0.4
          ? ''
          : box(x + w * 0.26, y - h + 8 * k + j * 15 * k, w * 0.6, 2.9 * k, 0.6, mix(j % 2 ? neon : C, pal[b], 0.57))
      )
    s += d
    x += w * 0.86
  }
  return s
}
export function citySky() {
  let r = seed(78)
  let s = rect(0, 0, 1680, 720, '#171842')
  s +=
    p('M0 166Q309 60 732 115Q1193 181 1680 58V720H0Z', '#28275F') +
    p('M0 236Q442 126 816 194Q1240 262 1680 139V720H0Z', '#44307B') +
    p('M0 318Q494 203 763 241Q1116 301 1680 193V720H0Z', '#713D97') +
    p('M0 405Q430 326 817 361T1680 315V720H0Z', '#965191')
  s += series(120, (i) =>
    i % 9
      ? c(r() * 1680, r() * 318, r() * 1.34 + 0.3, i % 4 ? '#958AED' : C)
      : spark(204 + r() * 1172, r() * 183, 3 + r() * 4, WHITE)
  )
  s += c(1052, 164, 125, '#48368D') + c(1052, 164, 107, '#7662C7') + c(1052, 164, 93, '#BEE1FF')
  s += clip(c(1052, 164, 93, I), c(1032, 149, 100, '#FFF1E3') + pad(1052, 164, 66, '#FDD3D5', -15))
  s +=
    haze(1102, 219, 1.14, '#B67ABC') +
    haze(883, 144, 0.89, '#8E62AA') +
    cloud(582, 207, 1.4, '#774891', '#9A50A6', true) +
    cloud(1339, 162, 1.39, '#573987', '#8C4597', true)
  s += haze(451, 132, 0.95, '#543986') + haze(1218, 275, 0.87, neon) + haze(690, 293, 0.62, '#BA69C6')
  return s
}
export function needle(x, y, k) {
  let tower = twin(
    p('M-100 0L-50 -86L-28 -193L-10 -239L0 -362V-8Z', '#593567') +
      ln('M-90 4L-44 -92L-19 -195L-8 -252L0 -348', 7, '#FC598C') +
      ln('M-59 -15L-15 -47L-43 -72L-12 -103L-29 -128L-5 -149L-22 -175', 4, '#EF6687')
  )
  tower +=
    box(-58, -113, 116, 24, 3, '#493163', 4, '#A3458C') +
    rect(-56, -109, 112, 5, neon) +
    rect(-54, -98, 108, 5, H) +
    rect(-29, -212, 58, 18, ink) +
    rect(-30, -209, 60, 7, '#72D8FB') +
    ln('M0 -373V-320', 6, neon) +
    c(0, -373, 5, H) +
    spark(0, -373, 12, S)
  return at(tower, x, y, k)
}
export function cityFar() {
  let s = skyline(499, 0.73, 124, ['#8A4F9B', '#81529E', '#764E95', '#7648A2', '#6F4696'], 53)
  s += needle(654, 438, 0.99) + skyline(509, 0.91, 79, ['#554186', '#694486', '#713E89', '#48458E', '#704592'], 34)
  let r = seed(681)
  for (let i = 0; i < 20; i++) {
    let x = i * 92 - 33,
      y = 335 + 115 * r(),
      w = 52 + r() * 60,
      h = 300
    s +=
      box(x, y, w, h, 1, saturated[i % 5]) +
      box(x, y - 17, w * 0.38, 25, 1, '#413173') +
      windows(x + 6, y + 12, 4, 11, w / 4.55, 18, i % 5 === 1 ? neon : '#9C8AF4', i + 55)
  }
  s +=
    rect(0, 623, 1680, 104, '#201D49') +
    series(70, (i) =>
      box(81 + 1490 * r(), 525 + r() * 212, 23 + r() * 116, r() * 5 + 1, 2, i % 5 ? '#694682' : '#7F83D6')
    )
  return s
}
export function vending(i = 0) {
  let d = box(2, 8, 157, 251, 8, ink, 4) + box(4, 4, 149, 247, 6, '#BE2364', 4) + rect(13, 11, 132, 14, '#FF446A')
  d +=
    box(11, 31, 135, 128, 4, '#C6F6FE', 5) +
    box(32, 208, 92, 31, 3, ink, 4, '#D95B88') +
    box(38, 211, 79, 10, 1, mid)
  for (let row = 0; row < 3; row++) {
    d += box(15, 66 + row * 40, 127, 11, 1, '#584680')
    for (let col = 0; col < 6; col++) {
      let x = 21 + col * 20,
        y = 40 + row * 40
      d +=
        box(x, y, 13, 24, 3, [neon, mid, '#2AA6CE', '#DF9246'][(row + col) % 4], 1.9, ink) +
        rect(x + 1, y + 4, 11, 4, S) +
        box(x + 2, y + 28, 11, 4, 2, row + col === i + 1 ? H : aqua)
    }
  }
  d +=
    box(98, 170, 41, 23, 4, ink) +
    ln('M108 178H129', 4, i % 2 ? H : C) +
    pad(43, 182, 19, S, -12) +
    ln('M11 28H145', 3, i % 2 ? S : aqua)
  return d
}
export function maneki(i = 0) {
  let rim = [C, '#95FFFF', P, '#99F4FE'][i],
    d = 'M-81 -33L-74 -106L-24 -83Q0 -88 24 -83L74 -106L81 -33Q104 28 57 53Q4 74 -57 53Q-104 28 -81 -33Z'
  let s =
    p(d, ink, 19, '#3F3EB2') +
    ln(d, 8, rim) +
    twin(ln('M-58 -16Q-41 -42 -25 -16', 7, neon)) +
    ln('M-23 7Q-5 24 0 6Q9 23 25 6M-63 2L-96 6M-63 14L-94 24M63 2L96 6M63 14L94 24', 5, rim) +
    pad(0, -61, 18, G)
  s += at(box(-21, -47, 43, 86, 20, ink, 6, neon) + pad(1, -19, 18, G), 88, 28, 1, -17 + i * 8)
  return at(s, 120, 128)
}
export function rain(i) {
  let r = seed(777),
    s = ''
  for (let j = 0; j < 147; j++) {
    let speed = 18 + r() * 22,
      x = r() * 1680,
      y = ((r() * 780 + i * 195) % 780) - 43
    s += ln(
      'M' + tx(x) + ' ' + tx(y) + 'l-8 ' + tx(speed),
      j % 4 === 0 ? 1.85 : 1.12,
      j % 3 === 0 ? '#CCCBFD7A' : '#85E7F464'
    )
  }
  return s
}
export function cityMid() {
  const pal = ['#2A1D4B', '#362257', '#2B235A', '#242250', '#171A48']
  let s = ''
  for (let [j, [x, y, w]] of [
    [-25, 35, 206],
    [130, 220, 224],
    [303, 105, 182],
    [453, 335, 168],
    [575, 479, 94],
    [1112, 354, 209],
    [1237, 181, 173],
    [1380, 58, 215],
    [1543, 174, 225]
  ].entries()) {
    s +=
      rect(x, y, w, 728 - y, pal[j % 5]) +
      rect(x, y, 26, 728 - y, ink) +
      box(x - 5, y - 7, w + 10, 18, 1, ink) +
      rect(x + 3, y, w - 6, 5, j % 3 ? neon : C) +
      windows(x + 38, y + 28, 6, 20, (w - 41) / 6, 23, j % 3 === 0 ? '#636DD4' : '#9650A4', j * 426)
    s +=
      box(x + w - 24, y - 47, 5, 42, 1, ink) + c(x + w - 22, y - 45, 3.8, neon) + rect(x + 17, y - 18, 46, 16, mid)
  }
  s +=
    at(maneki(), 269, 77, 0.929) +
    neonKanji('ニャー', 259, 280, 257, 100, neon) +
    neonKanji('猫', 1114, 303, 145, 131, C) +
    neonKanji('渋谷', 1217, 224, 225, 89, H)
  s += at(vending(), 249, 394, 0.86) + at(vending(3), 404, 424, 0.74) + at(vending(2), 1354, 396, 0.94)
  s +=
    box(1286, 63, 87, 177, 7, ink, 6, '#F85FBC') +
    series(2, (i) => label(['ネ', 'コ'][i], 1329, 115 + i * 76, 65, i ? neon : C, TITLE)) +
    pad(1329, 48, 29, H, -13, 4, ink)
  s += neonKanji('桜', 54, 72, 169, 153, P) + neonKanji('ゲーム', 1436, 337, 254, 96, C)
  let rail =
    rect(0, 588, 1680, 44, ink) +
    rect(0, 594, 1680, 17, '#4D357D') +
    rect(0, 595, 1680, 4, neon) +
    rect(0, 606, 1680, 3, '#BA4D9A') +
    series(8, (i) => p('M' + (59 + i * 234) + ' 629l27 30v72h28v-72l27 -30Z', ink))
  rail += series(
    17,
    (i) =>
      box(39 + i * 102, 531, 96, 55, 6, '#37376B', 3, ink) +
      box(47 + i * 102, 542, 39, 22, 2, '#9AD6F8') +
      box(94 + i * 102, 542, 28, 22, 1, '#6287DE') +
      rect(41 + i * 102, 569, 91, 5, neon)
  )
  s += rail
  s += ln(
    'M-10 13Q389 168 689 -17M-28 37Q211 175 314 93M934 -37Q1349 194 1716 -9M1192 -42Q1493 197 1726 14',
    4.5,
    ink
  )
  s += twin(
    at(
      box(-21, -370, 41, 845, 4, ink) +
        box(-66, -270, 127, 16, 3, ink) +
        box(-55, -310, 113, 12, 4, ink) +
        box(-15, -252, 7, 722, 2, '#42346C'),
      94,
      329,
      1,
      5
    ),
    840
  )
  s += rain(0)
  return s
}
