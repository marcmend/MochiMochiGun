import {
  I,
  W,
  R,
  P,
  G,
  M,
  C,
  WHITE,
  S,
  H,
  players,
  mix,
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
  clip,
  within,
  spark,
  rays,
  petal,
  pad,
  wave,
  series,
  label,
  TITLE,
  floor
} from '../core.mjs'
import { icon } from '../icons.mjs'
import { brush, panel, navy, crimson, border, muted, slice } from '../common.mjs'
import { phase, arenas, cats } from '../design.mjs'
import { calligraphy, fullPose } from '../characters.mjs'
import { portrait } from '../faces.mjs'
import { toyIcon } from '../toys.mjs'
import { ornament, paperBG, cut, headJP, info, show, ctx, leftBack, stripe, tabTitle, line } from './ui.mjs'
import { vignette } from '../arenas.mjs'
import { phone } from './entry.mjs'
export function backdropCat(fg = R) {
  const base = 'M0 0H830L634 720H0Z'
  let s = p(base, I) + p('M0 0H817L621 720H0Z', G) + p('M0 0H810L614 720H0Z', I)
  s += within(
    'M0 0H806L610 720H0Z',
    rect(0, 0, 810, 720, fg) +
      rays(505, 384, 1000, 900, 20, mix(fg, H, 0.3), 91, 0.06, 0.37, 2.4) +
      c(501, 357, 210, mix(fg, H, 0.19)) +
      c(501, 355, 190, 'none', 5, mix(fg, H, 0.44)) +
      wave(-28, 715, 81, mix(fg, I, 0.12), 7, 3, 4)
  )
  return s
}
function chip(w = 128, active = false, tint = R) {
  const bg = active ? tint : navy
  let s =
    box(2, 7, w - 4, w - 9, 15, I, 3.8) +
    box(2, 2, w - 4, w - 9, 15, bg, 4) +
    box(8, 8, w - 16, w - 21, 10, active ? H : W, 2, active ? I : G)
  return s + clip(box(10, 10, w - 20, w - 24, 8, I), p('M0 114L124 28V149H0Z', active ? G : '#EEC68E'))
}
function verdict(x, y, col) {
  return c(x, y, 16, col, 3) + icon('check', x, y, 26, S)
}
function weight(n = 2) {
  return series(4, (i) => rot(box(i * 27, 1, 22, 18, 4, i < n ? R : '#BBAF9D', 2), -9, i * 27, 10))
}
function pointerHand() {
  return (
    p(
      'M-28 33C-43 22 -61 -9 -46 -15Q-35 -20 -27 -7L-29 -48C-30 -64 -10 -67 -9 -49L-8 -25Q0 -35 10 -24Q23 -30 29 -15Q45 -17 47 1Q54 31 33 45H-17Z',
      S,
      5
    ) +
    ln('M-8 -25V-9M10 -24V-7M29 -17V-4', 4, I) +
    pad(8, 20, 17, P, -12)
  )
}
async function artSelection(id, k = 0, key = '') {
  const local = id === 8,
    full = key === 'full',
    compact = local && !full
  const ui = ctx(id, key, full ? 'Pass & Play à huit chats' : k ? 'Sélection du joueur 2' : info(id).title)
  const j = local ? (k ? 2 : 0) : 1,
    d = cats[j],
    color = players[k]
  const jp = '戦士選択',
    fr = local ? 'Joueur ' + (k + 1) + ', choisis ton chat' : 'Choisis ton chat'
  let s = paperBG('night') + at(backdropCat(color), -200, 0)
  s += leftBack(ui) + stripe('Neko Senshi', 310, 64, 259, 53, I, S, 24)
  s += at(await fullPose(d), 61, 109, 0.451) + e(300, 581, 174, 21, '#44193540')
  s += rot(at(calligraphy(d.jp), 147, 511, 0.5) + stripe(d.name, 298, 633, 365, 75, I, H, 38), -3, 305, 575)
  s += spark(108, 235, 27, G, 3) + spark(498, 140, 21, S, 2) + petal(81, 510, 17, S, -19)
  s += tabTitle(jp, fr, 897, 56, 596, 53)
  let y0 = compact ? 154 : 130,
    w = compact ? 136 : 114,
    space = compact ? 17 : 23
  let xx = compact ? 597 : 635
  for (let j = 0; j < (compact ? 4 : 8); j++) {
    let x = xx + (w + space) * (j % 4),
      y = y0 + (w + 6) * floor(j / 4)
    const occupied = k && j === 0
    s += at(chip(w, j === d.idx, color), x, y)
    let hd = portrait(cats[j], 'neutral', w - 15)
    s += at(hd, x + 8, y + 5)
    if (occupied)
      s +=
        box(x + 1, y + w - 33, 49, 32, 8, players[0], 3) + line('J1', x + 26, y + w - 17, 19, S, 42, 'center', TITLE)
    if (j === d.idx) s += verdict(x + w - 14, y + w - 18, color)
    ui.rect('cat-' + cats[j].id, x, y, w, w)
  }
  let y = compact ? 309 : 378,
    x = 580,
    ww = 624
  s += panel(x, y, ww, compact ? 256 : 194)
  let y1 = y + (compact ? 39 : 31),
    y2 = y + (compact ? 109 : 86),
    y3 = y + (compact ? 193 : 147)
  s +=
    line('Poids', x + 40, y1, 23, muted, 115, 'left') +
    at(weight([4, 2, 2, 2, 4, 3, 3, 1][j]), x + 224, y1 - 9) +
    line(d.weight, x + 573, y1, 25, I, 204, 'right', TITLE)
  s += ln('M' + (x + 37) + ' ' + (y1 + 24) + 'h550', 2.4, border)
  for (let t = 0; t < 2; t++) {
    let cy = t ? y3 : y2,
      sz = compact ? 0.436 : 0.326
    s +=
      at(toyIcon(d.gun, !!t), x + 27, cy - sz * 80, sz) +
      line(t ? 'Hissatsu' : 'Signature', x + (compact ? 116 : 104), cy, 21, t ? crimson : muted, 126, 'left')
    s += line(t ? d.ultName : d.gunName, x + 574, cy, 26, I, 331, 'right', TITLE)
  }
  s += ui.button('accept', 'Valider', 686, 590, 437, 80, 'primary', 'check', 31)
  s += ui.slot('art', 61, 109, 462, 462, { cat: d.id }) + ui.slot('japanese-name', 147, 511, 300, 100)
  await ui.finish(s, { selected: d.id, player: k + 1, duplicatesAllowed: true, phase: full ? 4 : ui.spec.phase })
  if (!k && !full) {
    await headJP(id, jp)
    await cut(id, 'portrait-frame', 128, 128, chip())
    await cut(id, 'portrait-active', 128, 128, chip(128, true, color))
    await cut(id, 'selected', 40, 40, verdict(20, 20, color))
    for (let i = 1; i <= 4; i++) await cut(id, 'weight_' + i, 112, 30, at(weight(i), 3, 5))
  }
}
export async function makeSelection() {
  if (show(7)) await artSelection(7)
  if (show(8, 4)) await artSelection(8, 1, 'full')
  if (show(8)) {
    for (let k = 0; k < 2; k++) await artSelection(8, k, k ? 'next' : '')
    await headJP(8, '交代', 'pass_jp')
    let ui = ctx(8, 'pass', 'Passage du téléphone')
    let s = paperBG('night') + ornament() + tabTitle('交代', 'Passe le téléphone au joueur 2', 640, 98, 760, 88)
    let emblem = rot(brush(0, 0, 222, 84, G) + label('J2', 111, 41, 38, I, TITLE), -4, 111, 42)
    let hand = at(pointerHand(), 191, 178, 1.31, -28)
    s +=
      at(phone(1.38, 90, true), 640, 374) +
      at(hand, 349, 296) +
      mirror(at(hand, 349, 296), 640) +
      at(emblem, 528, 314)
    s +=
      twin(at(icon('move-right', 0, 0, 78, S) + icon('move-right', 50, 0, 78, H), 264, 382), 640) +
      ui.button('continue', 'C’est à moi !', 432, 558, 416, 79, 'primary', 'play', 29)
    await cut(8, 'hand', 160, 160, at(pointerHand(), 80, 87, 1.28, -17))
    await cut(8, 'player-badge', 53, 36, box(2, 2, 49, 32, 8, WHITE, 3))
    await cut(8, 'phone', 202, 356, at(phone(1.27, 0, true), 101, 178))
    await cut(8, 'paint', 222, 84, brush(0, 0, 222, 84, G))
    await cut(8, 'sash', 1680, 720, backdropCat(), false, { source: 'ui/player-sash' })
    await ui.finish(s)
  }
}
export function arenaFrame(sel = false, locked = false) {
  return (
    box(4, 8, 521, 200, 16, I, 4) +
    box(3, 3, 522, 199, 15, sel ? R : navy, 4) +
    box(8, 8, 512, 188, 12, 'none', sel ? 4 : 1.75, sel ? H : S)
  )
}
export async function makeArenaSelection() {
  for (let full of [false, true]) {
    if (!show(9, full ? 4 : 1)) continue
    const ui = ctx(9, full ? 'full' : '', full ? 'Les quatre arènes' : '')
    let s = paperBG('night') + leftBack(ui) + tabTitle('舞台選択', 'Choisis l’arène', 640, 55, 584, 58)
    for (let [i, a] of arenas.entries()) {
      const x = 97 + (i % 2) * 554,
        y = 138 + floor(i / 2) * 221,
        locked = !full && i > 0,
        selected = i === (full ? 1 : 0)
      let graphic = at(vignette(i), 0, -28, 0.411, 0, 0.353)
      graphic = clip(
        box(12, 12, 504, 180, 8, I),
        graphic + (locked ? rect(0, 0, 528, 200, '#12183468') : '') + p('M-2 0H239L176 220H-2Z', I + 'BA')
      )
      if (locked) await cut(9, 'preview_' + a.id, 528, 210, graphic)
      let art =
        arenaFrame(selected) +
        graphic +
        at(calligraphy(a.jp, 800, 240, 205), 11, 39, 0.249) +
        line(a.name, 30, 132, 22, S, 194, 'left', TITLE)
      art += locked ? c(477, 46, 22, I, 2, S) + icon('lock', 477, 45, 34, S) : selected ? verdict(477, 46, R) : ''
      if (!locked) ui.rect(a.id, x, y, 528, 210)
      s += at(art, x, y)
    }
    s += ui.button('select', 'Valider', 451, 593, 378, 78, 'primary', 'check', 30)
    if (!full) {
      await headJP(9, '舞台選択')
      for (let [k, state] of ['normal', 'active', 'locked'].entries())
        await cut(
          9,
          'thumb_' + state,
          530,
          212,
          arenaFrame(k === 1) +
            (k === 2
              ? box(12, 12, 504, 180, 8, '#12183468') + c(477, 46, 22, I, 2, S) + icon('lock', 477, 45, 34, S)
              : '')
        )
      await cut(9, 'label', 245, 210, p('M0 0H239L176 210H0Z', I + 'BA'))
    }
    await ui.finish(s, {
      locked: full ? [] : arenas.slice(1).map((a) => a.id),
      selected: arenas[full ? 1 : 0].id,
      phase: full ? 4 : 1
    })
  }
}
