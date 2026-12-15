// Dernière passe de l'atelier. On conserve le RGBA des dessins jusqu'au montage des
// atlas et des masques. Les masters vectoriels ne subissent jamais la quantification.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'
import { losslessCompressPng } from '@napi-rs/image'
import sharp from 'sharp'
import { read, write, pngRead, OUT, SRC } from '../art/core.mjs'
import { walk, generate, budget } from './manifest.mjs'

const quality = 90
const alphaClass = (a) => (a === 0 ? 0 : a === 255 ? 2 : 1)
function sample(key, count = 0) {
  const a = key & 255
  return {
    key,
    count,
    a,
    group: alphaClass(a),
    r: ((key >>> 24) * a) / 255,
    g: (((key >>> 16) & 255) * a) / 255,
    b: (((key >>> 8) & 255) * a) / 255,
    cost: Infinity,
    index: -1
  }
}
function histogram(data) {
  const counts = new Map()
  // Un seul accès à la table par aplat, même dans les grands atlas transparents.
  for (let i = 0; i < data.length; ) {
    const first = i,
      k = data.readUInt32BE(i)
    do {
      i += 4
    } while (i < data.length && data.readUInt32BE(i) === k)
    counts.set(k, (counts.get(k) || 0) + (i - first) / 4)
  }
  return Array.from(counts, ([k, n]) => sample(k, n)).sort((a, b) => b.count - a.count || a.key - b.key)
}

// Distance après composition sur les deux fonds extrêmes. Une transition vers un
// pixel opaque ou transparent est interdite. Les masques binaires restent exacts.
function distance(x, y) {
  if (x.group !== y.group) return Infinity
  const dr = x.r - y.r,
    dg = x.g - y.g,
    db = x.b - y.b,
    da = x.a - y.a
  const dark = dr * dr + dg * dg + db * db
  const light = (dr - da) ** 2 + (dg - da) ** 2 + (db - da) ** 2
  return Math.max(dark, light) + 5 * da * da
}

function paletteColors(png) {
  let colors, alpha
  for (let p = 8; p < png.length; ) {
    const n = png.readUInt32BE(p),
      type = png.toString('ascii', p + 4, p + 8)
    if (type === 'PLTE') colors = png.subarray(p + 8, p + 8 + n)
    if (type === 'tRNS') alpha = png.subarray(p + 8, p + 8 + n)
    if (type === 'IDAT') break
    p += 12 + n
  }
  assert(colors)
  return Array.from({ length: colors.length / 3 }, (_, i) =>
    sample(colors.readUIntBE(3 * i, 3) * 256 + (alpha?.[i] ?? 255))
  )
}

async function mapColors(entries, source, limit = 256) {
  if (entries.length <= limit) {
    for (let i = 0; i < entries.length; i++) entries[i].index = i
    return entries.slice()
  }
  // libimagequant (moteur de pngquant) donne les couleurs représentatives.
  // Sans tramage, les aplats restent uniformes et les frames ne scintillent pas.
  const proposal = await sharp(source).png({ palette: true, colours: 256, quality, dither: 0, effort: 8 }).toBuffer()
  const palette = []
  function keep(s) {
    if (!s || s.cost === 0 || palette.length === limit) return
    const id = palette.push(s) - 1
    for (const x of entries) {
      if (x.cost === 0) continue
      const d = distance(s, x)
      if (d < x.cost) {
        x.index = id
        x.cost = d
      }
    }
  }
  // Protéger les teintes de base, le blanc du QR et les trois régimes d'alpha.
  for (const group of [0, 1, 2]) keep(entries.find((e) => e.group === group))
  for (const e of entries.slice(0, 12)) keep(e)
  for (const key of [0xffffffff, 0x1b1b2fff, 0xf5ebdcff, 0xe63a2eff, 0xff8fb1ff, 0xf2c14eff])
    keep(entries.find((e) => e.key === key))
  for (const target of paletteColors(proposal)) {
    if (palette.length >= limit - 12) break
    let best,
      score = Infinity
    for (const x of entries) {
      const d = distance(x, target)
      if (d < score) {
        score = d
        best = x
        if (!d) break
      }
    }
    keep(best)
  }
  // Utiliser les dernières places pour les pixels les moins bien représentés.
  // La pondération modérée préserve aussi les minuscules reflets dans les yeux.
  while (palette.length < limit) {
    let best,
      score = 0
    for (const x of entries) {
      if (x.cost === 0) continue
      const d = x.cost * Math.sqrt(x.count)
      if (d > score) {
        best = x
        score = d
      }
    }
    if (!best || score < 5) break
    keep(best)
  }
  return palette
}

function chunk(tag, body) {
  const chunk = Buffer.alloc(12 + body.length)
  chunk.writeUInt32BE(body.length)
  chunk.write(tag, 4, 'ascii')
  body.copy(chunk, 8)
  chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), 8 + body.length)
  return chunk
}

// PLTE avec alpha tRNS. Profondeur imposée à 8 même pour les masques bicolores.
function encode({ w, h, data }, map, palette) {
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(h, 4)
  head[8] = 8
  head[9] = 3
  const table = Buffer.alloc(palette.length * 3)
  const trans = Buffer.alloc(palette.length)
  let last = 0
  for (let i = 0; i < palette.length; i++) {
    const color = palette[i]
    table.writeUIntBE(color >>> 8, i * 3, 3)
    trans[i] = color & 255
    if (trans[i] !== 255) last = i + 1
  }
  const pixels = Buffer.alloc((w + 1) * h)
  let start = 0,
    previous = -1,
    index
  for (let y = 0; y < h; y++) {
    let pos = y * (w + 1) + 1
    for (let x = 0; x < w; x++, start += 4) {
      const key = data.readUInt32BE(start)
      if (key !== previous) {
        index = map.get(key)
        assert(index !== undefined)
        previous = key
      }
      pixels[pos++] = index
    }
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', head),
    chunk('PLTE', table),
    ...(last ? [chunk('tRNS', trans.subarray(0, last))] : []),
    chunk('IDAT', deflateSync(pixels, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}

async function optimize(raw, map, table) {
  const indexed = encode(raw, map, table)
  const oxi = await losslessCompressPng(indexed, {
    strip: true,
    filter: [0],
    bitDepthReduction: false,
    colorTypeReduction: false,
    grayscaleReduction: false,
    paletteReduction: false
  })
  const result = oxi.length < indexed.length ? oxi : indexed
  assert(result[24] === 8 && result[25] === 3)
  return result
}
function tables(entries, colors) {
  const palette = colors.map((e) => e.key)
  const map = new Map(entries.map((e) => [e.key, e.index]))
  return { palette, map }
}
async function convert(file, wide) {
  const src = read(file)
  if (src[25] === 3 && src[24] === 8) return 0
  assert(src[25] === 6 && src[24] === 8, file)
  const raw = await pngRead(file)
  // Les cinq éléments du cri partagent 257 tons avec la maquette. Fusionner
  // le même pixel (un seul pas de rouge) dans le calque et la composition.
  if (file === 'ui/screens/intro/hajime-moshi.png' || file === 'mockups/11e-intro-hajime.png') {
    for (let i = 0; i < raw.data.length; i += 4) if (raw.data.readUInt32BE(i) === 0x76292fff) raw.data[i] = 0x77
  }
  const entries = histogram(raw.data)
  const { map, palette } = tables(entries, await mapColors(entries, src))
  let result = await optimize(raw, map, palette)
  // Sur quelques petites icônes et particules, la table tRNS dépasse le gain
  // initial. Resserrer uniquement leur palette, sans perdre les bords fins.
  if (result.length >= src.length && /^(ui\/icons\/|arenas\/[^/]+\/debris_)/.test(file) && entries.length > 64) {
    const reset = entries.map((e) => sample(e.key, e.count))
    const reduced = await mapColors(reset, src, Math.ceil(Math.min(entries.length, 256) * 0.74))
    const t = tables(reset, reduced)
    if (reset.every((e) => e.cost <= 190)) {
      const smaller = await optimize(raw, t.map, t.palette)
      if (smaller.length < result.length) result = smaller
    }
  }
  // Les débords de l'atelier restent hors des assets du jeu. Reprendre exactement
  // les indices du centre, puis conserver les couleurs inédites des deux côtés.
  if (wide && file.startsWith('mockups/') && raw.w === 2560) {
    const target = path.join(wide, path.basename(file))
    const page = await pngRead(target)
    assert.deepEqual([page.w, page.h], [3360, 1440])
    for (let y = 0; y < raw.h; y++) {
      raw.data.copy(page.data, (y * page.w + 400) * 4, y * raw.w * 4, (y + 1) * raw.w * 4)
      for (let x = 0; x < 400; x++)
        for (const k of [x, x + 2960]) {
          const i = (y * page.w + k) * 4
          const color = page.data.readUInt32BE(i)
          if (map.has(color)) continue
          if (palette.length < 256) map.set(color, palette.push(color) - 1)
          else {
            const point = sample(color)
            let id = 0,
              best = Infinity
            for (let j = 0; j < palette.length; j++) {
              const diff = distance(point, sample(palette[j]))
              if (diff < best) {
                best = diff
                id = j
              }
            }
            map.set(color, id)
          }
        }
    }
    write(target, await optimize(page, map, palette))
  }
  write(file, result)
  return src.length - result.length
}

export async function makeIndexed(wide = process.env.ART_OUTPUT ? null : path.join(SRC, 'gallery/wide')) {
  const files = walk(OUT)
    .filter((k) => k.endsWith('.png'))
    .sort()
  let done = 0,
    bytes = 0
  const queue = files.values()
  async function next() {
    for (const file of queue) {
      const saved = await convert(file, wide)
      bytes += saved
      if (++done % 100 === 0) console.log('PNG-8', done, '/', files.length)
    }
  }
  await Promise.all([next(), next(), next()])
  console.log('PNG-8 ·', done, 'fichiers ·', bytes, 'octets économisés')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await makeIndexed(process.env.ART_WIDE)
  console.log(budget(generate().assets))
}
