import { preview, CACHE, sheet, OUT } from '../art/core.mjs'
import { readdirSync } from 'node:fs'
import path from 'node:path'
let filter = process.argv.slice(2)
let files = readdirSync(path.join(OUT, 'mockups'))
  .filter((x) => x.endsWith('.png') && (!filter.length || filter.some((k) => x.includes(k))))
  .map((x) => 'mockups/' + x)
for (let f of files) await preview(f, Number(process.env.WIDTH || 812), path.basename(f, '.png'))
if (files.length) await sheet(files, path.join(CACHE, 'screens.png'), 2, 540, 308, '#19192E', 4)
