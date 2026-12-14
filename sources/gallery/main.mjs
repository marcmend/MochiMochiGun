import { D, $, $$, clear, flash } from './common.mjs'
import { characters } from './fighters.mjs'
import { screens } from './screens.mjs'
import { arenas } from './arenas.mjs'
import { effects } from './effects.mjs'
import { cam } from './cam.mjs'
import { sounds, files } from './library.mjs'

const nav = {
  chats: ['Chats', characters],
  arenes: ['Arènes', arenas],
  maquettes: ['Maquettes', screens],
  effets: ['Effets', effects],
  cam: ['Kawaii Cam', cam],
  sons: ['Audio', sounds],
  fichiers: ['Fichiers', files]
}
$('#nav').innerHTML = Object.entries(nav)
  .map(([id, [label]]) => `<a href="#${id}">${label}</a>`)
  .join('')
$('#counts').textContent = 'Moshi Moshi Gun · ' + D.files.length.toLocaleString('fr-FR') + ' fichiers · 4 phases'
function draw() {
  clear()
  const page = location.hash.slice(1).split('/')[0]
  const active = Object.hasOwn(nav, page) ? page : 'chats'
  for (let el of $$('#nav a')) {
    if (el.hash === '#' + active) {
      el.setAttribute('aria-current', 'page')
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    } else el.removeAttribute('aria-current')
  }
  document.title = nav[active][0] + ' · Atelier de Moshi'
  $('#flash').hidden = true
  nav[active][1]()
  window.scrollTo(0, 0)
}
window.addEventListener('error', (e) => flash(e.message))
window.addEventListener('unhandledrejection', (e) => flash(e.reason?.message || String(e.reason)))
window.addEventListener('hashchange', draw)
draw()
