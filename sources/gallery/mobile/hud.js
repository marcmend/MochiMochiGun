'use strict'
const $ = (id) => document.getElementById(id)
const labels = {
  move: 'Déplacer',
  aim: 'Viser',
  melee: 'Mêlée',
  joystick: 'Joystick',
  jump: 'Saut',
  pause: 'Pause',
  'camera-on': 'Caméra',
  'camera-off': 'Caméra',
  weapons: 'Arme',
  hissatsu: 'Hissatsu',
  'aim-handle': 'Visée'
}
let sample = null,
  mode = 'menu',
  scale = 1,
  touched = new Set(),
  timer,
  height,
  width
const screenSize = () => Math.round(width) + ' × ' + Math.round(height) + ' px'
const size = (n) => Math.floor(n * scale * 10) / 10
function refresh() {
  const inset = getComputedStyle($('probe'))
  const side = Math.max(parseFloat(inset.paddingLeft), parseFloat(inset.paddingRight))
  const bar = Math.max(parseFloat(inset.paddingTop), parseFloat(inset.paddingBottom))
  width = document.documentElement.clientWidth
  height = document.documentElement.clientHeight
  scale = Math.min(width / 1280, height / 720, (width - 2 * side) / 1184, (height - 2 * bar) / 672)
  $('scene').style.width = 1680 * scale + 'px'
  $('scene').style.height = 720 * scale + 'px'
  $('screen').textContent = screenSize()
  $('full').textContent = document.fullscreenElement ? 'Réduire' : 'Plein écran'
  if (sample && mode === 'summary') summary()
}
function toast(message) {
  clearTimeout(timer)
  $('status').textContent = message
  $('status').classList.add('on')
  timer = setTimeout(() => $('status').classList.remove('on'), 1130)
}
function board(next) {
  mode = next
  $('board').hidden = next === 'test'
  $('stage').hidden = next !== 'test'
  $('welcome').hidden = next !== 'menu'
  $('summary').hidden = next !== 'summary'
  $('board').scrollTop = 0
  if (next === 'summary') summary()
  if (next !== 'test') $('status').classList.remove('on')
}
function summary() {
  let min = Infinity
  $('score').textContent = touched.size + ' sur ' + Object.keys(sample.actions).length + ' testées'
  $('table').replaceChildren()
  for (const [key, [x, y, w, h]] of Object.entries(sample.actions)) {
    const item = document.createElement('div')
    const done = touched.has(key)
    item.className = 'cell' + (done ? ' pass' : '')
    const label = document.createElement('b'),
      dims = document.createElement('small')
    label.textContent = labels[key]
    dims.textContent = size(w) + ' × ' + size(h) + ' px'
    const state = document.createElement('small')
    state.textContent = done ? 'Touchée' : 'À tester'
    item.append(label, dims, state)
    $('table').append(item)
    min = Math.min(min, size(w), size(h))
  }
  $('size-note').textContent =
    'Pixels CSS au cadrage actuel. ' +
    (min < 44
      ? 'Une cible mesure moins de 44 px. Essaie le plein écran ou agrandis les cibles dans le jeu.'
      : 'Toutes les cibles mesurent au moins 44 px de côté.') +
    ' Le bilan reste dans cet onglet.'
}
function openSample(s) {
  sample = s
  touched.clear()
  $('image').src = s.src
  $('controls').replaceChildren()
  $('controls').classList.toggle('hints', $('hints').checked)
  for (const [key, [x, y, w, h]] of Object.entries(s.actions)) {
    const el = document.createElement('button')
    el.type = 'button'
    el.className = 'hot'
    el.setAttribute('aria-label', labels[key])
    el.style.left = ((x + 200) / 1680) * 100 + '%'
    el.style.top = (y / 720) * 100 + '%'
    el.style.width = (w / 1680) * 100 + '%'
    el.style.height = (h / 720) * 100 + '%'
    el.onclick = () => {
      touched.add(key)
      el.classList.add('pass')
      const n = Object.keys(s.actions).length
      $('review').textContent = 'Bilan · ' + touched.size + '/' + n
      toast(
        labels[key] +
          ' · ' +
          (n === touched.size ? 'Toutes les cibles sont testées' : size(w) + ' × ' + size(h) + ' px')
      )
    }
    $('controls').append(el)
  }
  $('review').textContent = 'Bilan · 0/' + Object.keys(s.actions).length
  board('test')
  refresh()
}
for (const img of document.querySelectorAll('[data-logo]')) img.src = payload.logo
for (const s of payload.views) {
  const b = document.createElement('button'),
    img = document.createElement('img'),
    label = document.createElement('b')
  b.className = 'card'
  img.alt = ''
  img.src = s.src
  label.textContent = s.title
  b.append(img, label)
  b.onclick = () => openSample(s)
  $('list').append(b)
}
$('review').onclick = () => board('summary')
$('resume').onclick = () => board('test')
$('retry').onclick = () => openSample(sample)
$('back').onclick = () => board('menu')
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('full').hidden = true
  }
  refresh()
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') board(mode === 'test' ? 'summary' : 'menu')
})
addEventListener('resize', refresh)
document.addEventListener('fullscreenchange', refresh)
window.visualViewport?.addEventListener('resize', refresh)
refresh()
