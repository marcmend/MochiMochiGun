import { sceneStage } from '../art/three/scenes.mjs'
import { arenas } from '../art/design.mjs'
for (let n of process.argv.slice(2)) {
  let stage = sceneStage(Number(n)),
    name = arenas[Number(n)].id
  stage.save('arenas/' + name + '/scene.glb')
}
