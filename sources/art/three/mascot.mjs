import { Stage } from './mesh.mjs'
import { I, G, H, B, R, D, L, WHITE, PI } from '../core.mjs'
const cream = '#FFDAA5',
  fur = '#FFFAED',
  tan = '#DE8F51',
  lacquer = '#B9223B',
  sakura = '#FF8293',
  dark = '#34213B',
  lav = '#565CC6',
  cyan = '#47D6ED'
function paw(p, x, y, z, k = 1, f = sakura) {
  p.with([x, y, z], [0, 0, 0], k, () => {
    p.disc([0, -0.029, 0], 0.089, 0.065, f, 9)
    for (let sign of [-1, 0, 1]) p.disc([sign * 0.086, sign ? 0.043 : 0.079, 0], 0.033, 0.042, f, 7, sign * -16)
  })
}
function smallBell(p, x, y, z, k = 1) {
  p.orb([x, y, z], [0.09 * k, 0.095 * k, 0.08 * k], G, 8, 4)
  p.disc([x, y - 0.025 * k, z + 0.082 * k], 0.016 * k, 0.016 * k, I, 7)
  p.ribbon(
    [
      [x - 0.082 * k, y + 0.012 * k, z + 0.06 * k],
      [x, y + 0.018 * k, z + 0.086 * k],
      [x + 0.082 * k, y + 0.012 * k, z + 0.06 * k]
    ],
    0.012 * k,
    I
  )
}
function ear(p, side) {
  // Les deux oreilles sont de petits volumes profilés rabattus sur le crâne.
  let q = [
    [-0.139 * side, -0.068, 0.101],
    [-0.086 * side, -0.239, 0.172],
    [0.065 * side, -0.3, 0.155],
    [0.178 * side, -0.255, 0.097],
    [0.23 * side, -0.095, -0.004],
    [0.15 * side, 0.02, -0.02],
    [0, 0.053, 0.025]
  ]
  for (let i = 0; i < q.length; i++) {
    p.triangle(q[i], q[(i + 1) % q.length], [0.025 * side, -0.121, 0.205], i === 1 || i === 2 ? tan : cream)
    p.triangle(q[i], q[(i + 1) % q.length], [0.083 * side, -0.088, -0.106], tan)
  }
  p.ribbon(
    q.slice(0, 7).map(([x, y, z]) => [x, y, z + 0.009]),
    0.026,
    I
  )
  p.face(
    q.slice(0, 5).map(([x, y, z]) => [x * 0.66, y * 0.8, z - 0.08]),
    sakura
  )
}
function face(p) {
  p.orb([0, 0, 0], [0.8, 0.587, 0.598], cream, 20, 10)
  p.orb([0, -0.145, 0.042], [0.762, 0.43, 0.603], fur, 19, 9)
  p.face(
    [
      [-0.17, -0.036, 0.642],
      [0, 0.09, 0.63],
      [0.17, -0.036, 0.642]
    ],
    fur
  )
  for (let side of [-1, 0, 1]) {
    let x = side * 0.156
    p.face(
      [
        [x - 0.052, 0.485, 0.39],
        [x + 0.05, 0.485, 0.39],
        [x * 0.75 + 0.026, 0.315, 0.55],
        [x * 0.69, 0.258, 0.58],
        [x * 0.75 - 0.026, 0.315, 0.55]
      ],
      tan
    )
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      let px = side * (0.525 - 0.017 * i)
      p.disc([px, -0.122 - 0.044 * i, 0.522], 0.076 - 0.009 * i, 0.015, sakura, 8, -side * (i * 10 + 7))
    }
  }
  p.face(
    [
      [-0.05, -0.063, 0.666],
      [0.05, -0.063, 0.666],
      [0, -0.124, 0.678]
    ],
    I
  )
  p.face(
    [
      [-0.033, -0.074, 0.678],
      [0.033, -0.074, 0.678],
      [0, -0.108, 0.681]
    ],
    sakura
  )
}
function eye(p, side) {
  p.disc([0, 0, 0], 0.162, 0.166, I, 18)
  p.disc([0, 0, 0.005], 0.141, 0.146, G, 16)
  p.disc([-side * 0.018, 0.027, 0.014], 0.114, 0.119, dark, 15)
  p.disc([-0.039, 0.084, 0.019], 0.044, 0.044, WHITE, 10)
  p.disc([0.034, 0.024, 0.021], 0.019, 0.019, WHITE, 7)
}
function brow(p, side) {
  p.ribbon(
    [
      [side * 0.068, 0.025, 0],
      [-side * 0.066, -0.03, 0.005]
    ],
    0.034,
    I
  )
}
function band(p) {
  p.cyl([0, 0.075, 0], 0.235, 0.322, 0.24, I, 10)
  p.cyl([0, 0.229, 0], 0.164, 0.242, 0.106, '#343248', 10)
  p.cyl([0, 0.187, 0], 0.246, 0.258, 0.032, G, 10)
  p.cyl([0, -0.014, 0], 0.327, 0.345, 0.051, R, 12)
  p.cyl([0, -0.049, 0], 0.34, 0.344, 0.026, G, 12)
  p.with([0, 0.071, 0.302], [0, 0, 0], 1, () => {
    for (let side of [-1, 0, 1]) {
      p.disc([side * 0.06, side ? 0.029 : 0.073, 0], 0.032, 0.032, G, 7)
      p.ribbon(
        [
          [side * 0.06, 0.03, 0],
          [0, -0.047, 0.03]
        ],
        0.012,
        G
      )
    }
  })
  for (let z of [0, 0.072]) {
    p.line(
      [
        [0.235, -0.021, 0.239],
        [0.306 + z, -0.095, 0.443],
        [0.379 + z, -0.218, 0.507]
      ],
      0.017,
      R,
      5
    )
    p.cyl([0.381 + z, -0.28, 0.512], 0.032, 0.055, 0.116, R, 7)
    p.orb([0.38 + z, -0.216, 0.513], [0.038, 0.026, 0.032], G, 6, 3)
  }
  p.orb([0.235, -0.021, 0.244], [0.067, 0.056, 0.055], G, 7, 3)
}
function festivalSleeve(p, side) {
  p.orb([0.12 * side, -0.137, 0.07], [0.28, 0.319, 0.308], B, 9, 6)
  p.orb([0.255 * side, -0.114, 0.122], [0.206, 0.225, 0.212], lav, 8, 5)
  for (let i = 0; i < 2; i++) {
    let q = side * (0.064 + i * 0.117)
    for (let r of [0.068, 0.04]) {
      let pts = Array.from({ length: 7 }, (_, j) => [
        q + Math.cos((j * PI) / 6) * r,
        -0.276 + i * 0.044 + Math.sin((j * PI) / 6) * r,
        0.388
      ])
      p.ribbon(pts, 0.012, G)
    }
  }
  let bone = p.joint,
    n = 10
  // Chaque anneau de tissu est attaché à son articulation. La manche suit la patte.
  let a = [],
    b = []
  for (let i = 0; i < n; i++) {
    let u = Math.cos((i * PI * 2) / n),
      v = Math.sin((i * PI * 2) / n)
    a.push([side * (0.175 + 0.137 * u), -0.113 + 0.222 * v, 0.032 - 0.084 * u])
    b.push([side * (0.404 + 0.124 * u), 0.1 + 0.153 * v, 0.25 - 0.041 * u])
  }
  for (let i = 0; i < n; i++) {
    let j = (i + 1) % n
    p.joint = [bone, bone, bone + 1]
    p.triangle(a[i], a[j], b[i], i === 6 ? G : B)
    p.joint = [bone + 1, bone, bone + 1]
    p.triangle(b[i], a[j], b[j], i === 6 ? G : lav)
  }
  p.joint = bone
}
function fan(p) {
  p.segment([0, -0.36, 0], [0, 0.66, 0], 0.04, G, 8, 0.037, true)
  for (let s of [-1, 1])
    for (let t of [0, 1]) {
      p.orb([s * (t ? 0.117 : 0.088), 0.31 + t * 0.188, 0], [t ? 0.182 : 0.159, t ? 0.194 : 0.136, 0.062], G, 8, 4)
      p.disc([s * (t ? 0.117 : 0.094), 0.31 + t * 0.188, 0.067], t ? 0.156 : 0.121, t ? 0.169 : 0.117, D, 11)
    }
  paw(p, 0, 0.433, 0.076, 1.36, G)
  p.gem([0, 0.681, 0], [0.057, 0.072, 0.062], G)
  p.gem([0, -0.29, 0], [0.054, 0.051, 0.056], G)
  for (let s of [-1, 1]) p.cyl([s * 0.048, -0.392, 0], 0.038, 0.058, 0.17, R, 7, [0, 0, 11 * s])
}
export function moshiStage() {
  const g = new Stage('Moshi')
  const root = g.joint('Cloud', [0, 0, 0], 0, (p) => {
    p.orb([0, 0.185, 0], [1.27, 0.172, 0.729], WHITE, 12, 5)
    for (let i = 0; i < 7; i++) {
      let x = (i - 3) * 0.417,
        y = 0.176 + (i % 2) * 0.034,
        z = i === 0 || i === 6 ? 0 : 0.34
      p.orb([x, y, z], [0.283, 0.166 + (i % 2) * 0.04, 0.32], i % 2 ? fur : WHITE, 8, 4)
    }
    p.orb([0, 0.424, 0], [1.169, 0.245, 0.705], D, 14, 5)
    p.orb([0, 0.437, 0], [1.186, 0.071, 0.718], G, 14, 4)
    for (let side of [-1, 1]) {
      p.gem([side * 1.126, 0.428, 0.21], [0.073, 0.065, 0.09], G)
      p.cyl([side * 1.18, 0.34, 0.24], 0.042, 0.078, 0.164, G, 7, [0, 0, side * 27])
    }
  })
  const body = g.joint('Robe', [0, 0.62, 0], root, (p) => {
    p.orb([0, 0.32, 0], [0.757, 0.664, 0.58], B, 14, 7)
    p.cyl([0, 0.21, 0], 0.69, 0.693, 0.08, R, 14)
    for (let side of [-1, 1]) {
      for (let i = 0; i < 5; i++)
        p.disc(
          [side * (0.294 + 0.044 * Math.sin((i * 2 * PI) / 5)), 0.369 + 0.044 * Math.cos((i * 2 * PI) / 5), 0.547],
          0.025,
          0.034,
          G,
          6,
          -side * 72 * i
        )
      p.disc([side * 0.294, 0.37, 0.548], 0.022, 0.022, H, 6)
      p.ribbon(
        [
          [side * 0.392, 0.704, 0.49],
          [side * 0.14, 0.38, 0.573],
          [0, 0.272, 0.597]
        ],
        0.125,
        G
      )
      p.ribbon(
        [
          [side * 0.361, 0.72, 0.496],
          [side * 0.106, 0.396, 0.592],
          [0, 0.279, 0.61]
        ],
        0.071,
        R
      )
      p.ribbon(
        [
          [side * 0.114, 0.145, 0.558],
          [side * 0.2, -0.048, 0.522]
        ],
        0.045,
        G
      )
      p.disc([side * 0.086, 0.201, 0.701], 0.09, 0.054, I, 9, side * 14)
      p.disc([side * 0.086, 0.201, 0.709], 0.076, 0.042, R, 8, side * 14)
      p.disc([side * 0.092, 0.202, 0.711], 0.046, 0.018, NAVY_COLOR, 7, side * 14)
      p.orb([side * 0.456, 0.045, 0.434], [0.234, 0.23, 0.213], fur, 9, 5)
      paw(p, side * 0.457, 0.072, 0.655, 1.25)
    }
    p.gem([0, 0.2, 0.708], [0.057, 0.057, 0.055], R)
    smallBell(p, 0, 0.073, 0.672)
  })
  g.joint('Tail', [0.52, 0.111, -0.266], body, (p) => {
    let pts = [
      [0, 0, 0],
      [0.32, 0.08, 0],
      [0.532, 0.22, 0],
      [0.62, 0.45, 0],
      [0.58, 0.65, 0],
      [0.44, 0.78, 0]
    ]
    for (let i = 0; i < pts.length - 1; i++)
      p.segment(pts[i], pts[i + 1], 0.083, i % 2 ? tan : cream, 7, 0.097, false)
    for (let i = 1; i < 5; i++) p.gem(pts[i], [0.104, 0.104, 0.104], i % 2 ? tan : cream)
    p.orb(pts.at(-1), [0.104, 0.126, 0.112], cream, 7, 4)
  })
  const head = g.joint('Head', [0, 1.012, 0.045], body, face)
  for (let s of [-1, 1]) {
    let id = s < 0 ? 'L' : 'R'
    g.joint('Ear' + id, [s * 0.507, 0.369, 0.371], head, (p) => ear(p, s))
    g.joint('Eye' + id, [s * 0.292, -0.013, 0.662], head, (p) => eye(p, s))
    g.joint('Brow' + id, [s * 0.212, 0.182, 0.609], head, (p) => brow(p, s))
  }
  g.joint('Muzzle', [0, -0.12, 0.686], head, (p) => {
    for (let side of [-1, 1])
      p.ribbon(
        [
          [0, 0, 0],
          [side * 0.031, -0.032, 0],
          [side * 0.069, -0.041, 0],
          [side * 0.106, -0.032, 0],
          [side * 0.134, -0.005, 0]
        ],
        0.021,
        I
      )
  })
  g.joint('Mouth', [0, -0.156, 0.681], head, (p) => {
    p.disc([0, -0.055, 0], 0.102, 0.097, I, 11)
    p.disc([0, -0.081, 0.003], 0.073, 0.047, sakura, 9)
  })
  g.g.nodes.at(-1).scale = [0.02, 0.02, 0.02]
  g.joint('Eboshi', [0.248, 0.549, 0.105], head, (p) => p.with([0, 0, 0], [0, 0, -15], 1, band))
  for (let s of [-1, 1]) {
    let id = s < 0 ? 'L' : 'R'
    let arm = g.joint('Sleeve' + id, [s * 0.506, 0.421, 0.045], body, (p) => festivalSleeve(p, s))
    let pawNum = g.joint('Paw' + id, [s * 0.404, 0.104, 0.262], arm, (p) => {
      p.orb([-0.045 * s, -0.067, -0.062], [0.227, 0.205, 0.135], R, 9, 4)
      p.orb([-0.041 * s, -0.037, -0.046], [0.207, 0.203, 0.15], G, 9, 4)
      p.orb([0, 0, 0], [0.186, 0.197, 0.183], fur, 9, 5)
      if (s > 0) paw(p, 0, 0.012, 0.188, 1.07)
      else
        p.ribbon(
          [
            [-0.056, 0.035, 0.188],
            [0.104, 0.03, 0.146]
          ],
          0.015,
          I
        )
    })
    if (s < 0) {
      g.joint('Gunbai', [0, 0.007, -0.021], pawNum, (p) => p.with([0, 0, 0], [0, 0, 8], 1, fan))
      g.joint('Hanko', [0, -0.17, 0.094], pawNum, (p) => {
        p.box([0, -0.05, 0], [0.36, 0.18, 0.28], R)
        p.box([0, -0.161, 0], [0.432, 0.067, 0.331], I)
        paw(p, 0, -0.05, 0.154, 0.55, G)
      })
      g.g.nodes.at(-1).scale = [0.001, 0.001, 0.001]
    } else {
      g.joint('Nigiri', [0, 0.15, 0.109], pawNum, (p) => {
        p.box([0, 0, 0], [0.33, 0.142, 0.156], WHITE)
        p.box([0, 0.071, 0.02], [0.381, 0.092, 0.147], '#FF684F')
        p.box([0, 0.011, 0.01], [0.065, 0.226, 0.183], I)
      })
      g.g.nodes.at(-1).scale = [0.001, 0.001, 0.001]
    }
  }
  g.skin()
  animateMoshi(g)
  return g
}
const NAVY_COLOR = '#2B2865'
const zero = [0, 0, 0],
  one = [1, 1, 1],
  tiny = [0.001, 0.001, 0.001]
const arc = (bone, kind, value) => [bone, kind, [kind === 's' ? one : zero, value, kind === 's' ? one : zero]]
const rot = (bone, x, y, z) => arc(bone, 'r', [x, y, z])
const bob = (bone, x, y, z) => arc(bone, 't', [x, y, z])
const open = (f = 1) => ['Mouth', 's', [tiny, [f, f, f], [f, f, f], tiny], [0, 0.2, 0.76, 1]]
const blink = (t = 0.6, slow = false) =>
  ['L', 'R'].map((id) => [
    'Eye' + id,
    's',
    [one, [1, 0.085, 1], [1, 0.085, 1], one],
    [0, slow ? 0.18 : t - 0.02, slow ? 0.84 : t + 0.02, 1]
  ])
const vanish = (n) => [n, 's', [one, tiny, tiny, one], [0, 0.09, 0.91, 1]]
const show = (n) => [n, 's', [tiny, one, one, tiny], [0, 0.1, 0.9, 1]]
function animateMoshi(g) {
  let d = zero
  g.clip('idle', 2.8, [
    bob('Cloud', 0, 0.055, 0),
    arc('Robe', 's', [1.018, 1.031, 1.012]),
    rot('Tail', 8, 8, 24),
    rot('Head', -3, 1, 2),
    rot('Gunbai', -5, 0, 7),
    ...['L', 'R'].map((id) => ['Eye' + id, 's', [one, one, [1, 0.076, 1], one, one], [0, 0.69, 0.735, 0.78, 1]])
  ])
  g.clip('watch', 3.3, [
    ['Head', 'r', [d, [3, -26, 5], [0, -18, 0], [3, 26, -4], d]],
    rot('Tail', -5, -14, 18),
    bob('PawR', 0, 0.05, 0.024)
  ])
  g.clip('laugh', 1.2, [
    ['Robe', 't', [d, [0, 0.095, 0], d, [0, 0.08, 0], d, [0, 0.06, 0], d]],
    rot('Head', -13, 1, -7),
    open(1.05),
    ...blink(0.7, true),
    rot('Gunbai', -10, 15, -18)
  ])
  g.clip('sleep', 4.6, [
    ...blink(0.5, true),
    ['Head', 'r', [d, [11, -5, -16], [15, -4, -15], [11, -4, -17], d], [0, 0.21, 0.53, 0.78, 1]],
    bob('Head', 0, -0.125, 0.03),
    rot('SleeveR', 5, 0, -36),
    rot('SleeveL', 0, 0, 25),
    open(0.38),
    arc('Robe', 's', [1.08, 0.88, 1.08])
  ])
  g.clip('punch', 0.82, [
    ['SleeveR', 'r', [d, [-25, 0, 45], [8, -35, -48], [7, -30, -41], d], [0, 0.29, 0.48, 0.7, 1]],
    ['PawR', 't', [d, [0, 0.32, 0.27], [-0.06, -0.57, 0.79], [-0.11, -0.39, 0.69], d], [0, 0.29, 0.47, 0.69, 1]],
    ['PawR', 's', [one, one, [2, 2, 2], one], [0, 0.24, 0.52, 1]],
    rot('Head', 13, -4, -11),
    open(0.87),
    bob('Robe', 0, -0.14, 0.05)
  ])
  g.clip('angry', 1.42, [
    open(0.9),
    ['Head', 'r', [d, [5, 0, -6], [-4, 3, 7], [0, -4, -5], d]],
    rot('BrowL', 0, 0, -18),
    rot('BrowR', 0, 0, 18),
    bob('BrowL', 0, -0.04, 0.02),
    bob('BrowR', 0, -0.04, 0.02),
    arc('Robe', 's', [1.12, 1, 1.08]),
    rot('Tail', 0, 0, 27)
  ])
  g.clip('eat', 2.5, [
    show('Nigiri'),
    ['PawR', 't', [d, [-0.3, 0.12, 0.19], [-0.83, 0.11, 0.44], [-0.82, 0.112, 0.44], d], [0, 0.24, 0.43, 0.65, 1]],
    ['Head', 'r', [d, [8, 12, -2], [18, 8, -5], [7, 8, -1], [17, 7, 3], d]],
    open(1.18),
    ...blink(0.7, true)
  ])
  g.clip('ears_unfold', 2.14, [
    ...[-1, 1].map((s) => [
      'Ear' + (s < 0 ? 'L' : 'R'),
      'r',
      [d, [0, 0, -8 * s], [0, 0, 153 * s], [0, 0, 133 * s], [0, 0, 141 * s], d],
      [0, 0.18, 0.29, 0.44, 0.82, 1]
    ]),
    open(1.16),
    arc('EyeL', 's', [1.22, 1.22, 1]),
    arc('EyeR', 's', [1.22, 1.22, 1]),
    bob('Eboshi', -0.158, 0.29, 0),
    bob('Head', 0, 0.094, 0),
    rot('Tail', -4, 9, -20)
  ])
  g.clip('paw_down', 1.5, [
    ['PawR', 't', [d, [0, 0.23, 0.29], [-0.13, -0.86, 0.51], [-0.13, -0.86, 0.51], d], [0, 0.17, 0.42, 0.88, 1]],
    ['PawR', 's', [one, [1.82, 1.85, 1.74], [1.82, 1.85, 1.74], one], [0, 0.4, 0.88, 1]],
    rot('Head', 12, 9, -13)
  ])
  g.clip('announce', 1.55, [
    rot('SleeveL', -16, 0, -47),
    bob('PawL', -0.12, 0.136, 0.3),
    rot('Gunbai', 6, 0, 28),
    rot('Head', -9, 8, 7),
    rot('SleeveR', 0, -10, 12),
    open()
  ])
  g.clip('stamp', 1.18, [
    vanish('Gunbai'),
    show('Hanko'),
    ['PawL', 't', [d, [0, 0.33, 0.2], [0, -0.48, 0.57], [0, -0.45, 0.54], d], [0, 0.32, 0.5, 0.75, 1]],
    rot('Head', 9, -14, 12),
    open(0.76),
    bob('Robe', 0, -0.166, 0.01)
  ])
}
export function makeMoshi3D() {
  moshiStage().save('moshi/3d/moshi.glb', 5000)
}
