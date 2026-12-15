import { I, G, S, max, tx, at, pad, JP, sticker, save, json, nm, bounds, render, read, round } from './core.mjs'
import { anims, cats, portraits, hidden, forPhase } from './design.mjs'
import { pack, exportPages } from './atlas.mjs'
import { sprite, fullArt } from './actors.mjs'
import { portrait } from './faces.mjs'
import { toy } from './toys.mjs'
import path from 'node:path'
export function actorFrame(d, id, i, pattern = null, withProp = true) {
  return sprite(d, id, i, pattern, 1, withProp && id === 'melee' ? toy(d.gun) : null)
}
export async function fullPose(d) {
  let art = fullArt(d)
  let [x, y, w, h] = bounds(await render(1500, 1500, at(art, 750, 1110, 5), { crisp: true }))
  let k = 944 / max(w, h)
  return at(art, 512 - (x + w / 2 - 750) * k, 512 - (y + h / 2 - 1110) * k, 5 * k)
}
export function calligraphy(jp, w = 600, h = 200, size = 174) {
  return sticker(jp, w / 2, h / 2 - 7, size, S, JP, w - 64, 9, I, G, -5)
}
export async function makeActor(d) {
  const dir = 'cats/' + d.id + '/',
    base = dir + d.id
  const frames = [],
    animations = {},
    heads = {},
    gunAnchor = {},
    meleeProp = {},
    headTransform = {}
  const pivot = { x: 0.5, y: 0.875 }
  for (const a of anims) {
    let keys = []
    for (let i = 0; i < a.count; i++) {
      let f = actorFrame(d, a.id, i),
        name = a.id + '_' + nm(i + 1)
      if (f.prop) meleeProp[name] = f.prop
      let raw = await render(256, 256, f.art, {
        crisp: true,
        source: f.prop ? 'cats/' + d.id + '/' + name : undefined
      })
      let [x, y, w, h] = bounds(raw)
      if (!x || !y || x + w >= 256 || y + h >= 256) throw Error('Pose rognée ' + d.id + ' ' + name)
      if (!['jump-air', 'fall', 'respawn', 'knockback'].includes(a.id) && y + h !== 224)
        throw Error('Appui incorrect ' + d.id + ' ' + name + ' ' + (y + h))
      if (!hidden.includes(a.id)) gunAnchor[name] = f.grip
      heads[name] = f.head
      headTransform[name] = { position: f.head, angle: tx(f.tilt), scale: f.scale }
      keys.push(name)
      frames.push({ name, raw })
    }
    animations[a.id] = { frames: keys, fps: a.fps, loop: a.loop }
  }
  const pages = pack(frames, { one: true, pad: 2, append: (name) => name.startsWith('melee_') })
  await exportPages(base, frames, pages, { pivot, exact: true, animations })
  const pos = heads.idle_01
  json(base + '.meta.json', {
    id: d.id,
    name: d.name,
    frameSize: [256, 256],
    origin: [128, 224],
    hitbox: { x: 128, y: round(224 - 54 * d.size), r: round(52 * d.size) },
    head: { x: pos[0], y: pos[1] },
    gunAnchor,
    gunHiddenIn: [...hidden, 'melee'],
    meleeHitFrame: 3,
    meleeHitKey: 'melee_03',
    meleeProp,
    headTransform,
    animations
  })
  await save(dir + 'art_full', 1024, 1024, await fullPose(d), { source: 'cats/' + d.id + '/full' })
  for (let expr of portraits) await save(dir + 'portrait_' + expr, 192, 192, portrait(d, expr), { crisp: true })
  await save(dir + 'icon', 128, 128, portrait(d, 'neutral', 128), { crisp: false })
  await save(dir + 'name_jp', 600, 200, calligraphy(d.jp), { source: 'cats/' + d.id + '/name' })
  console.log('Atlas', d.id, frames.length, read(base + '.png').length, 'octets', pages[0].w, pages[0].h)
}
export async function makeActors() {
  for (let d of forPhase(cats)) await makeActor(d)
}
