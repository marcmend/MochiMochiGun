import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import * as fontkit from 'fontkit'
import { get, read, SRC } from '../art/core.mjs'
import { judgments } from '../art/design.mjs'

// Contrôle des groupes qui ne suivent pas un unique atlas d'animation.
export function verifySets({ need, dim, complete, cam, entries }) {
  let moshi = 'moshi/2d/moshi_',
    branding = 'branding/'
  for (let [suffix, w, h] of [
    ['hero', 2048],
    ['chibi', 512],
    ['stamp', 1200],
    ['sleep', 1200],
    ['announce', 1200],
    ['hajime', 1600, 900]
  ])
    dim(moshi + suffix + '.png', w, h || w)
  for (let face of ['bored', 'happy', 'angry', 'surprised', 'smug', 'sleepy'])
    dim(moshi + 'portraits_' + face + '.png', 256)
  for (let anim of ['roll', 'idle_ui']) {
    const data = get(moshi + anim + '.json')
    assert.equal(Object.keys(data.frames).length, 6)
    for (const record of Object.values(data.frames)) assert.deepEqual(record.sourceSize, { w: 512, h: 512 })
  }
  for (let { id, phase } of judgments) {
    if (phase === 4 && !complete) continue
    dim(moshi + 'judgment_' + id + '.png', 1200)
    dim('ui/screens/judgment/icon_' + id + '.png', 256)
    dim('ui/screens/judgment/title_' + id + '.png', 800, 240)
  }
  if (complete) {
    dim(moshi + 'paw.png', 1024)
    dim('ui/screens/judgment/sushi-bonus.png', 128)
  }
  for (let [name, w, h] of [
    ['logo', 2048, 1024],
    ['logo_small', 1024, 512],
    ['apple-touch-icon', 180],
    ['icon-512', 512],
    ['icon-192', 192],
    ['icon-maskable-512', 512],
    ['og-image', 1200, 630],
    ['splash', 2560, 1440],
    ['favicon-32', 32]
  ]) {
    dim(branding + name + '.png', w, h || w)
  }
  need(branding + 'favicon.svg')
  for (let f of Object.values(get('vfx/sfx-text/index.json'))) dim('vfx/sfx-text/' + f, 512, 256)
  for (const name of ['primary', 'secondary', 'round', 'close']) {
    for (const state of ['normal', 'pressed', 'disabled']) {
      let key = 'ui/common/btn-' + name + '_' + state + '.png',
        a = need(key)
      if (['primary', 'secondary'].includes(name)) assert(a.margins, key)
      if (name === 'round') dim(key, 112)
    }
  }
  for (const id of ['panel-washi', 'panel-dark', 'input-field', 'tooltip', 'dialog-bubble'])
    assert(need('ui/common/' + id + '.png').margins, id)
  for (let id of ['round', 'square']) dim('ui/common/hanko-stamp_' + id + '.png', 512)
  assert.equal(Object.keys(get('ui/common/loading-spinner.json').frames).length, 8)
  if (cam || complete) {
    const overlays = get('kawaii-cam/overlays.json')
    for (let ids of Object.values(get('kawaii-cam/presets.json').recipes))
      for (let id of ids) assert(overlays[id], id)
    for (let id of ['rose', 'or', 'bleu', 'rouge', 'orange', 'teal']) {
      const file = 'bg-burst-' + id + '.png'
      dim('kawaii-cam/' + file, 1024)
      assert.equal(get('kawaii-cam/frames.json').backgrounds[id], file)
    }
    dim('kawaii-cam/moshi-seal.png', 256)
    assert(need('kawaii-cam/nameplate.png').margins)
    need('kawaii-cam/permission.png')
  }
  const subset = fs.readFileSync(path.join(SRC, 'fonts/glyphes.txt'), 'utf8').trimEnd()
  const game = [...new Set(read(path.join(SRC, 'fonts/jeu.txt')).toString('utf8').trim())]
  const requested = [...new Set(subset)]
  const japanese = requested.filter((c) => /[　-ヿ㐀-鿿！？]/.test(c))
  assert.deepEqual(
    game.filter((c) => !subset.includes(c)),
    [],
    'Liste incomplète dans glyphes.txt'
  )
  const sources = {
    'dela-gothic-one': 'DelaGothicOne-Regular',
    'm-plus-rounded-1c-bold': 'MPLUSRounded1c-Bold',
    'm-plus-rounded-1c-regular': 'MPLUSRounded1c-Regular',
    'yuji-syuku': 'YujiSyuku-Regular'
  }
  const fonts = []
  for (let a of entries.values()) {
    if (a.type !== 'font') continue
    const face = fontkit.create(read(a.path))
    const original = sources[path.basename(a.path, '.woff2')]
    const source = fontkit.create(read(path.join(SRC, 'fonts', original + '.ttf')))
    const missing = (font, c) => !font.hasGlyphForCodePoint(c.codePointAt(0))
    const misses = requested.filter((c) => missing(face, c))
    assert.deepEqual(
      misses,
      requested.filter((c) => missing(source, c)),
      a.path + ' · écart entre la source et le WOFF2'
    )
    assert.deepEqual(
      japanese.filter((c) => missing(face, c)),
      [],
      a.path
    )
    for (const c of game) {
      if (missing(face, c) || c === '\ufe0f') continue
      const glyph = face.glyphForCodePoint(c.codePointAt(0))
      assert(glyph.id && glyph.path.commands.length, a.path + ' · glyphe vide ' + c)
      const originalGlyph = source.glyphForCodePoint(c.codePointAt(0))
      assert.equal(glyph.advanceWidth, originalGlyph.advanceWidth, a.path + ' · chasse modifiée ' + c)
      assert(glyph.path.toSVG() === originalGlyph.path.toSVG(), a.path + ' · tracé modifié ' + c)
    }
    assert(face.characterSet.length < 700, a.path)
    const missingLatin = misses.filter((c) => !game.includes(c))
    const gameFallback = game.filter((c) => c !== '\ufe0f' && missing(face, c))
    fonts.push({
      file: a.path,
      glyphs: face.characterSet.length,
      japaneseVerified: japanese.length,
      requested: game.length,
      gameGlyphs: game.filter((c) => c !== '\ufe0f' && !missing(face, c)).length,
      gameFallback,
      selectors: game.filter((c) => c === '\ufe0f').map(() => 'U+FE0F'),
      latinFallback: missingLatin
    })
  }
  assert.equal(fonts.length, Object.keys(sources).length)
  return fonts
}

export function verifyAudio(need, entries) {
  const index = get('audio/catalog.json'),
    checked = get(path.join(SRC, 'reports/audio.json'))
  assert.equal(index.sampleRate, 48000)
  assert.deepEqual(index.codecs, { ogg: 'opus', mp3: 'mp3' })
  const groups = index.groups,
    keys = new Set(),
    sourceFiles = new Set(),
    decoded = new Set()
  const totals = Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length]))
  assert.deepEqual(totals, { score: 9, toys: 23, foley: 19, cats: 32, moshi: 5 })
  assert.deepEqual(totals, checked.groups)
  let sum = 0,
    samples = 0,
    loops = 0
  for (const row of Object.values(groups).flat()) {
    const id = row.family + '/' + row.id
    assert(!keys.has(id))
    keys.add(id)
    const ref = checked.tracks.find((t) => t.family === row.family && t.id === row.id)
    assert(ref && ref.samples === row.samples && ref.loop === row.loop, id)
    assert(Math.abs(row.samples / 48000 - row.duration) < 1e-6, id)
    samples += row.samples
    loops += Number(row.loop)
    if (row.family === 'toys') assert(get('guns/catalog.json')[row.frame], id)
    for (let encoding of ['mp3', 'ogg']) {
      assert.equal(row[encoding], id + '.' + encoding)
      const f = need('audio/' + row[encoding]),
        log = ref[encoding]
      assert.equal(f.type, 'audio')
      assert.equal(f.phase, 4)
      assert.equal(f.sha256, log.sha256, f.path + ' doit être décodé à nouveau')
      assert(log.peak > 0.015 && log.peak < 0.96)
      if (row.loop) assert(log.seam < 0.026 && log.boundaryRms > 0.00026)
      sum += f.bytes
      decoded.add(log.pcmSha256)
      sourceFiles.add(f.path)
    }
  }
  assert.equal(keys.size, 88)
  assert.equal(sourceFiles.size, 176)
  assert.equal(decoded.size, 176)
  assert.equal([...entries.values()].filter((a) => a.type === 'audio').length, 176)
  assert.equal(sum, checked.bytes)
  assert.equal(loops, checked.loops)
  assert.equal(Math.round(samples / 48) / 1000, checked.totalSeconds)
  const { tracks, ...summary } = checked
  return summary
}
