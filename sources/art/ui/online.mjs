import {
  I,
  W,
  R,
  G,
  WHITE,
  S,
  H,
  L,
  players,
  max,
  p,
  box,
  c,
  rect,
  at,
  rot,
  twin,
  clip,
  sakura,
  wave,
  label,
  JP,
  TITLE,
  nm,
  floor
} from '../core.mjs'
import { yarn, carp } from '../motifs.mjs'
import { icon } from '../icons.mjs'
import { stamp, panel, scroll, navy, crimson, border, muted } from '../common.mjs'
import { phase, cats, judgments } from '../design.mjs'
import { moshiHead, judgmentSymbol } from '../moshi.mjs'
import { portrait } from '../faces.mjs'
import {
  hanging,
  ornament,
  paperBG,
  cut,
  headJP,
  nine,
  show,
  ctx,
  leftBack,
  stripe,
  tabTitle,
  line,
  centered
} from './ui.mjs'
import { digits, dial } from '../hud.mjs'
import { vignette } from '../arenas.mjs'
export function sign(w = 435, h = 116) {
  let s =
    box(3, 5, w - 6, h - 8, 12, crimson, 4) +
    box(5, 3, w - 10, h - 13, 11, R, 4) +
    box(13, 11, w - 26, h - 28, 8, 'none', 3, H)
  s += twin(sakura(38, h / 2 - 3, 16, '#FFB163', 2, crimson, H, 16), w / 2)
  return s
}
async function room() {
  if (!show(5)) return
  const ui = ctx(5)
  let s =
    paperBG('night') + leftBack(ui) + tabTitle('招待', 'Salons privés', 642, 72, 506, 75) + hanging(1203, 104, 0.82)
  s += scroll(70, 180, 589, 507) + scroll(651, 180, 562, 507)
  s += centered('Créer un salon', 365, 264, 31, I, 431) + line('Partage ton code', 365, 314, 26, muted, 414)
  s += at(sign(), 148, 353) + line('NEKO42', 366, 407, 58, S, 305, 'center', TITLE, { track: 0.04 })
  s +=
    ui.button('share', 'Partager le lien', 148, 482, 435, 71, 'primary', 'share', 24) +
    ui.button('copy', 'Copier', 148, 574, 435, 67, 'secondary', 'copy', 24)
  s += centered('Rejoindre', 936, 264, 31, I, 400)
  s +=
    line('Ton pseudo', 744, 318, 23, muted, 324, 'left') +
    panel(744, 345, 380, 67, 'input-field') +
    line('Yuzu', 768, 374, 27, I, 294, 'left')
  s +=
    line('Code du salon', 744, 446, 23, muted, 332, 'left') +
    panel(744, 471, 380, 69, 'input-field') +
    line('NEKO42', 771, 501, 26, I, 318, 'left', TITLE, { track: 0.06 })
  s +=
    ui.rect('nickname', 744, 345, 380, 67) +
    ui.rect('enter-code', 744, 471, 380, 69) +
    ui.slot('room-code', 148, 353, 435, 116)
  s += ui.button('join', 'Rejoindre', 742, 561, 386, 71, 'primary', 'play', 25)
  await headJP(5, '招待')
  await nine(5, 'code-seal', 310, 116, sign(310), [116, 116, 42, 45])
  await ui.finish(s)
}
function lobbySlot(j, empty = false) {
  const color = empty ? muted : players[j],
    main = empty ? '#4D4461' : W
  return (
    box(3, 9, 355, 142, 17, I, 4) +
    box(3, 3, 355, 140, 17, main, 4) +
    box(8, 8, 345, 130, 12, 'none', 4, color) +
    clip(box(11, 11, 339, 124, 10, I), p('M0 0H120L88 158H0Z', color))
  )
}
function readySeal(txt = 'Prêt !') {
  return rot(
    box(3, 2, 100, 39, 7, crimson, 3, I) +
      box(7, 6, 92, 31, 4, 'none', 1.8, H) +
      (txt ? label(txt, 53, 21, 21, S, TITLE, { max: 75 }) : ''),
    -6,
    53,
    21
  )
}
async function lobby() {
  for (let teams of [false, true]) {
    if (!show(6, teams ? 4 : 3)) continue
    const ui = ctx(6, teams ? 'teams' : '', teams ? 'Salon en équipes de trois' : '')
    let s =
      paperBG('night') +
      leftBack(ui) +
      tabTitle(
        '集合',
        teams ? 'Salon en équipes' : 'Salon',
        teams ? 627 : 563,
        teams ? 49 : 60,
        452,
        teams ? 54 : 62
      )
    s +=
      at(sign(299, 73), 852, 32) +
      line('NEKO42', 1003, 67, 36, S, 189, 'center', TITLE) +
      ui.roundel('share', 'share', 1198, 67, 64)
    let guests = [
      ['Milo', 0, true, true],
      ['Yuzu', 2, true, false],
      ['Nami', 1, true, true],
      ['Haru', 3, true, true],
      ['Luna', 5, true, false],
      null
    ]
    if (teams) {
      guests[5] = ['Ren', 7, true, true]
      for (let i = 0; i < 2; i++) {
        let x = 235 + i * 375
        s += stripe(i ? 'Équipe Koi' : 'Équipe Sakura', x, 150, 277, 49, players[i], S, 21, TITLE, -1.2)
        s += i ? carp(x - 139, 150, 0.3, 2, navy) : icon('sakura', x - 115, 150, 32, S, G)
      }
    }
    for (let [j, entry] of guests.entries()) {
      let x = 55 + (j % 2) * 375,
        y = (teams ? 187 : 159) + 159 * floor(j / 2)
      let d = lobbySlot(j, !entry)
      if (entry) {
        let [name, cat, ok, cam] = entry
        d += at(portrait(cats[cat], 'neutral', 97), 8, 21)
        d += line(name, 125, 34, 25, I, 157, 'left', TITLE) + line(cats[cat].name, 126, 69, 21, muted, 173, 'left')
        d +=
          icon(cam ? 'camera-on' : 'camera-off', 312, 98, 39, I) + (j === 0 ? icon('crown', 311, 41, 43, I, G) : '')
        if (ok) d += at(readySeal(), 122, 82)
        if (!j) ui.rect('change-cat', x + 8, y + 18, 100, 104)
        ui.slot('guest-' + (j + 1), x, y, 361, 154, {
          name,
          cat: cats[cat].id,
          camera: cam,
          ready: ok,
          ...(teams ? { team: j % 2 ? 'koi' : 'sakura' } : {})
        })
      } else {
        d +=
          icon('user', 55, 72, 54, W) +
          line('Place libre', 121, 52, 24, W, 198, 'left', TITLE) +
          icon('link', 309, 100, 39, H) +
          line('Inviter', 122, 98, 20, H, 156, 'left')
        ui.rect('invite', x, y, 361, 154)
      }
      s += at(d, x, y)
    }
    let x = 812
    s += panel(x, 157, 411, 370)
    if (teams) {
      s += ui.button('mode', 'Équipes  3×3', 837, 164, 358, 60, 'secondary', 'team', 23)
      s += ui.button('change-team', 'Changer d’équipe', 139, 34, 275, 60, 'secondary', null, 20)
    } else s += centered('Arène', 1017, 206, 29, I, 328)
    s +=
      box(x + 23, 244, 365, 196, 10, I, 5) +
      clip(box(839, 248, 357, 188, 8, I), at(vignette(teams ? 3 : 0), 837, 239, 0.282))
    s +=
      line(teams ? 'Le Salon de Moshi' : 'Sanctuaire Torii', 1018, 480, 23, I, 347, 'center', TITLE) +
      ui.rect('arena', 834, 239, 369, 267)
    s += ui.button('start', 'Lancer', 816, teams ? 563 : 541, 401, 87, 'primary', 'play', 35)
    if (!teams) {
      s +=
        line('Hôte', 126, 654, 19, S, 92) +
        icon('crown', 74, 655, 35, WHITE, G) +
        line('Milo', 178, 654, 20, H, 103, 'left')
      await headJP(6, '集合')
      await headJP(6, '準備OK!', 'ready_jp', 542, 143)
      await cut(6, 'stamp-ready', 117, 60, at(readySeal(''), 6, 8))
      for (let i = 0; i < 7; i++)
        await cut(6, i === 6 ? 'seat_empty' : 'seat_' + nm(i + 1), 362, 156, lobbySlot(i, i === 6))
      await cut(6, 'arena-window', 372, 205, box(4, 4, 364, 196, 10, 'none', 5))
    }
    await ui.finish(s, { host: 1, phase: teams ? 4 : 3, mode: teams ? '3v3' : 'free' })
  }
}
export function voteCard(chosen = false) {
  return (
    box(2, 7, 358, 407, 17, I, 4) +
    box(2, 2, 358, 404, 17, chosen ? H : W, 4) +
    box(9, 9, 344, 389, 12, 'none', 2.4, chosen ? R : border) +
    clip(box(10, 10, 341, 385, 10, I), wave(0, 387, 43, chosen ? '#ECB45F' : '#EDD9BF', 6, 2, 3))
  )
}
async function vote() {
  if (!show(15)) return
  let ui = ctx(15)
  let s =
    paperBG('night') +
    tabTitle('投票', 'Vote de Moshi', 638, 64, 432, 62) +
    at(dial(), 1137, 39) +
    digits('08', 1179, 78, 40, 'timer', S)
  s += line('Tu es hors jeu. Choisis le prochain Jugement !', 638, 165, 25, S, 822)
  let descriptions = [
    ['Le vent tombe', 'pendant un tour.'],
    ['L’île penche.', 'Tout le monde glisse !'],
    ['Le premier du classement', 'prend 50 % de Furie.']
  ]
  for (let j = 0; j < 3; j++) {
    const item = judgments[j],
      x = 70 + j * 389,
      y = 207
    let body = voteCard(j === 1) + at(judgmentSymbol(item.id), 104, 14, 0.62)
    body +=
      line(item.jp, 181, 203, 53, I, 310, 'center', JP, { stroke: 0.76 }) +
      stripe(item.name, 181, 265, 321, 58, j === 1 ? R : I, S, 22, TITLE, -2)
    body += line(descriptions[j][0], 181, 324, 22, I, 314) + line(descriptions[j][1], 181, 356, 22, I, 311)
    if (j === 1) body += c(320, 44, 21, R, 4) + icon('check', 320, 44, 35, S)
    s += at(body, x, y) + ui.rect(item.id, x, y, 362, 414)
  }
  s += line('Tu peux changer ton vote jusqu’à la fin du compte à rebours.', 637, 662, 21, S, 878)
  await headJP(15, '投票')
  for (let j = 0; j < 2; j++) await nine(15, j ? 'card_active' : 'card_normal', 362, 418, voteCard(!!j), 53)
  await ui.finish(s, { choice: 'neko-punch', remaining: 8 })
}
const issues = [
  [
    'reconnecting',
    'surprised',
    'Connexion perdue',
    'On essaie de te reconnecter au salon…',
    'wifi-off',
    'Retour au menu',
    null
  ],
  ['full', 'bored', 'Salon complet', 'Les six places sont déjà prises.', 'users', 'Autre salon', null],
  [
    'not-found',
    'sleepy',
    'Salon introuvable',
    'Vérifie le code ou demande un nouveau lien.',
    'link',
    'Modifier le code',
    null
  ],
  ['left', 'surprised', 'Joueur parti', 'Yuzu a quitté le salon.', 'user', 'Continuer', null],
  ['error', 'angry', 'Une erreur est survenue', 'Impossible de rejoindre la partie.', 'refresh', 'Réessayer', 'Menu']
]
async function system() {
  if (!show(25)) return
  for (let [key, m, title, hint, ic, primary, extra] of issues) {
    let ui = ctx(25, key, title)
    let s = paperBG('night') + ornament() + panel(261, 178, 758, 440)
    let emblem = at(moshiHead(m), 151, 153, 0.453, -4) + c(246, 205, 44, R, 6) + icon(ic, 246, 205, 59, S)
    s += at(emblem, 489, 48) + centered(title, 640, 355, 37, I, 660) + line(hint, 640, 426, 27, I, 634)
    let first = key === 'reconnecting'
    s += ui.button(
      'primary',
      primary,
      extra ? 346 : 433,
      493,
      extra ? 332 : 414,
      80,
      first ? 'secondary' : 'primary',
      first ? 'home' : ic,
      26
    )
    if (first) s += at(yarn(0, 0, 20, R, H, 3, 22), 341, 425)
    if (extra) s += ui.button('menu', extra, 690, 493, 223, 80, 'secondary', 'home', 25)
    await cut(25, 'moshi_' + key, 314, 265, emblem)
    await ui.finish(s, { state: key })
  }
}
export async function makeOnline() {
  await room()
  await lobby()
  await vote()
  await system()
}
