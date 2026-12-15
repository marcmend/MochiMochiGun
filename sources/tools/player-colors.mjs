import assert from 'node:assert/strict'
import { get, pngRead, playerColors, players, render, I } from '../art/core.mjs'
import { baseCard, marker, outside } from '../art/hud.mjs'
export const labels = ['Rouge', 'Bleu', 'Vert', 'Jaune', 'Violet', 'Rose', 'Orange', 'Turquoise']
export const variants = [
  ['player-card', '', 440, 144, (i) => baseCard(i, false)],
  ['player-card', '_active', 440, 144, (i) => baseCard(i, true)],
  ['marker', '', 76, 52, marker],
  ['offscreen', '', 144, 128, outside]
]
const rgb = (hex) => Number.parseInt(hex.substring(1) + 'ff', 16)
function luminance(hex) {
  const values = hex
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
  const [r, g, b] = values.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export async function verifyColors(dim) {
  const colors = Object.keys(playerColors)
  assert.deepEqual(colors, ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange', 'teal'])
  assert.deepEqual(players, ['#E63A2E', '#2F80ED', '#27AE60', '#F2C14E', '#9B51E0', '#FF8FB1', '#FF8A3D', '#2EC4B6'])
  assert.deepEqual(get('ui/hud/hud.json').colors, players)
  const summary = colors.map((name, i) => ({
    name,
    hex: players[i],
    contrastWithInk: +((luminance(players[i]) + 0.05) / (luminance(I) + 0.05)).toFixed(2),
    files: 0
  }))
  for (const [type, ending, w, h, draw] of variants) {
    const key = (id) => 'ui/hud/' + type + '_' + id + ending + '.png'
    const blue = (await pngRead(key('blue'))).data,
      red = (await pngRead(key('red'))).data
    for (const [i, name] of colors.entries()) {
      const file = key(name)
      dim(file, w, h)
      const sprite = (await pngRead(file)).data
      const master = await render(w, h, draw(i), { vb: [0, 0, w / 2, h / 2], crisp: true })
      assert(sprite.equals(master.data), file + ' · le gabarit vectoriel a changé')
      const target = rgb(players[i]),
        reference = rgb(playerColors.blue)
      let paint = 0
      for (let j = 0; j < sprite.length; j += 4) {
        const src = blue.readUInt32BE(j),
          out = sprite.readUInt32BE(j)
        assert.equal(sprite[j + 3], blue[j + 3], file)
        if (src === red.readUInt32BE(j)) assert.equal(out, src, file)
        if (src === reference) {
          assert.equal(out, target, file)
          paint++
        }
      }
      assert(paint > 600, file)
      summary[i].files++
    }
  }
  return summary
}
