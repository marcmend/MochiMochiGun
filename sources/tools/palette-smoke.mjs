// Test d'intégration facultatif dans l'hôte local. Lancer MMG_URL=… node tools/palette-smoke.mjs.
// Chrome, Playwright et le jeu en mode développement sont nécessaires. Aucun accès caméra.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { SRC, CACHE, read, json, playerColors } from '../art/core.mjs'
import { cats, arenas } from '../art/design.mjs'
import { variants } from './player-colors.mjs'
import { sha } from './manifest.mjs'
const url = new URL(process.env.MMG_URL || 'https://localhost:5173/')
assert(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
const viewport = { width: 844, height: 390 },
  colors = Object.keys(playerColors)
const players = cats.map(({ id, name }) => ({ catId: id, name }))
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (fs.existsSync(mac) ? mac : undefined),
  args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
})
const result = {
  manifestSHA256: sha(read('manifest.json')),
  browser: browser.version(),
  viewport,
  deviceScaleFactor: 2,
  physicalDevice: false,
  playerColors,
  fonts: [],
  textures: [],
  screenshots: {},
  tests: [],
  errors: []
}
const shots = path.join(CACHE, 'palette')
fs.mkdirSync(shots, { recursive: true })
const testText = '全画面♥'
async function fonts(page, ctx) {
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  const requests = await page.evaluate(async (sample) => {
    const current = document.querySelector('#rotate-fs .fs-jp')
    const box = document.createElement('div')
    box.id = 'probe'
    box.style.cssText = 'position:fixed;inset:0;background:white;z-index:99999;color:black;'
    document.body.append(box)
    const faces = [
      ['Dela Gothic One', 400],
      ['M PLUS Rounded 1c', 400],
      ['M PLUS Rounded 1c', 700],
      ['Yuji Syuku', 400]
    ]
    for (const [family, weight] of faces) {
      const line = document.createElement('div')
      line.style.font = weight + ' 40px "' + family + '"'
      line.textContent = sample
      box.append(line)
      if (!(await document.fonts.load(line.style.font, sample)).length) throw Error(family)
    }
    await document.fonts.ready
    box.getBoundingClientRect()
    return { faces, button: current?.textContent }
  }, testText)
  assert.equal(requests.button, testText.slice(0, 3))
  const { root } = await cdp.send('DOM.getDocument')
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '#probe > div' })
  assert.equal(nodeIds.length, 4)
  for (const [i, nodeId] of nodeIds.entries()) {
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
    assert.equal(fonts.length, 1, JSON.stringify(fonts))
    const [font] = fonts
    assert(font.isCustomFont)
    assert.equal(font.glyphCount, Array.from(testText).length)
    result.fonts.push({ css: requests.faces[i], sample: testText, ...font })
  }
  await page.screenshot({ path: path.join(shots, 'fonts.png'), clip: { x: 0, y: 0, width: 365, height: 245 } })
  await page.locator('#probe').evaluate((node) => node.remove())
  await cdp.detach()
}
async function run(arena, index) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    ignoreHTTPSErrors: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  })
  try {
    await ctx.route('**/*', (route) => {
      const u = new URL(route.request().url())
      return u.origin === url.origin || ['data:', 'blob:'].includes(u.protocol) ? route.continue() : route.abort()
    })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => {
      result.errors.push(e.message)
      console.error(e.message)
    })
    page.on('response', (resp) => {
      if (resp.status() >= 400 && resp.url().includes('/assets/'))
        result.errors.push([resp.status(), new URL(resp.url()).pathname])
    })
    await page.goto(url.href)
    await page.waitForFunction(() => window.__mmg?.scene.isActive('Title'), null, { timeout: 40000 })
    if (!index) await fonts(page, ctx)
    await page.evaluate(
      (data) => {
        window.__mmg.scene.getScene('Title').scene.start('Battle', data)
      },
      { arenaId: arena, players }
    )
    await page.waitForFunction(
      () => window.__mmg.scene.isActive('Hud') && window.__mmg.scene.getScene('Battle').cats.length === 8
    )
    const expected = colors.flatMap((color) =>
      variants.map(([id, suffix, w, h]) => ['hud-' + id + '_' + color + suffix, w, h, 'IMG'])
    )
    const textures = await page.evaluate(
      (keys) => {
        const tx = window.__mmg.textures
        return keys.map((k) => {
          if (!tx.exists(k)) return [k, 'absent']
          const im = tx.get(k).getSourceImage()
          return [k, im.width, im.height, im.tagName]
        })
      },
      expected.map((k) => k[0])
    )
    assert.deepEqual(textures, expected)
    if (!index) result.textures = textures
    await page.waitForFunction(() => window.__mmg.scene.getScene('Battle').state === 'banner')
    await page.waitForTimeout(720)
    await page.touchscreen.tap(viewport.width / 2, viewport.height / 2)
    await page.waitForFunction(() => window.__mmg.scene.getScene('Battle').state === 'play')
    const later = page.locator('.kc-nudge-no')
    await later.waitFor({ state: 'visible', timeout: 1400 }).catch(() => {})
    if (await later.isVisible()) await later.click()
    // Le même tour initial sert aux huit cartes. Déplacer brièvement la vue hors de la carte
    // pour que le HUD crée aussi ses 8 indicateurs, puis la remettre avant le rendu suivant.
    const all = await page.evaluate(async () => {
      const g = window.__mmg,
        b = g.scene.getScene('Battle'),
        h = g.scene.getScene('Hud')
      const active = h.cards.map((card) => {
        h.drawCard(card, true)
        const key = card.bg.texture.key
        h.drawCard(card, false)
        return key
      })
      const normal = h.cards.map((c) => c.bg.texture.key)
      const markers = b.cats.map((cat) => cat.marker.texture.key)
      await new Promise((resolve) => {
        h.events.once('preupdate', () => {
          const view = b.cameras.main.worldView,
            prev = view.x
          view.x = -99999
          h.events.once('postupdate', () => {
            view.x = prev
            resolve()
          })
        })
      })
      const rings = h.children.list
        .map((c) => c.data?.get('ring')?.texture.key)
        .filter(Boolean)
        .sort()
      return { active, normal, markers, rings }
    })
    assert.deepEqual(
      all.active,
      colors.map((k) => 'hud-player-card_' + k + '_active')
    )
    assert.deepEqual(
      all.normal,
      colors.map((k) => 'hud-player-card_' + k)
    )
    assert.deepEqual(
      all.markers,
      colors.map((k) => 'hud-marker_' + k)
    )
    assert.deepEqual(all.rings, colors.map((k) => 'hud-offscreen_' + k).sort())
    const turns = []
    for (const idx of [6, 7]) {
      // Accélérer la rotation pour vérifier les joueurs 7 et 8 dans l'état « play ».
      await page.evaluate((id) => {
        const b = window.__mmg.scene.getScene('Battle')
        b.match.turnIdx = id - 1
        b.turn = b.match.nextTurn()
        b.startPlay()
      }, idx)
      await page.waitForTimeout(900)
      const snap = await page.evaluate(() => {
        const g = window.__mmg,
          b = g.scene.getScene('Battle'),
          h = g.scene.getScene('Hud')
        return {
          active: b.current.player.index,
          marker: b.current.marker.texture.key,
          cards: h.cards.map((c) => c.bg.texture.key),
          fallbacks: g.textures.getTextureKeys().filter((k) => k.endsWith('~tint'))
        }
      })
      assert.equal(snap.active, idx)
      assert.equal(snap.marker, 'hud-marker_' + colors[idx])
      assert.deepEqual(
        snap.cards,
        colors.map((k, i) => 'hud-player-card_' + k + (i === idx ? '_active' : ''))
      )
      assert.deepEqual(snap.fallbacks, [])
      turns.push(snap)
      const name = 'hud-' + arena + '-' + colors[idx] + '.png'
      await page.screenshot({ path: path.join(shots, name), scale: 'css' })
    }
    result.tests.push({
      arena,
      players: players.length,
      verifiedTextures: textures.length,
      rings: all.rings.length,
      turns
    })
    console.log(
      arena,
      '·',
      players.length,
      'joueurs ·',
      textures.length,
      'textures ·',
      all.rings.length,
      'indicateurs'
    )
  } finally {
    await ctx.close()
  }
}
try {
  for (const [i, arena] of arenas.entries()) await run(arena.id, i)
  assert.deepEqual(result.errors, [])
  for (const [arena, color] of [
    ['moshi-salon', 'orange'],
    ['onsen-volcan', 'teal']
  ]) {
    const name = 'hud-huit-' + color + '-844.png'
    const target = path.join(SRC, 'previews', name)
    fs.copyFileSync(path.join(shots, 'hud-' + arena + '-' + color + '.png'), target)
    result.screenshots[name] = sha(read(target))
  }
  json(path.join(SRC, 'reports/couleurs-jeu.json'), result)
} finally {
  await browser.close()
}
