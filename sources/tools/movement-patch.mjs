// Mise à jour incrémentale. Argument facultatif = chemin du dossier assets de l'édition précédente.
import * as a from '../art/core.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { sha, walk } from './manifest.mjs'
import { cats } from '../art/design.mjs'
import assert from 'node:assert/strict'
const previous = process.argv[2] ? path.resolve(process.argv[2]) : path.join(a.CACHE, 'move/before')
const prev = (k) => path.join(previous, k)
const original = a.get(prev('manifest.json')).assets
const current = a.get('manifest.json').assets
const base = new Map(original.map((r) => [r.path, r.sha256]))
const master = new Map(current.map((r) => [r.path, r.sha256]))
assert.equal(base.size, original.length)
assert.equal(master.size, current.length)
for (const [file, hash] of base) {
  assert(master.has(file), 'Ancien fichier à supprimer, impossible de superposer les dossiers · ' + file)
  assert.equal(sha(a.read(prev(file))), hash, file)
}
const added = [...master.keys()].filter((k) => !base.has(k))
const updated = [...master.keys()].filter((k) => base.has(k) && base.get(k) !== master.get(k))
const resources = [...added, ...updated].sort()
const invariant = { baseFrames: 0, customizationFrames: 0, vfxPages: 0 }
for (const { id } of cats) {
  for (const sheet of [id, 'fur', 'fur_tigre', 'fur_tuxedo', 'fur_calico', 'fur_colorpoint', 'details']) {
    const file = 'cats/' + id + '/' + sheet
    const old = a.get(prev(file + '.json')).frames,
      frames = a.get(file + '.json').frames
    assert.equal(Object.keys(old).length, 80)
    assert.equal(Object.keys(frames).length, 86)
    const before = await a.pngRead(prev(file + '.png')),
      after = await a.pngRead(file + '.png')
    assert.deepEqual([before.w, before.h], [after.w, after.h])
    for (const [name, frame] of Object.entries(old)) {
      assert.deepEqual(frame, frames[name], file + ' · ' + name)
      const { x, y, w, h } = frame.frame
      for (let j = y; j < y + h; j++) {
        const lo = (j * before.w + x) * 4,
          hi = lo + w * 4
        assert(before.data.subarray(lo, hi).equals(after.data.subarray(lo, hi)), file + ' · ' + name + ' · ' + j)
      }
      if (sheet === id) invariant.baseFrames++
      else invariant.customizationFrames++
    }
  }
}
for (let n = 1; n <= 6; n++) {
  const name = 'vfx/vfx' + (n > 1 ? '-0' + n : '')
  for (const ext of ['.png', '.json']) {
    assert(base.has(name + ext))
    assert.equal(base.get(name + ext), master.get(name + ext), name + ext)
  }
  invariant.vfxPages++
}
const docs = [
  'DEPLACEMENT.md',
  'livraisons/deplacement-melee.html',
  'previews/deplacement-melee.png',
  'previews/deplacement-melee-1x.png',
  'previews/hud-deplacer-844.png',
  'previews/hud-deplacer-1688.png',
  'previews/hud-viser-844.png',
  'previews/hud-repos-844.png',
  'previews/hud-melee-utilisee-844.png',
  'reports/movement-game.json',
  'reports/movement-offline.json',
  'livraisons/test-hud.html'
]
const files = [
  'assets/manifest.json',
  ...resources.map((k) => 'assets/' + k),
  ...docs.map((k) => 'sources/' + k)
].sort()
assert.equal(new Set(files).size, files.length)
const parent = fs.mkdtempSync(path.join(a.CACHE, 'movement-patch-'))
const dest = path.join(a.SRC, 'livraisons', 'moshi-moshi-gun-deplacement-melee.zip')
try {
  const packed = path.join(parent, 'pack.zip'),
    check = path.join(parent, 'apercu')
  const src = (name) =>
    name.startsWith('assets/') ? path.join(a.OUT, name.slice(7)) : path.join(a.SRC, name.slice(8))
  for (const k of files) {
    assert(!k.includes('..') && !k.includes('\n') && !path.isAbsolute(k))
    const target = path.join(parent, k)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(src(k), target, fs.constants.COPYFILE_FICLONE)
  }
  execFileSync('zip', ['-9', '-q', '-X', packed, '-@'], { cwd: parent, input: files.join('\n') + '\n' })
  execFileSync('unzip', ['-tqq', packed])
  execFileSync('unzip', ['-q', packed, '-d', check])
  assert.deepEqual(walk(check).sort(), files)
  for (const k of files) assert.equal(sha(a.read(path.join(check, k))), sha(a.read(src(k))), k)
  // Reconstituer la livraison sur une copie de la base, sans toucher à l'original.
  for (const [k] of base) {
    const target = path.join(check, 'assets', k)
    if (!fs.existsSync(target)) {
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.copyFileSync(prev(k), target, fs.constants.COPYFILE_FICLONE)
    }
  }
  assert.deepEqual(walk(path.join(check, 'assets')).sort(), ['manifest.json', ...master.keys()].sort())
  for (const [k, hash] of master) assert.equal(sha(a.read(path.join(check, 'assets', k))), hash, k)
  for (const [, link] of a
    .read(path.join(check, 'sources/DEPLACEMENT.md'))
    .toString()
    .matchAll(/\]\(([^)]+)\)/g))
    assert(fs.existsSync(path.resolve(check, 'sources', link)), link)
  fs.renameSync(packed, dest)
  const report = {
    archive: path.basename(dest),
    sha256: sha(a.read(dest)),
    bytes: fs.statSync(dest).size,
    baseManifestSHA256: sha(a.read(prev('manifest.json'))),
    manifestSHA256: sha(a.read('manifest.json')),
    baseFiles: base.size,
    filesAdded: added.length,
    filesModified: updated.length,
    filesRemoved: 0,
    verifiedAfterExtraction: files.length,
    verifiedAfterOverlay: master.size,
    unchangedPixelsAndRects: invariant,
    added,
    updated
  }
  a.json(path.join(a.SRC, 'reports/deplacement-zip.json'), report)
  console.log(
    report.archive,
    report.bytes,
    'octets ·',
    report.filesAdded,
    'ajouts ·',
    report.filesModified,
    'modifications ·',
    report.verifiedAfterOverlay,
    'empreintes validées',
    invariant
  )
} finally {
  fs.rmSync(parent, { recursive: true, force: true })
}
