// Clés du corps à corps en coordonnées de la marionnette, origine entre les coussinets.
// Aucun déplacement de monde ici. L'élan est appliqué au conteneur par le jeu.
import {
  I,
  R,
  P,
  G,
  C,
  S,
  H,
  WHITE,
  ln,
  p,
  e,
  c,
  rot,
  at,
  gr,
  spark,
  star,
  heart,
  pad,
  series,
  mix,
  tx
} from './core.mjs'
import { sensu, royalAnkh, nikukyu } from './melee.mjs'

const keys = [
  {
    // Taiga, bras en arrière puis grand moulinet horizontal avec contrepoids de la queue.
    reach: [
      [4, -41],
      [-72, -77],
      [72, -61],
      [80, -47],
      [41, -30],
      [38, -48]
    ],
    other: [
      [-31, -36],
      [27, -47],
      [-51, -35],
      [-58, -49],
      [-42, -45],
      [-27, -37]
    ],
    tilt: [-4, -9, 7, 10, 7, 1],
    neck: [3, -8, -10, 5, 7, 1],
    tall: [0.96, 0.89, 0.98, 0.9, 0.86, 0.98],
    tail: [0.9, 1.7, -0.9, -1.4, -0.5, 0.4],
    face: ['focus', 'angry', 'snarl', 'fierce', 'focus', 'neutral'],
    step: [25, 21, 35, 38, 33, 22],
    ear: [2, 5, -4, -8, 2, 2]
  },
  {
    // Kuro-mimi, la pointe bleue passe à la verticale puis repart derrière le poignet.
    reach: [
      [30, -57],
      [47, -68],
      [86, -47],
      [91, -53],
      [63, -48],
      [40, -52]
    ],
    other: [
      [-19, -35],
      [26, -57],
      [47, -48],
      [53, -51],
      [22, -48],
      [-18, -38]
    ],
    tilt: [-3, -11, 11, 14, 7, 2],
    neck: [0, -6, 2, -3, 1, 1],
    tall: [0.97, 0.91, 1, 0.97, 0.92, 0.99],
    tail: [0.2, 1.7, 1.2, -1, -1.7, -0.7],
    face: ['focus', 'focus', 'angry', 'fierce', 'focus', 'focus'],
    step: [23, 24, 39, 42, 29, 21],
    ear: [-1, -5, -9, -8, -2, 1]
  },
  {
    // Kōmori, fouetté asymétrique. Chaque oreille possède son propre pivot.
    reach: [
      [33, -39],
      [13, -51],
      [47, -38],
      [26, -32],
      [-8, -43],
      [32, -47]
    ],
    other: [
      [-33, -39],
      [-50, -63],
      [-58, -46],
      [-37, -37],
      [-22, -51],
      [-31, -36]
    ],
    tilt: [-3, -9, 9, 10, -3, 1],
    neck: [-5, -17, 13, 22, -9, 2],
    tall: [0.94, 0.96, 1.03, 0.86, 0.93, 1],
    tail: [0.2, -1.5, 1.5, 2.1, -0.8, -0.4],
    face: ['wink', 'focus', 'snarl', 'laugh', 'wink', 'neutral'],
    step: [22, 16, 30, 34, 26, 21],
    ear: [4, 21, -29, -38, 12, -2]
  },
  {
    // Tora, patte levée, descente, revers, troisième coup rasant.
    reach: [
      [31, -40],
      [54, -110],
      [81, -36],
      [67, -107],
      [75, -50],
      [35, -43]
    ],
    other: [
      [-35, -49],
      [-52, -34],
      [-28, -73],
      [-57, -38],
      [-43, -65],
      [-28, -44]
    ],
    tilt: [-4, -7, 14, 9, 15, 3],
    neck: [5, -7, 4, -13, 1, -1],
    tall: [0.9, 1.06, 0.87, 0.99, 0.9, 0.97],
    tail: [-1, 0.8, 2.1, -1.3, 1.6, 0.7],
    face: ['fierce', 'angry', 'snarl', 'fierce', 'snarl', 'fierce'],
    step: [26, 25, 40, 33, 42, 24],
    ear: [4, 7, -8, -3, -9, 3]
  },
  {
    // Kuma, appui sumo et double empreinte. Le mawashi reste dégagé.
    reach: [
      [34, -47],
      [20, -55],
      [71, -54],
      [77, -48],
      [55, -43],
      [36, -46]
    ],
    other: [
      [-35, -47],
      [-22, -55],
      [67, -82],
      [71, -76],
      [43, -68],
      [-29, -45]
    ],
    tilt: [-1, -5, 9, 12, 8, 2],
    neck: [2, -3, -3, -4, -5, 0],
    tall: [0.92, 0.82, 1, 0.94, 0.86, 0.98],
    tail: [-0.6, 0.7, 1.6, -0.2, -1.4, -0.4],
    face: ['bored', 'focus', 'angry', 'snarl', 'focus', 'bored'],
    step: [32, 33, 42, 48, 42, 27],
    ear: [0, 5, -5, -7, 3, 2]
  },
  {
    // Hime, garde le menton haut, plie à nouveau l'éventail au retour.
    reach: [
      [29, -39],
      [31, -52],
      [69, -56],
      [66, -46],
      [44, -37],
      [34, -48]
    ],
    other: [
      [-31, -46],
      [-39, -61],
      [-42, -52],
      [-52, -46],
      [-27, -31],
      [-30, -33]
    ],
    tilt: [-2, -7, 6, 9, 5, 0],
    neck: [-4, -10, -14, -7, 6, -3],
    tall: [1, 0.94, 1.06, 0.98, 0.95, 1],
    tail: [0.8, 1.5, 0.1, -1.1, -0.8, 0.4],
    face: ['smug', 'bored', 'smug', 'wink', 'smug', 'neutral'],
    step: [19, 16, 26, 33, 30, 22],
    ear: [4, -4, -2, -6, 3, -2]
  },
  {
    // Fuwa, brassée vers l'avant puis balancé au-dessus de l'épaule gauche.
    reach: [
      [42, -40],
      [65, -35],
      [73, -54],
      [83, -141],
      [-64, -80],
      [18, -44]
    ],
    other: [
      [-44, -50],
      [67, -82],
      [68, -77],
      [-67, -131],
      [-60, -51],
      [-29, -38]
    ],
    tilt: [5, 9, 9, -7, -13, -1],
    neck: [4, 8, -4, -8, 12, -4],
    tall: [0.95, 0.89, 0.84, 1.12, 0.96, 0.98],
    tail: [-0.6, 1.2, 1.4, -0.5, -1.2, -0.7],
    face: ['happy', 'laugh', 'happy', 'wink', 'laugh', 'happy'],
    step: [23, 34, 37, 22, 18, 21],
    ear: [-3, 3, 7, -7, 4, -3]
  },
  {
    // Pharaon, l'ankh décrit un crochet montant jusqu'au-dessus de la tête.
    reach: [
      [35, -38],
      [47, -28],
      [76, -83],
      [73, -116],
      [55, -80],
      [36, -53]
    ],
    other: [
      [-26, -37],
      [-45, -41],
      [-57, -33],
      [-48, -53],
      [-29, -42],
      [-24, -36]
    ],
    tilt: [0, -5, 9, 6, 1, -1],
    neck: [0, 4, -8, -11, -4, 1],
    tall: [0.95, 0.8, 1.02, 1.13, 1.02, 1],
    tail: [0.4, 1.6, -1.2, -1.9, -0.5, 0.1],
    face: ['focus', 'angry', 'fierce', 'focus', 'smug', 'neutral'],
    step: [19, 25, 31, 26, 23, 20],
    ear: [0, -3, -9, -5, 5, 0]
  }
]
export function strikePose(d, a, i) {
  const j = d.idx,
    k = keys[j]
  Object.assign(a, {
    index: i,
    hand: k.reach[i],
    other: k.other[i],
    lean: k.tilt[i],
    hangle: k.neck[i],
    stretch: k.tall[i],
    tail: k.tail[i],
    mouth: k.face[i],
    ear: k.ear[i],
    foot1: [-k.step[i] * 0.86, 0],
    foot2: [k.step[i], 0],
    back: 'reach',
    front: 'reach'
  })
  if (j === 0) {
    a.foot2 = i === 1 ? [22, -12, 16] : a.foot2
    a.foot1 = i === 2 ? [-28, -9, -17] : a.foot1
    a.headX = [5, -2, 1, 5, 2, 6][i]
  }
  if (j === 1 && i === 1) a.foot2 = [22, -9, 15]
  if (j === 2) {
    a.earAngles = [
      [4, -6],
      [-24, 32],
      [17, -27],
      [-7, -47],
      [27, 8],
      [0, 2]
    ][i]
    a.headX = [6, 15, -9, 2, 7, 6][i]
    a.hk = [0.98, 0.97, 0.94, 0.93, 1, 1][i]
    a.foot1 = i === 2 ? [-23, -15, -21] : a.foot1
  }
  if (j === 3 && i >= 2 && i <= 4) a.foot1 = [-27, -13, -24]
  if (j === 4) {
    a.foot1 = [-k.step[i], 0]
    if (i === 1) a.foot2 = [36, -19, 21]
    a.headX = [6, 4, -1, 1, 3, 6][i]
  }
  if (j === 5 && i === 2) a.foot1 = [-26, -11, -20]
  if (j === 6) {
    a.headX = [6, 7, 2, 3, 6, 6][i]
    if (i === 3) a.foot2 = [23, -16, 26]
  }
  if (j === 7 && i === 3) a.foot1 = [-19, -12, -12]
}
// Une couche indépendante du pelage et des membres. Les pivots sont ceux du catalogue.
// Un seul jouet est composé dans la pose pour que la visée ne le fasse pas pivoter.
function accessory(d, a, prop, hx, hy) {
  const j = d.idx,
    i = a.index,
    held = j === 1
  const pivot = held
    ? [hx, hy]
    : [[-33, -49], null, [-32, -44], [-36, -46], [-42, -44], [-34, -47], [-37, -47], [-34, -49]][j]
  const angle = held ? [-35, -76, 4, 0, -69, -23][i] : [-126, -132, -124, -120, -130, -128][i] + a.lean * 0.32
  const flipX = held && (i === 2 || i === 3)
  const scale = held ? 0.423 : j === 0 ? 0.365 : j === 2 ? 0.354 : 0.38
  let layer = ''
  if (prop) {
    const [gx, gy] = prop.meta.grip
    layer = gr(
      at(at(prop.art, -gx, -gy), ...pivot, flipX ? -scale : scale, angle, scale),
      '',
      ' id="prop-' + d.gun + '"'
    )
  }
  return {
    grip: pivot,
    transform: {
      id: d.gun,
      layer: held ? 'hand' : 'back',
      angle: tx(angle),
      flipX,
      scaleX: tx(a.size * a.squash * scale),
      scaleY: tx(a.size * a.stretch * scale)
    },
    propBack: held ? '' : layer,
    propHand: held ? layer : ''
  }
}
function paw(x, y, r, fill, shade, angle, kind = 'close') {
  const open = kind === 'open'
  return at(
    e(0, 0, 20, open ? 23 : 18, fill, 4.6) +
      p('M-16 0Q-4 19 16 4Q13 14 2 15Q-12 15 -16 0', shade) +
      (open ? at(nikukyu(I, P, '#FFE9DE', 3.7), 0, -2, 0.42) : ln('M9 -11L8 -5M15 -7L12 0', 2.6)),
    x,
    y,
    r / 20,
    angle
  )
}
function arc(path, col, width = 3.1) {
  return p(path, col, width, I)
}
export function strikeLayers(d, a, joint, prop, tone) {
  const i = a.index,
    j = d.idx,
    [x, y] = joint(a.hand),
    [u, v] = joint(a.other)
  const carry = accessory(d, a, prop, x, y)
  let under = '',
    over = '',
    both = false
  const { shade } = d
  let frontWidth = 18
  if (j === 0) {
    frontWidth = [20, 23, 30, 30, 24, 19][i]
    if (i === 1) over += arc('M-81 -68Q-99 -119 -47 -139Q-83 -105 -70 -80Z', G)
    if (i === 2 || i === 3) {
      under += arc(
        i === 2 ? 'M-86 -72Q-45 -8 97 -74C55 -28 -55 -8 -86 -72Z' : 'M-75 -121Q-25 -45 95 -54Q-20 -17 -75 -121Z',
        H
      )
      over +=
        arc(
          i === 2
            ? 'M-86 -64C-73 -21 44 -34 90 -76Q66 -33 -14 -29Q-77 -27 -86 -64Z'
            : 'M-75 -18Q-1 -5 94 -57Q54 -6 -75 -18Z',
          H,
          2.4
        ) +
        ln(i === 2 ? 'M-73 -43Q-11 -7 52 -43' : 'M-34 -11Q3 -6 33 -19', 3, S) +
        paw(x, y, i === 2 ? 22 : 21, tone, shade, -7) +
        spark(x + 6, y - 23, 9, G, 2.5)
    }
  }
  if (j === 1) {
    if (i === 1) under += arc('M31 -154Q69 -178 93 -111Q75 -147 31 -154Z', C)
    if (i === 2 || i === 3) {
      under += arc('M-84 -76L42 -69L79 -60L-56 -61L-33 -67Z', '#96E8FF')
      over += ln('M15 -32L70 -34', 3.5, C) + spark(x + 19, y - 27, i === 2 ? 13 : 7, WHITE, 2)
    }
    over += carry.propHand + paw(x, y + 3, 11, tone, shade, -15)
  }
  if (j === 2) {
    if (i === 1) under += ln('M-95 -155L-80 -141M-84 -173L-71 -153', 4, S)
    if (i === 2 || i === 3) {
      let swipe =
        i === 2 ? 'M-112 -101Q-54 -68 123 -132Q-39 -37 -112 -101Z' : 'M-91 -129Q-43 -72 120 -66Q-43 -40 -91 -129Z'
      under += arc(swipe, '#6CF2BA') + ln(i === 2 ? 'M61 -90L104 -114' : 'M64 -56L105 -58', 3, S)
      over += spark(i === 2 ? 104 : 103, i === 2 ? -125 : -74, 12, '#BDFFE2', 2)
    }
  }
  if (j === 3 && i >= 1 && i <= 4) {
    let high = i === 1 || i === 3
    let streak = series(3, (k) =>
      at(p('M-11 -44Q21 -12 -3 44Q4 -1 -16 -22Z', k === 1 ? S : G, 2.7), k * 8, 0, 1, -11, high ? -1 : 1)
    )
    over += at(streak, x - 1, y + (high ? 28 : -27), 0.85, high ? 29 : -31)
    over += at(
      paw(0, 0, 16, tone, shade, -15) +
        series(3, (k) => at(p('M-3 -5Q7 -6 15 -1L0 3Z', S, 2), 10, k * 7 - 7, 0.9, -12 + k * 9)),
      x,
      y,
      1,
      high ? -45 : 25
    )
  }
  if (j === 4) {
    both = true
    frontWidth = i === 2 || i === 3 ? 29 : 23
    if (i === 2 || i === 3) under += arc('M-83 -29Q-51 -31 -39 -16L-5 -14L-45 -4Z', S)
    const z = i === 2 || i === 3 ? 19 : 15
    over += paw(u, v, z, tone, shade, 19, 'open') + paw(x, y, z + 1, tone, shade, 11, 'open')
  }
  if (j === 5) {
    const k = [0.14, 0.67, 1, 1, 0.53, 0.1][i]
    const ang = [-24, -36, 12, 53, 34, -12][i]
    over += at(sensu(k), x, y, [0.76, 0.86, 0.76, 0.76, 0.75, 0.7][i], ang) + paw(x, y + 1, 11, tone, shade, 15)
    if (i === 2 || i === 3) over += spark(89, -112, 11, S, 2) + spark(57, -130, 8, G, 2.4)
  }
  if (j === 6) {
    both = true
    a.front = 'raised'
    if (i === 1 || i === 2) {
      over +=
        paw(u, v, 16, tone, shade, 28, 'open') +
        paw(x, y, 16, tone, shade, 15, 'open') +
        heart(x + 14, (y + v) / 2, 14, '#FF678F', 3, I, 15)
    }
    if (i === 3 || i === 4) {
      under += arc(
        i === 3 ? 'M78 -66Q115 -197 -68 -166Q96 -211 104 -103Z' : 'M67 -160Q-34 -189 -90 -102Q-46 -211 67 -160Z',
        S
      )
      over +=
        heart(i === 3 ? -54 : -86, i === 3 ? -166 : -113, 15, P, 3, I, -23) +
        heart(i === 3 ? 77 : -52, i === 3 ? -115 : -159, 9, '#FF527E', 2)
    }
  }
  if (j === 7) {
    let tilt = [26, 65, 21, 5, 10, 31][i]
    let scale = [0.67, 0.67, 0.95, 1.15, 0.85, 0.67][i]
    if (i === 2 || i === 3) under += arc('M63 -39Q97 -108 90 -182Q121 -89 63 -39Z', '#AD83FF')
    over += at(at(royalAnkh(), 0, -32), x, y, scale, tilt) + paw(x, y, 12, tone, shade, -7)
    if (i === 3) over += spark(x - 27, y - 60, 11, C, 2) + spark(x + 30, y - 32, 9, H, 2)
  }
  return { ...carry, both, under, over, frontWidth }
}
