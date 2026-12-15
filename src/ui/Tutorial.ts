import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import { Button } from './widgets';
import { brushBanner, fitRect, lanterns, nightBackground, roundIconButton } from './artKit';

/**
 * Pages du tutoriel (maquettes 24-tutorial-0N). La page « Furie » livrée (figure_02) n'est pas
 * reprise : la Furie a été remplacée par les PV ; ses explications passent dans la page Omamori.
 */
const PAGES: Array<{ figure: string; title: string; lines: string[]; tip: string }> = [
  {
    figure: 'scr-tutorial-figure_01', title: 'Le lance-pierre',
    lines: ['Pose le doigt sur ton chat.', 'Glisse en arrière pour viser,', 'puis relâche pour tirer.'],
    tip: 'Plus tu tires loin, plus le tir est puissant.',
  },
  {
    figure: 'scr-tutorial-figure_03', title: 'PV et Omamori',
    lines: ['Chaque coup reçu retire des PV.', 'À 0 PV ou hors de l’arène,', 'tu perds un de tes 3 Omamori.'],
    tip: 'Le dernier chat debout gagne.',
  },
  {
    figure: 'scr-tutorial-figure_04', title: 'Le vent',
    lines: ['La carpe indique le sens du vent.', 'Plus elle se tend, plus le vent', 'dévie les tirs.'],
    tip: 'Le vent change à chaque tour.',
  },
  {
    figure: 'scr-tutorial-figure_05', title: 'Les Jugements',
    lines: ['Tous les trois tours de table,', 'Moshi change les règles.', 'Pendant sa sieste, le vent tombe.'],
    tip: 'Lis bien son parchemin !',
  },
];

export function hasTutorialKit(scene: Phaser.Scene) {
  return PAGES.every((p) => scene.textures.exists(p.figure)) && scene.textures.exists('ui-scroll_body');
}

/** Tutoriel « Comment jouer » plein écran, sur un rouleau ; 4 pages. */
export function openTutorial(scene: Phaser.Scene, onClose?: () => void) {
  const { width: W } = scene.scale;
  const ox = (W - 1280) / 2;
  const root = scene.add.container(0, 0).setDepth(300).setScrollFactor(0);
  const close = () => {
    root.destroy();
    onClose?.();
  };
  const bg = nightBackground(scene).setInteractive();
  root.add(bg);
  root.add(lanterns(scene, [[ox + 1190, -10, 0.9]]));
  root.add(roundIconButton(scene, ox + 84, 62, 'back', close));
  if (scene.textures.exists('scr-tutorial-title_jp')) root.add(scene.add.image(W / 2, 58, 'scr-tutorial-title_jp').setScale(0.42));
  root.add(brushBanner(scene, W / 2, 106, 'Comment jouer', { fontSize: 24, angle: -2 }));
  // Rouleau : corps + baguettes (maquette : 60..1220 × 158..584)
  root.add(scene.add.image(W / 2, 371, 'ui-scroll_body').setDisplaySize(1120, 420));
  if (scene.textures.exists('ui-scroll_top')) root.add(scene.add.image(W / 2, 158, 'ui-scroll_top').setDisplaySize(1160, 30));
  if (scene.textures.exists('ui-scroll_bottom')) root.add(scene.add.image(W / 2, 584, 'ui-scroll_bottom').setDisplaySize(1160, 30));

  const page = scene.add.container(0, 0);
  const foot = scene.add.container(0, 0);
  root.add([page, foot]);
  let idx = 0;
  const show = (i: number) => {
    idx = Phaser.Math.Clamp(i, 0, PAGES.length - 1);
    page.removeAll(true);
    foot.removeAll(true);
    const p = PAGES[idx];
    const fig = fitRect(scene.add.image(ox + 118 + 240, 195 + 172, p.figure), 480, 345);
    const title = brushBanner(scene, ox + 885, 238, p.title, { color: PALETTE.ink, fontSize: 32, angle: -2, padX: 90 });
    const lines = scene.add
      .text(ox + 885, 370, p.lines.join('\n'), { fontFamily: FONT.ui, fontSize: '26px', color: CSS.ink, fontStyle: 'bold', align: 'center', lineSpacing: 18 })
      .setOrigin(0.5);
    const div = scene.add.graphics();
    div.lineStyle(3, 0xd9a066, 1).lineBetween(ox + 655, 458, ox + 1125, 456);
    const tip = scene.add
      .text(ox + 900, 500, p.tip, { fontFamily: FONT.ui, fontSize: '21px', color: '#9B1B30', fontStyle: 'bold' })
      .setOrigin(0.5);
    const tri = scene.add.triangle(tip.x - tip.width / 2 - 22, 500, 0, 9, 14, 0, 14, 18, 0x9b1b30);
    page.add([fig, title, lines, div, tip, tri]);
    page.setAlpha(0);
    scene.tweens.add({ targets: page, alpha: 1, duration: 180 });

    // Pied : page / précédent, progression (sakura = page courante), suivant / c'est parti
    if (idx === 0) {
      foot.add(brushBanner(scene, ox + 195, 646, `${idx + 1} / ${PAGES.length}`, { color: PALETTE.ink, textColor: CSS.gold, fontSize: 30, padX: 40 }));
    } else {
      foot.add(new Button(scene, ox + 208, 646, '◀  Précédent', () => show(idx - 1), { w: 275, h: 75, variant: 'secondary', fontSize: 24 }));
    }
    const px0 = W / 2 - ((PAGES.length - 1) * 52) / 2;
    const bar = scene.add.graphics();
    bar.lineStyle(5, 0xfff8ec, 1).lineBetween(px0, 646, px0 + (PAGES.length - 1) * 52, 646);
    foot.add(bar);
    PAGES.forEach((_, k) => {
      const x = px0 + k * 52;
      if (k === idx && scene.textures.exists('icon-sakura')) foot.add(fitRect(scene.add.image(x, 646, 'icon-sakura'), 46, 46));
      else foot.add(scene.add.circle(x, 646, k === idx ? 18 : 13, k < idx ? 0xf2c14e : 0xfff8ec).setStrokeStyle(4, PALETTE.ink));
    });
    const last = idx === PAGES.length - 1;
    foot.add(new Button(scene, ox + 1066, 646, last ? 'C’est parti !' : '▶  Suivant', () => (last ? close() : show(idx + 1)), { w: 285, h: 75, fontSize: 26 }));
  };
  show(0);
  return root;
}
