import Phaser from 'phaser';
import type { Cat } from '../game/Cat';
import { hudColorKey } from './teamColors';

/**
 * Indicateurs hors-écran (ui/hud/offscreen_<couleur>.png) : quand un chat sort du champ de la
 * caméra du combat, une pastille à sa couleur, avec sa tête, se colle au bord de l'écran et
 * pointe vers lui. Vit dans la scène HUD (pas de zoom) et se met à jour à chaque image.
 */
export class OffscreenIndicators {
  private items = new Map<Cat, Phaser.GameObjects.Container>();

  constructor(
    private hud: Phaser.Scene,
    private battle: { cats: Cat[]; cameras: Phaser.Cameras.Scene2D.CameraManager },
    /** Bas des cartes joueurs (px HUD) : jusqu'à 4 rangées de cartes compactes à 8 joueurs en 16:9. */
    private cardsBottom = () => 0,
  ) {
    if (!hud.textures.exists('hud-offscreen_red')) return;
    hud.events.on('update', this.update, this);
    hud.events.once('shutdown', () => {
      hud.events.off('update', this.update, this);
      this.items.clear();
    });
  }

  private make(cat: Cat) {
    const s = this.hud;
    const c = s.add.container(0, 0).setDepth(40);
    const key = hudColorKey(s, 'offscreen', cat.player.index) ?? 'hud-offscreen_red';
    // Le disque de l'image est centré vers (58, 63) ; la flèche part à droite
    const ring = s.add.image(0, 0, key).setOrigin(58 / 144, 63 / 128).setScale(0.5);
    const headKey = s.textures.exists(`cat-icon-${cat.def.id}`) ? `cat-icon-${cat.def.id}` : `cat-${cat.def.id}`;
    const head = s.add.image(0, 0, headKey);
    head.setScale(40 / Math.max(head.width, head.height));
    c.add([ring, head]);
    c.setData('ring', ring);
    this.items.set(cat, c);
    return c;
  }

  private update() {
    const cam = this.battle.cameras.main;
    const view = cam.worldView;
    const { width: W, height: H } = this.hud.scale;
    const margin = 44;
    for (const cat of this.battle.cats) {
      const out = cat.alive && !cat.dying && !view.contains(cat.cx, cat.cy);
      let c = this.items.get(cat);
      if (!out) {
        c?.setVisible(false);
        continue;
      }
      c ??= this.make(cat);
      // Position du chat à l'écran (peut être hors des bords), ramenée sur le bord
      const sx = (cat.cx - view.x) * cam.zoom;
      const sy = (cat.cy - view.y) * cam.zoom;
      const x = Phaser.Math.Clamp(sx, margin, W - margin);
      // Hors des cartes (haut, à gauche) et des contrôles (bas)
      const top = x < 560 ? Math.max(130, this.cardsBottom() + 36) : 130;
      const y = Phaser.Math.Clamp(sy, top, H - 160);
      c.setVisible(true).setPosition(x, y);
      (c.getData('ring') as Phaser.GameObjects.Image).setRotation(Math.atan2(sy - y, sx - x));
      const pulse = 1 + Math.sin(this.hud.time.now / 180) * 0.05;
      c.setScale(pulse);
    }
  }
}
