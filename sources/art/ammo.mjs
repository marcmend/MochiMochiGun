import {
  I,
  W,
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
  p,
  ln,
  e,
  box,
  c,
  at,
  twin,
  op,
  spark,
  star,
  burst,
  heart,
  sakura,
  pad,
  series,
  json,
  nm,
  bounds,
  render,
  saveRaw
} from './core.mjs'
import { yarn } from './motifs.mjs'
import { cats, phase } from './design.mjs'
import { atlas } from './atlas.mjs'
import { fish, ballDaruma, feather, ankh, starBlade, hook, rope } from './toys.mjs'
import { drawHead } from './faces.mjs'
const mint = '#62FFCC',
  magenta = '#FF5260'
function tanuki(i) {
  let x = 0,
    y = [2, -2, -1, 1][i]
  let leaf = p('M-16 -23Q-6 -54 30 -44Q22 -29 -16 -23Z', M, 3.8) + ln('M-6 -30L9 -38', 2.4, I)
  return at(
    ln('M-8 29Q-47 38 -39 -3', 22, I) +
      ln('M-8 29Q-47 38 -39 -3', 14, '#B46E36') +
      ln('M-44 5L-33 9M-39 21L-32 19', 5) +
      e(1, 21, 24, 24, '#A65F38', 5) +
      e(2, 26, 14, 16, W, 2) +
      twin(c(-22, -19, 10, '#9D583B', 4)) +
      e(0, -6, 36, 26, '#A65F38', 5) +
      e(2, -2, 31, 16, S) +
      twin(e(-14, -4, 12, 11, '#3F2631') + (i === 2 ? ln('M-20 -5L-10 -4', 2.3, S) : c(-13, -6, 3, S))) +
      e(0, 1, 6, 4, I) +
      ln('M-4 9Q0 14 6 8', 2.7) +
      leaf,
    x,
    y
  )
}
function mochi(f) {
  return (
    p('M-40 5Q-39 -32 -6 -37Q28 -39 39 -5Q54 30 21 34Q-44 48 -40 5Z', f, 5) +
    p('M-33 18Q3 38 38 5Q41 35 6 34Q-25 34 -33 18Z', '#6B3C642D') +
    ln('M-22 -13L-16 -18', 7, WHITE) +
    twin(e(-13, 1, 3.7, 5.6, I) + e(-19, 9, 6, 3, P)) +
    ln('M-5 5Q0 10 5 5', 2.4)
  )
}
export function shot(id, i = 0) {
  let q = (i * PI) / 2,
    s = sin(q),
    u = cos(q)
  switch (id) {
    case 'wool':
      return yarn(0, 0, 45, magenta, '#FFB291', 6) + spark(34, -37, 10, G, 2.4)
    case 'avalanche':
      return yarn(0, 0, 45, [R, P, C, G][i], S, 5.4, q * 32) + spark(35, -32, 7 + i * 2, H, 3)
    case 'laser':
      return (
        p('M-55 0L17 -16Q64 -12 54 4Q51 17 20 17Z', C, 4.2, I) +
        ln('M-26 0H43', 8, WHITE) +
        spark(32, -2, 15 + 3 * s, WHITE)
      )
    case 'rail':
      return (
        p('M-57 0L10 -27L55 0L10 27Z', C, 4) +
        p('M-32 0L7 -13L45 0L7 10Z', S) +
        spark(11, 0, 28 + i * 2, WHITE, 2, G)
      )
    case 'claw':
      return series(3, (j) =>
        at(p('M-45 0Q-1 -15 44 0L-5 8Z', j === 1 ? S : G, 3.5), 0, 17 * (j - 1), 1, (j - 1) * 7)
      )
    case 'sonic':
    case 'mega-sonic':
      return series(3, (j) => {
        let r = 13 + j * 16 + i * 3,
          k = id === 'sonic' ? mint : j === 1 ? P : C
        return op(
          e(0, 0, r * 0.68, r, 'none', 9, I) +
            e(0, 0, r * 0.68, r, 'none', 6, k) +
            ln('M' + -r * 0.64 + ' ' + -r * 0.35 + 'Q' + -r * 0.57 + ' ' + -r * 0.85 + ' 0 ' + -r, 2, WHITE),
          0.93 - j * 0.15
        )
      })
    case 'kunai':
      return (
        p('M-14 -5L-4 -21L56 0L-4 21L-14 5Z', '#C7DAEA', 4.4) +
        p('M-7 0H45L-4 17Z', '#6175A0') +
        box(-39, -7, 31, 14, 3, I, 4) +
        ln('M-31 -5L-27 4M-20 -5L-16 4', 4, R) +
        c(-45, 0, 11, G, 4) +
        c(-45, 0, 6, I)
      )
    case 'daruma':
      return ballDaruma(0, 0, 50)
    case 'gust':
      return (
        ln('M-46 -14H17C65 -14 57 42 21 30Q11 23 22 17M-19 -31H36M-37 5H-3', 12, B) +
        ln('M-46 -14H17C65 -14 57 42 21 30Q11 23 22 17M-19 -31H36M-37 5H-3', 7, WHITE)
      )
    case 'mochi-white':
      return mochi(WHITE)
    case 'mochi-pink':
      return mochi(P)
    case 'mochi-matcha':
      return mochi('#A0D881')
    case 'kibble':
      return (
        star(0, 0, 45, 34, 8, '#BC6A34', 5) +
        fish(-1, 0, 1.3, H, -14) +
        c(16, -23, 4, '#F6A944') +
        c(-12, 23, 4, '#884427')
      )
    case 'sumo':
      return c(0, 0, 52, G, 5) + at(drawHead(cats[4], 'angry'), 0, 3, 0.75) + star(32, -34, 11, 6, 5, H, 2)
    case 'glitter':
      return (
        c(0, 0, 26, G, 5) +
        spark(0, 0, 36 + 3 * s, WHITE, 3, G, i * 22) +
        spark(-32, 21, 12 + 5 * u, P, 2) +
        spark(36, -27, 11, H, 2)
      )
    case 'royal':
      return spark(0, 0, 44, G, 6, I, 10) + sakura(0, 0, 22, P, 3, I, H, i * 11) + spark(36, 23, 9, S, 2)
    case 'feather':
      return feather(0, 0, 1, P, -21) + spark(-19, -24, 8, H, 2)
    case 'cuddle':
      return heart(3, -1, 45, P, 6) + heart(3, -4, 28, R, 4) + pad(4, -4, 17, S)
    case 'curse':
    case 'mummy':
      return (
        burst(0, 0, 53, 56, 11, '#A463EF', 5, I, 73 + i) +
        c(0, 0, 34, '#681FA4', 4) +
        (id === 'curse' ? ankh(0, 0, 0.61, i * 5) : e(0, 0, 27, 17, WHITE, 4) + e(0, 0, 9, 15, I)) +
        spark(40, -29, 12 + 4 * u, mint, 3)
      )
    case 'shuriken':
      return starBlade(0, 0, 1.05)
    case 'tanuki-idle':
      return tanuki(i)
    case 'tanuki-boom':
      return (
        burst(0, 0, 58, 56, 13, i ? G : R, 5, I, 91 + i) +
        burst(0, 0, 45, 46, 9, WHITE, 2, R, 66 + i) +
        (i < 2 ? at(tanuki(2), 0, 0, 0.55) : spark(0, 0, 48, G))
      )
    case 'hook':
      return hook(0, 0, 1.1)
    case 'rope':
      return rope(-32, 0, 1)
    default:
      throw Error(id)
  }
}
export const objects = [
  ['wool', 112, 1, 'bazooka-pelote'],
  ['avalanche', 128, 4, 'gatling-avalanche'],
  ['laser', 128, 2, 'sniper-laser'],
  ['rail', 128, 2, 'railgun-miaou'],
  ['sonic', 128, 4, 'canon-sonique'],
  ['mega-sonic', 128, 4, 'mega-nyaa-boom'],
  ['claw', 112, 1, 'smg-griffes', 'akimbo-sauvage'],
  ['kunai', 128, 1, 'kunai-gun'],
  ['daruma', 112, 1, 'lance-daruma'],
  ['gust', 128, 1, 'canon-tengu'],
  ['mochi-white', 96, 1, 'mochi-blaster'],
  ['mochi-pink', 96, 1],
  ['mochi-matcha', 96, 1],
  ['kibble', 112, 1, 'lance-grenades-croquettes'],
  ['sumo', 128, 1, 'canon-sumo'],
  ['glitter', 112, 4, 'pistolets-paillettes'],
  ['royal', 112, 4, 'revolver-imperial'],
  ['feather', 112, 1, 'fusil-plumeau'],
  ['cuddle', 112, 1, 'harpon-calin'],
  ['curse', 128, 4, 'blaster-ankh'],
  ['mummy', 128, 4, 'canon-des-momies'],
  ['shuriken', 112, 1, 'shotgun-shuriken'],
  ['tanuki-idle', 128, 4, 'tanuki-launcher'],
  ['tanuki-boom', 128, 4],
  ['hook', 128, 1, 'grappin-gun'],
  ['rope', 64, 1]
]
export async function makeObjects() {
  let frames = [],
    animations = {},
    sources = {}
  for (let [nr, [id, w, n, ...keys]] of objects.entries()) {
    if (phase === 1 && nr >= 13) continue
    let names = []
    for (let i = 0; i < n; i++) {
      let name = id + '_' + nm(i + 1),
        raw = await render(w, w, at(shot(id, i), w / 2, w / 2), { crisp: true })
      let [x, y, a, b] = bounds(raw)
      if (id !== 'rope' && (x === 0 || y === 0 || x + a === w || y + b === w))
        throw Error('Cadrage projectile ' + name + ' ' + [x, y, a, b])
      names.push(name)
      frames.push({ name, raw })
      if (i === 0)
        for (let k of keys) {
          sources[k] = id
          await saveRaw('projectiles/' + k + '.png', raw)
        }
    }
    animations[id] = { frames: names, fps: id === 'tanuki-idle' ? 8 : 12, loop: !id.endsWith('boom') && n > 1 }
  }
  // Largeur de la page, sans toucher à la taille ni au pivot des dessins.
  await atlas('projectiles/projectiles', frames, {
    one: true,
    trim: false,
    pad: 2,
    animations,
    maxWidth: phase === 1 ? 396 : 512
  })
  json('projectiles/projectiles.meta.json', {
    sources,
    variants: { 'mochi-blaster': ['mochi-white', 'mochi-pink', 'mochi-matcha'] },
    ...(phase === 1
      ? {}
      : { rope: { repeatX: 64, centerY: 32 }, 'tanuki-launcher': { idle: 'tanuki-idle', boom: 'tanuki-boom' } })
  })
}
