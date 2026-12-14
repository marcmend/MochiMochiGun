import {
  I,
  W,
  R,
  G,
  M,
  D,
  WHITE,
  S,
  H,
  max,
  tx,
  seed,
  p,
  ln,
  e,
  box,
  c,
  rect,
  at,
  rot,
  twin,
  pad,
  series,
  label,
  JP,
  save,
  json,
  round,
  floor
} from './core.mjs'
import { yarn, lantern } from './motifs.mjs'
import { icon } from './icons.mjs'
import { sequence } from './atlas.mjs'
export const uiRed = '#D42B34',
  crimson = '#A21F38',
  honey = '#FFCF69',
  beige = '#FFD999',
  paper = '#FFF1D8',
  paperLight = '#FFF8E9',
  navy = '#262545',
  muted = '#716078',
  edge = '#743C43',
  border = '#C67D47',
  muted2 = '#BCA994'
export const darkInk = '#212040'
export function fibers(w, h, amount = 80, x = 0, y = 0, col = '#906A4225') {
  let rand = seed(391)
  return series(amount, (i) => {
    let xx = x + rand() * (w - 22),
      yy = y + rand() * (h - 5)
    return ln(
      'M' +
        tx(xx) +
        ' ' +
        tx(yy) +
        'q' +
        tx(5 + rand() * 3) +
        ' ' +
        tx(rand() * 5 - 2) +
        ' ' +
        tx(10 + rand() * 11) +
        ' ' +
        tx(rand() * 4 - 2),
      i % 4 ? 0.83 : 1.55,
      col
    )
  })
}
export function brush(x, y, w, h, fill = I, sd = 42) {
  let r = seed(sd)
  let profile = p(
    'M20 6Q85 0 170 6L318 0L393 8L365 13L400 14L384 26L399 28L387 37L403 40L366 44L380 49L259 46L185 52L112 47L35 50L4 43L24 40L0 33L15 25L0 15L44 14Z',
    fill
  )
  return at(
    profile + series(8, (i) => box(8 + r() * 317, 1 + r() * 50, 24 + r() * 40, 0.65 + r() * 0.96, 0.3, fill)),
    x + 0.75,
    y + 0.75,
    (w - 1.5) / 404,
    0,
    (h - 1.5) / 53
  )
}
export function seals(kind, x, y, k, color = R) {
  let rand = seed(818)
  let a =
    kind === 'round'
      ? c(0, 0, 45, 'none', 5, color) + c(0, 0, 39.6, 'none', 1.8, color)
      : box(-45, -45, 90, 90, 8, 'none', 6, color) + box(-38, -38, 76, 76, 4, 'none', 2, color)
  if (kind === 'round') a += series(14, (i) => rot(e(0, -45, 0.45, rand() * 2.2, '#FFFFFFC7'), rand() * 360))
  else a += series(18, (i) => rot(e(rand() * 70 - 35, -45, rand() * 1.25, 1.66, '#FFFFFFB8'), 90 * (i % 4)))
  return at(a, x, y, k)
}
export function stamp(txt, x, y, size, color = R, a = -11, shape = 'square') {
  let k = size / 100
  return rot(
    seals(shape, x, y, k, color) +
      label(txt, x, y, k * 72, color, JP, { max: k * 66, stroke: k * 0.63, line: color }),
    a,
    x,
    y
  )
}
function corners(w, h, x, y, offset, f = G) {
  let bit = ln('M0 10V0H10', 2, f) + p('M3 7L7 3L11 7L7 11Z', f)
  let left = at(bit, x + offset, y + offset)
  return twin(left, x + w / 2) + rot(twin(left, x + w / 2), 180, x + w / 2, y + h / 2)
}
export function tileButton(x, y, w = 255, h = 60, type = 'primary', state = 'normal') {
  let primary = type === 'primary',
    off = state === 'disabled',
    down = state === 'pressed',
    ink = off ? '#685D68' : I
  let main = off ? '#B1A69C' : primary ? (down ? '#AB2330' : R) : down ? '#DE9959' : beige
  let rim = off ? '#776B70' : primary ? crimson : '#BB663F',
    fine = off ? '#D6CCC1' : primary ? '#FFD78B' : '#AA5738',
    top = off ? '#C3B6A7' : primary ? '#FF7954' : '#FFE9B3'
  let height = h - 10
  let s = box(2, 7, w - 4, h - 9, 11, ink, 3.8, ink) + box(2, 4, w - 4, h - 10, 10, rim, 3, ink)
  let face =
    box(2, 2, w - 4, height, 10, main, 3.8, ink) +
    box(8, 7, w - 16, height - 10, 6, 'none', 1.6, fine) +
    ln('M16 4H' + (w - 16), 1.9, top)
  if (!primary) {
    face += twin(
      ln('M12 17L21 15M9 33L18 31M16 25L22 24', 1.4, '#81412639') +
        c(15, height / 2 + 2, 3.7, rim, 1, ink) +
        c(14, height / 2 + 1, 1.25, S),
      w / 2
    )
  } else face += twin(p('M11 13L11 20L19 13ZM11 ' + (height - 10) + 'l8 0l-8 -7Z', fine), w / 2)
  return at(s + at(face, 0, down ? 5 : 0), x, y)
}
export function roundButton(x, y, size = 56, type = 'round', state = 'normal') {
  let off = state === 'disabled',
    down = state === 'pressed',
    f = off ? '#AFA69F' : type === 'round' ? paper : R
  let z = down ? 3 : 0
  let s =
    c(0, 2, 23.5, I, 3.5) +
    c(0, 0.3, 23.7, off ? muted : type === 'round' ? '#D38851' : D, 2.7) +
    c(0, -2.5 + z, 23.3, f, 3) +
    c(0, -2.5 + z, 19.1, 'none', 1.8, off ? W : type === 'round' ? border : H)
  if (type === 'close') s += icon('close', 0, -2.5 + z, 34, off ? muted : S)
  return at(s, x, y, size / 56)
}
export function panel(x, y, w, h, type = 'washi') {
  let bubble = type === 'dialog-bubble' || type === 'tooltip',
    input = type === 'input-field',
    dark = type === 'dark' || type === 'tooltip'
  let ink = I,
    fill = input ? paperLight : dark ? navy : bubble ? WHITE : W
  let inset = bubble ? 14 : 0,
    r = input ? 8 : bubble ? 20 : 13,
    eh = h - 7 - inset
  let s = box(2, 7, w - 4, eh - 2, r, ink, 3) + box(2, 2, w - 4, eh - 2, r, fill, bubble ? 4 : 3.3, ink)
  if (bubble) {
    s += p('M18 ' + (eh - 4) + 'l-5 19l30 -19', fill) + ln('M18 ' + (eh - 1) + 'l-5 15l29 -14', 3.7, I)
  } else if (!input) {
    s +=
      box(8, 8, w - 16, eh - 14, r - 6, 'none', 1.6, dark ? '#6E709F' : '#C38557') +
      corners(w, eh, 0, 0, 11, dark ? G : border)
    if (!dark) s += fibers(w - 32, eh - 26, max(5, floor((w * h) / 2100)), 16, 12)
  } else s += ln('M11 7H' + (w - 9), 2.8, '#D6B895')
  return at(s, x, y)
}
export function scrollRod(x, y, w) {
  let rod =
    box(13, 2, w - 26, 25, 6, edge, 3.2) +
    box(18, 6, w - 36, 10, 5, '#B7623A') +
    ln('M16 9H' + (w - 16), 2, '#F09959')
  rod += twin(
    box(2, 2, 13, 25, 4, navy, 3.5) +
      box(12, 2, 9, 25, 2, G, 2.8) +
      ln('M16 5V11', 2, H) +
      box(21, 3, 9, 23, 2, D, 2.2) +
      box(28, 4, 5, 21, 1, G, 2.2),
    w / 2
  )
  return at(rod, x, y)
}
export function scrollBody(x, y, w, h) {
  return at(
    rect(0, 0, w, h, navy) +
      rect(4, 0, w - 8, h, border) +
      rect(9, 0, w - 18, h, paper) +
      twin(rect(12, 0, 2, h, '#E8AD76') + rect(18, 0, 1.5, h, '#E7BF8E'), w / 2) +
      fibers(w - 54, h - 8, floor((w * h) / 2100), 27, 4),
    x,
    y
  )
}
export function scroll(x, y, w, h) {
  return at(scrollBody(21, 14, w - 42, h - 28) + scrollRod(0, 0, w) + scrollRod(0, h - 29, w), x, y)
}
export function toggle(x, y, on = true) {
  let shade = on ? R : '#67678A'
  return at(
    box(1, 6, 72, 29, 15, shade, 3) +
      box(6, 10, 62, 20, 10, 'none', 1.8, on ? H : '#B5B7C7') +
      at(lantern(0, 0, 0.292, on ? R : '#AFAFC3', 7), on ? 55 : 19, 19) +
      icon(on ? 'check' : 'close', on ? 21 : 53, 20, 23, S),
    x,
    y
  )
}
export function rail(x, y, w, h = 10) {
  return (
    box(x, y - h / 2, w, h, h / 2, '#98849A', 3, I) +
    ln('M' + (x + 6) + ' ' + (y - h / 5) + 'h' + (w - 12), 1.7, '#C7B5B8')
  )
}
export function thumb(x, y) {
  return c(x, y + 2, 17, I) + c(x, y, 16.3, H, 3, I) + pad(x, y, 14, uiRed, -13)
}
export function slider(x, y, w, v = 0.6) {
  return rail(x, y, w) + box(x, y - 4, w * v, 8, 4, R) + thumb(x + w * v, y)
}
export function checkbox(x, y, on) {
  return at(
    box(3, 5, 34, 34, 6, I, 3) +
      box(3, 2, 34, 34, 6, paperLight, 3) +
      box(7, 6, 26, 26, 3, 'none', 1, border) +
      (on ? icon('check', 22, 18, 44, R) : ''),
    x,
    y
  )
}
export function tab(x, y, on = true) {
  return at(
    p('M2 3H114V56L58 43L2 56Z', on ? R : navy, 3) +
      ln('M8 5V49L58 37L108 49V5', 1.8, on ? H : W, ' stroke-dasharray="4 3"'),
    x,
    y
  )
}
export async function slice(name, w, h, inner, margin, options = {}) {
  let left = typeof margin === 'number' ? margin : margin[0]
  let [l, r, t, b] = Array.isArray(margin) ? margin : [left, left, left, left]
  if (l + r >= w || t + b >= h) throw Error('9-slice ' + name)
  await save(name, w, h, inner, { vb: [0, 0, w / 2, h / 2], ...options })
  json(name + '.json', { left: l, right: r, top: t, bottom: b })
}
export async function makeCommon() {
  const root = 'ui/common/'
  const draw = (name, w, h, d) => save(root + name, w, h, d, { vb: [0, 0, w / 2, h / 2] })
  for (let state of ['normal', 'pressed', 'disabled']) {
    for (let type of ['primary', 'secondary'])
      await slice(
        root + 'btn-' + type + '_' + state,
        336,
        128,
        tileButton(0, 0, 168, 64, type, state),
        [48, 48, 42, 50]
      )
    for (let type of ['round', 'close'])
      await draw('btn-' + type + '_' + state, 112, 112, roundButton(28, 28, 56, type, state))
  }
  for (let type of ['washi', 'dark', 'input-field', 'tooltip', 'dialog-bubble']) {
    let form = type === 'input-field',
      name = ['washi', 'dark'].includes(type) ? 'panel-' + type : type,
      w = form ? 312 : 360,
      h = form ? 112 : 264
    await slice(
      root + name,
      w,
      h,
      panel(0, 0, w / 2, h / 2, type),
      form ? 36 : type === 'washi' || type === 'dark' ? 56 : [96, 52, 52, 88]
    )
  }
  for (let side of ['top', 'bottom'])
    await slice(root + 'scroll_' + side, 768, 60, scrollRod(0, 0, 384), [72, 72, 12, 12])
  await slice(root + 'scroll_body', 684, 256, scrollBody(0, 0, 342, 128), [48, 48, 0, 0])
  for (let on of [true, false]) {
    await draw('toggle_' + (on ? 'on' : 'off'), 160, 96, toggle(3, 4, on))
    await draw('checkbox_' + (on ? 'on' : 'off'), 96, 96, checkbox(4, 4, on))
    await draw('tab_' + (on ? 'active' : 'inactive'), 240, 120, tab(2, 0, on))
  }
  await slice(root + 'slider_rail', 384, 36, rail(2, 9, 188), [20, 20, 5, 5])
  await draw('slider_thumb', 96, 96, thumb(24, 24))
  await draw('badge', 96, 96, c(24, 25, 19, R, 4) + c(24, 25, 15, 'none', 2, H))
  await draw('divider', 780, 28, brush(0, 2, 390, 10, I))
  for (let type of ['square', 'round']) await draw('hanko-stamp_' + type, 512, 512, seals(type, 128, 128, 2.6, R))
  await draw('washi-fibers', 512, 512, fibers(256, 256, 129, 0, 0, '#846B4F38'))
  await sequence(root + 'loading-spinner', 'spin', 8, 128, 128, (i) => yarn(64, 64, 52, R, H, 5, 45 * i), 12, true, {
    cols: 4
  })
}
