// Relire les essais instrumentés du projet hôte, après movement-smoke.mjs.
import assert from 'node:assert/strict'
import path from 'node:path'
import { CACHE, SRC, read, get, json, pngRead } from '../art/core.mjs'
import { cats } from '../art/design.mjs'
import { sha } from './manifest.mjs'
const tests = [...cats.map(({ id }) => id), 'siamese-miss', 'bengal-jump', 'british-shorthair-left']
const records = path.join(CACHE, 'move/game')
const shots = path.join(SRC, 'previews')
const animations = get('vfx/vfx.animations.json').animations
const report = {
  browser: 'Chrome',
  physicalDevice: false,
  input: 'Touch',
  viewport: [844, 390],
  deviceScaleFactor: 2,
  manifestSHA256: sha(read('manifest.json')),
  hudTextures: 33,
  clips: 17,
  cases: [],
  screenshots: {},
  notes: []
}
for (const name of tests) {
  const r = get(path.join(records, name + '.json'))
  const { runId: id, trace, rest, near, left, moving, jumping, used, reset } = r
  const meta = get('cats/' + id + '/' + id + '.meta.json')
  const clip = meta.animations.melee
  const miss = name.endsWith('-miss'),
    effect = miss ? 'melee-whiff' : 'melee-' + id
  assert.deepEqual(r.viewport, report.viewport)
  assert.equal(r.deviceScaleFactor, report.deviceScaleFactor)
  assert.deepEqual(r.errors, [])
  assert.deepEqual(r.warnings, [])
  assert.equal(Object.keys(r.art.textures).length, report.hudTextures)
  for (const [key, val] of Object.entries(r.art.textures)) {
    const size = key === 'joystick-base' ? 280 : key.startsWith('joystick-') ? 130 : 180
    assert.deepEqual(val, [size, size, 'IMG'], name + ' · ' + key)
  }
  assert.equal(Object.keys(r.art.animations).length, report.clips)
  for (const [key, val] of Object.entries(r.art.animations)) {
    const actor = key.split('-melee')[0],
      a = key.startsWith('vfx:')
        ? animations[key.slice(4)]
        : get('cats/' + actor + '/' + actor + '.meta.json').animations.melee
    assert.deepEqual(val, [a.fps, a.frames.length, 0, a.frames[0]])
  }
  assert.deepEqual(trace.frames, clip.frames, name)
  assert.deepEqual(
    trace.gunVisible,
    clip.frames.map(() => false)
  )
  assert.deepEqual(
    trace.effects.map((e) => e.vfx),
    animations[effect].frames,
    name
  )
  assert.equal(rest.meleeTexture, 'hud-btn-melee-' + id + '_normal')
  assert.equal(used.meleeTexture, 'hud-btn-melee-' + id + '_disabled')
  assert.deepEqual([near.joy, left.joy, moving.joy, used.joy], [0, -1, 1, 0])
  assert.equal(moving.joystickTexture, 'hud-joystick-knob_pressed')
  assert.equal(used.joystickTexture, 'hud-joystick-knob_normal')
  assert.equal(moving.mode, 'move')
  assert(moving.kiVisible && !moving.weaponVisible && moving.moveGroup && !moving.aimGroup)
  assert.equal(reset.mode, 'aim')
  assert(!reset.kiVisible && reset.weaponVisible && !reset.moveGroup && reset.aimGroup)
  assert(rest.can && !used.can && used.used)
  const expectedMs = (1000 * (meta.meleeHitFrame - 1)) / clip.fps
  assert.equal(clip.frames[meta.meleeHitFrame - 1], meta.meleeHitKey)
  assert.equal(rest.melee.duration, clip.frames.length / clip.fps)
  const delta = rest.here[1][3] - used.here[1][3]
  assert(miss ? delta === 0 : delta > 0, name)
  const row = {
    test: name,
    actor: id,
    joystick: [near.joy, left.joy, moving.joy, used.joy],
    poses: trace.frames,
    separatePropVisible: trace.gunVisible.some(Boolean),
    effect,
    effectFrames: trace.effects.length,
    scheduledMs: rest.melee.hitAt * 1000,
    expectedMs,
    firstEffectOn: trace.effects[0].body,
    targetHpDelta: delta,
    meleeDisabled: used.used && !used.can,
    returnMode: reset.mode
  }
  if (name.endsWith('-jump')) {
    assert(
      !jumping.grounded &&
        jumping.joy === 1 &&
        jumping.jumpTexture === 'hud-jump_pressed' &&
        jumping.joystickTexture === 'hud-joystick-knob_pressed'
    )
    row.simultaneousJump = true
  }
  if (name.endsWith('-left')) {
    row.textFlipped = trace.effects.some((e) => e.flipX)
    if (row.textFlipped) report.notes.push('Le jeu inverse aussi le lettrage de Kuma quand il frappe à gauche.')
  }
  report.cases.push(row)
}
if (report.cases.some((r) => r.scheduledMs !== r.expectedMs))
  report.notes.push('Le jeu lit le numéro de pose comme un indice partant de zéro. Voir DEPLACEMENT.md.')
for (const [n, s] of [
  [844, 1],
  [1688, 2]
]) {
  const shot = 'hud-deplacer-' + n + '.png',
    board = 'deplacement-melee' + (s === 1 ? '-1x' : '') + '.png'
  const img = await pngRead(path.join(shots, shot)),
    preview = await pngRead(path.join(shots, board))
  assert.deepEqual([img.w, img.h], [844 * s, 390 * s])
  assert.deepEqual([preview.w, preview.h], [1440 * s, 1032 * s])
  for (let y = 0; y < img.h; y++) {
    const i = 4 * y * img.w,
      j = 4 * ((173 * s + y) * preview.w + 55 * s)
    assert(
      img.data.subarray(i, i + 4 * img.w).equals(preview.data.subarray(j, j + 4 * img.w)),
      board + ' · ligne ' + y
    )
  }
  for (const k of [shot, board]) report.screenshots[k] = sha(read(path.join(shots, k)))
}
json(path.join(SRC, 'reports/movement-game.json'), report)
console.log(report.cases.length, 'scénarios de jeu vérifiés, 2 captures conformes aux planches.', report.notes)
