import { buildSalon } from './salon.mjs'
import { buildOnsen } from './onsen.mjs'
import { buildCity } from './city.mjs'
import { Stage } from './mesh.mjs'
import { I, G, W, R, P, S, L, WHITE, PI, mix, sin, seed } from '../core.mjs'
import { arenas, forPhase } from '../design.mjs'
const stone = '#564164',
  dark = '#382844',
  tile = '#482341',
  pillar = '#DE3833',
  ember = '#FFA252',
  water = '#5360A5'
const place = (p, xyz, k, fn, angles = [0, 0, 0]) => p.with(xyz, angles, k, fn)
function rocky(p, x, y, z, w, h, d, rng, snow = false) {
  if (!snow) h = 1.53
  let shade = snow ? ['#6379AE', '#435076', '#26355D'] : ['#AE5965', '#644466', '#493B62']
  p.with([x, y, z], [0, 0, 0], 1, () => {
    p.box([0, -h / 2, 0], [w, h, d], shade[2])
    if (!snow) {
      let end = x > 0 ? -1 : 1
      for (let j = 0; j < 7; j++) {
        let px = end * (w / 2 - 0.06 + j * 0.056)
        p.gem(
          [px, (-h * (j + 0.34)) / 7, d / 2],
          [0.24 + j * 0.043, 0.23 + 0.08 * (j % 3), 0.52],
          shade[(j % 2) + 1],
          [0, 10, j * 23]
        )
      }
      for (let i = 0; i < 18; i++) {
        let px = w * (i / 17 - 0.5)
        p.gem([px, -h + 0.006, d / 2 + 0.088], [0.73, 0.27, 0.68], shade[(i % 2) + 1])
        p.box([px, -h - 0.195 - (i % 3) * 0.035, d / 2 + 0.867], [0.67, 0.041, 0.09], i % 2 ? '#E29DAA' : '#AA89A8')
      }
      p.box([0, -h - 0.104, d / 2 + 0.94], [w + 0.68, 0.068, 0.12], '#433D71')
    }
    p.box([0, -0.091, 0], [w + 0.03, 0.184, d + 0.03], snow ? WHITE : '#894C5B')
    for (let i = 0; i < 28; i++) {
      let size = 0.23 + rng() * 0.52
      let x = w * (rng() - 0.5),
        y = -h * rng() * 0.88 - 0.04
      p.gem([x, y, d * 0.5], [size, size * (0.33 + rng() * 0.4), size * 0.78], shade[Math.floor(rng() * 2) + 1], [
        4,
        rng() * 90,
        rng() * 56
      ])
      if (snow && i % 3 === 0) p.gem([x, -0.01, (rng() - 0.45) * d], [size, 0.169, size * 0.8], WHITE)
    }
  })
}
export function blossom(p, x, y, z, k, rng) {
  place(p, [x, y, z], k, (p) => {
    let trunk = [
      [0, 0, 0],
      [0.12, 0.91, 0],
      [-0.2, 1.56, 0],
      [0.08, 2.13, 0],
      [0.02, 2.48, 0]
    ]
    for (let i = 0; i < 4; i++) p.segment(trunk[i], trunk[i + 1], 0.16 - i * 0.027, '#633140', 6, 0.15 - i * 0.027)
    let clusters = [
      [-0.95, 1.98, 0.2],
      [-0.41, 2.32, -0.1],
      [0.05, 2.72, 0.05],
      [0.7, 2.45, 0.19],
      [1, 1.88, -0.15],
      [0.17, 1.99, 0.48],
      [-0.64, 2.54, 0.21],
      [0.55, 2.13, -0.45]
    ]
    for (let [i, pos] of clusters.entries()) {
      let [xx, yy, zz] = pos
      p.segment(trunk[1 + (i % 2)], pos, 0.066, dark, 5, 0.045)
      let r = 0.42 + rng() * 0.28
      p.gem(pos, [r, 0.372, 0.49], '#D44B73', [0, rng() * 30, 27 * rng()])
      p.gem([xx - 0.04, yy + 0.15, zz + 0.066], [r * 0.89, 0.315, 0.49], i % 2 ? '#FF96A9' : '#FFAFB0', [
        0,
        rng() * 30,
        rng() * 20
      ])
      p.gem([xx - 0.06, yy + 0.27, zz + 0.082], [r * 0.68, 0.214, 0.45], '#FFCDD0', [0, 0, -12])
      for (let j = 0; j < 4; j++)
        p.gem(
          [xx + (rng() - 0.5) * r * 1.6, yy + rng() * 0.33, zz + 0.413],
          [0.083, 0.076, 0.085],
          j % 2 ? '#FFC3CE' : '#FF83A3'
        )
    }
  })
}
function bonsai(p, x, y, z, k, rng) {
  place(p, [x, y, z], k, (p) => {
    p.segment([0, 0, 0], [0.17, 0.77, 0], 0.066, dark, 6, 0.053)
    p.segment([0.17, 0.77, 0], [0, 1.36, 0], 0.053, dark, 6, 0.026)
    for (let [i, [xx, yy, w]] of [
      [0.33, 0.68, 0.39],
      [-0.3, 0.91, 0.39],
      [0.29, 1.1, 0.36],
      [0, 1.36, 0.41]
    ].entries()) {
      p.segment([0.11, yy - 0.24, 0], [xx, yy, 0], 0.028, dark, 5, 0.015)
      p.gem([xx, yy, 0], [w, 0.21, 0.38], i % 2 ? '#4E4159' : '#684458', [0, rng() * 46, 3])
      p.gem([xx, yy + 0.064, 0], [w * 0.93, 0.168, 0.365], i % 2 ? '#836166' : '#986458')
    }
  })
}
function beam(p, w, y, thick, d, col) {
  const path = [
    [-w / 2, y + 0.136, 0],
    [-0.31 * w, y + 0.032, 0],
    [0, y, 0],
    [0.31 * w, y + 0.032, 0],
    [w / 2, y + 0.136, 0]
  ]
  for (let i = 0; i < 4; i++) {
    let [x0, y0] = path[i],
      [x1, y1] = path[i + 1]
    p.box([(x0 + x1) / 2, (y0 + y1) / 2, 0], [Math.hypot(x0 - x1, y0 - y1) + 0.022, thick, d], col, [
      0,
      0,
      (Math.atan2(y1 - y0, x1 - x0) * 180) / PI
    ])
  }
}
export function gate(p) {
  for (let side of [-1, 1]) {
    let x = side * 1.01
    p.segment([x, 0, 0], [0.87 * side, 2.6, 0], 0.15, pillar, 10, 0.134, true)
    p.cyl([x, 0.239, 0], 0.167, 0.193, 0.48, dark, 10)
    p.cyl([x, 0.456, 0], 0.177, 0.177, 0.058, G, 10)
    p.box([x * 0.857, 2.31, 0], [0.326, 0.083, 0.32], G)
    p.cyl([x * 0.862, 2.52, 0], 0.183, 0.165, 0.224, ink, 8)
    p.cyl([x * 0.874, 2.39, 0], 0.182, 0.175, 0.057, G, 8)
  }
  p.box([0, 2.084, 0], [2.98, 0.174, 0.23], pillar)
  p.box([0, 2.141, 0.007], [2.98, 0.033, 0.254], ember)
  beam(p, 3.124, 2.55, 0.222, 0.4, pillar)
  beam(p, 3.363, 2.664, 0.074, 0.465, G)
  beam(p, 3.66, 2.769, 0.171, 0.513, ink)
  p.box([0, 2.299, 0.149], [0.342, 0.504, 0.14], G)
  p.box([0, 2.295, 0.166], [0.278, 0.463, 0.125], dark)
  p.disc([0, 2.262, 0.232], 0.072, 0.053, G, 9)
  for (let s of [-1, 0, 1]) p.disc([0.063 * s, 2.341 + (!s ? 0.034 : 0), 0.234], 0.031, 0.033, G, 7)
  let rope = Array.from({ length: 15 }, (_, i) => [-0.9 + (1.8 * i) / 14, 1.987 - 0.218 * sin((PI * i) / 14), 0.08])
  p.line(rope, 0.032, G, 5)
  for (let n = 1; n < 14; n += 2) {
    let [x, y, z] = rope[n]
    p.ribbon(
      [
        [x, y, z],
        [x - 0.03, y - 0.11, z],
        [x + 0.04, y - 0.1, z],
        [x + 0.01, y - 0.25, z]
      ],
      0.068,
      W
    )
  }
}
const ink = '#362542'
export function blueRoof(p, w, y, col = tile) {
  let col2 = mix(col, S, 0.12)
  let top = [
    [-w * 0.23, y + 0.31, -w * 0.22],
    [w * 0.23, y + 0.31, -w * 0.22],
    [w * 0.23, y + 0.31, w * 0.22],
    [-w * 0.23, y + 0.31, w * 0.22]
  ]
  let base = top.map(([x, yy, z]) => [x * 2, y + 0.086, z * 2])
  for (let i = 0; i < 4; i++) {
    let j = (i + 1) % 4,
      [x, y0, z] = base[i],
      [x1, y1, z1] = base[j],
      mid = [(x + x1) / 2, y - 0.04, (z + z1) / 2]
    p.face([top[i], base[i], mid, top[j]], i % 2 ? col : col2)
    p.face([top[j], mid, base[j]], col)
    p.ribbon([base[i], mid, base[j]], 0.051, G)
    p.line([base[i], mid, base[j]], 0.031, ink, 5)
  }
  p.face(top, col)
}
export function pagoda3(p, n = 4) {
  for (let i = 0; i < n; i++) {
    let w = 2.21 - i * 0.26,
      y = i * 0.58
    p.box([0, y + 0.254, 0], [w * 0.55, 0.532, w * 0.52], pillar)
    p.box([0, y + 0.245, 0], [w * 0.56, 0.203, w * 0.53], ember)
    for (let j = -3; j <= 3; j++) p.box([j * w * 0.084, y + 0.3, w * 0.28], [0.057, 0.409, 0.078], ink)
    p.box([0, y + 0.125, 0], [w * 0.64, 0.075, w * 0.61], G)
    p.box([0, y + 0.454, 0], [w * 0.73, 0.123, w * 0.71], tile)
    blueRoof(p, w, y + 0.56)
  }
  let tip = n * 0.58 + 0.226
  p.cyl([0, tip + 0.39, 0], 0.007, 0.036, 0.89, G, 6)
  for (let i = 0; i < 6; i++) p.cyl([0, tip + 0.097 + i * 0.082, 0], 0.17 - i * 0.014, 0.035, 0.086, ink, 7)
  p.gem([0, tip + 0.83, 0], [0.054, 0.063, 0.054], G)
}
export function stoneLight(p) {
  p.cyl([0, 0.045, 0], 0.204, 0.254, 0.09, stone, 6)
  p.cyl([0, 0.34, 0], 0.087, 0.131, 0.58, stone, 6)
  p.box([0, 0.64, 0], [0.394, 0.093, 0.37], stone)
  p.box([0, 0.827, 0], [0.242, 0.29, 0.238], '#FFF67B')
  for (let side of [-1, 1]) p.box([side * 0.122, 0.81, 0.099], [0.034, 0.34, 0.036], ink)
  p.cyl([0, 1.035, 0], 0.053, 0.397, 0.194, ink, 4, [0, 45, 0])
  p.gem([0, 1.194, 0], [0.09, 0.106, 0.09], stone)
}
function paperLantern(p) {
  p.line(
    [
      [0, 0.01, 0],
      [0, -0.21, 0]
    ],
    0.014,
    ink,
    6
  )
  p.orb([0, -0.301, 0], [0.135, 0.19, 0.132], R, 8, 4)
  for (let i = 0; i < 2; i++) p.cyl([0, -0.139 - i * 0.33, 0], 0.092, 0.092, 0.057, I, 8)
  for (let i = -1; i <= 1; i++) p.cyl([0, -0.3 + 0.067 * i, 0], i ? 0.126 : 0.14, i ? 0.126 : 0.14, 0.018, G, 8)
}
const flat = [0, 0, 0]
export function buildShrine(g) {
  const rng = seed(141),
    tracks = []
  g.group('Rives', [0, 0, 0], (p) => {
    rocky(p, -6.06, -0.93, -1.7, 7.15, 3.35, 3.44, rng)
    rocky(p, 6.01, -0.81, -2.55, 6.79, 3.5, 3.3, rng)
    rocky(p, -7.59, -1.6, 0, 4.62, 2.46, 2.6, rng)
    rocky(p, 7.91, -1.7, -0.09, 4.89, 2.56, 3.11, rng)
    for (let side of [-1, 1]) {
      let z = side < 0 ? 0.153 : -0.45,
        x = side < 0 ? -5.57 : 3.72
      for (let j = 0; j < 6; j++) {
        p.box([x + 0.326 * j, -0.74, z], [0.079, 0.493, 0.086], pillar)
        p.box([x + 0.326 * j, -0.522, z], [0.097, 0.073, 0.105], G)
      }
      for (let offset of [0, 0.16]) p.box([x + 0.81, -0.622 - offset, z + 0.023], [1.97, 0.057, 0.086], R)
    }
    place(p, [-4.53, -0.94, -0.15], 0.99, gate, [0, 9, 0])
    place(p, [4.38, -0.79, -1.78], 0.942, (p) => pagoda3(p, 5), [0, -25, 0])
    for (let i = 0; i < 2; i++) place(p, [-5.974 + i * 2.82, -0.93, -0.083 + i * 0.08], 0.735, stoneLight)
    for (let [x, z, k] of [
      [-7.11, -0.23, 1.27],
      [6.68, -1, 1.32],
      [8.18, 0.44, 1.51]
    ])
      blossom(p, x, x > 7 ? -1.697 : -0.89, z, k, rng)
    for (let [x, z, k] of [
      [-3.11, -1.92, 0.8],
      [-5.43, -2, 0.94],
      [3.22, -1.01, 1.18],
      [5.23, -0.83, 1.11],
      [-8, -0.4, 1.61],
      [5.7, -0.66, 0.7]
    ])
      bonsai(p, x, -0.89, z, k, rng)
    for (let i = 0; i < 22; i++) {
      let x = i % 2 ? -4 : 4,
        xt = x + (i % 2 ? -1 : 1) * rng() * 2.2
      p.gem([xt, -0.88, xt > 0 ? -0.75 : 0.01], [0.24, 0.111 + rng() * 0.254, 0.295], i % 3 ? '#E56880' : '#A53A6A')
    }
  })
  for (let sign of [-1, 1]) {
    let num = g.group(
      'Chochin' + (sign > 0 ? 'R' : 'L'),
      [-4.53 + sign * 1.286, 1.077, -0.16 - sign * 0.205],
      paperLantern
    )
    tracks.push([num, 'r', [flat, [0, 0, sign * 11], flat, [0, 0, sign * -11], flat]])
  }
  for (let i = 0; i < 4; i++) {
    let num = g.group('Petales' + i, [-5.7 + i * 3.5, 1.42 - i * 0.4, 1.27], (p) => {
      for (let j = 0; j < 9; j++) {
        let x = rng() * 3 - 1.6,
          y = rng() * 3.3 - 1.65,
          z = rng() * 0.8 - 1
        p.disc([x, y, z], 0.02, 0.049, j % 2 ? '#FFB8BB' : P, 6, 36 * rng() + 36)
      }
    })
    let dir = i % 2 ? 1 : -1
    tracks.push(
      [num, 'r', [flat, [9, -10, dir * 22], [-7, 11, dir * -13], flat]],
      [num, 't', [flat, [0.29, 0.19, -0.3], [0.58, -0.2, 0], [0.06, -0.1, 0.15], flat]]
    )
  }
  g.clip('breeze', 5, tracks)
}
export function sceneStage(index) {
  let g = new Stage(arenas[index].id)
  g.node('MOSHI_SPOT', index === 3 ? [0, -0.42, 1.91] : [0, 0.13, 1.31])
  ;[buildShrine, buildCity, buildOnsen, buildSalon][index](g)
  return g
}
export function makeScenes() {
  for (let a of forPhase(arenas)) sceneStage(arenas.indexOf(a)).save('arenas/' + a.id + '/scene.glb')
}
