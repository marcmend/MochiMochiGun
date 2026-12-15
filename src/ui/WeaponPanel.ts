import Phaser from 'phaser';
import { WEAPONS, type WeaponBehavior } from '../config/weapons';
import { ASSET_SCALE, CSS, FONT, PALETTE } from '../config/constants';
import { fitArt, slice } from './widgets';
import { brushBanner } from './artKit';

/** Effet en quelques mots, d'après le comportement de l'arme. */
const BEHAVIOR_TEXT: Record<WeaponBehavior, string> = {
  explode: 'Explose à l’impact',
  bounce: 'Rebondit sur le décor',
  roll: 'Roule au sol avant d’exploser',
  gust: 'Bourrasque sans dégâts',
  sticky: 'Colle le chat pendant un tour',
  sonic: 'Onde de choc · gros recul',
  ray: 'Rayon qui traverse le décor',
  cone: 'Onde en cône devant toi',
  sumo: 'Tu t’écrases avec le boulet',
  harpoon: 'Agrippe et attire la cible',
};

/** Le kit de l'écran armes (maquettes 13-weapons*.png) est-il livré ? */
export function hasWeaponKit(scene: Phaser.Scene) {
  return scene.textures.exists('scr-weapons-weapon_normal') && scene.textures.exists('ui-panel-dark');
}

/**
 * Panneau « Choisis ton arme » du HUD (ui/screens/weapons/layout*.json) : une ligne 9-slice
 * par arme (normal / active / ultimate), icône, nom, effet ; fermeture (btn-close) et « passer ».
 */
export function buildWeaponPanel(
  scene: Phaser.Scene,
  opts: { weapons: string[]; current: string; onPick: (id: string) => void; onSkip: () => void; onClose: () => void },
): Phaser.GameObjects.Container {
  const { width: W, height: H } = scene.scale;
  // Ancré à droite comme sur la maquette (panneau 620..1210 pour un écran de 1280)
  const ox = W - 1280;
  const p = scene.add.container(ox, (H - 720) / 2).setDepth(80);
  const shade = scene.add.rectangle(W / 2 - ox, 360, W, H, PALETTE.ink, 0.35).setInteractive();
  shade.on('pointerup', opts.onClose);
  p.add(shade);

  const n = opts.weapons.length;
  const top = 62;
  const rowsTop = 203;
  const bottom = Math.max(470, rowsTop + n * 109 + 24);
  const panel = slice(scene, 'ui-panel-dark', 590, bottom - top);
  if (panel) p.add(panel.setPosition(915, (top + bottom) / 2).setInteractive());
  if (scene.textures.exists('scr-weapons-title_jp')) p.add(scene.add.image(905, 112, 'scr-weapons-title_jp').setScale(0.38));
  else p.add(scene.add.text(905, 112, '装備', { fontFamily: FONT.brush, fontSize: '52px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 8 }).setOrigin(0.5));
  p.add(brushBanner(scene, 905, 160, 'Choisis ton arme', { fontSize: 22 }));

  // Fermer (btn-close 1157,31 70×70)
  const closeKey = scene.textures.exists('ui-btn-close_normal') ? 'ui-btn-close_normal' : null;
  const close = closeKey
    ? scene.add.image(1192, 66, closeKey).setDisplaySize(70, 70)
    : scene.add.text(1192, 66, '✕', { fontFamily: FONT.title, fontSize: '36px', color: CSS.washi }).setOrigin(0.5);
  close.setInteractive({ useHandCursor: true }).on('pointerup', opts.onClose);
  if (closeKey) close.on('pointerdown', () => scene.textures.exists('ui-btn-close_pressed') && (close as Phaser.GameObjects.Image).setTexture('ui-btn-close_pressed').setDisplaySize(70, 70));
  p.add(close);

  // Passer son tour : petit bouton rond en haut à gauche du panneau
  const skip = scene.add.container(668, 112);
  const sg = scene.add.graphics();
  sg.fillStyle(PALETTE.washi, 1).fillCircle(0, 0, 24).lineStyle(3, PALETTE.ink, 1).strokeCircle(0, 0, 24);
  skip.add(sg);
  if (scene.textures.exists('icon-skip-turn')) skip.add(fitArt(scene.add.image(0, 0, 'icon-skip-turn'), 28));
  skip.add(scene.add.text(0, 36, 'Passer', { fontFamily: FONT.ui, fontSize: '15px', color: CSS.washi, fontStyle: 'bold' }).setOrigin(0.5));
  skip.setSize(60, 80).setInteractive({ useHandCursor: true }).on('pointerup', opts.onSkip);
  p.add(skip);

  opts.weapons.forEach((id, i) => {
    const def = WEAPONS[id];
    if (!def) return;
    const isUlt = def.kind === 'ultimate';
    const active = id === opts.current;
    const y = rowsTop + i * 109 + 48;
    const row = scene.add.container(913, y);
    const skin = slice(scene, `scr-weapons-weapon_${active ? 'active' : isUlt ? 'ultimate' : 'normal'}`, 546, 96);
    if (skin) row.add(skin);
    // Icône dans son cadre
    const fg = scene.add.graphics();
    fg.fillStyle(PALETTE.ink, 1).fillRoundedRect(-262, -40, 78, 80, 12);
    fg.fillStyle(isUlt ? 0xfff1c8 : 0xfbe1dc, 1).fillRoundedRect(-258, -37, 70, 72, 9);
    row.add(fg);
    const ik = scene.textures.exists(`gun-icon-${id}`) ? `gun-icon-${id}` : scene.textures.exists(`gun-${id}`) ? `gun-${id}` : null;
    if (ik) row.add(fitArt(scene.add.image(-223, -1, ik), 66));
    const tag = def.kind === 'signature' ? 'Signature' : isUlt ? 'Hissatsu · Prêt !' : 'Bento';
    const sub = isUlt ? tag : `${tag} · ${BEHAVIOR_TEXT[def.behavior]}`;
    row.add(scene.add.text(-160, -16, def.name, { fontFamily: FONT.title, fontSize: '25px', color: CSS.ink }).setOrigin(0, 0.5));
    row.add(scene.add.text(-160, 20, sub, { fontFamily: FONT.ui, fontSize: '18px', color: active ? '#8A6418' : '#6B5A8A', fontStyle: 'bold' }).setOrigin(0, 0.5));
    if (active && scene.textures.exists('scr-pass-play-selected')) row.add(scene.add.image(232, 0, 'scr-pass-play-selected').setScale(ASSET_SCALE * 1.05));
    else if (isUlt && scene.textures.exists('icon-sakura')) row.add(fitArt(scene.add.image(232, 0, 'icon-sakura'), 40));
    row.setSize(546, 96).setInteractive({ useHandCursor: true });
    row.on('pointerdown', () => row.setScale(0.98));
    row.on('pointerout', () => row.setScale(1));
    row.on('pointerup', () => {
      row.setScale(1);
      opts.onPick(id);
    });
    p.add(row);
  });
  return p;
}
