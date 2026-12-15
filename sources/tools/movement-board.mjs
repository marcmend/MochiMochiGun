// Planche de présentation. La capture n'est ni recadrée ni repeinte.
// Rendu 1x pour le téléphone et 2x pour l'examen du trait.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  I,
  R,
  P,
  G,
  C,
  W,
  S,
  H,
  WHITE,
  JP,
  TITLE,
  BODY,
  clip,
  at,
  c,
  box,
  rect,
  p,
  e,
  op,
  ln,
  rot,
  series,
  sakura,
  spark,
  wave,
  pad,
  label,
  mix,
  render,
  saveRaw,
  pngRead,
  place,
  embedded,
  CACHE,
  SRC
} from '../art/core.mjs'
import { strikes, joyBase, joyKnob, strikeButton } from '../art/melee.mjs'
import { cats } from '../art/design.mjs'
import { brush } from '../art/common.mjs'

const width = 1440,
  height = 1032
const dest = (name) => path.join(SRC, 'previews', name + '.png')
const shot = (name) => path.join(CACHE, 'move/game', name + '.png')
const ink2 = '#31335E',
  sand = '#F8EEDD',
  maroon = '#B7252C',
  gold = '#F4BA5A'
const left = (str, x, y, size, fill = I, font = TITLE, max) =>
  label(str, x, y, size, fill, font, { align: 'left', max })
const right = (str, x, y, size, fill = I, font = TITLE, max) =>
  label(str, x, y, size, fill, font, { align: 'right', max })

function header() {
  let s = rect(0, 0, width, height, sand) + op(wave(-24, 135, 42, '#D59B6D', 20, 29, 1.3), 0.094)
  s +=
    rect(0, 0, width, 108, I) +
    clip(rect(0, 0, width, 108, I), wave(0, 20, 37, '#343558', 22, 5, 1.8)) +
    p('M237 0H1078L995 106H166Z', I) +
    rect(0, 107, width, 7, R) +
    rect(0, 111, width, 3, gold) +
    embedded('branding/logo_small.png', 37, 3, 200, 100) +
    ln('M248 28L238 81', 3, G) +
    left('Déplacement & mêlée', 275, 52, 48, S, TITLE, 698) +
    at(
      brush(-142, -26, 284, 52, R) + label('移動と近接攻撃', 0, -2, 31, S, JP, { max: 218, stroke: 0.54, line: S }),
      1107,
      55,
      1,
      -3
    ) +
    embedded('moshi/2d/moshi_chibi.png', 1272, 1, 118, 107) +
    spark(1261, 36, 13, H) +
    spark(1400, 66, 8, P)
  return s
}
function live() {
  let s =
    c(58, 145, 7, R) +
    left('Sanctuaire Torii', 76, 144, 21) +
    right('Capture en jeu  ·  844 × 390 px', 902, 144, 17, ink2, BODY, 333) +
    box(46, 169, 862, 408, 12, '#D6A679') +
    box(46, 164, 862, 408, 11, I) +
    box(50, 168, 854, 400, 7, S)
  s += ln('M931 143V569', 2.2, '#D7B990')
  return s
}
function dock() {
  let s = left('Commandes', 960, 145, 22) + ln('M1145 146H1388', 2, '#D1AF87')
  const controls = [
    ['移動', 'Déplacer', strikeButton('move')],
    ['跳ぶ', 'Sauter', embedded('ui/hud/jump_normal.png', -90, -90, 180)],
    ['狙う', 'Viser', strikeButton('aim')]
  ]
  for (let [j, [jp, fr, pic]] of controls.entries()) {
    const x = 1018 + j * 156
    s +=
      at(pic, x, 225, 0.564) +
      label(jp, x, 294, 24, maroon, JP, { stroke: 0.4, line: maroon }) +
      label(fr, x, 324, 20, I, TITLE)
  }
  s +=
    ln('M961 356H1388', 2, '#D1AF87') +
    left('Joystick', 962, 385, 22) +
    right('Glisse le pouce pour marcher.', 1388, 386, 16, ink2, BODY, 287)
  for (let i = 0; i < 2; i++) {
    const x = 1060 + 230 * i
    s +=
      e(x + 3, 477, 72, 72, '#CDA178') +
      c(x, 472, 72, ink2) +
      at(joyBase(), x, 472, 0.497) +
      at(joyKnob(i ? 'pressed' : 'normal'), x + i * 36, 472 - i * 4, 0.515) +
      label(i ? 'En mouvement' : 'Au repos', x, 564, 17, I, BODY)
  }
  s += p('M1155 465H1183V455L1203 472L1183 489V479H1155Z', R, 2, I) + ln('M1160 469H1186', 2, H)
  return s
}
function roster() {
  let s =
    brush(40, 606, 338, 56, I) +
    pad(78, 633, 18, H, -13) +
    label('Les huit coups', 222, 633, 26, S, TITLE) +
    ln('M388 634H966', 2, '#D3AD89') +
    sakura(679, 634, 16, P, 1.8, I, G, -15) +
    right('Une attaque par tour', 1229, 634, 21, I, BODY) +
    box(1252, 613, 139, 42, 21, I) +
    label('気', 1280, 633, 24, H, JP, { stroke: 0.48, line: H }) +
    label('40 Ki', 1341, 632, 21, S, TITLE)
  for (let [i, m] of strikes.entries()) {
    let cat = cats[i],
      x = 46 + (i % 4) * 342,
      y = 680 + Math.floor(i / 4) * 162
    let body = box(0, 5, 322, 143, 14, '#DBB48B') + box(0, 0, 322, 143, 14, '#FFFAEC', 3.3, I)
    const w = 322,
      top = 'M0 54V13Q0 0 13 0H309Q322 0 322 13V46H0Z'
    body += clip(
      box(1.7, 1.6, w - 3.4, 139.5, 12, I),
      p(top, I) +
        p('M0 0H107L63 46H0Z', m.color) +
        p('M0 46H113L60 148H0Z', mix(m.color, W, 0.83)) +
        at(wave(-17, -9, 24, m.color, 4, 6, 1.4), 0, 58, 1, 0, 1).replace(
          '<g transform',
          '<g opacity=".17" transform'
        ) +
        p('M282 0H323V46H260Z', mix(I, m.color, 0.76))
    )
    body +=
      ln('M2 46H320', 2.7, I) +
      embedded('cats/' + m.id + '/portrait_happy.png', 2, -13, 70, 70) +
      left(cat.name, 83, 23, 19.5, S, TITLE, 155) +
      right(cat.jp, 307, 23, 20, m.rim, JP, 65) +
      at(strikeButton(m.id), 59, 93, 0.526) +
      left(m.jp, 116, 76, 25, maroon, JP, 190) +
      left(m.name, 116, 113, 18.5, I, BODY, 191)
    s += at(body, x, y)
  }
  return s + rect(0, 1013, width, 19, I) + rect(0, 1009, width, 4, R) + wave(0, 1032, 23, '#55465C', 33, 1, 1.8)
}
const lines = header() + live() + dock() + roster()
for (let ratio of [1, 2]) {
  const base = 'hud-deplacer-' + (ratio === 2 ? '1688' : '844')
  if (process.argv.includes('--from-game')) {
    const input = shot('walk-maine-coon' + (ratio === 2 ? '@2x' : ''))
    fs.copyFileSync(input, dest(base))
    if (ratio === 1)
      for (let [k, id] of [
        ['aim', 'viser'],
        ['move', 'repos'],
        ['used', 'melee-utilisee']
      ]) {
        fs.copyFileSync(shot(k + '-maine-coon'), dest('hud-' + id + '-844'))
      }
  }
  let raw = await render(width * ratio, height * ratio, lines, { vb: [0, 0, width, height], crisp: false })
  const src = await pngRead(dest(base))
  assert.deepEqual([src.w, src.h], [844 * ratio, 390 * ratio])
  place(raw, src, 55 * ratio, 173 * ratio)
  const file = dest('deplacement-melee' + (ratio === 1 ? '-1x' : ''))
  await saveRaw(file, raw)
  const exported = await pngRead(file)
  for (let y = 0; y < src.h; y++) {
    const begin = ((173 * ratio + y) * raw.w + 55 * ratio) * 4
    assert(
      src.data.subarray(y * src.w * 4, (y + 1) * src.w * 4).equals(exported.data.subarray(begin, begin + src.w * 4))
    )
  }
  console.log(file, raw.w, raw.h)
}
