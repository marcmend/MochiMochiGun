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
  sin,
  cos,
  PI,
  seed,
  p,
  ln,
  e,
  box,
  c,
  rect,
  gr,
  at,
  rot,
  poly,
  star,
  petal,
  pad,
  wave,
  series,
  label,
  JP,
  save,
  json,
  nm,
  round
} from './core.mjs'
import { yarn, carp, lantern, bolt } from './motifs.mjs'
import { torii, stoneLamp } from './scenery.mjs'
import { arenas, forPhase } from './design.mjs'
import { shrineSky, shrineFar, shrineMid } from './shrine.mjs'
import { makeGround, surface } from './terrain.mjs'
import { sequence } from './atlas.mjs'
import { calligraphy } from './characters.mjs'
import path from 'node:path'
import { salonSky, salonFar, salonMid, carton, towerToy } from './salon.mjs'
import { onsenSky, onsenFar, onsenMid, steam, snowMonkey } from './onsen.mjs'
import { citySky, cityFar, cityMid, rain, maneki, vending } from './city.mjs'
export function backdrop(index) {
  if (index === 0) return [shrineSky(), shrineFar(), shrineMid()]
  if (index === 1) return [citySky(), cityFar(), cityMid()]
  if (index === 2) return [onsenSky(), onsenFar(), onsenMid()]
  if (index === 3) return [salonSky(), salonFar(), salonMid()]
  throw Error('Scène inconnue ' + index)
}
export function vignette(index) {
  let env = backdrop(index)
  let x = 0,
    y = 0
  let under =
    (index === 1 ? rect(0, 0, 1680, 720, '#A178DA45') : index === 3 ? rect(0, 0, 1680, 720, '#FEE5BB48') : '') +
    at(surface(index), 200, 101, 0.5)
  return gr(env.join('') + under, 'translate(-200 0)')
}
const palettes = [
  ['#512F44', '#88464D', '#BC6650', '#E59557', '#7FB069'],
  ['#211F3F', '#4B487B', '#6561A2', '#3EE6FF', '#FF60B1'],
  ['#253558', '#414E7A', '#6791B2', '#AEE1EA', '#FFF7D6'],
  ['#603143', '#934433', '#C0673E', '#DB935A', '#F4C576']
]
export function debris(index, i, x = 32, y = 32) {
  let a = palettes[index],
    b = a[(i % 3) + 1]
  if (i === 4)
    return [
      petal(x, y, 28, P, -27, 4),
      bolt(x, y, 0.58, C, -29),
      at(star(0, 0, 26, 8, 6, S, 4), x, y, 1, 16),
      yarn(x, y, 22, P, S, 4)
    ][index]
  let pts = [
    [-24, -6],
    [-8, -24],
    [20, -17],
    [26, 1],
    [9, 21],
    [-16, 22]
  ]
  if (i === 1)
    pts = [
      [-25, 3],
      [-13, -11],
      [13, -20],
      [24, 4],
      [-11, 13],
      [-18, 9]
    ]
  if (i === 2)
    pts = [
      [-23, -24],
      [9, -14],
      [17, 0],
      [22, 20],
      [-1, 23],
      [-15, 11]
    ]
  if (i === 3)
    pts = [
      [-16, -12],
      [4, -23],
      [20, -11],
      [16, 8],
      [20, 15],
      [-21, 20]
    ]
  return at(
    poly(pts, b, 5) +
      poly([pts[0], pts[1], pts[2], [4, -5]], a[3]) +
      poly([pts[0], [4, -5], pts[3], pts[4], pts[5]], a[0]) +
      ln('M-6 2L5 9', 3, a[2]),
    x,
    y,
    0.92,
    i * 41
  )
}
export function edge(index) {
  let rnd = seed(182 * index + 4),
    cols = palettes[index],
    n = 32
  let contour = Array.from({ length: n }, (_, i) => 6 + Math.floor(rnd() * 30))
  let band = (y, f) =>
    poly([[0, 0], [512, 0], ...Array.from({ length: n + 1 }, (_, i) => [512 - i * 16, y + contour[i % n]])], f)
  return (
    band(20, I) +
    band(13, cols[0]) +
    band(6, cols[2]) +
    band(0, cols[3]) +
    series(23, (i) => at(p('M-4 -1L0 -3L7 1L0 4Z', cols[4]), 11 + i * 21, 6 + rnd() * 14))
  )
}
export function interior(index) {
  let rnd = seed(82 + index),
    cols = palettes[index]
  let tile = rect(0, 0, 512, 512, cols[0])
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 6; col++) {
      let px = round((col * 512) / 6) + (row % 2) * 41,
        py = row * 64
      let d = 'M-42 -24L-16 -32L34 -28L44 9L29 32L-27 28L-44 10Z'
      let block =
        p(d, cols[1 + (rnd() > 0.69 ? 1 : 0)], 5, I) +
        p('M-37 -21L-15 -28L27 -23L6 -16L-25 -9L-32 3Z', cols[2]) +
        p('M-35 8L-11 13L7 5L35 11L24 25L-23 23Z', cols[0])
      if (index === 1 || index === 3)
        block =
          box(-40, -31, 80, 61, 6, cols[1], 4, I) + ln('M-31 -16H22M29 12H-17', 5, cols[2]) + c(-27, 13, 4, cols[3])
      for (let dx of [0, -512, 512])
        for (let dy of [0, -512, 512])
          if (px + dx >= -45 && px + dx <= 557 && py + dy >= -38 && py + dy <= 550)
            tile += at(block, px + dx, py + dy)
    }
  return tile
}
export function tide(index, i) {
  let colors = [
    ['#273969', '#3561AA', '#498CD0', '#81C7DD', '#FFFBE0'],
    ['#17162C', '#221B46', '#392E73', '#794A93', '#5C91ED'],
    ['#182A52', '#337196', '#44ABBD', '#8EE2DE', '#F5FFEF'],
    ['#301E40', '#5B2945', '#8C3D4B', '#C95B4E', '#FFE19B']
  ][index]
  if (index === 1) {
    let s = rect(0, 93, 512, 35, colors[0])
    for (let j = 0; j < 8; j++) {
      let yy = [49, 24, 64, 33, 45, 73, 28, 62][j] + [3, -3, -5, 4][(i + j) % 4]
      s += at(
        rect(0, 0, 64, 143, colors[1 + (j % 2)]) +
          rect(2, 2, 60, 4, j % 2 ? P : C) +
          series(4, (k) => box(8, k * 19 + 15, 45, 6, 1, (i + k + j) % 4 === 0 ? colors[4] : colors[2 - (j % 2)])),
        j * 64,
        yy
      )
    }
    return s + rect(0, 104, 512, 25, colors[0]) + ln('M0 114H512', 2, colors[3])
  }
  if (index === 3) {
    let s = rect(0, 54, 512, 75, colors[1])
    for (let j = -1; j < 5; j++) {
      let x = 128 * j
      s += at(
        e(0, 62, 69, 34, colors[2], 6, I) + e(0, 59, 64, 23, colors[3]) + ln('M-42 57Q-5 72 41 57', 4, H),
        x,
        3 * sin(i * PI * 0.5 + PI * j * 0.5)
      )
    }
    return s + rect(0, 85, 512, 43, colors[0]) + wave(0, 123, 32, colors[2], 9, 2, 3)
  }
  let s = ''
  for (let j = 0; j < 4; j++) {
    let x = i * 32 * (j % 2 ? 1 : -1) + j * 16,
      y = 19 + 25 * j + 3 * sin(((i + j) * PI) / 2)
    let d = 'M-384 0' + series(11, () => 'q32 -24 64 0t64 0') + 'V160H-384Z'
    s += at(
      p(d, colors[3 - j], 8, colors[4 - j]) +
        series(10, (t) => at(ln('M-21 -5Q0 -17 22 -6', 3, colors[4 - j]), -352 + t * 128, 5)),
      x,
      y
    )
  }
  return s
}
export function prop(index, name, i) {
  let swing = sin((i * PI) / 2 + 0.24)
  if (name === 'lantern')
    return (
      ln('M96 0V66', 5) +
      rot(lantern(96, 114, 1.14, [R, '#F13098', '#45B6DE', '#F4943C'][index], 5, '猫'), swing * 10, 96, 0)
    )
  if (name === 'koinobori')
    return (
      box(30, 25, 11, 220, 4, '#D6984C', 4) +
      c(35.5, 23, 12, G, 4) +
      ln('M37 33L73 68L38 102M38 109L69 140L36 163', 4) +
      rot(carp(68, 66, 1.12, 2, R), swing * 8, 68, 66) +
      rot(carp(65, 136, 0.86, 1, B), -swing * 7, 65, 136)
    )
  if (name === 'flag')
    return (
      box(24, 16, 12, 269, 5, '#EDB55D', 4) +
      ln('M30 31H157', 10) +
      p(
        'M39 34H150Q' +
          (134 + swing * 24) +
          ' 102 153 170L' +
          (142 + swing * 23) +
          ' 248L95 222L' +
          (37 + swing * 20) +
          ' 247Q' +
          (26 + swing * 16) +
          ' 175 39 34Z',
        R,
        5
      ) +
      pad(95, 85, 32, S) +
      label('勝', 96, 163, 66, H, JP, { stroke: 2, line: I })
    )
  if (name === 'steam') return at(steam(i), 13, 5)
  if (name === 'monkey') return at(snowMonkey(i), 96, 104 + 6 * swing)
  if (name === 'snow')
    return at(star(0, 0, 31, 9, 6, WHITE, 2, '#83BDDD'), 40, 40, 0.87 + sin((i * PI) / 2) * 0.1, i * 17)
  if (name === 'neon-cat') return at(maneki(i), 5, 7)
  if (name === 'vending') return at(vending(i), 8, 10)
  if (name === 'rain')
    return at(
      ln('M-13 48L11 -45', 5, '#A9DDFFB8') + c(-17, 58, 3, WHITE + 'AE'),
      40 + 3 * cos((i * PI) / 2),
      68 + 8 * swing
    )
  if (name === 'carton') return at(carton(i), 200, 274 + 3 * swing)
  if (name === 'scratch') return at(towerToy(i), 200, 561)
  if (name === 'yarn') return yarn(96, 96, 86, P, '#FFDDBB', 5, i * 90)
  throw Error(name)
}
export async function makeArena(index) {
  let a = arenas[index],
    root = 'arenas/' + a.id + '/'
  let seriesAll = backdrop(index)
  for (let [i, name] of ['sky', 'bg_far', 'bg_mid'].entries()) {
    await save(root + name, 3360, 1440, seriesAll[i], { vb: [0, 0, 1680, 720], source: root + name })
  }
  await makeGround(index)
  await save(root + 'thumb', 640, 360, vignette(index), { vb: [0, 0, 1280, 720], crisp: true })
  await save(root + 'title_jp', 800, 240, calligraphy(a.jp, 800, 240, 208), { source: root + 'title' })
  await save(root + 'terrain_inner', 512, 512, interior(index))
  await save(root + 'crater_edge', 512, 64, edge(index))
  for (let i = 0; i < 5; i++) await save(root + 'debris_' + nm(i + 1), 64, 64, debris(index, i))
  await sequence(root + 'water', 'water', 4, 512, 128, (i) => tide(index, i), 8, true, { cols: 1 })
  let optional = [
    [],
    [
      ['neon-cat', 256, 226],
      ['vending', 178, 285],
      ['rain', 80, 144]
    ],
    [
      ['steam', 214, 228],
      ['monkey', 192, 202],
      ['snow', 80, 80]
    ],
    [
      ['carton', 400, 307],
      ['scratch', 400, 612],
      ['yarn', 192, 192]
    ]
  ][index]
  for (let [id, w, h] of [['lantern', 192, 224], ['flag', 192, 288], ['koinobori', 256, 256], ...optional]) {
    await sequence(root + 'props_' + id, id, 4, w, h, (i) => prop(index, id, i), 6, true, { crisp: true })
  }
  if (index === 0) {
    await save(root + 'props_torii', 768, 576, torii(384, 565, 2), { source: root + 'torii' })
    await save(root + 'props_stone-lamp', 128, 192, stoneLamp(64, 186, 1.98))
  }
  json(root + 'scene.json', {
    camera: { type: 'orthographic', position: [0, 0, 20], target: [0, 0, 0], height: 7.2, width: [12.8, 16.8] },
    parallax: { sky: 0, bg_far: 0.09, bg_mid: 0.23 },
    moshi: { node: 'MOSHI_SPOT', scale: index === 3 ? 1.18 : 0.82 },
    layers3d: ['sky', 'bg_far', 'scene.glb'],
    layers2d: ['sky', 'bg_far', 'bg_mid'],
    props: {
      lantern: { anchor: [96, 0] },
      flag: { anchor: [30, 286] },
      koinobori: { anchor: [36, 245] },
      ...Object.fromEntries(optional.map(([id, w, h]) => [id, { anchor: [w / 2, h - 8] }]))
    },
    water: { repeatX: 512, worldY: 1040 }
  })
}
export async function makeArenas() {
  for (let a of forPhase(arenas)) await makeArena(arenas.indexOf(a))
}
