import {
  I,
  R,
  P,
  G,
  B,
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
  rot,
  twin,
  clip,
  spark,
  sakura,
  petal,
  pad,
  wave,
  JP,
  TITLE,
  sticker
} from '../core.mjs'
import { yarn, lantern } from '../motifs.mjs'
import { brush, panel, scroll, navy } from '../common.mjs'
import { cloud } from '../scenery.mjs'
import { phase } from '../design.mjs'
import { moshiHead, throne, rollM } from '../moshi.mjs'
import { calligraphy } from '../characters.mjs'
import { portrait } from '../faces.mjs'
import { marque, flowerSky, petals } from '../branding.mjs'
import { hanging, ornament, paperBG, cloudBoard, cut, headJP, show, ctx, stripe, caption, line } from './ui.mjs'
export function phone(size = 1, angle = 0, txt = false) {
  let device =
    box(-72, -127, 144, 254, 21, I, 7, S) +
    box(-60, -111, 120, 222, 10, B, 3, G) +
    ln('M-16 -119H16', 4, WHITE) +
    c(0, 120, 4, G)
  if (!txt) device += at(moshiHead('happy'), 0, 7, 0.21)
  else device += pad(0, 0, 45, H)
  return at(device, 0, 0, size, angle)
}
function qr() {
  let s = box(0, 5, 456, 456, 28, I, 7) + box(0, 0, 456, 451, 28, navy, 7) + box(10, 9, 436, 431, 21, navy, 3, G)
  return s + rect(28, 26, 400, 400, WHITE)
}
function arch() {
  return (
    ln('M0 0Q35 -180 211 -176', 23, I) + ln('M0 0Q35 -180 211 -176', 12, G) + p('M183 -205L242 -177L187 -141Z', G, 7)
  )
}
export async function makeEntry() {
  if (show(1)) {
    let ui = ctx(1)
    let s = at(cloudBoard('night'), -300, 0, 1.5) + at(ornament(), 0, 0, 1.5)
    s += at(marque(true), 677, 23, 0.554) + at(throne('closed'), 35, 305, 0.665)
    s += at(qr(), 732, 314) + ui.slot('qr', 760, 340, 400, 400, { fit: 'contain', fill: WHITE })
    s += at(phone(1.47, 12), 1496, 530) + at(arch(), 1395, 376, 0.645, -139)
    s += spark(1376, 315, 30, G, 5) + spark(1664, 515, 47, S, 5) + spark(1617, 750, 28, H, 4)
    s += stripe('Ce jeu se joue sur téléphone, nyaa~', 960, 907, 1430, 136, R, S, 58, TITLE, -1.5)
    await cut(1, 'qr-frame', 466, 476, at(qr(), 5, 5), true)
    await cut(1, 'phone', 168, 270, at(phone(), 84, 135))
    await cut(1, 'arrow', 268, 224, at(arch(), 13, 211))
    await ui.finish(s)
  }
  if (show(2)) {
    let ui = ctx(2)
    let bg =
      rect(0, 0, 720, 1280, B) +
      c(360, 480, 382, '#424B9D') +
      c(360, 480, 310, 'none', 4, '#5861AA') +
      wave(-61, 1187, 81, '#49549D', 6, 3, 4) +
      cloud(96, 126, 0.81, '#4B57B0', null) +
      cloud(602, 673, 1, '#4B57B0', null)
    let s = bg + hanging(79, 106, 1.08) + hanging(627, 86, 0.88) + at(rollM(1), 122, 89, 0.94)
    s += at(phone(0.94, -13), 207, 720) + at(phone(0.94, 90, true), 494, 770) + at(arch(), 293, 628, 0.89, 18)
    s +=
      sticker('横向きにしてね', 360, 976, 84, S, JP, 580, 6, I, G) +
      stripe('Tourne ton téléphone', 360, 1102, 628, 118, R, S, 43, TITLE, -2)
    s += spark(119, 425, 30, G, 4) + spark(571, 273, 36, H, 4) + spark(597, 620, 19, S, 4)
    await cut(2, 'bg-portrait', 720, 1280, bg, true)
    await cut(
      2,
      'turn-phone',
      610,
      416,
      at(phone(0.94, -13), 132, 232) + at(phone(0.94, 90, true), 419, 282) + at(arch(), 218, 140, 0.89, 18)
    )
    await cut(2, 'title_jp', 714, 184, calligraphy('横向きにしてね', 714, 184, 126), true)
    await ui.finish(s)
  }
  if (show(3)) {
    let ui = ctx(3)
    let title = 'タッチしてスタート',
      paint = flowerSky(),
      floating = petals()
    let s = at(paint + floating, -200, 0)
    s += at(marque(true), 32, 112, 0.682) + at(throne('hero'), 637, 41, 0.633)
    let ct = brush(0, 0, 558, 134, I) + twin(spark(40, 64, 16, G), 279)
    s += rot(
      at(ct, 92, 481) +
        line(title, 373, 522, 43, S, 447, 'center', JP, { stroke: 0.87, line: S }) +
        line('Touche pour commencer', 372, 573, 25, H, 385, 'center', TITLE),
      -2,
      373,
      543
    )
    s +=
      ui.rect('start', 92, 481, 558, 134) +
      ui.slot('mascot', 637, 41, 633, 633) +
      ui.slot('brand', 32, 112, 698.36, 349.18)
    s +=
      petal(680, 384, 13, P, 62) +
      petal(1095, 618, 22, S, 33) +
      petal(524, 48, 13, S, 63) +
      spark(274, 117, 18, S) +
      spark(67, 451, 19, G, 2)
    await cut(3, 'bg-sakura', 1680, 720, paint, false, { source: 'ui/title-sakura' })
    await cut(3, 'start-ink', 558, 134, ct)
    await headJP(3, title, 'start_jp', 1032, 156)
    await ui.finish(s, {
      particles: { texture: 'sakura-petals', area: [-200, 0, 1680, 720], count: 26, speed: [18, 54], direction: 122 }
    })
  }
  for (let full of [false, true]) {
    if (!show(4, full ? 4 : 1)) continue
    let ui = ctx(4, full ? 'full' : '', full ? 'Menu avec personnalisation' : '')
    let s = paperBG('night') + hanging(84, 101, 0.85) + hanging(553, 61, 0.64, '桜', P) + hanging(1220, 112, 0.95)
    s += at(marque(true), 120, 27, 0.403) + at(throne('idle'), 82, 210, 0.476)
    s += scroll(615, 20, 556, 680) + caption('道場', 'Menu principal', 894, 79, 431, 45)
    let actions = [
      ['play-local', 'Jouer en local', 'play'],
      ['create', 'Créer un salon', 'users'],
      ['join', 'Rejoindre', 'link'],
      ['skins', 'Personnaliser', full ? 'sakura' : 'lock'],
      ['settings', 'Réglages', 'settings'],
      ['help', 'Comment jouer', 'help']
    ]
    for (let [i, [id, t, ico]] of actions.entries())
      s += ui.button(id, t, 682, 140 + i * 89, 422, 72, i ? 'secondary' : 'primary', ico, 25, !full && i === 3)
    s += ui.slot('moshi-idle', 82, 210, 476, 476)
    s += spark(517, 226, 19, H) + spark(121, 389, 12, S) + petal(597, 401, 13, P, -23)
    if (!full) {
      await headJP(4, '道場')
      await cut(4, 'lantern', 100, 158, lantern(50, 66, 0.89, R, 5, '猫'))
    }
    await ui.finish(s, { locked: full ? [] : ['skins'], phase: full ? 4 : 1 })
  }
  if (show(10)) {
    let ui = ctx(10),
      tip = 'Le vent fait dévier les tirs.',
      more = 'Regarde la carpe avant de viser.'
    let s = paperBG('night') + ornament() + at(throne('sleep'), 138, 119, 0.475)
    s += panel(570, 145, 603, 256, 'dialog-bubble') + stripe('Astuce de Moshi', 870, 213, 343, 60, R, S, 24)
    s += line(tip, 870, 285, 30, I, 510) + line(more, 870, 330, 30, I, 529)
    s += line('Chargement', 865, 500, 40, S, 364, 'center', TITLE)
    let rail = ln('M17 28H866', 19, I) + ln('M17 28H866', 11, '#7673A1') + twin(c(12, 28, 9, G, 4), 442)
    let cord = ln('M18 29H861', 10, R) + ln('M18 26H861', 3, '#FF9882')
    s +=
      at(rail + clip(rect(0, 0, 638, 56, I), cord) + yarn(635, 25, 40, '#F35268', '#FFC797', 4, 21), 184, 590) +
      line('74 %', 1141, 619, 30, H, 132, 'center', TITLE)
    s += ui.slot('progress', 184, 590, 884, 56, { ratio: 0.74 }) + ui.slot('tip', 598, 265, 544, 95)
    await cut(10, 'track', 884, 56, rail)
    await cut(10, 'thread', 884, 56, cord)
    await cut(10, 'yarn', 104, 104, yarn(52, 52, 40, '#F35268', '#FFC797', 4, 21))
    await ui.finish(s)
  }
}
