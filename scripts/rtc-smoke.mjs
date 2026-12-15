// Test de fumée du CHAT VOCAL et de la KAWAII CAM (mode en ligne, WebRTC entre deux téléphones).
// - Chrome avec caméra et micro factices (--use-fake-device-for-media-stream) ; si une vidéo .y4m de
//   visage est fournie (MMG_FAKE_VIDEO, ou /tmp/mmg-face/face.y4m si présente), elle sert de caméra
//   (--use-file-for-fake-video-capture) pour vérifier le détourage sur un vrai visage ;
// - lance un serveur de salons de test (port 2612 ou MMG_TEST_PORT) ;
// - A crée un salon, active la Kawaii Cam (écran d'autorisation → Activer) et le micro ;
//   B rejoint et active le micro ;
// - vérifie : connexion WebRTC établie des deux côtés, son reçu, « qui parle », aperçu Kawaii Cam ;
// - partie lancée : pendant le tour de A, B affiche la bulle Kawaii Cam de A (flux reçu par WebRTC) ;
// - temps forts simulés chez l'hôte : gros dégâts sur B (sans caméra → réaction de remplacement),
//   éjection de A (bulle « burst »).
// Usage : node scripts/rtc-smoke.mjs [url]   (serveur Vite HTTPS déjà lancé, par défaut https://localhost:5173/)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? process.env.MMG_URL ?? 'https://localhost:5173/';
const WS_PORT = Number(process.env.MMG_TEST_PORT ?? 2612);
const out = '/tmp/mmg-rtc-shots';
const fakeVideo = process.env.MMG_FAKE_VIDEO ?? (fs.existsSync('/tmp/mmg-face/face.y4m') ? '/tmp/mmg-face/face.y4m' : '');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(root, 'server/index.ts')], {
  env: { ...process.env, MMG_PORT: String(WS_PORT), MMG_STATIC: '0' },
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
  args: [
    '--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist',
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required',
    ...(fakeVideo ? [`--use-file-for-fake-video-capture=${fakeVideo}`] : []),
  ],
});
console.log(fakeVideo ? `caméra factice : ${fakeVideo}` : 'caméra factice : mire de Chrome (pas de visage réel)');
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
    ignoreHTTPSErrors: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${label}] [pageerror] ${e.message}`));
  let n = 0;
  const api = {
    page,
    wait: (ms) => page.waitForTimeout(ms),
    eval: (fn, arg) => page.evaluate(fn, arg),
    width: () => page.evaluate(() => window.__mmg.scale.width),
    async tap(x, y) {
      const s = await page.evaluate(() => window.__mmg.scale.displayScale.x);
      await page.touchscreen.tap(x / s, y / s);
    },
    shot: (name) => page.screenshot({ path: `${out}/${label}-${String(++n).padStart(2, '0')}-${name}.png` }),
    until: (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }),
    k: () => page.evaluate(() => window.__mmgKawaii.debug()),
  };
  return api;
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
  // ---------------------------------------------------------------- A crée le salon et active sa Kawaii Cam
  const A = await phone('A');
  await A.page.goto(`${base}${sep}desktop=1&${wsParam}`);
  await A.until(() => window.__mmg?.scene.isActive('Title'));
  await A.wait(600);
  let W = await A.width();
  await A.tap(W / 2, 400);
  await A.until(() => window.__mmg.scene.isActive('Menu'));
  await A.wait(400);
  await A.tap(...menuCard(W, 1, 0)); // オンライン — Créer un salon
  await A.page.waitForSelector('#mmg-entry-name', { state: 'visible' });
  await A.page.fill('#mmg-entry-name', 'Aki');
  await A.page.press('#mmg-entry-name', 'Enter');
  await A.until(() => !!window.__mmgNet?.room?.code);
  const code = await A.eval(() => window.__mmgNet.room.code);
  await A.wait(500);
  await A.page.click('.kc-cam');
  await A.page.waitForSelector('#kc-permission', { state: 'visible' });
  await A.shot('permission');
  check(true, 'écran d\'autorisation affiché au premier appui sur la caméra');
  await A.page.click('#kc-enable');
  await A.until(() => window.__mmgKawaii.debug().camFrames > 10, null, 20000);
  let ka = await A.k();
  check(ka.camOn && ka.camFrames > 10, 'Kawaii Cam active (aperçu dans le salon)', `détecteur : ${ka.tracker}, ${ka.camFrames} images`);
  if (fakeVideo) {
    await A.until(() => window.__mmgKawaii.debug().faceFound > 5, null, 10000).catch(() => undefined);
    ka = await A.k();
    check(ka.tracker === 'mediapipe' && ka.faceFound > 5, 'visage réel détecté par MediaPipe (détourage suivi image par image)', `${ka.faceFound} images avec visage`);
  }
  // Micro déjà autorisé et jamais coupé : la voix s'allume toute seule avec la caméra
  const autoMic = await A.until(() => window.__mmgKawaii.debug().micOn, null, 4000).then(() => true).catch(() => false);
  check(autoMic, 'A : micro allumé tout seul (autorisé, jamais coupé)');
  if (!autoMic) await A.page.click('.kc-mic');
  await A.until(() => window.__mmgKawaii.debug().micOn);
  await A.until(() => window.__mmgNet.room.players[0].cam && window.__mmgNet.room.players[0].mic);
  check(true, 'A : caméra et micro annoncés au salon');
  await A.wait(400);
  await A.shot('lobby-cam');
  const camPng = await A.eval(() => window.__mmgKawaii.cam.canvas.toDataURL('image/png'));
  fs.writeFileSync(`${out}/A-kawaii-frame.png`, Buffer.from(camPng.split(',')[1], 'base64'));

  // ---------------------------------------------------------------- B rejoint, ouvre le micro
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
  await B.tap(...lobbyCat(WB, 2)); // Oriental
  await B.page.click('.kc-mic');
  await B.page.waitForSelector('#kc-permission', { state: 'visible' });
  await B.page.click('#kc-enable');
  await B.until(() => window.__mmgKawaii.debug().micOn);

  // ---------------------------------------------------------------- connexion WebRTC
  await A.until(() => window.__mmgKawaii.debug().peers[0]?.state === 'connected', null, 20000);
  await B.until(() => window.__mmgKawaii.debug().peers[0]?.state === 'connected', null, 20000);
  ka = await A.k();
  let kb = await B.k();
  check(ka.peers[0].state === 'connected' && kb.peers[0].state === 'connected', 'RTCPeerConnection connectée des deux côtés', `A:${ka.peers[0].state} B:${kb.peers[0].state}`);
  await B.wait(2500);
  const bytesB = await B.eval(() => window.__mmgKawaii.mesh.inboundBytes());
  const bytesA = await A.eval(() => window.__mmgKawaii.mesh.inboundBytes());
  check(bytesB.audio > 1000 && bytesA.audio > 1000, 'son reçu dans les deux sens (micros factices)', `A reçoit ${bytesA.audio} o, B reçoit ${bytesB.audio} o`);
  check(bytesB.video === 0 || bytesB.video < 5000, 'aucune image envoyée dans le salon (aperçu local seulement)', `${bytesB.video} o vidéo reçus par B`);
  const bId = await B.eval(() => window.__mmgNet.you);
  const spoke = await A.until((id) => window.__mmgKawaii.speaking(id), bId, 8000).then(() => true).catch(() => false);
  check(spoke, 'A voit que B parle (indicateur « qui parle »)');
  await A.shot('lobby-talk');
  await B.shot('lobby');

  // ---------------------------------------------------------------- partie : bulle Kawaii Cam de A chez B
  W = await A.width();
  await A.tap(...lobbyStart(W)); // 開始!
  await A.until(() => window.__mmg.scene.isActive('Intro'));
  // A coupe son micro (icône à côté de la caméra) : plus aucun son ne part, même pendant son tour
  await A.eval(() => window.__mmgKawaii.toggleMic());
  await A.until(() => !window.__mmgKawaii.debug().micOn);
  const q0 = (await B.eval(() => window.__mmgKawaii.mesh.inboundBytes())).audio;
  await A.wait(2000);
  const quiet = (await B.eval(() => window.__mmgKawaii.mesh.inboundBytes())).audio - q0;
  check(quiet < 1000, 'micro coupé hors de son tour : rien ne part', `${quiet} o audio reçus par B en 2 s`);
  await B.until(() => window.__mmg.scene.isActive('Intro'));
  await A.wait(800);
  await A.tap(W / 2, 360);
  await B.tap(WB / 2, 360);
  await A.until(() => window.__mmg.scene.getScene('Battle')?.state === 'play', null, 25000);
  await B.until(() => window.__mmg.scene.getScene('Battle')?.state === 'play', null, 8000);
  await A.until(() => window.__mmgKawaii.debug().bubble === 'local', null, 5000).catch(() => undefined);
  const remote = await B.until(() => window.__mmgKawaii.debug().bubble === 'remote', null, 10000).then(() => true).catch(() => false);
  kb = await B.k();
  ka = await A.k();
  {
    const a0 = (await B.eval(() => window.__mmgKawaii.mesh.inboundBytes())).audio;
    await A.wait(2500);
    const a1 = (await B.eval(() => window.__mmgKawaii.mesh.inboundBytes())).audio;
    const kaa = await A.k();
    check(!kaa.micOn && a1 - a0 < 1000, 'micro coupé : rien ne part non plus pendant son tour', `${a1 - a0} o audio reçus par B en 2,5 s`);
  }
  check(ka.bubble === 'local' && ka.sendingVideo, 'tour de A : sa bulle s\'affiche chez lui et son flux filtré part', `bulle ${ka.bubble}`);
  check(remote, 'tour de A : B affiche la bulle Kawaii Cam de A (vidéo WebRTC)', `vidéo reçue ${kb.peers[0]?.video || '—'}`);
  await B.wait(600);
  await B.shot('sees-A-kawaii');
  await A.shot('my-turn-kawaii');
  const vb = await B.eval(() => window.__mmgKawaii.mesh.inboundBytes());
  check(vb.video > 2000, 'octets vidéo reçus par B pendant le tour de A', `${vb.video} o`);

  // ---------------------------------------------------------------- temps forts (simulés chez l'hôte)
  await A.eval(() => { const c = window.__mmg.scene.getScene('Battle').cats[1]; if (typeof c.hp === 'number') c.hp -= 40; else c.furie += 40; });
  const fb = await A.until(() => window.__mmgKawaii.debug().bubble === 'fallback', null, 3000).then(() => true).catch(() => false);
  check(fb, 'gros dégâts sur B (sans caméra) : réaction de remplacement du chat dans la bulle');
  await A.wait(250);
  await A.shot('reaction-fallback');
  await B.wait(200);
  await B.shot('reaction-fallback');
  await A.wait(2600);
  await A.eval(() => { const b = window.__mmg.scene.getScene('Battle'); b.cats[0].omamori -= 1; });
  const ring = await B.until(() => window.__mmgKawaii.debug().reactions.includes('0:ring') && window.__mmgKawaii.debug().bubble === 'remote', null, 3000).then(() => true).catch(() => false);
  check(ring, 'éjection de A : B affiche la grande bulle « burst » avec le visage de A');
  await B.wait(500);
  await B.shot('ring-A-burst');
  await A.shot('ring-A-burst');
  const fin = await B.k();
  console.log('état B', JSON.stringify(fin));

  // ---------------------------------------------------------------- Pass & Play : la caméra du téléphone montre le joueur actif
  const C = await phone('C');
  await C.page.goto(`${base}${sep}desktop=1`);
  await C.until(() => window.__mmg?.scene.isActive('Title'));
  await C.eval(() => {
    const g = window.__mmg;
    for (const sc of g.scene.getScenes(true)) sc.scene.stop();
    g.scene.start('Battle', { players: [{ name: 'Yuzu', catId: 'bengal' }, { name: 'Milo', catId: 'maine-coon' }], arenaId: 'shrine-torii' });
  });
  await C.until(() => ['banner', 'play'].includes(window.__mmg.scene.getScene('Battle')?.state), null, 15000);
  const WC = await C.width();
  for (let i = 0; i < 6 && (await C.eval(() => window.__mmg.scene.getScene('Battle').state)) !== 'play'; i++) {
    await C.tap(WC / 2, 360); // « C'est à moi ! »
    await C.wait(600);
  }
  await C.page.click('.kc-cam');
  await C.page.waitForSelector('#kc-enable', { state: 'visible' });
  await C.page.click('#kc-enable');
  const local = await C.until(() => window.__mmgKawaii.debug().bubble === 'local', null, 15000).then(() => true).catch(() => false);
  const kc = await C.k();
  check(local && !kc.peers.length, 'Pass & Play : bulle Kawaii Cam du joueur actif (caméra du téléphone, aucune connexion réseau)', `état ${await C.eval(() => window.__mmg.scene.getScene('Battle').state)}`);
  await C.wait(500);
  await C.shot('pass-play-kawaii');
} catch (e) {
  check(false, 'exception', e.message.split('\n')[0]);
}

// MediaPipe journalise ses informations (délégué XNNPACK…) en console.error : sans gravité
const relevant = errors.filter((e) => !/favicon|manifest|404|TensorFlow Lite|XNNPACK|gl_context|OpenGL/i.test(e));
console.log('--- erreurs console ---\n' + (relevant.join('\n') || '(aucune)'));
console.log(`captures : ${out}`);
await browser.close();
server.kill();
if (relevant.length) failed = true;
console.log(failed ? 'RÉSULTAT : ÉCHEC' : 'RÉSULTAT : SUCCÈS');
process.exit(failed ? 1 : 0);
