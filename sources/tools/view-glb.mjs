import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { read, CACHE, blank, place, write, rad, floor, ceil } from '../art/core.mjs'
import sharp from 'sharp'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
export async function parse(fn) {
  let bytes = read(fn),
    buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  const model = await new GLTFLoader().parseAsync(buf, '')
  model.scene.updateMatrixWorld(true)
  return model
}
export function move(model, name, t = 0.5) {
  const mixer = new T.AnimationMixer(model.scene),
    action = mixer.clipAction(model.animations.find((a) => a.name === name))
  action.play()
  mixer.setTime(action.getClip().duration * t)
  model.scene.updateMatrixWorld(true)
  return () => {
    action.stop()
    mixer.stopAllAction()
    model.scene.updateMatrixWorld(true)
  }
}
// Aperçu orthographique indépendant du GPU. Les matrices et poids sont lus dans le binaire final.
export function snapshot(model, w, h, span = 3.12, offset = [0, 1.25, 0], turn = [0, 0, 0], fill = 0) {
  let out = blank(w, h),
    zbuf = new Float32Array(w * h).fill(-1e8)
  if (fill) out.data.fill(Buffer.from(fill))
  let px = new T.Vector3(),
    v = new T.Vector3(...offset),
    euler = new T.Euler(...turn.map(rad)),
    sz = h / span
  model.scene.updateMatrixWorld(true)
  model.scene.traverse((obj) => {
    if (!obj.isMesh) return
    if (obj.isSkinnedMesh) obj.skeleton.update()
    let b = obj.geometry,
      idx = b.index.array,
      colors = b.getAttribute('color'),
      pts = []
    for (let n = 0; n < b.getAttribute('position').count; n++) {
      obj.getVertexPosition(n, px)
      px.applyMatrix4(obj.matrixWorld).sub(v).applyEuler(euler)
      pts.push([px.x * sz + w / 2, h / 2 - px.y * sz, px.z])
    }
    for (let i = 0; i < idx.length; i += 3) {
      let id = idx[i],
        a = pts[id],
        u = pts[idx[i + 1]],
        b = pts[idx[i + 2]]
      let dx = u[0] - a[0],
        dy = u[1] - a[1],
        ex = b[0] - a[0],
        ey = b[1] - a[1]
      let det = dx * ey - ex * dy
      if (Math.abs(det) < 0.00001) continue
      let x0 = Math.max(0, floor(Math.min(a[0], u[0], b[0]))),
        x1 = Math.min(w - 1, ceil(Math.max(a[0], u[0], b[0])))
      let y0 = Math.max(0, floor(Math.min(a[1], u[1], b[1]))),
        y1 = Math.min(h - 1, ceil(Math.max(a[1], u[1], b[1])))
      if (x1 < x0 || y1 < y0) continue
      let col = new T.Color(colors.getX(id), colors.getY(id), colors.getZ(id)).getHex()
      let rgba = (((col << 8) >>> 0) + 255) >>> 0
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          let xx = x + 0.5 - a[0],
            yy = y + 0.5 - a[1],
            s = (xx * ey - yy * ex) / det,
            t = (yy * dx - xx * dy) / det
          if (s < 0 || t < 0 || s + t > 1) continue
          let at = y * w + x,
            z = a[2] + s * (u[2] - a[2]) + t * (b[2] - a[2])
          if (z < zbuf[at]) continue
          zbuf[at] = z
          out.data.writeUInt32BE(rgba, at * 4)
        }
    }
  })
  return out
}
export async function poses(dest = path.join(CACHE, 'm3.png')) {
  const model = await parse('moshi/3d/moshi.glb')
  let full = snapshot(model, 1260, 1080, 2.77, [0, 1.28, 0], [6, -8, 0], [144, 174, 208, 255])
  let buf = await sharp(full.data, { raw: { width: full.w, height: full.h, channels: 4 } })
    .resize({ width: 665 })
    .png()
    .toBuffer()
  write(path.join(CACHE, 'mhero.png'), buf)
  let sheet = blank(2400, 1368)
  for (let [i, name] of ['base', ...model.animations.map((a) => a.name)].entries()) {
    let reset = i
      ? move(model, name, name === 'watch' ? 0.28 : name === 'laugh' ? 0.58 : name === 'paw_down' ? 0.65 : 0.5)
      : () => {}
    const px = snapshot(
      model,
      600,
      456,
      3.31,
      [0, 1.42, 0],
      [2, 0, 0],
      i % 2 ? [127, 140, 183, 255] : [167, 188, 216, 255]
    )
    place(sheet, px, (i % 4) * 600, floor(i / 4) * 456)
    reset()
  }
  write(
    dest,
    await sharp(sheet.data, { raw: { width: sheet.w, height: sheet.h, channels: 4 } })
      .resize({ width: 1344 })
      .png()
      .toBuffer()
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await poses()
