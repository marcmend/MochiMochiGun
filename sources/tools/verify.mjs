import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sha, budget, walk } from './manifest.mjs'
import { OUT, SRC, json, read, get, blank, place, pngRead, bounds, nm, min, max, cap } from '../art/core.mjs'
import { cats, anims, arenas, hidden, portraits } from '../art/design.mjs'
import { effectList, typographs } from '../art/effects.mjs'
import { verifyMovement } from './movement-check.mjs'
import { verifyColors } from './player-colors.mjs'
import { glyphs } from '../art/icons.mjs'
import { inventory } from '../art/ui/ui.mjs'
import { terrains, checkTerrain } from '../art/terrain.mjs'
import { parse, move } from './view-glb.mjs'
import { inspectSkins } from './skin-review.mjs'
import { verifySets, verifyAudio } from './contract.mjs'
import sharp from 'sharp'
const ext = (k) => k.slice(k.lastIndexOf('.') + 1)
const pathTo = (file, sibling) => path.posix.join(path.posix.dirname(file), sibling)
const inside = ([x, y], w, h) => x >= 0 && y >= 0 && x < w && y < h
const overlap = ([x, y, w, h], [X, Y, W, H]) =>
  Math.min(x + w, X + W) > max(x, X) && Math.min(y + h, Y + H) > max(y, Y)
const coords = (f) => [f.x, f.y, f.w, f.h]
const noEdges = new Set(['knockback', 'respawn', 'jump-air', 'fall'])
export async function verify({ complete = false, cam = false, online = false, report = 'verification' } = {}) {
  const m = get('manifest.json'),
    files = walk(OUT)
      .filter((k) => k !== 'manifest.json')
      .sort()
  assert.equal(m.version, '1.0')
  assert.deepEqual(
    m.assets.map((a) => a.path),
    files,
    'Inventaire incomplet'
  )
  const entries = new Map(m.assets.map((a) => [a.path, a]))
  const layouts = new Set(),
    panoramas = []
  const need = (k) => {
    assert(entries.has(k), 'Manque ' + k)
    return entries.get(k)
  }
  const dim = (k, w, h = w) => {
    let item = need(k)
    assert.deepEqual([item.width, item.height], [w, h], k)
  }
  const result = {
    version: m.version,
    files: files.length,
    phases: budget(m.assets),
    atlases: 0,
    frames: 0,
    indexedPng: 0,
    animationClips: 0,
    actors: [],
    models: [],
    arenas: [],
    screens: { ids: [], mockups: 0, actions: 0, enlargedTargets: 0 },
    checks: [],
    warnings: []
  }
  const warn = (s) => result.warnings.push(s)
  const allCats = cats.filter((c) => complete || c.phase === 1)
  result.fonts = verifySets({ need, dim, complete, cam, entries })
  result.movement = await verifyMovement(allCats, dim)
  result.playerColors = await verifyColors(dim)
  result.checks.push('Huit couleurs de joueur, 32 gabarits et transparences du HUD vérifiés sur le modèle bleu')
  result.checks.push('Déplacer, joystick, poses et impacts de mêlée, ancres, boutons, légendes japonaises')
  if (complete) {
    result.audio = verifyAudio(need, entries)
    result.checks.push('Catalogue et empreintes des OGG et MP3 rapprochés du rapport de décodage FFmpeg')
  }
  result.checks.push('Moshi, Jugements, onomatopées, habillage, panneaux, états de boutons et glyphes japonais')
  for (let entry of m.assets) {
    let k = entry.path,
      bytes = read(k)
    assert.equal(sha(bytes), entry.sha256, k)
    assert.equal(bytes.length, entry.bytes, k)
    assert([1, 2, 3, 4].includes(entry.phase), k)
    assert(/^[a-z0-9._/-]+$/.test(k.replace('/LICENSES/', '/licenses/')), k)
    for (let key of ['meta', 'font', 'json', 'animations', 'margins', 'image', 'svg'])
      if (entry[key]) need(entry[key])
    if (ext(k) === 'json') {
      let d = get(k)
      if (k.endsWith('.animations.json')) {
        let seq = new Set()
        for (let pg of d.pages) {
          let pn = pathTo(k, pg.json)
          need(pn)
          need(pathTo(k, pg.image))
          let h = get(pn)
          assert.deepEqual(pg.keys, Object.keys(h.frames), k)
          for (let id of pg.keys) {
            assert(!seq.has(id), k)
            seq.add(id)
          }
        }
        for (let [name, a] of Object.entries(d.animations)) {
          assert(a.fps > 0 && typeof a.loop === 'boolean', k + name)
          for (let key of a.frames) assert(seq.has(key), k + ' ' + key)
          result.animationClips++
        }
      }
      continue
    }
    if (ext(k) === 'woff2') {
      assert.equal(bytes.toString('ascii', 0, 4), 'wOF2')
      continue
    }
    if (ext(k) === 'glb') {
      assert.equal(bytes.readUInt32LE(8), bytes.length, k)
      let head = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12))),
        model = await parse(k)
      let moshi = k.endsWith('moshi.glb'),
        limit = moshi ? 5000 : 15000
      let tris = head.meshes
        .flatMap((m) => m.primitives)
        .reduce((s, p) => s + head.accessors[p.indices].count / 3, 0)
      assert(tris < limit + 1 && tris === entry.triangles, k + ' ' + tris)
      assert(!head.textures?.length && head.extensionsUsed.includes('KHR_materials_unlit'), k)
      if (moshi) {
        assert(head.skins[0].joints.length >= 8)
        assert.deepEqual(
          [...entry.clips].sort(),
          'idle watch laugh sleep punch angry eat ears_unfold paw_down announce stamp'.split(' ').sort()
        )
      } else {
        let spot = model.scene.getObjectByName('MOSHI_SPOT')
        assert(spot && !spot.isMesh && !spot.children.length, k + ' MOSHI_SPOT')
      }
      let displacements = {}
      for (let clip of model.animations) {
        assert(clip.duration > 0 && clip.tracks.length > 0, clip.name)
        let active = 0
        for (let t of clip.tracks) if (t.values.some((n, i) => n !== t.values[i % t.getValueSize()])) active++
        assert(active > 0, k + ' ' + clip.name)
        for (let z of [0.06, 0.38, 0.72, 0.95]) {
          let reset = move(model, clip.name, z)
          model.scene.traverse((n) => assert(n.matrixWorld.elements.every(Number.isFinite), n.name))
          reset()
        }
        displacements[clip.name] = active
      }
      result.models.push({
        path: k,
        triangles: tris,
        budget: limit,
        joints: head.skins?.[0]?.joints.length || 0,
        movingTracks: displacements
      })
      continue
    }
    if (ext(k) !== 'png') continue
    let w = entry.width,
      h = entry.height
    assert.strictEqual(bytes[24], 8, k)
    assert.strictEqual(bytes[25], 3, k)
    const table = bytes.indexOf('PLTE', 33)
    assert(table >= 37 && table < bytes.indexOf('IDAT', 33), k + ' · palette manquante')
    const length = bytes.readUInt32BE(table - 4)
    assert(length > 0 && length <= 768 && length % 3 === 0, k)
    result.indexedPng++
    assert(w > 0 && h > 0, k)
    let raw = await pngRead(k)
    assert.equal(raw.data.length, w * h * 4, k)
    let area = bounds(raw)
    assert(area, k + ' est vide')
    if (entry.margins) {
      let { left, right, top, bottom } = get(entry.margins)
      assert(left >= 0 && right >= 0 && top >= 0 && bottom >= 0 && left + right < w && top + bottom < h, k)
    }
    if (entry.type === 'atlas') {
      result.atlases++
      let a = get(entry.json)
      assert(
        w <= 2048 && h <= 2048 && a.meta.size.w === w && a.meta.size.h === h && a.meta.image === path.basename(k),
        k
      )
      let placed = [],
        names = new Map()
      for (let [key, f] of Object.entries(a.frames)) {
        let [x, y, fw, fh] = coords(f.frame),
          q = f.spriteSourceSize
        assert(
          fw > 0 && fh > 0 && x >= 0 && y >= 0 && x + fw <= w && y + fh <= h && f.rotated === false,
          k + ' ' + key
        )
        assert(
          q.x >= 0 &&
            q.y >= 0 &&
            q.w === fw &&
            q.h === fh &&
            q.x + fw <= f.sourceSize.w &&
            q.y + fh <= f.sourceSize.h,
          k + ' ' + key
        )
        let current = [x, y, fw, fh]
        assert(!placed.some((box) => overlap(current, box)), k + ' chevauchement')
        placed.push(current)
        let single = blank(f.sourceSize.w, f.sourceSize.h)
        place(single, raw, q.x, q.y, current)
        let frameArea = bounds(single)
        assert(frameArea, k + ' vide ' + key)
        if (!k.includes('/fur') && !k.includes('/details')) {
          let hash = sha(single.data)
          if (names.get(hash)?.replace(/_\d+$/, '') === key.replace(/_\d+$/, ''))
            warn('Pose répétée ' + k + ' ' + names.get(hash) + ' ' + key)
          names.set(hash, key)
        }
        if (/^cats\/([a-z-]+)\/\1\.png$/.test(k) && !noEdges.has(key.replace(/_\d+$/, '')))
          assert.equal(frameArea[1] + frameArea[3], 224, k + ' ' + key)
        result.frames++
      }
    }
    if (k.startsWith('mockups/')) {
      let n = Number(path.basename(k).slice(0, 2))
      dim(k, ...(n === 1 ? [1920, 1080] : n === 2 ? [720, 1280] : [2560, 1440]))
      if (n === 1)
        for (let y = 340; y < 740; y++)
          for (let x = 760; x < 1160; x++) assert.equal(raw.data.readUInt32BE((y * w + x) * 4), 0xffffffff, 'QR')
      for (let i = 3; i < raw.data.length; i += 4) assert.equal(raw.data[i], 255, 'Transparence maquette ' + k)
      if (complete && n > 2) {
        const name = path.basename(k),
          wide = await pngRead(path.join(SRC, 'gallery', 'wide', name))
        assert.deepEqual([wide.w, wide.h], [3360, 1440], name)
        const center = blank(2560, 1440)
        place(center, wide, 0, 0, [400, 0, 2560, 1440])
        assert(center.data.equals(raw.data), 'Zone de jeu décalée dans la vue 21:9 de ' + name)
        for (let i = 3; i < wide.data.length; i += 4)
          if (wide.data[i] !== 255) throw Error('Transparence latérale ' + name)
        panoramas.push(name)
      }
      result.screens.mockups++
    }
  }
  result.checks.push(
    'Inventaire complet, empreintes SHA-256, PNG indexés 8 bits décodés en RGBA',
    'Atlas JSON Hash, limites 2048 px, rectangles disjoints et frames non vides',
    'GLB importés par Three.js, pistes animées, limites de triangles et MOSHI_SPOT'
  )
  for (let cat of allCats) {
    const dir = 'cats/' + cat.id + '/',
      root = dir + cat.id
    dim(root + '.png', 2048)
    const { frames } = get(root + '.json'),
      meta = get(root + '.meta.json')
    assert.deepEqual(meta.origin, [128, 224])
    assert.deepEqual(meta.frameSize, [256, 256])
    assert(meta.hitbox.r > 0 && meta.head.x > 0 && meta.head.y > 0, cat.id)
    assert.equal(
      Object.keys(frames).length,
      anims.reduce((n, a) => n + a.count, 0),
      cat.id
    )
    for (let item of anims) {
      let { id, count, fps, loop } = item,
        anim = meta.animations[id]
      assert.equal(anim.frames.length, count)
      assert.equal(anim.fps, fps)
      assert.equal(anim.loop, loop)
      for (let i = 1; i <= count; i++) {
        let key = id + '_' + nm(i),
          f = frames[key]
        assert.equal(anim.frames[i - 1], key)
        assert.deepEqual(f.sourceSize, { w: 256, h: 256 })
        assert.deepEqual(f.pivot, { x: 0.5, y: 0.875 })
        assert(inside(meta.headTransform[key].position, 256, 256))
        if (!hidden.includes(id)) assert(inside(meta.gunAnchor[key], 256, 256), key)
        else assert(!meta.gunAnchor[key])
      }
    }
    for (let p of portraits) dim(dir + 'portrait_' + p + '.png', 192)
    dim(dir + 'art_full.png', 1024)
    dim(dir + 'art_hissatsu.png', 1600, 900)
    dim(dir + 'name_jp.png', 600, 200)
    dim(dir + 'icon.png', 128)
    if (cam || complete)
      for (let id of ['shock', 'scream', 'laugh', 'cry']) {
        let base = dir + 'reaction_' + id
        need(base + '.png')
        let fs = get(base + '.json').frames
        assert.equal(Object.keys(fs).length, 4)
        for (let { sourceSize } of Object.values(fs)) assert.deepEqual(sourceSize, { w: 384, h: 384 })
      }
    result.actors.push({
      id: cat.id,
      frames: Object.keys(frames).length,
      gunAnchors: Object.keys(meta.gunAnchor).length,
      headTransforms: Object.keys(meta.headTransform).length
    })
  }
  const guns = get('guns/guns.meta.json'),
    gf = get('guns/guns.json').frames,
    gg = get('guns/catalog.json'),
    proj = get('projectiles/projectiles.meta.json')
  assert.equal(Object.keys(gf).length, complete ? 23 : 12)
  for (let [k, d] of Object.entries(gf)) {
    let { grip, muzzle, frameSize } = guns[k],
      { icon, sprite, id } = gg[k],
      mult = k.endsWith('_ultimate') ? 2 : 1,
      w = 256 * mult,
      h = 128 * mult
    dim(icon, 160)
    dim(sprite, w, h)
    need('projectiles/' + id + '.png')
    assert(proj.sources[id])
    assert.deepEqual(frameSize, [w, h])
    assert(inside(grip, w, h) && inside(muzzle, w, h) && muzzle[0] > grip[0], k)
  }
  const v = get('vfx/vfx.animations.json')
  for (let [key, n, w, fps, loop, h, p = 1] of effectList) {
    if (p === 4 && !complete) continue
    let a = v.animations[key]
    assert.equal(a.frames.length, n, key)
    assert.equal(a.fps, fps, key)
    assert.equal(a.loop, !!loop, key)
    for (let id of a.frames) {
      let f = get('vfx/' + v.pages.find((pg) => pg.keys.includes(id)).json).frames[id]
      assert.deepEqual(f.sourceSize, { w, h: h || w }, key)
    }
  }
  assert.deepEqual(
    get('vfx/sfx-text/index.json'),
    Object.fromEntries(typographs.map(([id, text]) => [text, id + '.png']))
  )
  result.checks.push(
    'Ancrages des pattes et des têtes, ligne des pieds y = 224 hors poses aériennes',
    'Guns, projectiles, compte et dimensions des effets'
  )
  for (let arena of arenas.filter((a) => complete || a.phase === 1)) {
    let dir = 'arenas/' + arena.id + '/',
      n = arenas.indexOf(arena),
      t = terrains[n]
    for (let f of ['sky', 'bg_far', 'bg_mid']) dim(dir + f + '.png', 3360, 1440)
    dim(dir + 'terrain.png', 2560, 1080)
    dim(dir + 'terrain_mask.png', 2560, 1080)
    dim(dir + 'thumb.png', 640, 360)
    dim(dir + 'crater_edge.png', 512, 64)
    dim(dir + 'terrain_inner.png', 512)
    need(dir + 'scene.glb')
    dim(dir + 'title_jp.png', 800, 240)
    const scene = get(dir + 'scene.json')
    assert.deepEqual(scene.camera.width, [12.8, 16.8])
    assert.equal(scene.camera.height, 7.2)
    assert.equal(scene.moshi.node, 'MOSHI_SPOT')
    assert.equal(scene.water.repeatX, 512)
    const water = Object.values(get(dir + 'water.json').frames)
    assert.equal(water.length, 4)
    for (let f of water) assert.deepEqual(f.sourceSize, { w: 512, h: 128 })
    const bits = files.filter((k) => k.startsWith(dir + 'debris_') && k.endsWith('.png'))
    assert(bits.length >= 4 && bits.length <= 6)
    for (let key of bits) {
      const { width: w, height: h } = need(key)
      assert(min(w, h) >= 32 && max(w, h) <= 64, key)
    }
    for (let [type, data] of Object.entries(scene.props)) {
      const art = get(dir + 'props_' + type + '.json')
      assert.equal(Object.keys(art.frames).length, 4)
      for (let f of Object.values(art.frames)) assert(inside(data.anchor, f.sourceSize.w, f.sourceSize.h), type)
    }
    let ground = (await pngRead(dir + 'terrain.png')).data,
      mask = (await pngRead(dir + 'terrain_mask.png')).data
    let total = 0,
      minDepth = 1080,
      topSlope = 0
    for (let i = 0; i < ground.length; i += 4) {
      let alpha = ground[i + 3]
      assert(alpha === 0 || alpha === 255, dir)
      assert(mask.readUInt32BE(i) === (alpha ? 0xffffffff : 0), dir + ' masque ' + i)
      total += alpha ? 1 : 0
    }
    let solid = (x, y) => !!mask[(y * 2560 + x) * 4 + 3]
    for (let x = 0; x < 2560; x++) {
      let start = -1
      for (let y = 0; y < 1080; y++) {
        if (solid(x, y)) {
          assert(x > 0 && x < 2559 && y > 0 && y < 1079, dir)
          if (start === -1) start = y
        } else if (start >= 0) {
          minDepth = min(minDepth, y - start)
          start = -1
        }
      }
    }
    assert(minDepth >= 80, dir + ' profondeur ' + minDepth)
    checkTerrain(t)
    for (let { top } of t.sections)
      for (let i = 1; i < top.length; i++)
        topSlope = max(topSlope, Math.abs(top[i][1] - top[i - 1][1]) / (top[i][0] - top[i - 1][0]))
    let { spawns, bento } = get(dir + 'spawns.json')
    assert.equal(spawns.length, 6)
    assert.equal(bento.length, 3)
    for (let [x, y] of spawns.concat(bento))
      assert(solid(x, y) && !solid(x, y - 1), dir + ' coordonnée ' + x + ',' + y)
    result.arenas.push({
      id: arena.id,
      solidPixels: total,
      maskDifferences: 0,
      minimumDepthPx: minDepth,
      maximumSlopeDegrees: Number(((Math.atan(topSlope) * 180) / Math.PI).toFixed(2)),
      spawns: spawns.length,
      bento: bento.length
    })
  }
  result.checks.push(
    'Masques de collision identiques au pixel près, épaisseur, pente, six apparitions et trois caisses'
  )
  for (let id of glyphs) {
    dim('ui/icons/' + id + '.png', 96)
    need('ui/icons/' + id + '.svg')
  }
  assert.equal(files.filter((k) => k.endsWith('.woff2')).length, 4)
  assert.equal(
    files.filter((k) => k.startsWith('fonts/LICENSES/') && read(k).toString().includes('SIL OPEN FONT LICENSE'))
      .length,
    3
  )
  for (let font of ['furie', 'timer']) {
    let text = read('fonts/bitmap/' + font + '-digits.fnt').toString()
    for (let t of font === 'furie' ? '0123456789%+' : '0123456789')
      assert(text.includes('id="' + t.charCodeAt(0) + '"'), font)
  }
  for (let e of inventory) {
    if ((e.phase === 4 && !complete) || (e.phase === 3 && !online) || (e.phase === 2 && !cam)) continue
    let keys = files.filter((p) => p.startsWith('ui/screens/' + e.slug + '/layout') && p.endsWith('.json'))
    assert(keys.length >= (e.id === 11 || e.id === 24 || e.id === 25 ? 5 : 1), 'Écran ' + e.id)
    result.screens.ids.push(e.id)
    for (let key of keys) {
      let ui = get(key),
        image = need(ui.mockup)
      assert.equal(ui.phase, image.phase, key)
      assert.equal(ui.phase, need(key).phase, key)
      assert.equal(ui.screen, e.id, key)
      assert(!layouts.has(ui.mockup))
      layouts.add(ui.mockup)
      let areas = Object.values(ui.actions),
        [w, h] = ui.canvas
      assert.deepEqual([image.width, image.height], [w * ui.pixelRatio, h * ui.pixelRatio])
      assert.deepEqual(ui.safe, [48, 24, w - 96, h - 48])
      for (let [name, [x, y, cw, ch]] of Object.entries(ui.visuals || {})) {
        const [left, top, width, height] = ui.actions[name]
        assert(left <= x && top <= y && left + width >= x + cw && top + height >= y + ch, key + ' ' + name)
        result.screens.enlargedTargets++
      }
      for (const slot of Object.values(ui.slots)) {
        if (slot.file) need(slot.file)
        if (slot.cat) need('cats/' + slot.cat + '/icon.png')
      }
      for (let [idx, ar] of areas.entries()) {
        let [x, y, bw, bh] = ar
        assert(
          x >= 48 && y >= 24 && x + bw <= w - 48 && y + bh <= h - 24 && bw >= 88 && bh >= 88,
          'Zone tactile ' + key
        )
        assert(!areas.slice(idx + 1).some((r) => overlap(r, ar)), 'Cibles superposées ' + key + ' ' + ar)
        const inPixels = min(bw, bh) / 2
        result.screens.minimumTouchAt640x360 = min(result.screens.minimumTouchAt640x360 ?? Infinity, inPixels)
        if (ui.screen === 12) {
          result.screens.hudMinimumTouchAt640x360 = min(
            result.screens.hudMinimumTouchAt640x360 ?? Infinity,
            inPixels
          )
        }
        result.screens.actions++
      }
    }
  }
  assert.equal(layouts.size, result.screens.mockups)
  {
    const stage = get('ui/screens/intro/layout_e_hajime.json')
    assert.deepEqual(stage.layers, ['rays', 'moshi', 'shout', 'jp', 'fight'])
    const layers = stage.layers.map((id) => {
      let {
        rect: [x, y, w, h],
        file
      } = stage.slots[id]
      dim(file, w * 2, h * 2)
      return { input: read(file), left: 400 + x * 2, top: y * 2 }
    })
    const raw = { width: 3360, height: 1440, channels: 4 }
    const merged = await sharp({ create: { ...raw, background: '#00000000' } })
      .composite(layers)
      .raw()
      .toBuffer()
    const final = complete
      ? merged
      : await sharp(merged, { raw }).extract({ top: 0, left: 400, width: 2560, height: 1440 }).raw().toBuffer()
    const expected = complete ? path.join(SRC, 'gallery', 'wide', path.basename(stage.mockup)) : stage.mockup
    assert(final.equals((await pngRead(expected)).data), 'La composition de l’annonce ne reproduit pas sa référence')
    result.screens.hajimeLayers = { layers: layers.length, pixels: final.length / 4, mismatches: 0 }
  }
  if (complete) {
    assert.deepEqual(walk(path.join(SRC, 'gallery', 'wide')).sort(), panoramas.sort())
    result.screens.extended21x9 = panoramas.length
    result.checks.push(
      'Débords 21:9 opaques, 400 pixels source de chaque côté, cadrage central inchangé au pixel près'
    )
  }
  result.checks.push(
    'Polices, icônes SVG et PNG, maquettes aux formats requis, QR vierge de 400 px',
    'Cibles disjointes contenant leur dessin, 44 px CSS minimum à 640 × 360, marges logiques de 48 et 24 px'
  )
  if (cam || complete) {
    let base = 'kawaii-cam/',
      accessories = get(base + 'overlays.json')
    let points = get(base + 'presets.json').reference.landmarks,
      totalAnim = 0
    assert.equal(Object.keys(accessories).length, 22)
    for (let [id, { file, anchor, widthRatio, tintable, landmark, animation }] of Object.entries(accessories)) {
      assert.equal(file, id + '.png')
      dim(base + file, 512)
      assert(inside(anchor, 512, 512))
      assert(typeof tintable === 'boolean' && widthRatio > 0 && widthRatio < 3 && points[landmark], id)
      if (animation) {
        totalAnim++
        assert.equal(animation.frames.length, 4)
        for (let k of animation.frames)
          assert.deepEqual(get(base + animation.json).frames[k].sourceSize, { w: 512, h: 512 })
      }
    }
    assert.equal(totalAnim, 4)
    for (let style of ['burst', 'round', 'jagged', 'tv']) {
      let f = base + (style === 'tv' ? 'frame-tv' : 'bubble-' + style) + '.png'
      dim(f, 768)
      let r = await pngRead(f)
      for (let y = 129; y < 670; y++)
        for (let x = 48; x < 630; x++)
          if (
            style === 'tv'
              ? (x - cap(x, 106, 528)) ** 2 + (y - cap(y, 212, 605)) ** 2 < 40 ** 2
              : (x - 384) ** 2 + (y - 384) ** 2 < 240 ** 2
          )
            assert.equal(r.data[(y * 768 + x) * 4 + 3], 0, 'Zone réservée ' + f)
    }
    result.camera = {
      accessories: Object.keys(accessories).length,
      animated: totalAnim,
      substitutes: 4 * allCats.length
    }
    result.checks.push('Ancres et tailles des accessoires, animations et transparence des fenêtres de réaction')
  }
  if (complete) {
    result.coats = await inspectSkins()
    let dir = 'cats/accessories/',
      wear = get(dir + 'accessories.json')
    assert.equal(Object.keys(wear).length, 8)
    for (let [key, { file, anchor, attach, cats: spec }] of Object.entries(wear)) {
      assert.equal(file, key + '.png')
      dim(dir + file, 128)
      assert(inside(anchor, 128, 128))
      assert.equal(attach, 'head')
      for (let d of cats) {
        let config = spec[d.id]
        assert(config.scale > 0 && Number.isFinite(config.angle) && config.offset.every(Number.isFinite))
      }
    }
    result.accessories = { items: 8, registrations: 64 }
    result.checks.push(
      'Pelages gris et détails complémentaires sur chaque pixel des 40 calques, accessoires ancrés par race'
    )
  }
  result.screens.physicalDeviceTest = false
  result.runtimeBudgetOK = result.phases[1].runtimePngBytes <= 6000000
  assert(result.runtimeBudgetOK, 'PNG de jeu de phase 1 au-delà de 6 Mo')
  json(path.join(SRC, 'reports', report + '.json'), result)
  console.log(
    'Validé',
    result.files,
    'fichiers,',
    result.atlases,
    'atlas,',
    result.frames,
    'frames,',
    result.screens.actions,
    'cibles,',
    result.arenas.length,
    'terrains.',
    result.warnings.length,
    'alertes.'
  )
  if (result.warnings.length) console.log(result.warnings.slice(0, 26))
  return result
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  await verify({
    complete: process.argv.includes('--full'),
    cam: process.argv.includes('--full') || process.argv.includes('--cam'),
    online: process.argv.includes('--full') || process.argv.includes('--online'),
    report: process.argv.includes('--full')
      ? 'verification'
      : process.argv.includes('--online')
        ? 'phase-3'
        : process.argv.includes('--cam')
          ? 'phase-2'
          : 'prototype'
  })
