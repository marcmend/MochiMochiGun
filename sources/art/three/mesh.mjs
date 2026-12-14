import * as T from 'three'
import { write, rad, cap } from '../core.mjs'
import path from 'node:path'
export { T }
const v = (a) => new T.Vector3(...a),
  id = [0, 0, 0],
  one = [1, 1, 1]
export const quat = ([x, y, z]) => new T.Quaternion().setFromEuler(new T.Euler(rad(x), rad(y), rad(z), 'XYZ'))
const qrot = (a) => (a?.isQuaternion ? a : quat(a || id))
const col = new Map()
function linear(hex, shade) {
  let key = hex + ' ' + shade
  if (!col.has(key)) {
    let color = new T.Color(hex).multiplyScalar(shade)
    col.set(key, [...color.toArray().map((x) => Math.round(cap(x, 0, 1) * 65535)), 65535])
  }
  return col.get(key)
}
const lamp = v([-0.48, 0.84, 0.63]).normalize()
export class Paint {
  constructor() {
    this.tris = []
    this.matrix = new T.Matrix4()
    this.joint = 0
  }
  with(xyz, angles, scale, callback) {
    const before = this.matrix
    this.matrix = before
      .clone()
      .multiply(
        new T.Matrix4().compose(v(xyz), qrot(angles), v(Array.isArray(scale) ? scale : [scale, scale, scale]))
      )
    callback(this)
    this.matrix = before
  }
  triangle(a, b, c, hex, mode = 'flat') {
    let pts = [a, b, c].map((x) => v(x).applyMatrix4(this.matrix))
    let n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]))
    if (n.lengthSq() < 1e-14) return
    n.normalize()
    let d = n.dot(lamp),
      shade = mode === 'flat' ? 1 : d < -0.25 ? 0.55 : d < 0.22 ? 0.76 : d > 0.82 ? 1.13 : 1
    this.tris.push({
      pts: pts.map((u) => u.toArray().map((x) => Math.round(x * 1e5) / 1e5)),
      color: linear(hex, shade),
      joint: this.joint
    })
  }
  geom(g, pos, sc, color, angles, mode = 'toon') {
    this.with(pos, angles, sc, () => {
      let vertices = g.attributes.position.array
      for (let i = 0; i < (g.index ? g.index.count : g.attributes.position.count); i += 3) {
        let pt = (j) => {
          let a = (g.index ? g.index.getX(i + j) : i + j) * 3
          return [vertices[a], vertices[a + 1], vertices[a + 2]]
        }
        this.triangle(pt(0), pt(1), pt(2), color, mode)
      }
    })
    g.dispose()
  }
  box(pos, size, col, angle, mode) {
    this.geom(new T.BoxGeometry(), pos, size, col, angle, mode)
  }
  orb(pos, size, col, segs = 9, rows = 5, angle, mode) {
    this.geom(new T.SphereGeometry(1, segs, rows), pos, size, col, angle, mode)
  }
  gem(pos, size, col, a) {
    this.geom(new T.IcosahedronGeometry(1, 0), pos, size, col, a)
  }
  cyl(pos, r1, r2, h, col, n = 8, angle, mode, open = false) {
    this.geom(new T.CylinderGeometry(r1, r2, h, n, 1, open), pos, one, col, angle, mode)
  }
  segment(a, b, r, col, n = 6, end = r, caps = false, mode = 'toon') {
    let left = v(a),
      right = v(b),
      axis = right.clone().sub(left)
    if (axis.length() < 0.0001) return
    let rot = new T.Quaternion().setFromUnitVectors(v([0, 1, 0]), axis.clone().normalize())
    this.cyl(left.lerp(right, 0.5).toArray(), end, r, axis.length(), col, n, rot, mode, !caps)
  }
  line(points, r, col, n = 6) {
    for (let i = 1; i < points.length; i++) this.segment(points[i - 1], points[i], r, col, n)
  }
  face(pts, color, mode = 'flat') {
    for (let i = 1; i < pts.length - 1; i++) this.triangle(pts[0], pts[i], pts[i + 1], color, mode)
  }
  disc(pos, rx, ry, col, n = 10, ang = 0, mode = 'flat') {
    let pts = Array.from({ length: n }, (_, i) => [
      rx * Math.cos((i * 2 * Math.PI) / n),
      ry * Math.sin((i * 2 * Math.PI) / n),
      0
    ])
    this.with(pos, [0, 0, ang], 1, () => this.face(pts, col, mode))
  }
  ribbon(points, w, col) {
    for (let i = 1; i < points.length; i++) {
      let [x, y, z] = points[i - 1],
        [x1, y1, z1] = points[i]
      let d = Math.hypot(y1 - y, x1 - x) || 1,
        vx = ((y1 - y) * w * 0.5) / d,
        vy = ((x - x1) * w * 0.5) / d
      this.face(
        [
          [x + vx, y + vy, z],
          [x - vx, y - vy, z],
          [x1 - vx, y1 - vy, z1],
          [x1 + vx, y1 + vy, z1]
        ],
        col
      )
    }
  }
}
function uint(n) {
  let out = Buffer.alloc(4)
  out.writeUInt32LE(n)
  return out
}
function padded(bytes, fill = 0) {
  return Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4, fill)])
}
export class Stage {
  constructor(title) {
    this.g = {
      asset: { generator: 'Moshi Moshi Gun · Atelier 1.0', version: '2.0' },
      scene: 0,
      scenes: [{ name: title, nodes: [0] }],
      nodes: [{ name: title, children: [] }],
      materials: [
        {
          name: 'Toon',
          doubleSided: true,
          extensions: { KHR_materials_unlit: {} },
          pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 1 }
        }
      ],
      meshes: [],
      buffers: [],
      bufferViews: [],
      accessors: [],
      animations: [],
      extensionsUsed: ['KHR_materials_unlit']
    }
    this.chunks = []
    this.len = 0
    this.n = 0
    this.puppet = new Paint()
    this.skeleton = []
    this.world = []
  }
  node(name, xyz = id, parent = 0) {
    let num = this.g.nodes.length
    if (this.g.nodes.some((x) => x.name === name)) throw Error('Nœud déjà présent ' + name)
    this.g.nodes.push({ name, translation: xyz })
    ;(this.g.nodes[parent].children ??= []).push(num)
    return num
  }
  joint(name, xyz, parent = 0, build = null) {
    let num = this.node(name, xyz, parent),
      pos = v(xyz).add(this.world[parent] || v(id))
    this.world[num] = pos
    this.puppet.joint = this.skeleton.length
    this.skeleton.push(num)
    if (build) this.puppet.with(pos.toArray(), id, 1, build)
    return num
  }
  skin() {
    const gl = this.g
    let matrices = this.skeleton.flatMap((num) =>
      new T.Matrix4().makeTranslation(...this.world[num].toArray().map((v) => -v)).toArray()
    )
    gl.skins = [
      {
        name: 'Moshi-Rig',
        joints: this.skeleton,
        skeleton: this.skeleton[0],
        inverseBindMatrices: this.buffer(matrices, 'MAT4')
      }
    ]
    const num = this.node('Moshi-Toon')
    delete gl.nodes[num].translation
    gl.nodes[num].skin = 0
    this.mesh(num, this.puppet, true)
  }
  buffer(vals, type, componentType = 5126, opts = {}) {
    const g = this.g,
      Ctor = componentType === 5126 ? Float32Array : componentType === 5123 ? Uint16Array : Uint8Array
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type]
    const arr = new Ctor(vals)
    if (!vals.length || arr.some((a) => !Number.isFinite(a))) throw Error('Données 3D invalides')
    let b = Buffer.from(arr.buffer),
      bufferView = g.bufferViews.length
    let { target, range, normalized } = opts
    g.bufferViews.push({ buffer: 0, byteOffset: this.len, byteLength: b.length, ...(target ? { target } : {}) })
    let a = { bufferView, componentType, type, count: vals.length / n }
    if (normalized) a.normalized = true
    if (range) {
      a.min = new Array(n).fill(Infinity)
      a.max = new Array(n).fill(-Infinity)
      arr.forEach((v, i) => {
        a.min[i % n] = Math.min(a.min[i % n], v)
        a.max[i % n] = Math.max(a.max[i % n], v)
      })
    }
    g.accessors.push(a)
    let pad = padded(b)
    this.chunks.push(pad)
    this.len += pad.length
    return g.accessors.length - 1
  }
  mesh(num, paint, skin = false) {
    let g = this.g,
      pts = [],
      colors = [],
      joints = [],
      weights = [],
      indices = [],
      used = new Map()
    if (!paint.tris.length) throw Error('Maillage vide')
    for (let t of paint.tris) {
      for (let [vertex, a] of t.pts.entries()) {
        let joint = Array.isArray(t.joint) ? t.joint[vertex] : t.joint
        let key = [...a, ...t.color, joint].join(',')
        if (!used.has(key)) {
          used.set(key, pts.length / 3)
          pts.push(...a)
          colors.push(...t.color)
          if (skin) {
            joints.push(joint, 0, 0, 0)
            weights.push(255, 0, 0, 0)
          }
        }
        indices.push(used.get(key))
      }
    }
    if (pts.length > 3 * 65534) throw Error('Trop de sommets')
    let attributes = {
      POSITION: this.buffer(pts, 'VEC3', 5126, { range: true, target: 34962 }),
      COLOR_0: this.buffer(colors, 'VEC4', 5123, { normalized: true, target: 34962 })
    }
    if (skin) {
      attributes.JOINTS_0 = this.buffer(joints, 'VEC4', 5121, { target: 34962 })
      attributes.WEIGHTS_0 = this.buffer(weights, 'VEC4', 5121, { normalized: true, target: 34962 })
    }
    g.nodes[num].mesh = g.meshes.length
    g.meshes.push({
      name: g.nodes[num].name,
      primitives: [
        { attributes, indices: this.buffer(indices, 'SCALAR', 5123, { target: 34963 }), material: 0, mode: 4 }
      ]
    })
    this.n += indices.length / 3
  }
  group(name, pos, build, parent = 0) {
    let num = this.node(name, pos, parent),
      p = new Paint()
    build(p)
    this.mesh(num, p)
    return num
  }
  clip(name, duration, tracks) {
    let g = this.g,
      samplers = [],
      channels = [],
      seen = new Set()
    for (let [target, kind, vals, times = null] of tracks) {
      let node = typeof target === 'string' ? g.nodes.findIndex((n) => n.name === target) : target
      if (node < 0 || !g.nodes[node]) throw Error('Os absent ' + target)
      let path = { s: 'scale', r: 'rotation', t: 'translation' }[kind] || kind
      if (seen.has(node + path)) throw Error('Piste dupliquée ' + name + node + path)
      seen.add(node + path)
      let input = this.buffer(
        (times || vals.map((_, i) => i / (vals.length - 1))).map((t) => duration * t),
        'SCALAR',
        5126,
        { range: true }
      )
      let out = vals.flatMap((a) =>
        path === 'rotation'
          ? quat(a).toArray()
          : path === 'translation'
            ? a.map((v, i) => g.nodes[node].translation[i] + v)
            : a
      )
      let output = this.buffer(out, path === 'rotation' ? 'VEC4' : 'VEC3')
      channels.push({ target: { node, path }, sampler: samplers.length })
      samplers.push({ input, output, interpolation: 'LINEAR' })
    }
    g.animations.push({ name, channels, samplers })
  }
  save(filename, limit = 15000) {
    let g = this.g
    if (this.n > limit) throw Error('Budget 3D ' + filename + ': ' + this.n + ' > ' + limit)
    if (!g.animations.length) delete g.animations
    g.buffers = [{ byteLength: this.len }]
    g.scenes[0].extras = { triangles: this.n }
    let meta = padded(Buffer.from(JSON.stringify(g)), 32)
    let buf = Buffer.concat([
      Buffer.from('glTF'),
      uint(2),
      uint(28 + meta.length + this.len),
      uint(meta.length),
      Buffer.from('JSON'),
      meta,
      uint(this.len),
      Buffer.from('BIN\0'),
      ...this.chunks
    ])
    write(filename, buf)
    console.log(
      filename,
      this.n,
      'triangles',
      g.meshes.length,
      'maillages',
      g.animations?.length || 0,
      'clips',
      buf.length,
      'octets'
    )
  }
}
