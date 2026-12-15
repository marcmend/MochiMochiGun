// Relire les PNG et les JSON publiés même lors d'une fabrication isolée de la phase 1.
import assert from 'node:assert/strict'
import { get, pngRead, bounds, nm } from '../art/core.mjs'
import { createHash } from 'node:crypto'
import { strikes } from '../art/melee.mjs'

const keySet = (name, n) => Array.from({ length: n }, (_, i) => name + '_' + nm(i + 1))
export async function verifyMovement(cats, dim) {
  const hud = get('ui/hud/hud.json').controls
  const hash = new Set()
  const asset = async (id, size) => {
    let file = 'ui/hud/' + id + '.png'
    dim(file, size)
    const raw = await pngRead(file),
      [x, y, w, h] = bounds(raw)
    assert(x > 0 && y > 0 && x + w < size && y + h < size && Math.min(w, h) > size * 0.73, file)
    const digest = createHash('sha256').update(raw.data).digest('hex')
    assert(!hash.has(digest), 'Image de commande répétée ' + file)
    hash.add(digest)
    return raw
  }
  let base = await asset('joystick-base', 280)
  const alpha = base.data[(140 * base.w + 140) * 4 + 3]
  assert(alpha >= 141 && alpha <= 175, 'Opacité du socle')
  for (let st of ['normal', 'pressed']) await asset('joystick-knob_' + st, 130)
  for (let id of ['move', 'aim', ...cats.map((d) => 'melee-' + d.id)]) {
    for (let st of ['normal', 'pressed', 'disabled']) await asset('btn-' + id + '_' + st, 180)
  }
  assert.equal(hash.size, 9 + 3 * cats.length)
  assert.deepEqual(
    Object.keys(hud.melee),
    cats.map((d) => d.id)
  )
  const vfx = get('vfx/vfx.animations.json')
  const page = vfx.pages.find((s) => s.keys.includes('melee-whiff_01'))
  assert(page && page.image === 'vfx-07.png' && page.json === 'vfx-07.json')
  const frames = get('vfx/' + page.json).frames
  for (let id of [...cats.map((d) => d.id), 'whiff']) {
    const name = 'melee-' + id,
      anim = vfx.animations[name]
    assert.equal(anim.fps, 20)
    assert.equal(anim.loop, false)
    const n = anim.frames.length
    assert(id === 'whiff' ? n === 5 : n >= 6 && n <= 8)
    assert.deepEqual(anim.frames, keySet(name, n))
    for (let k of anim.frames) {
      const f = frames[k]
      assert.deepEqual(f.sourceSize, { w: 256, h: 256 })
      const { x, y, w, h } = f.spriteSourceSize
      assert(x > 0 && y > 0 && x + w < 256 && y + h < 256, 'Effet rogné ' + k)
    }
  }
  assert.deepEqual(
    page.keys,
    Object.values(vfx.animations).flatMap((a) => a.frames.filter((k) => k.startsWith('melee-')))
  )
  for (let d of cats) {
    const { id } = d,
      dir = 'cats/' + id + '/' + id,
      meta = get(dir + '.meta.json')
    const data = get(dir + '.animations.json'),
      sheet = get(dir + '.json').frames
    assert.deepEqual(meta.animations, data.animations)
    assert.equal(data.pages.length, 1)
    const name = 'melee',
      keys = keySet(name, 6)
    assert.deepEqual(data.animations[name], { frames: keys, fps: 16, loop: false })
    assert.equal(meta.meleeHitFrame, 3)
    assert.equal(keys[meta.meleeHitFrame - 1], meta.meleeHitKey)
    assert.deepEqual(meta.origin, [128, 224])
    assert(meta.gunHiddenIn.includes('melee'))
    assert.equal(hud.melee[id].button, 'btn-melee-' + id)
    assert.equal(hud.melee[id].jp, strikes[d.idx].jp)
    assert.equal(hud.melee[id].effect, 'melee-' + id)
    for (let k of keys) {
      const f = sheet[k],
        prop = meta.meleeProp[k],
        anchor = meta.gunAnchor[k]
      assert.equal(prop.id, d.gun)
      assert.equal(prop.layer, d.idx === 1 ? 'hand' : 'back')
      assert(anchor.length === 2 && anchor.every((x) => Number.isInteger(x) && x >= 0 && x < 256))
      const [ax, ay] = anchor,
        { x, y, w, h } = f.spriteSourceSize
      assert(ax >= x && ax < x + w && ay >= y && ay < y + h, k + ' attache')
      assert.equal(y + h, 224)
      assert.deepEqual(f.sourceSize, { w: 256, h: 256 })
      assert.deepEqual(f.pivot, { x: 0.5, y: 0.875 })
    }
  }
  const sounds = ['バシッ!', 'ドスコイ!', 'シャキーン!', 'ペチン!', 'ギュッ!', 'ポイッ!', 'ゴンッ!', 'キラッ!']
  const all = get('vfx/sfx-text/index.json')
  for (const name of sounds) dim('vfx/sfx-text/' + all[name], 512, 256)
  for (const key of ['', '_move', '_melee']) {
    const file = 'ui/screens/hud/layout' + key + '.json'
    const { actions, slots, mode, meleeUsed } = get(file)
    assert.equal(mode, key ? 'move' : 'aim')
    assert.equal(!!actions.move, !key)
    for (let k of ['jump', 'aim', 'joystick']) assert.equal(!!actions[k], !!key, k)
    for (let k of ['weapons', 'hissatsu', 'aim-handle']) assert.equal(!!actions[k], !key, k)
    if (key) {
      assert.deepEqual(actions.joystick, [95, 435, 220, 220])
      assert.equal(!!actions.melee, !meleeUsed)
      assert.equal(slots.melee.enabled, !meleeUsed)
      assert.equal(meleeUsed, key === '_melee')
      assert.deepEqual(slots.ki.rect, [479, 630, 330, 54])
    }
  }
  return {
    hudImages: hash.size,
    baseAlpha: alpha,
    actors: cats.length,
    poses: cats.length * 6,
    anchors: cats.length * 6,
    impactFrame: 3,
    impactIndexBase: 1,
    poseFps: 16,
    vfxPage: page.image,
    fxClips: cats.length + 1,
    fxFrames: page.keys.length,
    fxFps: 20,
    onomatopoeia: sounds.length
  }
}
