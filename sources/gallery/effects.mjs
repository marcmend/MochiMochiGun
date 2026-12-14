import {
  D,
  $,
  stage,
  link,
  select,
  check,
  tabs,
  title,
  mapOpts,
  options,
  tx,
  change,
  choose,
  alive,
  ticker,
  images,
  sprite,
  pageOf,
  num,
  playToggle,
  stepper,
  steps,
  clock
} from './common.mjs'
const groups = {
  vfx: 'Effets',
  projectiles: 'Projectiles',
  moshi: 'Moshi',
  arenas: 'Décors',
  lettering: 'Onomatopées',
  ui: 'Chargement'
}
const vids = { vfx: [], projectiles: [], moshi: [], arenas: [], lettering: [], ui: [] }
for (const [id, rec] of options(D.sets)) {
  const g = id.split('/')[0]
  if (!vids[g]) continue
  for (const [key, a] of options(rec.animations)) {
    let name =
      g === 'arenas'
        ? D.arenas.find((r) => r.id === id.split('/')[1]).name + ' · ' + key
        : g === 'moshi'
          ? key === 'idle'
            ? 'Menu · attente'
            : 'Roulade'
          : key
    vids[g].push({ set: id, name, clip: key, a })
  }
}
for (const [jp, file] of options(D.lettering)) vids.lettering.push({ name: jp, png: 'vfx/sfx-text/' + file })
for (const [key, n] of [
  ['hero', 'Illustration principale'],
  ['chibi', 'Tête chibi'],
  ['hajime', 'Hajime !'],
  ['announce', 'Annonce'],
  ['stamp', 'Sceau de victoire'],
  ['sleep', 'Sommeil'],
  ['paw', 'Coussinets'],
  ...D.judgments.map((j) => ['judgment_' + j.id, j.name])
])
  vids.moshi.push({ name: n, png: 'moshi/2d/moshi_' + key + '.png' })
const opt = { group: 'vfx', item: 2, rate: 1, theme: 'dark', paused: false }
export function effects() {
  const live = alive(),
    timer = clock(opt)
  let ticket = 0,
    paint = null,
    frame = -1
  stage.innerHTML =
    title('Planches et effets', 'Image par image') +
    `<div class="split">
 <section class="frame"><div class="canvas-wrap checker" id="background"><canvas id="fx" width="1040" height="616"></canvas></div>
 <div class="bar"><strong id="fx-key"></strong><span id="fx-dim"></span></div></section>
 <aside class="side">
 ${select('group', 'Collection', options(groups), opt.group)}
 <div id="item-sel"></div>
 <div id="moving" class="stack">
 <div class="row space"><button id="fxplay" class="btn gold"></button>${stepper()}</div>
 <div class="flex"><input type="range" min="0" max="1" value="0" id="time" aria-label="Image"><output id="count" class="mono"></output></div>
 ${tabs('rate', mapOpts(['0.25', '0.5', '1', '2'], ['×¼', '×½', '×1', '×2']), String(opt.rate))}
 </div>
 <div class="flex space">${check('paper', 'Fond clair')}<span id="settings" class="muted small"></span></div>
 <hr class="hair"><div class="choices" id="links"></div>
 <div id="fx-file" class="mono"></div>
 </aside></div>`
  const c = $('#fx').getContext('2d')
  playToggle('fxplay', opt)
  const update = () => {
    const col = vids[opt.group]
    $('#item-sel').innerHTML = select(
      'item',
      'Séquence ou illustration',
      col.map((v, i) => [i, v.name]),
      opt.item
    )
    change('item', (v) => {
      opt.item = +v
      show()
    })
    show()
  }
  async function show() {
    paint = null
    const serial = ++ticket,
      datum = vids[opt.group][opt.item],
      { set, a, name, png } = datum,
      n = a?.frames.length || 1
    const needed = png ? [png] : [...new Set(a.frames.map((key) => pageOf(set, key)[0]))]
    frame = -1
    timer.set(0)
    $('#moving').hidden = n <= 1
    $('#time').max = n - 1
    tx($('#settings'), n > 1 ? a.fps + ' i/s · ' + (a.loop ? 'Boucle' : 'Reprise auto') : 'Image fixe')
    $('#links').innerHTML =
      needed.map((f, i) => link(f, needed.length === 1 ? 'PNG' : 'Page ' + (i + 1), 'btn small')).join('') +
      (set ? link(set + '.animations.json', 'Séquence', 'btn small gold') : '')
    const bank = await images(needed)
    if (!live() || serial !== ticket) return
    paint = () => {
      const t = timer.get() * opt.rate
      const i = Math.floor(t * (a?.fps || 1)) % n
      if (i === frame) return
      frame = i
      let key = png ? name : a.frames[i]
      let [file, r] = png
        ? [png, [0, 0, bank[png].width, bank[png].height, 0, 0, bank[png].width, bank[png].height]]
        : pageOf(set, key)
      const [w, h] = r.slice(6),
        k = Math.min(8, 1020 / w, 595 / h)
      c.clearRect(0, 0, 1040, 616)
      sprite(c, bank[file], r, (1040 - k * w) / 2, (616 - k * h) / 2, k)
      tx($('#fx-key'), key)
      tx($('#fx-dim'), w + ' × ' + h + ' px')
      tx($('#count'), num(i + 1) + ' / ' + num(n))
      $('#time').value = i
      tx($('#fx-file'), file)
    }
    paint()
  }
  function seek(i) {
    const n = vids[opt.group][opt.item].a
    if (!n || !paint) return
    opt.paused = true
    playToggle('fxplay', opt)
    timer.set((((i + n.frames.length) % n.frames.length) + 0.0001) / n.fps / opt.rate)
    paint()
  }
  steps((t) => {
    if (!$('#moving').hidden) seek(frame + t)
  })
  $('#time').oninput = (e) => seek(Number(e.target.value))
  choose('rate', (v) => {
    const t = timer.get() * opt.rate
    opt.rate = Number(v)
    timer.set(t / opt.rate)
  })
  change('group', (v) => {
    opt.group = v
    opt.item = 0
    update()
  })
  const paper = () => {
    $('#paper').checked = opt.theme === 'light'
    $('#background').classList.toggle('light', opt.theme === 'light')
  }
  change('paper', (v) => {
    opt.theme = v ? 'light' : 'dark'
    paper()
  })
  paper()
  ticker(() => paint?.(), 54)
  update()
}
