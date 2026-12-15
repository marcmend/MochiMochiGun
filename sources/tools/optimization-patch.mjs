// Édition « Déplacement et mêlée » vers PNG-8, les polices et les huit couleurs.
// Entrée obligatoire pour ne jamais prendre un kit plus ancien ou la copie publique par erreur.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { ROOT, SRC, OUT, CACHE, read, get, json } from '../art/core.mjs'
import { sha, walk } from './manifest.mjs'
assert(process.argv[2], 'Indiquer le répertoire assets de la version précédente')
assert.equal(OUT, path.join(ROOT, 'assets'))
const previous = path.resolve(process.argv[2])
const compare = get(path.join(SRC, 'reports/optimisation.json'))
const oldFile = (k) => path.join(previous, k)
const base = get(oldFile('manifest.json')).assets
const current = get('manifest.json').assets
assert.equal(sha(read(oldFile('manifest.json'))), compare.baseManifestSHA256)
assert.equal(sha(read('manifest.json')), compare.manifestSHA256)
const old = new Map(base.map((v) => [v.path, v.sha256]))
const master = new Map(current.map((v) => [v.path, v.sha256]))
const added = current.filter((v) => !old.has(v.path)).map((v) => v.path)
const updated = current.filter((v) => old.has(v.path) && old.get(v.path) !== v.sha256).map((v) => v.path)
assert.deepEqual(added, compare.colors.added)
assert.deepEqual(updated.filter((k) => !/\.png$|\.woff2$/.test(k)).sort(), compare.colors.descriptors.slice().sort())
assert.equal(updated.filter((k) => k.endsWith('.woff2')).length, 4)
assert.equal(updated.filter((k) => k.endsWith('.png')).length, compare.assets.before.png)
for (const [k, digest] of old) {
  assert(master.has(k), k)
  assert.equal(sha(read(oldFile(k))), digest, k)
}
const article = 'sources/OPTIMISATION.md'
const linkFiles = Array.from(
  read(path.join(ROOT, article))
    .toString()
    .matchAll(/\]\(([^)]+)\)/g),
  (m) => 'sources/' + m[1]
)
const files = [
  ...new Set([
    'assets/manifest.json',
    ...[...added, ...updated].map((k) => 'assets/' + k),
    article,
    'sources/fonts/glyphes.txt',
    ...linkFiles
  ])
].sort()
for (const name of files) {
  assert(!name.includes('..') && !name.includes('\n') && /^(assets|sources)\/[a-zA-Z0-9._/-]+$/.test(name), name)
  assert(fs.statSync(path.join(ROOT, name)).isFile(), name)
}
const dest = path.join(SRC, 'livraisons', 'moshi-moshi-gun-polices-png8-couleurs.zip')
const stage = fs.mkdtempSync(path.join(CACHE, 'patch-png8-'))
try {
  const packed = path.join(stage, 'patch.zip'),
    check = path.join(stage, 'check')
  execFileSync('zip', ['-9', '-q', '-X', packed, '-@'], { cwd: ROOT, input: files.join('\n') + '\n' })
  execFileSync('unzip', ['-tqq', packed])
  const listing = execFileSync('unzip', ['-Z1', packed], { encoding: 'utf8' }).trim().split('\n')
  assert.deepEqual(listing, files)
  // Superposer l'archive à une copie de la base et vérifier tous les fichiers, y compris les inchangés.
  const pathOut = path.join(check, 'assets')
  fs.cpSync(previous, pathOut, { recursive: true, mode: fs.constants.COPYFILE_FICLONE })
  execFileSync('unzip', ['-qo', packed, '-d', check])
  for (const name of files) assert.equal(sha(read(path.join(check, name))), sha(read(path.join(ROOT, name))), name)
  assert.deepEqual(walk(pathOut).sort(), [...master.keys(), 'manifest.json'].sort())
  for (const [k, digest] of master) assert.equal(sha(read(path.join(pathOut, k))), digest, k)
  fs.renameSync(packed, dest)
  const report = {
    archive: path.basename(dest),
    sha256: sha(read(dest)),
    bytes: fs.statSync(dest).size,
    baseManifestSHA256: compare.baseManifestSHA256,
    manifestSHA256: compare.manifestSHA256,
    baseFiles: base.length,
    filesAdded: added.length,
    filesModified: updated.length,
    filesRemoved: 0,
    verifiedAfterExtraction: files.length,
    verifiedAfterOverlay: master.size,
    added,
    updated
  }
  json(path.join(SRC, 'reports/optimisation-zip.json'), report)
  console.log(
    report.archive,
    report.bytes,
    'octets ·',
    added.length,
    'ajouts ·',
    updated.length,
    'modifications ·',
    master.size,
    'ressources vérifiées'
  )
} finally {
  fs.rmSync(stage, { recursive: true, force: true })
}
