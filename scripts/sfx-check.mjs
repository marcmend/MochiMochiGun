// Vérifie le sound design : chaque arme déclenche son son de tir et son son d'impact (window.__mmgSfxLog, dev).
// Usage : node scripts/sfx-check.mjs [url]   (serveur de dev Vite requis)
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? process.env.MMG_URL ?? 'https://localhost:5173/';
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--use-gl=angle', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1' });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
await page.goto(url);
await page.waitForFunction(() => window.__mmg?.scene.isActive('Title'));
// Laisse le temps aux effets d'être téléchargés + décodés en arrière-plan
await page.waitForFunction(() => (window.__mmgSfxLog?.loaded ?? 0) >= 58, null, { timeout: 20000 }).catch(() => undefined);
await page.evaluate(() => window.__mmg.scene.getScene('Title').scene.start('Battle', {
  players: [{ name: 'A', catId: 'maine-coon' }, { name: 'B', catId: 'siamese' }],
  arenaId: 'shrine-torii',
}));
await page.waitForTimeout(1500);

const ids = ['bazooka-pelote', 'sniper-laser', 'canon-sonique', 'smg-griffes', 'kunai-gun', 'lance-daruma', 'canon-tengu', 'mochi-blaster', 'gatling-avalanche', 'railgun-miaou', 'mega-nyaa-boom', 'akimbo-sauvage',
  'lance-grenades-croquettes', 'pistolets-paillettes', 'fusil-plumeau', 'blaster-ankh', 'canon-sumo', 'revolver-imperial', 'harpon-calin', 'canon-des-momies'];
const impactOf = {
  'bazooka-pelote': 'impact-pelote', 'sniper-laser': 'impact-laser', 'canon-sonique': 'impact-sonic', 'smg-griffes': 'impact-griffe',
  'kunai-gun': 'impact-kunai', 'lance-daruma': 'impact-daruma', 'canon-tengu': 'impact-tengu', 'mochi-blaster': 'impact-mochi',
  'gatling-avalanche': 'impact-pelote', 'railgun-miaou': 'impact-railgun', 'mega-nyaa-boom': null, 'akimbo-sauvage': 'impact-griffe',
  'lance-grenades-croquettes': 'impact-croquette', 'pistolets-paillettes': 'impact-paillette', 'fusil-plumeau': 'impact-plume',
  'blaster-ankh': 'impact-ankh', 'canon-sumo': 'impact-sumo', 'revolver-imperial': 'impact-paillette', 'harpon-calin': 'impact-harpon',
  'canon-des-momies': 'impact-momies',
};
const rows = [];
for (const w of ids) {
  const before = await page.evaluate(() => JSON.parse(JSON.stringify(window.__mmgSfxLog.played)));
  await page.evaluate((weapon) => {
    const b = window.__mmg.scene.getScene('Battle');
    const me = b.cats[0];
    const foe = b.cats[1];
    // Chaque arme tire depuis un point d'apparition différent (les cratères ne s'empilent pas ; le Canon Sumo
    // emporte le tireur), PV pleins, sans vent, tir tendu vers le sol en direction du centre de l'arène.
    window.__shot = (window.__shot ?? -1) + 1;
    const sp = b.terrain.spawns[window.__shot % b.terrain.spawns.length];
    const gy = b.terrain.groundBelow(sp[0], sp[1] - 120) ?? sp[1];
    Object.assign(me, { x: sp[0], y: gy, vx: 0, vy: 0, grounded: true, knocked: false, parachute: false, riding: false, hp: 100, dying: false, deathDone: false, omamori: 3, eliminated: false });
    me.container.setVisible(true).setDepth(20);
    b.match.wind = 0;
    me.aimAngle = Math.atan2(0.6, Math.sign(1280 - me.x) || 1);
    b.combat.fire(me, weapon, 0.75);
  }, w);
  // attend la fin du tir (projectiles + rafales)
  await page.waitForFunction(() => !window.__mmg.scene.getScene('Battle').combat.busy, null, { timeout: 12000 }).catch(() => undefined);
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => JSON.parse(JSON.stringify(window.__mmgSfxLog.played)));
  const diff = Object.fromEntries(Object.entries(after).map(([k, v]) => [k, v - (before[k] ?? 0)]).filter(([, v]) => v > 0));
  const fire = diff[`fire-${w}`] ?? 0;
  const imp = impactOf[w] ? diff[impactOf[w]] ?? 0 : '-';
  rows.push({ weapon: w, fire, impact: imp, sons: Object.keys(diff).join(' ') });
}
console.table(rows);
const log = await page.evaluate(() => window.__mmgSfxLog);
console.log('effets chargés :', log.loaded);
const missing = rows.filter((r) => !r.fire || r.impact === 0).map((r) => r.weapon);
console.log(missing.length ? `MANQUANTS : ${missing.join(', ')}` : 'OK : chaque arme a joué son tir et son impact');
console.log('--- erreurs ---\n' + (errors.join('\n') || '(aucune)'));
await browser.close();
process.exit(missing.length || errors.length ? 1 : 0);
