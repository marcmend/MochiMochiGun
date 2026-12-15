import Phaser from 'phaser';
import { CSS, FONT } from '../config/constants';
import { Button, fitArt, washiPanel } from './widgets';
import { lanterns, nightBackground } from './artKit';

/** États livrés (ui/screens/system/moshi_<état>.png, maquettes 25-system-*). */
export type SystemState = 'error' | 'full' | 'left' | 'not-found' | 'reconnecting';

const BADGE: Record<SystemState, string> = {
  error: 'refresh', full: 'users', left: 'user', 'not-found': 'link', reconnecting: 'wifi-off',
};

export interface SystemAction { label: string; icon?: string; onClick: () => void; secondary?: boolean }

export function hasSystemKit(scene: Phaser.Scene, state: SystemState) {
  return scene.textures.exists(`scr-system-moshi_${state}`) && scene.textures.exists('ui-bg-night');
}

/**
 * Écran système plein écran : nuit, lanternes, panneau washi avec la tête de Moshi (expression
 * selon l'état) et sa pastille d'icône, titre, message, un ou deux boutons (layout_<état>.json).
 */
export function openSystemScreen(scene: Phaser.Scene, state: SystemState, title: string, message: string, actions: SystemAction[]) {
  const { width: W } = scene.scale;
  const ox = (W - 1280) / 2;
  const root = scene.add.container(0, 0).setDepth(320).setScrollFactor(0);
  root.add(nightBackground(scene).setInteractive());
  root.add(lanterns(scene, [[ox + 76, -10, 0.85], [ox + 192, -10, 0.55], [ox + 1088, -10, 0.55], [ox + 1204, -10, 0.85]]));
  // Panneau 265..1015 × 182..610 (maquette)
  root.add(washiPanel(scene, W / 2, 396, 750, 428));
  const moshi = fitArt(scene.add.image(W / 2, 182, `scr-system-moshi_${state}`), 260);
  root.add(moshi);
  const bx = W / 2 + 95;
  const by = 252;
  root.add(scene.add.circle(bx, by, 46, 0xe63a2e).setStrokeStyle(7, 0x1b1b2f));
  const icon = `icon-${BADGE[state]}`;
  if (scene.textures.exists(icon)) root.add(fitArt(scene.add.image(bx, by, icon), 48).setTint(0xfff8ec));
  root.add(scene.add.text(W / 2, 354, title, { fontFamily: FONT.title, fontSize: '40px', color: CSS.ink }).setOrigin(0.5));
  root.add(
    scene.add
      .text(W / 2, 424, message, { fontFamily: FONT.ui, fontSize: '23px', color: CSS.ink, fontStyle: 'bold', align: 'center', wordWrap: { width: 640 } })
      .setOrigin(0.5),
  );
  const close = () => root.destroy();
  const button = (x: number, w: number, a: SystemAction, secondary: boolean) => {
    const btn = new Button(scene, x, 533, a.label, () => { close(); a.onClick(); }, { w, h: 80, variant: secondary ? 'secondary' : 'primary', fontSize: 26 });
    const key = a.icon ? `icon-${a.icon}` : '';
    if (key && scene.textures.exists(key)) {
      btn.add(fitArt(scene.add.image(-w / 2 + 38, 0, key), 32).setTint(secondary ? 0x1b1b2f : 0xfff8ec));
      for (const o of btn.list) if (o instanceof Phaser.GameObjects.Text) o.setX(o.x + 18); // texte décalé à droite de l'icône
    }
    root.add(btn);
  };
  if (actions.length === 1) button(W / 2, 414, actions[0], !!actions[0].secondary);
  else {
    button(ox + 346 + 166, 332, actions[0], false);
    button(ox + 690 + 111, 223, actions[1], true);
  }
  moshi.setY(150);
  scene.tweens.add({ targets: moshi, y: 182, duration: 380, ease: 'Back.easeOut' });
  return root;
}
