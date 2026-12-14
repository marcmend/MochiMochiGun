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
  function bucket(a) {
    const k = a.path
    if (a.usage === 'reference') return 'mockups'
    if (a.type === 'svg' || a.type === 'license') return 'sources-and-licenses'
    if (k.startsWith('audio/')) return 'audio-on-demand'
    if (/^cats\/(accessories|[^/]+\/(customization|fur|details))/.test(k)) return 'customization'
    if (a.phase === 2) return 'kawaii-cam'
    if (a.phase === 3) return 'online'
    if (a.phase === 4) return 'expansion'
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
    if (/^(ui\/common\/bg-(paper|dawn)|ui\/icons\/gun_)/.test(k)) return 'combat'
    if (/^(ui\/common\/|ui\/icons\/|ui\/screens\/menu\/|moshi\/2d\/moshi_idle_ui)/.test(k)) return 'menu'
    if (/^ui\/screens\/(pass-play|arena|loading)\//.test(k) || /^moshi\/2d\/moshi_sleep/.test(k)) return 'local'
    if (k.startsWith('cats/')) {
      const [, cat, name] = k.split('/')
      if (name === 'icon.png' || name === 'portrait_neutral.png') return 'local'
      if (name === 'art_hissatsu.png') return 'special-' + cat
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
    let g = (groups[key] ??= { bytes: 0, files: [] })
    g.bytes += a.bytes
    g.files.push(a.path)
  }
  const sum = (arr) => arr.reduce((v, k) => v + groups[k].bytes, 0)
  const menus = ['title', 'shared-backdrop', 'menu'],
    selection = [...menus, 'local']
  const game = [...selection, ...duel.map((n) => 'cat-' + n), 'intro', 'torii', 'combat']
  const situations = {
    desktop: ['desktop', 'shared-backdrop', 'title'],
    title: ['title'],
    portrait: ['portrait', 'title'],
    menu: menus,
    selection,
    duel2d: [...game, 'torii-2d'],
    duel3d: [...game, 'torii-3d'],
    special: [...duel.map((n) => 'special-' + n), 'cut-in']
  }
  assert.equal(
    Object.values(groups).reduce((n, g) => n + g.files.length, 0),
    catalog.length
  )
  assert(sum(situations.title) < 5000000)
  let scenarios = Object.fromEntries(
    Object.entries(situations).map(([k, sets]) => [k, { bytes: sum(sets), groups: sets }])
  )
  let plan = {
    mode,
    unit: 'byte',
    scenario: { arena: 'shrine-torii', cats: duel, mode: 'pass-play' },
    scenarios,
    groups
  }
  json(path.join(SRC, 'reports', 'chargement-' + mode + '.json'), plan)
  console.log('Chargement', Object.fromEntries(Object.entries(scenarios).map(([k, v]) => [k, v.bytes])))
  return plan
}
if (process.argv[1] === fileURLToPath(import.meta.url)) makeLoadPlan(get('manifest.json'))
