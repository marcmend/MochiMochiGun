import {
  I,
  R,
  P,
  G,
  M,
  WHITE,
  S,
  H,
  sin,
  cos,
  PI,
  p,
  ln,
  e,
  c,
  at,
  twin,
  spark,
  heart,
  series,
  round
} from './core.mjs'
import { portrait } from './faces.mjs'
import { cats, phase } from './design.mjs'
import { sequence } from './atlas.mjs'
export const reactions = ['shock', 'scream', 'cry', 'laugh']
export function reaction(d, m, i) {
  const n = reactions.indexOf(m),
    r = (i * PI) / 2,
    s = sin(r),
    q = cos(r)
  let a = [5, -7, -5, 9][n] * s,
    sz = [0.86, 1, 0.96, 0.91][i],
    dy = round(11 * q)
  let head = portrait(d, m, 326, i)
  let k = sz * (d.idx === 0 ? 1.03 : 1)
  let main = at(at(head, -163, -163), 192, 202 + dy, k, a, sz * (1 - 0.05 * q))
  let back = '',
    front = ''
  if (m === 'shock') {
    back = twin(at(p('M-3 5L-9 -60L7 -60L3 5Z', G, 5) + c(0, 22, 8, R, 5), 55, 99 + 5 * q, 0.93, -26 + 3 * s), 192)
    front =
      at(
        p('M0 -25Q-26 16 -9 24Q4 32 12 22Q22 12 0 -25Z', '#60E6FF', 4) + e(-5, 12, 4, 7, WHITE),
        306,
        165 + 13 * s,
        0.91,
        18
      ) + spark(87, 297, 21, H, 4, I, 7 * q)
  }
  if (m === 'scream') {
    back = twin(
      at(
        p('M-24 -38L11 -5L-3 -1L28 21L-10 15L1 36L-29 1L-14 -1Z', H, 5),
        55 + 8 * s,
        112 + 8 * q,
        0.95,
        -10 + 4 * s
      ),
      192
    )
    front = twin(
      at(
        ln('M-24 -30L0 -8M-31 4L-4 3M-28 31L-8 15', 13, I) + ln('M-24 -30L0 -8M-31 4L-4 3M-28 31L-8 15', 5, G),
        87,
        272 + 10 * q,
        0.85,
        19 + 7 * s
      ),
      192
    )
  }
  if (m === 'cry') {
    front = twin(
      series(3, (j) =>
        at(
          p('M-16 -9Q8 -8 19 17Q-24 19 -16 -9Z', '#64D8FF', 4, '#225784') + e(-5, 1, 6, 3, S),
          64 - j * 11 + 8 * s,
          219 + j * 43 + 14 * s,
          0.7 - 0.09 * j,
          28 + j * 10 + 12 * q
        )
      ),
      192
    )
    front += twin(
      at(ln('M0 0Q-21 -10 -41 -4', 10, '#3A718F') + ln('M0 0Q-21 -10 -41 -4', 4, '#80DFFF'), 94, 256 + dy, 0.8, -25),
      192
    )
  }
  if (m === 'laugh') {
    back = twin(at(heart(0, 0, 24, P, 5) + spark(23, 26, 10, G, 3), 67 + 6 * s, 89 + 9 * q, 1, 11 * s - 22), 192)
    front = twin(
      at(spark(0, 0, 26, WHITE, 4) + spark(19, 23, 11, G, 3), 62, 263 + 12 * s, 1 - 0.115 * q, 10 * s),
      192
    )
  }
  return back + main + front
}
export async function makeReactions() {
  for (let d of cats) {
    if ((phase === 2 && d.phase !== 1) || (phase === 4 && d.phase === 1)) continue
    for (let id of reactions)
      await sequence(
        'cats/' + d.id + '/reaction_' + id,
        id,
        4,
        384,
        384,
        (i) => reaction(d, id, i),
        id === 'scream' ? 14 : 10,
        true,
        { cols: 4 }
      )
  }
}
