import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { CACHE, SRC, OUT } from '../art/core.mjs'
fs.mkdirSync(CACHE, { recursive: true })
const dest = fs.mkdtempSync(path.join(CACHE, 'prototype-'))
const emit = (...args) =>
  execFileSync(process.execPath, args, {
    cwd: SRC,
    stdio: 'inherit',
    env: { ...process.env, SCREENS: '', ART_OUTPUT: dest, PHASE: '1' }
  })
try {
  fs.cpSync(path.join(OUT, 'fonts'), path.join(dest, 'fonts'), { recursive: true })
  emit('build.mjs')
  emit('tools/verify.mjs')
  emit('tools/package.mjs', 'prototype')
} finally {
  fs.rmSync(dest, { recursive: true, force: true })
}
