// Test de fumée du mode EN LIGNE : deux téléphones (deux contextes Chrome) dans le même salon,
// puis capacité du serveur (8 joueurs, 9e refusé) et une partie à MMG_NET_CLIENTS téléphones (8 par défaut).
// - lance un serveur de salons de test (port 2598) ;
// - A crée un salon, B le rejoint via le lien ?room=CODE (comme le QR code) ;
// - les deux choisissent leur chat, A lance la partie, les deux arrivent au combat ;
// - A (hôte) tire : B doit voir le cratère (terrains identiques) et le changement de tour ;
// - B tire à son tour (commande relayée à l'hôte) : A doit voir le cratère et le tour revenir.
// Usage : node scripts/net-smoke.mjs [url]   (serveur Vite déjà lancé, par défaut https://localhost:5173/)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? process.env.MMG_URL ?? 'https://localhost:5173/'; // serveur de dev en HTTPS (vite.config.ts)
const WS_PORT = Number(process.env.MMG_TEST_PORT ?? 2598);
const out = '/tmp/mmg-net';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// --- serveur de salons de test ---
const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(root, 'server/index.ts')], {
  env: { ...process.env, MMG_PORT: String(WS_PORT) },
  stdio: ['ignore', 'pipe', 'pipe'],
});
const serverLog = [];
server.stdout.on('data', (d) => serverLog.push(...String(d).trim().split('\n')));
server.stderr.on('data', (d) => serverLog.push(...String(d).trim().split('\n')));
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('serveur de salons : pas démarré')), 5000);
  server.stdout.on('data', (d) => { if (String(d).includes('en écoute')) { clearTimeout(t); resolve(); } });
  server.on('exit', (c) => reject(new Error(`serveur arrêté (${c})`)));
});

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const errors = [];
let failed = false;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failed = true;
};

async function phone(label) {
  const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    ignoreHTTPSErrors: true, // certificat auto-signé du serveur de dev
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${label}] [pageerror] ${e.message}`));
  const cdp = await ctx.newCDPSession(page);
  let n = 0;
  const api = {
    page,
    label,
    wait: (ms) => page.waitForTimeout(ms),
    eval: (fn, arg) => page.evaluate(fn, arg),
    scale: () => page.evaluate(() => window.__mmg.scale.displayScale.x),
    width: () => page.evaluate(() => window.__mmg.scale.width),
    async tap(x, y) {
      const s = await api.scale();
      await page.touchscreen.tap(x / s, y / s);
    },
    async touch(type, x, y) {
      const s = await api.scale();
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x / s, y: y / s }] });
    },
    shot: (name) => page.screenshot({ path: `${out}/${label}-${String(++n).padStart(2, '0')}-${name}.png` }),
    until: (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }),
    active: (key) => page.evaluate((k) => window.__mmg.scene.isActive(k), key),
    battle: () => page.evaluate(() => {
      const b = window.__mmg.scene.getScene('Battle');
      const cur = b.current;
      let solid = 0;
      for (const v of b.terrain.mask) solid += v;
      return {
        state: b.state,
        cur: cur ? b.cats.indexOf(cur) : -1,
        round: b.match.round,
        solid,
        cats: b.cats.map((c) => ({ id: c.def.id, x: Math.round(c.x), y: Math.round(c.y), hp: Math.ceil(c.hp), om: c.omamori })),
      };
    }),
  };
  return api;
}

/** Tire depuis le chat actif : doigt posé sur le chat, tiré vers l'arrière et le haut (tir vers l'avant et le bas). */
async function fireFrom(p) {
  const aim = await p.eval(() => {
    const b = window.__mmg.scene.getScene('Battle');
    const c = b.current; const cam = b.cameras.main;
    return { x: (c.cx - cam.worldView.x) * cam.zoom, y: (c.cy - cam.worldView.y) * cam.zoom, facing: c.facing };
  });
  await p.touch('touchStart', aim.x, aim.y);
  for (let i = 1; i <= 10; i++) {
    await p.touch('touchMove', aim.x - aim.facing * 15 * i, aim.y - 9 * i);
    await p.wait(30);
  }
  await p.wait(150);
  await p.shot('aiming');
  await p.touch('touchEnd', 0, 0);
}


/** Cartes du menu principal (MenuScene : grille 2×2 de 340×224, calée à droite). */
const menuCard = (W, col, row) => {
  const gridR = W - Math.max(48, (W - 1280) / 2 - 40);
  return [gridR - 704 + 170 + col * 364, 302 + row * 248];
};
/** Cases « Ton chat » du salon (LobbyScene.renderRoom : 4 colonnes, colonne de droite). */
const lobbyCat = (W, i) => [W / 2 + 445 + ((i % 4) - 1.5) * 82, 380 + Math.floor(i / 4) * 84];
/** Bouton « Lancer la partie » du salon (hôte). */
const lobbyStart = (W) => [W / 2 + 445, 642];

const wsParam = `ws=${encodeURIComponent(`ws://localhost:${WS_PORT}`)}`;
const sep = base.includes('?') ? '&' : '?';
try {
  // ---------------------------------------------------------------- A crée le salon
  const A = await phone('A');
  await A.page.goto(`${base}${sep}desktop=1&${wsParam}`);
  await A.until(() => window.__mmg?.scene.isActive('Title'));
  await A.wait(600);
  let W = await A.width();
  await A.tap(W / 2, 400);
  await A.until(() => window.__mmg.scene.isActive('Menu'));
  await A.wait(400);
  await A.tap(...menuCard(W, 1, 0)); // オンライン — Créer un salon
  // Écran d'entrée : on tape son nom puis Entrée
  await A.page.waitForSelector('#mmg-entry-name', { state: 'visible' });
  await A.shot('entry-create');
  await A.page.fill('#mmg-entry-name', 'Aki');
  await A.page.press('#mmg-entry-name', 'Enter');
  await A.until(() => !!window.__mmgNet?.room?.code);
  const code = await A.eval(() => window.__mmgNet.room.code);
  check(/^[A-Z]{4}$/.test(code), 'A crée un salon', `code ${code}`);
  await A.wait(400);
  // A choisit le Maine Coon (1re carte)
  await A.tap(...lobbyCat(W, 0));
  await A.shot('lobby');

  // ---------------------------------------------------------------- B rejoint via le lien ?room=
  const B = await phone('B');
  await B.page.goto(`${base}${sep}desktop=1&${wsParam}&room=${code}`);
  await B.until(() => window.__mmg?.scene.isActive('Title'));
  await B.wait(600);
  const WB = await B.width();
  await B.tap(WB / 2, 400);
  await B.page.waitForSelector('#mmg-entry-name', { state: 'visible' });
  await B.page.fill('#mmg-entry-name', 'Ben');
  await B.page.press('#mmg-entry-name', 'Enter');
  await B.until(() => window.__mmgNet?.room?.players?.length === 2);
  await B.wait(300);
  await B.tap(...lobbyCat(WB, 2)); // B choisit l'Oriental (3e carte)
  await A.until(() => window.__mmgNet.room.players.length === 2 && window.__mmgNet.room.players[1].catId === 'oriental');
  const players = await A.eval(() => window.__mmgNet.room.players.map((p) => `${p.seat}:${p.name}/${p.catId}`));
  check(players.length === 2 && players[0] === '0:Aki/maine-coon' && players[1] === '1:Ben/oriental', 'B rejoint par le lien ?room= et choisit son chat', players.join(', '));
  await A.shot('lobby-2');
  await B.shot('lobby');

  // ---------------------------------------------------------------- A lance la partie
  W = await A.width();
  await A.tap(...lobbyStart(W)); // 開始! Lancer la partie
  await A.until(() => window.__mmg.scene.isActive('Intro'));
  await B.until(() => window.__mmg.scene.isActive('Intro'));
  check(true, 'les deux téléphones passent à l\'intro');
  await A.wait(800);
  await A.tap(W / 2, 360); // passer l'intro
  await B.tap(WB / 2, 360);
  await A.until(() => window.__mmg.scene.isActive('Battle'));
  await B.until(() => window.__mmg.scene.isActive('Battle'));

  // ---------------------------------------------------------------- tour 1 : A (hôte) joue
  await A.until(() => window.__mmg.scene.getScene('Battle').state === 'play', null, 20000);
  await B.until(() => window.__mmg.scene.getScene('Battle').state === 'play', null, 5000);
  let a = await A.battle();
  let b = await B.battle();
  check(a.cur === 0 && b.cur === 0, 'tour 1 : les deux voient le chat 0 (A) actif', `A=${a.cur} B=${b.cur}`);
  check(a.solid === b.solid, 'terrains identiques au départ', `${a.solid} px solides`);
  const solid0 = a.solid;
  await B.wait(400);
  await B.shot('battle-spectator');
  await A.shot('battle-my-turn');

  // Chiffres de dégâts : compte les popups « -N » rejoués chez B (Fx.damage, via les événements fx)
  await B.eval(() => { const fx = window.__mmg.scene.getScene('Battle').fx; const f = fx.damage; window.__dmgSeen = []; fx.damage = function (...a) { window.__dmgSeen.push(a[2]); return f.apply(this, a); }; });
  await fireFrom(A);
  await A.wait(500);
  await A.shot('shot');
  await B.wait(200);
  await B.shot('sees-shot');
  await A.until(() => { const b = window.__mmg.scene.getScene('Battle'); return b.current && b.cats.indexOf(b.current) === 1 && b.state === 'play'; }, null, 25000);
  await B.until(() => { const b = window.__mmg.scene.getScene('Battle'); return b.current && b.cats.indexOf(b.current) === 1 && b.state === 'play'; }, null, 5000);
  a = await A.battle();
  b = await B.battle();
  check(a.solid < solid0, 'tir de A : cratère chez l\'hôte', `${solid0 - a.solid} px creusés`);
  check(b.solid === a.solid, 'B voit exactement le même cratère', `A=${a.solid} B=${b.solid}`);
  const lost = a.cats.reduce((n, c) => n + (100 - c.hp), 0);
  const seen = await B.eval(() => window.__dmgSeen ?? []);
  if (lost > 0) check(seen.reduce((n, x) => n + x, 0) === lost, 'B voit les chiffres de dégâts du tir de A', `PV perdus ${lost}, popups chez B ${JSON.stringify(seen)}`);
  else console.log('     (tir de A sans dégâts : chiffres non vérifiés)');
  // Sons de combat relayés : B (non-hôte) doit avoir joué le tir et l'impact de A
  const bSfx = await B.eval(() => Object.keys(window.__mmgSfxLog?.requested ?? {}));
  check(bSfx.some((k) => k.startsWith('fire-')) && bSfx.some((k) => k.startsWith('impact-')), 'B entend le tir et l\'impact de A (sons relayés)', bSfx.join(', '));
  check(a.cur === 1 && b.cur === 1, 'changement de tour vu par les deux (chat 1 = B)');
  const posOk = a.cats.every((c, i) => Math.hypot(c.x - b.cats[i].x, c.y - b.cats[i].y) < 4);
  check(posOk, 'positions des chats synchronisées', JSON.stringify({ A: a.cats, B: b.cats }));
  await B.shot('my-turn');

  // ---------------------------------------------------------------- tour 2 : B se déplace au joystick puis donne un coup au corps à corps
  const hudBtn = (p, name) => p.eval((n) => {
    const m = window.__mmg.scene.getScene('Hud').moveUi;
    const b = n === 'melee' ? [...m.meleeBtns.values()].find((x) => x.img.visible) : m[n];
    return { x: b.img.x, y: b.img.y };
  }, name);
  const mvB = await hudBtn(B, 'moveBtn');
  await B.tap(mvB.x, mvB.y);
  await B.wait(250);
  check(await B.eval(() => window.__mmg.scene.getScene('Hud').mode) === 'move', 'B passe en mode Déplacer (bouton 移動)');
  const walk0 = await A.eval(() => { const bt = window.__mmg.scene.getScene('Battle'); return { x: bt.cats[1].x, dir: Math.sign(bt.cats[0].x - bt.cats[1].x) || 1 }; });
  await B.touch('touchStart', 250, 520);
  for (let i = 1; i <= 5; i++) { await B.touch('touchMove', 250 + walk0.dir * 14 * i, 520); await B.wait(20); }
  await B.wait(600);
  await B.touch('touchEnd', 0, 0);
  await B.wait(400);
  const walk1 = await A.eval(() => { const c = window.__mmg.scene.getScene('Battle').cats[1]; return { x: c.x, walk: c.walkDir }; });
  check(Math.abs(walk1.x - walk0.x) > 15 && walk1.walk === 0, 'joystick de B relayé à l\'hôte : son chat marche puis s\'arrête', `${Math.round(walk0.x)} → ${Math.round(walk1.x)}`);
  // L'hôte place le chat de B contre celui de A, tourné vers lui (coup vers le centre de l'arène)
  await B.eval(() => {
    const bt = window.__mmg.scene.getScene('Battle');
    window.__meleeFx = [];
    const f = bt.fx.melee; bt.fx.melee = function (...x) { window.__meleeFx.push(x[4]); return f.apply(this, x); };
    window.__dmgSeen = [];
  });
  const pre = await A.eval(() => {
    const bt = window.__mmg.scene.getScene('Battle'); const foe = bt.cats[0]; const me = bt.cats[1];
    const side = foe.x < 1280 ? -1 : 1;
    const x = foe.x + side * 55;
    const y = bt.terrain.groundBelow(x, foe.y - 150) ?? foe.y;
    Object.assign(me, { x, y, vx: 0, vy: 0, grounded: true, knocked: false });
    me.aimAngle = side < 0 ? -0.4 : Math.PI + 0.4;
    me.kiLeft = me.def.ki;
    return { hp: foe.hp, x: foe.x };
  });
  await B.wait(400);
  const mlB = await hudBtn(B, 'melee');
  await B.tap(mlB.x, mlB.y);
  await A.until(() => window.__mmg.scene.getScene('Battle').meleeUsed, null, 3000).catch(() => undefined);
  await B.wait(1600);
  await B.shot('melee');
  await A.until(() => window.__mmg.scene.getScene('Battle').cats.every((c) => c.settled), null, 8000).catch(() => undefined);
  await B.wait(400);
  const post = await A.eval(() => { const bt = window.__mmg.scene.getScene('Battle'); const c = bt.cats[0]; return { hp: c.hp, x: c.x, used: bt.meleeUsed, state: bt.state, cur: bt.cats.indexOf(bt.current) }; });
  const postB = await B.eval(() => { const bt = window.__mmg.scene.getScene('Battle'); return { hp: bt.cats[0].hp, x: bt.cats[0].x, used: bt.meleeUsed, fx: window.__meleeFx, dmg: window.__dmgSeen }; });
  check(post.hp === pre.hp - 7 && post.state === 'play' && post.cur === 1 && post.used, 'coup au corps à corps de B appliqué par l\'hôte (Gifle d\'oreilles −7 PV, le tour continue)', JSON.stringify({ pre, post }));
  check(Math.abs(post.x - pre.x) > 20, 'recul du corps à corps chez l\'hôte', `${Math.round(pre.x)} → ${Math.round(post.x)}`);
  check(postB.hp === post.hp && Math.abs(postB.x - post.x) < 4 && postB.used, 'B voit les PV, la position après recul et le coup consommé', JSON.stringify(postB));
  check(postB.fx.includes(true) && postB.dmg.includes(7), 'B voit l\'impact du corps à corps et le chiffre −7 (Fx rejoués)', JSON.stringify({ fx: postB.fx, dmg: postB.dmg }));
  const abB = await hudBtn(B, 'aimBtn');
  await B.tap(abB.x, abB.y);
  await B.wait(250);
  check(await B.eval(() => window.__mmg.scene.getScene('Hud').mode) === 'aim', 'B revient en mode Viser (bouton 狙う)');

  // ---------------------------------------------------------------- tour 2 : B tire (commande relayée)
  await fireFrom(B);
  await B.wait(500);
  await B.shot('shot');
  await A.shot('sees-shot');
  await A.until(() => { const b = window.__mmg.scene.getScene('Battle'); return b.current && b.cats.indexOf(b.current) === 0 && b.state === 'play'; }, null, 25000);
  await B.until(() => { const b = window.__mmg.scene.getScene('Battle'); return b.current && b.cats.indexOf(b.current) === 0 && b.state === 'play'; }, null, 5000);
  const a2 = await A.battle();
  const b2 = await B.battle();
  // Tir à bout portant : il peut toucher A de plein fouet (pas de cratère) ; on accepte cratère OU dégâts
  const hpA = (x) => x.cats[0].hp;
  check(a2.solid < a.solid || hpA(a2) < post.hp, 'tir de B relayé à l\'hôte : nouveau cratère ou dégâts', `${a.solid - a2.solid} px creusés, PV de A ${Math.ceil(post.hp)} → ${hpA(a2)}`);
  check(b2.solid === a2.solid, 'terrains toujours identiques', `A=${a2.solid} B=${b2.solid}`);
  check(a2.cur === 0 && b2.cur === 0, 'le tour revient à A sur les deux téléphones');
  await A.shot('turn-3');
  await B.shot('turn-3');
  console.log('état final', JSON.stringify({ A: a2, B: b2 }));

  // ---------------------------------------------------------------- nouveaux chats : Canon Sumo, Harpon-Câlin, Canon des Momies
  // L'hôte tire directement (Combat.fire) ; B doit voir le chat dans le boulet, la corde du harpon et la malédiction.
  await B.eval(() => {
    const bt = window.__mmg.scene.getScene('Battle');
    window.__fxSeen = [];
    for (const m of ['rope', 'curse']) { const f = bt.fx[m]; bt.fx[m] = function (...x) { window.__fxSeen.push(m); return f.apply(this, x); }; }
    window.__ridingSeen = false;
    window.__ridingIv = setInterval(() => { if (bt.cats[0].riding) window.__ridingSeen = true; }, 25);
  });
  const settle = () => A.until(() => { const bt = window.__mmg.scene.getScene('Battle'); return !bt.combat.busy && bt.cats.every((c) => c.settled); }, null, 15000);
  await A.eval(() => {
    const bt = window.__mmg.scene.getScene('Battle'); const me = bt.cats[0]; const foe = bt.cats[1];
    // presque à la verticale : le boulet retombe près du départ (pas de plongeon dans la mer)
    me.aimAngle = Math.atan2(-6, Math.sign(foe.x - me.x) || 1);
    bt.combat.fire(me, 'canon-sumo', 0.5);
  });
  await B.until(() => window.__ridingSeen, null, 5000).catch(() => undefined);
  check(await B.eval(() => window.__ridingSeen), 'Canon Sumo : B voit le chat de A voyager dans le boulet');
  await settle();
  await A.eval(() => {
    const bt = window.__mmg.scene.getScene('Battle'); const me = bt.cats[0]; const foe = bt.cats[1];
    // cible posée à 260 px sur le même sol, harpon tiré droit dessus
    // Tir horizontal depuis un point d'apparition ; la cible est posée en l'air, pile dans l'axe, à 220 px
    // (trajectoire déterministe, sans relief entre les deux).
    let placed = false;
    for (const sp of bt.terrain.spawns) {
      const sy = bt.terrain.groundBelow(sp[0], sp[1] - 150);
      if (!sy) continue;
      for (const dir of [1, -1]) {
        Object.assign(me, { x: sp[0], y: sy, vx: 0, vy: 0, grounded: true, knocked: false, facing: dir });
        me.setGun('harpon-calin');
        me.aimAngle = dir > 0 ? 0 : Math.PI;
        const m = me.muzzleWorld();
        let clear = true;
        // Couloir dégagé jusqu'à la cible, y compris sous l'axe (le harpon retombe un peu : gravité 0,35)
        for (let t = 0; t <= 200; t += 8) for (const dy of [-40, 0, 24]) if (bt.terrain.isSolid(m.x + dir * t, m.y + dy)) clear = false;
        if (!clear) continue;
        Object.assign(foe, { x: m.x + dir * 150, y: m.y + foe.height * 0.5, vx: 0, vy: 0, grounded: false, knocked: false });
        placed = true;
        break;
      }
      if (placed) break;
    }
    window.__harpoonPlaced = placed;
    window.__hostTrace = [];
    const c = bt.combat; const h = c.harpoon.bind(c); c.harpoon = (p, cat) => { window.__hostTrace.push('harpoon ' + cat.def.id); return h(p, cat); };
    const im = c.impact.bind(c); c.impact = (p) => { window.__hostTrace.push('impact ' + p.def.id + ' ' + Math.round(p.x) + ',' + Math.round(p.y)); return im(p); };
    bt.combat.fire(me, 'harpon-calin', 1);
  });
  await settle();
  await A.eval(() => { const bt = window.__mmg.scene.getScene('Battle'); const me = bt.cats[0]; me.aimAngle = -1.3; bt.combat.fire(me, 'canon-des-momies', 0.4); });
  await settle();
  await B.wait(400);
  const seenFx = await B.eval(() => { clearInterval(window.__ridingIv); return window.__fxSeen; });
  check(seenFx.includes('rope'), 'Harpon-Câlin : B voit la corde (Fx.rope rejoué)', `${seenFx.join(', ')} (cible posée : ${await A.eval(() => window.__harpoonPlaced)}, hôte : ${await A.eval(() => (window.__hostTrace ?? []).join(' | '))})`);
  check(seenFx.includes('curse'), 'Canon des Momies : B voit la malédiction (Fx.curse rejoué)', seenFx.join(', '));
  const cursedB = await B.eval(() => window.__mmg.scene.getScene('Battle').cats[1].cursedTurns);
  const cursedA = await A.eval(() => window.__mmg.scene.getScene('Battle').cats[1].cursedTurns);
  check(cursedA === 1 && cursedB === 1, 'Canon des Momies : la malédiction du chat de B est synchronisée', `hôte=${cursedA} B=${cursedB}`);
  const a4 = await A.battle();
  const b4 = await B.battle();
  check(a4.cats.every((c, i) => Math.hypot(c.x - b4.cats[i].x, c.y - b4.cats[i].y) < 4) && a4.solid === b4.solid, 'après Sumo/Harpon/Momies : positions et terrains identiques', JSON.stringify({ A: a4.cats, B: b4.cats }));
  // Remise à zéro pour la suite du test (K.O.)
  await A.eval(() => { for (const c of window.__mmg.scene.getScene('Battle').cats) { c.omamori = 3; c.hp = 100; c.cursedTurns = 0; } });
  await B.until(() => window.__mmg.scene.getScene('Battle').cats.every((c) => c.omamori === 3), null, 5000);

  // ---------------------------------------------------------------- K.O. (PV à 0) : mort « à la Mario » vue par tous
  await A.eval(() => window.__mmg.scene.getScene('Battle').cats[1].takeDamage(999));
  await B.until(() => window.__mmg.scene.getScene('Battle').cats[1].dying, null, 5000);
  check(true, 'K.O. de B (PV à 0) : B voit sa mort « à la Mario »');
  await B.wait(700);
  await B.shot('ko-death');
  await B.until(() => { const c = window.__mmg.scene.getScene('Battle').cats[1]; return c.omamori === 2 && !c.dying; }, null, 8000);
  const a3 = await A.battle();
  const b3 = await B.battle();
  check(a3.cats[1].om === 2 && b3.cats[1].om === 2 && a3.cats[1].hp === 100 && b3.cats[1].hp === 100,
    'après le K.O. : un Omamori perdu et PV pleins, chez les deux', JSON.stringify({ A: a3.cats[1], B: b3.cats[1] }));
  await B.shot('ko-respawn');

  // ---------------------------------------------------------------- départ d'un joueur
  await B.page.close();
  await A.until(() => window.__mmg.scene.isActive('Result'), null, 15000);
  check(true, 'B quitte : son chat est éliminé, A gagne (écran de résultats)');
  await A.wait(1200);
  await A.shot('result');
} catch (e) {
  check(false, 'exception', e.message.split('\n')[0] + ' @ ' + [...(e.stack ?? '').matchAll(/net-smoke\.mjs:(\d+)/g)].map((m) => m[1]).join(','));
}

// =====================================================================================
// Jusqu'à 8 joueurs en ligne
// 1) capacité du serveur (WebSocket brut) : un salon accepte 8 joueurs et refuse le 9e ;
// 2) MMG_NET_CLIENTS téléphones (8 par défaut, 4 au minimum) rejoignent un salon, l'hôte lance,
//    l'hôte puis le joueur 2 tirent : tout le monde voit le même tour, les mêmes cratères, les mêmes positions.
// =====================================================================================
try {
  const { WebSocket: WS } = await import('ws');
  const sockets = [];
  const open = () => new Promise((res, rej) => {
    const ws = new WS(`ws://localhost:${WS_PORT}`);
    const inbox = [];
    ws.on('message', (d) => inbox.push(JSON.parse(String(d))));
    ws.on('open', () => res({ ws, inbox }));
    ws.on('error', rej);
    sockets.push(ws);
  });
  const next = async (c, pred, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const i = c.inbox.findIndex(pred);
      if (i >= 0) return c.inbox.splice(i, 1)[0];
      await new Promise((r) => setTimeout(r, 20));
    }
    return null;
  };
  const host = await open();
  host.ws.send(JSON.stringify({ t: 'create', name: 'H', catId: 'maine-coon' }));
  const created = await next(host, (m) => m.t === 'room');
  const rcode = created?.room.code;
  for (let i = 1; i < 8; i++) {
    const c = await open();
    c.ws.send(JSON.stringify({ t: 'join', code: rcode, name: `J${i + 1}`, catId: 'siamese' }));
    await next(c, (m) => m.t === 'room');
  }
  await new Promise((r) => setTimeout(r, 200));
  host.inbox.length = 0;
  host.ws.send(JSON.stringify({ t: 'profile', name: 'H', catId: 'bengal' }));
  const full = await next(host, (m) => m.t === 'room');
  check(full?.room.players.length === 8 && new Set(full.room.players.map((p) => p.seat)).size === 8, 'serveur : un salon accepte 8 joueurs (places 0 à 7)', `${full?.room.players.length} joueurs`);
  const ninth = await open();
  ninth.ws.send(JSON.stringify({ t: 'join', code: rcode, name: 'J9', catId: 'siamese' }));
  const refused = await next(ninth, (m) => m.t === 'error' || m.t === 'room');
  check(refused?.t === 'error' && refused.code === 'full', 'serveur : le 9e joueur est refusé (salon complet)', refused ? `${refused.t} ${refused.code ?? ''} ${refused.message ?? ''}` : 'pas de réponse');
  for (const ws of sockets) ws.close();
  await new Promise((r) => setTimeout(r, 300));
} catch (e) {
  check(false, 'capacité du serveur : exception', e.message.split('\n')[0]);
}

try {
  const N = Math.max(4, Math.min(8, Number(process.env.MMG_NET_CLIENTS ?? 8)));
  // Persan (double tir) en dernier : les deux premiers tours passent au suivant après un tir
  const CATS = ['maine-coon', 'siamese', 'oriental', 'bengal', 'british-shorthair', 'ragdoll', 'sphynx', 'persian'];
  const phones = [];
  for (let i = 0; i < N; i++) {
    const p = await phone(`M${i + 1}`);
    await p.page.context().addInitScript(() => { try { localStorage.setItem('mmg-cam-pref', 'off'); } catch { /* */ } });
    await p.page.goto(`${base}${sep}desktop=1&${wsParam}`);
    await p.until(() => window.__mmg?.scene.isActive('Title'), null, 30000);
    phones.push(p);
  }
  const [H] = phones;
  await H.eval(async () => { await window.__mmgNet.connect(); window.__mmgNet.create('Joueur1', 'maine-coon'); });
  await H.until(() => !!window.__mmgNet?.room?.code);
  const mcode = await H.eval(() => window.__mmgNet.room.code);
  for (let i = 1; i < N; i++) {
    await phones[i].eval(async ([code, name, cat]) => { await window.__mmgNet.connect(); window.__mmgNet.join(code, name, cat); }, [mcode, `Joueur${i + 1}`, CATS[i]]);
    await phones[i].until(() => !!window.__mmgNet?.room);
  }
  await H.until((n) => window.__mmgNet.room.players.length === n, N, 10000);
  check(true, `${N} téléphones dans le même salon`, mcode);
  await H.eval(() => window.__mmgNet.start());
  for (const p of phones) await p.until(() => window.__mmg.scene.isActive('Intro') || window.__mmg.scene.isActive('Battle'), null, 15000);
  await H.wait(1500);
  for (const p of phones) await p.tap((await p.width()) / 2, 360); // passer l'intro
  for (const p of phones) await p.until(() => window.__mmg.scene.isActive('Battle'), null, 30000);
  await H.until(() => window.__mmg.scene.getScene('Battle').state === 'play', null, 40000);
  const sync = async (label, wantCur) => {
    // Attend que tout le monde voie le même tour, puis compare terrains et positions à l'hôte
    for (const p of phones) await p.until((c) => { const b = window.__mmg.scene.getScene('Battle'); return b.current && b.cats.indexOf(b.current) === c && b.state === 'play'; }, wantCur, 30000);
    await H.wait(600);
    const all = [];
    for (const p of phones) all.push(await p.battle());
    const h = all[0];
    const sameCur = all.every((x) => x.cur === wantCur);
    const sameSolid = all.every((x) => x.solid === h.solid);
    const samePos = all.every((x) => x.cats.length === N && x.cats.every((c, i) => Math.hypot(c.x - h.cats[i].x, c.y - h.cats[i].y) < 4 && c.hp === h.cats[i].hp));
    check(sameCur && sameSolid && samePos, `${label} : ${N} téléphones synchronisés (tour, terrain, positions, PV)`,
      sameCur && sameSolid && samePos ? `tour du chat ${wantCur}, ${h.solid} px solides` : JSON.stringify(all.map((x) => ({ cur: x.cur, solid: x.solid, cats: x.cats.map((c) => [c.x, c.y, c.hp]) }))));
    return h;
  };
  const s0 = await sync('début', 0);
  const spread = s0.cats.every((c, i) => s0.cats.every((d, j) => i === j || Math.hypot(c.x - d.x, c.y - d.y) > 60));
  check(spread, `${N} chats sur des points d'apparition distincts`, JSON.stringify(s0.cats.map((c) => [c.x, c.y])));
  await H.shot(`battle-${N}p`);
  // L'hôte tire (presque à la verticale, faible puissance : pas d'éjection)
  await H.eval(() => { const b = window.__mmg.scene.getScene('Battle'); b.current.aimAngle = -1.52; b.fire(0.35); });
  const s1 = await sync('tir de l\'hôte', 1);
  check(s1.solid < s0.solid || s1.cats.some((c, i) => c.hp < s0.cats[i].hp), 'tir de l\'hôte : cratère ou dégâts', `${s0.solid - s1.solid} px`);
  // Le joueur 2 tire : commande relayée à l'hôte
  await phones[1].eval(() => { const b = window.__mmg.scene.getScene('Battle'); b.current.aimAngle = -1.62; b.fire(0.35); });
  const s2 = await sync('tir du joueur 2 (relayé)', 2);
  const hurt = s2.cats.some((c, i) => c.hp < s1.cats[i].hp);
  check(s2.solid < s1.solid || hurt, 'tir du joueur 2 : cratère ou dégâts chez l\'hôte', `${s1.solid - s2.solid} px, ${hurt ? 'dégâts' : 'pas de dégâts'}`);
  await phones[N - 1].shot(`battle-${N}p-spectator`);
  // Maillage voix / Kawaii Cam : chaque téléphone ouvre une connexion vers chacun des N-1 autres
  await H.wait(2000);
  const meshes = [];
  for (const p of phones) meshes.push(await p.eval(() => window.__mmgKawaii?.mesh?.peers?.size ?? -1));
  check(meshes.every((m) => m === -1 || m === N - 1), `maillage WebRTC : ${N - 1} connexions par téléphone`, meshes.join(','));
  for (const p of phones) await p.page.context().close();
} catch (e) {
  check(false, 'partie en ligne à plusieurs : exception', e.message.split('\n')[0]);
}

const relevant = errors.filter((e) => !/favicon|manifest|404/i.test(e));
console.log('--- erreurs console ---\n' + (relevant.join('\n') || '(aucune)'));
console.log('--- serveur ---\n' + serverLog.join('\n'));
console.log(`captures : ${out}`);
await browser.close();
server.kill();
if (relevant.length) failed = true;
console.log(failed ? 'RÉSULTAT : ÉCHEC' : 'RÉSULTAT : SUCCÈS');
process.exit(failed ? 1 : 0);
