import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { OUT, read, get, json } from '../art/core.mjs'
import { inventory } from '../art/ui/ui.mjs'
import { cats, arenas, judgments } from '../art/design.mjs'
export function walk(root, base = root) {
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((ent) => !ent.name.startsWith('.'))
    .flatMap((ent) => {
      let p = path.join(root, ent.name)
      return ent.isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join('/')]
    })
}
export const sha = (b) => createHash('sha256').update(b).digest('hex')
const judgements4 = judgments.filter((j) => j.phase === 4).map((j) => j.id)
export function phaseOf(f, catg) {
  const [group, sub, kind, file] = f.split('/'),
    id = path.basename(f).split('.')[0]
  if (group === 'mockups')
    return /-(?:full|dress|teams)\.png$/.test(sub) && !sub.startsWith('25-')
      ? 4
      : inventory[Number(sub.slice(0, 2)) - 1].phase
  if (group === 'cats') {
    if (sub === 'accessories' || /^(fur|details|customization|coats|layers|skins)/.test(kind)) return 4
    let cat = cats.find((c) => c.id === sub)
    if (cat?.phase === 4) return 4
    return kind.startsWith('reaction_') ? 2 : 1
  }
  if (group === 'arenas') return arenas.find((a) => a.id === sub).phase
  if (group === 'kawaii-cam') return 2
  if (group === 'audio') return 4
  if (group === 'ui' && sub === 'hud' && id.startsWith('btn-melee-'))
    return cats.find((d) => id.startsWith('btn-melee-' + d.id + '_')).phase
  if ((group === 'guns' && kind) || (group === 'ui' && sub === 'icons' && kind.startsWith('gun_')))
    return catg[id.replace(/^gun_/, '')]?.phase || 1
  if (group === 'projectiles') return Object.values(catg).find((g) => g.id === id)?.phase || 1
  if (
    group === 'moshi' &&
    sub === '2d' &&
    (id === 'moshi_paw' ||
      (judgements4.includes(id.slice('moshi_judgment_'.length)) && id.startsWith('moshi_judgment_')))
  )
    return 4
  if (group === 'ui' && sub === 'screens') {
    if (kind !== 'system' && /^(layout_(?:full|dress|teams)|dress-.*)$/.test(id)) return 4
    if (kind === 'hissatsu' && cats.find((d) => 'title_' + d.ult === id)?.phase === 4) return 4
    if (kind === 'judgment' && (id === 'sushi-bonus' || judgements4.includes(id.replace(/^(icon|title)_/, ''))))
      return 4
    return inventory.find((r) => r.slug === kind).phase
  }
  return 1
}
export function generate() {
  const files = walk(OUT)
    .filter((f) => f !== 'manifest.json')
    .sort()
  const paths = new Set(files)
  const gear = get('guns/catalog.json')
  let used = new Set()
  const assets = files.map((f) => {
    const ext = path.extname(f),
      name = f.slice(0, -ext.length),
      data = read(f)
    let type = {
      '.png': 'image',
      '.svg': 'svg',
      '.glb': 'model',
      '.mp3': 'audio',
      '.ogg': 'audio',
      '.json': 'json',
      '.woff2': 'font',
      '.css': 'stylesheet',
      '.txt': 'license',
      '.fnt': 'bitmap-font'
    }[ext]
    if (!type) throw Error('Type inconnu ' + f)
    let a = { path: f, type, phase: phaseOf(f, gear) }
    if (ext === '.png') {
      a.width = data.readUInt32BE(16)
      a.height = data.readUInt32BE(20)
      if (f.startsWith('mockups/')) a.usage = 'reference'
      if (paths.has(name + '.json')) {
        let document = get(name + '.json')
        if (document.frames && document.meta?.size) {
          a.type = 'atlas'
          a.json = name + '.json'
        }
        if ('left' in document && 'right' in document && 'top' in document && 'bottom' in document)
          a.margins = name + '.json'
      }
      if (paths.has(name + '.meta.json')) a.meta = name + '.meta.json'
      if (paths.has(name + '.animations.json')) a.animations = name + '.animations.json'
      if (paths.has(name + '.fnt')) a.font = name + '.fnt'
      if (paths.has(name + '.svg')) a.svg = name + '.svg'
      if (name.startsWith('guns/signature/') || name.startsWith('guns/basket/')) a.meta = 'guns/guns.meta.json'
    }
    if (ext === '.glb') {
      let gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
      a.triangles = gltf.scenes[0].extras.triangles
      a.clips = gltf.animations?.map((c) => c.name) || []
    }
    if (ext === '.fnt') a.image = name + '.png'
    if (ext === '.json' && name.split('/').at(-1).startsWith('layout')) used.add(get(f).mockup)
    a.bytes = data.length
    a.sha256 = sha(data)
    return a
  })
  for (let f of used) if (!paths.has(f)) throw Error('Maquette absente ' + f)
  let manifest = { version: '1.0', assets }
  json('manifest.json', manifest)
  return manifest
}
export function budget(a) {
  let sum = (items) => items.reduce((b, c) => b + c.bytes, 0)
  let b = {}
  for (let phase of [1, 2, 3, 4]) {
    let p = a.filter((e) => e.phase === phase)
    if (p.length) {
      let png = p.filter((e) => e.path.endsWith('.png')),
        refs = png.filter((e) => e.usage === 'reference')
      b[phase] = {
        files: p.length,
        bytes: sum(p),
        pngCount: png.length,
        pngBytes: sum(png),
        runtimePngBytes: sum(png) - sum(refs),
        referencePngBytes: sum(refs),
        references: refs.length
      }
    }
  }
  return b
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(budget(generate().assets))
