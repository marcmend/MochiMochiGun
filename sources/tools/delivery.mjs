// Relire les sorties finales. Les contrôles portent sur les fichiers remis et leur contenu.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import vm from 'node:vm'
import { get, read, write, json, SRC, CACHE } from '../art/core.mjs'
import { walk, budget, sha } from './manifest.mjs'
const folder = path.join(SRC, 'livraisons')
const file = (k) => path.join(folder, k)
const fromSource = (k) => path.join(SRC, k)
const report = (k) => get(fromSource('reports/' + k + '.json'))
const master = get('manifest.json'),
  reference = report('phase-1-manifest')
const verified = report('verification'),
  reproduction = report('reproduction'),
  motion = report('motion')
const indexes = Object.fromEntries(master.assets.map((a) => [a.path, a]))
const proof = { version: master.version, archives: {}, checksums: {}, verified: {} }
assert.equal(verified.files, master.assets.length)
assert.deepEqual(verified.phases, budget(master.assets))
assert.equal(reproduction.manifestSHA256, sha(read('manifest.json')))
assert.equal(motion.sha256, sha(read(fromSource(motion.file))))
assert.equal(verified.warnings.length, 0)
const blender = report('blender')
assert.equal(blender.files.length, master.assets.filter((a) => a.type === 'model').length)
for (const scene of blender.files) {
  const asset = indexes[scene.path]
  assert.equal(scene.sourceSHA256, asset.sha256, scene.path)
  assert.equal(scene.triangles, asset.triangles, scene.path)
  assert.equal(scene.sha256, sha(read(fromSource(scene.blend))), scene.blend)
  assert.equal(scene.rigJoints, 20)
  assert.equal(scene.transitions, 110)
  assert.equal(Object.keys(scene.distinctSampledPoses).length, 11)
  assert(Object.values(scene.distinctSampledPoses).every((count) => count > 1))
  if (scene.path.startsWith('arenas/')) assert.equal(scene.anchor, 'MOSHI_SPOT')
}
proof.verified.blender = { version: blender.blender, files: blender.files.length, transitionsPerScene: 110 }
const phaser = report('phaser')
proof.verified.phaser = {}
const checkHash = (fn, expected) => {
  const digest = sha(read(fn))
  if (expected) assert.equal(digest, expected, fn)
  proof.checksums[path.relative(folder, fn)] = digest
  return digest
}
const optimization = report('optimisation')
assert.equal(optimization.manifestSHA256, reproduction.manifestSHA256)
assert.equal(optimization.assets.after.files, master.assets.length + 1)
assert.equal(optimization.assets.after.png, verified.indexedPng)
assert.deepEqual(optimization.fonts, verified.fonts)
checkHash(fromSource('reports/optimisation.json'))
checkHash(fromSource('OPTIMISATION.md'))
for (const name of ['couleurs-joueurs', 'couleurs-arenes']) checkHash(fromSource('previews/' + name + '.png'))
if (fs.existsSync(file('moshi-moshi-gun-deplacement-melee.zip'))) {
  const patch = report('deplacement-zip')
  checkHash(file(patch.archive), patch.sha256)
  assert.equal(patch.manifestSHA256, optimization.baseManifestSHA256)
  assert.equal(patch.verifiedAfterOverlay, optimization.assets.before.files - 1)
  assert.equal(patch.filesAdded + patch.baseFiles, patch.verifiedAfterOverlay)
  assert.equal(patch.filesRemoved, 0)
  proof.verified.patch = {
    added: patch.filesAdded,
    updated: patch.filesModified,
    overlay: patch.verifiedAfterOverlay
  }
}
if (fs.existsSync(file('moshi-moshi-gun-polices-png8-couleurs.zip'))) {
  const patch = report('optimisation-zip')
  checkHash(file(patch.archive), patch.sha256)
  assert.equal(patch.baseManifestSHA256, optimization.baseManifestSHA256)
  assert.equal(patch.manifestSHA256, reproduction.manifestSHA256)
  assert.equal(patch.verifiedAfterOverlay, master.assets.length)
  assert.equal(patch.filesAdded + patch.baseFiles, master.assets.length)
  assert.deepEqual(patch.added, optimization.colors.added)
  assert.equal(patch.filesRemoved, 0)
  proof.verified.png8 = {
    added: patch.filesAdded,
    updated: patch.filesModified,
    overlay: patch.verifiedAfterOverlay
  }
}
const gameColors = report('couleurs-jeu')
assert.equal(gameColors.manifestSHA256, reproduction.manifestSHA256)
assert.equal(gameColors.tests.length, 4)
assert.equal(gameColors.textures.length, 32)
assert.equal(gameColors.fonts.length, 4)
assert.deepEqual(gameColors.errors, [])
for (const test of gameColors.tests) {
  assert.deepEqual([test.players, test.rings, test.verifiedTextures], [8, 8, 32])
  assert.deepEqual(
    test.turns.map((t) => t.active),
    [6, 7]
  )
  for (const turn of test.turns) assert.deepEqual(turn.fallbacks, [])
}
for (const [k, digest] of Object.entries(gameColors.screenshots)) checkHash(fromSource('previews/' + k), digest)
proof.verified.playerColors = {
  colors: verified.playerColors.length,
  arenas: gameColors.tests.length,
  textures: gameColors.textures.length
}
assert.equal(report('demarrage').manifestSHA256, reproduction.manifestSHA256)
checkHash(fromSource('reports/demarrage.json'))
checkHash(fromSource('reports/couleurs-jeu.json'))
for (const mode of ['prototype', 'complet']) {
  const full = mode === 'complet',
    summary = report(mode + '-zip')
  const archive = file(summary.archive)
  const hash = checkHash(archive, summary.sha256)
  const listing = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' }).trim().split('\n')
  assert(
    !listing.some(
      (k) => k.startsWith('/') || k.includes('..') || k.includes('node_modules') || k.includes('__pycache__')
    )
  )
  const check = fs.mkdtempSync(path.join(CACHE, 'delivery-'))
  try {
    execFileSync('unzip', ['-q', archive, '-d', check])
    const content = read(path.join(check, 'assets/manifest.json'))
    const inner = JSON.parse(content),
      assets = inner.assets
    assert.equal(sha(content), summary.manifestSHA256)
    if (phaser[mode]) {
      const { manifestSHA256, parsers } = phaser[mode]
      assert.equal(manifestSHA256, summary.manifestSHA256)
      const pages = assets.filter((a) => a.type === 'atlas')
      const count = pages.reduce(
        (n, page) => n + Object.keys(get(path.join(check, 'assets', page.json)).frames).length,
        0
      )
      for (const parser of parsers) {
        assert.equal(parser.atlases, pages.length)
        assert.equal(parser.frames, count)
        assert.equal(parser.geometrySHA256, parsers[0].geometrySHA256)
      }
      proof.verified.phaser[mode] = { versions: parsers.map((p) => p.version), pages: pages.length, frames: count }
    }
    assert.deepEqual(assets, full ? master.assets : reference.assets.filter((a) => a.usage !== 'reference'))
    const entries = new Map(assets.map((a) => ['assets/' + a.path, a]))
    if (!full) assert(assets.every((a) => a.phase === 1 && !a.usage))
    const paths = walk(check).sort()
    assert.equal(paths.length, summary.verifiedAfterExtraction)
    assert.deepEqual(paths, listing)
    for (const name of paths) {
      const raw = read(path.join(check, name))
      if (name === 'assets/manifest.json') continue
      if (name.startsWith('assets/')) {
        const item = entries.get(name)
        assert(item, name)
        assert.equal(item.sha256, sha(raw), name)
        assert.equal(item.bytes, raw.length, name)
      } else {
        assert(full && name.startsWith('sources/'), name)
        assert.equal(sha(raw), sha(read(fromSource(name.slice(8)))), name)
      }
    }
    if (full) {
      const guide = read(path.join(check, 'sources/INTEGRATION.md')).toString('utf8')
      let links = 0
      for (const [, target] of guide.matchAll(/\]\(([^)]+)\)/g)) {
        assert(fs.existsSync(path.resolve(check, 'sources', target)), target)
        links++
      }
      proof.verified.guideLinks = links
    } else {
      for (let a of reference.assets.filter((a) => a.usage === 'reference'))
        assert.equal(a.sha256, indexes[a.path].sha256, a.path)
    }
    let plan = report('chargement-' + mode)
    const groups = Object.values(plan.groups)
    assert.deepEqual(groups.flatMap((g) => g.files).sort(), assets.map((k) => k.path).sort())
    const rgba = (files) =>
      files.reduce((total, k) => {
        const { width, height } = entries.get('assets/' + k)
        return total + (k.endsWith('.png') ? 4 * width * height : 0)
      }, 0)
    for (let g of groups) {
      assert.equal(
        g.bytes,
        g.files.reduce((n, k) => n + entries.get('assets/' + k).bytes, 0)
      )
      assert.equal(g.rgbaBytes, rgba(g.files))
    }
    for (const { groups: groupIds, bytes, rgbaBytes } of Object.values(plan.scenarios)) {
      assert.equal(
        bytes,
        groupIds.reduce((s, id) => s + plan.groups[id].bytes, 0)
      )
      assert.equal(rgbaBytes, rgba(groupIds.flatMap((id) => plan.groups[id].files)))
    }
    for (const { files, rgbaBytes } of Object.values(plan.textures.blocks)) {
      assert(files.every((k) => k.endsWith('.png') && !k.startsWith('mockups/')))
      assert.equal(rgbaBytes, rgba(files))
    }
    for (const [name, { blocks, rgbaBytes }] of Object.entries(plan.textures.scenes)) {
      const paths = blocks.flatMap((id) => plan.textures.blocks[id].files)
      assert.equal(new Set(paths).size, paths.length)
      assert.equal(rgbaBytes, rgba(paths))
      if (plan.scenarios[name]) {
        const downloaded = new Set(plan.scenarios[name].groups.flatMap((id) => plan.groups[id].files))
        assert.deepEqual(
          paths.filter((k) => !downloaded.has(k)),
          [],
          name
        )
      }
    }
    const effects = get(path.join(check, 'assets/vfx/vfx.animations.json'))
    assert.equal(effects.pages.length, 7)
    for (const [id, clip] of Object.entries(effects.animations)) {
      const pages = effects.pages.filter((page) => page.keys.some((k) => clip.frames.includes(k)))
      const load =
        id === 'hissatsu-flash'
          ? 'special-flash'
          : ['speed-lines', 'vignette-slowmo'].includes(id)
            ? 'slow-motion'
            : 'combat'
      for (const page of pages) assert(plan.groups[load].files.includes('vfx/' + page.image), id)
      if (load === 'combat') assert.equal(pages.length, 1, id)
    }
    proof.archives[mode] = {
      sha256: hash,
      bytes: fs.statSync(archive).size,
      files: paths.length,
      assets: entries.size
    }
  } finally {
    fs.rmSync(check, { recursive: true, force: true })
  }
}
function checkOffline(name, scriptCount) {
  const html = file(name)
  checkHash(html)
  const page = read(html).toString('utf8')
  const tags = page.split('<script>')
  assert.equal(tags.length - 1, scriptCount)
  assert(!/<script[^>]+src=/.test(tags[0]), name)
  assert(!/ (?:src|href)="(?!data:|#)/.test(tags[0]), name)
  return tags.slice(1).map((chunk, i) => {
    const raw = chunk.slice(0, chunk.indexOf('</script>'))
    new vm.Script(raw, { filename: name + '#' + i })
    return raw
  })
}
const unpack = (text, start, end) => {
  const a = text.indexOf(start),
    b = text.indexOf(end, a + start.length)
  assert(a >= 0 && b > a)
  return JSON.parse(text.slice(a + start.length, b))
}
{
  const [bootstrap, data, studio] = checkOffline('atelier-moshi.html', 3)
  const all = unpack(bootstrap, 'const chars=', ',types=')
  const files = new Map(master.assets.map((a) => [a.path, a.sha256]))
  files.set('manifest.json', sha(read('manifest.json')))
  for (const dir of ['heads', 'wide']) {
    const dirpath = fromSource('gallery/' + dir)
    for (let k of walk(dirpath)) files.set('@' + dir + '/' + k, sha(read(path.join(dirpath, k))))
  }
  for (const ref of ['INTEGRATION.md', 'reports/verification.json', 'gallery/LICENSE-three.txt'])
    files.set('$' + ref, sha(read(fromSource(ref))))
  assert.equal(files.size, Object.keys(all).length)
  for (let [k, digest] of files) assert.equal(sha(Buffer.from(all[k], 'base64')), digest, k)
  for (let [k, script] of [
    ['data', data],
    ['atelier', studio]
  ])
    assert.equal(
      script,
      read(fromSource('gallery/' + k + '.js'))
        .toString('utf8')
        .replace(/<\/script/gi, '<\\/script')
    )
  const catalogue = JSON.parse(data.slice('window.MOSHI='.length, data.lastIndexOf(';')))
  assert.deepEqual(
    catalogue.files,
    master.assets.map(({ sha256, ...entry }) => entry)
  )
  assert.equal(catalogue.screens.length, verified.screens.mockups)
  for (const item of catalogue.screens) {
    const { json: k, ...view } = item
    assert.deepEqual(view, get(k))
    assert(files.has(view.mockup))
    if (view.screen > 2) assert(files.has('@wide/' + path.basename(view.mockup)))
  }
  for (let [k, labels] of Object.entries(catalogue.sheets))
    assert.deepEqual(Object.keys(labels), Object.keys(get(indexes[k].json).frames))
  proof.verified.atelier = {
    assets: catalogue.files.length,
    embedded: files.size,
    mockups: catalogue.screens.length
  }
}
{
  const [bundle, interactive] = checkOffline('test-hud.html', 2)
  const hud = JSON.parse(bundle.slice('const payload='.length, bundle.lastIndexOf(';')))
  const samples = ['', '_move', '_melee', '_four', '_full', '_impact']
  assert.equal(hud.views.length, samples.length)
  for (let [n, key] of samples.entries()) {
    const layout = get('ui/screens/hud/layout' + key + '.json'),
      sample = hud.views[n]
    assert.deepEqual(layout.actions, sample.actions, key)
    assert.equal(
      sha(Buffer.from(sample.src.split(',')[1], 'base64')),
      sha(read(fromSource('gallery/wide/' + path.basename(layout.mockup))))
    )
  }
  assert.equal(interactive, read(fromSource('gallery/mobile/hud.js')).toString('utf8'))
  proof.verified.mobileViews = hud.views.length
}
{
  const [data, script] = checkOffline('deplacement-melee.html', 2)
  const lab = JSON.parse(data.slice('const kit='.length, -1))
  const ctl = get('ui/hud/hud.json').controls
  assert.deepEqual(lab.hud, ctl)
  assert.equal(lab.actors.length, 8)
  const compare = (id, k) =>
    assert.equal(sha(Buffer.from(lab.sprites[id].split(',')[1], 'base64')), indexes[k].sha256, k)
  for (const a of lab.actors) {
    const root = 'cats/' + a.id + '/' + a.id
    const meta = get(root + '.meta.json')
    assert.deepEqual(a.clips.melee, meta.animations.melee)
    for (const key of a.clips.melee.frames) assert.deepEqual(a.hash[key].slice(-2), meta.gunAnchor[key])
    assert.equal(a.impact, meta.meleeHitFrame)
    compare('icon-' + a.id, 'cats/' + a.id + '/icon.png')
    assert.equal(a.jp, ctl.melee[a.id].jp)
    assert.equal(a.name, ctl.melee[a.id].name)
  }
  compare('fx', 'vfx/vfx-07.png')
  for (let key of Object.keys(lab.sprites).filter((k) => /^(btn-|jump_|joystick-)/.test(k)))
    compare(key, 'ui/hud/' + key + '.png')
  assert.equal(script, read(fromSource('gallery/mobile/melee.js')).toString())
  proof.verified.interactiveMelee = { cats: lab.actors.length, fx: Object.keys(lab.effects).length }
}
if (fs.existsSync(fromSource('reports/movement-game.json'))) {
  const game = report('movement-game')
  assert.equal(game.manifestSHA256, reproduction.manifestSHA256)
  for (const [k, v] of Object.entries(game.screenshots)) checkHash(fromSource('previews/' + k), v)
  assert.equal(game.cases.length, 11)
  proof.verified.gameSmoke = { scenarios: game.cases.length, physicalDevice: game.physicalDevice, notes: game.notes }
  checkHash(fromSource('reports/movement-game.json'))
}
if (fs.existsSync(fromSource('reports/movement-offline.json'))) {
  const lab = report('movement-offline')
  for (const [k, v] of Object.entries(lab.sha256)) checkHash(file(k), v)
  assert.deepEqual(lab.errors, [])
  proof.verified.touch = {
    sizes: lab.viewports.length,
    taps: lab.viewports.reduce((s, v) => s + v.hudTaps, 0),
    minCss: Math.min(...lab.viewports.map((v) => v.minCss))
  }
  checkHash(fromSource('reports/movement-offline.json'))
}
checkHash(fromSource('DEPLACEMENT.md'))
checkHash(fromSource('previews/entree.mp4'), motion.sha256)
const reel = report('motion-melee')
checkHash(fromSource('previews/melee.mp4'), reel.sha256)
assert.deepEqual([reel.width, reel.height, reel.fps, reel.frames], [1920, 1080, 60, 1600])
assert.deepEqual(
  reel.timeline.segments.map((s) => s.name),
  Object.keys(get('ui/hud/hud.json').controls.melee).map((id) => get('cats/' + id + '/' + id + '.meta.json').name)
)
for (const { start, contact, slow, contactSlow } of reel.timeline.segments) {
  assert.equal(contact - start, 25)
  assert.equal(contactSlow - slow, 30)
}
proof.verified.meleeVideo = { frames: reel.frames, segments: reel.timeline.segments.length, format: reel.format }
checkHash(fromSource('reports/motion-melee.json'))
checkHash(fromSource('previews/tournoi.png'))
checkHash(fromSource('INTEGRATION.md'))
checkHash(fromSource('reports/verification.json'))
checkHash(path.join(SRC, '..', 'assets/manifest.json'), reproduction.manifestSHA256)
json(file('verification-livraison.json'), proof)
checkHash(file('verification-livraison.json'))
write(
  file('SHA256SUMS.txt'),
  Object.entries(proof.checksums)
    .map(([name, value]) => value + '  ' + name + '\n')
    .join('')
)
console.log(proof.archives, proof.verified)
