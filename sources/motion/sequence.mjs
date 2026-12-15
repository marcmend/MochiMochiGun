// Écran 11, découpage en battements. Toutes les valeurs sont en pixels logiques.
import {
  I,
  R,
  S,
  H,
  P,
  WHITE,
  G,
  JP,
  TITLE,
  at,
  c,
  e,
  p,
  rect,
  rot,
  label,
  seed,
  op,
  spark,
  petal,
  series,
  players,
  sticker,
  mirror,
  clip,
  bounds,
  render,
  min,
  max,
  cos,
  sin,
  PI,
  cap,
  tx
} from '../art/core.mjs'
import { court, door, lockSeal, fighterBanner } from '../art/ui/intro.mjs'
import { line, stripe, paperBG } from '../art/ui/ui.mjs'
import { backdropCat } from '../art/ui/selection.mjs'
import { throne, hajimeLayers } from '../art/moshi.mjs'
import { calligraphy } from '../art/characters.mjs'
import { fullArt } from '../art/actors.mjs'
import { portrait } from '../art/faces.mjs'
import { cats } from '../art/design.mjs'
import { backdrop } from '../art/arenas.mjs'
import { surface, terrains } from '../art/terrain.mjs'
import { onGround, hudTop, hudBottom, focus, aiming } from '../art/ui/battle.mjs'
import { fxArt, speed } from '../art/effects.mjs'

const u = (v, offset = 0, len = 1) => cap((v - offset) / len, 0, 1)
const ease = (n) => n * n * (3 - 2 * n)
const phase = (v, a, l) => ease(u(v, a, l))
const slide = (v, a, l) => 1 - (1 - u(v, a, l)) ** 3
const pivot = (s, x, y, scale, angle = 0) => at(at(s, -x, -y), x, y, scale, angle)
const TAU = 2 * PI
const lerp = (a, b, t) => a + (b - a) * t
const beat = (v, l = 25) => sin((v / l) * TAU)
function press(s, x, y, t, n = 10) {
  if (t <= 0) return ''
  const r = u(t, 0, n),
    settle = sin(PI * u(t, n, 7))
  return pivot(s, x, y, 1 - 0.084 * settle + 0.64 * (1 - r) ** 2, 7 * (1 - r) ** 2)
}
function glint(x, y, r, time) {
  let k = sin(PI * u(time, 0, 21))
  return k < 0.01 ? '' : spark(x, y, r * k, S, 2.4, I, time * 3.2)
}
// Deux plans de pétales. Les pétales proches ont une vitesse angulaire différente.
function flurry(f, n = 18, layer = 0) {
  const rng = seed(721 + 183 * layer)
  return series(n, (i) => {
    let z = 0.44 + rng() * 0.56,
      sy = layer ? 4.2 : 1.94
    let a = rng() * TAU + f * (0.041 + 0.01 * z)
    let x = ((rng() * 1720 + z * f * sy * 1.72) % 1720) - 220 + 32 * sin(a)
    let y = ((rng() * 894 + z * f * sy) % 894) - 83 + 14 * cos(a * 1.2)
    let length = (layer ? 21 : 10) * z
    const side = cos(a) * 0.88
    return at(
      petal(0, 0, length, [P, '#FFD5D2', S, '#F9ABBA'][i % 4], 0),
      x,
      y,
      Math.sign(side || 1) * max(0.23, Math.abs(side)),
      a * 66,
      1
    )
  })
}

const left = door(),
  right = mirror(left, 420),
  seal = at(lockSeal(), -107, -107)
const hall = at(court(), -200, 0)
const introName = rot(sticker('戦闘開始', 643, 541, 137, S, JP, 745, 10, I, G, -5), -3, 640, 567)
const introFr = rot(stripe('Le combat commence !', 639, 651, 631, 77, R, S, 36, TITLE, 1), -3, 640, 567)
const zoomDoor = (delta, lock, z, ang) =>
  at(left, -200 - delta, 0) + at(right, 640 + delta, 0) + (lock ? at(seal, 640, 360, z, ang) : '')
function host(f) {
  const t = f - 50
  const body = throne('announce', t, 97, {
    nod: 4 * beat(t) + 15 * sin(PI * u(t, -7, 19)),
    tilt: -9 * (1 - phase(t, -10, 21)) + 2.6 * beat(t - 6, 64),
    wrist: -14 * (1 - phase(t, -3, 13)) + 7.5 * sin(PI * u(t, -4, 20)) + 3 * beat(t - 4, 56),
    arm: -32 * (1 - phase(t, -6, 16)) + 2.1 * beat(t + 11, 54),
    wave: 21 * (1 - phase(t, 1, 18)) - 7 * sin(PI * u(t, 6, 20)) + 2.7 * beat(t, 52),
    face: t < 0 ? 'hero' : t >= 49 && t < 55 ? 'blink' : t > 70 ? 'smug' : 'announce',
    twinkle: phase(t, 5, 14)
  })
  const fade = 1 - slide(t, -20, 42)
  const h = at(body, 332, 16 + 6 * beat(t, 88) + 30 * fade, 0.617)
  return (
    pivot(hall, 640, 352, 1.008 + 0.015 * fade) +
    flurry(f, 19) +
    pivot(h, 640, 312, 1 + fade * 0.16) +
    press(introName, 640, 550, t - 3, 11) +
    at(introFr, (1 - slide(t, 12, 16)) * 930, 0) +
    glint(245, 257, 39, t - 10) +
    glint(1024, 180, 30, t - 25) +
    glint(305, 177, 22, t - 45) +
    glint(988, 383, 43, t - 55) +
    flurry(f, 6, 1)
  )
}
function opening(f) {
  const k = phase(f, 32, 21)
  const h = phase(f, 22, 10)
  return (
    (k > 0 ? host(f) : '') + zoomDoor(649 * k, h < 1, 1 + sin(PI * h) * 0.15 - h, -16 * h + 3.1 * beat(f, 24) * h)
  )
}

const lineup = [0, 2].map((idx) => cats[idx])
const fit = await Promise.all(
  lineup.map(async (d) => {
    let [x, y, w, h] = bounds(await render(1500, 1500, at(fullArt(d), 750, 1110, 5), { crisp: true }))
    let a = 944 / max(w, h)
    return [512 - (x + w / 2 - 750) * a, 512 - (y + h / 2 - 1110) * a, 5 * a]
  })
)
const underlay = paperBG('night')
const cards = lineup.map((d, j) => {
  const tint = players[j]
  return {
    color: at(backdropCat(tint), -200, 0, 1.072, 0, 1),
    tag: stripe('Joueur ' + (j + 1), 958, 118, 269, 64, tint, WHITE, 31, TITLE, -6),
    name: rot(at(calligraphy(d.jp), 654, 181, 0.872), -8, 895, 233),
    sash:
      at(fighterBanner().replaceAll(R, tint), 538, 331, 0.91) +
      line(d.name, 889, 456, 77, S, 495, 'center', TITLE, { angle: -9, skew: -9, stroke: 3 }),
    user: stripe(['Milo', 'Yuzu'][j], 882, 585, 383, 82, G, I, 46, TITLE, -5)
  }
})
function fighter(t, who) {
  const item = lineup[who],
    b = cards[who],
    q = beat(t, 67)
  const pop = sin(PI * u(t, 12, 23)),
    sing = sin(PI * u(t, 25, 48)),
    out = phase(t, 90, 10)
  const art = fullArt(item, 'full', (a) => {
    a.hangle += 9 * (1 - slide(t, 6, 22)) - 4.4 * pop + 2.2 * beat(t - 8, 62)
    a.headY += 1.2 * q + 1.6 * beat(t, 25)
    a.tail = 0.53 + q * 0.48
    a.ear = (who ? 5 : 1.55) * beat(t, 32)
    a.other[1] += (who ? 7 : 4) * q - 11 * sing
    if (who) a.hand[1] -= 5 * pop + 6 * beat(t, 37)
    if (t > 25 && t < 43) a.mouth = who ? 'laugh' : 'wink'
    else if (t > 71 && t < 76) a.mouth = 'blink'
  })
  const p1 = 1 - slide(t, 0, 18),
    p2 = 1 - slide(t, 2, 20)
  let body = at(at(art, ...fit[who]), 11 - p2 * 691 - 65 * out, 57 + 22 * p2, 0.58)
  body = pivot(body, 306, 603, 1 + 0.046 * pop + 0.012 * beat(t, 50), -7 * p2)
  let s = underlay + at(b.color, -701 * p1 - 78 * out, 0) + flurry(t + 35 * who, 27)
  s += e(296 - 723 * p2, 615 + who * 11, 176, 19, '#2C19484D') + body
  s += at(b.tag, 605 * (1 - slide(t, 4, 16)), 0) + press(b.name, 888, 274, t - 6, 12)
  const r = 1 - slide(t, 12, 14)
  s += at(b.sash, 829 * r + 70 * out, -120 * r) + press(b.user, 882, 585, t - 18, 9)
  s +=
    glint(1147, 477, 29, t - 21) +
    glint(619, 258, 37, t - 16) +
    glint(1064, 570, 21, t - 51) +
    glint(479, 114, 27, t - 57) +
    glint(608, 354, 18, t - 68) +
    flurry(t + 38 * who, 6, 1)
  return s
}

const [sky, far, mid] = backdrop(0)
const earth = surface(0)
const locationTitle = at(calligraphy('鳥居', 800, 240, 214), 331, 154, 0.8)
const locationText = stripe('Sanctuaire Torii', 641, 392, 659, 92, I, S, 46, TITLE, -4)
const starter =
  at(portrait(cats[0], 'neutral', 97), 397, 566) + stripe('Milo commence !', 701, 618, 405, 69, R, S, 31, TITLE, 0)
function shrine(pan) {
  return at(sky, -200, 0) + at(far, -200 + 22 * pan, 0) + at(mid, -200 + 91 * pan, 0)
}
function arena(t) {
  const zoom = 1 - slide(t, 0, 45)
  const pan = zoom * 0.85 - 0.32 * u(t, 0, 125)
  let s = shrine(pan) + at(earth, 117 * pan, 101 + 41 * zoom, 0.5) + flurry(t, 37)
  s += press(locationTitle, 648, 233, t - 3, 11)
  s += at(locationText, -1077 * (1 - slide(t, 12, 17)), 0)
  s += press(starter, 640, 617, t - 38, 12)
  s += glint(368, 274, 31, t - 17) + glint(917, 171, 29, t - 31) + glint(368, 559, 32, t - 50) + flurry(t, 9, 1)
  return pivot(s, 640, 309, 1 + 0.019 * phase(t, 69, 60))
}
const rush = [0, 1, 2].map((n) => at(speed(n / 3, S), -200, 0))
function hajime(t) {
  const lift = 1 - phase(t, 0, 15),
    kick = sin(PI * u(t, 36, 17))
  let layer = hajimeLayers({
    step: t,
    nod: sin(PI * u(t, 9, 14)) * 17 - 10 * kick + 5 * beat(t, 42),
    tilt: 10 * lift + 2.6 * beat(t, 48),
    arm: -39 * lift + 4 * kick + 2 * beat(t, 50),
    wrist: -29 * lift + 9 * beat(t - 6, 32) * Math.exp(-t / 42),
    wave: 37 * lift - 8 * kick,
    twinkle: phase(t, 5, 12),
    face: t < 4 || t > 85 ? 'hero' : t > 14 && t < 19 ? 'blink' : 'hajime'
  })
  const b = (name) => at(layer[name], 0, 0, 0.8)
  // Débord suffisant en haut à droite même au maximum de la rotation.
  let s = pivot(b('rays'), 421, 336, 1.25 + 0.014 * beat(t, 25), 4 * beat(t, 104))
  s += pivot(at(b('moshi'), -lift * 247, 86 * lift), 400, 317, 1 + 0.18 * lift + 0.04 * kick)
  s += press(b('shout'), 953, 305, t - 5, 10) + press(b('jp'), 952, 320, t - 9, 9)
  s += press(b('fight'), 977, 514, t - 36, 9)
  let shake = Math.exp(-Math.abs(t - 45) / 4.3) + 0.78 * Math.exp(-Math.abs(t - 18) / 4.7)
  s += op(rush[Math.floor(t / 5) % 3], tx(0.09 + shake * 0.2))
  s += glint(765, 213, 34, t - 21) + glint(1174, 402, 26, t - 50) + glint(404, 85, 33, t - 64)
  return at(pivot(s, 640, 360, 1.019 + 0.026 * shake), shake * 5 * beat(t, 3), shake * 4.4 * beat(t, 4))
}
function arrival(j, t, x, y) {
  const id = j ? 2 : 0
  const land = 35 + j * 6,
    p = t - land
  let s = ''
  if (p >= -32 && p < 17) {
    let frame = Math.min(5, Math.floor((p + 32) / 8))
    s += at(fxArt('respawn-halo', frame, 6), x, y - 58, 0.63)
  }
  let jump = p < 0,
    y0 = y - 470 * (1 - u(t, 1 + j * 6, 34) ** 2)
  let move = jump ? 'respawn' : p < 13 ? 'jump-land' : j || t < 110 ? 'idle' : 'aim'
  let i = jump
    ? Math.floor(u(t, 1 + j * 6, 34) * 5.99)
    : p < 13
      ? Math.floor(p / 4.4)
      : move === 'aim'
        ? Math.floor(t / 15) % 2
        : Math.floor(p / 7.5) % 6
  let spin = j ? -13 : -11 - 35 * phase(t, 97, 53)
  if (jump) s += e(x, y, 36 * phase(t, 6, 25), 4, '#29132F6B')
  s += onGround(id, x, jump ? y0 : y, 1, !!j, move, i, spin, !jump)
  if (!jump && p < 27) s += at(fxArt('dust-puff', Math.floor(p / 4.5), 6), x, y - 17, 0.74)
  if (!j && p > 12) {
    const show = p < 61
    s += at(focus(x, y, 0, show), 0, -5 + 4 * beat(t, 40))
  }
  return s
}
function hud(t) {
  const ready = phase(t, 40, 17)
  const v = 1 - phase(t, 0, 67)
  let s = shrine(0.12 * v - 0.12) + rect(-200, 0, 1680, 720, '#FFE9D742')
  const k = 0.93 - 0.13 * v
  const dx = 640 - k * 1280,
    dy = 480 - k * 600 - 35 * v
  s += at(
    throne('hero', t, 88, {
      tilt: 4 * beat(t, 102),
      wrist: 5 * beat(t, 72),
      face: t > 97 && t < 103 ? 'blink' : 'hero'
    }),
    695,
    110 + 5 * beat(t, 140),
    0.176
  )
  s += flurry(t, 21) + at(earth, dx, dy, k)
  for (let j = 0; j < 2; j++) {
    const [sx, sy] = terrains[0].spawns[j + 2]
    let x = dx + k * sx,
      y = dy + k * sy
    if (j === 0 && t > 94) {
      let h = phase(t, 94, 47)
      s += op(pivot(aiming(x, y), x, y - 60, 0.63 + 0.37 * h, 35 * (1 - h)), tx(min(1, h * 2)))
    }
    s += arrival(j, t, x, y)
  }
  let seconds = 30 - Math.floor(max(0, t - 52) / 60)
  s += at(hudTop(null, 2, false, false, false, seconds), 0, (ready - 1) * 219)
  s += at(hudBottom(null, 2, true), 0, (1 - ready) * 189)
  return s
}
// Un aplat oblique recouvre le changement de composition sur la frappe du taiko.
function wipe(t, color) {
  const x = -495 + u(t, -8, 16) * 2270
  const band = (dx, w, fill) => at(p('M0 0H' + w + 'L' + (w - 180) + ' 720H-180Z', fill), x + dx, 0)
  return band(0, 414, I) + band(19, 374, color) + band(68, 77, H) + band(356, 10, S) + band(-37, 18, I)
}
function shot(f) {
  if (f < 54) return opening(f)
  if (f < 150) return host(f)
  if (f < 250) return fighter(f - 150, 0)
  if (f < 350) return fighter(f - 250, 1)
  if (f < 475) return arena(f - 350)
  if (f < 575) return hajime(f - 475)
  if (f < 768) return hud(f - 575)
  let delta = 1 - phase(f, 768, 19),
    lock = u(f, 787, 7)
  const sealBounce = 1 - 0.079 * sin(PI * u(f, 794, 5))
  return (
    (delta > 0 ? hud(f - 575) : '') +
    zoomDoor(delta * 649, lock > 0, sealBounce + 0.58 * (1 - lock), 13 * (1 - lock))
  )
}
export function frame(f) {
  let s = shot(f)
  for (let [i, cut] of [150, 250, 350].entries()) {
    let t = f - cut
    if (Math.abs(t) < 9) {
      // Le nouveau plan est révélé dans le sillage de la bande, de gauche à droite.
      let x = -495 + u(t, -8, 16) * 2270 + 207
      const crop = p('M-300 0H' + x + 'L' + (x - 180) + ' 720H-300Z', I)
      const previous = t < 0 ? s : shot(cut - 1)
      const next = t >= 0 ? s : shot(cut)
      s = previous + clip(crop, next) + wipe(t, [R, players[1], R][i])
    }
  }
  // Accents brefs à l'encre dorée. La luminance reste douce lors de la coupe.
  for (let cut of [475, 575]) {
    const weight = 1 - Math.abs(f - cut) / 6
    if (weight > 0) s += op(rect(0, 0, 1280, 720, '#FFECB1'), tx(0.83 * weight ** 2))
  }
  return s
}
