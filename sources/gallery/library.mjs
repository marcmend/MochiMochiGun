import {
  D,
  $,
  $$,
  path,
  esc,
  img,
  ico,
  link,
  select,
  check,
  tabs,
  title,
  mapOpts,
  options,
  fileSize,
  metadata,
  tx,
  change,
  choose,
  by,
  flash,
  dispose,
  stepper,
  steps,
  stage
} from './common.mjs'
let song = 'title',
  section = 'score',
  format = 'mp3'
const formatDuration = (t) => Math.floor(t / 60) + '′' + String(Math.floor(t % 60)).padStart(2, '0') + '″'
const groups = { score: 'Musique', toys: 'Jouets', foley: 'Bruitages', cats: 'Chats', moshi: 'Moshi' }
const art = {
  title: 'branding/og-image.png',
  menu: 'mockups/04-menu.png',
  'battle-shrine': 'arenas/shrine-torii/thumb.png',
  'battle-onsen': 'arenas/onsen-volcan/thumb.png',
  'battle-salon': 'arenas/moshi-salon/thumb.png',
  'battle-shibuya': 'arenas/neo-shibuya/thumb.png',
  'sieste-lofi': 'mockups/10-loading.png',
  'judgment-sting': 'mockups/14-judgment.png',
  victory: 'mockups/22-victory.png'
}
const cover = (row) =>
  row.family === 'score'
    ? art[row.id]
    : row.family === 'cats'
      ? 'cats/' + row.cat + '/art_full.png'
      : row.family === 'toys'
        ? D.gear[row.frame].icon
        : row.family === 'moshi'
          ? 'moshi/2d/moshi_' +
            (row.id === 'hajime'
              ? 'hajime'
              : row.id === 'purr' || row.id === 'yawn'
                ? 'sleep'
                : row.id === 'angry'
                  ? 'judgment_vexe'
                  : 'announce') +
            '.png'
          : 'branding/logo.png'
export function sounds() {
  const all = Object.values(D.sounds).flat()
  stage.innerHTML =
    title(
      'Bande-son',
      all.length + ' sons',
      tabs(
        'fmt',
        [
          ['mp3', 'MP3'],
          ['ogg', 'OGG Opus']
        ],
        format
      )
    ) +
    `<div class="music">
 <section class="frame album">
 <div id="cover"></div>
 <div class="stack song-info">
 <div id="song"></div>
 <audio controls preload="metadata" id="track"></audio>
 <div class="row space"><div class="choices">${stepper('Piste précédente', 'Piste suivante')}${check('repeat', 'Boucle')}</div>
 <div id="save"></div></div>
 </div></section>
 <div class="stack">
 <div class="row space" id="genres">${Object.entries(groups)
   .map(([k, v]) => `<button data-k="${k}" class="chip">${v} · ${D.sounds[k].length}</button>`)
   .join('')}</div>
 <div class="card tracks" id="tracks"></div>
 </div></div>`
  const player = $('#track')
  player.volume = 0.57
  const listener = $('#tracks')
  let row
  function pick(id, play = false, scroll = false) {
    song = id
    row = D.sounds[section].find((s) => s.id === song)
    $('#cover').innerHTML = img(cover(row), row.family === 'score' ? 'jacket' : 'art')
    $('#song').innerHTML =
      `<h2>${esc(row.name)}</h2><p>${esc(row.style || row.id)}${row.bpm ? ' · ' + row.bpm + ' BPM' : ''}</p>`
    $('#save').innerHTML = link('audio/' + row[format], 'Télécharger', 'btn gold', true)
    player.pause()
    player.src = path('audio/' + row[format])
    $('#repeat').checked = player.loop = !!row.loop
    if (play)
      player.play().catch((e) => {
        if (e.name !== 'AbortError') flash('Lecture indisponible. Essaie l’autre format.')
      })
    for (let b of $$('#tracks button')) {
      const on = b.dataset.id === song
      b.classList.toggle('on', on)
      b.setAttribute('aria-pressed', String(on))
      if (on && scroll) listener.scrollTop = b.offsetTop - listener.clientHeight * 0.41
    }
    showGlyph()
  }
  function showGlyph() {
    const slot = $('#tracks .on .state')
    if (slot) slot.innerHTML = ico(player.paused ? 'play' : 'pause')
  }
  function list() {
    for (let el of $$('#genres button')) {
      const on = el.dataset.k === section
      el.classList.toggle('on', on)
      el.setAttribute('aria-pressed', String(on))
    }
    listener.innerHTML = D.sounds[section]
      .map(
        (r, i) =>
          `<button data-id="${r.id}"><span class="state"></span><span class="mono">${String(i + 1).padStart(2, '0')}</span><span class="fill"><b>${esc(r.name)}</b><small>${esc(r.id)}</small></span><span class="mono">${r.duration >= 10 ? formatDuration(r.duration) : r.duration.toFixed(2).replace('.', ',') + ' s'}</span></button>`
      )
      .join('')
    pick(song, false, true)
  }
  choose('fmt', (v) => {
    const play = !player.paused
    format = v
    pick(song, play)
  })
  choose('genres', (v) => {
    section = v
    song = D.sounds[v][0].id
    list()
  })
  change('repeat', (v) => (player.loop = v))
  by(listener, 'button', (b) => {
    if (b.dataset.id === song && !player.paused) player.pause()
    else pick(b.dataset.id, true)
  })
  player.onpause = player.onplaying = player.onended = showGlyph
  steps((delta) => {
    const l = D.sounds[section]
    pick(l[(l.indexOf(row) + l.length + delta) % l.length].id, true, true)
  })
  dispose(() => {
    player.pause()
    player.removeAttribute('src')
    player.load()
  })
  list()
}
const kinds = {
  atlas: 'Atlas',
  image: 'Image',
  model: 'Modèle 3D',
  json: 'JSON',
  svg: 'SVG',
  stylesheet: 'CSS',
  font: 'Police',
  license: 'Licence',
  'bitmap-font': 'BMFont',
  audio: 'Son'
}
const opts = { phase: 'all', kind: 'all', q: '', folder: 'all', page: 0 }
export function files() {
  const size = 36
  const folders = [...new Set(D.files.map((r) => r.path.split('/')[0]))]
  stage.innerHTML =
    title(
      'Répertoire',
      D.files.length.toLocaleString('fr-FR') + ' fichiers',
      link('manifest.json', 'Manifeste JSON', 'btn gold')
    ) +
    `<div class="filters">
 <label class="field">Chemin<input id="query" type="search" placeholder="Ex. siamese, logo, panel…" value="${esc(opts.q)}"></label>
 ${select('folder', 'Dossier', [['all', 'Tous les dossiers'], ...mapOpts(folders, folders)], opts.folder)}
 ${select('phase', 'Livraison', [['all', 'Toutes les phases'], ...mapOpts([1, 2, 3, 4], ['1 · Prototype', '2 · Kawaii Cam', '3 · En ligne', '4 · Contenu'])], opts.phase)}
 ${select('kind', 'Type', [['all', 'Tous les types'], ...options(kinds)], opts.kind)}</div>
 <div class="row space" style="margin:22px 0 15px"><b id="info"></b><div class="flex"><span id="pager"></span>${stepper('Page précédente', 'Page suivante')}</div></div>
 <div class="file-grid" id="grid"></div>`
  let total = 0
  function render(reset = false) {
    const list = D.files.filter(
      (f) =>
        (opts.kind === 'all' || f.type === opts.kind) &&
        (opts.folder === 'all' || f.path.startsWith(opts.folder + '/')) &&
        (opts.phase === 'all' || String(f.phase) === opts.phase) &&
        f.path.toLowerCase().includes(opts.q.trim().toLowerCase())
    )
    if (reset) opts.page = 0
    total = Math.ceil(list.length / size)
    $('#left').disabled = !opts.page
    $('#right').disabled = opts.page >= total - 1
    tx(
      $('#info'),
      list.length +
        ' fichier' +
        (list.length === 1 ? '' : 's') +
        ' · ' +
        fileSize(list.reduce((s, f) => s + f.bytes, 0))
    )
    tx($('#pager'), total ? 'Page ' + (opts.page + 1) + ' sur ' + total : '')
    $('#grid').innerHTML =
      list
        .slice(opts.page * size, (opts.page + 1) * size)
        .map((e) => {
          const raster = e.width || e.type === 'svg',
            type = kinds[e.type]
          return `<article class="card file"><a class="example checker" href="${path(e.path)}" target="_blank" rel="noopener">${raster ? `<img loading="lazy" decoding="async" alt="${esc(e.path)}" src="${path(e.path)}">` : ico({ audio: 'music-on', model: 'rotate-phone', json: 'copy' }[e.type] || 'info')}</a>
   <div class="info"><div class="row space"><span class="tag navy">P${e.phase}</span><small>${type} · ${fileSize(e.bytes)}</small></div>
    ${link(e.path, esc(e.path), 'mono')}
    <div class="flex space"><small>${e.width ? e.width + ' × ' + e.height : e.triangles ? e.triangles + ' triangles' : e.path.split('.').pop().toUpperCase()}</small>
    ${link(e.path, ico('download') + '<span class="sr">Télécharger</span>', 'btn icon', true)}</div>
   </div></article>`
        })
        .join('') || '<p class="muted">Aucun fichier pour cette recherche.</p>'
  }
  for (const k of ['folder', 'kind', 'phase'])
    change(k, (v) => {
      opts[k] = v
      render(true)
    })
  $('#query').oninput = (e) => {
    opts.q = e.target.value
    render(true)
  }
  steps((i) => {
    if (opts.page + i >= 0 && opts.page + i < total) {
      opts.page += i
      render()
    }
  })
  render()
}
