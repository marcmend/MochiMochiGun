import { AnimationMixer, OrthographicCamera, WebGLRenderer, SRGBColorSpace, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  D,
  $,
  $$,
  img,
  link,
  select,
  check,
  tabs,
  title,
  mapOpts,
  metadata,
  tx,
  change,
  choose,
  by,
  flash,
  dispose,
  alive,
  ticker,
  script,
  images,
  tmp,
  nth,
  seq,
  canvasText,
  playToggle,
  clock,
  stage
} from './common.mjs'
const modes = [
  ['3d', '3D'],
  ['2d', '2D'],
  ['solo', 'Moshi']
]
const ids = [
  'idle',
  'watch',
  'laugh',
  'sleep',
  'punch',
  'angry',
  'eat',
  'ears_unfold',
  'paw_down',
  'announce',
  'stamp'
]
const motions = mapOpts(ids, [
  'Au repos',
  'Regarde',
  'Rit',
  'Dort',
  'Coup de patte',
  'Vexé',
  'Mange',
  'Oreilles dressées',
  'Patte posée',
  'Annonce',
  'Tamponne'
])
const bossFile = 'moshi/3d/moshi.glb',
  idle = 'moshi/2d/moshi_idle_ui'
const opt = {
  arena: 0,
  width: 1680,
  mode: '3d',
  clip: 'idle',
  map: 'none',
  spawns: false,
  paused: false,
  azimuth: 0
}
const deserialize = async (path) => {
  let buffer = Uint8Array.from(atob(window.MODELS[path]), (c) => c.charCodeAt(0)).buffer
  return new GLTFLoader().parseAsync(buffer, '')
}
function release(m) {
  if (!m) return
  m.scene.traverse((n) => {
    if (!n.isMesh) return
    n.geometry.dispose()
    n.material.dispose()
    if (n.skeleton) n.skeleton.dispose()
  })
}
let activeRenderer
function renderer() {
  if (!activeRenderer) {
    const c = tmp(1680, 720)
    if (!c.getContext('webgl2', { alpha: true, antialias: true })) throw Error('WebGL 2 non disponible')
    activeRenderer = new WebGLRenderer({ canvas: c, alpha: true, antialias: true })
    activeRenderer.setClearColor(0, 0)
    activeRenderer.outputColorSpace = SRGBColorSpace
  }
  return activeRenderer
}
async function composeGL(zone, dir) {
  await script('models.js')
  const view = renderer(),
    [scene, boss] = await Promise.all([deserialize(dir + 'scene.glb'), deserialize(bossFile)])
  const orth = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100),
    spot = scene.scene.getObjectByName(zone.config.moshi.node)
  spot.add(boss.scene)
  boss.scene.scale.setScalar(zone.config.moshi.scale)
  const a = new AnimationMixer(scene.scene),
    b = new AnimationMixer(boss.scene)
  a.clipAction(scene.animations[0]).play()
  let act, cached
  function pose(k) {
    if (act) act.stop()
    act = b.clipAction(boss.animations.find((t) => t.name === k))
    act.reset().play()
  }
  pose(opt.clip)
  return {
    pose,
    close() {
      a.stopAllAction()
      b.stopAllAction()
      release(scene)
    },
    render(c, dt) {
      const solo = opt.mode === 'solo',
        w = c.canvas.width,
        h = c.canvas.height
      const cfg = zone.config.camera
      if (cached !== solo + ' ' + w) {
        const y = solo ? zone.config.moshi.scale * 1.57 : cfg.height / 2
        orth.left = (-y * w) / h
        orth.right = -orth.left
        orth.top = y
        orth.bottom = -y
        orth.updateProjectionMatrix()
        view.setSize(w, h, false)
        scene.scene.traverse((o) => {
          if (o.isMesh) {
            let q = o
            while (q && q !== boss.scene) q = q.parent
            o.visible = !solo || !!q
          }
        })
        cached = solo + ' ' + w
      }
      if (solo) {
        const p = spot.getWorldPosition(new Vector3()).add(new Vector3(0, 1.31 * zone.config.moshi.scale, 0))
        let theta = (opt.azimuth * Math.PI) / 180
        orth.position.set(p.x + 12 * Math.sin(theta), p.y + 0.71, p.z + 12 * Math.cos(theta))
        orth.lookAt(p)
      } else {
        orth.position.set(...cfg.position)
        orth.lookAt(...cfg.target)
      }
      a.update(dt)
      b.update(dt)
      view.render(scene.scene, orth)
      c.drawImage(view.domElement, 0, 0)
    }
  }
}
function marker(c, x, y, v, bento = false) {
  c.save()
  c.translate(x, y)
  c.fillStyle = bento ? '#F2C14E' : '#E63A2E'
  c.strokeStyle = '#1B1B2F'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(-11, -17)
  c.lineTo(11, -17)
  c.closePath()
  c.fill()
  c.stroke()
  c.beginPath()
  if (bento) c.rect(-23, -58, 46, 42)
  else c.arc(0, -37, 23, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  canvasText(c, v, 0, -36, 22, bento ? '#1B1B2F' : '#FFFFFF')
  c.restore()
}
export function arenas() {
  const here = alive()
  let current = 0,
    model,
    bank,
    dir,
    area,
    prev = 0
  const timer = clock(opt)
  const cards = D.arenas
    .map(
      (a, i) =>
        `<button class="mini" data-id="${i}">${img('arenas/' + a.id + '/thumb.png')}<b>${a.name}</b></button>`
    )
    .join('')
  stage.innerHTML =
    title('Arènes', '4 décors', tabs('mode', modes, opt.mode)) +
    `<div class="areas" id="areas">${cards}</div>
 <div class="arena-layout"><div class="frame"><div class="canvas-wrap checker scene"><canvas id="scene" width="1680" height="720" aria-label="Décor et terrain"></canvas></div>
 <div class="bar"><strong id="stage-name"></strong><span id="measure"></span><button class="btn" id="play"></button></div></div>
 <aside class="side" id="arena-panel">
 ${select(
   'ratio',
   'Cadrage',
   [
     [1680, '21:9 · 1680 × 720'],
     [1280, '16:9 · 1280 × 720']
   ],
   opt.width
 )}
 ${select('pose', 'Animation de Moshi', motions, opt.clip)}
 <label id="turner" class="field" hidden>Rotation<input type="range" min="-160" max="160" value="${opt.azimuth}" id="azimuth"></label>
 <div class="stack" id="world">
 ${select(
   'land',
   'Premier plan',
   [
     ['none', 'Décor seul'],
     ['paint', 'Terrain peint'],
     ['mask', 'Masque de collision']
   ],
   opt.map
 )}
 ${check('markers', 'Départs et bentos', opt.spawns)}
 </div>
 <p class="muted small" id="note">Chargement…</p>
 <div class="choices" id="files"></div>
 </aside></div>`
  const canvas = $('#scene'),
    c = canvas.getContext('2d')
  playToggle('play', opt)
  const update = () => {
    canvas.width = opt.width
    const solo = opt.mode === 'solo',
      is2 = opt.mode === '2d'
    const f = solo ? bossFile : dir + 'scene.glb'
    tx($('#stage-name'), solo ? 'Moshi' : area.name)
    tx(
      $('#measure'),
      is2
        ? '3 calques · 3360 × 1440'
        : metadata(f).triangles.toLocaleString('fr-FR') +
            ' triangles · ' +
            (solo ? 11 : 1) +
            ' animation' +
            (solo ? 's' : '')
    )
    $('#turner').hidden = !solo
    $('#world').hidden = solo
    $('#pose').disabled = is2
    $('#land').value = opt.map
    $('#markers').checked = opt.spawns
    $('#files').innerHTML = solo
      ? link(f, 'moshi.glb', 'btn gold', true)
      : link(dir + 'scene.glb', 'Scène GLB', 'btn small', true) + link(dir + 'spawns.json', 'Points JSON')
    tx(
      $('#note'),
      solo
        ? 'Modèle riggé. Fais pivoter le chat pour examiner la pose.'
        : opt.spawns
          ? 'En rouge, les six joueurs. Les trois caisses bento sont repérées en jaune.'
          : is2
            ? 'Fond de repli avec la version animée de Moshi.'
            : 'Le modèle de Moshi est attaché à l’emplacement MOSHI_SPOT.'
    )
    for (let b of $$('#mode button')) {
      const yes = b.dataset.k === opt.mode
      b.classList.toggle('on', yes)
      b.setAttribute('aria-pressed', String(yes))
    }
  }
  let failed = false
  async function addGL(token) {
    if (failed || model || opt.mode === '2d') return
    try {
      const next = await composeGL(area, dir)
      if (!here() || token !== current) {
        next.close()
        return
      }
      model = next
    } catch (e) {
      if (!here() || token !== current) return
      failed = true
      opt.mode = '2d'
      for (let b of $$('#mode button')) b.disabled = b.dataset.k !== '2d'
      flash('Le moteur 3D de ce navigateur est indisponible. Décor 2D activé.')
      console.info('Repli 2D', e.message)
    }
    update()
  }
  async function pick(i) {
    if (model) model.close()
    model = bank = null
    opt.arena = i
    area = D.arenas[i]
    dir = 'arenas/' + area.id + '/'
    const token = ++current
    for (let b of $$('#areas button')) {
      const on = Number(b.dataset.id) === i
      b.classList.toggle('on', on)
      b.setAttribute('aria-pressed', String(on))
    }
    update()
    const load = images(
      ['sky', 'bg_far', 'bg_mid', 'terrain', 'terrain_mask', 'water']
        .map((p) => dir + p + '.png')
        .concat(idle + '.png')
    )
    addGL(token)
    const data = await load
    if (!here() || token !== current) return
    bank = data
    prev = timer.get()
  }
  function paint() {
    if (!bank) return
    const time = timer.get(),
      w = canvas.width,
      dx = (w - 1680) / 2,
      offset = (w - 1280) / 2
    c.clearRect(0, 0, w, 720)
    const scene = opt.mode !== '2d' && model
    if (opt.mode !== 'solo') {
      for (let name of scene ? ['sky', 'bg_far'] : ['sky', 'bg_far', 'bg_mid'])
        c.drawImage(bank[dir + name + '.png'], dx, 0, 1680, 720)
      if (!scene) {
        const k = area.config.moshi.scale * 0.678,
          frame = nth(time, D.sets[idle].animations.idle)
        seq(c, bank, idle, frame, w / 2 - 256 * k, area.id === 'moshi-salon' ? 33 : 77, k)
      }
    }
    if (scene) model.render(c, Math.min(0.11, Math.max(0, time - prev)))
    if (opt.mode !== 'solo' && opt.map !== 'none') {
      let mask = opt.map === 'mask'
      if (mask) {
        c.fillStyle = '#0F1328D8'
        c.fillRect(0, 0, w, 720)
      }
      c.drawImage(bank[dir + (mask ? 'terrain_mask' : 'terrain') + '.png'], offset, 180, 1280, 540)
      if (!mask) {
        let id = dir + 'water'
        for (let i = 0; i < Math.ceil(w / 256); i++)
          seq(c, bank, id, nth(time, D.sets[id].animations.water), i * 256, 688, 0.5)
      }
      if (opt.spawns) {
        for (let k of ['spawns', 'bento'])
          area.starts[k].forEach(([x, y], j) => marker(c, offset + x * 0.5, 180 + y * 0.5, j + 1, k === 'bento'))
      }
    }
    prev = time
  }
  choose('mode', (v) => {
    opt.mode = v
    update()
    addGL(current)
  })
  change('ratio', (v) => {
    opt.width = Number(v)
    update()
  })
  change('pose', (v) => {
    opt.clip = v
    model?.pose(v)
  })
  change('land', (v) => {
    opt.map = v
    if (v === 'none') opt.spawns = false
    update()
  })
  change('markers', (v) => {
    opt.spawns = v
    if (v && opt.map === 'none') opt.map = 'paint'
    update()
  })
  $('#azimuth').oninput = (e) => {
    opt.azimuth = Number(e.target.value)
  }
  by($('#areas'), 'button', (b) => pick(Number(b.dataset.id)))
  dispose(() => {
    if (model) model.close()
  })
  pick(opt.arena)
  ticker(paint, 30)
}
