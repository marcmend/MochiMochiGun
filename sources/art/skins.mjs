import { json, render, saveRaw, blank, get } from './core.mjs'
import { cats, masks } from './design.mjs'
import { actorFrame } from './characters.mjs'
import { pngRead } from './core.mjs'
const ink = (data, i) => data[i] === 1 && data[i + 2] === 3
const atlasName = (t) => (t === 'uni' ? 'fur' : 'fur_' + t)
async function layer(file, atlas, data) {
  await saveRaw(file + '.png', data)
  json(file + '.json', { ...atlas, meta: { ...atlas.meta, image: file.split('/').pop() + '.png' } })
}
// Les coordonnées du plan de coupe de base sont communes à toutes les variantes.
// La silhouette résulte du masque d'alpha original. Aucun motif ne peut sortir du contour.
export async function makeSkin(d) {
  const dir = 'cats/' + d.id + '/',
    root = dir + d.id
  const atlas = get(root + '.json'),
    raw = await pngRead(root + '.png')
  const details = blank(raw.w, raw.h),
    mask = blank(raw.w, raw.h)
  let layers = {},
    totals = {}
  for (let pattern of masks) {
    const first = pattern === 'uni',
      key = atlasName(pattern),
      fur = mask
    let count = 0,
      unexpected = 0
    for (let [name, f] of Object.entries(atlas.frames)) {
      let [anim, frame] = name.split('_'),
        i = Number(frame) - 1
      let { x, y, w, h } = f.spriteSourceSize
      const buf = (await render(256, 256, actorFrame(d, anim, i, pattern).art, { crisp: true })).data
      for (let j = 0; j < h; j++) {
        let src = (x + (y + j) * 256) * 4,
          dst = (f.frame.x + (f.frame.y + j) * raw.w) * 4
        for (let k = 0; k < w; k++, dst += 4, src += 4) {
          if (!raw.data[dst + 3]) continue
          if (!first && !fur.data[dst + 3]) continue
          if (ink(buf, src)) {
            let gray = buf[src + 1]
            fur.data[dst] = fur.data[dst + 1] = fur.data[dst + 2] = gray
            fur.data[dst + 3] = 255
            count++
          } else if (first) {
            const pix = buf.readUInt32BE(src) || raw.data.readUInt32BE(dst)
            details.data.writeUInt32BE(pix, dst)
          } else {
            unexpected++
          }
        }
      }
    }
    if (unexpected) throw Error('Zone non teintable sur le pelage ' + pattern + ' de ' + d.id + ' ' + unexpected)
    layers[pattern] = { image: key + '.png', json: key + '.json' }
    totals[pattern] = [count, unexpected]
    await layer(dir + key, atlas, fur)
  }
  await layer(dir + 'details', atlas, details)
  json(dir + 'customization.json', {
    fur: layers.uni,
    details: { image: 'details.png', json: 'details.json' },
    patterns: layers,
    source: d.id + '.json',
    meta: d.id + '.meta.json',
    frameSize: [256, 256],
    origin: [128, 224],
    order: ['fur', 'details', 'accessory'],
    tint: 'multiply',
    detailTint: false,
    head: 'headTransform',
    swatches: [d.fur, '#FFAFC2', '#E7BF8E', '#7DCBEB', '#BCB4FA', '#FFAA69', '#88D7B5'],
    calico: { 106: '#5B4052', 172: '#C8866A', 184: '#E9873F', 227: '#FFF2E5', 253: '#FFFFFF' }
  })
  console.log('Pelages', d.id, JSON.stringify(totals))
}
export async function makeSkins() {
  for (let d of cats) await makeSkin(d)
}
