import {
  D,
  $,
  $$,
  path,
  img,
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
  by,
  alive,
  ticker,
  script,
  images,
  sprite,
  nth,
  cross,
  tint,
  playToggle,
  clock,
  stage
} from './common.mjs'
const cfg = {
  mode: 'human',
  person: 0,
  recipe: 'kawaii',
  cat: 2,
  expression: 'scream',
  frame: 'burst',
  background: 'rose',
  color: '#F4BB75',
  points: false,
  paused: false
}
const overlays = Object.keys(D.overlays),
  ref = D.presets.reference
let on = [...D.presets.recipes[cfg.recipe]]
const effects = mapOpts(
  ['natural', 'kawaii', 'shriek', 'laugh', 'cry', 'bloom'],
  ['Naturel', 'Kawaii', 'Cri', 'Rire', 'Larmes', 'Fleurs']
)
export function cam() {
  let ticket = 0,
    paint = null
  const live = alive(),
    timer = clock(cfg)
  stage.innerHTML =
    title(
      'Kawaii Cam',
      '22 accessoires',
      tabs(
        'source',
        [
          ['human', 'Visage illustré'],
          ['cat', 'Sans caméra']
        ],
        cfg.mode
      )
    ) +
    `<div class="split">
 <section class="frame"><div class="canvas-wrap checker"><canvas id="cam" width="960" height="768" aria-label="Simulation sans accès à la caméra"></canvas></div>
 <div class="bar"><span id="cam-info"></span><button class="btn" id="camplay"></button></div></section>
 <aside class="side">
 <div class="grid2" id="people">${select('person', 'Modèle', mapOpts([0, 1, 2], ['Milo', 'Yuzu', 'Nami']), cfg.person)}${select('recipe', 'Réaction', effects, cfg.recipe)}</div>
 <div class="grid2" id="pet">${select(
   'cat',
   'Chat',
   D.cats.map((d, i) => [i, d.name]),
   cfg.cat
 )}${select('expression', 'Réaction', mapOpts(['scream', 'laugh', 'cry', 'shock'], ['Cri', 'Rire', 'Larmes', 'Choc']), cfg.expression)}</div>
 <div class="grid2">${select('frame', 'Cadre', mapOpts(['burst', 'round', 'jagged', 'tv'], ['Explosion', 'Rond', 'Éjection', 'Télévision']), cfg.frame)}
 ${select('background', 'Fond', mapOpts(['rose', 'or', 'rouge', 'bleu', 'orange', 'teal'], ['Sakura', 'Or', 'Vermillon', 'Bleu', 'Orange', 'Turquoise']), cfg.background)}</div>
 <div class="stack" id="options">
 <div class="row space"><label class="flex small">Teinte<input type="color" id="color" value="${cfg.color}" aria-label="Couleur des oreilles et des pattes"></label>${check('points', 'Repères du visage', cfg.points)}</div>
 <div class="row space"><b class="small">Accessoires</b><button class="small" id="reset">Rétablir le filtre</button></div>
 <div class="overlay-list">${overlays.map((k) => `<button data-id="${k}" title="${k}" aria-label="${k}">${img('kawaii-cam/' + D.overlays[k].file)}</button>`).join('')}</div>
 </div>
 <p class="muted small">Aucun accès au micro ou à la caméra. Les repères des exemples suivent les illustrations fournies.</p>
 <div class="choices">${link('kawaii-cam/overlays.json', 'Ancres JSON')}${link('kawaii-cam/presets.json', 'Filtres JSON')}${link('kawaii-cam/permission.png', 'Avant / après')}</div>
 </aside></div>`
  const c = $('#cam').getContext('2d')
  playToggle('camplay', cfg)
  by($('.overlay-list'), 'button', (b) => {
    const id = b.dataset.id
    if (on.includes(id)) on = on.filter((k) => k !== id)
    else {
      if (id.includes('ears')) on = on.filter((k) => !k.includes('ears'))
      if (id.includes('blush')) on = on.filter((k) => k.split('_')[0] !== id.split('_')[0])
      on.push(id)
    }
    load()
  })
  const reset = () => {
    on = [...D.presets.recipes[cfg.recipe]]
    load()
  }
  $('#reset').onclick = reset
  choose('source', (v) => {
    cfg.mode = v
    load()
  })
  for (let name of ['person', 'recipe', 'frame', 'background', 'cat', 'expression', 'color', 'points'])
    change(name, (v) => {
      cfg[name] = v
      if (name === 'recipe') reset()
      else load()
    })
  async function load() {
    const rev = ++ticket
    paint = null
    const head = cfg.mode === 'human',
      tv = cfg.frame === 'tv'
    $('#people').hidden = $('#options').hidden = !head
    $('#pet').hidden = head
    const d = D.cats[cfg.cat],
      p = 'kawaii-cam/',
      mask = p + D.bubbles[cfg.frame].file,
      bg = p + D.bubbles.backgrounds[cfg.background]
    const source = head
      ? '@heads/' + cfg.person + '-' + (cfg.recipe === 'bloom' ? 'kawaii' : cfg.recipe) + '.png'
      : d.dir + 'reaction_' + cfg.expression + '.png'
    const files = [mask, bg, source],
      layers = []
    if (head)
      for (let k of on) {
        const item = D.overlays[k],
          path = p + (item.animation?.file || item.file)
        layers.push({ item, path })
        files.push(path)
      }
    for (let b of $$('.overlay-list button')) {
      b.classList.toggle('on', on.includes(b.dataset.id))
      b.setAttribute('aria-pressed', String(on.includes(b.dataset.id)))
    }
    tx(
      $('#cam-info'),
      head ? on.length + ' accessoires activés · 512 × 512 px' : d.name + ' · 4 images de 384 × 384 px'
    )
    if (head) await script('tints.js')
    const bank = await images(files)
    if (!live() || rev !== ticket) return
    for (let { item, path } of layers) if (item.tintable) bank[path] = tint(bank[path], cfg.color)
    const faceK = cfg.recipe === 'laugh' ? 0.804 : cfg.recipe === 'cry' ? 0.987 : 0.865
    const y = cfg.recipe === 'laugh' ? 258 : cfg.recipe === 'cry' ? 135 : 193
    const a = head ? null : Object.values(D.sets[source.slice(0, -4)].animations)[0]
    paint = () => {
      const t = timer.get()
      c.clearRect(0, 0, 960, 768)
      c.save()
      c.translate(96, 0)
      c.save()
      c.beginPath()
      if (tv) c.roundRect(...D.bubbles.tv.window, D.bubbles.tv.radius)
      else c.arc(384, 384, D.bubbles[cfg.frame].maskRadius + 4, 0, Math.PI * 2)
      c.clip()
      if (tv) c.drawImage(bank[bg], 42, 143, 554, 562)
      else c.drawImage(bank[bg], 124, 124, 520, 520)
      if (tv) {
        c.translate(-70, 31)
        c.scale(1.02, 1.02)
      }
      if (head) {
        c.translate(384 - 256 * faceK, y)
        c.scale(faceK, faceK)
        c.drawImage(bank[source], 0, 0, 512, 512)
        for (let { item, path } of layers) {
          const xy = ref.landmarks[item.landmark],
            r = (ref.faceWidth * item.widthRatio) / 512
          c.save()
          c.translate(...xy)
          c.scale(r, r)
          c.translate(-item.anchor[0], -item.anchor[1])
          if (item.animation) sprite(c, bank[path], D.sheets[path][nth(t, item.animation)])
          else c.drawImage(bank[path], 0, 0)
          c.restore()
        }
        if (cfg.points) for (let xy of Object.values(ref.landmarks)) cross(c, ...xy, '#3EE6FF', 6)
      } else sprite(c, bank[source], D.sheets[source][nth(t, a)], 127, 120, 1.33)
      c.restore()
      c.drawImage(bank[mask], 0, 0)
      c.restore()
    }
    paint()
  }
  load()
  ticker(() => paint?.(), 24)
}
