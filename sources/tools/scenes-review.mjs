import { parse, move, snapshot } from './view-glb.mjs'
import { CACHE, write, read, get } from '../art/core.mjs'
import { arenas, forPhase } from '../art/design.mjs'
import sharp from 'sharp'
import path from 'node:path'
export async function picture(arena) {
  const root = 'arenas/' + arena.id + '/',
    scene = await parse(root + 'scene.glb'),
    boss = await parse('moshi/3d/moshi.glb')
  let spot = scene.scene.getObjectByName('MOSHI_SPOT')
  spot.add(boss.scene)
  boss.scene.scale.setScalar(get(root + 'scene.json').moshi.scale)
  move(boss, 'idle', 0.19)
  move(scene, scene.animations[0].name, 0.28)
  const raw = snapshot(scene, 2520, 1080, 7.2, [0, 0, 0])
  let overlay = await sharp(raw.data, { raw: { width: raw.w, height: raw.h, channels: 4 } })
    .png()
    .toBuffer()
  let bg = await sharp(read(root + 'sky.png'))
    .resize(2520, 1080)
    .composite([
      {
        input: await sharp(read(root + 'bg_far.png'))
          .resize(2520, 1080)
          .png()
          .toBuffer()
      },
      { input: overlay }
    ])
    .png()
    .toBuffer()
  write(path.join(CACHE, arena.id + '-3d.png'), await sharp(bg).resize(1344, 576).png().toBuffer())
}
for (let a of process.argv[2] ? process.argv.slice(2).map((i) => arenas[Number(i)]) : forPhase(arenas))
  await picture(a)
