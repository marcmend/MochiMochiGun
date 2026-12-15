// Test local optionnel du jeu hôte. Aucun fichier de jeu à patcher, aucun réseau hors du poste.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { CACHE, json } from '../art/core.mjs'
import { cats } from '../art/design.mjs'
const url = new URL(process.env.MMG_URL || 'https://localhost:5173/')
if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) throw Error('Serveur de test local requis')
const out = path.join(CACHE, 'move', 'game')
fs.mkdirSync(out, { recursive: true })
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (fs.existsSync(mac) ? mac : undefined),
  args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
})
const ctx = await browser.newContext({
  viewport: { width: 844, height: 390 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  ignoreHTTPSErrors: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
})
await ctx.route('**/*', (route) => {
  const u = new URL(route.request().url())
  return u.origin === url.origin || ['data:', 'blob:'].includes(u.protocol) ? route.continue() : route.abort()
})
const page = await ctx.newPage(),
  errors = [],
  warnings = [],
  cdp = await ctx.newCDPSession(page)
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(String(e))
})
page.on('response', (resp) => {
  if (resp.status() >= 400 && resp.url().includes('/assets/')) errors.push([resp.status(), resp.url()])
})
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') warnings.push(m.text().slice(0, 200))
})
const wait = (ms) => page.waitForTimeout(ms)
const reverse = process.argv.includes('--left'),
  dual = process.argv.includes('--jump'),
  hit = !process.argv.includes('--miss')
const suffix = (reverse ? '-left' : '') + (dual ? '-jump' : '') + (hit ? '' : '-miss')
const shot = async (name, dpr = false) =>
  page.screenshot({ path: path.join(out, name + suffix + '.png'), scale: dpr ? 'device' : 'css' })
const state = () =>
  page.evaluate(() => {
    const g = window.__mmg,
      b = g.scene.getScene('Battle'),
      h = g.scene.getScene('Hud')
    return {
      scenes: g.scene.getScenes(true).map((x) => x.scene.key),
      state: b.state,
      mode: h?.mode,
      ki: b.current?.kiLeft,
      controls: h.moveUi?.visible,
      meleeTexture: h.moveUi?.meleeBtns.get(b.current?.def.id)?.img.texture.key,
      joystickTexture: h.moveUi?.joyKnob.texture.key,
      jumpTexture: h.moveUi?.jumpBtn.img.texture.key,
      grounded: b.current?.grounded,
      kiVisible: h.controls?.visible,
      weaponVisible: h.weaponBtn?.visible,
      aimGroup: h.moveUi?.aimGroup.visible,
      moveGroup: h.moveUi?.moveGroup.visible,
      used: b.meleeUsed,
      joy: h.moveUi?.joyDir,
      walk: b.current?.walkDir,
      can: b.canMelee,
      here: b.cats?.map((c) => [c.def.id, Math.round(c.x), Math.round(c.y), c.hp]),
      melee: b.current?.meleeTiming()
    }
  })
const runId = process.argv[2] || 'maine-coon'
const second = runId === 'oriental' ? 'bengal' : 'oriental'
async function main() {
  await page.goto(url.href)
  await page.waitForFunction(() => window.__mmg?.scene.isActive('Title'), null, { timeout: 35000 })
  const { W, H, sx, sy } = await page.evaluate(() => {
    const {
      width: W,
      height: H,
      displayScale: { x: sx, y: sy }
    } = window.__mmg.scale
    return { W, H, sx, sy }
  })
  console.log({ W, H, sx, sy })
  const tap = (x, y) => page.touchscreen.tap(x / sx, y / sy)
  const touch = (type, ...points) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x: x / sx, y: y / sy, id: id + 1 }))
    })
  await page.evaluate(
    ([catId, opponent]) => {
      const title = window.__mmg.scene.getScene('Title')
      title.scene.start('Battle', {
        arenaId: 'shrine-torii',
        players: [
          { name: 'Milo', catId },
          { name: 'Yuzu', catId: opponent }
        ]
      })
    },
    [runId, second]
  )
  await page.waitForFunction(
    () => window.__mmg?.scene.isActive('Hud') && window.__mmg.scene.getScene('Battle').cats.length === 2
  )
  const art = await page.evaluate(
    (ids) => {
      const game = window.__mmg,
        b = game.scene.getScene('Battle')
      // Même plateau de départ à chaque prise. Deux points du terrain d'origine.
      for (let j = 0; j < 2; j++) {
        const cat = b.cats[j],
          x = [960, 1600][j]
        cat.x = x
        cat.y = b.terrain.groundBelow(x, 480)
        cat.aimAngle = j ? Math.PI + 0.6 : -0.6
        cat.facing = j ? -1 : 1
      }
      b.camTarget.set(960, 500)
      b.cameras.main.centerOn(960, 500)
      const textures = {}
      for (let name of [
        'joystick-base',
        'joystick-knob_pressed',
        'joystick-knob_normal',
        ...['move', 'aim', ...ids.map((id) => 'melee-' + id)].flatMap((id) =>
          ['normal', 'pressed', 'disabled'].map((s) => 'btn-' + id + '_' + s)
        )
      ]) {
        const key = 'hud-' + name
        if (!game.textures.exists(key)) {
          textures[name] = null
          continue
        }
        const img = game.textures.get(key).source[0]
        textures[name] = [img.width, img.height, img.image?.tagName]
      }
      let animations = {}
      for (let [key] of [
        ...ids.map((id) => [id + '-melee']),
        ...[...ids, 'whiff'].map((id) => ['vfx:melee-' + id])
      ]) {
        let a = game.anims.get(key)
        animations[key] = a ? [a.frameRate, a.frames.length, a.repeat, a.frames[0].frame.name] : null
      }
      return { textures, animations }
    },
    cats.map((d) => d.id)
  )
  console.log('montage', JSON.stringify(art.animations))
  await page.waitForFunction(() => window.__mmg?.scene.getScene('Battle').state === 'banner')
  await wait(680)
  await tap(W * 0.5, H * 0.5)
  await page.waitForFunction(() => window.__mmg?.scene.getScene('Battle').state === 'play', null, { timeout: 6000 })
  // Ne jamais demander l’accès à une caméra. Fermer le rappel par la commande « Plus tard ».
  const later = page.locator('.kc-nudge-no')
  await later.waitFor({ state: 'visible', timeout: 3300 }).catch(() => {})
  if (await later.isVisible()) await later.click()
  await wait(370)
  await shot('aim-' + runId)
  await tap(112, H - 118)
  await wait(230)
  const rest = await state()
  console.log('au repos', rest)
  assert.equal(rest.mode, 'move')
  await shot('move-' + runId)
  await shot('move-' + runId + '@2x', true)
  await touch('touchStart', [205, H - 175])
  await touch('touchMove', [216, H - 175])
  await wait(130)
  const near = await state()
  await touch('touchMove', [162, H - 175])
  await wait(95)
  const left = await state()
  await touch('touchMove', [275, H - 175])
  await wait(265)
  const moving = await state()
  await shot('walk-' + runId)
  await shot('walk-' + runId + '@2x', true)
  let jumping = null
  if (dual) {
    await touch('touchStart', [275, H - 175], [W - 138, H - 150])
    await wait(100)
    jumping = await state()
    console.log('Multi-touch', jumping)
    await shot('jump-' + runId)
  }
  await touch('touchEnd')
  await wait(125)
  if (dual) {
    assert.equal(jumping.joy, 1)
    assert.equal(jumping.grounded, false)
    assert.equal(jumping.jumpTexture, 'hud-jump_pressed')
    await page.waitForFunction(() => window.__mmg.scene.getScene('Battle').current.grounded, null, { timeout: 5000 })
    await wait(130)
  }
  await page.evaluate(
    ({ hit, reverse }) => {
      const b = window.__mmg.scene.getScene('Battle')
      const [cat, rival] = b.cats
      if (hit) {
        if (reverse) {
          cat.facing = -1
          cat.aimAngle = Math.PI + 0.6
        }
        const x = cat.x + (reverse ? -62 : 62)
        rival.x = x
        rival.y = b.terrain.groundBelow(x, 480)
      }
      const frames = [],
        effects = [],
        gunVisible = []
      window.mmgMoveTrace = { frames, effects, gunVisible }
      b.events.on('postupdate', () => {
        if (!b.meleeUsed) return
        const img = String(cat.body.frame.name)
        if (img.startsWith('melee_') && img !== frames.at(-1)) {
          frames.push(img)
          gunVisible.push(cat.gun.visible)
        }
        for (const item of b.children.list) {
          if (!String(item.frame?.name).startsWith('melee-')) continue
          if (!effects.some((e) => e.vfx === item.frame.name))
            effects.push({ vfx: item.frame.name, body: img, flipX: item.flipX })
        }
      })
    },
    { hit, reverse }
  )
  await tap(W - 335, H - 150)
  await wait(reverse ? 281 : 222)
  await shot('strike-' + runId)
  await wait(480)
  const used = await state()
  const trace = await page.evaluate(() => window.mmgMoveTrace)
  console.log('impact', trace)
  await shot('used-' + runId)
  await tap(W - 112, H - 330)
  await wait(180)
  const reset = await state()
  console.log('fin', reset)
  json(path.join(out, runId + suffix + '.json'), {
    viewport: [844, 390],
    deviceScaleFactor: 2,
    W,
    H,
    sx,
    sy,
    runId,
    art,
    rest,
    near,
    left,
    moving,
    jumping,
    used,
    reset,
    trace,
    warnings,
    errors
  })
  assert.equal(near.joy, 0)
  assert.equal(left.joy, -1)
  assert.equal(moving.joy, 1)
  assert(moving.kiVisible && !moving.weaponVisible && moving.moveGroup && !moving.aimGroup)
  assert(!reset.kiVisible && reset.weaponVisible && !reset.moveGroup && reset.aimGroup)
  assert.equal(moving.joystickTexture, 'hud-joystick-knob_pressed')
  assert.equal(used.joystickTexture, 'hud-joystick-knob_normal')
  assert.equal(rest.meleeTexture, 'hud-btn-melee-' + runId + '_normal')
  assert.equal(used.meleeTexture, 'hud-btn-melee-' + runId + '_disabled')
  assert.equal(used.used, true)
  assert.equal(used.can, false)
  assert(trace.frames.length > 0)
  assert(trace.gunVisible.every((v) => !v))
  if (hit) assert(trace.effects.some((e) => e.vfx.startsWith('melee-' + runId + '_')))
  else {
    assert.equal(used.here[1][3], rest.here[1][3])
    assert(trace.effects.some((e) => e.vfx.startsWith('melee-whiff_')))
  }
  assert.equal(reset.mode, 'aim')
  assert.equal(Object.keys(art.textures).length, 33)
  for (let [key, shape] of Object.entries(art.textures)) {
    const size = key === 'joystick-base' ? 280 : key.startsWith('joystick-') ? 130 : 180
    assert.deepEqual(shape, [size, size, 'IMG'], key)
  }
  for (let [id, data] of Object.entries(art.animations)) {
    assert.ok(data, id)
    let fx = id.startsWith('vfx:')
    assert.deepEqual(
      data.slice(0, 3),
      [fx ? 20 : 16, !fx ? 6 : id.endsWith('whiff') ? 5 : id.endsWith('bengal') ? 8 : 7, 0],
      id
    )
  }
  assert.deepEqual(errors, [])
}
try {
  await main()
} catch (e) {
  console.log(warnings.slice(-6))
  await shot('failure').catch(() => {})
  console.log(await state().catch(() => null))
  throw e
} finally {
  await browser.close()
}
