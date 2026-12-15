import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { SRC, CACHE, OUT, render, get, write, json, cap } from '../art/core.mjs'
import { sha } from '../tools/manifest.mjs'
const technique = process.argv.includes('--melee')
const sequence = await import(technique ? './melee.mjs' : './sequence.mjs')
const { frame } = sequence
const spec = technique ? sequence.spec : get(path.join(SRC, 'motion', 'entree.json'))
const film = technique ? 'melee' : 'entree'
const {
  fps,
  frames,
  size: [width, height]
} = spec
const sampleRate = 48000,
  unit = sampleRate / fps,
  total = frames * unit
const dest = path.join(SRC, 'previews', film + '.mp4')
fs.mkdirSync(CACHE, { recursive: true })
const tmp = fs.mkdtempSync(path.join(CACHE, 'motion-'))
const output = path.join(tmp, 'sequence.mp4'),
  audio = path.join(tmp, 'mix.f32')
const ff = (args) =>
  execFileSync('ffmpeg', ['-hide_banner', '-v', 'error', '-nostdin', ...args], { maxBuffer: 48 * 1024 * 1024 })
const sources = new Map()
function track(id) {
  if (!sources.has(id)) {
    const file = path.join(OUT, 'audio', id + '.ogg')
    const b = ff(['-i', file, '-f', 'f32le', '-ac', '2', '-ar', String(sampleRate), '-'])
    sources.set(id, new Float32Array(b.buffer, b.byteOffset, b.length / 4))
  }
  return sources.get(id)
}
function mixAudio() {
  const bed = track('score/battle-shrine')
  const mix = new Float32Array(total * 2)
  // La musique s'efface au moment du cri, du gong et de l'entrée des joueurs.
  const gains = technique
    ? [
        [0, 0.06],
        [9, 0.31],
        ...spec.segments.flatMap(({ start }) => [
          [start + 15, 0.31],
          [start + 24, 0.185],
          [start + 46, 0.27],
          [start + 84, 0.33],
          [start + 99, 0.18],
          [start + 132, 0.3],
          [start + 169, 0.31]
        ]),
        [frames, 0]
      ]
    : [
        [0, 0.22],
        [25, 0.34],
        [49, 0.33],
        [59, 0.21],
        [116, 0.26],
        [135, 0.39],
        [180, 0.27],
        [219, 0.37],
        [266, 0.27],
        [312, 0.38],
        [409, 0.34],
        [451, 0.28],
        [468, 0.075],
        [522, 0.08],
        [553, 0.22],
        [578, 0.34],
        [716, 0.37],
        [751, 0.39],
        [772, 0.27],
        [791, 0.13],
        [800, 0]
      ]
  let j = 0
  for (let i = 0; i < total; i++) {
    const f = i / unit
    while (gains[j + 1][0] < f) j++
    const [a, k] = gains[j],
      [b, l] = gains[j + 1]
    const g = k + ((l - k) * (f - a)) / (b - a)
    for (let c = 0; c < 2; c++) mix[i * 2 + c] = bed[i * 2 + c] * g
  }
  for (let [id, start, gain] of spec.sounds) {
    const voice = track(id)
    const pos = start * unit
    let pan = id.startsWith('cats/')
      ? id.includes('maine')
        ? -0.26
        : 0.26
      : id === 'foley/land'
        ? start === 611
          ? -0.35
          : 0.35
        : 0
    for (let i = 0; i < Math.min(voice.length / 2, total - pos); i++) {
      mix[(i + pos) * 2] += voice[i * 2] * gain * (1 - pan)
      mix[(i + pos) * 2 + 1] += voice[i * 2 + 1] * gain * (1 + pan)
    }
  }
  let peak = 0
  for (let i = 0; i < mix.length; i++) {
    const v = Math.tanh(mix[i] * 1.18) * cap(i / 192, 0, 1) * cap((mix.length - 1 - i) / 5200, 0, 1)
    peak = Math.max(peak, Math.abs(v))
    mix[i] = v
  }
  const factor = 0.864 / peak
  for (let i = 0; i < mix.length; i++) mix[i] *= factor
  write(audio, Buffer.from(mix.buffer))
  console.log('Pistes', sources.size, 'événements', spec.sounds.length, 'crête', peak)
}
async function renderFilm() {
  const pathOut = path.dirname(dest)
  fs.mkdirSync(pathOut, { recursive: true })
  const ffmpeg = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-nostdin',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-video_size',
      width + 'x' + height,
      '-framerate',
      String(fps),
      '-i',
      'pipe:0',
      '-f',
      'f32le',
      '-ac',
      '2',
      '-ar',
      String(sampleRate),
      '-i',
      audio,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-vf',
      'scale=iw:ih:out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '16',
      '-tune',
      'animation',
      '-threads',
      '4',
      '-g',
      '120',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-metadata',
      'title=' + spec.name,
      '-movflags',
      '+faststart',
      output
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] }
  )
  const done = once(ffmpeg, 'close')
  try {
    for (let start = 0; start < frames; start += 4) {
      const batch = Array.from({ length: Math.min(4, frames - start) }, (_, k) => start + k)
      const pics = await Promise.all(
        batch.map((i) => render(width, height, frame(i), { vb: [0, 0, 1280, 720], crisp: false }))
      )
      for (let [k, { data }] of pics.entries()) {
        if (start % 100 === 0 && k === 0) console.log(start, '/', frames)
        // Toute transparence indiquerait une fuite de décor entre deux plans.
        for (let i = 3; i < data.length; i += 4)
          if (data[i] !== 255) throw Error('Pixel transparent à la frame ' + (start + k) + ' · ' + (i - 3) / 4)
        if (!ffmpeg.stdin.write(data)) await once(ffmpeg.stdin, 'drain')
      }
    }
  } finally {
    ffmpeg.stdin.end()
    await done
  }
  const [status] = await done
  assert.equal(status, 0)
  const info = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_streams', '-of', 'json', output])
  )
  const [v, s] = info.streams
  assert.equal(v.width, width)
  assert.equal(v.height, height)
  assert.equal(+v.nb_read_frames, frames)
  assert.equal(v.r_frame_rate, fps + '/1')
  assert.equal(s.channels, 2)
  assert.equal(+s.sample_rate, sampleRate)
  assert(Math.abs(Number(s.duration) - frames / fps) < 0.025)
  ff(['-xerror', '-i', output, '-map', '0', '-f', 'null', '-'])
  const proof = {
    file: 'previews/' + film + '.mp4',
    width,
    height,
    fps,
    frames: +v.nb_read_frames,
    duration: +v.duration,
    format: v.codec_name,
    pixels: v.pix_fmt,
    sound: s.codec_name,
    rate: +s.sample_rate,
    channels: s.channels,
    bytes: fs.statSync(output).size,
    sha256: sha(fs.readFileSync(output))
  }
  fs.renameSync(output, dest)
  console.log(proof)
  if (technique) proof.timeline = spec
  json(path.join(SRC, 'reports', (technique ? 'motion-melee' : 'motion') + '.json'), proof)
}
try {
  mixAudio()
  await renderFilm()
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
