import {
  I,
  G,
  M,
  S,
  H,
  sin,
  cos,
  PI,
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
  within,
  poly,
  pad,
  series
} from './core.mjs'
// Horizon, architecture et végétation, repère paysage 1680 × 720.
export function cloud(x, y, k, f, sh = '#FFE49D', half = false) {
  let d =
    'M-211 23Q-240 22 -225 13Q-220 9 -167 9Q-188 -5 -168 -8H-121Q-144 -32 -96 -39Q-90 -65 -56 -57Q-52 -81 -26 -69Q-3 -118 39 -80Q70 -78 68 -49Q108 -60 119 -26Q162 -28 157 -6H193Q214 -4 200 4H94Q85 12 99 14H209Q248 14 223 24H-211Z'
  let s = p(d, f)
  if (sh)
    s += within(
      d,
      p(
        'M-150 -25Q-82 -49 -87 -3Q-69 -20 -42 -17C-59 -50 24 -61 19 -15Q60 -49 91 -21Q126 -39 131 -10H205V1H54Q36 3 35 15H215V30H-166Z',
        sh
      )
    )
  return at(s + box(-142, 36, 202, 5, 3, f) + box(81, 36, 42, 5, 3, f), x, y, k, 0, k * (half ? 0.62 : 1))
}
export function haze(x, y, k, f) {
  return at(
    box(-165, -4, 310, 9, 4, f) +
      box(-117, -12, 158, 12, 6, f) +
      box(-89, -20, 92, 12, 6, f) +
      box(57, 11, 127, 7, 3, f) +
      box(-12, 10, 40, 4, 2, f),
    x,
    y,
    k
  )
}
export function pine(x, y, k = 1, ink = '#422E54', leaf = '#42496B', lite = '#68618A', flip = 1) {
  const branch = p(
    'M-12 0Q-35 -37 1 -84L-15 -113L-64 -115L-22 -118L-47 -135L-13 -121L0 -110L-16 -157L-52 -173L-16 -163L12 -190L-6 -157L6 -121L26 -139L18 -163L34 -142L77 -145L33 -133L6 -104L16 -78L-8 -52L21 -69L65 -69L21 -62L-12 -40L4 0Z',
    ink
  )
  let clusters = [
    [-57, -123, 0.97],
    [-29, -175, 0.8],
    [46, -150, 1],
    [9, -191, 0.7],
    [68, -80, 0.99],
    [-12, -99, 0.57]
  ]
  let canopy = clusters
    .map(([xx, yy, s]) =>
      at(
        p('M-48 5Q-52 -6 -37 -8Q-37 -21 -16 -18Q-2 -37 14 -19Q39 -25 36 -11Q58 -4 48 6Q-2 17 -48 5Z', leaf) +
          p(
            'M-41 -1Q-22 -9 -19 -4Q-4 -21 16 -9Q33 -18 44 -6Q36 -16 29 -15Q24 -22 14 -19Q-1 -33 -14 -17Q-32 -19 -41 -1Z',
            lite
          ),
        xx,
        yy,
        s
      )
    )
    .join('')
  return at(branch + canopy, x, y, k * flip, 0, k)
}
export function blossomCluster(x, y, k = 1, palette = ['#C54D77', '#F47899', '#FFADBE', '#FFE0D6'], sd = 12) {
  let rand = seed(sd),
    [deep, dark, mid, light] = palette
  let s = '',
    petals = ''
  let clumps = [
    [-56, 7, 33],
    [-26, 0, 45],
    [8, -13, 46],
    [42, -2, 40],
    [70, 18, 22],
    [27, 22, 32],
    [-12, 19, 32],
    [-44, 32, 14]
  ]
  for (let [cx, cy, r] of clumps) {
    let pts = Array.from({ length: 27 }, (_, i) => {
      let a = (i * PI * 2) / 27
      let rr = r * (0.81 + rand() * 0.28)
      return [cx + rr * cos(a), cy + rr * sin(a) * 0.8]
    })
    s += poly(pts, deep)
  }
  for (let [cx, cy, r] of clumps) {
    s += e(cx - 3, cy - 7, r * 0.97, r * 0.69, dark) + e(cx - 7, cy - 13, r * 0.84, r * 0.58, mid)
    if (cy < 14) s += e(cx - 9, cy - 17, r * 0.67, r * 0.5, light)
    for (let n = 0; n < 9; n++) {
      let x1 = cx + r * (rand() * 1.7 - 0.85),
        y1 = cy + r * (rand() * 1.22 - 0.65),
        r1 = rand() * 6 + 3
      petals += at(
        p(
          'M-7 0L-10 -4L-3 -4L-2 -9L3 -6L8 -8L7 -1L10 3L4 5L2 8L-5 5L-9 4Z',
          y1 < cy - 3 ? light : y1 > cy + 8 ? dark : mid
        ),
        x1,
        y1,
        r1 / 9,
        rand() * 360
      )
    }
  }
  return at(s + petals, x, y, k)
}
export function sakuraTree(x, y, k = 1, flip = 1, shade = 0, sd = 1) {
  const wood = shade ? '#654059' : '#442845',
    edge = shade ? '#AC5671' : '#7C3A4B'
  let palette = shade ? ['#C75985', '#F68198', '#FFAAAD', '#FFC0B4'] : ['#A93168', '#E66082', '#FF98AC', '#FFCDC7']
  let trunk =
    'M-23 0Q-6 -13 -14 -58Q-56 -101 -48 -143L-105 -166L-162 -156L-123 -174L-144 -203L-103 -183L-60 -185L-85 -213L-128 -238L-79 -228L-62 -255L-62 -228L-34 -198L-36 -226L-70 -293L-29 -249L-8 -276L-22 -228L1 -199L66 -250L84 -293L82 -251L132 -267L77 -231L49 -201L147 -219L190 -255L159 -207L92 -190L47 -162L23 -127L68 -142L84 -170L87 -150L143 -149L83 -132L30 -99L5 -70L9 -21L33 -3Z'
  let back = [
    [-82, -241, 0.91],
    [-153, -182, 0.83],
    [48, -230, 1.08],
    [132, -212, 0.93],
    [50, -169, 0.71]
  ]
  let front = [
    [-118, -254, 0.92],
    [-51, -301, 1.07],
    [45, -287, 1.05],
    [130, -253, 0.86],
    [193, -230, 0.56],
    [-143, -188, 0.66],
    [-39, -212, 0.73],
    [126, -153, 0.68]
  ]
  let s =
    back.map(([a, b, z], i) => blossomCluster(a, b, z, palette, sd + i * 193)).join('') +
    p(trunk, wood) +
    p(
      'M-8 -61Q-32 -114 -20 -164L-5 -188L-9 -144Q-11 -105 12 -120Q-6 -95 -8 -61ZM-2 -74L41 -119L113 -149L50 -120Z',
      edge
    ) +
    front.map(([a, b, z], i) => blossomCluster(a, b, z, palette, sd + i * 13)).join('')
  return at(s, x, y, k * flip, 0, k)
}
export function shide(x, y, k = 1, a = 0, col = S) {
  return at(p('M-5 0H5L1 10L10 8L7 22L17 19L13 34H2L6 25L-5 28L-1 16L-10 18Z', col, 1.5, '#8E503D'), x, y, k, a)
}
export function shimenawa(x, y, w, bend = 29, n = 5, col = G, sw = 7) {
  let d = 'M' + x + ' ' + y + 'q' + w / 2 + ' ' + bend * 2 + ' ' + w + ' 0'
  return (
    ln(d, sw + 3, '#562F45') +
    ln(d, sw, col) +
    ln(d, sw * 0.66, '#BE693F', ' stroke-dasharray="2 7"') +
    series(n, (i) => {
      let t = (i + 1) / (n + 1)
      return shide(x + t * w, y + 4 * bend * (1 - t) * t, 0.3 + sw / 13, (0.5 - t) * 43)
    })
  )
}
export function torii(x, y, k = 1, bright = true, hang = true) {
  let dark = bright ? '#422943' : '#713B62',
    red = bright ? '#E43A32' : '#B94959',
    light = bright ? '#FF7F43' : '#EB7355',
    gold = bright ? G : '#E08D52'
  let s = twin(
    p('M-116 0L-95 -247L-70 -247L-85 0Z', red, 4, dark) +
      p('M-110 -12L-92 -238H-84L-100 -12Z', light) +
      p('M-119 0L-113 -47H-81L-79 0Z', dark) +
      box(-119, -50, 42, 8, 2, gold, 2.4, dark) +
      box(-101, -219, 36, 12, 2, dark)
  )
  s += p('M-142 -201H142L136 -182H-136Z', red, 4, dark) + ln('M-136 -197H135', 4, light)
  s +=
    p('M-178 -267Q0 -226 178 -267L164 -244Q0 -201 -164 -244Z', dark) +
    p('M-158 -245Q0 -213 158 -245L140 -226Q0 -199 -140 -226Z', red, 4, dark) +
    ln('M-160 -254Q0 -222 160 -254', 4, gold) +
    p('M-16 -233H16L14 -183H-14Z', dark, 2, gold) +
    pad(0, -207, 11, gold, -7)
  if (hang) s += shimenawa(-77, -178, 154, 22, 5, gold, 6)
  return at(s, x, y, k)
}
export function pagoda(x, y, k = 1, col = '#7A3954', tile = '#4E3557', light = '#F89065', n = 5) {
  let s = box(-53, -46, 106, 47, 3, col) + rect(-62, -10, 124, 10, tile)
  for (let i = 0; i < n; i++) {
    let h = -i * 45 - 43,
      sx = 1 - i * 0.11
    s += at(
      rect(-51, -8, 102, 37, col) +
        series(6, (j) => rect(-43 + j * 16, -4, 7, 21, light)) +
        rect(-52, -8, 104, 10, tile) +
        rect(-56, 13, 112, 4, tile) +
        p('M-89 -28Q-54 -18 -33 -39L0 -60Q47 -25 66 -25L89 -28L82 -18Q14 2 -82 -18Z', tile) +
        p('M-84 -23Q0 1 84 -23L73 -16Q0 4 -73 -16Z', light) +
        twin(box(-77, -15, 5, 12, 1, col) + box(-64, -14, 5, 16, 1, col)),
      0,
      h,
      sx,
      0,
      1
    )
  }
  let tip = -n * 45 - 47
  s +=
    ln('M0 ' + tip + 'v-65', 4, tile) +
    series(5, (i) => e(0, tip - i * 7, 9 - i, 3, tile)) +
    c(0, tip - 62, 5, light)
  return at(s, x, y, k)
}
export function stoneLamp(x, y, k = 1) {
  return at(
    p('M-15 0L-17 -9L-8 -15L-6 -41H6L8 -15L17 -9L15 0Z', '#7B6880', 3, I) +
      rect(-13, -69, 26, 28, '#FFB84F') +
      rect(-11, -60, 22, 12, H) +
      ln('M-12 -68V-42H12V-68M1 -68V-42', 4, I) +
      p('M-24 -63Q-19 -73 0 -81Q19 -73 24 -63Z', '#555274', 3, I) +
      e(0, -83, 5, 7, '#8B7889', 3, I) +
      box(-17, -44, 34, 8, 2, '#766881', 3, I) +
      ln('M-2 -30L-4 -15', 2, S),
    x,
    y,
    k
  )
}
export function waterLine(x, y, w, col, thick = 2, sd = 0) {
  let rand = seed(sd + 85)
  return p(
    'M' +
      x +
      ' ' +
      y +
      'l' +
      tx(w * 0.28) +
      ' ' +
      -thick +
      'h' +
      tx(w * 0.7) +
      'l' +
      tx(w * 0.02) +
      ' ' +
      thick * 0.65 +
      'l' +
      -tx(w * 0.72) +
      ' ' +
      thick * 0.95 +
      'Z',
    col
  )
}
export function rocks(x, y, w, h, top, shade, sd = 20) {
  let rng = seed(sd)
  let pts = [
    [0, 0],
    [0, w * 0.04],
    [w, w * 0.04],
    [w, 0]
  ]
  for (let i = 0; i < 16; i++) {
    let t = (16 - i) / 16
    pts.push([w * t, -h * (0.125 + rng() * 0.27 + 0.624 * sin(PI * t))])
  }
  return at(
    poly(pts, shade) +
      poly(
        pts.slice(4).concat(
          pts
            .slice(4)
            .reverse()
            .map(([px, py]) => [px, py * 0.78])
        ),
        top
      ),
    x,
    y
  )
}
