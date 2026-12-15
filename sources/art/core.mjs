// Atelier vectoriel. Coordonnées locales en pixels du dessin, traits centrés.
// Aucune fonte du système, aucun accès réseau pendant le rendu.
import * as fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as fontkit from 'fontkit'
import sharp from 'sharp'
export const SRC = fileURLToPath(new URL('../', import.meta.url)),
  ROOT = path.resolve(SRC, '..'),
  OUT = process.env.ART_OUTPUT ? path.resolve(process.env.ART_OUTPUT) : path.join(ROOT, 'assets'),
  CACHE = path.join(ROOT, '.cache/art')
export const I = '#1B1B2F',
  W = '#F5EBDC',
  R = '#E63A2E',
  P = '#FF8FB1',
  G = '#F2C14E',
  B = '#2E3A87',
  M = '#7FB069',
  C = '#3EE6FF',
  F = '#FF5A1F',
  D = '#C1121F',
  WHITE = '#FFFFFF',
  S = '#FFF9E8',
  H = '#FFE68B',
  L = '#EEAE3E',
  O = '#A33D25',
  T = '#43304D',
  DARK = '#16172A',
  NAVY = '#25244B'
export const playerColors = {
  red: R, blue: '#2F80ED', green: '#27AE60', yellow: G,
  purple: '#9B51E0', pink: P, orange: '#FF8A3D', teal: '#2EC4B6'
}
export const players = Object.values(playerColors)
export const { sin, cos, min, max, sqrt, abs, floor, ceil, round, PI, atan2, hypot } = Math,
  rad = (a) => (a * PI) / 180,
  tx = (n) => Math.round(n * 1000) / 1000,
  nm = (n) => String(n).padStart(2, '0'),
  cap = (x, a, b) => max(a, min(x, b))
export const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / n)).join('')
export function seed(n) {
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
}
export function mix(a, b, x) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        round(parseInt(a.slice(i, i + 2), 16) * (1 - x) + parseInt(b.slice(i, i + 2), 16) * x)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  )
}
export function write(fn, data) {
  let p = path.resolve(OUT, fn)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, data)
}
export function json(fn, data) {
  write(fn, JSON.stringify(data, null, 2) + '\n')
}
export function read(fn) {
  return fs.readFileSync(path.resolve(OUT, fn))
}
export const get = (fn) => JSON.parse(read(fn))
export function svg(w, h, inner, vb = [0, 0, w, h], edges = false) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="' +
    vb.join(' ') +
    '" stroke-linecap="round" stroke-linejoin="round"' +
    (edges ? ' shape-rendering="crispEdges"' : '') +
    '>' +
    inner +
    '</svg>'
  )
}
export const style = (fill, sw = 0, st = I) =>
  ' fill="' + (fill || 'none') + '"' + (sw ? ' stroke="' + st + '" stroke-width="' + sw + '"' : '')
export const p = (d, f, sw = 0, st = I, extra = '') => '<path d="' + d + '"' + style(f, sw, st) + extra + '/>'
export const ln = (d, sw = 5, st = I, extra = '') => p(d, 'none', sw, st, extra)
export const e = (x, y, rx, ry, f, sw = 0, st = I) =>
  '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"' + style(f, sw, st) + '/>'
export const c = (x, y, r, f, sw = 0, st = I) => e(x, y, r, r, f, sw, st)
export const box = (x, y, w, h, r, f, sw = 0, st = I) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"' + style(f, sw, st) + '/>'
export const rect = (x, y, w, h, f) => box(x, y, w, h, 0, f)
export const gr = (inside, tf = '', extra = '') =>
  '<g' + (tf ? ' transform="' + tf + '"' : '') + extra + '>' + inside + '</g>'
export const tf = (x = 0, y = 0, scale = 1, angle = 0, sy = scale) =>
  'translate(' +
  tx(x) +
  ' ' +
  tx(y) +
  ')' +
  (angle ? ' rotate(' + tx(angle) + ')' : '') +
  (scale !== 1 || sy !== 1 ? ' scale(' + tx(scale) + ' ' + tx(sy) + ')' : '')
export const at = (s, ...args) => gr(s, tf(...args))
export const rot = (s, a, x = 0, y = 0) => gr(s, 'rotate(' + tx(a) + ' ' + x + ' ' + y + ')')
export const mirror = (s, x = 0) => gr(s, 'translate(' + 2 * x + ' 0) scale(-1 1)')
export const twin = (s, x) => s + mirror(s, x)
export const op = (s, a) => gr(s, '', ' opacity="' + a + '"')
let uid = 0
export function clip(mask, inside) {
  let id = 'mc' + ++uid
  return (
    '<defs><clipPath id="' +
    id +
    '">' +
    mask +
    '</clipPath></defs>' +
    gr(inside, '', ' clip-path="url(#' + id + ')"')
  )
}
export const within = (d, inner) => clip(p(d, I), inner)
export function poly(pts, f, sw = 0, st = I) {
  return p('M' + pts.map((a) => a.map(tx).join(' ')).join('L') + 'Z', f, sw, st)
}
export const spark = (x, y, r, col = WHITE, sw = 0, st = I, a = 0) =>
  at(p('M0 -1 Q.1 -.15 .78 0 Q.1 .12 0 1 Q-.1 .15 -.78 0 Q-.13 -.14 0 -1Z', col, sw / r, st), x, y, r, a)
export const star = (x, y, r, inner, n, f, sw = 0, st = I, a = -90) =>
  poly(
    Array.from({ length: n * 2 }, (_, i) => {
      let b = rad(a + (i * 180) / n),
        l = i % 2 ? inner : r
      return [x + l * cos(b), y + l * sin(b)]
    }),
    f,
    sw,
    st
  )
export function rays(x, y, w, h, n, col, seedVal = 10, start = 0.25, stop = 1, amplitude = 1) {
  const rand = seed(seedVal)
  return series(n, (i, z) => {
    let a = z * PI * 2,
      spread = ((0.035 + rand() * 0.28) * amplitude * PI * 2) / n,
      l = start + (stop - start) * rand()
    return poly(
      [
        [x + cos(a - spread) * w, y + sin(a - spread) * h],
        [x + cos(a) * w * l, y + sin(a) * h * l],
        [x + cos(a + spread) * w, y + sin(a + spread) * h]
      ],
      col
    )
  })
}
export function burst(x, y, r, ry, n, col, sw = 0, st = I, seedVal = 1, k = 0.66) {
  let rand = seed(seedVal)
  return poly(
    Array.from({ length: n * 2 }, (_, i) => {
      let a = ((i + rand() * 0.42) * PI) / n,
        t = (i % 2 ? k : 1) * (0.78 + rand() * 0.22)
      return [x + r * t * cos(a), y + ry * t * sin(a)]
    }),
    col,
    sw,
    st
  )
}
export const heart = (x, y, r, f = P, sw = 0, st = I, a = 0) =>
  at(
    p(
      'M0 -.47C-.42 -1.3 -1.48 -.53 -.75 .28Q-.5 .55 0 .94Q.5 .55 .75 .28C1.48 -.53 .42 -1.3 0 -.47Z',
      f,
      sw / r,
      st
    ),
    x,
    y,
    r,
    a
  )
export const sakura = (x, y, r, f = P, sw = 0, st = I, core = G, angle = 0) =>
  at(
    series(5, (i) =>
      rot(
        p('M0 0 Q-50 -26 -32 -74Q-28 -86 -13 -98L0 -81L13 -98Q28 -86 32 -74Q50 -26 0 0Z', f, (sw * 100) / r, st),
        i * 72
      )
    ) +
      series(5, (i) => rot(ln('M0 -12V-44', 4.5, st) + c(0, -46, 6, core), i * 72)) +
      c(0, 0, 17, core, (sw * 80) / r, st),
    x,
    y,
    r / 100,
    angle
  )
export const petal = (x, y, r, f = P, a = 0, sw = 0) =>
  at(
    p('M0 46C-40 23 -39 -37 -9 -50L0 -33L10 -50C36 -39 28 26 0 46Z', f, (sw * 50) / r) +
      p('M0 46Q18 20 13 -25Q8 23 -5 26Z', '#FFFFFF66'),
    x,
    y,
    r / 50,
    a
  )
export const pad = (x, y, r, f = P, a = 0, sw = 0, st = I) =>
  at(
    p('M-34 25C-32 10 -16 -6 0 -6S32 10 34 25C38 45 21 43 0 39C-21 43 -38 45 -34 25Z', f, (sw * 50) / r, st) +
      [-1, 0, 1]
        .map((m) => rot(e(m * 32, m ? -16 : -32, 11, 14, f, (sw * 50) / r, st), m * 23, m * 32, m ? -16 : -32))
        .join(''),
    x,
    y,
    r / 50,
    a
  )
export function wave(x, y, r, col, nx = 3, ny = 2, lw = 3) {
  return series(ny, (j) =>
    series(nx, (i) =>
      at(
        [1, 0.74, 0.48, 0.22]
          .map((k) => ln('M' + -k * r + ' 0a' + k * r + ' ' + k * r + ' 0 0 1 ' + k * r * 2 + ' 0', lw, col))
          .join(''),
        x + (i * 2 + (j % 2)) * r,
        y + j * r * 0.82
      )
    )
  )
}
export function dots(x, y, w, h, r, col, dx = r * 3.4) {
  return series(ceil(h / dx), (j) =>
    series(ceil(w / dx), (i) => c(tx(x + (i + 0.5 * (j % 2)) * dx), tx(y + j * dx), r, col))
  )
}
export const JP = 'jp',
  TITLE = 'title',
  BODY = 'body',
  REG = 'reg'
export const fonts = Object.fromEntries(
  [
    [TITLE, 'DelaGothicOne-Regular'],
    [JP, 'YujiSyuku-Regular'],
    [BODY, 'MPLUSRounded1c-Bold'],
    [REG, 'MPLUSRounded1c-Regular']
  ].map(([key, name]) => [key, fontkit.openSync(path.join(SRC, 'fonts', name + '.ttf'))])
)
let textCache = new Map()
export function shape(s, font = TITLE, tracking = 0) {
  const key = font + '|' + tracking + '|' + s
  if (textCache.has(key)) return textCache.get(key)
  let f = fonts[font],
    run = f.layout(String(s)),
    d = '',
    x = 0
  for (let i = 0; i < run.glyphs.length; i++) {
    const g = run.glyphs[i],
      pos = run.positions[i]
    if (!g.id) throw Error('Glyphe absent ' + font + ' ' + s + ' ' + g.codePoints)
    d += '<path d="' + g.path.toSVG() + '" transform="translate(' + tx(x + pos.xOffset) + ' ' + pos.yOffset + ')"/>'
    x += pos.xAdvance + tracking * f.unitsPerEm
  }
  let { minX, minY, maxX, maxY } = run.bbox
  let bounds = {
    d,
    units: f.unitsPerEm,
    x: minX,
    y: minY,
    w: maxX - minX + tracking * f.unitsPerEm * (run.glyphs.length - 1),
    h: maxY - minY
  }
  textCache.set(key, bounds)
  return bounds
}
// Hauteur optique et alignement centrés sur les glyphes visibles.
export function label(s, x, y, size, color = I, face = TITLE, opts = {}) {
  let a = shape(s, face, opts.track || 0)
  let k = size / a.units,
    sx = min(k, (opts.max || Infinity) / a.w),
    sy = min(k, (opts.high || Infinity) / a.h)
  if (opts.fit) {
    sy = sx = min(sx, sy)
  }
  const dx = opts.align === 'left' ? 0 : opts.align === 'right' ? a.w : a.w / 2
  const def =
    'translate(' +
    x +
    ' ' +
    y +
    ')' +
    (opts.angle ? ' rotate(' + opts.angle + ')' : '') +
    (opts.skew ? ' skewX(' + opts.skew + ')' : '') +
    ' scale(' +
    sx +
    ' ' +
    -sy +
    ') translate(' +
    (-a.x - dx) +
    ' ' +
    (-a.y - a.h / 2) +
    ')'
  const text = gr(a.d, def, style(color, (opts.stroke || 0) / sx, opts.line || I))
  return opts.stroke
    ? gr(a.d, def, style(color, (opts.stroke * 2) / sx, opts.line || I)) + gr(a.d, def, style(color))
    : text
}
export function sticker(s, x, y, sz, fill = WHITE, face = TITLE, w, sw = 5, st = I, border = WHITE, skew = -8) {
  const a = { skew, max: w }
  return (
    label(s, x, y + sw * 0.65, sz, st, face, { ...a, stroke: sw * 1.6, line: border }) +
    label(s, x, y + sw * 0.65, sz, st, face, { ...a, stroke: sw, line: st }) +
    label(s, x, y, sz, fill, face, { ...a, stroke: sw * 0.83, line: st })
  )
}
export function embedded(fn, x, y, w, h = w, mode = 'xMidYMid meet') {
  return (
    '<image x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" preserveAspectRatio="' +
    mode +
    '" xlink:href="data:image/png;base64,' +
    read(fn).toString('base64') +
    '"/>'
  )
}
export const sizeOf = (raw) => ({ raw: { width: raw.w, height: raw.h, channels: 4 } })
export async function render(w, h, inner, options = {}) {
  const doc = svg(w, h, inner, options.vb, options.crisp ?? max(w, h) >= 340)
  if (options.source && !process.env.ART_OUTPUT)
    write(path.join(SRC, 'art/vectors', options.source + '.svg'), svg(w, h, inner, options.vb))
  const data = await sharp(Buffer.from(doc), { unlimited: true }).ensureAlpha().raw().toBuffer()
  if (data.length !== 4 * w * h) throw Error('Dimensions SVG non entières ' + w + ' x ' + h)
  return { w, h, data }
}
export const pngRead = async (fn) => {
  const { data, info } = await sharp(read(fn)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { w: info.width, h: info.height, data }
}
export function blank(w, h) {
  return { w, h, data: Buffer.alloc(4 * w * h) }
}
export function place(dst, src, x, y, region = [0, 0, src.w, src.h]) {
  let [sx, sy, w, h] = region
  if (x < 0 || y < 0 || x + w > dst.w || y + h > dst.h) throw Error('Collage hors zone ' + [x, y, w, h])
  for (let row = 0; row < h; row++) {
    let off = ((sy + row) * src.w + sx) * 4
    src.data.copy(dst.data, ((y + row) * dst.w + x) * 4, off, off + w * 4)
  }
}
export function bounds(raw, threshold = 0) {
  let { w, h, data } = raw
  let x0 = w,
    y0 = h,
    x1 = -1,
    y1 = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > threshold) {
        x0 = min(x0, x)
        y0 = min(y0, y)
        x1 = max(x1, x)
        y1 = max(y1, y)
      }
    }
  if (x1 < 0) return null
  return [x0, y0, x1 - x0 + 1, y1 - y0 + 1]
}
export async function saveRaw(fn, raw) {
  let inst = sharp(raw.data, sizeOf(raw)),
    options = { compressionLevel: 9, palette: false, adaptiveFiltering: false }
  let png = await inst.png(options).toBuffer()
  if (raw.w * raw.h > 50000) {
    let alt = await inst.png({ ...options, adaptiveFiltering: true }).toBuffer()
    if (alt.length < png.length) png = alt
  }
  if (png[25] !== 6 || png[24] !== 8) throw Error('PNG non RGBA8 ' + fn)
  write(fn, png)
  return png.length
}
export async function save(fn, w, h, inner, opts = {}) {
  let raw = await render(w, h, inner, opts)
  return saveRaw(fn + '.png', raw)
}
export async function preview(fn, width = 960, suffix = 'preview', background = '#DDDCED') {
  let stream = sharp(read(fn)).resize({ width, withoutEnlargement: true })
  if (background) stream = stream.flatten({ background })
  write(path.join(CACHE, suffix + '.png'), await stream.png().toBuffer())
}
export async function sheet(paths, dest, ncols, w, h, background = '#E4E6F3', pad = 8) {
  const composite = []
  for (let i = 0; i < paths.length; i++) {
    const input = await sharp(read(paths[i]))
      .resize({ width: w - 2 * pad, height: h - 2 * pad, fit: 'contain', background: '#00000000' })
      .png()
      .toBuffer()
    composite.push({ input, top: floor(i / ncols) * h + pad, left: (i % ncols) * w + pad })
  }
  write(
    dest,
    await sharp({ create: { width: ncols * w, height: h * ceil(paths.length / ncols), channels: 4, background } })
      .composite(composite)
      .png()
      .toBuffer()
  )
}
