import {
  I,
  W,
  R,
  P,
  G,
  M,
  F,
  H,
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
  star,
  sakura,
  pad,
  series,
  save,
  write,
  svg
} from './core.mjs'
import { omamori, bolt } from './motifs.mjs'
export const glyphs =
  'play pause settings sound-on sound-off music-on music-off vibration camera-on camera-off mic-on mic-off share copy link back home close check info help refresh crown trophy users user lock qr download rotate-phone wifi-off report block move-left move-right jump fire swap-weapon skip-turn wind timer omamori sakura furie ki team'.split(
    ' '
  )
export function glyph(id, f = I, accent = G) {
  let b = (x, y, w, h, r = 6) => box(x, y, w, h, r, 'none', 7, f),
    o = (x, y, r, w = 7) => c(x, y, r, 'none', w, f),
    l = (d, w = 7, col = f) => ln(d, w, col),
    fill = (d) => p(d, f, 4, f)
  let s = ''
  switch (id.replace(/-(on|off)$/, '')) {
    case 'play':
      s = p('M-25 -29Q-24 -38 -15 -33L28 -5Q36 0 28 6L-15 33Q-25 38 -25 28Z', f)
      break
    case 'pause':
      s = twin(box(-25, -30, 18, 60, 5, f))
      break
    case 'settings':
      s = series(8, (i) => rot(box(-7, -38, 14, 16, 3, f), 45 * i)) + o(0, 0, 26, 10) + o(0, 0, 10, 7)
      break
    case 'sound':
      s = fill('M-34 -11H-21L-4 -26V26L-21 11H-34Z') + l('M10 -12Q22 0 10 12M22 -24Q45 0 22 24')
      break
    case 'music':
      s = l('M-15 19V-21L26 -30V12M-15 -9L26 -18') + e(-23, 21, 12, 10, f) + e(18, 13, 12, 10, f)
      break
    case 'vibration':
      s = b(-17, -31, 34, 62) + l('M-4 22H4') + twin(l('M-38 -19L-29 -6L-38 7L-29 20', 6))
      break
    case 'camera':
      s =
        p(
          'M-29 -18H-17L-11 -28H11L17 -18H29Q35 -18 35 -11V20Q35 27 28 27H-28Q-35 27 -35 20V-11Q-35 -18 -29 -18Z',
          'none',
          7,
          f
        ) +
        o(0, 4, 13) +
        c(25, -8, 3, f)
      break
    case 'mic':
      s = b(-12, -34, 24, 44, 12) + l('M-25 0C-25 31 25 31 25 0M0 24V35M-12 35H12')
      break
    case 'share':
      s = l('M-13 -6L14 -23M-13 6L14 23') + o(-23, 0, 11) + o(23, -27, 9) + o(23, 27, 9)
      break
    case 'copy':
      s = b(-12, -14, 40, 47) + l('M-22 14H-28V-31H12V-25')
      break
    case 'link':
      s = rot(l('M-9 -14H-20C-41 -14 -41 14 -20 14H-9M9 -14H20C41 -14 41 14 20 14H9M-14 0H14'), -37)
      break
    case 'back':
      s = l('M-28 0H30M-3 -25L-29 0L-3 25', 10)
      break
    case 'home':
      s = l('M-34 -2L0 -31L34 -2M-25 -7V28H-8V8H8V28H25V-7')
      break
    case 'close':
      s = p('M-32 -22L-25 -32L0 -8L25 -33L32 -24L7 0L32 25L22 32L0 8L-26 32L-34 25L-8 0Z', f)
      break
    case 'check':
      s = p('M-36 3L-27 -7L-9 10L32 -30L36 -23L-6 33Z', f)
      break
    case 'info':
      s = o(0, 0, 33) + l('M-4 0H1V17M-6 17H8') + c(0, -14, 5, f)
      break
    case 'help':
      s = o(0, 0, 34) + l('M-10 -10C-11 -25 12 -23 11 -10Q11 -4 5 -2Q0 0 0 5') + c(0, 17, 4.5, f)
      break
    case 'refresh':
      s =
        l('M-31 -5C-21 -39 21 -36 28 -12M-29 12C-18 37 19 39 31 5', 7) +
        fill('M32 -27V-6L12 -8Z') +
        fill('M-32 27V6L-13 8Z')
      break
    case 'crown':
      s =
        p('M-36 -18L-16 -5L0 -29L16 -5L36 -18L27 19H-27Z', accent, 6, f) +
        l('M-24 30H24') +
        twin(c(-35, -21, 5, f)) +
        c(0, -30, 5, f) +
        c(0, 5, 5, f)
      break
    case 'trophy':
      s =
        twin(l('M-20 -22H-35Q-35 4 -14 2', 6)) +
        p('M-21 -31H21V-11Q22 7 0 14Q-22 7 -21 -11Z', accent, 6, f) +
        l('M0 14V27M-16 31H16', 8) +
        star(0, -11, 11, 5, 5, f)
      break
    case 'user':
      s = o(0, -17, 15) + p('M-28 31Q-29 7 0 7Q29 7 28 31Z', 'none', 7, f)
      break
    case 'users':
      s = at(glyph('user', f), -12, 1, 0.92) + l('M12 -26Q31 -24 22 -6L16 0M22 9Q36 14 36 29H27')
      break
    case 'lock':
      s = l('M-15 -5V-17C-15 -40 15 -40 15 -17V-5', 8) + b(-25, -5, 50, 37) + c(0, 10, 6, f) + l('M0 9V20', 5)
      break
    case 'qr':
      s =
        series(3, (i) =>
          at(b(-11, -11, 22, 22, 1) + rect(-3, -3, 6, 6, f), i === 1 ? 19 : -19, i === 2 ? 19 : -19)
        ) + l('M10 10H20V20H29V30M10 24V30M31 10V9', 6)
      break
    case 'download':
      s = l('M0 -31V10M-16 -4L0 13L16 -4M-31 13V30H31V13', 8)
      break
    case 'rotate-phone':
      s =
        rot(b(-16, -28, 32, 56, 6) + l('M-5 18H5', 5), -32) +
        l('M-38 4Q-38 -24 -15 -33M-31 -34L-13 -34L-18 -21M38 -4Q38 24 15 33M31 34L13 34L18 21', 5)
      break
    case 'wifi':
      s = l('M-33 -12Q0 -41 33 -12M-21 2Q0 -18 21 2M-9 15Q0 8 9 15') + c(0, 27, 4.6, f)
      break
    case 'report':
      s = l('M-23 32V-31Q-4 -42 10 -30Q18 -26 30 -32V5Q22 14 9 7Q-9 -1 -23 8')
      break
    case 'block':
      s = o(0, 0, 32) + l('M-21 -21L21 21', 9)
      break
    case 'move-left':
      s = p('M16 -28L-22 -1L16 28Z', f, 9, f)
      break
    case 'move-right':
      s = mirror(glyph('move-left', f))
      break
    case 'jump':
      s = l('M0 12V-28M-21 -10L0 -31L21 -10M-19 28Q0 20 19 28', 9)
      break
    case 'fire':
      s = star(0, 0, 36, 19, 8, accent, 5.5, f, 7) + pad(0, 0, 15, f)
      break
    case 'swap-weapon':
      s = l('M-30 -12H30L15 -26M30 12H-30L-15 26', 8)
      break
    case 'skip-turn':
      s = at(glyph('play', f), -9, 0, 0.81) + box(20, -25, 10, 50, 3, f)
      break
    case 'wind':
      s = l('M-31 -12H7Q24 -12 19 -24Q14 -33 5 -26M-36 0H27Q37 0 34 -12M-29 13H10Q21 13 19 24Q16 32 7 28', 6.5)
      break
    case 'timer':
      s = o(0, 5, 28) + l('M-8 -33H8M0 -33V-25M0 -11V5L12 12M21 -16L27 -22')
      break
    case 'omamori':
      s = omamori(0, 6, 0.71, R, 7)
      break
    case 'sakura':
      s = sakura(0, 1, 37, P, 5, f, G, 6)
      break
    case 'furie':
      s =
        p('M-3 -37Q15 -23 13 -7Q22 -11 23 -19C55 30 1 43 -17 29Q-39 16 -24 -17L-15 -5Q-4 -15 -3 -37Z', F, 5.5, f) +
        p('M-2 -9Q15 6 8 23Q-6 36 -14 18Q-16 12 -2 -9Z', H)
      break
    case 'ki':
      s = bolt(0, 0, 0.85, accent, 4)
      break
    case 'team':
      s = l('M-15 -17L-2 -25L13 -18M-14 20H13') + twin(o(-24, 13, 11)) + o(0, -22, 11) + pad(0, 1, 9, f)
      break
    default:
      throw Error(id)
  }
  if (id.endsWith('-off')) s += l('M-31 -32L31 32', 14, W) + l('M-31 -32L31 32', 8, R)
  return s
}
export const icon = (name, x, y, size = 48, color = I, accent = G) => at(glyph(name, color, accent), x, y, size / 96)
export async function makeIcons() {
  for (let id of glyphs) {
    let g = icon(id, 48, 48, 96)
    write('ui/icons/' + id + '.svg', svg(96, 96, g))
    await save('ui/icons/' + id, 96, 96, g)
  }
}
