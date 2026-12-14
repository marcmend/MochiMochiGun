import fs from 'node:fs'
import path from 'node:path'
import { get, read, write, json, SRC } from '../art/core.mjs'
import { walk, sha } from './manifest.mjs'
const source = (k) => fs.readFileSync(path.join(SRC, k)),
  text = (k) => source(k).toString('utf8')
const doc = get('manifest.json'),
  files = Object.fromEntries(
    doc.assets.map(({ path: k, sha256 }) => {
      let b = read(k)
      if (sha(b) !== sha256) throw Error('Régénérer le manifeste pour ' + k)
      return [k, b.toString('base64')]
    })
  )
files['manifest.json'] = read('manifest.json').toString('base64')
for (let dir of ['heads', 'wide']) {
  for (let f of walk(path.join(SRC, 'gallery', dir)))
    files['@' + dir + '/' + f] = source('gallery/' + dir + '/' + f).toString('base64')
}
for (let f of ['INTEGRATION.md', 'reports/verification.json', 'gallery/LICENSE-three.txt'])
  files['$' + f] = source(f).toString('base64')
const colors = Object.keys(files).filter(
  (k) =>
    k.endsWith('fur_calico.png') ||
    ['cat-ears', 'bunny-ears', 'paw-hands'].some((n) => k === 'kawaii-cam/' + n + '.png')
)
const models = Object.keys(files).filter((k) => k.endsWith('.glb'))
const MIME = {
  png: 'image/png',
  svg: 'image/svg+xml',
  json: 'application/json',
  ogg: 'audio/ogg',
  mp3: 'audio/mpeg',
  woff2: 'font/woff2',
  glb: 'model/gltf-binary',
  md: 'text/plain;charset=utf-8',
  txt: 'text/plain;charset=utf-8',
  css: 'text/css',
  fnt: 'text/plain;charset=utf-8'
}
const headCss = '<style>' + text('gallery/fonts.css') + '\n' + text('gallery/style.css') + '</style>'
let full = text('index.html')
  .replace(/\s*<script defer.+<\/script>/g, '')
  .replace(/\s*<link rel="stylesheet".+>/g, '')
  .replace('</head>', () => headCss + '</head>')
  .replace(/(href|src)="\.\.\/assets\/([^"]+)"/g, (match, kind, k) =>
    kind === 'href' && k.endsWith('.json')
      ? 'data-sheet="' + k + '"'
      : kind + '="data:' + MIME[k.split('.').pop()] + ';base64,' + files[k] + '"'
  )
  .replace(
    /href="(INTEGRATION.md|reports\/verification.json|gallery\/LICENSE-three.txt)"/g,
    (_, name) => 'data-sheet="$' + name + '"'
  )
const boot =
  '(function(){const chars=' +
  JSON.stringify(files) +
  ',types=' +
  JSON.stringify(MIME) +
  ',urls=new Map();' +
  'window.MODELS=Object.fromEntries(' +
  JSON.stringify(models) +
  '.map(s=>[s,chars[s]]));window.COLORS=Object.fromEntries(' +
  JSON.stringify(colors) +
  '.map(s=>[s,"data:image/png;base64,"+chars[s]]));' +
  'window.MOSHI_URL=function(name){if(urls.has(name))return urls.get(name);if(!chars[name])throw Error("Fichier absent · "+name);' +
  'let value=atob(chars[name]),buf=new Uint8Array(value.length);for(let i=0;i<buf.length;i++)buf[i]=value.charCodeAt(i);let link=URL.createObjectURL(new Blob([buf],{type:types[name.split(".").at(-1)]}));urls.set(name,link);return link};' +
  'for(let el of document.querySelectorAll("[data-sheet]"))el.href=window.MOSHI_URL(el.dataset.sheet);})()'
const tag = (body) => '<script>' + body.replace(/<\/script/gi, '<\\/script') + '</script>'
const scripts = [boot, text('gallery/data.js'), text('gallery/atelier.js')].map(tag).join('\n')
full = full.replace('</body>', () => scripts + '\n</body>')
let target = path.join(SRC, 'livraisons', 'atelier-moshi.html')
write(target, full)
console.log(target, fs.statSync(target).size, 'octets,', doc.assets.length, 'fichiers du manifeste incorporés')
