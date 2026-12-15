import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import { playSfx } from '../audio/sfx';
import { fitArt, UI, uiText } from './widgets';

/**
 * Petits éléments récurrents des maquettes (assets/mockups) : fond de nuit, lanternes,
 * banderoles au pinceau, bouton rond à icône. Chaque élément retombe sur un dessin
 * vectoriel si la texture livrée manque.
 */

/** Fond de nuit plein écran (ui-bg-night), sinon aplat indigo. */
export function nightBackground(scene: Phaser.Scene, key = 'ui-bg-night') {
  const { width: W, height: H } = scene.scale;
  if (scene.textures.exists(key)) {
    const bg = scene.add.image(W / 2, H / 2, key);
    return bg.setScale(Math.max(W / bg.width, H / bg.height));
  }
  return scene.add.rectangle(W / 2, H / 2, W, H, 0x2b2a5e);
}

/** Lanternes qui se balancent en haut de l'écran (scr-menu-lantern). */
export function lanterns(scene: Phaser.Scene, spots: Array<[number, number, number]>, scale = 0.42) {
  const out: Phaser.GameObjects.Image[] = [];
  if (!scene.textures.exists('scr-menu-lantern')) return out;
  spots.forEach(([x, y, s], i) => {
    const l = scene.add.image(x, y, 'scr-menu-lantern').setOrigin(0.5, 0).setScale(scale * s);
    scene.tweens.add({ targets: l, angle: { from: -4, to: 4 }, duration: 1700 + i * 230, delay: i * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    out.push(l);
  });
  return out;
}

/**
 * Banderole au pinceau (rouge « Joueur 1, choisis ton chat », noire « Neko Senshi ») :
 * bande inclinée aux extrémités déchirées, texte par-dessus.
 */
export function brushBanner(
  scene: Phaser.Scene, x: number, y: number, text: string,
  opts: { color?: number; textColor?: string; fontSize?: number; angle?: number; padX?: number; h?: number } = {},
) {
  const c = scene.add.container(x, y);
  const t = scene.add
    .text(0, 0, text, { fontFamily: FONT.title, fontSize: `${opts.fontSize ?? 26}px`, color: opts.textColor ?? CSS.washi })
    .setOrigin(0.5);
  const w = t.width + (opts.padX ?? 70) * 2;
  const h = opts.h ?? Math.round((opts.fontSize ?? 26) * 1.7);
  const g = scene.add.graphics();
  g.fillStyle(opts.color ?? PALETTE.vermilion, 1);
  // Bord haut et bas légèrement irréguliers, pointes déchirées aux deux bouts
  const pts: Phaser.Math.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) pts.push(new Phaser.Math.Vector2(-w / 2 + 14 + (i / steps) * (w - 28), -h / 2 + ((i * 7) % 5) - 2));
  pts.push(new Phaser.Math.Vector2(w / 2 + 10, -h / 2 + 4), new Phaser.Math.Vector2(w / 2 - 12, -h / 6), new Phaser.Math.Vector2(w / 2 + 6, h / 8), new Phaser.Math.Vector2(w / 2 - 6, h / 2 - 2));
  for (let i = steps; i >= 0; i--) pts.push(new Phaser.Math.Vector2(-w / 2 + 14 + (i / steps) * (w - 28), h / 2 - ((i * 5) % 4) + 1));
  pts.push(new Phaser.Math.Vector2(-w / 2 - 10, h / 2 - 6), new Phaser.Math.Vector2(-w / 2 + 8, h / 8), new Phaser.Math.Vector2(-w / 2 - 6, -h / 6), new Phaser.Math.Vector2(-w / 2 + 4, -h / 2 + 2));
  g.fillPoints(pts, true);
  // Traits de pinceau secs au-dessus et au-dessous
  g.lineStyle(2, opts.color ?? PALETTE.vermilion, 0.9);
  g.lineBetween(-w / 2 + 40, -h / 2 - 5, -w / 2 + 40 + w * 0.3, -h / 2 - 4);
  g.lineBetween(w / 2 - 60 - w * 0.25, h / 2 + 5, w / 2 - 60, h / 2 + 4);
  c.add([g, t]);
  c.setAngle(opts.angle ?? -2);
  return c;
}

/**
 * Bouton rond du kit (btn-round + icône), sinon disque washi dessiné.
 * `label` : petite légende sous le bouton (ex. « Retour », « Réglages »).
 */
export function roundIconButton(scene: Phaser.Scene, x: number, y: number, icon: string, onClick: () => void, size = 92, label?: string) {
  const c = scene.add.container(x, y);
  const states = ['normal', 'pressed'] as const;
  const skins = states.map((s) => (scene.textures.exists(`ui-btn-round_${s}`) ? scene.add.image(0, 0, `ui-btn-round_${s}`).setDisplaySize(size, size) : null));
  if (skins[0]) c.add(skins.filter((s): s is Phaser.GameObjects.Image => !!s));
  else {
    const g = scene.add.graphics();
    g.fillStyle(PALETTE.ink, 1).fillCircle(0, 4, size / 2);
    g.fillStyle(PALETTE.washi, 1).fillCircle(0, 0, size / 2 - 2);
    g.lineStyle(3, 0xb5652b, 1).strokeCircle(0, 0, size / 2 - 8);
    c.add(g);
  }
  skins[1]?.setVisible(false);
  const ic = scene.textures.exists(`icon-${icon}`)
    ? fitArt(scene.add.image(0, -2, `icon-${icon}`), size * 0.5)
    : scene.add.text(0, -2, icon === 'back' ? '←' : icon === 'close' ? '✕' : '?', { fontFamily: FONT.title, fontSize: `${size * 0.45}px`, color: CSS.ink }).setOrigin(0.5);
  c.add(ic);
  if (label) {
    // Légende lisible sur fond sombre : washi cerné d'encre
    c.add(uiText(scene, 0, size / 2 + 18, label, { size: UI.min, color: CSS.washi, stroke: CSS.ink, strokeW: 6 }));
  }
  // Zone de toucher ≥ 88 px (hud.json « controls.minHitArea », actions des layouts)
  const hit = Math.max(UI.hit, size);
  c.setSize(hit, hit + (label ? 30 : 0)).setInteractive({ useHandCursor: true });
  const press = (p: boolean) => {
    if (skins[1]) {
      skins[0]?.setVisible(!p);
      skins[1].setVisible(p);
    }
    ic.y = p ? 2 : -2;
  };
  c.on('pointerdown', () => press(true));
  c.on('pointerout', () => press(false));
  c.on('pointerup', () => {
    press(false);
    playSfx(scene, 'ui-click');
    onClick();
  });
  return c;
}

/** Bord gauche de la maquette 1280×720 centrée sur un écran plus large (EXPAND). */
export function frameX(scene: Phaser.Scene) {
  return (scene.scale.width - 1280) / 2;
}

/**
 * En-tête commun des écrans de menu : titre japonais calligraphié (image du kit `jpImage`,
 * sinon texte pinceau cerné d'encre) au centre, banderole française dessous, et bouton
 * retour rond en haut à gauche. Renvoie les objets créés (à ranger dans un conteneur).
 */
export function screenHeader(
  scene: Phaser.Scene,
  o: { jp: string; fr: string; jpImage?: string; color?: number; textColor?: string; back?: () => void; backLabel?: string; x?: number },
) {
  const x = o.x ?? scene.scale.width / 2;
  const out: Phaser.GameObjects.GameObject[] = [];
  if (o.jpImage && scene.textures.exists(o.jpImage)) out.push(fitRect(scene.add.image(x, UI.titleY, o.jpImage), 400, 88));
  else {
    out.push(scene.add.text(x, UI.titleY, o.jp, {
      fontFamily: FONT.brush, fontSize: `${UI.title}px`, color: CSS.washi, stroke: CSS.ink, strokeThickness: 14,
    }).setOrigin(0.5));
  }
  out.push(brushBanner(scene, x, UI.ribbonY, o.fr, { fontSize: UI.ribbon, color: o.color, textColor: o.textColor, padX: 56, angle: -2 }));
  if (o.back) out.push(roundIconButton(scene, frameX(scene) + 84, 66, 'back', o.back, 92, o.backLabel ?? 'Retour'));
  return out;
}

/** Teinte de joueur par rotation de teinte (pour recolorer un visuel livré en rouge). */
export function hueShift(img: Phaser.GameObjects.Image, fromColor: number, toColor: number) {
  const a = Phaser.Display.Color.IntegerToColor(fromColor);
  const b = Phaser.Display.Color.IntegerToColor(toColor);
  const deg = (b.h - a.h) * 360;
  if (Math.abs(deg) < 1) return img;
  try {
    const f = (img as unknown as { enableFilters: () => { filters: { internal: { addColorMatrix: () => { colorMatrix: { hue: (d: number) => void; saturate: (s: number, m?: boolean) => void } } } } } }).enableFilters();
    const cm = f.filters.internal.addColorMatrix();
    cm.colorMatrix.hue(deg);
  } catch {
    img.setTint(toColor);
  }
  return img;
}

/** Met une image à l'échelle pour tenir dans un rectangle w×h (logique). */
export function fitRect<T extends Phaser.GameObjects.Image>(img: T, w: number, h: number): T {
  return img.setScale(Math.min(w / img.width, h / img.height));
}
