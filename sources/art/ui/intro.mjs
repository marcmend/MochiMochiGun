import {
  I,
  R,
  P,
  G,
  M,
  WHITE,
  S,
  H,
  mix,
  p,
  ln,
  e,
  box,
  c,
  rect,
  at,
  mirror,
  rot,
  twin,
  op,
  clip,
  spark,
  rays,
  burst,
  petal,
  pad,
  wave,
  series,
  JP,
  TITLE,
  sticker,
  bounds,
  blank,
  place,
  render,
  saveRaw
} from '../core.mjs'
import { omamori } from '../motifs.mjs'
import { brush, panel, navy, paper, crimson } from '../common.mjs'
import { cloud, haze, sakuraTree, pagoda } from '../scenery.mjs'
import { phase, arenas, cats } from '../design.mjs'
import { throne, hajime, hajimeLayers } from '../moshi.mjs'
import { calligraphy, fullPose } from '../characters.mjs'
import { portrait } from '../faces.mjs'
import { hissatsu } from '../toys.mjs'
import { ornament, paperBG, cut, headJP, show, ctx, stripe, line } from './ui.mjs'
import { vignette } from '../arenas.mjs'
import { speed } from '../effects.mjs'
import { backdropCat } from './selection.mjs'
export function door() {
  let s =
    rect(0, 0, 840, 720, I) +
    rect(8, 12, 817, 696, '#74394A') +
    rect(19, 23, 794, 674, '#E89E63') +
    rect(26, 30, 779, 661, paper)
  s += clip(
    rect(26, 29, 784, 661, I),
    c(788, 341, 286, '#FFC86D') +
      c(788, 341, 259, '#FFE5A0') +
      op(sakuraTree(119, 650, 2.4, 1, 1, 32), 0.58) +
      cloud(498, 680, 1.3, '#FEBD79', '#F99455') +
      wave(280, 678, 72, '#C77A4A', 5, 4, 3.8)
  )
  s +=
    series(7, (i) => box(32 + i * 127, 30, 10, 662, 1, '#763848', 2.4, I)) +
    series(7, (i) => box(26, 35 + i * 108, 779, 10, 1, '#8E4244', 2.2, I))
  s += rect(762, 0, 76, 720, I) + rect(770, 0, 62, 720, crimson) + rect(778, 0, 6, 720, G) + rect(824, 0, 4, 720, G)
  s += twin(at(p('M0 0H63V98L32 75L0 98Z', G, 4) + pad(31, 35, 23, I, -12), 769, 2), 0)
  s += c(723, 359, 26, I, 5, G) + c(723, 359, 14, '#482842', 3, '#C47E49')
  return s
}
export function lockSeal() {
  return (
    c(107, 107, 100, I, 7, G) +
    c(107, 107, 89, R, 4, I) +
    c(107, 107, 79, 'none', 4, G) +
    pad(107, 110, 66, G, -8, 3, I) +
    spark(162, 48, 13, S, 2)
  )
}
export function burstFan(tint = R) {
  return (
    rect(0, 0, 1680, 720, tint) +
    rays(865, 367, 1300, 1060, 25, mix(tint, G, 0.47), 7, 0.03, 0.19, 2.38) +
    rays(864, 367, 1288, 890, 52, mix(tint, H, 0.72), 96, 0.44, 0.74, 1.4)
  )
}
export function court() {
  let s =
    rect(0, 0, 1680, 720, '#353375') +
    c(829, 325, 387, '#F68D52') +
    c(829, 325, 329, '#FFC263') +
    c(829, 325, 287, '#FFE39D') +
    c(829, 325, 269, '#FFF1C7')
  s += haze(327, 163, 1.51, '#FFB263') + haze(1158, 298, 1.51, '#FFB263')
  s += twin(
    pagoda(283, 632, 1.56, navy, '#22204A', '#E67752', 5) +
      cloud(331, 571, 1.64, '#CE4F58', '#B33D57') +
      cloud(559, 645, 1.1, '#FF8965', '#D84C52'),
    840
  )
  s += p('M0 600Q463 701 840 661T1680 590V720H0Z', navy) + wave(-53, 698, 78, '#524C7B', 13, 3, 4)
  s += at(ornament(), 200, 0)
  return s
}
export function fighterBanner() {
  return (
    p('M17 141L783 4L735 185L3 262Z', I, 6, I) +
    p('M23 148L775 12L725 168L10 247Z', R, 4, S) +
    ln('M27 164L750 35M32 224L716 152', 3, G)
  )
}
function scoreRibbon(fg = R) {
  return p('M154 6H697L595 710H3Z', I, 5) + p('M174 21H681L580 688H22Z', fg, 3, S)
}
export async function makeIntro() {
  if (!show(11)) return
  {
    let ui = ctx(11, 'shoji', 'Ouverture des portes', 'a')
    let s = at(twin(door(), 840), -200, 0) + at(lockSeal(), 533, 253)
    await cut(11, 'shoji-left', 840, 720, door())
    await cut(11, 'shoji-right', 840, 720, mirror(door(), 420))
    await cut(11, 'lock', 214, 214, lockSeal())
    await ui.finish(s, { splitAt: 640 })
  }
  {
    let ui = ctx(11, 'moshi', 'Moshi présente le combat', 'b')
    let s = at(court(), -200, 0) + at(throne('announce'), 332, 16, 0.617)
    s += rot(
      sticker('戦闘開始', 643, 541, 137, S, JP, 745, 10, I, G, -5) +
        stripe('Le combat commence !', 639, 651, 631, 77, R, S, 36, TITLE, 1),
      -3,
      640,
      567
    )
    s += twin(spark(263, 246, 31, G, 4) + petal(248, 397, 21, P, 31) + spark(317, 175, 15, S), 640)
    await cut(11, 'court', 1680, 720, court())
    await headJP(11, '戦闘開始', 'battle_jp', 880, 208)
    await ui.finish(s)
  }
  {
    const d = cats[0],
      ui = ctx(11, 'fighter', 'Présentation de Taiga', 'c')
    let s = paperBG('night') + at(backdropCat(R), -200, 0, 1.072, 0, 1) + at(await fullPose(d), 11, 57, 0.58)
    s +=
      at(fighterBanner(), 538, 331, 0.91) +
      line(d.name, 889, 456, 77, S, 495, 'center', TITLE, { angle: -9, skew: -9, stroke: 3 })
    s +=
      rot(at(calligraphy(d.jp), 654, 181, 0.872), -8, 895, 233) +
      stripe('Milo', 882, 585, 383, 82, G, I, 46, TITLE, -5)
    s +=
      stripe('Joueur 1', 958, 118, 269, 64, R, WHITE, 31, TITLE, -6) +
      spark(1160, 450, 31, H, 4) +
      spark(619, 258, 37, H, 4) +
      spark(1041, 569, 21, S, 3)
    ui.slot('player-color', 0, 0, 669, 720, { color: R })
    ui.slot('fighter', 11, 57, 594, 594)
    ui.slot('name_jp', 654, 181, 523, 174)
    ui.slot('nickname', 690, 544, 383, 82)
    await cut(11, 'fighter-sash', 794, 272, at(fighterBanner(), 3, 2))
    await ui.finish(s, { fighter: d.id })
  }
  {
    let ui = ctx(11, 'arena', 'Lieu du combat et premier joueur', 'd')
    let s =
      vignette(0) +
      at(calligraphy('鳥居', 800, 240, 214), 331, 154, 0.8) +
      stripe('Sanctuaire Torii', 641, 392, 659, 92, I, S, 46, TITLE, -4)
    s +=
      at(portrait(cats[0], 'neutral', 97), 397, 566) +
      stripe('Milo commence !', 701, 618, 405, 69, R, S, 31, TITLE, 0)
    await ui.finish(s, { arena: arenas[0].id, first: 'Milo' })
  }
  {
    let ui = ctx(11, 'hajime', 'Hajime !', 'e')
    await headJP(11, '始め!', 'hajime_jp', 810, 248)
    await cut(11, 'burst', 1680, 720, burstFan(G))
    // Les cinq éléments du cri utilisent le même repère. Les parties transparentes sont rognées.
    const layers = []
    for (const [id, body] of Object.entries(hajimeLayers())) {
      const frame = await render(3360, 1440, at(body, 0, 0, 0.8), { vb: [-200, 0, 1680, 720], crisp: true })
      const [x, y, w, h] = bounds(frame)
      const part = blank(w, h)
      place(part, frame, 0, 0, [x, y, w, h])
      const file = 'ui/screens/intro/hajime-' + (id === 'jp' ? 'lettering' : id) + '.png'
      await saveRaw(file, part)
      const rect = [x / 2 - 200, y / 2, w / 2, h / 2]
      ui.slot(id, ...rect, { file })
      layers.push(id)
    }
    await ui.finish(at(hajime(), 0, 0, 0.8), { layers })
  }
}
export function slashLayer() {
  return (
    p('M0 0H1680V44L0 208ZM1680 720V533L0 669V720Z', I) +
    p('M0 160L1150 59L0 202ZM1680 560L320 654L1680 605Z', G) +
    p('M0 150L1215 17L0 173ZM1680 541L710 616L1680 563Z', S)
  )
}
export function cutin(d) {
  let s = at(burstFan(d.idx === 1 ? '#2586BC' : R) + speed(0.4, S), -200, 0)
  s += at(hissatsu(d), -25, 30, 0.745)
  s += at(slashLayer(), -200, 0)
  s += rot(sticker('必殺技', 186, 94, 83, R, JP, 285, 6, I, WHITE, -8), -8, 186, 94)
  s += rot(
    brush(632, 79, 689, 159, I) +
      sticker(d.ultJP, 953, 148, 104, S, JP, 550, 6, I, G, -6) +
      stripe(d.ultName, 996, 264, 552, 84, I, H, 39, TITLE, -1),
    -9,
    916,
    245
  )
  return s
}
export async function makeHissatsu() {
  if (!show(16) && phase !== 4) return
  for (let d of cats) {
    if ((phase === 4 && d.phase !== 4) || (phase === 1 && d.phase !== 1)) continue
    await headJP(16, d.ultJP, 'title_' + d.ult, 1100, 220)
  }
  if (!show(16)) return
  let ui = ctx(16)
  await cut(16, 'slashes', 1680, 720, slashLayer())
  await headJP(16, '必殺技')
  await cut(16, 'ink', 689, 159, brush(0, 0, 689, 159, I))
  await ui.finish(cutin(cats[0]), { fighter: cats[0].id, angle: -9 })
}
export function crack(p1 = true) {
  let shape = p1
    ? 'M-70 -90H64V0L44 -8L21 6L1 -8L-11 13L-23 4L-44 14H-70Z'
    : 'M-61 20L-45 19L-26 8L-10 19L3 -1L21 11L43 -1L77 17V92H-61Z'
  return clip(p(shape, I), omamori(0, 0, 1, R, 6))
}
export async function makeRing() {
  if (!show(17)) return
  let ui = ctx(17)
  let s = paperBG('night') + at(speed(0.5, '#615475'), -200, 0)
  s +=
    at(
      burst(0, 0, 410, 391, 21, R, 8, I, 763, 0.676) + burst(0, 0, 367, 333, 21, '#FF8A49', 5, S, 763, 0.676),
      363,
      330
    ) + at(portrait(cats[2], 'panic', 489), 117, 58)
  s += rot(
    sticker('場外!', 871, 253, 224, H, JP, 571, 12) + stripe('RING OUT !', 898, 437, 581, 122, R, S, 70, TITLE, 2),
    -9,
    876,
    291
  )
  s += panel(132, 464, 469, 202, 'dark') + line('Yuzu', 364, 507, 34, WHITE, 282, 'center', TITLE)
  s +=
    omamori(218, 591, 0.93, R, 5) +
    omamori(340, 591, 0.93, R, 5) +
    at(crack(), 475, 574, 1.02, 21) +
    at(crack(false), 447, 594, 1, -17) +
    spark(459, 583, 28, H, 4)
  s += line('Un Omamori perdu !', 883, 586, 32, H, 470, 'center', TITLE)
  await headJP(17, '場外!', 'title_jp', 780, 264)
  await cut(
    17,
    'burst',
    465,
    458,
    at(
      burst(0, 0, 222, 215, 21, R, 5, I, 763, 0.676) + burst(0, 0, 202, 186, 21, '#FF8A49', 3, S, 763, 0.676),
      232,
      227
    )
  )
  await cut(17, 'banner', 584, 128, at(brush(0, 0, 581, 122, R), 1, 3))
  for (let i = 0; i < 2; i++) await cut(17, 'omamori_' + (i ? 'bottom' : 'top'), 86, 144, at(crack(!i), 43, 81))
  await ui.finish(s)
}
