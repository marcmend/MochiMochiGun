// Vérifie que les polices locales (public/assets/fonts) couvrent tous les caractères du jeu.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const chars = fs.readFileSync('src/config/jpChars.ts', 'utf8').match(/JP_CHARS = "(.*)"/)[1] + 'ÀÉÈéèêàçù%!?';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage();
await page.goto(process.argv[2] ?? 'http://localhost:5173/assets/manifest.json');
const res = await page.evaluate(async (chars) => {
  const fonts = { dela: 'dela-gothic-one.woff2', mplus: 'm-plus-rounded-1c-bold.woff2', yuji: 'yuji-syuku.woff2' };
  const out = {};
  for (const [k, file] of Object.entries(fonts)) {
    const f = new FontFace(`T_${k}`, `url(/assets/fonts/${file})`);
    await f.load(); document.fonts.add(f);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
    const img = (font, ch) => { x.clearRect(0, 0, 64, 64); x.font = font; x.fillText(ch, 4, 52); return x.getImageData(0, 0, 64, 64).data.join(''); };
    const missing = [];
    for (const ch of chars) {
      if (/\p{Extended_Pictographic}/u.test(ch) || ch.trim() === '') continue;
      if (img(`48px T_${k}, LastResort`, ch) === img('48px LastResort', ch)) missing.push(ch);
    }
    out[k] = missing.join('');
  }
  return out;
}, chars);
console.log(res);
await browser.close();
