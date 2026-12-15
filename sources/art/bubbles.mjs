import {
  I,
  R,
  P,
  G,
  M,
  WHITE,
  S,
  H,
  L,
  sin,
  cos,
  PI,
  rad,
  tx,
  seed,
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
  rays,
  burst,
  sakura,
  playerColors,
  pad,
  series,
  save,
  json,
  round
} from './core.mjs'
import { slice } from './common.mjs'
import { moshiHead } from './moshi.mjs'
import { stickerPerson, landmarks, recipes } from './people.mjs'
import { pine } from './scenery.mjs'
const hole = 249
export const bursts = {
  rose: ['#FF75A5', '#FFADBE'],
  or: ['#FFB135', '#FFE26F'],
  rouge: ['#D82A3E', '#FF6448'],
  bleu: ['#3955BD', '#38B2E4'],
  orange: [playerColors.orange, '#FFBD72'],
  teal: [playerColors.teal, '#87F4DF']
}
export function rayBG(id) {
  let [base, highlight] = bursts[id]
  return (
    rect(0, 0, 1024, 1024, base) +
    rays(512, 512, 922, 922, 26, highlight, 9, 0, 0.076, 2.45) +
    series(32, (i) =>
      at(p('M-14 -800L-3 -' + (291 + (i % 4) * 37) + 'L14 -800Z', '#FFF4BD93'), 512, 512, 1, i * 11.25)
    )
  )
}
function polar(type, r = 1) {
  const n = { burst: 19, round: 16, jagged: 23 }[type],
    rnd = seed(type === 'burst' ? 836 : 308),
    v = (a, d) => tx(r * d * cos(a)) + ' ' + tx(r * d * sin(a))
  if (type === 'round') {
    let s = 'M' + v(0, 324)
    for (let i = 0; i < n; i++) s += 'Q' + v(((i + 0.5) * PI * 2) / n, 376) + ' ' + v(((i + 1) * PI * 2) / n, 324)
    return s + 'Z'
  }
  let s = ''
  for (let i = 0; i < n; i++) {
    let a = ((i + rnd() * 0.205) * PI * 2) / n
    let long = type === 'burst' ? 366 - rnd() * 29 : 364 - rnd() * 21,
      short = type === 'burst' ? 273 + rnd() * 21 : 294 + rnd() * 13
    s += (i ? 'L' : 'M') + v(a, long) + 'L' + v(a + ((type === 'burst' ? 0.92 : 1.55) * PI) / n, short)
  }
  return s + 'Z'
}
const circleD = (r) => 'M' + r + ' 0A' + r + ' ' + r + ' 0 1 0 ' + -r + ' 0A' + r + ' ' + r + ' 0 1 0 ' + r + ' 0Z'
export function bubble(type) {
  const secondary = type === 'burst' ? G : type === 'round' ? P : R
  const path = (rad, fill, width) => p(polar(type, rad) + circleD(hole), fill, width, I, ' fill-rule="evenodd"')
  let s = path(1, WHITE, 15) + path(0.953, secondary, 8)
  if (type === 'round') s += series(14, (i) => at(sakura(0, -297, 22, WHITE, 3, I, G), 0, 0, 1, (i * 360) / 14))
  else s += series(18, (i) => rot(p('M-10 -265L0 -308L4 -264Z', I), i * 20 + 7))
  s += c(0, 0, hole + 8, 'none', 14, S) + c(0, 0, hole, 'none', 10, I)
  return at(s, 384, 384)
}
export function nameplate(w = 283, h = 57) {
  let s =
    box(3, 6, w - 6, h - 9, 11, I, 4) +
    box(3, 3, w - 6, h - 10, 10, '#282449', 4) +
    box(9, 8, w - 18, h - 20, 7, 'none', 2, G)
  return s + twin(c(18, (h - 5) / 2, 4, WHITE, 2, G), w / 2)
}
export function seal() {
  return rot(
    c(128, 128, 118, S, 9) +
      c(128, 128, 102, R, 5, I) +
      c(128, 128, 96, 'none', 3, H) +
      at(moshiHead('smug'), 127, 145, 0.342) +
      spark(50, 56, 19, G, 4),
    -12,
    128,
    128
  )
}
export const windowTV = [48, 151, 538, 510]
export function tv() {
  let aerial =
    ln('M214 33L372 120L541 20', 17, I) +
    ln('M214 33L372 120L541 20', 8, G) +
    c(214, 33, 16, WHITE, 8) +
    c(541, 20, 13, S, 7)
  let rim = 'M98 97H666Q747 97 747 175V617Q747 719 676 719H84Q18 719 18 635V168Q18 97 98 97Z'
  let screen = 'M106 151H528Q586 151 586 212V610Q586 661 533 661H102Q48 661 48 610V211Q48 151 106 151Z'
  let s =
    twin(box(93, 676, 122, 78, 16, I, 5), 384) +
    aerial +
    p(rim + screen, '#D85341', 15, I, ' fill-rule="evenodd"') +
    ln('M63 132Q79 117 108 117H672', 8, '#FFB67A') +
    ln('M72 692H683Q723 692 725 641', 16, '#9D2A45')
  s += box(610, 147, 111, 515, 24, I, 8) + box(614, 152, 102, 503, 21, '#864243', 6, plum)
  for (let i = 0; i < 2; i++)
    s += at(
      c(0, 4, 42, I) +
        c(0, 0, 40, G, 6, I) +
        c(0, 0, 29, 'none', 3, plum) +
        ln('M0 -29V27', 12, plum) +
        ln('M0 -24V1', 6, S),
      665,
      231 + i * 113,
      1,
      i ? 47 : -44
    )
  s +=
    series(8, (i) => box(637, 421 + i * 17, 57, 9, 5, I)) +
    pad(666, 600, 32, H, -8) +
    ln(screen, 16, I) +
    ln(screen, 6, G)
  return s
}
const plum = '#582842'
export function reactView(mode = 'shriek', n = 1, type = 'burst', bg = 'rouge', i = 0, tint = '#FFE7BD') {
  let k = mode === 'laugh' ? 0.804 : mode === 'cry' ? 0.987 : 0.865
  const person = at(
    stickerPerson(n, mode, i, tint),
    384 - 256 * k,
    mode === 'laugh' ? 258 : mode === 'cry' ? 135 : 193,
    k
  )
  return clip(c(384, 384, hole + 4, I), at(rayBG(bg), 120, 120, 0.516) + person) + bubble(type)
}
export function beforeAfter(after) {
  let bg = after
    ? at(rayBG('rose'), 0, 0, 0.75)
    : rect(0, 0, 768, 768, '#FFE9B7') +
      rect(55, 0, 565, 589, '#ABDAE3') +
      series(5, (i) => rect(40 + 140 * i, 0, 19, 603, '#A75B43')) +
      series(6, (i) => rect(40, 13 + 111 * i, 578, 17, '#BD764D')) +
      rect(0, 516, 768, 254, '#9B5746') +
      pine(679, 619, 1.51, I, '#5E8861', '#96BF83') +
      box(603, 598, 163, 120, 23, '#316C7D', 6)
  let k = 1.164
  const ch = stickerPerson(0, after ? 'kawaii' : 'natural', 1, '#FFAB66')
  return clip(rect(0, 0, 768, 768, I), bg + at(ch, 384 - 256 * k, 176, k))
}
export async function makeBubbles() {
  const r = 'kawaii-cam/'
  let frames = {}
  for (let type of ['burst', 'round', 'jagged']) {
    let file = 'bubble-' + type + '.png'
    await save(r + file.slice(0, -4), 768, 768, bubble(type), { source: r + 'bubble-' + type, crisp: false })
    frames[type] = { file, frameSize: [768, 768], center: [384, 384], maskRadius: hole }
  }
  for (let id of Object.keys(bursts))
    await save(r + 'bg-burst-' + id, 1024, 1024, rayBG(id), { source: r + 'burst-' + id })
  await save(r + 'frame-tv', 768, 768, tv(), { source: r + 'tv', crisp: false })
  await save(r + 'moshi-seal', 256, 256, seal(), { source: r + 'seal' })
  await slice(r + 'nameplate', 566, 114, nameplate(), [53, 53, 36, 39])
  let before = beforeAfter(false),
    after = beforeAfter(true)
  await save('ui/screens/permission/before', 768, 768, before, { crisp: false })
  await save('ui/screens/permission/after', 768, 768, after, { crisp: false })
  await save(r + 'permission', 1536, 768, before + at(after, 768, 0), { source: r + 'permission' })
  json(r + 'frames.json', {
    ...frames,
    tv: { file: 'frame-tv.png', frameSize: [768, 768], window: windowTV, radius: 57 },
    backgrounds: Object.fromEntries(Object.keys(bursts).map((id) => [id, 'bg-burst-' + id + '.png']))
  })
  json(r + 'presets.json', {
    recipes,
    reference: {
      image: 'ui/screens/permission/after.png',
      landmarks,
      faceWidth: 261,
      offset: [86.016, 176],
      scale: 1.164
    }
  })
}
