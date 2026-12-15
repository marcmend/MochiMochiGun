// Huit temps par chat, à 144 battements par minute.
// Le même mouvement est rejoué à 25 % avec contact sur la troisième pose.
import {
  I,
  S,
  G,
  R,
  P,
  H,
  JP,
  TITLE,
  seed,
  ln,
  p,
  e,
  c,
  box,
  rect,
  cap,
  label,
  op,
  at,
  clip,
  series,
  sakura,
  spark,
  wave,
  petal,
  rays,
  mix,
  get,
  nm,
  embedded
} from '../art/core.mjs'
import { brush } from '../art/common.mjs'
import { actorFrame } from '../art/characters.mjs'
import { cats } from '../art/design.mjs'
import { strikeButton, strikes } from '../art/melee.mjs'
import { cloud, torii } from '../art/scenery.mjs'
import { fuji } from '../art/shrine.mjs'
import { fxArt } from '../art/effects.mjs'
import { toy } from '../art/toys.mjs'
const fps = 60,
  span = 200,
  begin = 17.5,
  slow = 70,
  impact = 25,
  impactSlow = 100
const vfx = get('vfx/vfx.animations.json').animations
// Chaque triplet place l’effet par rapport au pivot du personnage et règle sa taille.
const touch = [
  [113, 73, 1.98],
  [121, 53, 1.57],
  [117, 107, 2.1],
  [111, 61, 2.02],
  [133, 77, 2.14],
  [109, 82, 2.12],
  [104, 55, 2.12],
  [92, 142, 2.04]
]
const { sin, cos, PI } = Math
export const spec = {
  name: 'Moshi Moshi Gun · Les huit coups de mêlée',
  size: [1920, 1080],
  fps,
  bpm: 144,
  frames: span * 8,
  units: 'frames',
  first: 0,
  last: span * 8 - 1,
  segments: cats.map((d, i) => ({
    name: d.name,
    action: strikes[i].name,
    start: i * span,
    contact: i * span + impact,
    slow: i * span + slow,
    contactSlow: i * span + impactSlow
  })),
  sounds: cats.flatMap((d, i) => {
    let s = i * span
    return [
      ['foley/scroll', s, 0.18],
      ['cats/' + d.id + '_attack', s + 8, 0.39],
      ['foley/impact', s + impact, 0.58],
      ['foley/ui-click', s + 56, 0.24],
      ['foley/taiko', s + impactSlow, 0.43],
      [
        [
          'foley/crate-land',
          'foley/kiran',
          'foley/jump',
          'foley/impact',
          'foley/hanko',
          'foley/kiran',
          'foley/omamori-break',
          'foley/gong'
        ][i],
        s + impactSlow,
        i === 3 ? 0.28 : 0.26
      ]
    ]
  })
}
const title = embedded('branding/logo_small.png', 30, 13, 214, 107)
const arc = (x, start, n) => cap((x - start) / n, 0, 1)
const marker = (s, x, y, sz, color = S, font = TITLE, max = 400) => label(s, x, y, sz, color, font, { max })
const cache = new Map()
function load(i) {
  if (cache.has(i)) return cache.get(i)
  const d = cats[i],
    m = strikes[i],
    base = 'cats/' + d.id + '/' + d.id
  const meta = get(base + '.meta.json'),
    a = meta.animations.melee
  const art = Array.from({ length: 6 }, (_, n) => at(actorFrame(d, 'melee', n).art, -128, -224))
  const hand = toy(d.gun),
    g = hand.meta
  const idle = Array.from({ length: 6 }, (_, n) => {
    let f = actorFrame(d, 'idle', n)
    return at(f.art + at(at(hand.art, -g.grip[0], -g.grip[1]), ...f.grip, g.displayScale * 2, -8), -128, -224)
  })
  const id = 'melee-' + d.id,
    fx = vfx[id],
    effects = fx.frames.map((_, n) => fxArt(id, n, fx.frames.length))
  const light = mix('#FFF6DB', m.rim, 0.28),
    mid = mix(m.color, S, 0.72)
  const sky =
    rect(0, 0, 1280, 720, light) +
    c(968, 210, 292, mix(m.rim, S, 0.38)) +
    op(c(965, 210, 258, 'none', 3, S), 0.85) +
    op(rays(934, 313, 970, 774, 36, m.color, 42, 0.35, 1, 1.3), 0.12) +
    cloud(571, 207, 0.7, S, mid, true) +
    cloud(1198, 169, 0.76, S, mid, true) +
    op(fuji(1068, 199, 0.96, S, mix(m.color, H, 0.2), mix(m.color, I, 0.2), mix(m.color, I, 0.38)), 0.52) +
    op(torii(1240, 467, 0.62, false, true), 0.57) +
    op(torii(489, 462, 0.81, false, true), 0.52) +
    op(cloud(502, 406, 0.87, light, mid, false) + cloud(1281, 421, 1.04, light, mid), 0.85) +
    p('M396 437H1280V569H390Z', '#FFDB95') +
    rect(400, 439, 880, 9, '#E97247') +
    rect(400, 456, 880, 5, '#EC9758') +
    rect(400, 534, 880, 5, '#E58E55') +
    series(13, (n) => ln('M' + (404 + 75 * n) + ' 440L' + (296 + 93 * n) + ' 550', 2.4, '#D88750')) +
    rect(388, 549, 892, 11, '#B54C37') +
    rect(385, 562, 895, 160, I)
  const panel = 'M0 0H492L416 720H0Z'
  const card =
    p(panel, I) +
    clip(
      p(panel, I),
      wave(-60, 10, 48, '#323155', 8, 20, 2.4) +
        p('M0 119L491 94V526L0 551Z', mix(I, m.color, 0.34)) +
        op(rays(226, 266, 575, 565, 18, I, 23, 0.09, 0.38, 2.5), 0.36) +
        p('M0 380L493 358L472 519L0 549Z', I) +
        p('M0 556L424 530L475 519L0 547Z', m.color) +
        p('M0 567L440 530V720H0Z', mix(I, m.color, 0.17))
    ) +
    ln('M493 0L416 720', 21, I) +
    ln('M493 0L416 720', 10, m.color) +
    ln('M499 0L422 720', 3, m.rim) +
    title +
    marker(nm(i + 1), 331, 57, 38, m.rim) +
    marker('/ 08', 404, 57, 22, S) +
    at(marker(m.jp, 0, -34, 57, m.rim, JP, 378) + marker(m.name, 0, 32, 31, S, TITLE, 373), 218, 451, 1, -2.5) +
    marker(d.jp, 208, 599, 55, m.rim, JP, 270) +
    marker(d.name, 207, 664, 40, S, TITLE, 323) +
    sakura(41, 606, 14, m.rim, 1.8, I, G, -14) +
    sakura(371, 596, 14, m.rim, 1.8, I, G, 19)
  const speed = [0, 1].map((n) =>
    at(
      brush(-142, -29, 284, 58, I) +
        marker(n ? 'Ralenti  × 0,25' : 'Vitesse réelle', 0, -2, 23, n ? H : S, TITLE, 220),
      666,
      48,
      1,
      -1.7
    )
  )
  const sequence = Array.from({ length: 7 }, (_, q) => {
    let number = q - 1
    let row = ''
    for (let j = 0; j < 6; j++) {
      let x = 514 + j * 132,
        on = number === j
      let bg = on ? m.rim : '#F5E9D1'
      row += at(
        box(-54, -55, 108, 109, 14, bg, on ? 4 : 2, on ? S : '#796A6F') +
          at(art[j], 3, 43, 0.41) +
          c(-41, -41, 15, on ? R : I, 1.7, S) +
          marker(String(j + 1), -41, -41, 16, S),
        x + 6,
        number === j ? 620 : 628
      )
    }
    for (let j = 0; j < 3; j++) {
      const x = 585 + j * 264,
        on = number === 2 * j || number === 2 * j + 1
      row += marker(['Anticipation', 'Impact', 'Retour'][j], x, 701, 19, on ? m.rim : S, TITLE, 214)
    }
    return row
  })
  const result = {
    d,
    m,
    sky,
    card,
    art,
    idle,
    effects,
    sequence,
    speed,
    a,
    fx,
    normal: strikeButton(d.id),
    pressed: strikeButton(d.id, 'pressed')
  }
  cache.set(i, result)
  return result
}
function drift(index, t) {
  const r = seed(index * 80 + 492)
  return series(18, (j) => {
    let z = 0.35 + 0.58 * r(),
      rate = r() * PI * 2 + t * 0.051
    const x = ((r() * 1120 + t * z * 1.52) % 1000) + 360 + 12 * sin(rate)
    const y = ((r() * 752 + t * z * 1.69) % 720) - 95 + 16 * cos(rate)
    return at(petal(0, 0, z * 16, j % 3 === 0 ? P : S, 0), x, y, 0.42 + 0.78 * Math.abs(cos(rate)), 74 * rate, 1)
  })
}
function seal(t, kit, go) {
  const k = 1 + Math.sin(PI * arc(t, 0, 10)) * 0.073
  const { m } = kit
  let a = series(6, (j, u) => {
    const q = 2 * PI * u + t * 0.008
    return spark(148 * cos(q), 97 * sin(q), j % 3 === 1 ? 10 : 17, j % 3 ? S : H, 2, I, t * 0.7)
  })
  return at(
    a + c(0, 0, 115, I) + c(0, 0, 111, 'none', 2, m.rim) + at(go ? kit.pressed : kit.normal, 0, 0, 1.27),
    230,
    241,
    k,
    -7 + sin(t * 0.053) * 2
  )
}
export function frame(f) {
  const i = Math.floor(f / span),
    t = f % span
  const kit = load(i),
    { m, sky, card, art, idle, effects, sequence, speed, a, fx } = kit
  const half = t >= 57
  const dt = (t - (half ? slow : begin)) / fps / (half ? 4 : 1)
  const n = Math.floor(dt * a.fps + 1e-6),
    on = n >= 0 && n < 6
  const eff = Math.floor((dt - 2 / a.fps) * fx.fps + 1e-6)
  const pulse = Math.sin(PI * arc(dt, 0.125, 0.11)),
    k = i === 2 ? 1.98 : 2.08
  const x = 740 + (on ? 43 * Math.sin(Math.PI * cap(dt / 0.375, 0, 1)) : 0)
  const body = on ? art[n] : idle[Math.floor((t * 8) / fps) % 6]
  let scene = sky + drift(i, t)
  if (pulse > 0) scene += op(rays(991, 320, 875, 691, 28, S, 294, 0.27, 0.68, 1.4), pulse * 0.6)
  scene += e(x + 6, 509, 183, 16, '#C77A53') + e(x + 9, 503, 109, 13, '#814358') + at(body, x, 505, k)
  if (effects[eff]) {
    const [u, v, size] = touch[i]
    scene += at(effects[eff], 772 + u * k, 505 - v * k, size)
  }
  scene +=
    rect(421, 553, 859, 167, I) +
    rect(425, 554, 855, 4, m.color) +
    sequence[on ? n + 1 : 0] +
    card +
    seal(t, kit, n === 0 || n === 1) +
    speed[+half]
  scene += rect(0, 716, (1280 * (f + 1)) / spec.frames, 4, G)
  // Volet oblique entre les combattants. Le montage commence sur le premier chat.
  if ((t > 193 && i !== 7) || (i > 0 && t < 5)) {
    const r = t < 5 ? t + 6 : t - 194
    const pos = -2080 + 341 * r
    scene += at(
      p('M55 -20H1950L1781 740H-114Z', I) +
        p('M24 -20H140L-29 740H-145Z', R) +
        p('M174 0H187L26 720H13Z', H) +
        p('M1930 0H1966L1805 720H1769Z', S),
      pos,
      0
    )
  }
  return scene
}
