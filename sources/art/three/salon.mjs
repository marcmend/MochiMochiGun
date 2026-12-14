import { I, B, G, H, M, W, S, WHITE, P, PI, sin, cos, mix } from '../core.mjs'
import { at3, front, paw, zero, one } from './accents.mjs'
const lacquer = '#713347',
  mats = '#EEBC68',
  fur = '#F3A759',
  plum = '#4C2540',
  cedar = '#B65C3C',
  cord = '#D99A57'
const raspberry = '#C72F48',
  papaya = '#FF6845',
  butter = '#FFCD80',
  russet = '#912537',
  denim = '#3F528C'
function flower(p, x, y, z, k, angle) {
  at3(
    p,
    [x, y, z],
    k,
    (p) => {
      for (let i = 0; i < 5; i++) {
        let t = i * 0.4 * PI
        p.disc([sin(t) * 0.12, cos(t) * 0.12, 0.025], 0.065, 0.103, H, 7, -72 * i)
        p.disc([sin(t) * 0.079, cos(t) * 0.079, 0.03], 0.031, 0.057, '#FFA36C', 6, -72 * i)
      }
      p.disc([0, 0, 0.033], 0.05, 0.05, glint, 7)
    },
    [0, 0, angle]
  )
}
const glint = '#FFF4CE'
function kotatsu(p) {
  p.orb([0, -1.936, 0], [3.823, 0.233, 1.975], '#A65D40', 19, 4, zero, 'flat')
  const step = (u, v, q = 0) => {
    let w = 2.14 + 0.92 * v + 0.513 * v * v,
      x = u * w,
      y = -0.074 - 1.855 * v
    const phi = (u + 1) * PI * 5
    return [x, y + 0.089 * cos(phi + 0.74) * v * v, 1.284 + 0.52 * v + 0.14 * sin(phi) * v + q]
  }
  // Pentes de tissu, plis, bandes de brocart et passementerie suivent les mêmes points.
  for (let i = 0; i < 40; i++) {
    const a = i / 20 - 1,
      b = (i + 1) / 20 - 1
    const strip = (v, w, col, z = 0) => p.face([step(a, v, z), step(b, v, z), step(b, w, z), step(a, w, z)], col)
    for (let j = 0; j < 6; j++) {
      let cols = [raspberry, '#E44840', '#D43C37', '#B9233E', russet, raspberry, '#DE3139', papaya]
      strip(j / 6, (j + 1) / 6, cols[i % 8])
    }
    strip(0.23, 0.306, '#AE333B', 0.011)
    strip(0.306, 0.324, '#FFC152', 0.016)
    strip(0.437, 0.66, i % 4 === 0 ? '#DC4A3F' : '#CF4A3E', 0.028)
    strip(0.424, 0.44, '#F89954', 0.031)
    strip(0.65, 0.665, '#F89954', 0.031)
    strip(0.875, 0.921, '#FFB14D', 0.041)
    strip(0.966, 1.006, russet, 0.043)
  }
  for (let s of [-1, 1]) {
    p.face([step(s, 0), step(s, 1), [3.59 * s, -1.819, -1.641], [s * 2.23, -0.131, -1.158]], russet)
  }
  for (let i = -2; i <= 2; i++) {
    const [x, y, z] = step(i * 0.407, 0.54)
    flower(p, x, y, z + 0.189, 1, i * 15)
  }
  p.box([0, -0.076, 0.125], [4.548, 0.351, 2.978], plum)
  p.box([0, 0.034, 0.152], [4.584, 0.245, 2.998], cedar)
  p.box([0, 0.07, 1.667], [4.372, 0.031, 0.047], fur)
  p.box([0, 0.178, 0.14], [4.607, 0.062, 3.019], '#CB7842')
  // Bol de mandarines et tasse de thé, décalés vers les coins du plateau.
  at3(p, [1.543, 0.224, 0.541], 0.817, (p) => {
    p.cyl([0, 0.109, 0], 0.655, 0.502, 0.216, denim, 14)
    p.cyl([0, 0.166, 0], 0.652, 0.624, 0.042, H, 14)
    for (let [x, y, z] of [
      [-0.319, 0.341, 0.053],
      [0.324, 0.335, -0.037],
      [0, 0.336, 0.289],
      [0.062, 0.56, -0.119]
    ]) {
      p.orb([x, y, z], [0.275, 0.219, 0.248], '#FF922D', 9, 5)
      p.gem([x + 0.068, y + 0.193, z], [0.128, 0.044, 0.072], M, [0, 0, 18])
      p.disc([x - 0.132, y + 0.088, z + 0.209], 0.072, 0.022, H, 8, 21)
    }
  })
  at3(
    p,
    [-1.872, 0.218, 0.574],
    1,
    (p) => {
      p.cyl([0, 0.312, 0], 0.262, 0.226, 0.582, '#5FA789', 12)
      p.cyl([0, 0.503, 0], 0.271, 0.267, 0.06, G, 12)
      p.cyl([0, 0.595, 0], 0.268, 0.256, 0.068, glint, 12)
      p.cyl([0, 0.635, 0], 0.237, 0.218, 0.014, '#44652F', 12)
      paw(p, 0, 0.249, 0.261, 0.304, W)
    },
    [7, 0, 0]
  )
}
function whiskered(p) {
  p.orb([0, 0.106, 0], [0.812, 0.588, 0.591], I, 12, 6)
  for (let s of [-1, 1]) {
    p.cyl([s * 0.614, 0.485, 0.018], 0.011, 0.287, 0.65, I, 4, [0, 0, -s * 28])
    p.disc([s * 0.682, 0.565, 0.189], 0.089, 0.131, '#8C5762', 3, s * -27)
  }
  p.disc([0, 0.154, 0.592], 0.052, 0.035, P, 3, 180)
  p.ribbon(
    [
      [-0.106, 0.094, 0.604],
      [-0.038, 0.086, 0.607],
      [0, 0.112, 0.607],
      [0.039, 0.086, 0.607],
      [0.105, 0.096, 0.604]
    ],
    0.016,
    W
  )
}
function carton(g, p, name, loc, k, turn, side) {
  const w = 2.63,
    d = 1.859,
    h = 1.248
  at3(
    p,
    loc,
    k,
    (p) => {
      p.orb([0, -0.054, 0], [1.927, 0.157, 1.571], '#9F5446', 11, 4, [7, 0, 0], 'flat')
      p.box([0, h - 0.101, 0], [w, 0.187, d], plum)
      p.box([0, h * 0.5, d / 2], [w, h, 0.078], '#EA9A44')
      p.box([0, h * 0.45, d * 0.52], [w, 0.099, 0.063], '#E8983C')
      for (let s of [-1, 1]) {
        p.box([s * w * 0.49, h * 0.51, 0], [0.069, h, d], s > 0 ? '#A15E32' : '#E88640')
        p.box([s * (w * 0.56), h + 0.214, 0], [0.628, 0.061, d], '#F4A14B', [0, 0, s * 43])
      }
      p.box([0, h + 0.264, -d * 0.61], [w, 0.073, 0.907], '#BD7036', [36, 0, 0])
      p.box([0, h - 0.189, d * 0.686], [w, 0.081, 0.876], plum, [32, 0, 0])
      p.box([0, h - 0.15, d * 0.686], [w - 0.015, 0.079, 0.855], butter, [32, 0, 0])
      paw(p, -0.47, 0.365, 1.006, 0.571, lacquer)
      for (let i = 0; i < 3; i++) front(p, 0.495 + 0.092 * i, 0.456, 0.993, i === 1 ? 0.021 : 0.045, 0.309, plum)
      front(p, 0.58, 0.243, 0.995, 0.551, 0.043, plum)
      front(p, -1.094, 0.557, 0.995, 0.147, 1.103, '#F3BA64')
      for (let s of [-1, 1]) front(p, s * 1.229, 0.574, 0.996, 0.016, 1.108, cedar)
    },
    [6, turn, 0]
  )
  const m = g.group('Pensionnaire' + name, [loc[0], loc[1] + h * k, loc[2] + 0.065], (p) =>
    at3(p, zero, k, whiskered, [0, turn * 0.38, 0])
  )
  const eyes = g.group(
    'Clignement' + name,
    [0, 0.309 * k, 0.627 * k],
    (p) => {
      for (let s of [-1, 1]) {
        p.disc([s * 0.272 * k, 0, 0], 0.106 * k, 0.153 * k, H, 12)
        p.disc([(s * 0.272 + 0.014 * side) * k, 0, 0.013], 0.039 * k, 0.13 * k, I, 10)
        p.disc([(s * 0.272 - 0.056) * k, 0.084 * k, 0.017], 0.022 * k, 0.022 * k, WHITE, 6)
      }
    },
    m
  )
  const b = side > 0 ? 0.136 : 0.485
  return [
    [
      m,
      't',
      [zero, [0, 0.089, 0], [0, 0.041, 0], [0, -0.449, 0], [0, -0.419, 0], zero],
      [0, 0.23, 0.47, 0.74, 0.853, 1]
    ],
    [m, 'r', [zero, [0, -6, 5 * side], zero, [0, 3, -4 * side], zero]],
    [
      eyes,
      's',
      [one, one, [1, 0.068, 1], one, one, [1, 0.066, 1], one, one],
      [0, b, b + 0.035, b + 0.055, b + 0.307, b + 0.322, b + 0.347, 1]
    ]
  ]
}
function yarn(p, r, col, light) {
  at3(p, zero, r, (p) => {
    p.orb(zero, [1, 1, 1], col, 16, 8)
    const line = (lat, rot, angle, start, end) => {
      at3(
        p,
        zero,
        1,
        (p) => {
          let pts = []
          for (let i = 0; i < 11; i++) {
            let t = start + ((end - start) * i) / 10
            let r = Math.sqrt(1 - lat * lat) + 0.016
            pts.push([r * sin(t), lat, r * cos(t)])
          }
          p.line(pts, 0.046, light, 4)
        },
        [rot, 0, angle]
      )
    }
    for (let i = -4; i <= 4; i++) line(0.193 * i, 6, 34, -1.589, 1.365)
    for (let i = -2; i <= 1; i++) line(0.192 * i - 0.06, -24, -39, -1.338, 1.388)
    for (let i = -2; i <= 0; i++) line(0.203 * i - 0.354, -2, 32, -1.458, 1.015)
    p.disc([-0.412, 0.452, 0.855], 0.106, 0.149, S, 11, -22)
    p.disc([-0.604, 0.291, 0.821], 0.047, 0.048, WHITE, 7)
  })
}
function cushion(p, col) {
  let x = 1.375,
    h = 0.336
  p.box([0, 0, 0], [x * 2, 0.482, 1.841], col)
  p.orb([0, h * 0.26, 0], [x * 1.042, h, 1.053], col, 12, 5)
  p.box([0, 0, 0.94], [x * 2, 0.043, 0.063], G)
  for (let i = -4; i <= 4; i++) {
    let px = i * 0.289
    for (let r of [0.119, 0.076, 0.035]) {
      let pts = Array.from({ length: 7 }, (_, j) => [
        px + cos((j * PI) / 6) * r,
        0.042 + sin((j * PI) / 6) * r,
        0.974
      ])
      p.ribbon(pts, 0.014, mix(col, WHITE, 0.474))
    }
  }
  for (let s of [-1, 1]) {
    let xx = s * 1.332
    p.line(
      [
        [xx, 0, 0.945],
        [xx + 0.103 * s, -0.203, 0.992]
      ],
      0.028,
      G
    )
    p.cyl([xx + s * 0.127, -0.296, 1.051], 0.047, 0.097, 0.197, G, 7, [0, 0, s * 17])
    p.gem([xx + s * 0.089, -0.203, 1.046], [0.078, 0.078, 0.073], H)
  }
}
function tower(p) {
  p.cyl(zero, 1.418, 1.401, 0.144, lacquer, 21)
  p.cyl([0, 0.079, 0], 1.406, 1.407, 0.077, butter, 21)
  p.cyl([0, 1.564, 0], 0.478, 0.489, 2.943, '#ECAB57', 14)
  for (let n = 0; n < 21; n++) {
    let y = 0.158 + 0.129 * n
    p.cyl([0, y, 0], 0.501, 0.501, 0.068, n % 2 ? '#B55B41' : cedar, 12, [0, 0, 7], 'toon', true)
    p.cyl([0, y + 0.031, 0], 0.505, 0.505, 0.017, glint, 12, [0, 0, 7], 'flat', true)
  }
  p.cyl([0, 2.998, 0], 1.087, 1.081, 0.124, lacquer, 18)
  p.cyl([0, 3.102, 0], 1.101, 1.092, 0.116, '#FDB353', 18)
  p.cyl([0, 3.613, 0], 0.776, 0.819, 0.94, '#E3603F', 12)
  p.orb([0, 4.006, 0], [0.77, 0.16, 0.604], '#DF7046', 10, 4)
  for (let s of [-1, 1]) p.cyl([s * 0.64, 4.115, 0.102], 0.012, 0.274, 0.605, '#E3603F', 5, [0, 0, s * -27])
  p.disc([0, 3.518, 0.812], 0.505, 0.433, butter, 20)
  p.disc([0, 3.518, 0.82], 0.459, 0.376, I, 21)
  for (let s of [-1, 1]) {
    p.disc([0.172 * s, 3.477, 0.829], 0.079, 0.113, '#9DEE96', 9)
    p.disc([0.181 * s, 3.477, 0.838], 0.025, 0.095, I, 8)
  }
}
export function buildSalon(g) {
  let tracks = []
  g.group('Kotatsu', zero, (p) => {
    at3(p, [0.446, -0.157, -0.418], 1, kotatsu, [6, 0, 0])
    at3(p, [5.187, -1.521, -0.183], 1, tower, [6, 0, 0])
    at3(p, [-4.519, -2.131, 0.218], 1.088, (p) => cushion(p, B), [9, 8, 4])
    at3(p, [-4.723, -1.664, 0.299], 1.012, (p) => cushion(p, raspberry), [7, -9, -6])
    at3(p, [3.271, -2.209, 0.233], 1.249, (p) => cushion(p, denim), [6, -7, 4])
    tracks.push(...carton(g, p, 'A', [-4.488, -1.192, -0.786], 0.927, 19, -1))
    tracks.push(...carton(g, p, 'B', [7.226, -2.726, 0.225], 1.28, -17, 1))
    tracks.push(...carton(g, p, 'C', [-7.75, -1.79, -0.205], 1.12, 12, 1))
    for (let [x, y, z, r, col, hi] of [
      [-5.969, -2.397, 1.697, 0.72, '#3CA590', '#98F7C0'],
      [4.18, -2.032, 2.057, 0.942, '#C44166', '#FFA1AD']
    ]) {
      p.orb([x + 0.067, y - 0.94 * r, z], [1.156 * r, 0.115, 0.712], '#A55846', 15, 3)
      at3(p, [x, y, z], 1, (p) => yarn(p, r, col, hi))
      let pts = Array.from({ length: 19 }, (_, i) => [
        x + (x < 0 ? 1 : -1) * i * 0.156,
        y - 0.766 * r + 0.172 * sin(i * 0.431),
        z + 0.129 * cos(i * 0.551)
      ])
      p.line(pts, 0.052, plum, 5)
      p.line(
        pts.map(([xx, yy, zz]) => [xx, yy, zz + 0.046]),
        0.027,
        hi,
        5
      )
    }
  })
  let bob = g.group('PelotePendule', [4.326, 1.344, 0.67], (p) => {
    p.segment(zero, [0, -1.052, 0], 0.023, plum, 7)
    at3(p, [0, -1.265, 0], 1, (p) => yarn(p, 0.256, raspberry, S))
  })
  tracks.push([bob, 'r', [zero, [0, 0, -19], zero, [0, 0, 19], zero, [0, 0, -19], zero, [0, 0, 19], zero]])
  let vapor = g.group('The', [-1.425, 0.556, 0.376], (p) => {
    for (let j of [-1, 1]) {
      let pts = Array.from({ length: 12 }, (_, i) => [0.077 * j + 0.064 * sin(i * 0.491), i * 0.058, 0])
      p.ribbon(pts, 0.036, glint)
    }
  })
  tracks.push(
    [vapor, 'r', [zero, [0, 0, -14], zero, [0, 0, 14], zero]],
    [vapor, 's', [one, [0.87, 0.63, 1], one, [0.973, 1.226, 1], one]]
  )
  g.clip('kotatsu', 5.49, tracks)
}
