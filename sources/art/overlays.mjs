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
  mix,
  p,
  ln,
  e,
  c,
  at,
  mirror,
  rot,
  twin,
  op,
  within,
  spark,
  star,
  heart,
  sakura,
  pad,
  series,
  json,
  nm,
  bounds,
  render,
  saveRaw
} from './core.mjs'
import { vein } from './motifs.mjs'
import { sequence } from './atlas.mjs'
// Repère de chaque accessoire dans ses 512 × 512 pixels non rognés.
// gauche et droite désignent les deux repères de l'image déjà mise en miroir.
const milk = '#F1F1F1',
  sh = '#CDCDCD',
  rose = '#FF8CA8',
  ash = '#FEE2CE',
  cyan = '#51D7FF'
const entry = (landmark, anchor, widthRatio, tintable = false, animated = false) => ({
  landmark,
  anchor,
  widthRatio,
  tintable,
  animated
})
export const pieces = {
  'cat-ears': entry('forehead_top', [256, 400], 1.3, true),
  'cat-ears-fold': entry('forehead_top', [256, 280], 1.32),
  'bunny-ears': entry('head_top', [256, 451], 0.95, true),
  'cat-nose': entry('nose_tip', [256, 180], 0.42),
  'sweat-drop': entry('forehead_top', [53, 108], 0.67),
  'flower-crown': entry('head_top', [256, 199], 1.39),
  'anger-vein': entry('forehead_top', [74, 177], 0.67),
  'paw-hands': entry('chin', [256, 263], 1.84, true),
  'hearts-float': entry('head_top', [256, 420], 1.31, false, true),
  'skull-soul': entry('mouth_center', [67, 459], 0.735, false, true)
}
for (let side of ['left', 'right']) {
  let left = side === 'left'
  pieces['whiskers-' + side] = entry(side + '_cheek', [left ? 394 : 118, 237], 0.437)
  for (let j = 1; j <= 3; j++) pieces['blush-' + side + '_' + j] = entry(side + '_cheek', [256, 256], 0.305)
  pieces['sparkle-eyes-' + side] = entry(side + '_eye', [256, 256], 0.308)
  pieces['tears-' + side] = entry(side + '_eye', [256, 47], 0.592, false, true)
}
function ear(col = milk, dark = sh) {
  const d = 'M41 366Q-3 190 44 66Q54 41 83 61Q161 112 228 325L180 398L134 374L104 421Z'
  let inside = 'M61 298Q46 180 72 115Q116 155 177 292L134 280L116 330L102 304L81 351Z'
  return (
    p(d, col, 13) +
    within(d, p('M27 137Q38 303 130 344L211 262L241 376L67 474L12 399Z', dark)) +
    ln(d, 12) +
    p(inside, rose, 7) +
    p('M72 121Q142 185 173 285Q136 209 83 171L60 266Q59 152 72 121Z', '#DE587F') +
    p('M55 332L91 342L102 280L131 332L162 308L145 370L96 389Z', col) +
    ln('M79 93Q108 103 154 186', 7, WHITE)
  )
}
function fold() {
  let d = 'M220 185Q118 143 57 210C8 255 20 341 69 354C127 370 184 314 189 252L219 217Z'
  return (
    p(d, '#FFDBA8', 13) +
    within(d, p('M26 249Q34 336 87 310Q159 287 194 182Q199 353 95 382L17 354Z', '#E8A461')) +
    ln(d, 12) +
    ln('M60 249Q93 187 155 198', 10, S) +
    ln('M90 339Q130 333 149 298', 6, '#CA7C49')
  )
}
function bunny(col, dark) {
  let l = 'M118 468Q56 364 33 202C27 70 70 16 117 44Q176 66 193 204Q212 329 209 457L167 440Z'
  let r = 'M304 455Q278 282 326 130Q388 -27 469 121L414 232Q378 364 385 465L343 440Z'
  let tip = 'M331 124Q406 54 464 111Q503 142 472 234C454 297 386 304 378 252Q401 146 331 124Z'
  return (
    p(l, col, 14) +
    p('M140 421Q86 303 80 165Q84 47 125 130Q160 229 166 410Z', P) +
    p(r, col, 14) +
    p('M332 419Q314 285 367 169L392 180Q350 288 356 421Z', P) +
    p('M351 134Q405 201 377 251L397 248L422 179Z', dark) +
    p(tip, col, 13) +
    p('M385 132Q432 133 428 198Q423 276 396 264Q382 257 386 232Q396 175 385 132Z', P) +
    ln('M444 138Q459 146 451 176M72 123Q75 84 100 82', 8, WHITE)
  )
}
function palm(col, dark) {
  let d =
    'M58 429L41 311C-6 279 17 194 50 177C37 101 91 89 113 115Q159 72 186 129Q230 129 222 202Q262 258 201 317L215 426Q133 480 58 429Z'
  return (
    p(d, col, 12) +
    within(
      d,
      p('M-3 198Q44 350 166 302L180 474H0Z', dark) +
        pad(125, 215, 95, '#FF88A5', -12, 6) +
        ln('M89 391Q109 406 137 397', 6, WHITE)
    ) +
    ln(d, 12) +
    ln('M50 177Q55 158 76 153M112 115Q105 126 107 141M186 129L172 140', 7)
  )
}
function tears(i) {
  const t = (i * PI) / 2,
    u = sin(t),
    v = cos(t)
  let a =
    'M159 86Q111 71 142 42Q232 21 302 39C352 43 353 83 312 92Q323 169 308 199Q293 249 308 314C342 425 295 470 267 399L225 338Q243 457 204 469Q155 474 177 352L147 215Q134 201 159 86Z'
  let art =
    p(a, '#49D9FD', 9, '#28578A') +
    within(
      a,
      p('M169 36Q188 154 170 227Q209 311 212 502L-6 502V0Z', '#88F0FF') +
        at(ln('M178 134V224M198 277L222 327M295 112L281 203M264 266L269 359', 14, S), 0, 26 * u)
    ) +
    ln('M167 53Q209 44 271 55', 15, WHITE) +
    c(302, 70, 7, S)
  art += at(
    p('M356 258Q298 338 349 358Q384 354 376 308Z', '#55EAFF', 9, '#28578A') + e(355, 322, 7, 12, S),
    -12 * u,
    29 * v
  )
  return at(art, 14 * u, 0, 1, 1.4 * u, 0.947 + 0.034 * v)
}
export function overlay(id, i = 0, tint = milk) {
  let shade = tint === milk ? sh : mix(tint, I, 0.25),
    right = id.includes('-right'),
    s = ''
  if (id === 'cat-ears') s = twin(at(ear(tint, shade), 0, 100, 1, 0, 0.753), 256)
  else if (id === 'cat-ears-fold') s = twin(fold(), 256)
  else if (id === 'bunny-ears') s = bunny(tint, shade)
  else if (id === 'paw-hands') s = twin(at(rot(palm(tint, shade), -13, 123, 271), 7, 122, 0.665), 256)
  else if (id === 'cat-nose') {
    let d = 'M142 161Q145 116 256 120Q368 116 369 160Q364 207 270 243L241 243Q146 203 142 161Z'
    s =
      ln('M256 221V275Q204 375 107 347Q64 337 56 296M256 275Q301 366 395 348Q437 345 457 296', 23, I) +
      p(d, rose, 19) +
      p('M163 174Q273 220 351 157Q347 181 260 231Q218 220 163 174Z', '#E15A88') +
      e(207, 155, 28, 12, WHITE)
  } else if (id.startsWith('whiskers-')) {
    s = p(
      'M461 209Q155 112 49 137Q10 150 56 168Q262 175 461 209ZM435 246Q141 212 26 268Q-8 300 48 298Q186 268 435 246ZM394 284Q121 326 89 383Q73 413 120 400Q216 347 394 284Z',
      I
    )
  } else if (id.startsWith('blush-')) {
    let f = Number(id.at(-1))
    s = op(e(256, 257, 142 + 24 * f, 65 + 15 * f, ['', P, '#FF8094', '#FF4D79'][f]), 0.28 + 0.17 * f)
    s += series(2 + f, (j) =>
      at(
        ln('M-27 56L24 -54', 16, '#D83465') + ln('M-14 40L11 -14', 5, '#FFCEB6'),
        256 + (j - (1 + f) / 2) * 67,
        256 + (j % 2 ? 7 : -7),
        0.67 + f * 0.092
      )
    )
    if (f > 1) s += e(116, 214, 24, 13, '#FFDCD3')
  } else if (id.startsWith('sparkle-eyes-')) {
    s =
      spark(164, 156, 109, WHITE, 6, '#FDDC96') +
      star(355, 308, 83, 42, 5, H, 8, WHITE, -71) +
      heart(317, 116, 57, P, 8, WHITE, -13) +
      c(190, 328, 30, WHITE) +
      c(151, 386, 11, WHITE) +
      spark(279, 221, 31, WHITE) +
      ln('M167 414Q264 461 378 383', 21, '#FFF1C3')
  } else if (id.startsWith('tears-')) s = tears(i)
  else if (id === 'sweat-drop') {
    let d = 'M341 48Q366 158 427 218C567 363 386 485 288 384Q194 282 341 48Z'
    s =
      p(d, '#58DDFD', 14) +
      within(d, p('M451 141Q473 273 429 354Q388 416 291 356L309 460L510 442V50Z', '#248CCE')) +
      ln(d, 14) +
      ln('M298 268Q308 219 321 210', 17, WHITE) +
      c(299, 305, 11, WHITE)
  } else if (id === 'anger-vein') s = vein(357, 178, 4.87, R)
  else if (id === 'flower-crown') {
    s = ln('M53 324Q238 71 458 320', 37, '#285953') + ln('M53 324Q238 71 458 320', 23, M)
    s += twin(p('M49 307Q8 209 38 181Q81 188 85 228Q101 174 158 138Q174 212 133 244Z', '#7BBD64', 8), 256)
    s +=
      twin(sakura(86, 287, 73, '#FFE9DE', 7, I, G, 19) + sakura(162, 226, 76, '#FB648B', 7, I, H, 31), 256) +
      sakura(256, 186, 98, P, 9, I, H, 16) +
      spark(372, 168, 26, H, 3)
  } else if (id === 'hearts-float') {
    s = series(5, (j) => {
      let x = [70, 120, 255, 381, 449][j],
        z = (i + j) % 4
      return (
        heart(
          x + sin((i * PI) / 2 + j) * 9,
          276 + 54 * cos(j * 1.6) - z * 47,
          [45, 60, 55, 49, 47][j] * (1 - 0.09 * z),
          j % 2 ? P : R,
          6,
          I,
          12 * j - 26
        ) + spark(x + 27, 219 + 54 * cos(j * 1.6) - z * 47, 11, WHITE, 2)
      )
    })
  } else if (id === 'skull-soul') {
    let v = sin((i * PI) / 2),
      q = cos((i * PI) / 2)
    let d =
      'M-16 459Q68 422 83 331C109 245 118 212 125 156C139 49 281 29 351 107Q430 203 323 289Q249 322 203 325Q177 356 124 395Q71 455 -16 459Z'
    s = at(
      p(d, '#F2FEFF', 13) +
        within(d, p('M109 117Q146 273 243 267Q301 264 338 214L349 495H125Z', '#BBDFEE')) +
        ln(d, 13) +
        twin(e(204, 182, 21, 34, I) + c(199, 172, 8, S), 249) +
        ln('M231 239L241 229L248 241L260 230L272 238', 8, I) +
        ln('M159 157Q180 98 227 91', 8, WHITE),
      83,
      8 * q,
      1,
      0.8 * v
    )
  }
  if (!s) throw Error('Accessoire inconnu ' + id)
  return right ? mirror(s, 256) : s
}
export async function makeFacePieces() {
  const index = {},
    root = 'kawaii-cam/'
  for (let [id, item] of Object.entries(pieces)) {
    const { animated, ...rest } = item
    index[id] = { file: id + '.png', ...rest }
    let raw = await render(512, 512, overlay(id), { source: 'kawaii-cam/' + id, crisp: false })
    let [x, y, w, h] = bounds(raw)
    if (x === 0 || y === 0 || x + w === 512 || y + h === 512) console.log('Bord à revoir', id, [x, y, w, h])
    await saveRaw(root + id + '.png', raw)
    if (animated) {
      await sequence(root + id + '_anim', id, 4, 512, 512, (j) => overlay(id, j), 10, true, {
        cols: 2,
        crisp: false
      })
      index[id].animation = {
        file: id + '_anim.png',
        json: id + '_anim.json',
        fps: 10,
        loop: true,
        frames: [1, 2, 3, 4].map((f) => id + '_' + nm(f))
      }
    }
  }
  json(root + 'overlays.json', index)
}
