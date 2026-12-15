import { makeReactions } from './art/reactions.mjs'
import { makeFacePieces } from './art/overlays.mjs'
import { makeBubbles } from './art/bubbles.mjs'
import { makeSkins } from './art/skins.mjs'
import { makeWear } from './art/headwear.mjs'
import { makeActors } from './art/characters.mjs'
import { makeToys } from './art/toys.mjs'
import { makeObjects } from './art/ammo.mjs'
import { makeMoshi } from './art/moshi.mjs'
import { makeArenas } from './art/arenas.mjs'
import { makeMoshi3D } from './art/three/mascot.mjs'
import { makeScenes } from './art/three/scenes.mjs'
import { makeEffects } from './art/effects.mjs'
import { makeCommon } from './art/common.mjs'
import { makeHud, makeFonts } from './art/hud.mjs'
import { makeBrand } from './art/branding.mjs'
import { makeScreens } from './art/ui/screens.mjs'
import { makeIcons } from './art/icons.mjs'
import { phase } from './art/design.mjs'
import { generate, budget } from './tools/manifest.mjs'
import { makeIndexed } from './tools/png8.mjs'
const passes = {
  1: [
    makeActors,
    makeMoshi,
    makeToys,
    makeObjects,
    makeArenas,
    makeMoshi3D,
    makeScenes,
    makeEffects,
    makeCommon,
    makeIcons,
    makeBrand,
    makeFonts,
    makeHud
  ],
  2: [makeFacePieces, makeReactions, makeBubbles],
  3: [],
  4: [
    makeActors,
    makeReactions,
    makeSkins,
    makeWear,
    makeMoshi,
    makeToys,
    makeObjects,
    makeArenas,
    makeScenes,
    makeEffects
  ]
}
for (let routine of [...new Set([...(phase ? passes[phase] : Object.values(passes).flat()), makeScreens])]) {
  if (!process.argv[2] || process.argv.slice(2).includes(routine.name)) {
    console.time(routine.name)
    await routine()
    console.timeEnd(routine.name)
  }
}
await makeIndexed()
console.log(budget(generate().assets))
