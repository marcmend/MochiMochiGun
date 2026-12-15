// Test de fumée : parcourt le jeu en émulation mobile paysage et prend des captures.
// Usage : node scripts/smoke.mjs [url] [dossier-captures]
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? process.env.MMG_URL ?? 'https://localhost:5173/'; // serveur de dev en HTTPS (vite.config.ts)
const out = process.argv[3] ?? '/tmp/mmg-shots';
const fs = await import('node:fs');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const ctx = await browser.newContext({
  viewport: { width: 844, height: 390 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  ignoreHTTPSErrors: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));

const wait = (ms) => page.waitForTimeout(ms);
let n = 0;
const shot = async (name) => page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` });
/** Tape aux coordonnées logiques du jeu. */
const tap = async (x, y) => {
  const s = await page.evaluate(() => window.__mmg.scale.displayScale.x);
  await page.touchscreen.tap(x / s, y / s);
};

/** Cartes du menu principal (MenuScene : grille 2×2 de 340×224, calée à droite). */
const menuCard = (W, col, row) => {
  const gridR = W - Math.max(48, (W - 1280) / 2 - 40);
  return [gridR - 704 + 170 + col * 364, 302 + row * 248];
};
const scene = (key) => page.evaluate((k) => window.__mmg.scene.isActive(k), key);

await page.goto(url);
await page.waitForFunction(() => window.__mmg && window.__mmg.scene.isActive('Title'), null, { timeout: 15000 });
await wait(800);
await shot('title');
const W = await page.evaluate(() => window.__mmg.scale.width);
console.log('largeur logique', W);
await tap(W / 2, 400);
await wait(700);
await shot('menu');
await tap(...menuCard(W, 0, 0)); // Jouer en local
await wait(500);
await shot('setup-count');
await tap(W / 2 - 3 * (Math.min(170, (1200 - 16 * 6) / 7) + 16), 372); // 2 joueurs (1re des 7 cartes de SetupScene.stepCount)
await wait(500);
await shot('pick-p1');
// joueur 1 choisit l'Oriental (3e portrait ; 8 chats → 2 rangées de 4 : SetupScene.stepPick)
const ox = (W - 1280) / 2;
const portrait = (i) => tap(ox + 894.5 + ((i % 4) - 1.5) * 124, 192 + Math.floor(i / 4) * 112);
await portrait(2);
await wait(300);
await shot('pick-p1-oriental');
await tap(ox + 895, 642); // Valider
await wait(400);
await shot('pass-phone');
await tap(ox + 640, 634); // C'est à moi !
await wait(400);
await portrait(3); // Bengal
await wait(200);
await tap(ox + 895, 642);
await wait(600);
if (await scene('Arena')) {
  await shot('arena');
  await tap(ox + 640, 642); // Valider (arène par défaut)
}
await wait(1500);
await shot('intro-moshi');
await wait(2500);
await shot('intro-fighter');
await tap(W / 2, 360); // passer
await page.waitForFunction(() => window.__mmg.scene.isActive('Battle'), null, { timeout: 8000 });
await wait(1500);
await shot('battle-banner');
await tap(W / 2, 360);
await wait(700);
await shot('battle-play');

// Visée : tirer en arrière depuis le chat actif
const aim = await page.evaluate(() => {
  const b = window.__mmg.scene.getScene('Battle');
  const c = b.current; const cam = b.cameras.main;
  return { x: (c.cx - cam.worldView.x) * cam.zoom, y: (c.cy - cam.worldView.y) * cam.zoom, facing: c.facing, state: b.state };
});
console.log('chat actif (écran logique)', aim);
const s = await page.evaluate(() => window.__mmg.scale.displayScale.x);
const cdp = await ctx.newCDPSession(page);
const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x / s, y: y / s }] });
await touch('touchStart', aim.x, aim.y);
for (let i = 1; i <= 10; i++) await touch('touchMove', aim.x - aim.facing * 18 * i, aim.y + 12 * i);
await wait(200);
await shot('battle-aiming');
await touch('touchEnd', 0, 0);
await wait(600);
await shot('battle-flying');
await wait(3500);
await shot('battle-after');
const st = await page.evaluate(() => {
  const b = window.__mmg.scene.getScene('Battle');
  return { state: b.state, cats: b.cats.map((c) => ({ id: c.def.id, x: Math.round(c.x), y: Math.round(c.y), hp: Math.ceil(c.hp), om: c.omamori })) };
});
console.log('état', JSON.stringify(st));
console.log('--- erreurs console ---\n' + (errors.join('\n') || '(aucune)'));
await browser.close();
