import { rolldown } from 'rolldown'
import fs from 'node:fs'
import path from 'node:path'
import { get, read, save, write, SRC, WHITE } from '../art/core.mjs'
import { inventory } from '../art/ui/ui.mjs'
import { arenas, cats, anims, judgments } from '../art/design.mjs'
import { person } from '../art/people.mjs'
const folder = path.join(SRC, 'gallery')
fs.mkdirSync(path.join(folder, 'heads'), { recursive: true })
const toGallery = (file, data) => write(path.join(folder, file), data)
if (!process.argv.includes('--bundle')) {
  const files = get('manifest.json').assets.map(({ sha256, ...item }) => item)
  const wear = get('cats/accessories/accessories.json')
  const entry = {
    files,
    wear,
    inventory,
    cats,
    anims,
    judgments,
    arenas: arenas.map((a) => ({
      ...a,
      config: get('arenas/' + a.id + '/scene.json'),
      starts: get('arenas/' + a.id + '/spawns.json')
    })),
    meta: get('guns/guns.meta.json'),
    gear: get('guns/catalog.json'),
    bubbles: get('kawaii-cam/frames.json'),
    overlays: get('kawaii-cam/overlays.json'),
    presets: get('kawaii-cam/presets.json'),
    sounds: get('audio/catalog.json').groups,
    lettering: get('vfx/sfx-text/index.json'),
    screens: [],
    sheets: {},
    sets: {}
  }
  let data = {}
  for (let d of cats) {
    const k = 'cats/' + d.id + '/'
    d.dir = k
    d.config = get(k + 'customization.json')
    d.rig = get(k + d.id + '.meta.json')
  }
  for (let e of files) {
    if (e.type === 'model') data[e.path] = read(e.path).toString('base64')
    if (e.type === 'atlas' && !/\/(fur|details)/.test(e.path)) {
      const records = get(e.json).frames
      entry.sheets[e.path] = Object.fromEntries(
        Object.entries(records).map(([id, f]) => {
          let { frame: r, spriteSourceSize: b, sourceSize: s } = f
          return [id, [r.x, r.y, r.w, r.h, b.x, b.y, s.w, s.h]]
        })
      )
    }
    if (e.path.endsWith('.animations.json')) {
      let { pages, animations } = get(e.path)
      let base = e.path.slice(0, -'.animations.json'.length),
        dir = path.posix.dirname(e.path)
      entry.sets[base] = { animations, pages: pages.map((pg) => path.posix.join(dir, pg.image)) }
    }
    if (e.path.includes('/layout') && e.type === 'json') entry.screens.push({ ...get(e.path), json: e.path })
  }
  entry.screens.sort(
    (a, b) =>
      a.screen - b.screen ||
      ([11, 24].includes(a.screen) ? 0 : a.mockup.length - b.mockup.length) ||
      a.mockup.localeCompare(b.mockup)
  )
  for (let i = 0; i < 3; i++)
    for (let mode of ['kawaii', 'natural', 'shriek', 'cry', 'laugh']) {
      const s = person(i, mode)
      const edge = s
        .replace(/(stroke|fill)="#[a-fA-F0-9]+"/g, '$1="' + WHITE + '"')
        .replace(/stroke-width="([0-9.]+)"/g, (_, n) => 'stroke-width="' + (Number(n) + 18) + '"')
      await save(path.join(folder, 'heads', i + '-' + mode), 768, 768, edge + s, {
        vb: [0, 0, 512, 512],
        crisp: true
      })
    }
  toGallery('data.js', 'window.MOSHI=' + JSON.stringify(entry) + ';\n')
  toGallery('models.js', 'window.MODELS=' + JSON.stringify(data) + ';\n')
  // Les seules textures dont la galerie lit les valeurs pixel par pixel sont intégrées.
  const tint = files.filter(
    (e) =>
      e.path.endsWith('/fur_calico.png') ||
      (e.path.startsWith('kawaii-cam/') &&
        Object.values(entry.overlays).some((d) => d.tintable && d.file === path.basename(e.path)))
  )
  toGallery(
    'tints.js',
    'window.COLORS=' +
      JSON.stringify(
        Object.fromEntries(tint.map((a) => [a.path, 'data:image/png;base64,' + read(a.path).toString('base64')]))
      ) +
      ';\n'
  )
  const fontStyles = read('fonts/fonts.css')
    .toString()
    .split('\n')
    .filter((l) => !l.includes('Yuji'))
    .join('\n')
  toGallery(
    'fonts.css',
    fontStyles.replace(
      /url\("\.\/(.*?\.woff2)"\)/g,
      (_, file) => 'url("data:font/woff2;base64,' + read('fonts/' + file).toString('base64') + '")'
    )
  )
  console.log(entry.screens.length, 'maquettes', Object.keys(entry.sheets).length, 'planches principales')
}
if (!process.argv.includes('--data')) {
  const bundle = await rolldown({ input: path.join(folder, 'main.mjs'), platform: 'browser' })
  await bundle.write({
    format: 'iife',
    minify: true,
    file: path.join(folder, 'atelier.js'),
    comments: { legal: true }
  })
  await bundle.close()
  toGallery('LICENSE-three.txt', fs.readFileSync(path.join(SRC, 'node_modules/three/LICENSE')))
}
