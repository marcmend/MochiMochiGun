import path from 'node:path'
import sharp from 'sharp'
import {
  I,
  G,
  H,
  W,
  P,
  R,
  S,
  B,
  WHITE,
  JP,
  TITLE,
  BODY,
  REG,
  SRC,
  CACHE,
  read,
  write,
  at,
  rect,
  box,
  ln,
  wave,
  label,
  embedded,
  save,
  sheet,
  preview
} from '../art/core.mjs'
import { arenas, cats } from '../art/design.mjs'
import { digits, playerCard } from '../art/hud.mjs'
import { icon } from '../art/icons.mjs'
const folder = path.join(SRC, 'previews')
const to = (name) => path.join(folder, name + '.png')
const full = (name) => path.join(SRC, 'gallery', 'wide', name + '.png')
const mock = (name) => 'mockups/' + name + '.png'
const r = async (image, w, h, name) =>
  write(
    to(name),
    await sharp(read(image)).resize({ width: w, height: h, fit: 'cover', position: 'centre' }).png().toBuffer()
  )
await r(mock('12-hud'), 667, 375, 'hud-667')
await r(full('12-hud-full'), 812, 375, 'hud-812')
await r(full('12-hud'), 844, 390, 'hud-844')
await r(full('12-hud-move'), 844, 390, 'hud-move-844')
await r(full('12-hud-melee'), 844, 390, 'hud-melee-844')
await r(full('12-hud-four'), 1680, 720, 'hud-21-9')
await sheet(
  arenas.map((a) => path.join(CACHE, a.id + '-3d.png')),
  to('arenes-3d'),
  2,
  1016,
  440,
  I,
  7
)
await sheet(
  [
    '01-desktop',
    '02-rotate',
    '03-title',
    '04-menu',
    '08-pass-play',
    '09-arena',
    '10-loading',
    '11e-intro-hajime',
    '12-hud',
    '13-weapons',
    '14-judgment',
    '16-hissatsu',
    '17-ring-out',
    '19-pause',
    '20-settings',
    '22-victory'
  ].map(mock),
  to('phase-1'),
  4,
  566,
  325,
  I,
  8
)
await sheet(
  [
    '03-title',
    '07-selection',
    '04-menu-dress',
    '09-arena-full',
    '11d-intro-arena',
    '12-hud',
    '16-hissatsu',
    '14-judgment',
    '18-kawaii-cam',
    '23-best-of'
  ].map(mock),
  to('interface'),
  2,
  740,
  421,
  I,
  6
)
async function guide() {
  const left = (t, x, y, size, fill = I, max = 500, font = TITLE) =>
    label(t, x, y, size, fill, font, { align: 'left', max })
  let s = rect(0, 0, 1580, 1074, W) + rect(0, 0, 1580, 144, I)
  s += embedded('branding/logo_small.png', 41, 9, 258, 129)
  s += left('Couleurs et typographie', 339, 59, 46, S, 856) + left('Moshi Moshi Gun', 342, 108, 25, G, 460, BODY)
  s += embedded('moshi/2d/moshi_chibi.png', 1388, 7, 128)
  let colors = [
    ['Encre', I],
    ['Washi', W],
    ['Vermillon', R],
    ['Sakura', P],
    ['Or', G],
    ['Indigo', B],
    ['Matcha', '#7FB069'],
    ['Néon', '#3EE6FF'],
    ['Furie · 0', '#FF5A1F'],
    ['Furie · 300', '#C1121F']
  ]
  for (let [i, [name, v]] of colors.entries()) {
    let x = 47 + 149 * i,
      y = 185
    s +=
      box(x, y, 139, 92, 10, v, 3, I) +
      left(name, x + 1, y + 117, 20, I, 137) +
      left(v, x + 1, y + 150, 18, I, 129, BODY)
  }
  s += ln('M47 371H1534', 3, I)
  let samples = [
    ['Dela Gothic One', 'Neko Senshi', TITLE, 45],
    ['Yuji Syuku', '戦闘開始', JP, 60],
    ['M PLUS Rounded 1c', 'Touche pour commencer', BODY, 29],
    ['M PLUS Rounded 1c', 'Tout reste sur ton téléphone', REG, 26]
  ]
  for (let [i, [family, txt, font, size]] of samples.entries()) {
    let y = 414 + i * 103
    s +=
      left(family + (i === 2 ? ' · 700' : i === 3 ? ' · 400' : ''), 53, y, 19, B, 578, BODY) +
      left(txt, 52, y + 47, size, I, 602, font)
  }
  s += box(49, 825, 571, 182, 17, I) + left('Furie', 78, 863, 20, H, 108) + left('Minuteur', 395, 863, 20, H, 160)
  s += digits('+125%', 211, 944, 72, 'furie', WHITE) + digits('30', 462, 944, 82, 'timer', WHITE)
  s += ln('M670 407V1011', 2, I) + left('Couleurs des joueurs', 726, 420, 30, I, 716)
  const palette = ['#E63A2E', '#2F80ED', '#27AE60', '#F2C14E', '#9B51E0', '#FF8FB1']
  for (let [i, v] of palette.entries()) {
    let x = 728 + 269 * (i % 3),
      y = 461 + 119 * Math.floor(i / 3)
    s += at(
      playerCard(0, 0, i, [57, 198, 92, 100, 216, 300][i], 3, (0.44 + i * 0.12) % 1, i === 1, cats[i].name),
      x,
      y,
      1.08
    )
    s += left(v, x + 6, y + 93, 16, I, 191, BODY)
  }
  s += left('Icônes et commandes', 726, 758, 30, I, 651)
  for (let [n, id] of [
    'home',
    'settings',
    'share',
    'play',
    'mic-on',
    'camera-on',
    'omamori',
    'sakura',
    'furie',
    'ki'
  ].entries()) {
    s += icon(id, 763 + 80 * n, 831, 58, I)
  }
  for (let [i, f] of [
    'btn-move_normal',
    'btn-aim_normal',
    'jump_normal',
    'btn-weapon_normal',
    'btn-melee-maine-coon_normal',
    'hissatsu_5'
  ].entries()) {
    s += embedded(i === 3 ? 'ui/icons/gun_bazooka-pelote.png' : 'ui/hud/' + f + '.png', 729 + 132 * i, 904, 102)
  }
  s += rect(0, 1045, 1580, 29, I) + wave(0, 1078, 28, '#6A4D67', 30, 1, 2.4)
  await save(path.join(folder, 'identite'), 2370, 1611, s, { vb: [0, 0, 1580, 1074], crisp: false })
  await preview(to('identite'), 940, 'styleproof')
}
await guide()
