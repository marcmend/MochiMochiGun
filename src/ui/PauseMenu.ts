import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import { Button, fitArt, washiPanel } from './widgets';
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

  if (scene.textures.exists('scr-pause-title_jp')) o.add(scene.add.image(cx, 200, 'scr-pause-title_jp').setScale(0.45));
  else o.add(scene.add.text(cx, 200, '一時停止', { fontFamily: FONT.brush, fontSize: '64px', color: CSS.ink }).setOrigin(0.5));
  o.add(scene.add.text(cx, 262, 'Pause', { fontFamily: FONT.title, fontSize: '34px', color: '#9E1B14' }).setOrigin(0.5));

  const withIcon = (btn: Button, icon: string) => {
    if (scene.textures.exists(`icon-${icon}`)) btn.add(fitArt(scene.add.image(-btn.w / 2 + 44, -2, `icon-${icon}`), 32));
    return btn;
  };
  // Boutons du layout : resume 428,313 424×79 ; settings 428,411 424×77 ; quit 428,508 424×77
  const resume = new Button(scene, cx, 352, '▶  Reprendre', cb.onResume, { w: 424, h: 79, fontSize: 30 });
  const settings = withIcon(new Button(scene, cx, 449, 'Réglages', () => {
    o.setVisible(false);
    openSettings(scene, () => o.setVisible(true));
  }, { w: 424, h: 77, fontSize: 28, variant: 'secondary' }), 'settings');
  const quit = withIcon(new Button(scene, cx, 546, 'Quitter', () => {
    confirmQuit(scene, o, cb.onQuit, cb.quitText);
  }, { w: 424, h: 77, fontSize: 28, variant: 'secondary' }), 'home');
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
  o.add(scene.add.text(cx, 332, 'Quitter la partie ?', { fontFamily: FONT.title, fontSize: '40px', color: CSS.ink }).setOrigin(0.5));
  o.add(scene.add.text(cx, 404, text ?? 'La partie en cours sera perdue.', { fontFamily: FONT.ui, fontSize: '26px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0.5));
  const stay = new Button(scene, 330 + 150 + (W - 1280) / 2, 512, '←  Rester', () => {
    o.destroy();
    pause.setVisible(true);
  }, { w: 299, h: 77, fontSize: 28 });
  const leave = new Button(scene, 658 + 147 + (W - 1280) / 2, 512, 'Quitter', () => {
    o.destroy();
    onQuit();
  }, { w: 294, h: 77, fontSize: 28, variant: 'secondary' });
  o.add([stay, leave]);
}
