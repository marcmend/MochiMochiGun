// Rejouer le dessin sur un répertoire vierge sans changer la livraison.
// Les WOFF2 et les 176 flux sont exportés par des scripts Python séparés.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { CACHE, get, json, OUT, SRC } from '../art/core.mjs'
import { sha } from './manifest.mjs'

fs.mkdirSync(CACHE, { recursive: true })
const destination = fs.mkdtempSync(path.join(CACHE, 'rebuild-'))
const delivered = get('manifest.json')
try {
  const carried = (p) => p.startsWith('audio/') || (p.startsWith('fonts/') && !p.startsWith('fonts/bitmap/'))
  for (const { path: p } of delivered.assets.filter((entry) => carried(entry.path))) {
    const target = path.join(destination, p)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(path.join(OUT, p), target)
  }
  execFileSync(process.execPath, ['build.mjs'], {
    cwd: SRC,
    env: { ...process.env, ART_OUTPUT: destination, PHASE: '0', SCREENS: '' },
    stdio: 'inherit'
  })
  const generated = get(path.join(destination, 'manifest.json'))
  const expected = new Map(delivered.assets.map((entry) => [entry.path, entry.sha256]))
  const rebuilt = new Set(generated.assets.map((entry) => entry.path))
  const missing = [...expected.keys()].filter((p) => !rebuilt.has(p))
  const unexpected = [...rebuilt].filter((p) => !expected.has(p))
  const changed = generated.assets.filter((a) => expected.has(a.path) && expected.get(a.path) !== a.sha256)
  assert.deepEqual({ missing, unexpected, changed }, { missing: [], unexpected: [], changed: [] })
  assert.deepEqual(generated, delivered)
  const report = {
    node: process.version,
    manifestSHA256: sha(fs.readFileSync(path.join(destination, 'manifest.json'))),
    files: expected.size,
    redrawn: [...expected.keys()].filter((p) => !carried(p)).length,
    carriedFromAudioAndFontExports: [...expected.keys()].filter(carried).length,
    missing,
    unexpected,
    changed
  }
  console.log(report)
  json(path.join(SRC, 'reports', 'reproduction.json'), report)
} finally {
  fs.rmSync(destination, { recursive: true, force: true })
}
