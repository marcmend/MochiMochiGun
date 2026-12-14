import {
  I,
  R,
  P,
  G,
  M,
  D,
  WHITE,
  S,
  H,
  max,
  seed,
  p,
  c,
  rect,
  at,
  rot,
  clip,
  within,
  spark,
  rays,
  sakura,
  petal,
  pad,
  wave,
  series,
  label,
  TITLE,
  save,
  write,
  svg
} from './core.mjs'
import { moshiHead, fan, throne, bigPaw } from './moshi.mjs'
import { brush } from './common.mjs'
import { haze, cloud } from './scenery.mjs'
// Logotype. Unité de dessin 1024 x 512. La version d'appel libère la place du personnage.
export function mast(txt, x, y, h, w, col, sw, accent, shine) {
  const style = { skew: -9, max: w }
  let chars = (dy, fill, width = 0, line = I) =>
    label(txt, x, y + dy, h, fill, TITLE, { ...style, stroke: width, line })
  return (
    chars(10, I, sw * 1.6, S) +
    chars(0, I, sw * 1.5, S) +
    chars(10, I, sw) +
    chars(0, I, sw) +
    chars(0, col) +
    clip(rect(x - w, y + 6, w * 2, h), chars(0, accent)) +
    clip(rect(x - w, y - h * 0.41, w * 2, h * 0.103), chars(0, shine))
  )
}
export function marque(simple = false, hero = false) {
  let s = ''
  let back =
    'M101 148L18 76L263 109L272 20L379 98L542 51L649 88L749 20L764 94L951 46L914 147L993 246L807 226L869 353L739 344L517 472L304 380L107 414L193 288L33 266Z'
  s +=
    p(back, I, 21, S) +
    p(back, R, 10) +
    within(
      back,
      p('M-20 142L1152 276L910 402L140 477Z', D) + rays(509, 233, 699, 440, 18, '#FF763B', 82, 0.15, 0.4, 1.9)
    )
  let top =
    mast('MOSHI', 296, 145, 144, 405, WHITE, 11, '#FFDEAB', WHITE) +
    mast('MOSHI', 744, 145, 144, 405, WHITE, 11, '#FFDEAB', WHITE)
  let lower = mast('GUN', simple ? 510 : 466, 303, 221, simple ? 617 : 510, H, 13, '#FF952C', '#FFFCE7')
  if (!simple) {
    s += at(fan(), 131, 343, 0.635, -22) + top
    s += at(moshiHead('hero'), 826, 285, 0.457, 5) + at(bigPaw(), 904, 347, 0.6, 28)
  } else
    s += top + rot(pad(146, 270, 49, G, 0, 6, I), -28, 146, 270) + rot(pad(885, 269, 51, G, 0, 6, I), 28, 885, 269)
  s += lower
  if (!hero)
    s +=
      p('M237 391L800 381L771 462L204 462Z', I, 10, S) +
      p('M237 391L800 381L771 462L204 462Z', I, 6, I) +
      label('モシモシ・ガン', 501, 422, 56, S, TITLE, { skew: -9, max: 489 })
  s +=
    spark(221, 220, 35, WHITE, 5) + spark(113, 64, 28, H, 4) + spark(970, 215, 34, G, 6) + spark(46, 234, 24, H, 4)
  if (!simple) s += spark(733, 356, 23, WHITE, 4)
  return at(rot(s, -3, 512, 256), 21, 12, 0.958)
}
export function appIcon(mask = false, tiny = false) {
  let bg = rect(0, 0, 512, 512, R) + c(256, 256, 186, '#FF6439')
  if (!tiny)
    bg +=
      rays(256, 261, 405, 410, 16, '#FF7950', 74, 0.27, 0.54, 1.95) + spark(83, 126, 37, S) + spark(423, 414, 32, H)
  let head = at(moshiHead('hero', !tiny), 256, tiny ? 255 : mask ? 286 : 302, tiny ? 0.918 : mask ? 0.67 : 0.903, -4)
  return bg + head
}
export function petals(n = 26) {
  let rand = seed(7604)
  return series(n, (i) =>
    petal(rand() * 1680, rand() * 755, 6 + rand() * 12, i % 5 === 1 ? '#FFB8C0' : i % 3 === 0 ? P : S, rand() * 180)
  )
}
// Fond plein cadre, centre 1280 entre 200 et 1480. Vent et pétales sur une piste indépendante.
export function flowerSky() {
  const red = '#E5343D',
    hot = '#FA5B48',
    ink = '#842441'
  let s =
    rect(0, 0, 1680, 720, red) +
    c(1110, 286, 427, hot) +
    rays(1126, 311, 1500, 1240, 31, '#FF704A', 18, 0.06, 0.36, 2.52)
  s += c(1130, 304, 279, '#FFD05F') + c(1130, 304, 253, '#FFE79D') + c(1130, 304, 235, '#FFF1C4')
  s += haze(1323, 113, 1, '#FF9457') + haze(888, 407, 1, '#FFBD61') + haze(250, 229, 0.74, '#FF895B')
  s += p('M0 462L442 553L609 515L849 619L1208 511L1501 474L1680 375V728H0Z', '#BA2341')
  s +=
    cloud(267, 622, 1.47, '#CF2D43', null) +
    cloud(1403, 545, 1.1, '#CF2D43', null) +
    wave(-31, 696, 73, '#ED513F', 13, 3, 4)
  s +=
    at(sakura(0, 0, 162, '#FF9179', 0, '#E34246', G, 26), 175, 77) +
    sakura(332, -14, 87, '#FF9D8F', 0, '#D94748', G, -10) +
    sakura(1530, 550, 184, '#FF847B', 0, ink, G, -11) +
    sakura(1418, 717, 92, '#FF997F', 0, ink, G, 31)
  s += sakura(1387, -19, 114, '#FFBB96', 0, red, G) + sakura(106, 424, 69, '#FF956E', 0, red, G)
  return s
}
export function invite() {
  return (
    at(flowerSky(), -179, -32, 0.966) +
    at(throne('hero'), 618, 24, 0.57) +
    at(marque(true), 22, 71, 0.64) +
    rot(
      brush(59, 427, 581, 108, I) + label('Rejoins ma partie !', 347, 480, 49, WHITE, TITLE, { max: 489, skew: -8 }),
      -3,
      350,
      482
    ) +
    spark(78, 474, 23, G, 3) +
    spark(628, 460, 29, H, 3) +
    petal(582, 84, 21, S, 41) +
    petal(93, 599, 28, P, -36)
  )
}
export function splash() {
  let s =
    rect(0, 0, 1280, 720, I) +
    c(640, 354, 293, '#33314E') +
    c(640, 354, 252, '#474263') +
    c(640, 354, 215, R) +
    c(640, 354, 202, 'none', 3, G)
  s +=
    haze(337, 247, 0.8, '#444364') +
    haze(946, 470, 0.88, '#444364') +
    at(marque(), 243, 157, 0.78) +
    spark(978, 493, 23, H) +
    spark(308, 178, 15, S) +
    pad(640, 641, 18, G)
  return s
}
export async function makeBrand() {
  let root = 'branding/'
  for (let [name, w, h, body, vb, crisp] of [
    ['logo', 2048, 1024, marque(), [0, 0, 1024, 512], true],
    ['logo_small', 1024, 512, marque(true), [0, 0, 1024, 512], true],
    ['og-image', 1200, 630, invite(), [0, 0, 1200, 630], false],
    ['splash', 2560, 1440, splash(), [0, 0, 1280, 720], true]
  ])
    await save(root + name, w, h, body, { source: root + name, vb, crisp })
  for (let [file, size, mask, tiny] of [
    ['icon-512', 512],
    ['icon-192', 192],
    ['icon-maskable-512', 512, true],
    ['apple-touch-icon', 180],
    ['favicon-32', 32, false, true]
  ]) {
    await save(root + file, size, size, appIcon(mask, tiny), { vb: [0, 0, 512, 512], crisp: size >= 512 })
  }
  write(root + 'favicon.svg', svg(512, 512, appIcon(false, true)))
}
