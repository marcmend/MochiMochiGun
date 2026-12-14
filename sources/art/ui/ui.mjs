import {
  I,
  R,
  P,
  G,
  M,
  S,
  H,
  min,
  max,
  tx,
  p,
  ln,
  c,
  rect,
  at,
  rot,
  spark,
  sakura,
  wave,
  series,
  label,
  JP,
  TITLE,
  BODY,
  sticker,
  save,
  json,
  nm,
  round,
  SRC,
  blank,
  place,
  render,
  saveRaw
} from '../core.mjs'
import { lantern } from '../motifs.mjs'
import { icon } from '../icons.mjs'
import { tileButton, roundButton, brush, paper, crimson, muted, slice } from '../common.mjs'
import { haze, cloud } from '../scenery.mjs'
import { phase } from '../design.mjs'
import { calligraphy } from '../characters.mjs'
import path from 'node:path'
export const inventory = [
  ['desktop', 'Accès sur mobile'],
  ['rotate', 'Tourne ton téléphone'],
  ['title', 'Écran titre'],
  ['menu', 'Menu principal'],
  ['room', 'Créer ou rejoindre', 3],
  ['lobby', 'Salon', 3],
  ['selection', 'Choix du chat', 3],
  ['pass-play', 'Pass & Play'],
  ['arena', 'Choix de l’arène'],
  ['loading', 'Chargement'],
  ['intro', 'Présentation du combat'],
  ['hud', 'Interface de combat'],
  ['weapons', 'Panier'],
  ['judgment', 'Jugement de Moshi'],
  ['vote', 'Vote de Moshi', 3],
  ['hissatsu', 'Hissatsu'],
  ['ring-out', 'Éjection'],
  ['kawaii-cam', 'Kawaii Cam', 2],
  ['pause', 'Pause'],
  ['settings', 'Réglages'],
  ['permission', 'Autorisation caméra', 2],
  ['victory', 'Victoire'],
  ['best-of', 'Meilleures réactions', 2],
  ['tutorial', 'Comment jouer', 4],
  ['system', 'Messages du système', 3]
].map(([slug, title, phase = 1], i) => ({ slug, title, phase, id: i + 1 }))
export const info = (n) => inventory[n - 1]
export const show = (id, delivery = info(id).phase) =>
  (!phase || phase === delivery) && (!process.env.SCREENS || process.env.SCREENS.split(',').includes(String(id)))
export const root = (n) => 'ui/screens/' + info(n).slug + '/'
export function titleJp(str, w = 640, h = 160) {
  return calligraphy(str, w, h, h * 0.84)
}
export async function cut(id, name, w, h, s, one = false, opts = {}) {
  let file = root(id) + name
  let z = one ? 1 : 2
  await save(file, w * z, h * z, s, { vb: [0, 0, w, h], crisp: true, ...opts })
  return file + '.png'
}
export async function headJP(id, txt, name = 'title_jp', w = 714, h = 156) {
  return cut(id, name, w, h, titleJp(txt, w, h), true)
}
export async function nine(id, name, w, h, body, margin = 48) {
  await cut(id, name, w, h, body)
  let [left, right, top, bottom] = Array.isArray(margin) ? margin : Array(4).fill(margin)
  if (left + right >= w * 2 || top + bottom >= h * 2) throw Error('9-slice trop petit')
  json(root(id) + name + '.json', { left, right, top, bottom })
}
export function line(text, x, y, size, fill = I, w, align = 'center', face = BODY, opt = {}) {
  return label(text, x, y, size, fill, face, { max: w, align, ...opt })
}
export function centered(txt, x, y, size = 25, col = I, maxWidth = 370) {
  return line(txt, x, y, size, col, maxWidth, 'center', TITLE)
}
export function stripe(text, cx, cy, w, h = 51, fill = I, col = S, sz = 23, face = TITLE, a = -3) {
  return rot(
    brush(cx - w / 2, cy - h / 2, w, h, fill) +
      line(text, cx, cy - 1, sz, col, w * 0.84, 'center', face, { skew: -5 }),
    a,
    cx,
    cy
  )
}
export function tabTitle(jp, fr, x = 640, y = 65, width = 590, sz = 62) {
  const bw = min(width, max(208, fr.length * 13 + 62))
  return (
    sticker(jp, x, y, sz, S, JP, width, 4.7, I, G, -5) + stripe(fr, x, y + sz * 0.78, bw, 40, R, S, 21, TITLE, -1.7)
  )
}
export function caption(jp, fr, x, y, width = 550, size = 48) {
  return (
    line(jp, x, y, size, I, width, 'center', JP, { stroke: 0.75 }) +
    line(fr, x, y + size * 0.87, size * 0.47, crimson, width, 'center', TITLE)
  )
}
export function cloudBoard(theme = 'paper') {
  let night = theme === 'night',
    dawn = theme === 'dawn'
  let bg = night ? '#252344' : dawn ? '#E1493F' : '#FFDF9F'
  let shadow = night ? '#3A3974' : dawn ? '#B93440' : '#F5BB7B'
  let f = night ? '#414083' : dawn ? '#ED674B' : '#FFE8BA'
  let s =
    rect(0, 0, 1680, 720, bg) +
    c(832, 339, 450, night ? '#323165' : dawn ? '#F85F45' : '#FFEBBD') +
    c(832, 339, 401, 'none', 7, f)
  s += haze(247, 157, 0.82, shadow) + haze(1431, 86, 1.43, shadow) + haze(1039, 601, 0.61, f)
  s += cloud(216, 376, 1.14, f, shadow, true) + cloud(1401, 423, 1.48, f, shadow, true)
  s += p('M0 530L160 478L402 642L603 581L877 695L1037 627L1236 663L1680 458V720H0Z', shadow)
  s += wave(-34, 683, 72, night ? '#545098' : dawn ? '#D44745' : '#FFE0A4', 13, 3, 3.8)
  if (night) s += series(26, (i) => spark((i * 417 + 63) % 1680, (i * 331) % 635, i % 3 ? 5 : 10, i % 4 ? H : S))
  else
    s +=
      sakura(107, 75, 140, shadow, 0, bg, f, -16) +
      sakura(1529, 557, 172, shadow, 0, bg, f, 15) +
      sakura(1508, 376, 55, f, 0, shadow, bg, 9)
  return s
}
export function paperBG(theme) {
  return at(cloudBoard(theme), -200, 0)
}
export function hanging(x, y, k = 1, txt = '猫', col = R) {
  return ln('M' + x + ' -12V' + y, 4, I) + lantern(x, y, k, col, 5, txt)
}
export function ornament() {
  return (
    hanging(76, 123, 0.88) +
    hanging(192, 57, 0.53, '桜', P) +
    hanging(1204, 123, 0.88) +
    hanging(1088, 57, 0.53, '桜', P)
  )
}
export function ctx(id, key = '', desc = '', stage = '') {
  const spec = info(id),
    w = id === 1 ? 1920 : id === 2 ? 720 : 1280,
    h = id === 1 ? 1080 : id === 2 ? 1280 : 720,
    q = id <= 2 ? 1 : 2
  const name = nm(id) + stage + '-' + spec.slug + (key ? '-' + key : ''),
    file = 'mockups/' + name + '.png',
    actions = {},
    visuals = {},
    slots = {}
  const rectOf = (id, x, y, width, height) => {
    // Garder le dessin centré dans une cible de 44 px CSS dès 640 × 360.
    // Près d'un bord, élargir vers l'intérieur de la zone sûre.
    const r = [x, y, width, height].map(tx)
    if (width < 44 || height < 44 || x < 48 || y < 24 || x + width > w - 48 || y + height > h - 24)
      throw Error('Hors zone sûre ' + name + ' ' + id + ' ' + r)
    if (actions[id]) throw Error('Commande dupliquée ' + name + ' ' + id)
    const bw = max(width, 88),
      bh = max(height, 88)
    const bx = min(w - 48 - bw, max(48, x + (width - bw) / 2))
    const by = min(h - 24 - bh, max(24, y + (height - bh) / 2))
    if (bw !== width || bh !== height) visuals[id] = r
    actions[id] = [bx, by, bw, bh].map(tx)
    return ''
  }
  const button = (act, txt, x, y, bw, bh = 62, type = 'primary', ico = null, sz = 24, off = false) => {
    if (!off) rectOf(act, x, y, bw, bh)
    const fg = off ? '#685D68' : type === 'primary' ? S : I,
      cy = y + bh / 2 - 3,
      space = ico ? 39 : 0
    let body = tileButton(x, y, bw, bh, type, off ? 'disabled' : 'normal')
    if (ico) body += icon(ico, x + bh * 0.58, cy, min(39, bh * 0.57), fg, G)
    let style = { skew: -2 }
    let col = type === 'primary' && !off ? crimson : fg
    body += line(txt, x + bw / 2 + space * 0.35, cy, sz, fg, bw - 44 - space, 'center', TITLE, {
      ...style,
      stroke: type === 'primary' && !off ? 0.65 : 0,
      line: col
    })
    return body
  }
  const roundel = (act, type, cx, cy, sz = 62, off = false) => {
    if (!off) rectOf(act, cx - sz / 2, cy - sz / 2, sz, sz)
    return (
      roundButton(cx, cy, sz, type === 'close' ? 'close' : 'round', off ? 'disabled' : 'normal') +
      (type === 'close' ? '' : icon(type, cx, cy - 3, sz * 0.6, off ? muted : I))
    )
  }
  const slot = (k, x, y, width, height, extra = {}) => {
    slots[k] = { rect: [x, y, width, height].map(tx), ...extra }
    return ''
  }
  async function finish(s, extra = {}) {
    let bytes
    if (id > 2) {
      // Utiliser le même rendu aux deux ratios pour que la zone jouable reste identique.
      const scene = await render(3360, 1440, s, { vb: [-200, 0, 1680, 720], crisp: true })
      for (let p = 3; p < scene.data.length; p += 4)
        if (scene.data[p] !== 255) throw Error('Vide dans le débord de ' + name + ' au pixel ' + (p - 3) / 4)
      if (!process.env.ART_OUTPUT) await saveRaw(path.join(SRC, 'gallery', 'wide', name + '.png'), scene)
      const central = blank(2560, 1440)
      place(central, scene, 0, 0, [400, 0, 2560, 1440])
      bytes = await saveRaw(file, central)
    } else bytes = await save(file.slice(0, -4), w * q, h * q, s, { vb: [0, 0, w, h], crisp: true })
    const meta = {
      screen: id,
      name: desc || spec.title,
      phase: spec.phase,
      mockup: file,
      canvas: [w, h],
      pixelRatio: q,
      safe: [48, 24, w - 96, h - 48],
      actions,
      ...(Object.keys(visuals).length ? { visuals } : {}),
      slots,
      ...extra
    }
    json(root(id) + 'layout' + (stage ? '_' + stage : '') + (key ? '_' + key : '') + '.json', meta)
    console.log(name, bytes, 'octets', Object.keys(actions).length, 'cibles')
  }
  return { id, spec, actions, slots, w, h, q, file, rect: rectOf, slot, button, roundel, finish }
}
export const leftBack = (ui) => ui.roundel('back', 'back', 84, 62, 70)
export const rightClose = (ui) => ui.roundel('close', 'close', 1196, 62, 70)
export async function basics() {
  if ((phase === 0 || phase === 1) && !process.env.SCREENS) {
    for (let theme of ['night', 'paper', 'dawn'])
      await save('ui/common/bg-' + theme, 3360, 1440, cloudBoard(theme), {
        vb: [0, 0, 1680, 720],
        source: 'ui/bg-' + theme
      })
  }
}
