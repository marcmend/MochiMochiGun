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
  options,
  tx,
  change,
  choose,
  by,
  dispose,
  alive,
  ticker,
  script,
  pic,
  images,
  tmp,
  sprite,
  cross,
  ground,
  tint,
  compass,
  playToggle,
  stepper,
  clock,
  stage
} from './common.mjs'
const breeds = [
  'Maine Coon',
  'Siamois',
  'Oriental Shorthair',
  'Bengal',
  'British Shorthair',
  'Persan',
  'Ragdoll',
  'Sphynx'
]
const motion = [
  'Attente',
  'Marche',
  'Impulsion',
  'En l’air',
  'Atterrissage',
  'Visée',
  'Recul',
  'Touché',
  'Projection',
  'Chute',
  'Englué',
  'Réapparition',
  'Provocation',
  'Victoire',
  'Défaite',
  'Sommeil',
  'Mêlée'
]
const expressions = ['neutral', 'happy', 'hurt', 'angry', 'panic', 'ko']
const state = {
  cat: 0,
  tab: 'full',
  action: 'idle',
  variant: 'signature',
  angle: -12,
  coat: 'base',
  color: '#F4B369',
  hat: 'none',
  mirror: false,
  points: false,
  paused: false
}
const parts = ['full', 'anim', 'hissatsu']
function openFace(d) {
  const g = d.gun
  return `<div class="kit-row">
  ${img(D.gear[g].icon)}<div><div class="small">Jouet signature</div><h3>${d.gunName}</h3></div></div>
  <div class="kit-row">${img(D.gear[g + '_ultimate'].icon)}<div><div class="small">Hissatsu</div><h3>${d.ultName}</h3></div></div>
  <hr class="hair"><div class="slot-action">${expressions.map((e) => link(d.dir + 'portrait_' + e + '.png', img(d.dir + 'portrait_' + e + '.png', '', e), '')).join('')}</div>
  <div class="row"><button id="animate" class="btn primary fill">Voir les animations</button>${link(d.dir + 'art_full.png', 'PNG 1024²', 'btn')}</div>`
}
function special(d) {
  return `<div class="row"><div class="fill"><div class="small muted">必殺技</div><h2>${d.ultName}</h2></div>${img(D.gear[d.gun + '_ultimate'].icon, 'special-icon')}</div>
 <div class="mini-shot">${img('ui/screens/hissatsu/title_' + d.ult + '.png')}</div>
 <div class="row">${link(d.dir + 'art_hissatsu.png', 'PNG 1600 × 900', 'btn gold')}${link('mockups/16-hissatsu.png', 'Maquette 16', 'btn')}</div>`
}
function animationUI(d) {
  const arms = [
    ['signature', d.gunName],
    ['ultimate', d.ultName],
    ...Object.entries(D.gear)
      .filter(([k, g]) => !g.cat)
      .map(([k]) => [k, D.sounds.toys.find((a) => a.frame === k)?.name || k]),
    ['none', 'Sans jouet']
  ]
  return `<div class="grid2">
 ${select(
   'action',
   'Animation',
   mapOpts(
     D.anims.map((a) => a.id),
     motion
   ),
   state.action
 )}
 ${select('gun', 'Équipement', arms, state.variant)}
 ${select('coat', 'Pelage', mapOpts(['base', ...Object.keys(d.config.patterns)], ['D’origine', 'Uni', 'Tigré', 'Tuxedo', 'Calico', 'Colorpoint']), state.coat)}
 ${select('wear', 'Accessoire', [['none', 'Aucun'], ...options(D.wear).map(([k, v]) => [k, v.name])], state.hat)}
 </div>
 <div class="flex space" id="swatches"><b class="small">Teinte</b>${d.config.swatches.map((v) => `<button class="dot" data-tint="${v}" title="${v}" aria-label="Teinte ${v}" style="--tint:${v}"></button>`).join('')}</div>
 <div class="flex"><span class="small">Angle</span><input aria-label="Angle du jouet" id="aim" type="range" min="-85" max="85" value="${state.angle}"><output id="deg" for="aim" class="mono">${state.angle}°</output></div>
 <div class="row space">${check('mirror', 'Miroir', state.mirror)}${check('points', 'Ancres et hitbox', state.points)}</div>
 <div class="flex space"><button id="play" class="btn gold"></button>${stepper()}${link(d.dir + d.id + '.meta.json', 'Repères', 'btn small')}</div>`
}
function rays(c, color, mode) {
  const { width: w, height: h } = c.canvas
  c.save()
  c.fillStyle = mode === 'hissatsu' ? '#ffbf3e' : color
  c.fillRect(0, 0, w, h)
  c.fillStyle = mode === 'hissatsu' ? '#FA5F34' : '#FFFEEC89'
  c.fillRect(0, 0, w, h)
  c.translate(w * 0.5, h * 0.51)
  c.fillStyle = '#fffae832'
  for (let i = 0; i < 36; i++) {
    c.rotate(Math.PI / 18)
    c.beginPath()
    c.moveTo(32, 0)
    c.lineTo(w, -42)
    c.lineTo(w, 43)
    c.fill()
  }
  c.beginPath()
  c.arc(0, 0, 290, 0, Math.PI * 2)
  c.fillStyle = '#fff9ea7f'
  c.fill()
  c.lineWidth = 4
  c.strokeStyle = '#fff9ea9f'
  c.beginPath()
  c.arc(0, 0, 315, 0, Math.PI * 2)
  c.stroke()
  c.restore()
}
const chips = () =>
  `<div class="roster" id="roster">${D.cats.map((c, i) => `<button data-idx="${i}" class="mini${state.cat === i ? ' on' : ''}" aria-pressed="${state.cat === i}">${img(c.dir + 'icon.png')}<b>${c.name}</b></button>`).join('')}</div>`
export function characters() {
  stage.innerHTML =
    title(
      'Neko Senshi',
      '8 chats',
      tabs('mode', mapOpts(parts, ['Illustration', 'En jeu', 'Hissatsu']), state.tab)
    ) +
    chips() +
    `<div class="split">
 <section class="frame"><div class="canvas-wrap cat-stage"><canvas id="figure" width="1040" height="658" aria-label="Aperçu du combattant"></canvas></div>
 <div class="bar" id="cat-bar"></div></section><aside class="side" id="cat-panel"></aside></div>`
  const live = alive(),
    canvas = $('#figure'),
    c = canvas.getContext('2d')
  let d,
    seqNo = 0,
    paint = null,
    move = clock(state)
  let no = -1,
    previous = 0
  const f = (t) => {
    if (paint) paint(t)
  }
  function pick(i) {
    state.cat = i
    d = D.cats[i]
    for (let n of $$('.roster button')) {
      const on = +n.dataset.idx === i
      n.classList.toggle('on', on)
      n.setAttribute('aria-pressed', String(on))
    }
    $('#cat-panel').innerHTML =
      `<div class="cat-info"><div><h2>${d.name}</h2><p class="muted">${breeds[i]} · ${d.weight}</p></div>${img(d.dir + 'name_jp.png', 'jp', d.jp)}</div><hr class="hair">` +
      (state.tab === 'full' ? openFace(d) : state.tab === 'hissatsu' ? special(d) : animationUI(d))
    const bar = $('#cat-bar')
    if (state.tab === 'full') {
      $('#animate').onclick = () => $('[data-k="anim"]').click()
      bar.innerHTML = `<span>${d.jp}　<strong>${d.name}</strong></span><span class="small">${D.anims.length} animations · ${Object.keys(d.rig.headTransform).length} images · 6 expressions</span>`
    }
    if (state.tab === 'hissatsu') bar.innerHTML = `<strong>${d.ultJP}</strong><span>${d.ultName}</span>`
    if (state.tab === 'anim') {
      bar.innerHTML = `<strong class="mono" id="key"></strong><span id="timing"></span><span id="anchor" class="mono"></span>`
      change('action', (v) => {
        state.action = v
        move.set(0)
        state.paused = compass()
        playToggle('play', state)
        no = -1
        f(0)
      })
      change('gun', (v) => {
        state.variant = v
        redraw()
      })
      change('coat', (v) => {
        state.coat = v
        redraw()
      })
      change('wear', (v) => {
        state.hat = v
        redraw()
      })
      change('mirror', (v) => {
        state.mirror = v
        no = -1
        f(move.get())
      })
      change('points', (v) => {
        state.points = v
        no = -1
        f(move.get())
      })
      by($('#swatches'), '[data-tint]', (btn) => {
        if (state.coat === 'base' || state.coat === 'calico') $('#coat').value = state.coat = 'uni'
        state.color = btn.dataset.tint
        redraw()
      })
      $('#aim').oninput = (e) => {
        state.angle = +e.target.value
        tx($('#deg'), state.angle + '°')
        no = -1
        f(move.get())
      }
      playToggle('play', state)
      $('#left').onclick = () => step(-1)
      $('#right').onclick = () => step(1)
    }
    move.set(0)
    redraw()
  }
  function step(delta) {
    if (state.tab !== 'anim') return
    state.paused = true
    playToggle('play', state)
    let a = d.rig.animations[state.action],
      n = a.frames.length,
      i = (Math.max(no, 0) + delta + n) % n
    move.set((i + 0.001) / a.fps)
    f(move.get())
  }
  async function redraw() {
    let idx = ++seqNo
    paint = null
    no = -1
    const scene = tmp(1040, 658),
      bg = scene.getContext('2d')
    rays(bg, d.accent, state.tab)
    if (state.tab !== 'anim') {
      const full = state.tab === 'full',
        art = await pic(d.dir + 'art_' + state.tab + '.png')
      if (!live() || idx !== seqNo) return
      if (full) {
        ground(bg, 581)
        bg.drawImage(art, 197, 6, 646, 646)
      } else {
        bg.drawImage(art, 0, 37, 1040, 585)
      }
      c.drawImage(scene, 0, 0)
      return
    }
    let root = d.dir + d.id + '.png',
      g = state.variant === 'signature' ? d.gun : state.variant === 'ultimate' ? d.gun + '_ultimate' : state.variant
    let gun = D.gear[g]?.sprite,
      props = D.meta[g],
      hat = D.wear[state.hat]
    let fur = d.config.patterns[state.coat],
      coat = fur ? d.dir + fur.image : null,
      details = fur ? d.dir + d.config.details.image : null
    if (state.coat === 'calico') await script('tints.js')
    if (!live() || idx !== seqNo) return
    let cap = hat ? 'cats/accessories/' + hat.file : null
    let bank = await images([root, coat, details, gun, cap])
    if (!live() || idx !== seqNo) return
    if (state.coat === 'calico') bank[coat] = tint(bank[coat], '#ffffff', d.config.calico)
    for (let el of $$('.dot')) el.classList.toggle('on', state.coat !== 'base' && el.dataset.tint === state.color)
    const cell = tmp(256),
      tc = cell.getContext('2d')
    const k = 2.302,
      xx = 520 - 128 * k,
      yy = 310 - 128 * k
    ground(bg, yy + 224 * k + 4)
    paint = (t) => {
      const a = d.rig.animations[state.action]
      const n = a.frames.length
      let i = Math.floor(t * a.fps) % n
      if (i === no) return
      no = i
      let key = a.frames[i],
        r = D.sheets[root][key],
        paw = d.rig.gunAnchor[key],
        h = d.rig.headTransform[key],
        box = d.rig.hitbox
      c.drawImage(scene, 0, 0)
      c.save()
      c.translate(xx, yy)
      c.scale(k, k)
      if (state.mirror) {
        c.translate(256, 0)
        c.scale(-1, 1)
      }
      if (!coat) sprite(c, bank[root], r)
      else {
        tc.clearRect(0, 0, 256, 256)
        sprite(tc, bank[coat], r)
        if (state.coat !== 'calico') {
          tc.globalCompositeOperation = 'multiply'
          tc.fillStyle = state.color
          tc.fillRect(0, 0, 256, 256)
          tc.globalCompositeOperation = 'destination-in'
          sprite(tc, bank[coat], r)
          tc.globalCompositeOperation = 'source-over'
        }
        c.drawImage(cell, 0, 0)
        sprite(c, bank[details], r)
      }
      if (hat) {
        let fit = hat.cats[d.id]
        c.save()
        c.translate(...h.position)
        c.rotate((h.angle * Math.PI) / 180)
        c.scale(h.scale, h.scale)
        c.translate(...fit.offset)
        c.rotate((fit.angle * Math.PI) / 180)
        c.scale(fit.scale, fit.scale)
        c.drawImage(bank[cap], -hat.anchor[0], -hat.anchor[1])
        c.restore()
      }
      if (paw && gun && !d.rig.gunHiddenIn.includes(state.action)) {
        c.save()
        c.translate(...paw)
        c.rotate((state.angle * Math.PI) / 180)
        c.scale(props.displayScale * 2, props.displayScale * 2)
        c.translate(-props.grip[0], -props.grip[1])
        c.drawImage(bank[gun], 0, 0)
        if (state.points) {
          c.translate(...props.muzzle)
          c.scale(0.5 / props.displayScale, 0.5 / props.displayScale)
          cross(c, 0, 0, '#ff746f', 4)
        }
        c.restore()
      }
      if (state.points) {
        c.beginPath()
        c.strokeStyle = '#286cc1'
        c.lineWidth = 1.6
        c.setLineDash([4, 3])
        c.arc(box.x, box.y, box.r, 0, 2 * Math.PI)
        c.stroke()
        c.beginPath()
        c.moveTo(-20, 224)
        c.lineTo(276, 224)
        c.stroke()
        c.setLineDash([])
        cross(c, ...h.position)
        cross(c, ...d.rig.origin, '#FFFFFF')
        if (paw) cross(c, ...paw, '#F2C14E', 4)
      }
      c.restore()
      tx($('#key'), key)
      const prop = d.rig.meleeProp?.[key]
      const fixed = !!prop || !paw
      $('#gun').disabled = fixed
      $('#aim').disabled = fixed
      tx($('#deg'), fixed ? '—' : state.angle + '°')
      tx(
        $('#timing'),
        a.fps + ' i/s · ' + (key === d.rig.meleeHitKey ? 'Impact' : a.loop ? 'Boucle' : 'Reprise auto')
      )
      tx(
        $('#anchor'),
        paw ? (prop?.layer === 'back' ? 'Dos' : 'Patte') + ' (' + paw.join(', ') + ')' : 'Jouet masqué'
      )
    }
    f(move.get())
  }
  by($('#roster'), 'button', (b) => pick(+b.dataset.idx))
  choose('mode', (k) => {
    state.tab = k
    pick(state.cat)
  })
  const keys = (e) => {
    if (e.target.matches('input,select') || e.metaKey || e.ctrlKey || e.altKey) return
    const sign = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!sign) return
    if (state.tab === 'anim') step(sign)
    else pick((state.cat + sign + D.cats.length) % D.cats.length)
    e.preventDefault()
  }
  document.addEventListener('keydown', keys)
  dispose(() => document.removeEventListener('keydown', keys))
  pick(state.cat)
  ticker(() => f(move.get()), 40)
}
