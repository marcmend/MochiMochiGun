'use strict'
// Planche manipulable, sans simulation de dégâts. Les temps proviennent des atlas.
const $ = (id) => document.getElementById(id)
const root = $('lab'),
  canvas = $('canvas'),
  pen = canvas.getContext('2d')
const items = [],
  poses = [],
  images = {},
  s = kit.sprites
const state = {
  index: 0,
  x: 556,
  face: 1,
  walk: 0,
  dx: 0,
  dy: 0,
  cx: 205,
  cy: 545,
  angle: -0.38,
  clock: 0,
  mode: 'move',
  action: null,
  still: null,
  miss: false,
  slow: false
}
let activePointer = null,
  aimPointer = null,
  prev = 0,
  dirty = true,
  lastKey = '',
  side = 0
const actor = () => kit.actors[state.index]
const pt = (e) => {
  const b = root.getBoundingClientRect()
  return [((e.clientX - b.left) / b.width) * 1280, ((e.clientY - b.top) / b.height) * 720]
}
const clamp = (v, l, h) => Math.max(l, Math.min(v, h))
const pressed = (el, on) => el.setAttribute('aria-pressed', String(on))
function fit() {
  let el = getComputedStyle($('probe'))
  let horizontal = Math.max(parseFloat(el.paddingLeft), parseFloat(el.paddingRight)),
    vertical = Math.max(parseFloat(el.paddingTop), parseFloat(el.paddingBottom))
  const w = document.documentElement.clientWidth,
    h = document.documentElement.clientHeight
  $('upright').hidden = w >= h
  const scale = Math.min(w / 1280, h / 720, (w - 2 * horizontal) / 1184, (h - 2 * vertical) / 672)
  side = clamp(Math.min((w / scale - 1280) / 2, (w / 2 - horizontal) / scale - 592), 0, 200)
  root.style.setProperty('--scale', scale)
  root.style.setProperty('--side', side + 'px')
  stop()
}
function frame(ctx, texture, rect, x, y, k = 1, face = 1) {
  const [sx, sy, w, h, dx, dy] = rect
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k * face, k)
  ctx.drawImage(images[texture], sx, sy, w, h, dx, dy, w, h)
  ctx.restore()
}
const chosen = (ctrl, mode = 'normal') => {
  let name = { move: 'btn-move', aim: 'btn-aim', jump: 'jump', strike: 'btn-melee-' + actor().id }[ctrl]
  if (ctrl === 'strike' && state.action === 'melee') mode = 'disabled'
  $(ctrl).firstElementChild.src = s[name + '_' + mode]
}
const caption = (t) => {
  if ($('caption').textContent !== t) $('caption').textContent = t
}
function rest() {
  state.still = null
  state.action = null
  state.clock = 0
  chosen('strike')
  dirty = true
}
function showPose(i) {
  rest()
  state.still = i
  state.mode = 'move'
  state.x = state.face > 0 ? 556 : 720
  modeView()
}
function gesture(kind) {
  if (state.mode !== 'move') return
  if (state.action === kind) return
  rest()
  state.action = kind
  if (kind === 'melee') {
    state.x = clamp(state.x, state.face < 0 ? 398 : 317, state.face < 0 ? 990 : 778)
    chosen('strike')
  }
}
function selectCat(i, replay = true) {
  state.index = i
  state.mode = 'move'
  state.x = 556
  state.face = 1
  const a = actor()
  for (let n = 0; n < items.length; n++) pressed(items[n], n === i)
  $('jp').textContent = a.jp
  $('fr').textContent = a.name
  $('strike').setAttribute('aria-label', 'Rejouer ' + a.name)
  a.clips.melee.frames.forEach((f, j) => {
    const ctx = poses[j].firstElementChild.getContext('2d')
    ctx.clearRect(0, 0, 176, 176)
    frame(ctx, a.id, a.hash[f], 0, 1, 176 / 256)
  })
  rest()
  modeView()
  if (replay) gesture('melee')
}
function modeView() {
  const moving = state.mode === 'move'
  $('walk-controls').hidden = !moving
  $('aim-controls').hidden = moving
  $('jp').textContent = moving ? actor().jp : '狙う'
  $('fr').textContent = moving ? actor().name : 'Viser'
  dirty = true
}
function moveKnob(x, y) {
  let r = Math.hypot(x, y)
  if (r > kit.hud.joystick.radius) {
    const k = kit.hud.joystick.radius / r
    x *= k
    y *= k
  }
  state.dx = x
  state.dy = y
  $('knob').style.transform = 'translate(' + x + 'px,' + y + 'px)'
  const held = activePointer !== null || r > 0
  $('pad').classList.toggle('drag', held)
  const knob = held ? 'pressed' : 'normal'
  if ($('knob').dataset.state !== knob) {
    $('knob').dataset.state = knob
    $('knob').src = s['joystick-knob_' + knob]
  }
  state.walk = Math.abs(x) < kit.hud.joystick.deadZoneX ? 0 : Math.sign(x)
  $('pad').setAttribute('aria-valuenow', String(state.walk))
  if (state.walk && state.still !== null) rest()
  dirty = true
}
function centerJoy(x, y) {
  state.cx = x
  state.cy = y
  $('pad').style.left = x - 110 + 'px'
  $('pad').style.top = y - 110 + 'px'
}
function stop() {
  activePointer = null
  aimPointer = null
  moveKnob(0, 0)
  centerJoy(205 - side, 545)
}
function switchMode(mode) {
  stop()
  rest()
  state.mode = mode
  state.angle = -0.38
  modeView()
}
function point(x, y) {
  let dx = x - state.x
  state.face = dx < 0 ? -1 : 1
  state.angle = clamp(Math.atan2(y - 442, Math.abs(dx)), -1.15, 0.42)
  dirty = true
}
function setup() {
  for (let [i, d] of kit.actors.entries()) {
    const el = document.createElement('button'),
      pic = new Image()
    pic.src = s['icon-' + d.id]
    pic.alt = ''
    el.className = 'pick'
    el.style.setProperty('--active', d.color)
    el.append(pic, document.createTextNode(d.nameFr))
    el.setAttribute('aria-label', d.nameFr + ' · ' + d.name)
    el.onclick = () => selectCat(i)
    $('roster').append(el)
    items.push(el)
  }
  for (let i = 0; i < 6; i++) {
    const el = document.createElement('button'),
      pic = document.createElement('canvas'),
      num = document.createElement('b')
    el.className = 'pose'
    el.dataset.contact = String(i === 2)
    el.setAttribute('aria-label', 'Pose ' + (i + 1) + (i === 2 ? ', contact' : ''))
    num.textContent = i + 1
    pic.width = pic.height = 176
    el.append(pic, num)
    el.onclick = () => {
      if (state.still === i) rest()
      else showPose(i)
    }
    $('cells').append(el)
    poses.push(el)
  }
  $('brand').src = s.brand
  $('disc').src = s['joystick-base']
  selectCat(0, false)
  stop()
  for (let ctl of ['move', 'aim', 'strike', 'jump']) {
    let el = $(ctl)
    chosen(ctl)
    el.onpointerdown = () => chosen(ctl, 'pressed')
    el.onpointercancel = el.onpointerleave = el.onpointerup = () => chosen(ctl)
    el.onclick = () => {
      if (ctl === 'aim' || ctl === 'move') switchMode(ctl)
      else gesture(ctl === 'strike' ? 'melee' : 'jump')
    }
  }
  for (let k of ['slow', 'miss']) {
    $(k).onclick = () => {
      state[k] = !state[k]
      pressed($(k), state[k])
      if (state.mode === 'aim') switchMode('move')
      dirty = true
    }
  }
  root.onpointerdown = (e) => {
    if (e.target.closest('button')) return
    let [x, y] = pt(e)
    if (state.mode === 'aim') {
      aimPointer = e.pointerId
      root.setPointerCapture(aimPointer)
      point(x, y)
    } else if (
      activePointer === null &&
      x < 1280 * kit.hud.joystick.xMaxRatio &&
      y > 720 * kit.hud.joystick.yMinRatio
    ) {
      activePointer = e.pointerId
      root.setPointerCapture(e.pointerId)
      if (Math.hypot(x - state.cx, y - state.cy) > 110) centerJoy(clamp(x, 118 - side, 500), clamp(y, 204, 590))
      moveKnob(x - state.cx, y - state.cy)
    }
  }
  root.onpointermove = (e) => {
    let [x, y] = pt(e)
    if (e.pointerId === activePointer) moveKnob(x - state.cx, y - state.cy)
    if (e.pointerId === aimPointer) point(x, y)
  }
  root.onpointerup =
    root.onpointercancel =
    root.onlostpointercapture =
      (e) => {
        if (e.pointerId === activePointer || e.pointerId === aimPointer) stop()
      }
  window.onblur = stop
  window.onresize = fit
  window.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code === 'Escape') rest()
    if (e.code === 'KeyV') switchMode(state.mode === 'aim' ? 'move' : 'aim')
    if (state.mode !== 'move') return
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      moveKnob(e.code === 'ArrowLeft' ? -64 : 64, 0)
    }
    if (e.code === 'ArrowUp') {
      e.preventDefault()
      if (!e.repeat) gesture('jump')
    }
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      if (!e.repeat) gesture('melee')
    }
    if (/^[1-8]$/.test(e.key) && !e.repeat) selectCat(Number(e.key) - 1)
  }
  window.onkeyup = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.code)) stop()
  }
}

function render(time) {
  let dt = Math.min(0.09, (time - prev) / 1000)
  prev = time
  let { walk, slow, mode, still } = state
  const a = actor(),
    melee = a.clips.melee
  dt *= slow ? 0.35 : 1
  const hitTime = (a.impact - 1) / melee.fps
  const fxId = 'melee-' + (state.miss ? 'whiff' : a.id),
    effect = kit.effects[fxId]
  if (state.still === null) state.clock += dt
  if (walk && !state.action) {
    state.face = walk
    state.x = clamp(state.x + dt * walk * 231, 310, 978)
    dirty = true
  }
  if (state.action === 'melee' && state.clock > Math.max(0.61, hitTime + effect.frames.length / effect.fps)) rest()
  if (state.action === 'jump' && state.clock > 0.75) rest()
  const t = still === null ? state.clock : still / melee.fps
  const strike = state.action === 'melee' || state.still !== null,
    jump = state.action === 'jump'
  const active = strike && t < melee.frames.length / melee.fps,
    shoot = mode === 'aim'
  let anim = shoot
    ? 'aim'
    : active
      ? 'melee'
      : jump
        ? t < 0.14
          ? 'jump-start'
          : t <= 0.56
            ? 'jump-air'
            : 'jump-land'
        : state.action
          ? 'idle'
          : walk
            ? 'walk'
            : 'idle'
  const dtClip = anim === 'jump-air' ? t - 0.14 : anim === 'jump-land' ? t - 0.56 : t
  const clip = a.clips[anim]
  const pick = Math.floor(dtClip * clip.fps + 1e-6)
  let index = clip.loop ? pick % clip.frames.length : Math.min(pick, clip.frames.length - 1)
  const fxN = Math.floor((t - hitTime) * effect.fps + 1e-6)
  let key = clip.frames[index]
  const ident = [a.id, key, state.face, state.miss, strike ? fxN : -1, mode, a.name].join('/')
  if (!dirty && !jump && !active && ident === lastKey) {
    requestAnimationFrame(render)
    return
  }
  lastKey = ident
  dirty = false
  pen.drawImage(images.scene, -200, 0, 1680, 720)
  let lift = anim === 'jump-air' ? 100 * Math.sin((Math.PI * (t - 0.14)) / 0.42) : 0
  let push = active ? 38 * Math.sin((t * melee.fps * Math.PI) / melee.frames.length) : 0
  let x = state.x + push * state.face,
    y = 511 - lift
  const k = 1.21,
    dir = state.face,
    rec = a.hash[key]
  pen.fillStyle = '#42263A80'
  pen.beginPath()
  pen.ellipse(state.x, 513, 81 - lift * 0.27, 10 - lift * 0.04, 0, 0, Math.PI * 2)
  pen.fill()
  const ox = x - dir * a.origin[0] * k,
    oy = y - a.origin[1] * k
  frame(pen, a.id, rec, ox, oy, k, dir)
  if (!active) {
    pen.save()
    const prop = a.prop
    pen.translate(ox + rec[6] * k * dir, oy + rec[7] * k)
    pen.scale(dir, 1)
    pen.rotate(shoot ? state.angle : -0.16)
    let m = prop.displayScale * 2 * k
    pen.scale(m, m)
    pen.translate(-prop.grip[0], -prop.grip[1])
    pen.drawImage(images['prop-' + a.id], 0, 0)
    if (shoot) {
      pen.translate(...prop.muzzle)
      for (let q = 1; q <= 7; q++) {
        pen.beginPath()
        pen.arc(q * 72, 3.8 * q * q, 16 - q * 0.9, 0, Math.PI * 2)
        pen.fillStyle = '#FFFAEC'
        pen.fill()
        pen.lineWidth = 5
        pen.strokeStyle = '#1B1B2F'
        pen.stroke()
      }
    }
    pen.restore()
  }
  if (strike && fxN >= 0 && fxN < effect.frames.length) {
    // Le lettrage de Kuma reste à l'endroit même si le chat regarde vers la gauche.
    const facing = a.id === 'british-shorthair' && !state.miss ? 1 : dir
    const fxKey = effect.frames[fxN]
    const m = 1.1
    frame(pen, 'fx', kit.effectsHash[fxKey], state.x + dir * 173 - 128 * m * facing, 411 - 128 * m, m, facing)
  }
  if (anim === 'jump-air') $('heading').style.opacity = '0'
  else $('heading').style.opacity = '1'
  const label = active
    ? (index < 2 ? 'Anticipation' : index < 4 ? (state.miss ? 'Coup à vide' : 'Impact') : 'Retour') +
      ' · ' +
      (index + 1) +
      '/6'
    : jump
      ? 'Saut'
      : walk
        ? 'Marche'
        : 'Touche une pose pour la figer'
  caption(label)
  for (let i = 0; i < 6; i++) pressed(poses[i], active && i === index)
  root.dataset.frame = key
  root.dataset.mode = state.mode
  root.dataset.fx = strike && fxN >= 0 && fxN < effect.frames.length ? fxId : ''
  requestAnimationFrame(render)
}
async function start() {
  await Promise.all(
    Object.entries(s).map(async ([key, image]) => {
      const pic = new Image()
      pic.src = image
      await pic.decode()
      images[key] = pic
    })
  )
  await document.fonts.ready
  pen.setTransform(2, 0, 0, 2, 400, 0)
  setup()
  fit()
  $('loading').hidden = true
  requestAnimationFrame(render)
}
start().catch((e) => {
  console.error(e)
  $('loading').textContent = 'Impossible de charger la planche.'
})
