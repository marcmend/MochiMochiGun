import { get, json, SRC } from '../art/core.mjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'

// Ordre conseillé pour la première partie locale. Les paquets sont disjoints.
// Changer les deux identifiants dans le scénario pour chiffrer un autre duel.
export function makeLoadPlan(manifest, mode = 'complet') {
  const groups = {},
    catalog = manifest.assets
  const duel = ['maine-coon', 'oriental']
  const deferred = new Map()
  for (const p of get('vfx/vfx.animations.json').pages) {
    let group
    if (p.keys.every((k) => /^(speed-lines|vignette-slowmo)_/.test(k))) group = 'slow-motion'
    if (p.keys.every((k) => k.startsWith('hissatsu-flash_'))) group = 'special-flash'
    if (group) for (const file of [p.json, p.image]) deferred.set('vfx/' + file, group)
  }
  function bucket(a) {
    const k = a.path
    if (a.usage === 'reference') return 'mockups'
    if (a.type === 'svg' || a.type === 'license') return 'sources-and-licenses'
    if (k.startsWith('audio/')) return 'audio-on-demand'
    if (/^cats\/(accessories|[^/]+\/(customization|fur|details))/.test(k)) return 'customization'
    if (a.phase === 2) return 'kawaii-cam'
    if (a.phase === 3) return 'online'
    if (a.phase === 4) return 'expansion'
    if (deferred.has(k)) return deferred.get(k)
    if (
      /^(branding\/(logo_small|favicon-32)\.png|moshi\/2d\/moshi_hero\.png|ui\/screens\/title\/|fonts\/(fonts\.css|dela-gothic-one\.woff2|m-plus-rounded-1c-bold\.woff2))/.test(
        k
      )
    )
      return 'title'
    if (k === 'ui/common/bg-night.png') return 'shared-backdrop'
    if (k.startsWith('ui/screens/desktop/')) return 'desktop'
    if (/^(ui\/screens\/rotate\/|moshi\/2d\/moshi_roll)/.test(k)) return 'portrait'
    if (k.startsWith('branding/')) return 'brand-on-demand'
    if (k.startsWith('fonts/') && k.includes('bitmap')) return 'combat'
    if (k.startsWith('fonts/')) return 'menu'
    if (/^ui\/common\/bg-(paper|dawn)/.test(k)) return 'alternative-backdrops'
    if (/^ui\/icons\/gun_/.test(k)) return 'toy-icons'
    if (/^(ui\/common\/|ui\/icons\/|ui\/screens\/menu\/|moshi\/2d\/moshi_idle_ui)/.test(k)) return 'menu'
    if (/^ui\/screens\/(pass-play|arena|loading)\//.test(k) || /^moshi\/2d\/moshi_sleep/.test(k)) return 'local'
    if (k.startsWith('cats/')) {
      const [, cat, name] = k.split('/')
      if (name === 'icon.png' || name === 'portrait_neutral.png') return 'local'
      if (name === 'art_hissatsu.png') return 'special-' + cat
      if (name === 'art_full.png' || name === 'name_jp.png') return 'presentation-' + cat
      return 'cat-' + cat
    }
    if (k.startsWith('arenas/')) {
      if (k.endsWith('thumb.png') || k.endsWith('title_jp.png')) return 'local'
      if (k.endsWith('bg_mid.png')) return 'torii-2d'
      if (k.endsWith('scene.glb')) return 'torii-3d'
      if (k.includes('/props_')) return 'ambient'
      return 'torii'
    }
    if (k.startsWith('moshi/3d/')) return 'torii-3d'
    if (k.includes('/moshi_judgment_') || k.includes('/screens/judgment/')) return 'judgments'
    if (k.includes('/moshi_stamp') || k.includes('/screens/victory/')) return 'results'
    if (k.includes('/screens/hissatsu/')) return 'cut-in'
    if (k.includes('/screens/settings/')) return 'settings'
    if (k.includes('/screens/pause/')) return 'pause'
    if (k === 'moshi/2d/moshi_hajime.png' || k === 'ui/screens/intro/hajime_jp.png') return 'flat-hajime'
    if (k.includes('/screens/intro/') || /\/moshi_(announce|hajime)\.png$/.test(k)) return 'intro'
    if (/^guns\/(signature|basket)\//.test(k) || /^projectiles\/(?!projectiles\.)/.test(k))
      return 'standalone-duplicates'
    return 'combat'
  }
  for (let a of catalog) {
    let key = bucket(a)
    let g = (groups[key] ??= { bytes: 0, rgbaBytes: 0, files: [] })
    g.bytes += a.bytes
    if (a.path.endsWith('.png')) g.rgbaBytes += 4 * a.width * a.height
    g.files.push(a.path)
  }
  const sum = (arr) => arr.reduce((v, k) => v + groups[k].bytes, 0)
  const menus = ['title', 'shared-backdrop', 'menu'],
    selection = [...menus, 'local', 'toy-icons', ...duel.map((n) => 'presentation-' + n)]
  const game = [...selection, ...duel.map((n) => 'cat-' + n), 'intro', 'torii', 'combat']
  const situations = {
    desktop: ['desktop', 'shared-backdrop', 'title'],
    title: ['title'],
    portrait: ['portrait', 'title'],
    menu: menus,
    selection,
    duel2d: [...game, 'torii-2d'],
    duel3d: [...game, 'torii-3d'],
    slowmo: ['slow-motion'],
    special: [...duel.map((n) => 'special-' + n), 'cut-in', 'special-flash']
  }
  assert.equal(
    Object.values(groups).reduce((n, g) => n + g.files.length, 0),
    catalog.length
  )
  assert(sum(situations.title) < 5000000)
  let scenarios = Object.fromEntries(
    Object.entries(situations).map(([k, sets]) => [
      k,
      { bytes: sum(sets), rgbaBytes: sets.reduce((n, key) => n + groups[key].rgbaBytes, 0), groups: sets }
    ])
  )
  let plan = {
    mode,
    unit: 'byte',
    scenario: { arena: 'shrine-torii', cats: duel, mode: 'pass-play' },
    scenarios,
    textures: texturePlan(catalog, groups, duel),
    groups
  }
  json(path.join(SRC, 'reports', 'chargement-' + mode + '.json'), plan)
  console.log('Chargement', Object.fromEntries(Object.entries(scenarios).map(([k, v]) => [k, v.bytes])))
  return plan
}
// Estimation d'un seul exemplaire RGBA8 à sa taille native. Les noms désignent des
// ensembles de textures simultanées et non une liste à accumuler pendant le jeu.
function texturePlan(catalog, groups, duel) {
  const sizes = new Map(catalog.filter((a) => a.path.endsWith('.png')).map((a) => [a.path, 4 * a.width * a.height]))
  const png = (...ids) => ids.flatMap((k) => groups[k].files.filter((p) => sizes.has(p)))
  const select = (files, re) => files.filter((p) => re.test(p))
  const fromDuel = (re) =>
    duel.flatMap((id) =>
      catalog.filter((a) => a.path.startsWith('cats/' + id + '/') && re.test(a.path)).map((a) => a.path)
    )
  const blocks = {}
  const group = (id, paths) => {
    const list = [...new Set(paths)].sort()
    assert(list.length > 0 && list.every((p) => sizes.has(p)), id)
    blocks[id] = { rgbaBytes: list.reduce((n, k) => n + sizes.get(k), 0), files: list }
  }
  group('title', png('title'))
  group('night', png('shared-backdrop'))
  group(
    'menu',
    png('menu').filter((p) => !p.includes('moshi_idle_ui'))
  )
  group('mascot', ['moshi/2d/moshi_idle_ui.png'])
  const cards = fromDuel(/\/(portrait_neutral|icon)\.png$/)
  group('cards', cards)
  group('toy-icons', png('toy-icons'))
  group('sash', ['ui/screens/pass-play/sash.png'])
  group(
    'selection',
    select(png('local'), /^(cats\/|ui\/screens\/pass-play\/)/).filter(
      (p) => !cards.includes(p) && !p.endsWith('/sash.png')
    )
  )
  group('fighters', fromDuel(/\/(art_full|name_jp)\.png$/))
  group('previews', select(png('local'), /^(arenas\/|ui\/screens\/arena\/)/))
  group('loading', select(png('local'), /^(moshi\/|ui\/screens\/loading\/)/))
  group('shoji', select(png('intro'), /\/(shoji-left|shoji-right|lock)\.png$/))
  group('announce', select(png('intro'), /\/(battle_jp|court|moshi_announce)\.png$/))
  group('fighter-intro', select(png('intro'), /\/fighter-sash\.png$/))
  group('hajime', select(png('intro'), /\/hajime-/))
  group(
    'arena',
    png('torii').filter((p) => !p.endsWith('terrain_mask.png'))
  )
  group('mask', select(png('torii'), /terrain_mask\.png$/))
  group('flat', png('torii-2d'))
  group('hud', png('combat'))
  group(
    'cats',
    duel
      .map((id) => 'cats/' + id + '/' + id + '.png')
      .concat(fromDuel(/\/portrait_\w+\.png$/).filter((p) => !cards.includes(p)))
  )
  group('slowmo', png('slow-motion'))
  group('special', png('cut-in', 'special-flash', ...duel.map((id) => 'special-' + id)))
  group('ambient', png('ambient'))
  group('results', png('results'))
  group('judgments', png('judgments'))
  const assigned = Object.values(blocks).flatMap((b) => b.files)
  assert.equal(assigned.length, new Set(assigned).size)
  const world = ['arena', 'hud', 'cats', 'cards', 'toy-icons']
  const scenes = {
    title: ['title'],
    menu: ['menu', 'night', 'mascot'],
    selection: ['menu', 'night', 'selection', 'sash', 'toy-icons', 'fighters', 'cards'],
    chooseArena: ['menu', 'night', 'previews'],
    loading: ['menu', 'night', 'loading', 'mask'],
    shoji: ['shoji'],
    announce: ['announce'],
    fighters: ['fighter-intro', 'sash', 'fighters', 'night', 'cards'],
    arena2d: ['arena', 'flat', 'previews', 'cards'],
    hajime: ['hajime'],
    duel2d: [...world, 'flat', 'mascot'],
    duel3d: world,
    victory: ['menu', 'night', 'results', 'cats', 'cards']
  }
  const describe = (ids) => ({ blocks: ids, rgbaBytes: ids.reduce((n, id) => n + blocks[id].rgbaBytes, 0) })
  return {
    pixelFormat: 'RGBA8',
    copies: 1,
    mipmaps: false,
    scenes: Object.fromEntries(Object.entries(scenes).map(([id, ids]) => [id, describe(ids)])),
    optional: ['ambient', 'slowmo', 'special', 'judgments'],
    blocks
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) makeLoadPlan(get('manifest.json'))
