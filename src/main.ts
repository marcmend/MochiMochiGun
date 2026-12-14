import './style.css';
import Phaser from 'phaser';
import { GAME_H, GAME_W } from './config/constants';
import { JP_CHARS } from './config/jpChars';
import { applyPlatformGuards } from './platform/guards';
import { Background3D } from './three/Background3D';
import { services } from './services';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { MenuScene } from './scenes/MenuScene';
import { SetupScene } from './scenes/SetupScene';
import { ArenaScene } from './scenes/ArenaScene';
import { IntroScene } from './scenes/IntroScene';
import { BattleScene } from './scenes/BattleScene';
import { HudScene } from './scenes/HudScene';
import { ResultScene } from './scenes/ResultScene';
import { LobbyScene } from './scenes/LobbyScene';
import { net } from './net/NetSession';
import { startKawaii } from './kawaii/KawaiiDirector';

async function waitFonts() {
  const fonts = ['32px "Dela Gothic One"', '32px "M PLUS Rounded 1c"', 'bold 32px "M PLUS Rounded 1c"', '32px "Yuji Syuku"'];
  // Précharge les sous-ensembles japonais réellement utilisés (sinon : carrés vides dans le canvas)
  const sample = `AaÀé%0123456789${JP_CHARS}`;
  const load = Promise.all(fonts.map((f) => document.fonts.load(f, sample))).catch(() => undefined);
  await Promise.race([load, new Promise((r) => setTimeout(r, 5000))]);
}

async function start() {
  const ok = await applyPlatformGuards();
  if (!ok) return;
  await waitFonts();

  services.bg3d = new Background3D(document.getElementById('bg3d')!);
  void services.bg3d.loadArena();

  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    transparent: true,
    width: GAME_W,
    height: GAME_H,
    scale: {
      mode: Phaser.Scale.EXPAND,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_W,
      height: GAME_H,
    },
    input: { activePointers: 4 },
    render: { antialias: true },
    fps: { target: 60 },
    scene: [BootScene, TitleScene, MenuScene, SetupScene, ArenaScene, IntroScene, BattleScene, HudScene, ResultScene, LobbyScene],
  });
  // Accès de débogage / tests automatisés (dev uniquement)
  net.game = game; // mode en ligne : la session réseau pilote les changements de scène (lancement, déconnexion)
  startKawaii(game); // chat vocal + Kawaii Cam (overlays DOM, observe les scènes sans les modifier)
  if (import.meta.env.DEV) {
    (window as unknown as { __mmg: Phaser.Game }).__mmg = game;
    (window as unknown as { __mmgNet: typeof net }).__mmgNet = net;
  }
}

start();
