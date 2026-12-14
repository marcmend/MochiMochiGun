import { shrineSky, shrineFar, shrineMid } from '../art/shrine.mjs'
import { save } from '../art/core.mjs'
let combo = shrineSky() + shrineFar() + shrineMid()
await save('../.cache/art/shrine', 1428, 612, combo, { vb: [0, 0, 1680, 720], crisp: false })
