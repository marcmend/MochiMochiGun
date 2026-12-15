// Épreuve interactive entièrement locale. Elle n'embarque que les rectangles utilisés par la démo.
import {
  CACHE,
  SRC,
  I,
  W,
  H,
  S,
  R,
  G,
  rect,
  box,
  at,
  p,
  c,
  series,
  ln,
  seed,
  op,
  wave,
  read,
  write,
  get,
  render,
  saveRaw,
  pngRead,
  blank,
  place
} from '../art/core.mjs'
import { pack } from '../art/atlas.mjs'
import { cats } from '../art/design.mjs'
import { backdrop } from '../art/arenas.mjs'
import { strikes } from '../art/melee.mjs'
import path from 'node:path'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const dir = path.join(SRC, 'gallery/mobile'),
  cache = path.join(CACHE, 'move/lab')
const source = (file) => read(path.join(dir, 'melee.' + file)).toString()
const dataUri = (file) => 'data:image/png;base64,' + read(file).toString('base64')
const png = async (name, data) => {
  const file = path.join(cache, name + '.png')
  await saveRaw(file, data)
  return dataUri(file)
}
const sprites = {}
const add = (name, file) => {
  sprites[name] = dataUri(file)
}
const allowed = ['idle', 'aim', 'walk', 'melee', 'jump-start', 'jump-air', 'jump-land']
async function posePage(cat) {
  const prefix = 'cats/' + cat.id + '/',
    root = prefix + cat.id
  let sheet = get(root + '.json').frames,
    data = await pngRead(root + '.png'),
    meta = get(root + '.meta.json')
  let clips = Object.fromEntries(Object.entries(meta.animations).filter(([id]) => allowed.includes(id)))
  let chosen = Object.values(clips).flatMap((a) => a.frames)
  let frames = chosen.map((name) => {
    const f = sheet[name],
      a = f.spriteSourceSize
    return { name, raw: { w: 256, h: 256 }, cut: [a.x, a.y, a.w, a.h] }
  })
  let [page] = pack(frames, { maxWidth: 1136, pad: 2, one: true })
  const raw = blank(page.w, page.h),
    hash = {}
  for (let key of chosen) {
    let { x, y, w, h } = sheet[key].frame,
      { frame: q, spriteSourceSize: b } = page.frames[key]
    place(raw, data, q.x, q.y, [x, y, w, h])
    hash[key] = [q.x, q.y, w, h, b.x, b.y, ...meta.gunAnchor[key]]
  }
  sprites[cat.id] = await png(cat.id, raw)
  add('icon-' + cat.id, prefix + 'icon.png')
  add('prop-' + cat.id, 'guns/signature/' + cat.gun + '.png')
  return {
    ...strikes[cat.idx],
    nameFr: cat.name,
    hash,
    clips,
    prop: get('guns/guns.meta.json')[cat.gun],
    origin: meta.origin,
    impact: meta.meleeHitFrame
  }
}
const stage = () => {
  const rng = seed(721)
  const boards = series(23, (i) => {
    let x = 80 * i - 40
    return at(
      ln('M0 0L-9 37', 3, I) +
        p('M3 0L15 0L-5 36L-7 36Z', '#DE7A4D') +
        ln('M10 15L63 13M37 24L48 25', 2.4, '#D58451') +
        c(22, 9, 2.2, I),
      x,
      509
    )
  })
  const panel =
    rect(0, 506, 1680, 214, I) +
    rect(0, 552, 1680, 170, '#242444') +
    op(wave(0, 590, 44, '#4B4A7A', 21, 5, 2), 0.54) +
    rect(0, 551, 1680, 9, '#792D38') +
    rect(0, 508, 1680, 35, '#E89E63') +
    boards +
    rect(0, 508, 1680, 4, '#FFE29A') +
    rect(0, 542, 1680, 3, '#FFD794') +
    rect(0, 549, 1680, 4, R) +
    rect(0, 556, 1680, 2, '#FC9662')
  return (
    at(backdrop(0).join(''), 0, 12) +
    rect(0, 0, 1680, 506, '#FFF1C357') +
    series(16, () =>
      at(
        p('M-3 -8Q-12 0 0 7Q11 -2 5 -8L1 -3Z', '#FFE0D7', 1.3, '#D67C85'),
        50 + rng() * 1580,
        120 + rng() * 366,
        0.55 + rng() * 0.75,
        rng() * 220
      )
    ) +
    panel +
    rect(0, 0, 1680, 123, I) +
    rect(0, 121, 1680, 4, G)
  )
}
const actors = []
for (let d of cats) actors.push(await posePage(d))
const vfx = get('vfx/vfx.animations.json')
const page = vfx.pages.find((p) => p.keys.includes('melee-whiff_01'))
const effects = Object.fromEntries(Object.entries(vfx.animations).filter(([id]) => id.startsWith('melee-')))
const atlas = get('vfx/' + page.json)
const effectsHash = Object.fromEntries(
  page.keys.map((name) => {
    const { frame: r, spriteSourceSize: b } = atlas.frames[name]
    return [name, [r.x, r.y, r.w, r.h, b.x, b.y]]
  })
)
add('fx', 'vfx/' + page.image)
add('brand', 'branding/logo_small.png')
const hud = get('ui/hud/hud.json').controls
for (let item of [hud.move, hud.aim, 'jump', ...actors.map((a) => hud.melee[a.id].button)])
  for (let state of hud.states) add(item + '_' + state, 'ui/hud/' + item + '_' + state + '.png')
for (let item of ['joystick-base', 'joystick-knob_pressed', 'joystick-knob_normal'])
  add(item, 'ui/hud/' + item + '.png')
sprites.scene = await png('lab', await render(3360, 1440, stage(), { vb: [0, 0, 1680, 720], crisp: true }))
const styles = read('fonts/fonts.css')
  .toString()
  .split('\n')
  .filter((l) => l.includes('dela-gothic') || l.includes('rounded-1c-bold') || l.includes('yuji-'))
  .join('\n')
  .replace(
    /url\("\.\/(.*?\.woff2)"\)/g,
    (_, name) => 'url("data:font/woff2;base64,' + read('fonts/' + name).toString('base64') + '")'
  )
const assets = 'const kit=' + JSON.stringify({ actors, hud, effects, effectsHash, sprites }) + ';'
const interaction = source('js')
new vm.Script(assets + '\n' + interaction)
const pageHtml = source('html')
  .replace('/*STYLE*/', () => styles + '\n' + source('css'))
  .replace('/*DATA*/', () => assets)
  .replace('/*DEMO*/', () => interaction)
assert(!/https?:\/\//.test(pageHtml))
write(path.join(SRC, 'livraisons', 'deplacement-melee.html'), pageHtml)
console.log('Aperçu de la mêlée', Buffer.byteLength(pageHtml), 'octets')
