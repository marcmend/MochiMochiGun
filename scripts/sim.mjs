// Simulation d'une partie complète avec des joueurs automatiques (tirs, armes variées, Hissatsu).
// Vérifie : éjections, K.O. (PV à 0, mort « à la Mario »), Jugements, cut-in, fin de partie, erreurs console.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const out = process.env.MMG_SIM_OUT ?? '/tmp/mmg-sim';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-gl=angle'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1' });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message + '\n' + e.stack));
const tricks = [];
page.on('console', (m) => { if (m.text().startsWith('[trick]')) tricks.push(m.text()); });
await page.goto((process.env.MMG_URL ?? 'https://localhost:5173/'));
await page.waitForFunction(() => window.__mmg?.scene.isActive('Title'));
// Chats de la partie (2 à 8) : MMG_SIM_CATS=british-shorthair,persian,ragdoll,sphynx (défaut : les 4 chats d'origine),
// ou MMG_SIM_CATS=8 pour les 8 chats. MMG_SIM_ARENA choisit l'arène (défaut shrine-torii).
const ALL_CATS = ['maine-coon', 'siamese', 'oriental', 'bengal', 'british-shorthair', 'persian', 'ragdoll', 'sphynx'];
const catsEnv = process.env.MMG_SIM_CATS ?? '4';
const simCats = /^\d+$/.test(catsEnv) ? ALL_CATS.slice(0, Math.max(2, Math.min(8, Number(catsEnv)))) : catsEnv.split(',').slice(0, 8);
await page.evaluate(([cats, arenaId]) => window.__mmg.scene.getScene('Title').scene.start('Battle', {
  players: cats.map((catId, i) => ({ name: ['Aki', 'Ben', 'Chloé', 'Dai', 'Emi', 'Fumi', 'Gin', 'Hana'][i], catId })),
  arenaId,
}), [simCats, process.env.MMG_SIM_ARENA ?? 'shrine-torii']);
await page.waitForTimeout(1200);
const shots = new Set();
let n = 0;
const shot = async (name) => { if (shots.has(name)) return; shots.add(name); await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` }); };
const t0 = Date.now();
let turns = 0;
let lastOm;
let kos = 0;
const koSeen = new Set();
// Budget de temps (ms) : une partie à 4 chats dure parfois plus de 2 min 30 (MMG_SIM_MS pour l'ajuster)
while (Date.now() - t0 < Number(process.env.MMG_SIM_MS ?? 260000)) {
  const st = await page.evaluate(() => {
    const g = window.__mmg;
    if (g.scene.isActive('Result')) return { result: true };
    const b = g.scene.getScene('Battle');
    const hud = g.scene.getScene('Hud');
    const dying = b.cats?.find((c) => c.dying && !c.eliminated);
    return {
      state: b.state, overlay: !!hud.overlay, round: b.match?.round, alive: b.match?.alive.length, om: b.cats?.reduce((n, c) => n + c.omamori, 0),
      dying: dying ? { id: dying.def.id, key: `${dying.def.id}-${dying.omamori}` } : null,
    };
  });
  if (st.dying && kos < 2 && !koSeen.has(st.dying.key)) {
    koSeen.add(st.dying.key);
    // Mort « à la Mario » : pose figée, puis chute à travers le décor
    kos++;
    await shot(`ko${kos}-a-${st.dying.id}`);
    await page.waitForTimeout(450);
    await shot(`ko${kos}-b-${st.dying.id}`);
    await page.waitForTimeout(450);
    await shot(`ko${kos}-c-${st.dying.id}`);
    continue;
  }
  if (st.result) { await page.waitForTimeout(1500); await shot('result'); break; }
  if (st.om !== undefined && lastOm !== undefined && st.om < lastOm) { await page.waitForTimeout(350); await shot('ringout'); }
  lastOm = st.om ?? lastOm;
  if (st.state === 'judgment') { await page.waitForTimeout(600); await shot('judgment-' + st.round); }
  if (st.state === 'banner' && st.overlay) {
    await page.waitForTimeout(350);
    await page.touchscreen.tap(422, 195);
  }
  if (st.state === 'play') {
    turns++;
    const info = await page.evaluate((turn) => {
      const b = window.__mmg.scene.getScene('Battle');
      const me = b.current;
      const foes = b.cats.filter((c) => c.alive && c !== me);
      const t = foes.sort((a, z) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(z.x - me.x, z.y - me.y))[0];
      // Accélère la partie : les PV des autres baissent (sans les achever : les K.O. viennent des tirs)
      for (const c of b.cats) if (c !== me && !c.dying) c.hp = Math.max(Math.min(c.hp, 10), c.hp - 22);
      if (turn === 2) me.sakura = 100;
      const ws = b.turn.weapons;
      const w = ws.includes(me.def.ultimate) ? me.def.ultimate : ws[turn % ws.length];
      b.selectWeapon(w);
      const dx = t.x - me.x;
      me.aimAngle = Math.atan2(-Math.abs(dx) * 0.6, dx);
      const power = Math.min(1, 0.45 + Math.abs(dx) / 2600 + Math.random() * 0.15);
      return { me: me.def.id, weapon: w, power, ult: w === me.def.ultimate };
    }, turns);
    if (info.ult) {
      await page.evaluate((p) => window.__mmg.scene.getScene('Battle').fire(p), info.power);
      await page.waitForTimeout(500);
      await shot('cutin-' + info.weapon);
      await page.waitForTimeout(1200);
      await shot('ult-effect-' + info.weapon);
    } else {
      await page.evaluate((p) => window.__mmg.scene.getScene('Battle').fire(p), info.power);
      await page.waitForTimeout(900);
      await shot('shot-' + info.weapon);
    }
  }
  await page.waitForTimeout(250);
}
const music = await page.evaluate(() => window.__mmg.sound.getAllPlaying().map((x) => x.key));
console.log('musique en cours', music);
const final = await page.evaluate(() => {
  const b = window.__mmg.scene.getScene('Battle');
  return { result: window.__mmg.scene.isActive('Result'), round: b.match.round, cats: b.cats.map((c) => `${c.def.id}:${c.omamori}om/${Math.ceil(c.hp)}pv${c.eliminated ? ' ✗' : ''}`) };
});
console.log('tours joués', turns, JSON.stringify(final));
console.log('captures :', [...shots].join(', '));
console.log(`--- bonus de trajectoire (${tricks.length}) ---\n` + (tricks.join('\n') || '(aucun)'));
// Sons joués (relevé dev de src/audio/sfx.ts)
const sfx = await page.evaluate(() => window.__mmgSfxLog ?? null);
if (sfx) console.log(`--- sons joués (${sfx.loaded} chargés) ---\n` + Object.entries(sfx.played).sort().map(([k, v]) => `${k}×${v}`).join('  '));
console.log('--- erreurs ---\n' + (errors.join('\n') || '(aucune)'));
await browser.close();
