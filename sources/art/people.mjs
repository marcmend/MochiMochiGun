import { I, P, G, M, C, WHITE, S, H, p, ln, e, box, c, rect, at, mirror, twin, within, star } from './core.mjs'
import { overlay, pieces } from './overlays.mjs'
const looks = [
  {
    hair: '#242039',
    flare: '#57406B',
    gloss: '#957196',
    skin: '#FFCDAC',
    shade: '#ED886F',
    midtone: '#FFAD86',
    eyes: '#45DBD5',
    sweater: '#D82E44',
    fold: '#922849',
    line: '#762D49'
  },
  {
    hair: '#251C35',
    flare: '#633455',
    gloss: '#9A5165',
    skin: '#AF644C',
    shade: '#743246',
    midtone: '#974738',
    eyes: '#F8B84D',
    sweater: '#36B8B8',
    fold: '#237486',
    line: '#552039'
  },
  {
    hair: '#5A3587',
    flare: '#A566C6',
    gloss: '#E1A3E5',
    skin: '#FFF0D6',
    shade: '#FFB198',
    midtone: '#FBC4A3',
    eyes: '#A571EC',
    sweater: '#3F428E',
    fold: '#232545',
    line: '#A14456'
  }
]
export const landmarks = {
  head_top: [256, 77],
  forehead_top: [256, 134],
  between_eyes: [256, 248],
  left_eye: [199, 249],
  right_eye: [313, 249],
  nose_tip: [256, 291],
  mouth_center: [256, 335],
  left_cheek: [171, 297],
  right_cheek: [341, 297],
  chin: [256, 405]
}
const faceWidth = 261
function bust(d, j) {
  let s = ''
  let neck = 'M197 337H315L319 433L398 452L375 512H137L114 452L193 433Z'
  s += p(neck, d.skin, 9) + within(neck, p('M158 392L192 423Q256 467 320 410V333H164Z', d.shade)) + ln(neck, 8)
  let shape = 'M47 511Q57 455 90 440L175 403Q247 504 338 403L418 432Q455 446 465 512Z'
  s +=
    p(shape, d.sweater, 8) +
    within(
      shape,
      p('M30 475L86 477L152 454L173 508L213 454L314 457L370 435L458 514H10Z', d.fold) +
        twin(p('M70 453L150 424L123 450L151 448L100 471Z', S), 256)
    ) +
    ln(shape, 8)
  s += twin(
    at(
      p('M0 4L72 72L103 64L69 15L74 0L45 22Z', j === 0 ? '#F98A60' : S, 7) +
        p('M15 9L55 26L90 59L67 48Z', j === 1 ? C : G),
      138,
      405
    ),
    256
  )
  s += c(256, 482, 18, G, 5) + ln('M249 483H263', 4, I)
  return s
}
function locks(d, j) {
  let s = ''
  if (j === 0) {
    let mane =
      'M141 347Q112 286 100 243L82 249Q87 205 97 178L72 188Q72 137 107 99L90 97Q126 46 191 48Q259 -2 310 41Q351 25 392 52L377 62Q438 104 424 203L411 184L423 244L404 237Q380 333 356 341Z'
    s =
      p(mane, d.hair, 9) +
      within(
        mane,
        p('M72 149Q126 82 164 112Q189 59 245 73Q277 18 347 55L323 79Q389 66 431 160L422 35L275 2L101 -8Z', d.flare)
      )
    s += twin(
      p(
        'M109 159Q53 188 52 279Q54 339 12 360Q52 374 77 346Q65 370 34 383Q93 425 133 361L119 391Q185 358 172 293L172 175Z',
        d.hair,
        8
      ) + p('M128 210Q122 298 74 357Q97 322 91 266Q84 315 47 349Q76 292 69 271Q73 212 128 210Z', d.flare),
      256
    )
  } else if (j === 1) {
    let hair =
      'M110 258Q78 249 97 205Q50 185 85 143Q61 108 114 87Q117 48 164 56Q185 19 218 42Q249 2 290 33Q333 5 358 61Q406 43 404 107Q462 119 422 167Q453 201 416 216L403 275L330 275L121 281Z'
    s =
      p(hair, d.hair, 10) +
      within(
        hair,
        p(
          'M82 150Q89 99 128 123Q150 74 197 99Q213 46 266 71Q293 39 320 67Q373 45 383 113Q416 107 432 154L456 37L330 -8L72 27Z',
          d.flare
        )
      )
  } else {
    let bob =
      'M98 241Q71 58 207 52Q318 -14 384 97Q426 140 411 256L430 374L401 365L418 414L354 402L350 448L305 404H189L117 437L119 382L81 399L89 356L61 365Z'
    s =
      p(bob, d.hair, 9) +
      within(
        bob,
        p('M68 221Q170 130 151 316L117 449L38 467ZM429 194Q340 139 361 258Q381 329 409 398L450 390Z', d.flare)
      )
  }
  return s
}
function fringe(d, j) {
  let s = ''
  if (!j) {
    let bang =
      'M104 162Q136 67 219 67Q272 33 347 65Q401 82 415 174L394 213L391 283L371 237L357 153Q344 189 297 205Q310 169 296 144Q290 193 232 209Q260 185 237 155Q218 205 157 215L176 177Q122 211 135 289L113 250Z'
    s =
      p(bang, d.hair, 7) +
      within(
        bang,
        p(
          'M109 165Q156 80 221 76L172 113Q227 69 284 76L251 98Q304 73 377 119L332 132L328 115L318 139L294 125L282 147L251 121L217 147L213 125L163 148L159 134Z',
          d.flare
        ) +
          p('M338 93Q381 111 389 158L346 128L354 126Z', d.gloss) +
          p('M132 131L172 94L169 105L210 91L168 121L162 115Z', d.gloss)
      )
    s += at(box(-6, -18, 12, 57, 6, P, 4) + box(13, -23, 10, 57, 5, H, 4), 155, 128, 1, 39)
  } else if (j === 1) {
    let bang =
      'M91 166Q57 115 131 93Q126 68 198 65Q231 40 256 71Q325 35 342 82Q420 64 398 133Q449 165 398 204L383 257L364 212Q388 151 337 158Q317 193 280 162Q268 206 217 169Q176 194 147 165L143 224L123 253L111 196Q80 199 91 166Z'
    s =
      p(bang, d.hair, 7) +
      within(
        bang,
        p(
          'M101 139Q115 89 152 114Q154 84 190 96Q199 63 238 92L221 104L255 119Q275 73 302 97Q349 90 363 123L305 117L302 139Q259 118 243 139L213 110Q196 134 172 118Q149 143 122 131Z',
          d.flare
        ) + ln('M131 114Q138 96 164 101M276 97Q304 78 318 96', 6, d.gloss)
      )
  } else {
    let bang =
      'M91 258Q87 80 210 66Q395 -6 410 219L382 303L350 180L357 213L309 176L323 200L265 194L255 157L253 191L184 187L182 147L170 185L121 276Z'
    s =
      p(bang, d.flare, 8) +
      within(
        bang,
        p('M87 176Q134 158 196 149L189 166L258 142L326 151L300 165L389 177L402 155L435 298L113 319Z', d.hair) +
          p('M125 146Q195 62 273 75L216 101L258 95L229 122L177 122L159 137L155 127Z', d.gloss) +
          ln('M310 89L359 121M329 86L377 124', 8, d.gloss)
      )
    s += star(360, 144, 31, 15, 5, G, 5) + star(333, 116, 15, 8, 5, P, 4)
  }
  return s
}
function eye(d, n, m, side) {
  const large = m !== 'natural',
    k = large ? 1.13 : 0.873
  let s = '',
    iris = d.eyes
  if (m === 'laugh' || m === 'cry') s = ln('M-34 7Q-4 -24 32 4', 10, I) + ln('M-34 6L-42 -9M-29 1L-30 -14', 5, I)
  else {
    let curve = 'M-38 -3Q-35 -37 -5 -37C19 -39 31 -21 33 -2C39 52 -43 50 -38 -3Z'
    if (m === 'shriek') curve = 'M-38 2C-43 -51 34 -58 36 0C37 50 -38 48 -38 2Z'
    let inside =
      e(0, -2, 28, 37, iris) +
      e(1, -11, 28, 29, I) +
      e(0, 5, 14, 24, I) +
      c(-11, -15, 8, WHITE) +
      c(-5, -6, 3, WHITE) +
      c(13, 17, 5, WHITE) +
      ln('M-13 25L-5 28', 3, H)
    if (m === 'shriek') inside = e(0, 0, 10, 17, I) + c(-3, -8, 3, WHITE)
    if (side === 1) inside = mirror(inside)
    s = p(curve, WHITE) + within(curve, inside) + ln(curve, 5.6)
    s += p('M-48 -38L-35 -25Q-1 -63 29 -21Q5 -45 -33 -14L-41 8Z', I, 3.8)
    if (n !== 1) s += ln('M-34 -21L-47 -27M-22 -32L-27 -43', 5.3, I)
  }
  let brow = m === 'cry' ? 'M-33 -44L18 -56' : m === 'shriek' ? 'M-29 -46Q-16 -57 17 -54' : 'M-31 -47Q-12 -57 19 -46'
  return at(ln(brow, n === 1 ? 9.5 : 6.7, d.hair) + s, 256 + side * 57, 249, -side * k, 0, k)
}
export function person(n = 0, m = 'natural') {
  let d = looks[n],
    s = bust(d, n),
    head = 'M126 226C125 122 178 94 257 98Q396 80 389 224L381 285C379 355 297 408 256 408C215 408 133 356 131 287Z'
  s += twin(e(132, 274, 31, 43, d.skin, 9) + p('M118 269Q116 239 138 259L142 293L128 299L133 279Z', d.shade), 256)
  s +=
    p(head, d.skin, 8) +
    within(
      head,
      p(
        'M106 173L409 109L401 265L350 181L349 213L317 194L318 217L273 195L253 223L225 193L181 218L164 184L121 281Z',
        d.midtone
      ) +
        p('M139 206L150 285C161 361 235 393 282 399Q359 376 389 304V421H91Z', d.shade) +
        twin(e(171, 300, 18, 8, d.midtone), 256)
    ) +
    ln(head, 8)
  s += eye(d, n, m, -1) + eye(d, n, m, 1)
  if (m !== 'kawaii') s += ln('M257 274L248 291L258 297', 4.2, d.line)
  if (m === 'natural') s += ln('M217 326Q256 354 294 327', 6, I) + ln('M248 350H263', 3, d.midtone)
  else if (m !== 'kawaii') {
    let open =
      m === 'cry'
        ? 'M207 358Q251 281 303 357Q274 353 245 366Z'
        : m === 'shriek'
          ? 'M218 326Q220 303 257 302Q299 302 299 347Q301 386 256 385Q210 384 218 326Z'
          : 'M201 314Q259 328 310 313Q301 374 255 376Q211 372 201 314Z'
    s +=
      p(open, '#6B213F', 7) +
      within(open, rect(192, 298, 129, 24, WHITE) + e(259, 385, 46, 27, '#F77487')) +
      ln(open, 7)
  } else
    s += p('M230 326Q245 315 259 313L281 324Q278 357 256 358Q231 354 230 326Z', '#742039', 6) + e(256, 344, 16, 8, P)
  s += fringe(d, n)
  s += n === 1 ? c(118, 305, 11, H, 4) : twin(c(120, 309, 9, H, 4) + star(120, 328, 14, 7, 5, G, 3), 256)
  return locks(d, n) + s
}
export function apply(id, i = 0, tint) {
  const { landmark, anchor, widthRatio, tintable } = pieces[id]
  let [x, y] = landmarks[landmark],
    k = (faceWidth * widthRatio) / 512
  return at(at(overlay(id, i, tintable ? tint : undefined), -anchor[0], -anchor[1]), x, y, k)
}
export const recipes = {
  kawaii: [
    'cat-ears',
    'blush-left_2',
    'blush-right_2',
    'cat-nose',
    'whiskers-left',
    'whiskers-right',
    'sparkle-eyes-left',
    'sparkle-eyes-right',
    'paw-hands'
  ],
  shriek: ['cat-ears', 'blush-left_3', 'blush-right_3', 'whiskers-left', 'whiskers-right', 'sweat-drop'],
  cry: [
    'cat-ears-fold',
    'blush-left_2',
    'blush-right_2',
    'tears-left',
    'tears-right',
    'whiskers-left',
    'whiskers-right',
    'skull-soul'
  ],
  laugh: ['bunny-ears', 'blush-left_3', 'blush-right_3', 'whiskers-left', 'whiskers-right', 'paw-hands'],
  bloom: [
    'flower-crown',
    'blush-left_1',
    'blush-right_1',
    'hearts-float',
    'cat-nose',
    'sparkle-eyes-left',
    'sparkle-eyes-right'
  ],
  natural: []
}
export function stickerPerson(n = 0, m = 'kawaii', i = 0, tint = '#FBA85D') {
  let d = person(n, m === 'bloom' ? 'kawaii' : m),
    ids = recipes[m]
  let f = ids.map((id) => apply(id, i, tint)).join('')
  if (m === 'natural') return d
  let edge = d
    .replace(/(stroke|fill)="#[a-fA-F0-9]+"/g, '$1="' + WHITE + '"')
    .replace(/stroke-width="([0-9.]+)"/g, (_, n) => 'stroke-width="' + (Number(n) + 18) + '"')
  return edge + d + f
}
