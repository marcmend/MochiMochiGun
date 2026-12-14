import { stickerPerson } from '../art/people.mjs'
import * as a from '../art/core.mjs'
let s = ''
for (let [n, m] of ['natural', 'kawaii', 'shriek', 'cry', 'laugh', 'bloom'].entries())
  s += a.at(
    a.rect(0, 0, 600, 700, [a.W, a.C, a.R, a.B, a.P, a.G][n]) +
      a.at(stickerPerson([0, 0, 1, 2, 2, 1][n], m, 2), 44, 185),
    (n % 3) * 600,
    Math.floor(n / 3) * 700
  )
await a.save(a.CACHE + '/people', 900, 700, s, { vb: [0, 0, 1800, 1400], crisp: false })
