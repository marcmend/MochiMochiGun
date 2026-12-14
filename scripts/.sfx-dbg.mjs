import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })).newPage();
page.on('console', (m) => console.log('[console]', m.type(), m.text().slice(0, 200)));
await page.goto('http://localhost:5199/');
await page.waitForFunction(() => window.__mmg?.scene.isActive('Title'));
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(3000);
  console.log(await page.evaluate(() => ({ loaded: window.__mmgSfxLog?.loaded, inCache: window.__mmg.cache.audio.getKeys().filter((k) => k.startsWith('sfx-')).length, music: window.__mmg.cache.audio.getKeys().filter((k) => k.startsWith('music-')).length })));
}
await browser.close();
