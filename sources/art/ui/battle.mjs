import {
  I,
  W,
  WHITE,
  S,
  H,
  players,
  e,
  box,
  c,
  rect,
  at,
  rot,
  op,
  p,
  series,
  label,
  TITLE,
  JP,
  BODY,
  floor
} from '../core.mjs'
import { icon } from '../icons.mjs'
import { roundButton, brush, slice } from '../common.mjs'
import { cats } from '../design.mjs'
import { throne } from '../moshi.mjs'
import { actorFrame } from '../characters.mjs'
import { joyBase, joyKnob, strikeButton, strikes } from '../melee.mjs'
import { portrait } from '../faces.mjs'
import { toy, toyIcon, hissatsu } from '../toys.mjs'
import { cut, headJP, show, ctx, stripe, caption } from './ui.mjs'
import {
  playerCard,
  digits,
  heat,
  fishWind,
  windArrow,
  dial,
  gaugeKi,
  moveButton,
  blossomButton,
  powerArc,
  marker,
  outside,
  reticle,
  targetDot,
  backRubber,
  aimArrow
} from '../hud.mjs'
import { surface, terrains } from '../terrain.mjs'
import { backdrop } from '../arenas.mjs'
import { fxArt, bento, impactText } from '../effects.mjs'
export function onGround(j, x, y, k = 1, flip = false, anim = 'idle', i = 0, angle = 0, gun = true) {
  const d = cats[j],
    f = actorFrame(d, anim, i),
    g = toy(d.gun)
  let s = at(f.art, -64, -112, 0.5)
  if (gun && !f.prop)
    s += at(
      at(g.art, -g.meta.grip[0], -g.meta.grip[1]),
      (f.grip[0] - 128) * 0.5,
      (f.grip[1] - 224) * 0.5,
      g.meta.displayScale,
      angle
    )
  let matte = s
    .replace(/(stroke|fill)="#[a-fA-F0-9]+"/g, '$1="' + S + '"')
    .replace(/stroke-width="([0-9.]+)"/g, (_, n) => 'stroke-width="' + (Number(n) + 7.4) + '"')
  return e(x, y + 2, 37 * k, 5 * k, '#1B1B2F7A') + at(matte + s, x, y, flip ? -k : k, 0, k)
}
export function aiming(x, y) {
  let dots = series(7, (i) => {
    let z = i + 1
    return at(targetDot(), x + 63 + z * 28, y - 105 - 30 * z + 1.6 * z * z, 1 - i * 0.063)
  })
  let s =
    dots +
    at(backRubber(128), x - 98, y + 61, 1, -45) +
    at(reticle(), x - 136, y + 30) +
    at(powerArc(0, true) + powerArc(0.71), x - 6, y - 135) +
    at(aimArrow(), x + 37, y - 82, 1, -46)
  return (
    s +
    rot(box(x + 95, y - 87, 58, 32, 12, I) + label('46°', x + 124, y - 72, 20, WHITE, TITLE), -8, x + 124, y - 72)
  )
}
export function focus(cx, cy, j, caption = false) {
  let s = at(marker(j), cx - 19, cy - 121)
  return (caption ? stripe('À toi !', cx, cy - 139, 112, 40, I, S, 19) : '') + s
}
// Les doublons sont autorisés. Six joueurs peuvent partager quatre races dans le prototype.
const lineup = (n, expanded) => (n === 2 ? [0, 2] : expanded ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 0, 1])
export function gameScene(n = 2, aim = true, impact = false, expanded = false, variant = '') {
  let full = n > 2,
    dx = full ? -76 : -550,
    dy = full ? 134 : -78,
    k = full ? 0.56 : 0.93
  const bg = at(backdrop(0).join(''), -200, 0)
  let s = bg + rect(-200, 0, 1680, 720, '#FFE9D742')
  let moshi = full ? at(throne('hero'), 724, 159, 0.148) : at(throne('hero'), 695, 110, 0.176)
  s += moshi + at(surface(0), dx, dy, k)
  let spawns = terrains[0].spawns,
    point = ([x, y]) => [dx + x * k, dy + y * k],
    all = full ? spawns.slice(0, n) : spawns.slice(2, 4)
  let [ax, ay] = point(all[0])
  if (aim) s += aiming(ax, ay)
  let list = lineup(n, expanded)
  for (let j = 0; j < all.length; j++) {
    const [x, y] = point(all[j])
    const z = full ? 0.79 : 1
    if (variant === 'melee') {
      if (j === 0) s += onGround(list[j], ax + 25, ay, z, false, 'melee', 2) + focus(ax + 25, ay, 0)
      else
        s +=
          at(fxArt('melee-maine-coon', 2, 7), ax + 108, ay - 62, 0.89) +
          onGround(list[j], ax + 192, ay - 49, z, true, 'hit', 1, 0, false) +
          at(impactText('バシッ!', 512, 256, '#FFAD55'), ax + 12, ay - 220, 0.35)
      continue
    }
    if (impact && j === 1) {
      s += at(fxArt('explosion-m', 4, 10), x, y - 58, 0.612)
      s += rot(digits('+12%', x + 67, y - 163, 43, 'furie', heat(180)), -9, x + 67, y - 163)
      s += at(outside(1) + at(portrait(cats[2], 'panic', 42), 7, 10), 1146, 255, 1.14)
      continue
    }
    if (j === 1 || j === 4) s += at(fxArt(j === 1 ? 'furie-aura-2' : 'furie-aura-3', 3, 6), x, y - 54 * z, 0.709 * z)
    s += onGround(
      list[j],
      x,
      y,
      z,
      j % 2 === 1,
      aim && j === 0 ? 'aim' : variant === 'move' && !j ? 'walk' : 'idle',
      variant === 'move' && !j ? 2 : 0,
      aim && j === 0 ? -46 : j % 2 === 1 ? -13 : -6
    )
    if (j === 0) s += focus(x, y, 0, !aim && !variant)
    else if (full) s += at(marker(j), x - 14, y - 100, 0.75)
  }
  if (!full && !impact) s += at(bento(1), 1005, dy + 622 * k - 24, 0.34)
  return s
}
const heroes = ['Milo', 'Yuzu', 'Nami', 'Tora', 'Ren', 'Luna']
export function hudTop(ui, n = 2, low = false, impact = false, expanded = false, firstTurnSeconds) {
  const firstTurn = Number.isFinite(firstTurnSeconds)
  let s = '',
    wide = n >= 5,
    cols = n === 4 ? 2 : 3
  for (let j = 0; j < n; j++) {
    let x = 48 + (j % cols) * 224,
      y = 25 + floor(j / cols) * 76
    let cat = lineup(n, expanded)[j]
    s += playerCard(
      x,
      y,
      j,
      firstTurn ? 0 : [72, 231, 124, 3, 300, 65][j],
      firstTurn ? 3 : [3, 2, 2, 1, 1, 3][j],
      firstTurn ? 0 : [0.8, 0.43, 0.48, 0.88, 0.36, 0.91][j],
      j === 0,
      heroes[j],
      firstTurn ? 'neutral' : ['neutral', 'hurt', 'happy', 'angry', 'panic', 'neutral'][j],
      cat
    )
    if (ui) ui.slot('player-' + (j + 1), x, y, 220, 72, { color: players[j], cat: cats[cat].id })
  }
  let xw = wide ? 733 : n === 3 ? 735 : 535
  s +=
    at(fishWind(1), xw, 27) +
    at(windArrow(), xw + 17, 74, 0.68) +
    label('5', xw + 78, 82, 22, WHITE, TITLE, { stroke: 2 })
  let xt = xw + 107
  s +=
    at(dial(low), xt, 24) +
    digits(firstTurn ? firstTurnSeconds : low ? 4 : 18, xt + 42, 63, 45, 'timer', low ? H : S)
  let xo = wide || n === 3 ? 951 : 876,
    step = n > 4 ? 29 : 44
  let scale = n > 4 ? 0.86 : 1
  s += at(
    series(n, (index) => {
      let j = n - index - 1,
        x = j ? 36 + j * step : 35,
        y = 36,
        r = j ? 23 : 33,
        d = cats[lineup(n, expanded)[j]]
      return (
        c(x, y + 1, r, I, 3.8) +
        c(x, y - 2, r, j ? W : H, 3.1) +
        c(x, y - 2, r - 3, 'none', 2.2, players[j]) +
        at(portrait(d, 'neutral', 100), x - r * 0.93, y - r * 0.93 - 2, r * 0.0186)
      )
    }),
    xo,
    31,
    scale
  )
  if (ui) {
    ui.slot('timer', xt, 24, 84, 84)
    ui.slot('wind', xw, 27, 105, 73)
    ui.slot('turn-order', xo, 31, (step * (n - 1) + 68) * scale, 70 * scale)
  }
  // Les zones transparentes portent la cible à 44 points même à 640 × 360.
  const ctrl = (type, x, y) => {
    if (ui) ui.rect(type, x - 44, y - 44, 88, 88)
    return roundButton(x, y, 72) + icon(type, x, y - 3, 42)
  }
  return s + ctrl('pause', 1186, 69) + ctrl(impact ? 'camera-off' : 'camera-on', 1186, 163)
}
const controlLabel = (text, x, y, size = 17, face = BODY, max = 158) =>
  label(text, x, y, size, S, face, { max, line: I, stroke: size >= 20 ? 3.1 : 2.5 })
export function moveDock(ui, { index = 0, held = true, used = false, dx = 64, dy = -6 } = {}) {
  const cat = cats[index],
    state = held ? 'pressed' : 'normal',
    model = strikes[index]
  const x = 205 + (held ? dx : 0),
    y = 545 + (held ? dy : 0)
  const draw = p('M-80 0L-70 -6V6ZM-54 0L-64 -6V6Z', W, 2, I)
  let s =
    op(at(joyBase(), 205, 545, 220 / 280), held ? 0.95 : 0.55) +
    op(at(joyKnob(state), x, y, 96 / 130), held ? 1 : 0.75) +
    at(draw, 205, 674) +
    controlLabel('Glisse le pouce', 225, 674, 15) +
    at(gaugeKi(used ? 0.52 : 0.79), 491, 638) +
    at(strikeButton('aim'), 1168, 390, 100 / 180) +
    controlLabel('狙う · Viser', 1168, 455, 17, BODY, 122) +
    at(moveButton('jump'), 1063, 491, 158 / 90) +
    controlLabel('跳ぶ · Sauter', 1142, 665) +
    at(strikeButton(cat.id, used ? 'disabled' : 'normal'), 945, 570, 130 / 180) +
    controlLabel(model.jp, 945, 650, 22, JP, 178) +
    controlLabel(model.name + (used ? ' · 使用済み' : ' · 気40'), 945, 673, 15, BODY, 184)
  if (ui) {
    ui.rect('joystick', 95, 435, 220, 220)
    ui.rect('aim', 1118, 340, 100, 100)
    ui.rect('jump', 1063, 491, 158, 158)
    if (!used) ui.rect('melee', 880, 505, 130, 130)
    ui.slot('ki', 479, 630, 330, 54)
    ui.slot('base', 95, 435, 220, 220, {
      file: 'ui/hud/joystick-base.png',
      anchor: 'left',
      alpha: held ? 0.95 : 0.55
    })
    ui.slot('knob', x - 48, y - 48, 96, 96, {
      file: 'ui/hud/joystick-knob_' + state + '.png',
      anchor: 'left',
      alpha: held ? 1 : 0.75
    })
    ui.slot('melee', 880, 505, 130, 130, {
      file: 'ui/hud/btn-melee-' + cat.id + '_' + (used ? 'disabled' : 'normal') + '.png',
      cat: cat.id,
      jp: model.jp,
      fr: model.name,
      enabled: !used,
      anchor: 'right'
    })
    ui.slot('jump', 1063, 491, 158, 158, { file: 'ui/hud/jump_normal.png', anchor: 'right' })
    ui.slot('aim', 1118, 340, 100, 100, { file: 'ui/hud/btn-aim_normal.png', anchor: 'right' })
  }
  return s
}
export function hudBottom(ui, n = 2, fresh = false) {
  let s = at(strikeButton('move'), 112, 602, 118 / 180) + controlLabel('移動 · Déplacer', 112, 678, 17, BODY, 129)
  if (ui) {
    ui.rect('move', 53, 543, 118, 118)
    ui.slot('move', 53, 543, 118, 118, { file: 'ui/hud/btn-move_normal.png', anchor: 'left' })
  }
  s += at(toyIcon(cats[0].gun), 1017, 596, 0.585) + at(blossomButton(fresh ? 0 : n === 6 ? 5 : 4), 1117, 582)
  if (ui) {
    ui.rect('weapons', 1017, 596, 94, 94)
    ui.rect('hissatsu', 1117, 582, 112, 112)
  }
  return s
}
export function match(n = 2, aim = false, ui = null, expanded = false) {
  return gameScene(n, aim, false, expanded) + hudTop(ui, n, n === 6, false, expanded) + hudBottom(ui, n)
}
export async function makeMatch() {
  if (show(12, 4)) {
    const ui = ctx(12, 'full', 'Six joueurs avec six races distinctes')
    await ui.finish(match(6, false, ui, true), { players: 6, aiming: false, phase: 4, mode: 'aim' })
  }
  if (!show(12)) return
  await headJP(12, 'あなたの番', 'turn_jp')
  await cut(12, 'turn-banner', 320, 61, brush(0, 0, 320, 61, I))
  await cut(12, 'angle', 68, 40, box(2, 2, 64, 36, 13, I))
  for (let [n, aim, key, desc] of [
    [2, true, '', 'Duel en visée'],
    [6, false, 'six', 'Six joueurs et fin du tour'],
    [4, false, 'four', 'Quatre joueurs en local']
  ]) {
    let ui = ctx(12, key, desc)
    if (aim) ui.rect('aim-handle', 195, 498, 88, 88)
    await ui.finish(match(n, aim, ui), { players: n, aiming: aim, mode: 'aim' })
  }
  for (let used of [false, true]) {
    let variant = used ? 'melee' : 'move'
    const ui = ctx(12, variant, used ? 'Lariat Pelote · coup utilisé' : 'Déplacer · joystick actif')
    const s = gameScene(2, false, false, false, variant) + hudTop(ui, 2) + moveDock(ui, { held: !used, used })
    await ui.finish(s, {
      players: 2,
      aiming: false,
      mode: 'move',
      meleeUsed: used,
      joystick: { floating: true, radius: 78, deadZoneX: 20, xMaxRatio: 0.4, yMinRatio: 0.26, rest: [205, 545] },
      ...(used ? { fighterFrame: 'melee_03', effect: 'melee-maine-coon_03' } : { fighterFrame: 'walk_03' })
    })
  }
  const hit = ctx(12, 'impact', 'Impact et joueur hors champ')
  hit.slot('offscreen', 1146, 255, 82, 73, { color: players[1], cat: cats[2].id })
  hit.slot('furie-delta', 925, 280, 161, 66, { amount: 12 })
  await hit.finish(gameScene(2, false, true) + hudTop(hit, 2, false, true) + hudBottom(hit, 2), {
    players: 2,
    mode: 'aim',
    aiming: false,
    camera: false
  })
}
