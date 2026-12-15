// Exécuter les vrais lecteurs JSON Hash et Frame de Phaser dans Node sans contexte GPU.
// Fournir un ou plusieurs dossiers de la dépendance décompressée, chacun avec son sous-dossier src.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { SRC, OUT, CACHE, read, json } from '../art/core.mjs'
import { sha } from './manifest.mjs'
const require = createRequire(import.meta.url)
const roots = process.argv.slice(2).map((k) => path.resolve(k))
if (!roots.length) roots.push(path.join(SRC, '..', 'node_modules/phaser'))
const parsers = roots.map((base) => {
  const meta = require(path.join(base, 'package.json'))
  assert.equal(meta.name, 'phaser')
  const src = path.join(base, 'src/textures')
  const frame = path.join(src, 'Frame.js')
  const parser = path.join(src, 'parsers/JSONHash.js')
  return {
    version: meta.version,
    Frame: require(frame),
    parse: require(parser),
    parserSHA256: sha(read(parser)),
    frameSHA256: sha(read(frame))
  }
})
function testEdition(folder) {
  const raw = read(path.join(folder, 'manifest.json'))
  const assets = JSON.parse(raw).assets
  const files = new Map(assets.map((a) => [a.path, a]))
  const pages = assets.filter((a) => a.type === 'atlas')
  const results = []
  for (const { version, Frame, parse, parserSHA256, frameSHA256 } of parsers) {
    // Phaser 4 inverse V pour son rendu WebGL. Les coordonnées du plan restent en haut à gauche.
    const invertV = parseInt(version, 10) >= 4
    const v = (n) => (invertV ? 1 - n : n)
    const summary = {
      version,
      parserSHA256,
      frameSHA256,
      vOrigin: invertV ? 'bottom' : 'top',
      atlases: pages.length,
      frames: 0,
      trimmed: 0,
      pivots: 0
    }
    const seen = []
    for (const entry of pages) {
      const { width, height } = entry
      const bytes = read(path.join(folder, entry.json))
      assert.equal(sha(bytes), files.get(entry.json).sha256)
      const doc = JSON.parse(bytes)
      const texture = {
        source: [{ width, height }],
        frames: Object.create(null),
        customData: {},
        add(...args) {
          assert(!Object.hasOwn(this.frames, args[0]))
          const frame = new Frame(this, ...args)
          this.frames[args[0]] = frame
          return frame
        }
      }
      assert.equal(parse(texture, 0, doc), texture, entry.json)
      assert.equal(Object.keys(texture.frames).length, Object.keys(doc.frames).length + 1)
      assert.equal(texture.frames.__BASE.cutWidth, width)
      assert.equal(texture.frames.__BASE.cutHeight, height)
      for (const [key, src] of Object.entries(doc.frames)) {
        const id = entry.json + ' ' + key
        const f = texture.frames[key]
        const { x, y, w, h } = src.frame
        const offset = src.spriteSourceSize
        assert.equal(f.name, key, id)
        assert.deepEqual([f.cutX, f.cutY, f.cutWidth, f.cutHeight], [x, y, w, h], id)
        assert.deepEqual(
          [f.realWidth, f.realHeight, f.x, f.y],
          [src.sourceSize.w, src.sourceSize.h, offset.x, offset.y],
          id
        )
        assert.deepEqual([f.width, f.height], [offset.w, offset.h], id)
        assert(!f.rotated, id)
        for (const [value, expected] of [
          [f.u0, x / width],
          [f.v0, v(y / height)],
          [f.u1, (x + w) / width],
          [f.v1, v((y + h) / height)]
        ]) {
          assert(Number.isFinite(value) && value >= 0 && value <= 1 && Math.abs(value - expected) < 1e-7, id)
        }
        const pivot = src.anchor || src.pivot
        if (pivot) {
          assert(f.customPivot, id)
          assert.deepEqual([f.pivotX, f.pivotY], [pivot.x, pivot.y], id)
          summary.pivots++
        }
        seen.push([
          id,
          f.x,
          f.y,
          f.realWidth,
          f.realHeight,
          f.u0,
          Math.round(v(f.v0) * height),
          f.u1,
          Math.round(v(f.v1) * height),
          f.pivotX,
          f.pivotY
        ])
        if (src.trimmed) summary.trimmed++
        summary.frames++
      }
    }
    summary.geometrySHA256 = sha(Buffer.from(JSON.stringify(seen)))
    if (results.length) assert.equal(summary.geometrySHA256, results[0].geometrySHA256)
    results.push(summary)
  }
  return { manifestSHA256: sha(raw), parsers: results }
}
fs.mkdirSync(CACHE, { recursive: true })
const report = { complet: testEdition(OUT) }
const zip = path.join(SRC, 'livraisons/moshi-moshi-gun-prototype.zip')
if (fs.existsSync(zip)) {
  const tmp = fs.mkdtempSync(path.join(CACHE, 'phaser-'))
  try {
    execFileSync('unzip', ['-q', zip, 'assets/*.json', '-d', tmp])
    report.prototype = testEdition(path.join(tmp, 'assets'))
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}
json(path.join(SRC, 'reports/phaser.json'), report)
console.log(JSON.stringify(report, null, 2))
