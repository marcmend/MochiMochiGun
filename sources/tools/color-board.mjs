// Planches de contrôle. Les boutons et les décors intègrent les PNG de livraison.
import path from 'node:path'
import sharp from 'sharp'
import {
  I,
  R,
  P,
  G,
  H,
  S,
  JP,
  TITLE,
  BODY,
  playerColors,
  players,
  at,
  c,
  e,
  ln,
  rect,
  box,
  clip,
  op,
  p,
  sakura,
  petal,
  spark,
  wave,
  label,
  embedded,
  render,
  saveRaw,
  mix,
  svg,
  SRC,
  CACHE,
  write
} from '../art/core.mjs'
import { brush } from '../art/common.mjs'
import { cats, arenas } from '../art/design.mjs'
import { actorFrame } from '../art/characters.mjs'
import { playerCard } from '../art/hud.mjs'
import { rayBG } from '../art/bubbles.mjs'
import { labels, variants } from './player-colors.mjs'

const width = 2160,
  ink2 = '#31335E',
  sand = '#FAF1DE',
  names = Object.keys(playerColors)
const text = (t, x, y, size, color = I, font = TITLE, max = 420, align = 'center') =>
  label(t, x, y, size, color, font, { max, align })
const left = (t, x, y, size, color, font, max) => text(t, x, y, size, color, font, max, 'left')
const px = (i) => 360 + 236 * i
const sprite = (j, i, x, y, scale = 1) => {
  const [type, suffix, w, h] = variants[j]
  return embedded(
    'ui/hud/' + type + '_' + names[i] + suffix + '.png',
    x - (w * scale) / 4,
    y - (h * scale) / 4,
    (w * scale) / 2,
    (h * scale) / 2
  )
}
function top(title, tag, height) {
  return (
    rect(0, 0, width, height, sand) +
    op(wave(-24, 135, 45, '#B86938', 26, Math.ceil(height / 37), 1.3), 0.07) +
    rect(0, 0, width, 122, I) +
    clip(rect(0, 0, width, 122, I), wave(0, 10, 40, '#363457', 29, 6, 2)) +
    p('M275 0H1475L1340 122H224Z', I) +
    embedded('branding/logo_small.png', 41, 2, 224, 112) +
    ln('M286 27L274 93', 4, G) +
    left(title, 324, 58, 56, S, TITLE, 1042) +
    at(brush(-166, -32, 332, 64, R) + text(tag, 0, -1, 36, S, JP, 264), 1598, 62, 1, -3) +
    embedded('moshi/2d/moshi_chibi.png', 1984, 0, 131, 121) +
    spark(1965, 40, 18, H) +
    spark(2113, 86, 10, P) +
    sakura(1845, 52, 25, '#FFAAC4', 3, I, H, -14) +
    petal(1894, 88, 18, P, 22) +
    rect(0, 120, width, 6, R) +
    rect(0, 126, width, 4, G)
  )
}
function caption(i, y, small = false) {
  const color = players[i],
    x = px(i)
  let s = box(x - 110, y, 220, small ? 54 : 92, 13, I) + box(x - 107, y + 3, 214, small ? 48 : 86, 10, color)
  s +=
    c(x - 77, y + 27, 20, I) +
    text('J' + (i + 1), x - 77, y + 27, 16, S) +
    text(labels[i], x + 21, y + 26, 22, I, TITLE, 144)
  if (!small) s += box(x - 106, y + 49, 212, 39, 7, I) + text(color, x, y + 68, 22, S, BODY)
  return s
}
function row(name, y, dim) {
  return left(name, 46, y - 10, 23, I, TITLE, 176) + left(dim, 46, y + 18, 18, ink2, BODY, 172)
}
function band(j, y, h, x = 0, w = width) {
  const root = 'arenas/' + arenas[j].id + '/'
  const offset = [0.43, 0.57, 0.49, 0.5][j]
  const top = y - ((w * 3) / 7 - h) * offset
  const scene = ['sky', 'bg_far', 'bg_mid'].map((k) => embedded(root + k + '.png', x, top, w, (w * 3) / 7)).join('')
  return clip(rect(x, y, w, h, I), scene)
}
function deck(y) {
  return (
    rect(0, y, width, 75, '#E79B4D') +
    rect(0, y, width, 8, H) +
    rect(0, y + 7, width, 6, '#943935') +
    rect(0, y + 55, width, 10, '#A54E36') +
    rect(0, y + 65, width, 12, I) +
    rect(0, y + 44, width, 3, '#AC5030') +
    Array.from({ length: 18 }, (_, i) =>
      ln('M' + i * 140 + ' ' + (y + 12) + 'l' + (i - 8) * 6 + ' 43', 3, '#A7522B')
    ).join('')
  )
}
function cat(i, x, y, scale, index = 0) {
  const shape = actorFrame(cats[i], 'idle', index).art
  return e(x, y + 3, scale * 85, scale * 9, '#47274778') + at(at(shape, -128, -224), x, y, scale)
}
function strip() {
  let s = band(0, 636, 330) + deck(922)
  for (let i = 0; i < 8; i++) {
    const x = 156 + i * 264
    s +=
      cat(i, x, 955, 1.04, i % 4) +
      sprite(2, i, x, 720, 1.4) +
      box(x - 81, 649, 162, 39, 15, I) +
      c(x - 59, 668, 12, players[i], 1.6, S) +
      text(cats[i].name, x + 12, 668, 20, S, TITLE, 112)
  }
  return s
}
function swatches() {
  let s = top('Les 8 couleurs du tournoi', '八人対戦', 998)
  s += at(brush(-94, -29, 188, 58, I) + text('Joueurs', 0, -2, 23, H), 129, 195, 1, -4)
  for (let i = 0; i < 8; i++) {
    let x = px(i)
    s += box(x - 112, 237, 224, 338, 17, mix(players[i], S, 0.885))
    if (i) s += ln('M' + (x - 118) + ' 190V566', 1.8, '#DBBB92')
    s += caption(i, 152)
    for (let [j, y] of [298, 391, 461, 528].entries()) s += sprite(j, i, x, y)
  }
  for (const [name, y, size] of [
    ['Carte', 298, '440 × 144 px'],
    ['Carte active', 391, '440 × 144 px'],
    ['Marqueur', 461, '76 × 52 px'],
    ['Hors écran', 528, '144 × 128 px']
  ]) {
    s += row(name, y, size)
  }
  for (const y of [345, 434, 490]) s += ln('M42 ' + y + 'H2121', 1.5, '#CCAD8066')
  return (
    s +
    rect(0, 587, width, 50, I) +
    rect(0, 584, width, 4, G) +
    text('Sanctuaire Torii', 1080, 611, 23, S) +
    sakura(918, 611, 14, P, 1, I, G, 18) +
    sakura(1242, 611, 14, P, 1, I, G, -18) +
    strip()
  )
}
function stages() {
  let s = top('Les couleurs en arène', '八人対戦', 1398)
  for (let i = 0; i < 8; i++) s += caption(i, 149, true)
  s += left('Joueurs', 42, 173, 27)
  for (const [idx, d] of arenas.entries()) {
    const y = 222 + idx * 290
    s += rect(0, y, width, 290, I) + band(idx, y + 5, 279, 221, 1939)
    s +=
      box(0, y + 6, 234, 277, 0, '#262545') +
      clip(rect(0, y + 6, 234, 277, I), wave(0, y + 9, 48, '#32325A', 4, 10, 2))
    s +=
      rect(229, y + 5, 6, 279, d.accent) +
      text(d.jp, 116, y + 105, 58, d.accent, JP, 182) +
      text(d.name, 116, y + 169, 22, S, TITLE, 195) +
      sakura(116, y + 226, 17, d.accent, 1, I, H, 12)
    for (let i = 0; i < 8; i++) {
      const x = px(i),
        active = i === (6 + idx) % 8
      s += playerCard(x - 110, y + 21, i, [12, 98, 37, 8, 121, 3, 44, 68][i], 3, (i + 2) / 10, active)
      s += cat(i, x - 36, y + 250, 0.57, i % 4) + sprite(2, i, x - 36, y + 122)
      s += sprite(3, i, x + 67, y + 188) + embedded('cats/' + cats[i].id + '/icon.png', x + 39, y + 168, 40, 40)
    }
  }
  return s + rect(0, 1382, width, 16, I) + rect(0, 1382, width, 4, G)
}
for (const [id, drawing, h] of [
  ['couleurs-joueurs', swatches, 998],
  ['couleurs-arenes', stages, 1398]
]) {
  const raw = await render(width * 2, h * 2, drawing(), { vb: [0, 0, width, h], crisp: false })
  const dest = path.join(SRC, 'previews', id + '.png')
  await saveRaw(dest, raw)
  await sharp(dest)
    .resize(1440)
    .png()
    .toFile(path.join(CACHE, id + '.png'))
  console.log(id, raw.w, raw.h)
}
// Sources éditables des couleurs du HUD et des fonds de réaction.
for (const [i, name] of names.entries()) {
  for (const [type, ending, w, h, draw] of variants) {
    const vector = svg(w, h, draw(i), [0, 0, w / 2, h / 2])
    write(path.join(SRC, 'art/vectors/ui/hud', type + '_' + name + ending + '.svg'), vector)
  }
  if (i >= 6) write(path.join(SRC, 'art/vectors/kawaii-cam', 'burst-' + name + '.svg'), svg(1024, 1024, rayBG(name)))
}
