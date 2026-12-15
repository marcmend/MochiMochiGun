import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import { Button, fitArt, UI, uiText, washiPanel } from './widgets';
import { fitRect } from './artKit';
import { openSettings } from './Settings';

/**
 * Menu pause du combat (maquette 19-pause.png, ui/screens/pause/layout.json) et sa
 * confirmation de sortie (19-pause-confirm.png, layout_confirm.json).
 * Construit dans la scène HUD ; renvoie le conteneur (profondeur 99).
 */
export function buildPauseMenu(
  scene: Phaser.Scene,
  cb: { onResume: () => void; onQuit: () => void; quitText?: string },
): Phaser.GameObjects.Container {
  const { width: W, height: H } = scene.scale;
  const cx = W / 2;
  const dy = (H - 720) / 2;
  const o = scene.add.container(0, dy).setDepth(99);

  // Voile (scrim livré étiré, sinon encre translucide) qui bloque le combat
  const scrim = scene.textures.exists('scr-pause-scrim')
    ? scene.add.image(cx, 360, 'scr-pause-scrim').setDisplaySize(W, H + 4)
    : scene.add.rectangle(cx, 360, W, H, PALETTE.ink, 0.6);
  scrim.setInteractive();
  o.add(scrim);

  // Rouleau (corps 350..930 × 90..635, baguettes à 78 et 645)
  if (scene.textures.exists('ui-scroll_body')) {
    o.add(scene.add.image(cx, 362, 'ui-scroll_body').setDisplaySize(580, 560));
    if (scene.textures.exists('ui-scroll_top')) o.add(scene.add.image(cx, 78, 'ui-scroll_top').setDisplaySize(632, 30));
    if (scene.textures.exists('ui-scroll_bottom')) o.add(scene.add.image(cx, 645, 'ui-scroll_bottom').setDisplaySize(632, 30));
  } else {
    o.add(washiPanel(scene, cx, 362, 580, 560));
  }
  // Moshi boude par-dessus la baguette
  if (scene.textures.exists('moshi-portraits-bored')) o.add(fitArt(scene.add.image(cx, 104, 'moshi-portraits-bored'), 140));

  if (scene.textures.exists('scr-pause-title_jp')) o.add(fitRect(scene.add.image(cx, 196, 'scr-pause-title_jp'), 360, 80));
  else o.add(scene.add.text(cx, 196, '一時停止', { fontFamily: FONT.brush, fontSize: '64px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 }).setOrigin(0.5));
  o.add(scene.add.text(cx, 252, 'Pause', { fontFamily: FONT.title, fontSize: '40px', color: UI.red }).setOrigin(0.5));

  // Trois actions empilées, 96 px de haut : reprendre (principal), réglages, quitter
  const resume = new Button(scene, cx, 340, 'Reprendre', cb.onResume, { w: 460, h: UI.ctaH, jp: '再開', icon: 'play' });
  const settings = new Button(scene, cx, 448, 'Réglages', () => {
    o.setVisible(false);
    openSettings(scene, () => o.setVisible(true));
  }, { w: 460, h: UI.ctaH, jp: '設定', variant: 'secondary', icon: 'settings' });
  const quit = new Button(scene, cx, 556, 'Quitter', () => {
    confirmQuit(scene, o, cb.onQuit, cb.quitText);
  }, { w: 460, h: UI.ctaH, jp: 'やめる', variant: 'secondary', icon: 'home' });
  o.add([resume, settings, quit]);
  return o;
}

/** Confirmation « Quitter la partie ? » (Rester / Quitter). */
function confirmQuit(scene: Phaser.Scene, pause: Phaser.GameObjects.Container, onQuit: () => void, text?: string) {
  const { width: W, height: H } = scene.scale;
  const cx = W / 2;
  pause.setVisible(false);
  const o = scene.add.container(0, (H - 720) / 2).setDepth(100);
  const scrim = scene.textures.exists('scr-pause-scrim')
    ? scene.add.image(cx, 360, 'scr-pause-scrim').setDisplaySize(W, H + 4)
    : scene.add.rectangle(cx, 360, W, H, PALETTE.ink, 0.6);
  scrim.setInteractive();
  o.add(scrim);
  // Panneau washi 270..1010 × 168..588
  o.add(washiPanel(scene, cx, 378, 740, 420));
  if (scene.textures.exists('moshi-portraits-surprised')) o.add(fitArt(scene.add.image(cx, 200, 'moshi-portraits-surprised'), 210));
  o.add(scene.add.text(cx, 326, 'Quitter la partie ?', { fontFamily: FONT.title, fontSize: '46px', color: CSS.ink }).setOrigin(0.5));
  o.add(uiText(scene, cx, 396, text ?? 'La partie en cours sera perdue.', { size: UI.body, wrap: 660 }));
  const stay = new Button(scene, cx - 170, 506, 'Rester', () => {
    o.destroy();
    pause.setVisible(true);
  }, { w: 310, h: UI.ctaH, jp: '戻る', icon: 'back' });
  const leave = new Button(scene, cx + 170, 506, 'Quitter', () => {
    o.destroy();
    onQuit();
  }, { w: 310, h: UI.ctaH, jp: 'やめる', variant: 'secondary', icon: 'home' });
  o.add([stay, leave]);
}
