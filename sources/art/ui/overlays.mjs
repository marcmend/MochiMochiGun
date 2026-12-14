import {
  I,
  W,
  R,
  P,
  G,
  B,
  M,
  C,
  D,
  WHITE,
  S,
  H,
  tx,
  seed,
  p,
  ln,
  box,
  c,
  rect,
  at,
  mirror,
  rot,
  twin,
  clip,
  spark,
  rays,
  sakura,
  petal,
  pad,
  series,
  label,
  TITLE,
  nm,
  round,
  place
} from '../core.mjs'
import { icon } from '../icons.mjs'
import { stamp, slider, toggle, panel, scroll, navy, crimson, edge, border, muted } from '../common.mjs'
import { cats } from '../design.mjs'
import { moshiHead, throne, judgmentPose } from '../moshi.mjs'
import { calligraphy } from '../characters.mjs'
import { sprite } from '../actors.mjs'
import { portrait } from '../faces.mjs'
import { toyIcon, hissatsu } from '../toys.mjs'
import { flowerSky } from '../branding.mjs'
import {
  paperBG,
  cloudBoard,
  cut,
  headJP,
  nine,
  info,
  show,
  ctx,
  leftBack,
  stripe,
  caption,
  tabTitle,
  line,
  centered
} from './ui.mjs'
import { match, gameScene } from './battle.mjs'
import { scrollRod, scrollBody } from '../common.mjs'
import { speed } from '../effects.mjs'
function choicePanel(w = 552, active = false, off = false, ult = false) {
  let tint = off ? '#CEBEAB' : active ? H : ult ? '#FDD3DD' : S
  return (
    box(2, 5, w - 4, 88, 11, I, 3) +
    box(2, 2, w - 4, 88, 11, tint, 3) +
    box(7, 7, w - 14, 78, 8, 'none', 2, off ? muted : active ? R : ult ? '#CB4F84' : border)
  )
}
export async function makeWeapons() {
  if (!show(13)) return
  await headJP(13, '装備')
  for (let [i, t] of ['normal', 'active', 'disabled', 'ultimate'].entries())
    await nine(13, 'weapon_' + t, 236, 96, choicePanel(236, i === 1, i === 2, i === 3), 36)
  for (let ready of [false, true]) {
    let ui = ctx(13, ready ? 'ready' : '', ready ? 'Hissatsu disponible' : 'Panier en cours de partie')
    let s = match(2, false) + rect(-200, 0, 1680, 720, '#17152983') + panel(615, 61, 598, 599, 'dark')
    s += ui.roundel('close', 'close', 1192, 66, 70) + tabTitle('装備', 'Choisis ton arme', 906, 119, 380, 53)
    let items = [
      ['bazooka-pelote', 'Bazooka Pelote', 'Signature  ·  Gros recul'],
      ['lance-daruma', 'Lance-Daruma', 'Roule au sol avant d’exploser'],
      ['mochi-blaster', 'Mochi Blaster', 'Colle le chat pendant un tour'],
      ['bazooka-pelote', 'Gatling Avalanche', ready ? 'Hissatsu  ·  Prêt !' : 'Hissatsu  ·  Sakura à 80 %']
    ]
    for (let [j, [id, title, hint]] of items.entries()) {
      let ult = j === 3,
        off = ult && !ready,
        x = 640,
        y = 203 + j * 109
      let btn = choicePanel(546, j === 0, off, ult) + at(toyIcon(id, ult), 13, 6, 0.51)
      if (!off) ui.rect(ult ? 'hissatsu' : id, x, y, 546, 96)
      if (j === 0) btn += c(507, 45, 21, R, 2) + icon('check', 507, 45, 35, S)
      if (ult) btn += icon(ready ? 'sakura' : 'lock', 506, 45, 47, I)
      btn += line(title, 116, 31, 25, off ? '#574657' : I, 345, 'left', TITLE)
      btn += line(hint, 116, 62, 20, off ? '#574657' : j === 0 ? '#693F49' : muted, 354, 'left')
      s += at(btn, x, y)
    }
    await ui.finish(s, { sakura: ready ? 1 : 0.8 })
  }
}
function gong() {
  let s =
    box(19, 5, 220, 16, 5, crimson, 4) +
    twin(box(36, 20, 11, 205, 4, I) + box(12, 219, 65, 11, 5, G, 3) + ln('M76 22L89 67', 6), 126)
  s +=
    c(126, 127, 95, I, 6) +
    c(126, 122, 93, G, 5) +
    c(126, 122, 81, '#D37639', 4, edge) +
    c(126, 123, 68, H, 4, edge) +
    c(126, 123, 49, G, 3, edge) +
    pad(126, 124, 39, edge, -5)
  s +=
    ln('M65 93Q81 65 111 60', 4, S) +
    spark(191, 61, 17, WHITE, 2) +
    rot(
      box(173, 162, 14, 92, 5, R, 4) + box(158, 147, 44, 37, 8, navy, 4) + box(160, 158, 40, 9, 2, G, 2),
      -38,
      182,
      176
    )
  return s
}
export function sideScroll(x, y, w, h) {
  return at(rot(scroll(0, 0, h, w), 90, 0, 0), x + w, y)
}
export async function makeJudgment() {
  if (!show(14)) return
  await headJP(14, 'モシの裁き', 'judgment_jp', 818, 182)
  await cut(14, 'gong', 272, 272, at(gong(), 5, 10))
  await nine(14, 'scroll-left', 32, 272, at(rot(scrollRod(0, 0, 272), 90), 30, 0), [6, 6, 72, 72])
  await nine(14, 'scroll-right', 32, 272, at(rot(scrollRod(0, 0, 272), 90), 30, 0), [6, 6, 72, 72])
  await nine(14, 'scroll-body', 212, 324, at(rot(scrollBody(0, 0, 324, 212), 90), 212, 0), [0, 0, 48, 48])
  let ui = ctx(14)
  let s = at(cloudBoard('night') + speed(0.42, '#625A85'), -200, 0)
  s +=
    at(gong(), 220, 2, 0.61) +
    tabTitle('モシの裁き', 'Jugement de Moshi', 648, 75, 632, 82) +
    mirror(at(gong(), 220, 2, 0.61), 640)
  s += sideScroll(81, 198, 1122, 435)
  s += at(judgmentPose('neko-punch'), 103, 135, 0.54) + at(calligraphy('猫パンチ', 800, 240, 205), 610, 248, 0.668)
  s += stripe('Neko Punch', 868, 429, 428, 64, R, S, 32, TITLE, -2)
  s += line('Moshi fait pencher l’île.', 876, 505, 28, I, 488) + line('Tout le monde glisse !', 876, 544, 28, I, 488)
  s += spark(605, 360, 24, G, 4) + spark(561, 553, 26, G, 3) + petal(1086, 591, 26, P, 49)
  await ui.finish(s, { judgment: 'neko-punch', anchor: [640, 415], unroll: 'horizontal' })
}
function pauseBase() {
  return gameScene(2, false) + rect(-200, 0, 1680, 720, '#16152F99')
}
export async function makePause() {
  if (!show(19)) return
  await headJP(19, '一時停止')
  await cut(19, 'scrim', 64, 64, rect(0, 0, 64, 64, '#16152F99'), true)
  let ui = ctx(19)
  let s = pauseBase() + scroll(322, 63, 634, 596) + caption('一時停止', 'Pause', 640, 200, 390, 72)
  s += at(moshiHead('bored'), 637, 114, 0.241)
  s +=
    ui.button('resume', 'Reprendre', 428, 313, 424, 79, 'primary', 'play', 30) +
    ui.button('settings', 'Réglages', 428, 411, 424, 77, 'secondary', 'settings', 27) +
    ui.button('quit', 'Quitter', 428, 508, 424, 77, 'secondary', 'home', 27)
  await ui.finish(s)
  ui = ctx(19, 'confirm', 'Confirmer la sortie')
  s = pauseBase() + panel(267, 166, 746, 432) + at(moshiHead('surprised'), 640, 201, 0.4)
  s +=
    centered('Quitter la partie ?', 640, 334, 42, I, 644) +
    line('Tu perdras ta place dans ce combat.', 640, 406, 29, I, 652)
  s +=
    ui.button('cancel', 'Rester', 330, 474, 299, 77, 'primary', 'back', 29) +
    ui.button('leave', 'Quitter', 658, 474, 294, 77, 'secondary', null, 28)
  await ui.finish(s)
}
export async function makeSettings() {
  if (!show(20)) return
  let ui = ctx(20)
  let s = paperBG('night') + leftBack(ui) + scroll(183, 17, 914, 686) + at(moshiHead('happy'), 1056, 99, 0.335, 14)
  s += caption('設定', 'Réglages', 639, 81, 390, 52)
  s += icon('lock', 296, 105, 34, muted) + line('Français', 333, 105, 23, muted, 140, 'left')
  let items = [
    ['music-on', 'Musique', 0.76],
    ['sound-on', 'Effets sonores', 0.93],
    ['vibration', 'Vibrations', true],
    ['camera-on', 'Kawaii Cam', true],
    ['mic-on', 'Voix chipmunk', false],
    ['mic-on', 'Sensibilité du micro', 0.48]
  ]
  for (let [i, [id, t, v]] of items.entries()) {
    let y = 188 + i * 89,
      xx = 291
    if (i) s += ln('M274 ' + (y - 44.5) + 'H987', 1.45, '#D5AC85')
    s += icon(id, xx, y, 40, I) + line(t, 335, y, 25, I, 323, 'left')
    let name = ['music', 'effects', 'vibration', 'camera', 'voice', 'sensitivity'][i]
    if (typeof v === 'number') {
      s += slider(674, y, 211, v) + line(round(v * 100) + ' %', 979, y, 21, crimson, 77, 'right', TITLE)
      ui.rect(name, 655, y - 27, 250, 54)
    } else {
      s += toggle(901, y - 20, v) + line(v ? 'Activé' : 'Désactivé', 866, y, 20, v ? '#2B5B42' : muted, 192, 'right')
      ui.rect(name, 887, y - 28, 102, 56)
    }
  }
  await headJP(20, '設定')
  await cut(20, 'row-separator', 714, 5, ln('M2 2H712', 1.45, '#D5AC85'))
  await ui.finish(s, { locked: ['language'] })
}
export function confetti(n = 89) {
  const rng = seed(240)
  return series(n, (i) => rot(box(-5, -10, 11, 21, 2, [P, R, G, C, S, B][i % 6], 1.3, I), i * 64)).replace(
    /<g transform="rotate\(([^)]+)\)">/g,
    (m, a) => '<g transform="translate(' + tx(rng() * 1680) + ' ' + tx(rng() * 720) + ') rotate(' + a + ')">'
  )
}
function medal(n) {
  let main = [G, '#B2C7E4', '#E5975E', W, W, W][n - 1]
  return at(
    p('M-16 10L-22 33L-7 28L0 39L6 17L18 33L21 23L32 26L15 5Z', R, 3) +
      c(0, 0, 23, main, 3) +
      c(0, 0, 18, 'none', 2, S) +
      label(String(n), 0, 0, 24, I, TITLE),
    29,
    28,
    0.83
  )
}
export async function makeVictory() {
  if (!show(22)) return
  let ui = ctx(22)
  let s = at(flowerSky() + confetti(), -200, 0)
  s += stripe('Victoire !', 343, 71, 458, 90, I, H, 52, TITLE, -4)
  s +=
    c(329, 363, 225, I, 4, S) +
    c(329, 363, 217, H, 3, I) +
    clip(c(329, 363, 216, I), rays(321, 370, 360, 360, 32, G, 12, 0.08, 0.23, 2.1))
  let v = sprite(cats[0], 'victory', 3)
  s +=
    at(v.art, 14, 65, 2.36) +
    at(throne('stamp'), 412, 32, 0.314) +
    rot(box(415, 373, 168, 168, 7, '#FFF5C9ED', 1, S), -14, 499, 457) +
    stamp('勝', 499, 457, 169, D, -14)
  s += stripe('Milo', 306, 595, 399, 91, R, S, 52, TITLE, -3)
  s += panel(696, 101, 505, 429) + caption('結果', 'Classement', 947, 154, 400, 52)
  let q = [
    ['Milo', 3, 2],
    ['Nami', 2, 3],
    ['Yuzu', 1, 5],
    ['Tora', 0, 2]
  ]
  s += line('Éjections', 997, 241, 18, muted, 105) + line('Cris', 1117, 241, 18, muted, 65)
  for (let i = 0; i < 4; i++) {
    let y = 284 + i * 59
    if (i) s += ln('M733 ' + (y - 28) + 'H1160', 1.5, border)
    s +=
      at(medal(i + 1), 732, y - 27, 0.876) +
      at(portrait(cats[[0, 2, 1, 3][i]], i ? 'neutral' : 'happy', 56), 793, y - 28)
    s +=
      line(q[i][0], 863, y, 23, I, 105, 'left') +
      line(q[i][1], 998, y, 25, I, 52, 'center', TITLE) +
      line(q[i][2], 1118, y, 25, I, 52, 'center', TITLE)
  }
  s +=
    ui.button('replay', 'Rejouer', 702, 554, 285, 81, 'primary', 'refresh', 28) +
    ui.button('home', 'Menu', 1002, 554, 192, 81, 'secondary', 'home', 24)
  await headJP(22, '結果')
  await cut(22, 'win', 224, 224, stamp('勝', 112, 112, 222, R, 0))
  await cut(22, 'lose', 308, 146, calligraphy('負け', 308, 146, 117))
  await cut(
    22,
    'medallion',
    461,
    461,
    c(230, 230, 225, I, 4, S) +
      c(230, 230, 217, H, 3, I) +
      clip(c(230, 230, 216, I), rays(222, 237, 360, 360, 32, G, 12, 0.08, 0.23, 2.1))
  )
  for (let i = 1; i <= 6; i++) await cut(22, 'rank_' + nm(i), 62, 65, medal(i))
  await ui.finish(s)
}
export async function makeOverlays() {
  await makeWeapons()
  await makeJudgment()
  await makePause()
  await makeSettings()
  await makeVictory()
}
