import {
  D,
  $,
  $$,
  stage,
  esc,
  img,
  link,
  check,
  tabs,
  title,
  options,
  metadata,
  tx,
  change,
  choose,
  by,
  dispose,
  num,
  stepper,
  steps
} from './common.mjs'
let selected = D.screens.findIndex((s) => s.mockup === 'mockups/12-hud.png')
let safe = false,
  targets = false,
  slots = false,
  phone = 'auto'
const fits = [
  ['auto', 'Ajuster'],
  ['compact', '667 × 375'],
  ['wide', '844 × 390'],
  ['cinema', '21:9']
]
function rect(key, box, w, h, k) {
  const [x, y, a, b] = box.map((n, i) => (n / (i % 2 ? h : w)) * 100)
  const txt = esc(key + ' · ' + box.join(', '))
  if (x + a / 2 > 60) k += ' end'
  if (y > 71) k += ' baseline'
  return `<span class="region ${k}" style="left:${x}%;top:${y}%;width:${a}%;height:${b}%" title="${txt}" aria-label="${txt}" tabindex="0"><b>${esc(key)} · ${box[2]}×${box[3]}</b></span>`
}
export function screens() {
  const list = D.screens
  const buttons = list
    .map(
      (s, i) =>
        `<button data-idx="${i}" class="shot" title="${esc(s.name)}"><span>${num(s.screen)}</span><b>${esc(s.name.replace('Comment jouer · ', ''))}</b></button>`
    )
    .join('')
  stage.innerHTML =
    title('Maquettes', list.length + ' vues', stepper('Vue précédente', 'Vue suivante')) +
    `<div class="browser">
 <aside class="card screen-list" id="list">${buttons}</aside>
 <section class="stack">
 <div class="frame"><div class="canvas-wrap viewer" id="viewer"></div>
 <div class="bar" id="caption"></div></div>
 <div class="row space"><div class="choices flags">${check('safe', 'Marges', safe)}${check('touch', 'Cibles', targets)}${check('slots', 'Emplacements', slots)}</div>${tabs('size', fits, phone)}</div>
 <p class="small muted" id="phone-explain"></p>
 </section></div>`
  function render() {
    const s = list[selected],
      [w, h] = s.canvas,
      vis = metadata(s.mockup)
    const wrap = $('#viewer'),
      portrait = h > w,
      qty = Object.keys(s.actions).length
    let boxes = safe ? rect('Marges', s.safe, w, h, 'safe') : ''
    if (slots)
      boxes += options(s.slots)
        .map(([k, v]) => rect(k, v.rect, w, h, 'slot'))
        .join('')
    if (targets)
      boxes += options(s.actions)
        .map(([k, v]) => rect(k, v, w, h, 'target'))
        .join('')
    const maxHeight = portrait ? 65 : 67,
      stretch = s.screen > 2 && (phone === 'wide' || phone === 'cinema')
    const ratio = portrait ? 9 / 16 : stretch ? (phone === 'wide' ? 844 / 390 : 21 / 9) : 16 / 9
    const mw = portrait
      ? 'min(100%,36.56vh,395px)'
      : s.screen === 1 || phone === 'auto' || phone === 'cinema'
        ? 'min(100%,' + maxHeight * ratio + 'vh)'
        : phone === 'compact'
          ? '667px'
          : '844px'
    const name = stretch ? '@wide/' + s.mockup.split('/').pop() : s.mockup
    const dims = stretch ? '3360 × 1440' : vis.width + ' × ' + vis.height
    wrap.innerHTML = `<div class="device" style="width:${mw};max-width:100%;aspect-ratio:${ratio}">${img(name, 'screen-art', s.name)}<div class="mock" style="aspect-ratio:${w}/${h};height:100%">${boxes}</div></div>`
    $('#caption').innerHTML =
      `<div><strong>${num(s.screen)}　${esc(s.name)}</strong><div class="small">${dims} · Phase ${s.phase} · ${qty} cible${qty === 1 ? '' : 's'}</div></div><div class="flex">${link(name, stretch ? 'PNG 21:9' : 'PNG', 'btn')}${link(s.json, 'Plan JSON', 'btn')}</div>`
    for (let b of $$('#list button')) {
      let on = Number(b.dataset.idx) === selected
      b.classList.toggle('on', on)
      b.setAttribute('aria-pressed', String(on))
    }
    for (let b of $$('#size button')) b.disabled = s.screen <= 2
    const listBox = $('#list'),
      el = $('#list .on')
    if (listBox.scrollWidth > listBox.clientWidth + 1)
      listBox.scrollLeft = el.offsetLeft - listBox.clientWidth * 0.44
    else if (
      el.offsetTop < listBox.scrollTop ||
      el.offsetTop + el.clientHeight > listBox.scrollTop + listBox.clientHeight
    )
      listBox.scrollTop = el.offsetTop - listBox.clientHeight * 0.42
    size()
  }
  function size() {
    const m = $('.device')
    if (!m) return
    const { width: w, height: h } = m.getBoundingClientRect()
    tx(
      $('#phone-explain'),
      'Image affichée à ' +
        Math.round(w) +
        ' × ' +
        Math.round(h) +
        ' px. ' +
        (safe || targets || slots
          ? 'Les mesures des repères sont en pixels logiques. Survole une zone pour lire ses dimensions.'
          : 'Les flèches du clavier changent de vue. Les maquettes conservent leurs proportions.')
    )
  }
  window.addEventListener('resize', size)
  dispose(() => window.removeEventListener('resize', size))
  const pick = (i) => {
    selected = (i + list.length) % list.length
    render()
  }
  by($('#list'), 'button', (el) => pick(+el.dataset.idx))
  steps((s) => pick(selected + s))
  change('safe', (v) => {
    safe = v
    render()
  })
  change('touch', (v) => {
    targets = v
    render()
  })
  change('slots', (v) => {
    slots = v
    render()
  })
  choose('size', (v) => {
    phone = v
    render()
  })
  render()
}
