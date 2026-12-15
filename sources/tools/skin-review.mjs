import { cats, masks } from '../art/design.mjs'
import { get, pngRead, blank, place, saveRaw, preview, SRC } from '../art/core.mjs'
import { deepEqual } from 'node:assert'
import path from 'node:path'
export async function inspectSkins() {
  const sheet = blank(6 * 256, 8 * 256)
  let checks = []
  for (let d of cats) {
    let dir = 'cats/' + d.id + '/',
      root = dir + d.id
    const frame = get(root + '.json').frames.idle_01,
      details = await pngRead(dir + 'details.png'),
      base = await pngRead(root + '.png'),
      meta = get(dir + 'customization.json')
    let { x, y, w, h } = frame.frame,
      { x: sx, y: sy } = frame.spriteSourceSize
    let getCell = (data, index) => {
      let cw = blank(256, 256)
      cw.data.fill(Buffer.from((index + d.idx) % 2 ? 'FDE7CEFF' : 'BAD2EAFF', 'hex'))
      for (let i = 0; i < h; i++)
        for (let j = 0; j < w; j++) {
          let source = ((i + y) * 2048 + x + j) * 4,
            dest = ((i + sy) * 256 + j + sx) * 4
          if (data.data[source + 3]) cw.data.writeUInt32BE(data.data.readUInt32BE(source), dest)
        }
      place(sheet, cw, index * 256, d.idx * 256)
    }
    getCell(base, 0)
    let n = 0
    for (let [i, id] of masks.entries()) {
      let item = meta.patterns[id],
        layer = await pngRead(dir + item.image)
      deepEqual(get(dir + item.json).frames, get(root + '.json').frames)
      const tint = Buffer.from(['FFA371', '99D8FF', 'CBBAFF', 'FFFFFF', 'F0C67B'][i], 'hex')
      for (let k = 0; k < layer.data.length; k += 4) {
        let fg = details.data[k + 3],
          bg = layer.data[k + 3],
          oc = base.data[k + 3]
        if (fg + bg !== oc) throw Error('Superposition incorrecte ' + d.id + ' ' + k)
        if (!oc) continue
        n++
        if (fg) {
          layer.data.writeUInt32BE(details.data.readUInt32BE(k), k)
          continue
        }
        let g = layer.data[k]
        if (g !== layer.data[k + 1] || g !== layer.data[k + 2] || g < 70) throw Error('Teinte ' + d.id + ' ' + k)
        if (id === 'calico' && meta.calico[g])
          layer.data.writeUInt32BE(parseInt(meta.calico[g].slice(1) + 'FF', 16), k)
        else for (let j = 0; j < 3; j++) layer.data[k + j] = Math.round((g * tint[j]) / 255)
      }
      getCell(layer, i + 1)
    }
    checks.push({
      cat: d.id,
      patterns: masks.length,
      framesPerPattern: Object.keys(get(root + '.json').frames).length,
      verifiedOpaquePixels: n
    })
  }
  await saveRaw(path.join(SRC, 'previews', 'pelages.png'), sheet)
  await preview(path.join(SRC, 'previews', 'pelages.png'), 742, 'coats')
  return checks
}
if (import.meta.url.endsWith('/' + process.argv[1]?.split('/').pop())) console.log(await inspectSkins())
