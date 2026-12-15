import path from 'node:path'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { get, json, SRC, OUT, CACHE } from '../art/core.mjs'
import { sha, budget, walk } from './manifest.mjs'
import assert from 'node:assert/strict'
import { makeLoadPlan } from './loading.mjs'

const folder = path.join(SRC, 'livraisons')
const relative = (k) => path.posix.join('assets', k)
function sources() {
  // Liste positive, sans les autres travaux du développeur ni les dépendances installées.
  const items = [
    'INTEGRATION.md',
    'OPTIMISATION.md',
    'DEPLACEMENT.md',
    'index.html',
    'livraisons/test-hud.html',
    'livraisons/deplacement-melee.html',
    'build.mjs',
    'package.json',
    'package-lock.json',
    'requirements.txt'
  ]
  for (let root of ['art', 'fonts', 'gallery', 'previews', 'reports', 'sound', 'tools', 'motion']) {
    for (let f of walk(path.join(SRC, root))) {
      if (f.includes('__pycache__') || f.endsWith('.pyc') || f === 'complet-zip.json' || f.endsWith('.zip')) continue
      items.push(root + '/' + f)
    }
  }
  return items.sort()
}
export function makePackage(mode = 'prototype') {
  assert(['complet', 'prototype'].includes(mode))
  const all = get('manifest.json'),
    proto = mode === 'prototype'
  if (proto && all.assets.some((a) => a.phase > 1))
    throw Error('Construire les atlas de la phase 1 seuls dans ART_OUTPUT avant cette archive.')
  let manifest = { ...all, assets: all.assets.filter((a) => !proto || a.usage !== 'reference') }
  fs.mkdirSync(folder, { recursive: true })
  fs.mkdirSync(CACHE, { recursive: true })
  const staging = fs.mkdtempSync(path.join(CACHE, 'pack-')),
    dest = path.join(folder, 'moshi-moshi-gun-' + mode + '.zip')
  try {
    makeLoadPlan(manifest, mode)
    const verified = new Map()
    function stage(target, original, hash) {
      assert(!verified.has(target) && !target.includes('..') && !path.isAbsolute(target))
      const staged = path.join(staging, target)
      fs.mkdirSync(path.dirname(staged), { recursive: true })
      fs.copyFileSync(original, staged, fs.constants.COPYFILE_FICLONE)
      verified.set(target, hash || sha(fs.readFileSync(staged)))
    }
    for (const a of manifest.assets) stage(relative(a.path), path.join(OUT, a.path), a.sha256)
    const raw = Buffer.from(JSON.stringify(manifest, null, 2) + '\n')
    fs.writeFileSync(path.join(staging, 'assets/manifest.json'), raw)
    verified.set('assets/manifest.json', sha(raw))
    if (!proto) {
      assert.deepEqual(raw, fs.readFileSync(path.join(OUT, 'manifest.json')))
      assert.equal(get(path.join(SRC, 'reports/verification.json')).files, manifest.assets.length)
      for (let f of sources()) stage('sources/' + f, path.join(SRC, f))
    }
    const files = [...verified.keys()].sort(),
      output = path.join(staging, 'export.zip')
    execFileSync('zip', ['-9', '-q', '-X', output, '-@'], { cwd: staging, input: files.join('\n') + '\n' })
    execFileSync('unzip', ['-tqq', output])
    const packed = execFileSync('unzip', ['-Z1', output], { encoding: 'utf8' }).trim().split('\n')
    assert.deepEqual(packed, files, 'Un fichier manque ou a été ajouté à l’archive')
    const extracted = path.join(staging, 'lecture')
    execFileSync('unzip', ['-q', output, '-d', extracted])
    for (let f of packed) assert.equal(sha(fs.readFileSync(path.join(extracted, f))), verified.get(f), f)
    fs.renameSync(output, dest)
    const summary = {
      archive: path.basename(dest),
      sha256: sha(fs.readFileSync(dest)),
      bytes: fs.statSync(dest).size,
      manifestSHA256: sha(raw),
      assets: manifest.assets.length,
      sources: files.length - 1 - manifest.assets.length,
      verifiedAfterExtraction: files.length,
      phases: budget(manifest.assets)
    }
    json(path.join(SRC, 'reports', mode + '-zip.json'), summary)
    if (proto) json(path.join(SRC, 'reports', 'phase-1-manifest.json'), all)
    console.log(summary)
  } finally {
    fs.rmSync(staging, { recursive: true, force: true })
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) makePackage(process.argv[2])
