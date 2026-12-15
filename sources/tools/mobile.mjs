import { read, get, write, SRC } from '../art/core.mjs'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const local = (f) => read(path.join(SRC, 'gallery/mobile', f)).toString()
const styles = read('fonts/fonts.css')
  .toString()
  .split('\n')
  .filter((l) => l.includes('dela-gothic') || l.includes('rounded-1c-bold'))
  .join('\n')
const fonts = styles.replace(
  /url\("\.\/(.*?\.woff2)"\)/g,
  (_, k) => 'url("data:font/woff2;base64,' + read('fonts/' + k).toString('base64') + '")'
)
const src = (k) => 'data:image/png;base64,' + read(k).toString('base64')
const versions = [
  ['', 'Viser'],
  ['_move', 'Déplacer'],
  ['_melee', 'Mêlée'],
  ['_four', '4 joueurs'],
  ['_full', '6 joueurs'],
  ['_impact', 'Impact']
]
const views = versions.map(([key, title]) => {
  const { mockup, actions } = get('ui/screens/hud/layout' + key + '.json')
  const name = path.join(SRC, 'gallery/wide', path.basename(mockup))
  for (let [x, y, w, h] of Object.values(actions)) {
    assert(Math.min(w, h) >= 88 && x >= 48 && y >= 24 && x + w <= 1232 && y + h <= 696)
  }
  return { title, actions, src: src(name) }
})
const payload = 'const payload=' + JSON.stringify({ logo: src('moshi/2d/moshi_chibi.png'), views }) + ';'
const body = local('hud.js')
const html = local('hud.html')
  .replace('/*STYLE*/', () => fonts + '\n' + local('hud.css'))
  .replace('/*SCRIPT*/', () => body)
  .replace('/*ASSETS*/', () => payload)
new vm.Script(payload + '\n' + body)
assert(!html.includes('http:') && !html.includes('https:'))
const dest = path.join(SRC, 'livraisons', 'test-hud.html')
write(dest, html)
console.log(dest, fs.statSync(dest).size, 'octets')
