// Exécuter avec un dossier assets complet de référence et, en option, la copie
// du dossier public/assets servie avant synchronisation.
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { get, read, json, OUT, ROOT, SRC, pngRead } from '../art/core.mjs'
import { sha, walk } from './manifest.mjs'
import { verifySets } from './contract.mjs'

const [input, servedInput] = process.argv.slice(2)
assert(input, 'Indiquer le chemin du dossier assets avant optimisation.')
const previous = path.resolve(input)
const base = get(path.join(previous, 'manifest.json'))
const current = get('manifest.json')
const index = new Map(current.assets.map((a) => [a.path, a]))
const original = (k) => path.join(previous, k)
const nameOf = (s) => s.path
const paths = (m) => m.assets.map(nameOf)
const additions = current.assets.filter((a) => !fs.existsSync(original(a.path)))
const expected = ['orange', 'teal'].flatMap((id) => [
  'kawaii-cam/bg-burst-' + id + '.png',
  ...['player-card_' + id, 'player-card_' + id + '_active', 'marker_' + id, 'offscreen_' + id].map(
    (k) => 'ui/hud/' + k + '.png'
  )
])
assert.deepEqual(additions.map(nameOf).sort(), expected.sort())
assert.deepEqual(paths(current), [...paths(base), ...expected].sort())
assert.deepEqual(walk(OUT).sort(), [...walk(previous), ...expected].sort())
const stats = (dir) => {
  const files = walk(dir),
    size = (file) => fs.statSync(path.join(dir, file)).size
  const total = (list) => list.reduce((sum, k) => sum + size(k), 0)
  const png = files.filter((k) => k.endsWith('.png'))
  const hidden = fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((k) => k.isFile() && k.name.startsWith('.'))
    .reduce((n, k) => n + fs.statSync(path.join(k.parentPath, k.name)).size, 0)
  return {
    files: files.length,
    bytes: total(files),
    hidden,
    includingHidden: total(files) + hidden,
    png: png.length,
    pngBytes: total(png)
  }
}
const delta = (before, after) => ({
  before,
  after,
  saved: before - after,
  percent: +((100 * (before - after)) / before).toFixed(2)
})
function compare(source, target) {
  const before = stats(source),
    after = stats(target)
  return { before, after, files: delta(before.bytes, after.bytes), png: delta(before.pngBytes, after.pngBytes) }
}
const details = []
const byGroup = {}
const quality = {
  decodedPixels: 0,
  identicalPixels: 0,
  identicalPng: 0,
  alphaExactPng: 0,
  alphaClassChanges: 0,
  alphaMaxDelta: 0,
  masks: 0,
  furLayers: 0,
  atlasJson: 0,
  unchangedJson: 0
}
const report = {
  baseManifestSHA256: sha(read(original('manifest.json'))),
  manifestSHA256: sha(read('manifest.json')),
  assets: compare(previous, OUT),
  colors: {
    added: additions.map(nameOf),
    bytes: additions.reduce((sum, e) => sum + e.bytes, 0),
    descriptors: ['ui/hud/hud.json', 'kawaii-cam/frames.json']
  },
  pngGroups: byGroup,
  quality,
  fonts: [],
  images: details
}
const previousHashes = new Map(base.assets.map((a) => [a.path, a.sha256]))
let squaredError = 0
for (const entry of current.assets) {
  const { path: k } = entry
  if (expected.includes(k)) {
    const now = read(k)
    assert.equal(sha(now), entry.sha256, k)
    assert.deepEqual([now[24], now[25]], [8, 3])
    continue
  }
  const old = read(original(k)),
    now = read(k)
  assert.equal(sha(old), previousHashes.get(k), k)
  assert.equal(sha(now), entry.sha256, k)
  if (entry.type === 'atlas') {
    assert(read(original(entry.json)).equals(read(entry.json)), entry.json)
    quality.atlasJson++
  }
  if (!k.endsWith('.png')) {
    if (report.colors.descriptors.includes(k)) {
      const after = JSON.parse(now)
      if (k === 'ui/hud/hud.json') assert.deepEqual(after.colors.splice(6), ['#FF8A3D', '#2EC4B6'])
      else
        for (const color of ['orange', 'teal']) {
          assert.equal(after.backgrounds[color], 'bg-burst-' + color + '.png')
          delete after.backgrounds[color]
        }
      assert.deepEqual(after, JSON.parse(old), k)
    } else {
      if (entry.type !== 'font') assert(old.equals(now), k)
      if (k.endsWith('.json')) quality.unchangedJson++
    }
    continue
  }
  assert.equal(now[24], 8, k)
  assert.equal(now[25], 3, k)
  assert(old.subarray(16, 24).equals(now.subarray(16, 24)), k)
  const [a, b] = await Promise.all([pngRead(original(k)), pngRead(k)])
  assert.deepEqual([a.w, a.h], [b.w, b.h], k)
  let changed = 0,
    alphaMax = 0,
    err = 0,
    peak = 0
  if (!a.data.equals(b.data)) {
    for (let i = 0; i < a.data.length; i += 4) {
      if (a.data.readUInt32BE(i) === b.data.readUInt32BE(i)) continue
      changed++
      const x = a.data[i + 3],
        y = b.data[i + 3],
        da = x - y
      if ((x === 0) !== (y === 0) || (x === 255) !== (y === 255)) quality.alphaClassChanges++
      alphaMax = Math.max(alphaMax, Math.abs(da))
      for (let j = i; j < i + 3; j++) {
        const black = (a.data[j] * x - b.data[j] * y) / 255,
          white = black - da
        const d = Math.max(Math.abs(black), Math.abs(white))
        err += d * d
        peak = Math.max(peak, d)
      }
    }
  }
  const pixels = a.w * a.h
  quality.decodedPixels += pixels
  quality.identicalPixels += pixels - changed
  if (!changed) quality.identicalPng++
  if (!alphaMax) quality.alphaExactPng++
  quality.alphaMaxDelta = Math.max(quality.alphaMaxDelta, alphaMax)
  squaredError += err
  if (k.endsWith('/terrain_mask.png')) {
    assert.equal(changed, 0, k)
    quality.masks++
  }
  if (/^cats\/[^/]+\/fur(?:_.+)?\.png$/.test(k)) {
    assert.equal(changed, 0, k)
    quality.furLayers++
  }
  if (entry.type === 'atlas' && k.startsWith('cats/')) assert.equal(alphaMax, 0, k)
  const group = k.split('/')[0]
  const g = (byGroup[group] ??= { files: 0, before: 0, after: 0 })
  g.files++
  g.before += old.length
  g.after += now.length
  details.push({
    file: k,
    before: old.length,
    after: now.length,
    changed,
    pixels,
    alphaMax,
    rmse: +Math.sqrt(err / (pixels * 3)).toFixed(4),
    peak: +peak.toFixed(2)
  })
}
for (const g of Object.values(byGroup)) Object.assign(g, delta(g.before, g.after))
report.samePng = delta(report.assets.before.pngBytes, report.assets.after.pngBytes - report.colors.bytes)
report.woff2 = delta(
  ...[base, current].map((m) => m.assets.filter((a) => a.type === 'font').reduce((s, e) => s + e.bytes, 0))
)
quality.rmse = +Math.sqrt(squaredError / (3 * quality.decodedPixels)).toFixed(5)
quality.identicalPercent = +((100 * quality.identicalPixels) / quality.decodedPixels).toFixed(5)
quality.worstRmse = Math.max(...details.map((a) => a.rmse))
const need = (k) => index.get(k)
const dim = (k, w, h = w) => assert.deepEqual([need(k).width, need(k).height], [w, h], k)
report.fonts = verifySets({ need, dim, complete: true, cam: true, entries: index })
if (servedInput) {
  const served = path.join(ROOT, 'public/assets')
  const servedSet = new Set(get(path.join(served, 'manifest.json')).assets.map(nameOf))
  const runtime = current.assets.filter((v) => !v.usage)
  for (const entry of runtime) {
    assert(servedSet.has(entry.path), entry.path)
    assert.equal(sha(read(path.join(served, entry.path))), entry.sha256, entry.path)
  }
  report.public = { ...compare(path.resolve(servedInput), served), verified: runtime.length }
}
console.log(report.assets, report.public ?? '', quality)
assert.equal(quality.alphaClassChanges, 0)
assert(quality.alphaMaxDelta <= 8 && quality.worstRmse <= 1.5)
assert.equal(details.filter((d) => d.after >= d.before).length, 0)
assert(report.assets.png.saved > 0)
const dest = process.env.OPT_REPORT || path.join(SRC, 'reports/optimisation.json')
json(dest, report)
