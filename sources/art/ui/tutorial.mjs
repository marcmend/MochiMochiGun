import {
  I,
  W,
  R,
  P,
  G,
  M,
  WHITE,
  S,
  H,
  p,
  ln,
  box,
  c,
  rect,
  at,
  clip,
  spark,
  rays,
  burst,
  sakura,
  petal,
  wave,
  series,
  TITLE,
  nm,
  shape
} from '../core.mjs'
import { omamori } from '../motifs.mjs'
import { icon } from '../icons.mjs'
import { scroll, navy, crimson } from '../common.mjs'
import { cloud } from '../scenery.mjs'
import { cats } from '../design.mjs'
import { judgmentSymbol, judgmentPose } from '../moshi.mjs'
import { sprite } from '../actors.mjs'
import { hanging, paperBG, cut, headJP, show, ctx, leftBack, stripe, tabTitle, line } from './ui.mjs'
import { digits, heat, fishWind, windArrow, powerArc, reticle, targetDot, backRubber, aimArrow } from '../hud.mjs'
import { onGround } from './battle.mjs'
import { fxArt } from '../effects.mjs'

const pages = [
  [
    'aim',
    'Le lance-pierre',
    ['Pose le doigt sur ton chat.', 'Glisse en arrière pour viser,', 'puis relâche pour tirer.'],
    'Plus tu tires loin, plus le tir est puissant.',
    'move-left'
  ],
  [
    'furie',
    'La Furie',
    ['Chaque coup reçu fait monter', 'ta Furie, jusqu’à 300 %.', 'Plus elle monte, plus tu voles loin.'],
    'Vise le chat qui a le plus de Furie.',
    'furie'
  ],
  [
    'omamori',
    'Les Omamori',
    ['Tu as trois porte-bonheur.', 'Tu en perds un à chaque éjection.', 'Ta Furie retombe alors à 0 %.'],
    'Le dernier chat avec un Omamori gagne.',
    'omamori'
  ],
  [
    'wind',
    'Le vent',
    ['La carpe indique le sens du vent.', 'Plus elle se tend, plus le vent', 'dévie les tirs.'],
    'Le vent change à chaque tour.',
    'wind'
  ],
  [
    'judgment',
    'Les Jugements',
    ['Tous les trois tours de table,', 'Moshi change les règles.', 'Pendant sa sieste, le vent tombe.'],
    'Si tu es éliminé, vote pour le prochain.',
    'crown'
  ]
]
const hue = ['#F9B25C', '#F68A68', '#F79BB8', '#6DC7DD', '#9B9BEB']
function finger() {
  let hand = p(
    'M-28 92Q-48 59 -39 46Q-34 40 -24 45L-11 60V2Q-10 -13 1 -12Q12 -12 12 2V32Q22 21 32 37Q48 31 52 46Q69 44 69 62L69 81Q69 96 53 119L-9 114Z',
    '#FFA681',
    5
  )
  hand +=
    p(
      'M-30 76Q-41 56 -34 51Q-27 53 -11 73L-6 69L-6 1Q-6 -9 1 -8Q7 -7 7 3V50L13 49Q13 24 28 40L28 55L34 56L35 40Q48 38 48 52L48 62L54 61V51Q64 50 64 66V77L44 106H-10Z',
      '#FFDCB4'
    ) +
    ln('M12 32V48M32 36V55M52 45V62', 4) +
    box(-18, 105, 82, 38, 7, R, 5) +
    ln('M-7 116H50', 4, G)
  return hand
}
function vignette(j) {
  const shape = p('M19 11L472 6L459 330L5 337Z', I)
  let bg = rect(0, 0, 480, 345, hue[j]) + rays(221, 177, 500, 425, 24, '#FFF1C04F', 22, 0.18, 0.79, 1.67)
  let s = ''
  if (j === 0) {
    s += cloud(76, 84, 0.82, '#FFF3C7', '#FFDA95') + c(235, 152, 89, '#FFDC76')
    s +=
      p('M117 246H271L304 265L268 368H-2L23 304Z', '#88506A', 6) +
      p('M114 246L270 246L301 265L273 279L250 267L211 276L153 264L114 271L79 269Z', M, 5)
    s += at(backRubber(168), 67, 262, 0.923, -34) + at(reticle(), 35, 218)
    s +=
      at(powerArc(0, true) + powerArc(0.69), 207, 85, 1.1) +
      series(6, (i) => at(targetDot(), 285 + 32 * i, 106 - 31 * i + 3.99 * i * i, 1.35 - i * 0.11))
    s += onGround(0, 200, 246, 1.612, false, 'aim', 0, -43) + at(aimArrow(), 249, 124, 0.98, -44)
    s += at(aimArrow(), 122, 206, 0.84, 145) + at(finger(), 76, 251, 0.93, -17)
    s += spark(103, 64, 16, WHITE, 3) + spark(364, 241, 16, H, 3)
  } else if (j === 1) {
    s += at(fxArt('dust-puff', 3, 6), 95, 231, 0.612) + onGround(3, 120, 268, 1.623, true, 'hit', 1, 0, false)
    s += digits('20%', 116, 74, 46, 'furie', heat(20))
    s += at(windArrow(H), 189, 167, 1.139)
    s +=
      burst(351, 161, 151, 134, 11, G, 4) +
      at(fxArt('furie-aura-3', 2, 6), 352, 169, 1.173) +
      at(sprite(cats[3], 'knockback', 1).art, 272, 73, 0.689)
    s += digits('250%', 346, 286, 49, 'furie', heat(250))
  } else if (j === 2) {
    s += wave(-20, 283, 43, '#FDD3C6', 7, 4, 3.8) + burst(365, 168, 103, 116, 14, H, 4)
    for (let i = 0; i < 3; i++) s += omamori(101 + i * 131, 180, 1.647, i === 2 ? '#8C6681' : R, 4, i === 2)
    s +=
      spark(87, 58, 27, S, 4) + spark(50, 119, 15, H, 3) + spark(273, 260, 21, H, 4) + spark(165, 76, 15, WHITE, 3)
    s += ln('M313 71L292 40M398 77L428 49M422 213L449 223', 5.5)
  } else if (j === 3) {
    s += cloud(96, 271, 1, '#FFFFFF', '#B9E6EE') + cloud(335, 255, 0.82, '#E6FBFF', '#A6E5EA')
    s += at(fishWind(2), 65, 52, 2.921) + at(windArrow(H), 153, 229, 3.29)
    s += ln('M259 46H416Q452 46 431 26M322 60H444M254 196H407Q454 196 431 166M341 214H436', 5, WHITE)
    s += at(petal(0, 0, 17, P, 32), 398, 264) + at(petal(0, 0, 15, S, 66), 104, 65)
  } else {
    s += series(7, (i) => spark(73 + 51 * i, 26 + ((i * 127) % 251), 10 + (i % 3) * 6, S, 2))
    s +=
      at(judgmentPose('sieste'), 83, 15, 0.319) +
      at(judgmentSymbol('vexe'), 10, 142, 0.58, -15) +
      at(judgmentSymbol('neko-punch'), 339, 125, 0.595, 8)
  }
  return at(shape, 2, 4) + clip(shape, bg + s) + p('M19 11L472 6L459 330L5 337Z', 'none', 5)
}
function progress(j) {
  return (
    ln('M24 27H232', 4, W) +
    series(5, (i) =>
      i === j ? sakura(24 + i * 52, 27, 22, P, 2.85, I, G, -9) : c(24 + i * 52, 27, 11, i < j ? G : S, 3.5, I)
    )
  )
}
export async function makeTutorial() {
  if (!show(24)) return
  await headJP(24, '遊び方')
  for (let [j, [key, title, lines, tip, ico]] of pages.entries()) {
    const page = nm(j + 1),
      ui = ctx(24, page + '-' + key, 'Comment jouer · ' + title)
    let s =
      paperBG('night') +
      leftBack(ui) +
      tabTitle('遊び方', 'Comment jouer', 640, 57, 457, 66) +
      hanging(1190, 95, 0.875)
    s += scroll(60, 144, 1160, 455)
    const fig = vignette(j)
    s += at(fig, 118, 195)
    s += stripe(title, 882, 241, 484, 67, navy, S, 34, TITLE, -2.36)
    s += series(3, (i) => line(lines[i], 887, 323 + i * 49, 28, I, 487))
    s += ln('M656 463Q924 451 1124 459', 3.3, '#DAA074') + icon(ico, 675, 501, 43, crimson, G)
    s += line(tip, 919, 502, 23, crimson, 428)
    s +=
      at(progress(j), 512, 619) +
      ui.button(
        'next',
        j === 4 ? 'Terminer' : 'Suivant',
        924,
        610,
        285,
        75,
        'primary',
        j === 4 ? 'check' : 'move-right',
        26
      )
    if (j > 0) s += ui.button('previous', 'Précédent', 71, 610, 275, 75, 'secondary', 'back', 23)
    else s += stripe('1 / 5', 195, 648, 160, 52, navy, H, 26, TITLE, -3)
    ui.slot('figure', 118, 195, 480, 345)
    ui.slot('pagination', 512, 619, 256, 54)
    await cut(24, 'figure_' + page, 480, 345, fig)
    await cut(24, 'progress_' + page, 256, 54, progress(j))
    await ui.finish(s, { page: j + 1, pages: 5, title, lines, tip, icon: ico, figure: 'figure_' + page + '.png' })
  }
}
