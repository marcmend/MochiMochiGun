// Déplacer / Viser. Formes partagées entre les commandes, les poses et les impacts.
// Coordonnées centrées sur le pictogramme, en pixels @2x. Le texte reste dans le HUD.
import {
  I,
  W,
  R,
  P,
  G,
  C,
  D,
  WHITE,
  S,
  H,
  F,
  at,
  rot,
  op,
  twin,
  c,
  e,
  box,
  ln,
  p,
  clip,
  within,
  series,
  mix,
  save,
  wave,
  spark,
  star,
  heart,
  pad,
  poly,
  rad,
  sin,
  cos
} from './core.mjs'
import { yarn } from './motifs.mjs'
import { cats, forPhase } from './design.mjs'

export const strikes = [
  ['毛玉ラリアット', 'Lariat Pelote', '#EB5327', '#FFD665'],
  ['銃床打ち', 'Coup de crosse', '#2176BB', '#A6F5FF'],
  ['耳ビンタ', "Gifle d'oreilles", '#149978', '#92FFC4'],
  ['三連爪', 'Triple griffe', '#CE3325', '#FFC536'],
  ['張り手', 'Harite', '#3E539E', '#A7C6EB'],
  ['扇子ビンタ', "Gifle à l'éventail", '#D24071', '#FFD5D9'],
  ['ぎゅっ投げ', 'Câlin-projection', '#9B5CAD', '#FFBCCF'],
  ['アンク突き', "Coup d'Ankh", '#703EC0', '#75F6E2']
].map(([jp, name, color, rim], i) => ({ id: cats[i].id, jp, name, color, rim, phase: cats[i].phase }))

// Le pivot de l'éventail se situe sur le rivet. Les brins restent solidaires à l'ouverture.
export function sensu(open = 1) {
  const reach = 7 + open * 58
  const pt = (i, r) => [r * sin(rad(-reach + (2 * reach * i) / 8)), -r * cos(rad(-reach + (2 * reach * i) / 8))]
  let edge = Array.from({ length: 9 }, (_, i) => pt(i, i % 2 ? 54 : 58))
  return (
    poly([[0, 1], ...edge], I, 6) +
    series(8, (i) => poly([[0, 0], edge[i], edge[i + 1]], i % 2 ? '#E49423' : H, 1.3, '#A45120')) +
    poly([...edge, ...edge.map((_, i) => pt(i, 48)).reverse()], R) +
    poly([...edge.map((_, i) => pt(i, 45)), ...edge.map((_, i) => pt(i, 41)).reverse()], S) +
    poly([[0, 0], ...edge.map((_, i) => pt(i, 23))], I) +
    series(9, (i) => poly([[0, 0], pt(i, 25)], 'none', 1.8, G)) +
    (open > 0.45 ? c(0, -34, 6, R) + twin(c(22 * open, -27, 2.4, R), 0) : '') +
    twin(ln('M0 5L' + pt(0, 59).join(' '), 4.6), 0) +
    c(0, 0, 6, G, 3) +
    c(0, 0, 2.5, D)
  )
}
export function royalAnkh() {
  let shape = 'M0 42V4C-51 -55 51 -55 0 4M-28 4H28'
  return (
    ln(shape, 22) +
    ln(shape, 12, G) +
    ln('M-28 1H28M-10 -25Q-6 -33 4 -31M-3 15V37', 4, '#FFF5B7') +
    p('M0 -9L11 4L0 17L-11 4Z', '#0FC3AC', 4) +
    p('M0 -5L0 9L-6 4Z', S)
  )
}
// Patte avant ouverte, quatre doigts et coussinet trilobé.
export function nikukyu(ink = I, fill = P, shine = '#FFD9CE', w = 4.5) {
  const toe = (x, y, r, a) =>
    rot(e(x, y, r, r * 1.28, fill, w, ink) + e(x - 1, y - r * 0.59, r * 0.42, r * 0.23, shine), a, x, y)
  return (
    twin(toe(12, -23, 10, 9) + toe(32, -6, 8.5, 26), 0) +
    p(
      'M0 26C-10 26 -18 36 -25 25C-31 16 -20 10 -16 3C-9 -10 9 -10 16 3C20 10 31 16 25 25C18 36 10 26 0 26Z',
      fill,
      w,
      ink
    ) +
    ln('M-13 9Q-9 2 -3 2', 4, shine)
  )
}
function runningCat() {
  const silhouette =
    'M-23 6Q-47 4 -43 -21C-42 -29 -33 -28 -33 -20C-33 -9 -27 -7 -19 -9Q-4 -14 6 -9L5 -32L17 -26Q23 -29 30 -28L41 -37L42 -19C54 -6 41 5 31 7L49 6C59 6 59 18 49 19L27 21L12 33Q4 38 1 32L-4 23L-16 20L-35 33C-42 38 -50 31 -44 24Z'
  return at(
    ln('M-57 -2H-48M-57 9H-40M-38 -36H-22', 6, H) +
      p(silhouette, S, 5.5) +
      p('M21 -16L30 -14L23 -9Z', I) +
      p('M33 -16L41 -19L38 -12Z', I) +
      ln('M7 -7Q9 2 21 6', 5, R) +
      c(16, 6, 4, G, 2.5) +
      ln('M-20 1L4 0M-25 11L-12 10', 4.5, R),
    0,
    1,
    1,
    -9
  )
}
function focus() {
  return (
    c(0, 0, 42, S, 10, I) +
    c(0, 0, 41, 'none', 4.8, R) +
    series(4, (i) => rot(ln('M0 -55V-33', 10, I) + ln('M0 -53V-35', 4, R), i * 90)) +
    at(nikukyu(I, R, '#FFB885', 4), 0, 2, 0.61, -9)
  )
}
function lariat() {
  const arm =
    'M-45 21Q-51 -2 -38 -28L-41 -39L-21 -48L-6 -35L-17 -19L-29 -19L-24 0Q-7 -26 19 -8Q40 -10 46 14L37 35Q16 49 -6 40Q-31 42 -45 21Z'
  return at(
    p(arm, '#FFE9BD', 6) +
      within(arm, p('M-54 1Q-34 34 -3 29L6 19Q20 29 44 14L48 50H-52Z', '#F9A840')) +
      ln('M-29 -19L-35 -20M-24 0L-25 9M-2 17Q6 16 10 10', 5) +
      p('M-41 -25L-20 -20L-20 -10L-45 -15Z', R, 4) +
      ln('M38 -7Q54 18 33 23Q13 30 27 38', 7) +
      ln('M38 -7Q54 18 33 23Q13 30 27 38', 3.3, P) +
      yarn(21, -17, 25, '#DB2040', '#FFDAB6', 5, -20),
    0,
    2,
    1,
    -6
  )
}
function icy() {
  // La silhouette vient du jouet de Kuro-mimi, avec son œil de chat et son gros talon bleu.
  const path = 'M-43 -17H-18L9 -10L24 -23H45V20H25L-6 7H-41Z'
  return rot(
    p(path, S, 6) +
      within(path, p('M-40 -1Q-6 8 34 0L41 23H-40Z', '#79CCF9')) +
      box(30, -26, 15, 50, 5, '#2699DB', 5) +
      ln('M35 -18V-2', 4, C) +
      p('M-43 -19H-16V8H-43Z', '#446294', 5) +
      ln('M-34 -11V0M-25 -11V0', 3.5, C) +
      p('M-6 -3L8 -3L1 3Z', I) +
      spark(-18, 26, 13, C, 3) +
      spark(6, -33, 10, WHITE, 2.5),
    -37
  )
}
function giantEars() {
  const ear = 'M2 14Q13 -16 48 -40C53 -43 60 15 26 28L13 28Z'
  return rot(
    twin(
      p(ear, '#6B3434', 6) +
        p('M11 15Q24 -7 42 -22Q45 7 28 17L23 10L23 20Z', '#FFB499') +
        ln('M12 -35L2 -12M24 -40L17 -29', 5.5, S),
      0
    ) +
      p('M-34 29Q-7 11 34 30L23 40Q-3 31 -34 39Z', '#5E3236', 5) +
      p('M-55 27Q-22 49 48 7Q28 43 -28 44Z', '#A3FFCA', 3.6),
    -10
  )
}
export function claw(rim = G, inside = S, lw = 5) {
  return p('M-30 41Q-24 -9 36 -42Q0 -5 -12 29L-11 19Z', rim, lw) + p('M-25 32Q-9 -6 22 -28Q-7 -1 -17 22Z', inside)
}
function claws() {
  return (
    at(claw('#FFC334', WHITE), -23, -9, 0.82) +
    claw('#FFE456', WHITE) +
    at(claw('#FFC334', WHITE), 21, 12, 0.76) +
    spark(29, -35, 12, S, 2) +
    spark(-33, 33, 8, H, 2)
  )
}
function tegata() {
  let palm =
    'M-16 40C-15 33 -22 31 -33 22L-47 -1C-51 -13 -40 -18 -33 -10L-25 -1L-30 -30C-31 -43 -17 -44 -15 -33L-12 -17L-12 -44C-11 -56 4 -56 4 -44L5 -18L10 -39C13 -52 27 -47 25 -35L21 -13L28 -26C34 -37 45 -30 42 -20L34 11C31 23 23 30 23 40Z'
  return rot(
    p(palm, S, 5.5) +
      within(palm, p('M-42 0Q-14 40 38 6V45H-20Z', '#A8C4DD')) +
      ln('M-22 0Q-11 1 -12 14', 4.5) +
      pad(7, 7, 21, R, 6) +
      box(-19, 31, 46, 13, 4, '#D83424', 5) +
      ln('M-13 35H20', 3, G),
    -12
  )
}
function embrace() {
  let arm = 'M0 41C-64 17 -54 -26 -20 -21C-5 -19 2 -11 -4 0Q-9 8 -19 2C-29 -3 -27 13 0 21Z'
  return at(
    twin(
      p(arm, S, 5.7) +
        p('M-38 4Q-31 22 -3 28L-3 37Q-32 19 -38 4', '#F3B999') +
        ln('M-19 2Q-22 -3 -18 -7M-10 3L-9 -4', 3.4),
      0
    ) +
      heart(0, 22, 17, '#FF4E6F', 4, I, -8) +
      p('M-38 -45L-11 -51L-16 -42Q23 -52 42 -13Q18 -35 -11 -29L-7 -17Z', H, 5),
    0,
    4,
    0.97,
    2
  )
}
export function emblem(index) {
  return [
    lariat,
    icy,
    giantEars,
    claws,
    tegata,
    () => at(sensu(), 1, 34, 1.04, -13) + spark(40, -33, 11, S, 2.4),
    embrace,
    () => at(royalAnkh(), -1, -3, 1.04, 18) + spark(-37, -28, 11, '#B2FFEE', 2.2) + spark(32, 28, 8, H, 2.2)
  ][index]()
}

// Trois positions mécaniques. La désaturation est faite sur les aplats de chaque
// pièce pour garder un contour suffisamment contrasté sur un écran de téléphone.
function stateColors(svg, state) {
  if (state === 'normal') return svg
  return svg.replace(/#[\da-f]{6}\b/gi, (col) => {
    if (state === 'pressed') return col === I ? I : mix(col, I, 0.17)
    if (col === I) return '#4E4C60'
    const [red, green, blue] = col
      .slice(1)
      .match(/../g)
      .map((s) => parseInt(s, 16))
    return mix('#686476', '#ECE3D8', (0.27 * red + 0.57 * green + 0.16 * blue) / 255)
  })
}
export function strikeButton(id, state = 'normal') {
  const i = strikes.findIndex((a) => a.id === id)
  const move = id === 'move',
    aim = id === 'aim'
  const { color, rim } = move ? { color: R, rim: H } : aim ? { color: W, rim: R } : strikes[i]
  let gesture = move ? runningCat() : aim ? focus() : emblem(i)
  let down = state === 'pressed',
    base = c(0, 6, 78, I, 7) + c(0, 4, 77, mix(color, I, 0.46), 6)
  let face =
    c(0, 0, 78, color, 7) +
    clip(
      c(0, 0, 74, I),
      p('M-80 -22Q-27 -68 80 -24V-81H-80Z', mix(color, WHITE, 0.22)) +
        p('M-76 6Q-10 73 79 -5L81 79H-81Z', mix(color, I, 0.17))
    ) +
    c(0, 0, 68, 'none', 5, rim) +
    ln('M-52 -44A68 68 0 0 1 -21 -65', 5, WHITE) +
    c(-12, -67, 2.7, WHITE) +
    gesture
  return stateColors(base + at(face, 0, down ? 4 : -5, down ? 0.976 : 1), state)
}
export function joyBase() {
  let arrow = p('M-113 0L-83 -23V23Z', S, 8) + p('M-110 0L-86 -18V18Z', R) + p('M-107 -1L-88 -16V-10Z', '#FFB982')
  return (
    c(0, 0, 131, '#F5EBDC99', 8, I) +
    clip(c(0, 0, 121, I), op(wave(-144, -90, 26, '#735650', 6, 11, 2.8), 0.11)) +
    c(0, 0, 120, 'none', 4, '#FFF9E8E6') +
    c(0, 0, 114.5, 'none', 3, '#1B1B2F9A') +
    c(0, 0, 67, 'none', 4, '#1B1B2F92') +
    series(2, (i) =>
      rot(ln('M-55 -59Q0 -102 55 -59', 5, '#1B1B2FC0') + p('M-8 -98L0 -108L8 -98L0 -88Z', R, 3), i * 180)
    ) +
    twin(arrow, 0)
  )
}
export function joyKnob(state = 'normal') {
  let down = state === 'pressed'
  const fill = down ? WHITE : S
  return (
    (down ? c(0, 0, 63, '#FFE68B91') + c(0, 0, 58, '#FFF06C') : c(0, 4, 52, I, 6)) +
    c(0, down ? 0 : -2, 52, down ? G : R, 6) +
    c(0, down ? 0 : -3, 44, fill, 3.8, down ? I : H) +
    at(nikukyu(I, down ? '#FF668C' : P, '#FFE8ED', 4.6), 0, down ? 2 : -1, 0.96, -9) +
    (down ? spark(44, -29, 12, WHITE, 2) + spark(-44, 28, 8, WHITE, 2) : '')
  )
}
export const buttonNames = ['normal', 'pressed', 'disabled']
export function hudStrikes() {
  return {
    minHitArea: [88, 88],
    states: buttonNames,
    joystick: {
      base: 'joystick-base',
      knob: 'joystick-knob',
      states: ['normal', 'pressed'],
      baseSize: 220,
      knobSize: 96,
      radius: 78,
      deadZoneX: 20,
      xMaxRatio: 0.4,
      yMinRatio: 0.26
    },
    move: 'btn-move',
    aim: 'btn-aim',
    melee: Object.fromEntries(
      forPhase(strikes).map(({ id, jp, name, color }) => [
        id,
        { button: 'btn-melee-' + id, jp, name, color, animation: 'melee', effect: 'melee-' + id }
      ])
    ),
    miss: 'melee-whiff'
  }
}
export async function makeMovement() {
  async function emit(key, size, svg) {
    await save('ui/hud/' + key, size, size, svg, {
      vb: [-size / 2, -size / 2, size, size],
      crisp: true,
      source: 'ui/hud/' + key
    })
  }
  await emit('joystick-base', 280, joyBase())
  for (let state of buttonNames) {
    if (state !== 'disabled') await emit('joystick-knob_' + state, 130, joyKnob(state))
    for (let id of ['move', 'aim', ...forPhase(strikes).map((a) => a.id)])
      await emit(
        (['aim', 'move'].includes(id) ? 'btn-' : 'btn-melee-') + id + '_' + state,
        180,
        strikeButton(id, state)
      )
  }
}
