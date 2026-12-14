import {
  I,
  R,
  P,
  G,
  B,
  M,
  C,
  WHITE,
  S,
  H,
  L,
  min,
  max,
  PI,
  tx,
  seed,
  p,
  ln,
  box,
  c,
  rect,
  gr,
  at,
  twin,
  clip,
  poly,
  sakura,
  pad,
  wave,
  series,
  label,
  BODY,
  json,
  render,
  saveRaw,
  blank,
  abs,
  floor,
  ceil
} from './core.mjs'
import { shimenawa, torii } from './scenery.mjs'
import { arenas } from './design.mjs'
import { rope } from './toys.mjs'
const platform = (top, bottom, kind = 'rock', decor = []) => ({ top, bottom, kind, decor })
export const terrains = [
  {
    spawns: [
      [380, 520],
      [2150, 540],
      [960, 600],
      [1600, 600],
      [1270, 380],
      [1300, 620]
    ],
    bento: [
      [540, 535],
      [1080, 620],
      [1730, 622]
    ],
    sections: [
      platform(
        [
          [221, 571],
          [270, 550],
          [311, 520],
          [448, 520],
          [491, 535],
          [581, 535],
          [636, 562]
        ],
        [
          [636, 665],
          [602, 685],
          [573, 756],
          [525, 771],
          [493, 831],
          [415, 859],
          [386, 822],
          [323, 797],
          [310, 728],
          [265, 707],
          [244, 686],
          [221, 682]
        ],
        'rock',
        [[428, 672, 1]]
      ),
      platform(
        [
          [747, 668],
          [840, 607],
          [905, 600],
          [1009, 600],
          [1052, 620],
          [1122, 620],
          [1175, 654],
          [1221, 654],
          [1266, 620],
          [1358, 620],
          [1418, 663],
          [1492, 642],
          [1540, 600],
          [1650, 600],
          [1693, 622],
          [1756, 622],
          [1826, 663]
        ],
        [
          [1826, 757],
          [1783, 784],
          [1778, 815],
          [1726, 858],
          [1694, 847],
          [1603, 914],
          [1578, 910],
          [1531, 932],
          [1453, 894],
          [1413, 924],
          [1364, 919],
          [1329, 966],
          [1239, 988],
          [1214, 953],
          [1150, 940],
          [1123, 904],
          [1052, 923],
          [1032, 896],
          [969, 891],
          [919, 824],
          [872, 821],
          [844, 766],
          [777, 767],
          [747, 747 + 18]
        ],
        'rock',
        [[1286, 794, 1.3]]
      ),
      platform(
        [
          [1114, 398],
          [1180, 380],
          [1334, 380],
          [1391, 393],
          [1444, 393]
        ],
        [
          [1444, 484],
          [1361, 484],
          [1320, 509],
          [1248, 499],
          [1199, 495],
          [1114, 495]
        ],
        'shrine'
      ),
      platform(
        [
          [1935, 560],
          [2002, 531],
          [2050, 531],
          [2089, 540],
          [2215, 540],
          [2267, 575],
          [2320, 575],
          [2360, 602]
        ],
        [
          [2360, 700],
          [2322, 732],
          [2284, 798],
          [2225, 810],
          [2214, 847],
          [2135, 877],
          [2067, 844],
          [2044, 806],
          [1987, 781],
          [1975, 700],
          [1935, 677]
        ],
        'rock',
        [[2135, 693, 1.13]]
      )
    ]
  },
  {
    spawns: [
      [280, 655],
      [2213, 452],
      [735, 435],
      [1735, 603],
      [1184, 294],
      [1240, 722]
    ],
    bento: [
      [449, 655],
      [952, 478],
      [1942, 603]
    ],
    sections: [
      platform(
        [
          [162, 655],
          [500, 655]
        ],
        [
          [500, 913],
          [457, 952],
          [169, 933],
          [162, 856]
        ],
        'roof'
      ),
      platform(
        [
          [601, 435],
          [812, 435],
          [883, 478],
          [993, 478]
        ],
        [
          [993, 838],
          [960, 870],
          [687, 870],
          [659, 831],
          [601, 831]
        ],
        'roof'
      ),
      platform(
        [
          [1056, 294],
          [1320, 294]
        ],
        [
          [1320, 416],
          [1290, 430],
          [1088, 430],
          [1056, 412]
        ],
        'roof'
      ),
      platform(
        [
          [1082, 722],
          [1392, 722],
          [1450, 680],
          [1530, 680]
        ],
        [
          [1530, 894],
          [1487, 935],
          [1116, 935],
          [1082, 894]
        ],
        'roof'
      ),
      platform(
        [
          [1612, 603],
          [2014, 603]
        ],
        [
          [2014, 909],
          [1977, 913],
          [1964, 974],
          [1704, 974],
          [1684, 939],
          [1612, 927]
        ],
        'roof'
      ),
      platform(
        [
          [2118, 452],
          [2385, 452]
        ],
        [
          [2385, 823],
          [2343, 849],
          [2147, 849],
          [2118, 806]
        ],
        'roof'
      )
    ]
  },
  {
    spawns: [
      [371, 414],
      [2245, 409],
      [710, 711],
      [1866, 716],
      [1157, 503],
      [1444, 503]
    ],
    bento: [
      [504, 455],
      [1300, 543],
      [2010, 680]
    ],
    pools: [
      [830, 730, 945, 730],
      [1234, 543, 1366, 543],
      [1610, 742, 1747, 742]
    ],
    sections: [
      platform(
        [
          [173, 455],
          [229, 433],
          [280, 414],
          [425, 414],
          [472, 455],
          [557, 455]
        ],
        [
          [557, 583],
          [519, 643],
          [453, 635],
          [360, 745],
          [297, 711],
          [209, 620],
          [173, 591]
        ],
        'snow'
      ),
      platform(
        [
          [393, 671],
          [529, 671],
          [612, 711],
          [771, 711],
          [811, 730],
          [959, 730],
          [1020, 680],
          [1079, 680]
        ],
        [
          [1079, 864],
          [1002, 945],
          [911, 958],
          [800, 922],
          [706, 949],
          [621, 864],
          [590, 882],
          [490, 781],
          [393, 778]
        ],
        'snow'
      ),
      platform(
        [
          [1031, 535],
          [1095, 503],
          [1189, 503],
          [1234, 543],
          [1366, 543],
          [1411, 503],
          [1500, 503],
          [1562, 550]
        ],
        [
          [1562, 669],
          [1504, 666],
          [1412, 769],
          [1343, 775],
          [1278, 828],
          [1151, 704],
          [1102, 703],
          [1031, 644]
        ],
        'snow'
      ),
      platform(
        [
          [1493, 710],
          [1549, 710],
          [1596, 742],
          [1753, 742],
          [1805, 716],
          [1932, 716],
          [1989, 680],
          [2138, 680]
        ],
        [
          [2138, 810],
          [2011, 860],
          [1926, 949],
          [1802, 925],
          [1690, 973],
          [1510, 879],
          [1493, 839]
        ],
        'snow'
      ),
      platform(
        [
          [2022, 475],
          [2119, 409],
          [2339, 409],
          [2401, 452]
        ],
        [
          [2401, 563],
          [2268, 648],
          [2153, 590],
          [2051, 605],
          [2022, 559]
        ],
        'snow'
      )
    ]
  },
  {
    spawns: [
      [334, 536],
      [2170, 486],
      [777, 703],
      [1731, 703],
      [1098, 357],
      [1375, 594]
    ],
    bento: [
      [474, 536],
      [904, 703],
      [1942, 703]
    ],
    sections: [
      platform(
        [
          [164, 536],
          [574, 536]
        ],
        [
          [574, 795],
          [164, 795]
        ],
        'cardboard'
      ),
      platform(
        [
          [639, 703],
          [1007, 703]
        ],
        [
          [1007, 847],
          [975, 867],
          [697, 867],
          [639, 841]
        ],
        'pillow'
      ),
      platform(
        [
          [982, 357],
          [1220, 357]
        ],
        [
          [1220, 477],
          [982, 477]
        ],
        'scratch'
      ),
      platform(
        [
          [1132, 594],
          [1577, 594]
        ],
        [
          [1577, 960],
          [1132, 960]
        ],
        'kotatsu'
      ),
      platform(
        [
          [1649, 703],
          [1994, 703]
        ],
        [
          [1994, 914],
          [1649, 914]
        ],
        'cardboard'
      ),
      platform(
        [
          [2069, 486],
          [2383, 486]
        ],
        [
          [2383, 611],
          [2343, 637],
          [2116, 637],
          [2069, 608]
        ],
        'pillow'
      )
    ]
  }
]
export function checkTerrain(t) {
  const all = [...t.spawns, ...t.bento]
  for (let sec of t.sections)
    for (let i = 1; i < sec.top.length; i++) {
      const [x, y] = sec.top[i],
        [x0, y0] = sec.top[i - 1]
      if (x <= x0 || abs(y - y0) > x - x0) throw Error('Pente supérieure à 45°')
    }
  for (let [x, y] of all) {
    let match = t.sections.some((s) =>
      s.top.some(([x1, y1], i) => i && s.top[i - 1][1] === y && y1 === y && s.top[i - 1][0] <= x && x1 > x)
    )
    if (!match) throw Error('Repère hors sol ' + [x, y])
  }
}
export function lineAt(top, x) {
  for (let i = 1; i < top.length; i++) {
    let [x0, y0] = top[i - 1],
      [x1, y1] = top[i]
    if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  }
  return x < top[0][0] ? top[0][1] : top.at(-1)[1]
}
function rocky(top, bottom, kind, decor, id) {
  let rng = seed(92 + id * 325),
    snow = kind === 'snow',
    frame = kind === 'shrine'
  let [x, y] = top[0],
    [x2] = top.at(-1),
    w = x2 - x,
    low = max(...bottom.map((b) => b[1])),
    high = min(...top.map((b) => b[1]))
  const colors = snow
    ? ['#1A2243', '#33406C', '#59699E', '#8DA5CE', '#CBDCF9', '#FFF8E3']
    : ['#302340', '#4F2D48', '#70374B', '#AA544F', '#DA7751', '#EDA25B']
  let s = rect(x - 8, high - 8, w + 16, low - high + 20, colors[0])
  for (let row = 0; row < 8; row++) {
    let px = x - 45 - rng() * 70
    let y = high + 9 + row * 71
    while (px <= x2) {
      let tw = 52 + rng() * 106,
        th = 62 + rng() * 85,
        gap = 3 + rng() * 10,
        tip = tw * (0.11 + rng() * 0.52)
      let base =
        'M0 0L' +
        tw +
        ' -29L' +
        (tw + 9) +
        ' 23L' +
        tw * 0.67 +
        ' ' +
        (th - 39) +
        'L' +
        tip +
        ' ' +
        th +
        'L-7 ' +
        th * 0.43 +
        'Z'
      let shade = colors[row >= 3 ? 1 : 1 + floor(rng() * 2)],
        lit = colors[row >= 3 ? 2 : 2 + floor(rng() * 2)]
      s += at(
        p(base, shade, 4, I) +
          poly(
            [
              [0, 0],
              [tw, -28],
              [tw * 0.77, 10],
              [tw * 0.34, 24],
              [tip, th - 10],
              [2, th * 0.4]
            ],
            lit
          ) +
          poly(
            [
              [3, 2],
              [tw * 0.77, -15],
              [tw * 0.66, -5],
              [tw * 0.27, 18],
              [tip, th * 0.52]
            ],
            colors[row >= 3 ? 2 : 3]
          ) +
          poly(
            [
              [tw * 0.66, 28],
              [tw - 9, 8],
              [tw * 0.48, th * 0.68]
            ],
            colors[0]
          ),
        px,
        y + rng() * 22
      )
      px += tw + gap
    }
  }
  if (!frame) {
    for (let [cx, cy, k] of decor) {
      let z =
        id === 0
          ? sakura(0, 0, 42, '#D65C67', 2, I, G, -10)
          : id === 3
            ? pad(0, 0, 38, '#EF935C', 12)
            : torii(0, 31, 0.243, false, false)
      s += at(
        p('M-80 -43L-33 -77L50 -67L81 -31L74 43L12 80L-63 63Z', colors[1], 6, colors[0]) +
          c(0, 0, 54, colors[0], 5, colors[3]) +
          z +
          twin(sakura(-87, -1, 18, '#E47B6A', 3.3, colors[0], G)),
        cx,
        cy,
        k
      )
    }
    let px = x - 25
    while (px < x2 + 20) {
      let wide = 34 + floor(rng() * 48)
      let y0 = lineAt(top, px),
        y1 = lineAt(top, px + wide),
        dz = 40 + rng() * 36
      s +=
        poly(
          [
            [px, y0],
            [px + wide, y1],
            [px + wide - 3, y1 + dz * 0.73],
            [px + 14, y0 + dz],
            [px - 6, y0 + 32]
          ],
          colors[3],
          5,
          I
        ) +
        poly(
          [
            [px, y0 + 6],
            [px + wide, y1],
            [px + wide * 0.67, y1 + 29],
            [px + 8, y0 + 39]
          ],
          colors[4]
        )
      px += wide
    }
  } else {
    s += at(
      box(-10, 6, w + 20, 125, 4, '#602941') +
        box(-10, 21, w + 20, 58, 4, R, 7, I) +
        rect(0, 29, w, 10, '#FF8950') +
        series(8, (i) => box(10 + i * 43, 33, 23, 36, 3, '#AD2E33', 4, I)) +
        ln('M-5 76H346', 10, I) +
        ln('M-5 78H346', 4, G) +
        shimenawa(8, 41, w - 16, 30, 7, H, 9),
      x,
      high
    )
  }
  const curve = (delta) => 'M' + top.map(([xx, yy]) => xx + ' ' + (yy + delta)).join('L')
  let edge = snow ? '#ECF7FF' : frame ? '#F5C275' : '#B6D64A',
    shade = snow ? '#98CBEB' : frame ? '#CE6545' : '#4F7F58'
  s += ln(curve(16), 37, I) + ln(curve(13), 30, shade) + ln(curve(7), 21, edge)
  for (let z = 0; z < w / 17; z++) {
    let xx = x + rng() * w,
      yy = lineAt(top, xx)
    if (!frame && rng() < 0.66) {
      let drop = 26 + rng() * 28
      s += at(
        p('M-15 16Q-13 36 -7 33L-3 ' + drop + 'Q5 ' + drop + ' 5 31L13 19Z', shade, 2, I) +
          p('M-15 12L15 10L0 23L-6 28Z', edge),
        xx,
        yy
      )
    }
    s += at(ln('M-7 11L7 9', 3, rng() < 0.5 ? S : shade), xx, yy + min(5, rng() * 8))
  }
  s += ln(curve(1), 5, I) + ln(curve(6), 4, snow ? WHITE : '#FFF1A2')
  if (!frame && !snow) {
    let loops = ceil(w / 250)
    for (let l = 0; l < loops; l++) {
      let start = x + 12 + ((w - 24) / loops) * l,
        span = (w - 24) / loops,
        base = lineAt(top, start) + 42,
        sh = lineAt(top, start + span) - lineAt(top, start)
      s += gr(
        shimenawa(0, 0, span, 31, 4, G, 6) + twin(c(0, 0, 12, I) + c(0, 0, 7, G) + c(0, 0, 3, I), span * 0.5),
        'translate(' + tx(start) + ' ' + tx(base) + ') skewY(' + tx((Math.atan(sh / span) * 180) / PI) + ')'
      )
    }
  }
  return s
}
function tower(top, bottom, kind, decor, id) {
  let [x, y] = top[0],
    [x1] = top.at(-1),
    w = x1 - x,
    h = max(...bottom.map((a) => a[1])) - y
  let accent = [P, C, G, P, C, '#B28AFF'][id],
    s = rect(-20, -20, w + 40, h + 40, '#252341') + rect(14, 31, w - 28, h - 42, '#393160')
  const rows = ceil(h / 52),
    n = floor((w - 58) / 42)
  let rand = seed(160 + id)
  s += series(rows, (j) =>
    series(n, (i) =>
      at(
        box(0, 0, 33, 42, 2, rand() < 0.48 ? ['#63589A', accent, '#4A4080'][floor(rand() * 3)] : '#191934', 4, I) +
          rect(0, 9, 33, 4, '#33254E'),
        30 + i * 42,
        44 + j * 53
      )
    )
  )
  s += series(3, (j) => ln('M' + (w - 31 + j * 9) + ' 36v' + h, 5, j % 2 ? accent : '#8D7ABD'))
  let bX = w / 2 - 85
  let ySign = min(h - 90, 88)
  s +=
    box(bX, ySign, 170, 65, 6, I, 5, accent) +
    label(['猫', '渋谷', '神', '桜', '温泉', 'モシ'][id], w / 2, ySign + 32, 54, accent, BODY, {
      max: 152,
      stroke: 1.75,
      line: accent
    })
  return (
    at(s, x, y) +
    ln('M' + top.map(([x, y]) => x + ' ' + (y + 15)).join('L'), 44, I) +
    ln('M' + top.map(([x, y]) => x + ' ' + (y + 14)).join('L'), 24, accent) +
    ln('M' + top.map(([x, y]) => x + ' ' + (y + 12)).join('L'), 7, WHITE)
  )
}
function room(top, bottom, kind, decor, id) {
  let [x, y] = top[0],
    [x1] = top.at(-1),
    w = x1 - x,
    h = max(...bottom.map((a) => a[1])) - y
  let s = '',
    rand = seed(901 + id)
  if (kind === 'cardboard')
    s +=
      rect(-4, -5, w + 8, h + 9, '#DC9052') +
      rect(0, 15, w, 50, '#F9B868') +
      rect(0, 63, w, 6, '#65374C') +
      p('M0 65H' + w + 'L0 110Z', '#B66544') +
      rect(w * 0.5 - 25, 0, 50, 91, '#FFE9AC') +
      pad(w * 0.42, h * 0.58, 55, '#8C4543', -12) +
      box(w - 110, h - 95, 85, 58, 4, S, 4) +
      series(12, (i) => rect(w - 100 + i * 5, h - 84, 1 + rand() * 2, 32, I)) +
      ln('M10 18H' + (w - 22), 4, H)
  if (kind === 'pillow')
    s +=
      rect(-2, -5, w + 4, h + 10, id === 1 ? '#C83540' : B) +
      wave(0, 50, 41, id === 1 ? '#E35648' : '#5A67B2', 6, 5, 5) +
      ln('M-1 ' + h * 0.55 + 'Q' + w / 2 + ' ' + h * 0.68 + ' ' + w + ' ' + h * 0.55, 17, I) +
      ln('M-1 ' + h * 0.55 + 'Q' + w / 2 + ' ' + h * 0.68 + ' ' + w + ' ' + h * 0.55, 8, G) +
      series(4, (i) => sakura(43 + i * 84, 45, 19, H, 2.4, I, R)) +
      rect(-8, 0, w + 16, 13, H)
  if (kind === 'scratch')
    s +=
      rect(-5, -5, w + 10, h + 9, '#F1B860') +
      series(8, (i) => ln('M0 ' + i * 17 + 'h' + w, 5, '#995134')) +
      series(6, (i) => rope(i * 60, 50)) +
      rect(0, 0, w, 22, '#CE4B37') +
      ln('M2 25H' + (w - 3), 6, I) +
      rect(0, 2, w, 6, G)
  if (kind === 'kotatsu') {
    s +=
      rect(-5, -5, w + 10, h + 9, '#CD3944') +
      series(6, (i) => rect(i * 83, 0, 29, h, '#E9594F')) +
      series(5, (i) => rect(0, i * 74 + 22, w, 25, '#A42647')) +
      series(6, (i) => ln('M' + (i * 83 + 40) + ' 0v' + h, 3, G)) +
      series(5, (i) => ln('M0 ' + (i * 74 + 57) + 'h' + w, 4, G)) +
      box(-10, -5, w + 20, 51, 3, '#833C33', 7, I) +
      rect(0, 5, w, 13, G) +
      sakura(w / 2, 141, 56, S, 7, I, G)
  }
  return at(s, x, y)
}
export function surface(index) {
  const { sections, pools } = terrains[index]
  let s = sections
    .map((obj, id) => {
      let { top, bottom, kind, decor } = obj,
        pts = top.concat(bottom)
      let fill = (index === 1 ? tower : index === 3 ? room : rocky)(top, bottom, kind, decor, id)
      const border = poly(pts, 'none', 12, I)
      return clip(poly(pts, I), fill + border)
    })
    .join('')
  if (pools)
    for (let [x1, y, x2] of pools)
      s += box(x1, y, x2 - x1, 19, 0, C) + ln('M' + (x1 + 8) + ' ' + (y + 6) + 'h' + (x2 - x1 - 16), 4, S)
  return s
}
export async function makeGround(index) {
  let root = 'arenas/' + arenas[index].id + '/',
    art = surface(index),
    raw = await render(2560, 1080, art, { crisp: true, source: root + 'terrain' })
  let mask = blank(raw.w, raw.h),
    t = terrains[index]
  checkTerrain(t)
  for (let n = 0; n < raw.data.length; n += 4) {
    if (raw.data[n + 3] < 128) raw.data.fill(0, n, n + 4)
    else {
      raw.data[n + 3] = 255
      mask.data.writeUInt32BE(0xffffffff, n)
    }
  }
  for (const [x, y] of t.spawns.concat(t.bento)) {
    if (!mask.data[(y * 2560 + x) * 4] || mask.data[((y - 1) * 2560 + x) * 4])
      throw Error(arenas[index].id + ' hors sol ' + x + ',' + y)
  }
  await saveRaw(root + 'terrain.png', raw)
  await saveRaw(root + 'terrain_mask.png', mask)
  json(root + 'spawns.json', {
    spawns: t.spawns,
    bento: t.bento,
    ...(t.pools ? { pools: t.pools } : {}),
    worldSize: [2560, 1080],
    waterY: 1040
  })
}
