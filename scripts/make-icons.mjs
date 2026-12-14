// Génère des icônes et une image de partage PROVISOIRES à partir du Moshi dessiné par le jeu.
// Elles seront remplacées par les livrables de l'agent artistique (brief §8.7).
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const dir = 'public/assets/branding';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, userAgent: 'iPhone Mobile' })).newPage();
await page.goto((process.env.MMG_URL ?? 'http://localhost:5173/'));
await page.waitForFunction(() => window.__mmg?.scene.isActive('Title'));
const files = await page.evaluate(async () => {
  await document.fonts.load('bold 46px "M PLUS Rounded 1c"', 'Rejoins ma partie !');
  const src = window.__mmg.textures.get('moshi').getSourceImage();
  const out = {};
  const icon = (size, pad, round) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d');
    x.fillStyle = '#E63A2E';
    if (round) { x.beginPath(); x.roundRect(0, 0, size, size, size * 0.22); x.fill(); } else x.fillRect(0, 0, size, size);
    const s = size * (1 - pad * 2);
    x.drawImage(src, 0, 0, 512, 400, size * pad, size * pad + s * 0.06, s, s * 400 / 512);
    return c.toDataURL('image/png');
  };
  out['icon-512.png'] = icon(512, 0.06, false);
  out['icon-192.png'] = icon(192, 0.06, false);
  out['icon-maskable-512.png'] = icon(512, 0.16, false);
  out['apple-touch-icon.png'] = icon(180, 0.06, false);
  out['favicon-32.png'] = icon(32, 0.02, true);
  // Image de partage 1200×630
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 630); g.addColorStop(0, '#3b2a6b'); g.addColorStop(0.6, '#d4628a'); g.addColorStop(1, '#ffb38a');
  x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
  x.drawImage(src, 40, 90, 512, 512);
  x.textAlign = 'center'; x.lineJoin = 'round';
  const txt = (t, y, font, fill, stroke, w) => { x.font = font; x.lineWidth = w; x.strokeStyle = stroke; x.strokeText(t, 860, y); x.fillStyle = fill; x.fillText(t, 860, y); };
  txt('モシモシ・ガン', 200, '84px "Dela Gothic One"', '#F5EBDC', '#1B1B2F', 16);
  txt('MOSHI MOSHI GUN', 290, '50px "Dela Gothic One"', '#E63A2E', '#1B1B2F', 12);
  txt('Rejoins ma partie !', 420, 'bold 46px "M PLUS Rounded 1c"', '#F2C14E', '#1B1B2F', 10);
  txt('Des chats. Des guns. Moshi arbitre.', 500, 'bold 30px "M PLUS Rounded 1c"', '#F5EBDC', '#1B1B2F', 7);
  out['og-image.png'] = c.toDataURL('image/png');
  return out;
});
for (const [name, url] of Object.entries(files)) fs.writeFileSync(`${dir}/${name}`, Buffer.from(url.split(',')[1], 'base64'));
console.log('écrit :', Object.keys(files).join(', '));
await browser.close();
