import {
  I,
  W,
  R,
  P,
  G,
  WHITE,
  S,
  H,
  ln,
  box,
  c,
  rect,
  at,
  rot,
  twin,
  clip,
  burst,
  JP,
  TITLE,
  place
} from '../core.mjs'
import { icon } from '../icons.mjs'
import { roundButton, panel, crimson, border } from '../common.mjs'
import { cats } from '../design.mjs'
import { moshiHead } from '../moshi.mjs'
import { hanging, paperBG, cut, headJP, nine, show, ctx, tabTitle, line, centered } from './ui.mjs'
import { match } from './battle.mjs'
import { bubble, nameplate, seal, tv, rayBG, reactView, beforeAfter } from '../bubbles.mjs'
import { stickerPerson } from '../people.mjs'
import { impactText } from '../effects.mjs'
import { reaction } from '../reactions.mjs'
function sceneBurst(fallback = false) {
  let under =
    clip(
      c(384, 384, 252, I),
      at(rayBG('rouge'), 117, 117, 0.523) + at(reaction(cats[2], 'scream', 1), 128, 117, 1.3)
    ) + bubble('burst')
  let art = fallback ? under : reactView('shriek', 1, 'burst', 'rouge', 1, '#C89478')
  let s = rot(at(art, 350, 118, 0.601), 8, 580, 350)
  s += rot(at(impactText('ギャー', 512, 256, P), 701, 127, 0.774), -13, 885, 223)
  s +=
    at(seal(), 690, 442, 0.374) +
    at(nameplate(284, 63), 446, 507) +
    line('Yuzu', 588, 533, 30, WHITE, 212, 'center', TITLE)
  return s
}
async function composeCam() {
  if (!show(18)) return
  for (let fallback of [false, true]) {
    let ui = ctx(18, fallback ? 'fallback' : '', fallback ? 'Réaction sans caméra' : 'Réaction au cri')
    let s = match(2, false) + sceneBurst(fallback)
    if (fallback) s += roundButton(1199, 124, 60) + icon('camera-off', 1199, 121, 35)
    ui.rect('camera', 1169, 94, 60, 60)
    ui.slot('reaction', 350, 118, 462, 462, { maskRadius: 149, angle: 8 })
    await ui.finish(s, { mode: fallback ? 'cat' : 'filtered', durationMs: 2000 })
  }
  await cut(18, 'scribble', 313, 156, at(impactText('ギャー', 313, 128, P), 0, 11))
  await cut(18, 'mask', 304, 304, c(152, 152, 150, WHITE))
}
function permissionWindow(yes) {
  return box(0, 8, 303, 330, 21, I, 4) + box(0, 0, 303, 332, 21, yes ? G : W, 5) + box(10, 9, 283, 282, 13, I, 4)
}
async function permission() {
  if (!show(21)) return
  let ui = ctx(21)
  let s = paperBG('night') + tabTitle('反応', 'Kawaii Cam', 337, 97, 486, 84)
  for (let i = 0; i < 2; i++) {
    let x = 51 + i * 318,
      y = 229
    s += at(permissionWindow(!!i), x, y)
    s += clip(box(x + 12, y + 11, 279, 278, 12, I), at(beforeAfter(!!i), x + 12, y + 11, 0.364))
    s += line(i ? 'Après' : 'Avant', x + 151, y + 310, 24, I, 258, 'center', TITLE)
  }
  s += c(362, 382, 32, I, 4, WHITE) + icon('move-right', 363, 382, 43, H)
  s += panel(686, 67, 534, 592) + at(moshiHead('grin'), 966, 97, 0.298, 8)
  s += centered('Caméra et micro', 952, 193, 35, I, 440)
  s +=
    line('Ton visage et ta voix se transforment', 954, 250, 23, I, 462) +
    line('pendant les temps forts du match.', 954, 284, 23, I, 450)
  s += ln('M735 316H1173', 2, border)
  s +=
    line('En local', 954, 354, 24, crimson, 415, 'center', TITLE) +
    line('Tout reste sur ton téléphone.', 954, 392, 25, I, 467)
  s +=
    line('En ligne', 954, 445, 24, crimson, 415, 'center', TITLE) +
    line('Seule ta réaction filtrée est partagée', 954, 482, 23, I, 465) +
    line('avec les joueurs du salon.', 954, 514, 23, I, 461)
  s +=
    ui.button('later', 'Plus tard', 710, 562, 213, 72, 'secondary', null, 24) +
    ui.button('enable', 'Activer', 934, 562, 257, 72, 'primary', 'camera-on', 26)
  s += line('Sans caméra, ton chat réagit à ta place.', 354, 633, 26, S, 580)
  ui.slot('before', 63, 240, 279, 278)
  ui.slot('after', 381, 240, 279, 278)
  await headJP(21, '反応')
  for (let j = 0; j < 2; j++)
    await cut(21, 'frame_' + (j ? 'after' : 'before'), 314, 350, at(permissionWindow(!!j), 6, 4))
  await cut(21, 'arrow', 74, 74, c(37, 37, 32, I, 4, WHITE) + icon('move-right', 38, 37, 43, H))
  await ui.finish(s)
}
export const awards = [
  ['gold', '金の叫び', 'Le Cri d’Or', 'Yuzu', 'shriek', 'or', 1],
  ['lost', '負け顔', 'La Tête du Perdant', 'Tora', 'cry', 'bleu', 2],
  ['aim', '神エイム', 'Le Tir Divin', 'Milo', 'kawaii', 'rose', 0]
]
function tvArt(m, bg, n) {
  let face = stickerPerson(n, m, 1, ['#FAC27F', '#AA6455', '#FFF0C9'][n])
  return clip(box(45, 146, 547, 524, 56, I), at(rayBG(bg), 36, 131, 0.564) + at(face, 93, 217, 0.873)) + tv()
}
async function best() {
  if (!show(23)) return
  let ui = ctx(23)
  let s =
    paperBG('night') +
    tabTitle('名場面', 'Best-of Kawaii Cams', 640, 57, 646, 63) +
    twin(hanging(168, 76, 0.73, '', R), 640)
  for (let [i, [id, jp, fr, name, m, bg, n]] of awards.entries()) {
    let x = 56 + i * 393,
      y = 142
    let body =
      box(0, 4, 380, 412, 19, I, 4) +
      box(1, 1, 378, 408, 19, i === 0 ? H : W, 5, i === 0 ? R : I) +
      box(8, 9, 364, 390, 12, 'none', 2, i === 0 ? R : border)
    body +=
      line(jp, 190, 49, 53, I, 310, 'center', JP, { stroke: 0.76 }) +
      line(fr, 190, 98, 22, crimson, 345, 'center', TITLE)
    body += at(tvArt(m, bg, n), 63, 122, 0.329)
    body += at(nameplate(188, 43), 92, 348) + line(name, 186, 366, 21, S, 123, 'center', TITLE)
    if (i === 0) body += c(346, 33, 19, R, 3) + icon('check', 346, 33, 32, S)
    s += at(body, x, y)
    ui.rect(id, x, y, 380, 416)
    ui.slot('video-' + id, x + 78.792, y + 171.679, 177.002, 167.79, {
      radius: 18.75,
      clip: 'frame-tv',
      example: name
    })
    await headJP(23, jp, 'title_' + id, 660, 168)
  }
  s +=
    ui.button('download', 'Télécharger le GIF', 89, 597, 421, 79, 'primary', 'download', 26) +
    ui.button('replay', 'Rejouer', 536, 597, 341, 79, 'secondary', 'refresh', 28) +
    ui.button('home', 'Menu', 905, 597, 288, 79, 'secondary', 'home', 27)
  await headJP(23, '名場面')
  for (let each of [false, true])
    await nine(
      23,
      each ? 'card_active' : 'card_normal',
      211,
      185,
      box(3, 5, 205, 177, 19, I, 4) +
        box(3, 3, 205, 174, 19, each ? H : W, 4, each ? R : I) +
        box(10, 11, 191, 156, 12, 'none', 2, each ? R : border),
      52
    )
  await ui.finish(s, { selected: 'gold', durationMs: 2000 })
}
export async function makeCameraScreens() {
  await composeCam()
  await permission()
  await best()
}
