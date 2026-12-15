// Tests de relecture en Chrome local, sans accès réseau. Dépendance du jeu hôte, playwright-core.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { get, read, CACHE, SRC, json } from '../art/core.mjs'
import { sha } from './manifest.mjs'
import { cats } from '../art/design.mjs'
const out = path.join(CACHE, 'move'),
  folder = path.join(SRC, 'livraisons')
fs.mkdirSync(out, { recursive: true })
const local = (file) => pathToFileURL(path.join(folder, file)).href
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (fs.existsSync(chrome) ? chrome : undefined)
})
const suite = {
  browser: 'Chrome ' + browser.version(),
  physicalDevice: false,
  offline: true,
  viewports: [],
  actors: [],
  errors: []
}
const shots = (p, name) => p.screenshot({ path: path.join(out, 'review-' + name + '.png'), scale: 'css' })
async function visit(width, height) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    offline: true
  })
  const page = await ctx.newPage()
  page.setDefaultTimeout(5800)
  page.on('pageerror', (e) => suite.errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) suite.errors.push('Réseau ' + r.url().slice(0, 100))
  })
  const tap = (target) => page.locator(target).tap()
  await page.goto(local('deplacement-melee.html'))
  await page.waitForSelector('#lab[data-frame]')
  const stats = { width, height, commands: 0, minCss: 1000, views: 0, hudTaps: 0 }
  const check = async (selector) => {
    const targets = await page.locator(selector).evaluateAll((els) =>
      els
        .map((el) => {
          let { left: x, top: y, width: w, height: h } = el.getBoundingClientRect()
          return { id: el.id || el.getAttribute('aria-label') || el.innerText, x, y, w, h }
        })
        .filter((r) => !!r.w)
    )
    for (let [i, { x, y, w, h, id }] of targets.entries()) {
      assert(x >= 0 && y >= 0 && x + w <= width + 0.1 && y + h <= height + 0.1, 'Hors écran ' + id)
      assert(Math.min(w, h) >= 43.95, 'Cible ' + id + ' ' + [w, h])
      stats.minCss = Math.min(stats.minCss, w, h)
      for (const r of targets.slice(i + 1)) {
        if (
          Math.min(x + w, r.x + r.w) - Math.max(x, r.x) > 0.1 &&
          Math.min(y + h, r.y + r.h) - Math.max(y, r.y) > 0.1
        )
          throw Error('Cibles superposées ' + id + ' et ' + r.id)
      }
    }
    return targets.length
  }
  const lab = page.locator('#lab')
  await shots(page, 'vue-' + width)
  stats.commands = await check('button,#pad')
  await tap('#aim')
  await page.waitForSelector('#lab[data-mode="aim"]')
  await check('button,#pad')
  await tap('#move')
  await page.waitForSelector('#lab[data-mode="move"]')
  if (width === 844) {
    const vfx = get('vfx/vfx.animations.json')
    for (let [i, cat] of cats.entries()) {
      const key = 'melee-' + cat.id
      await page.locator('.pick').nth(i).tap()
      await page.waitForFunction((k) => document.querySelector('#lab').dataset.fx === k, key)
      assert.equal(await page.locator('.pick[aria-pressed=true]').textContent(), cat.name)
      const poses = []
      for (let j = 0; j < 6; j++) {
        await page.locator('.pose').nth(j).tap()
        let target = 'melee_0' + (j + 1)
        await page.waitForFunction((k) => document.querySelector('#lab').dataset.frame === k, target)
        poses.push(await lab.getAttribute('data-frame'))
        if (j === 3) await shots(page, cat.id)
      }
      suite.actors.push({ id: cat.id, poses, impact: key, impactFrames: vfx.animations[key].frames.length })
    }
    await tap('#miss')
    await tap('#slow')
    await tap('#strike')
    await page.waitForSelector('#lab[data-fx="melee-whiff"]')
    await shots(page, 'whiff')
    assert.equal(await page.locator('#slow').getAttribute('aria-pressed'), 'true')
    await page.waitForSelector('#lab[data-frame^="idle"]')
    await tap('#slow')
    await tap('#miss')
    await tap('#jump')
    await page.waitForSelector('#lab[data-frame^="jump-air"]')
    await page.waitForSelector('#lab[data-frame^="idle"]')
    const pad = page.locator('#pad'),
      r = await pad.boundingBox()
    let client = await ctx.newCDPSession(page)
    const touch = (type, dx = 0) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: r.x + r.width / 2 + dx, y: r.y + r.height / 2, id: 1 }]
      })
    await touch('touchStart')
    for (let dir of [1, -1]) {
      await touch('touchMove', dir * 42)
      await page.waitForSelector('#lab[data-frame^="walk"] #pad[aria-valuenow="' + dir + '"]')
      assert.equal(await pad.getAttribute('aria-valuenow'), String(dir))
    }
    await touch('touchEnd')
    await page.waitForSelector('#pad[aria-valuenow="0"]')
    assert.equal(await pad.getAttribute('aria-valuenow'), '0')
    suite.extra = ['idle', 'aim', 'jump-air', 'walk-left', 'walk-right', 'melee-whiff', 'slow']
  }
  await page.goto(local('test-hud.html'))
  await page.waitForSelector('.card')
  const cards = page.locator('.card')
  assert.equal(await cards.count(), 6)
  await shots(page, 'menus-' + width)
  for (let i = 0; i < 6; i++) {
    await cards.nth(i).tap()
    const count = await check('.hot')
    for (let j = 0; j < count; j++) {
      let target = page.locator('.hot').nth(j)
      await target.tap()
      assert((await target.getAttribute('class')).includes('pass'))
    }
    await tap('#review')
    const score = await page.locator('#score').textContent()
    assert.equal(score, count + ' sur ' + count + ' testées')
    stats.hudTaps += count
    stats.views++
    await tap('#back')
  }
  stats.minCss = +stats.minCss.toFixed(2)
  suite.viewports.push(stats)
  await ctx.close()
  console.log(stats)
}
try {
  for (let [w, h] of [
    [844, 390],
    [640, 360],
    [812, 375],
    [896, 384]
  ])
    await visit(w, h)
  assert.deepEqual(suite.errors, [])
  suite.sha256 = Object.fromEntries(
    ['test-hud.html', 'deplacement-melee.html'].map((k) => [k, sha(read(path.join(folder, k)))])
  )
  json(path.join(SRC, 'reports', 'movement-offline.json'), suite)
} finally {
  await browser.close()
}
