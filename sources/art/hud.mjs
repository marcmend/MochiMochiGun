import {
  I,
  W,
  R,
  P,
  G,
  M,
  F,
  WHITE,
  S,
  H,
  L,
  players,
  max,
  tx,
  mix,
  p,
  ln,
  box,
  c,
  rect,
  at,
  rot,
  twin,
  op,
  clip,
  spark,
  sakura,
  pad,
  series,
  label,
  JP,
  TITLE,
  BODY,
  save,
  json,
  write,
  bounds,
  render,
  saveRaw,
  blank,
  round,
  floor,
  place
} from './core.mjs'
import { omamori, carp } from './motifs.mjs'
import { icon } from './icons.mjs'
import { roundButton, brush, navy, border, muted } from './common.mjs'
import { portrait } from './faces.mjs'
import { cats } from './design.mjs'
import { makeMovement, hudStrikes } from './melee.mjs'
const palette = ['red', 'blue', 'green', 'yellow', 'purple', 'pink']
export function digit(d, x, y, sz = 44, kind = 'furie', fill = WHITE) {
  let comic = kind === 'furie',
    font = comic ? TITLE : JP,
    key = String(d),
    angle = comic ? -7 : 0
  let options = { skew: angle, max: sz * (key === '%' ? 0.98 : comic ? 0.78 : 0.72), line: I }
  let char = (k, off, fg) => label(key, x, y + off, sz, fg, font, { ...options, stroke: k })
  return (
    char(sz * 0.087, sz * 0.046, I) +
    char(sz * 0.068, 0, fill) +
    (comic ? '' : char(sz * 0.012, 0, fill).replaceAll('stroke="' + I + '"', 'stroke="' + fill + '"'))
  )
}
export function digits(text, x, y, height, kind = 'furie', color = WHITE, align = 'center') {
  let a = String(text).split(''),
    frame = a.map((d) => height * (d === '%' ? 0.93 : d === '1' ? 0.56 : kind === 'timer' ? 0.59 : 0.75))
  let width = frame.reduce((s, n) => s + n, 0),
    current = x - (align === 'left' ? 0 : align === 'right' ? width : width / 2)
  return a
    .map((d, i) => {
      let x = current + frame[i] * 0.5
      current += frame[i]
      return digit(d, x, y, height, kind, color)
    })
    .join('')
}
export async function makeFonts() {
  for (let kind of ['furie', 'timer']) {
    let text = kind === 'furie' ? '0123456789%+' : '0123456789',
      file = kind + '-digits',
      raw = blank(672, 224)
    let chars = ''
    for (let i = 0; i < text.length; i++) {
      let x = (i % 6) * 112,
        y = floor(i / 6) * 112,
        char = text[i]
      let frame = await render(112, 112, digit(char, 56, 52, 84, kind))
      let [left, top, width, height] = bounds(frame)
      if (left <= 0 || top <= 0 || left + width >= 112 || top + height >= 112)
        throw Error('Chiffre rogné ' + file + ' ' + char)
      place(raw, frame, x, y)
      let adv = width - 5
      chars +=
        '<char id="' +
        char.codePointAt(0) +
        '" x="' +
        (x + left) +
        '" y="' +
        (y + top) +
        '" width="' +
        width +
        '" height="' +
        height +
        '" xoffset="0" yoffset="' +
        top +
        '" xadvance="' +
        adv +
        '" page="0" chnl="15"/>\n'
    }
    await saveRaw('fonts/bitmap/' + file + '.png', raw)
    write(
      'fonts/bitmap/' + file + '.fnt',
      '<?xml version="1.0" encoding="UTF-8"?>\n<font>\n<info face="' +
        file +
        '" size="84" bold="0" italic="0" charset="" unicode="1" stretchH="100" smooth="1" aa="1" padding="0,0,0,0" spacing="0,0"/>\n<common lineHeight="108" base="90" scaleW="672" scaleH="224" pages="1" packed="0"/>\n<pages><page id="0" file="' +
        file +
        '.png"/></pages>\n<chars count="' +
        text.length +
        '">\n' +
        chars +
        '</chars>\n</font>\n'
    )
  }
}
export function baseCard(idx, active = false) {
  let col = players[idx],
    rim = active ? H : col
  let s =
    box(3, 5, 214, 65, 13, I, 4, I) + box(3, 2, 214, 64, 13, navy, 3, I) + box(5, 4, 210, 60, 10, 'none', 3.3, rim)
  s += clip(
    box(7, 6, 206, 56, 8, I),
    p('M0 0H82L58 70H0Z', col) + ln('M76 4L54 64', 3, I) + op(pad(154, 35, 52, '#FFFFFF', -16), 0.054)
  )
  if (active) s += spark(209, 54, 8, H, 2, I) + ln('M18 1.85H83', 2.4, H)
  return s
}
export function heat(n) {
  return n < 100
    ? mix(WHITE, '#FFB554', n / 100)
    : n < 200
      ? mix('#FFB554', F, (n - 100) / 100)
      : mix(F, '#FB293D', (n - 200) / 100)
}
export function sakuraGauge(amount = 0) {
  return (
    box(0, 0, 94, 6, 3, I, 1.3) +
    box(1, 0.6, 92, 4.7, 2.4, '#615074') +
    (amount ? box(1, 0.6, 92 * amount, 4.7, 2.4, P) : '')
  )
}
export function playerCard(
  x,
  y,
  index = 0,
  fury = 36,
  lives = 3,
  bloom = 0.42,
  active = false,
  name,
  expr = 'neutral',
  idCat = index
) {
  let cat = cats[idCat],
    color = players[index]
  let s = baseCard(index, active)
  let head = portrait(cat, expr, 60)
  if (cat.idx === 2) head = at(portrait(cat, expr, 67), -3, -1)
  s += at(head, 5, 4)
  s += label(name || cat.name, 77, 16.5, 18.3, WHITE, BODY, { align: 'left', max: 76, stroke: 0.27, line: WHITE })
  s += digits(fury + '%', 74, 41, 29.3, 'furie', heat(fury), 'left')
  s += at(sakuraGauge(bloom), 73, 56) + sakura(177, 57, 7, P, 1, I, G)
  for (let j = 0; j < 3; j++) s += at(omamori(0, 0, 0.209, j < lives ? R : muted, 6, j >= lives), 164 + j * 18, 20)
  if (active) s += p('M20 61H51L36 70Z', H, 2, I)
  return at(s, x, y)
}
export function fishWind(level = 1) {
  const scale = [0.67, 0.82, 1][level]
  return at(
    ln('M7 3.9V69', 5.3, I) +
      ln('M7 4V69', 2.7, G) +
      c(7, 8, 5.6, G, 2.6) +
      ln('M8 11L23 24L9 39', 2.8, I) +
      at(carp(0, 0, 0.66, level, level === 0 ? '#2F80ED' : R), 19, 26, scale, 0, 0.83),
    1,
    0
  )
}
export function windArrow(f = G) {
  return p('M2 6H42V2L61 10L42 18V14H2Z', f, 2.5, I)
}
export function dial(low = false) {
  return (
    c(42, 45, 36, I, 4) +
    c(42, 41, 36, low ? R : W, 3.8) +
    c(42, 41, 30, 'none', 2.5, low ? H : border) +
    twin(ln('M10 41H15', 2.3, I), 42) +
    ln('M42 8V13M42 69V74', 2.6, I)
  )
}
export function gaugeKi(amount = 1) {
  return (
    brush(0, 0, 306, 42, I) +
    brush(3, 3, 300, 35, W) +
    brush(6, 5, 294, 31, navy) +
    at(
      clip(
        rect(0, 0, 272 * amount, 26, I),
        brush(0, 0, 271, 25, '#78D682') +
          p('M8 4H240L138 10H45Z', '#C8E87B') +
          series(8, (i) => p('M' + 33 * i + ' 0l-7 28h3l8 -28Z', navy))
      ),
      22,
      8
    ) +
    icon('ki', 13, 17, 51, I, H)
  )
}
export function moveButton(type, state = 'normal') {
  let low = state === 'disabled',
    down = state === 'pressed',
    light = type === 'jump' ? G : W
  let d = low ? '#9998A478' : down ? '#F5EBDCFA' : '#1B1B2FCE'
  return (
    c(45, 48, 39, '#1B1B2F8C', 3.5, I) +
    c(45, 43 + (down ? 4 : 0), 39, d, 3.8, I) +
    c(45, 43 + (down ? 4 : 0), 34, 'none', 2.5, low ? W : down ? I : light) +
    icon(type, 45, 43 + (down ? 4 : 0), 60, low ? '#B9AEB5' : down ? I : light)
  )
}
export function blossomButton(level = 0, state = 'normal') {
  let k = level === 5,
    dis = state === 'disabled',
    down = state === 'pressed'
  let s = c(0, 4, 45, I, 5) + c(0, 0, 45, k ? G : navy, 4) + c(0, 0, 39.5, 'none', 2, k ? WHITE : '#967898')
  let leaf = 'M0 -4Q-24 -20 -10 -40L0 -32L10 -40Q24 -22 0 -4Z'
  s += series(5, (i) =>
    rot(
      p(leaf, dis ? '#8C8292' : i < level ? (k ? R : P) : '#68516E', 2.7, I) +
        p('M0 -9L-4 -28L0 -25L5 -32L3 -20Z', i < level && !dis ? '#FFC3A8' : '#92849C'),
      i * 72
    )
  )
  s += c(0, 0, 10, G, 2.7) + pad(0, 0, 7.3, I)
  if (k && !dis) s += spark(37, -34, 11, S, 2.2) + spark(-44, 23, 10, H, 2.4)
  return at(s, 56, 54 + (down ? 3 : 0), down ? 0.93 : 1)
}
export function powerArc(amount = 1, bg = false) {
  let path = 'M8 10Q132 36 96 166'
  let n = 18
  let s = bg ? ln(path, 14, I) + ln(path, 9, navy) : ''
  if (!bg)
    for (let i = 0; i < n * amount; i++) {
      const pt = (t) =>
        [8 * (1 - t) ** 2 + 264 * t * (1 - t) + 96 * t * t, 10 * (1 - t) ** 2 + 72 * t * (1 - t) + 166 * t * t]
          .map(tx)
          .join(' ')
      s += ln('M' + pt(i / n) + 'L' + pt((i + 0.75) / n), 8, i < 9 ? '#71D66A' : i < 14 ? H : F)
    }
  return s
}
export function marker(index = 0) {
  return p('M2 3H36L19 23Z', players[index], 3, I) + pad(19, 10, 6, S)
}
export function outside(index = 0) {
  return (
    c(28, 32, 25, players[index], 4, I) + p('M47 13L69 32L47 51Z', players[index], 4, I) + c(28, 32, 21, W, 2.2, I)
  )
}
export function reticle() {
  return c(32, 32, 27, '#F5EBDC59', 3.4, I) + c(32, 32, 20, 'none', 3.3, S) + pad(32, 32, 14, S, -9, 1.6)
}
export function targetDot() {
  return c(7, 7, 5.3, WHITE, 2, I)
}
export function backRubber(w = 64) {
  return rect(0, 0, w, 10, I) + rect(0, 2, w, 6, R) + rect(0, 3, w, 2, '#FF9882')
}
export function aimArrow() {
  return p('M3 9H41V3L60 13L41 23V17H3Z', H, 3, I)
}
export async function makeHud() {
  await makeMovement()
  const root = 'ui/hud/',
    emit = (name, w, h, d) => save(root + name, 2 * w, 2 * h, d, { vb: [0, 0, w, h], crisp: true })
  for (let [i, id] of palette.entries()) {
    for (let active of [false, true])
      await emit('player-card_' + id + (active ? '_active' : ''), 220, 72, baseCard(i, active))
    await emit('marker_' + id, 38, 26, marker(i))
    await emit('offscreen_' + id, 72, 64, outside(i))
  }
  for (let [index, id] of ['weak', 'medium', 'strong'].entries())
    await emit('koinobori_' + id, 118, 74, fishWind(index))
  for (let i = 0; i <= 5; i++) await emit('hissatsu_' + i, 112, 112, blossomButton(i))
  for (let state of ['normal', 'pressed', 'disabled']) {
    for (let name of ['move-left', 'move-right', 'jump'])
      await emit(name + '_' + state, 90, 90, moveButton(name, state))
    await emit('btn-weapon_' + state, 92, 92, roundButton(46, 46, 89, 'round', state))
    await emit('btn-hissatsu_' + state, 112, 112, blossomButton(5, state))
  }
  for (let [id, w, h, d] of [
    ['omamori-full', 40, 48, omamori(20, 27, 0.4, R, 6)],
    ['omamori-broken', 40, 48, omamori(20, 26, 0.338, muted, 6, true)],
    ['sakura-track', 96, 8, at(sakuraGauge(0), 1, 1)],
    ['sakura-fill', 96, 8, box(1, 1, 94, 6, 3, P)],
    ['wind-arrow', 64, 20, windArrow()],
    ['timer', 84, 84, dial()],
    ['timer-low', 84, 84, dial(true)],
    ['turn', 56, 56, c(28, 28, 25, W, 3)],
    ['turn-active', 72, 72, c(36, 36, 33, G, 4) + c(36, 36, 28, 'none', 2, WHITE)],
    ['ki-track', 330, 54, at(gaugeKi(0), 12, 8)],
    [
      'ki-fill',
      272,
      26,
      brush(0, 0, 271, 25, '#78D682') +
        p('M8 4H240L138 10H45Z', '#C8E87B') +
        clip(
          rect(0, 0, 272, 26, I),
          series(8, (i) => p('M' + 33 * i + ' 0l-7 28h3l8 -28Z', navy))
        )
    ],
    ['aim-handle', 64, 64, reticle()],
    ['aim-arrow', 64, 26, aimArrow()],
    ['trajectory-dot', 14, 14, targetDot()],
    ['elastic', 64, 10, backRubber()],
    ['power-track', 116, 178, powerArc(0, true)],
    ['power-fill', 116, 178, powerArc()],
    ['furie-popup', 142, 56, digits('+12%', 71, 26, 41, 'furie', H)]
  ])
    await emit(id, w, h, d)
  for (let type of ['pause', 'camera-on', 'camera-off'])
    for (let state of ['normal', 'pressed', 'disabled']) {
      await emit(
        'btn-' + type + '_' + state,
        60,
        60,
        roundButton(30, 30, 58, 'round', state) +
          icon(type, 30, state === 'pressed' ? 31 : 28, 35, state === 'disabled' ? muted : I)
      )
    }
  json(root + 'hud.json', {
    card: {
      frame: [440, 144],
      portrait: [10, 8, 120, 120],
      pseudo: [154, 33],
      furie: [148, 82],
      omamori: [
        [328, 40],
        [364, 40],
        [400, 40]
      ],
      sakura: [146, 112, 188, 12]
    },
    colors: players,
    wind: {
      pivot: [16, 52],
      levels: [
        [0, 2],
        [3, 6],
        [7, 10]
      ]
    },
    ki: { offset: [68, 32] },
    power: { start: 'haut', end: 'bas', steps: 18 },
    elastic: { repeatX: 128 },
    controls: hudStrikes()
  })
}
