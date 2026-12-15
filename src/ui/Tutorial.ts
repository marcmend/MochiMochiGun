import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import { Button, UI } from './widgets';
import { brushBanner, fitRect, lanterns, nightBackground, screenHeader } from './artKit';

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
  // Rouleau : corps + baguettes, sous l'en-tête commun
  root.add(scene.add.image(W / 2, 372, 'ui-scroll_body').setDisplaySize(1140, 396));
  if (scene.textures.exists('ui-scroll_top')) root.add(scene.add.image(W / 2, 174, 'ui-scroll_top').setDisplaySize(1180, 30));
  if (scene.textures.exists('ui-scroll_bottom')) root.add(scene.add.image(W / 2, 570, 'ui-scroll_bottom').setDisplaySize(1180, 30));
  root.add(screenHeader(scene, { jp: '遊び方', fr: 'Comment jouer', jpImage: 'scr-tutorial-title_jp', back: close }));

  const page = scene.add.container(0, 0);
  const foot = scene.add.container(0, 0);
  root.add([page, foot]);
  let idx = 0;
  const show = (i: number) => {
    idx = Phaser.Math.Clamp(i, 0, PAGES.length - 1);
    page.removeAll(true);
    foot.removeAll(true);
    const p = PAGES[idx];
    const fig = fitRect(scene.add.image(ox + 105 + 230, 372, p.figure), 460, 330);
    const title = brushBanner(scene, ox + 875, 236, p.title, { color: PALETTE.ink, fontSize: 36, angle: -2, padX: 70 });
    const lines = scene.add
      .text(ox + 875, 362, p.lines.join('\n'), { fontFamily: FONT.ui, fontSize: '30px', color: CSS.ink, fontStyle: 'bold', align: 'center', lineSpacing: 10 })
      .setOrigin(0.5);
    if (lines.width > 560) lines.setScale(560 / lines.width);
    const div = scene.add.graphics();
    div.lineStyle(3, 0xd9a066, 1).lineBetween(ox + 615, 460, ox + 1135, 458);
    const tip = scene.add
      .text(ox + 890, 506, p.tip, { fontFamily: FONT.ui, fontSize: '28px', color: '#8E1527', fontStyle: 'bold', align: 'center', wordWrap: { width: 500 } })
      .setOrigin(0.5);
    const tri = scene.add.triangle(tip.x - tip.width / 2 - 24, 506, 0, 10, 16, 0, 16, 20, 0x8e1527);
    page.add([fig, title, lines, div, tip, tri]);
    page.setAlpha(0);
    scene.tweens.add({ targets: page, alpha: 1, duration: 180 });

    // Pied : page / précédent, progression (sakura = page courante), suivant / c'est parti
    const fy = UI.ctaY;
    if (idx === 0) {
      foot.add(brushBanner(scene, ox + 200, fy, `${idx + 1} / ${PAGES.length}`, { color: PALETTE.ink, textColor: CSS.gold, fontSize: 34, padX: 40 }));
    } else {
      foot.add(new Button(scene, ox + 200, fy, 'Précédent', () => show(idx - 1), { w: 300, h: UI.ctaH, variant: 'secondary', jp: '前へ', icon: 'back' }));
    }
    const px0 = W / 2 - ((PAGES.length - 1) * 56) / 2;
    const bar = scene.add.graphics();
    bar.lineStyle(5, 0xfff8ec, 1).lineBetween(px0, fy, px0 + (PAGES.length - 1) * 56, fy);
    foot.add(bar);
    PAGES.forEach((_, k) => {
      const x = px0 + k * 56;
      if (k === idx && scene.textures.exists('icon-sakura')) foot.add(fitRect(scene.add.image(x, fy, 'icon-sakura'), 50, 50));
      else foot.add(scene.add.circle(x, fy, k === idx ? 20 : 14, k < idx ? 0xf2c14e : 0xfff8ec).setStrokeStyle(4, PALETTE.ink));
    });
    const last = idx === PAGES.length - 1;
    foot.add(new Button(scene, ox + 1070, fy, last ? 'C’est parti !' : 'Suivant', () => (last ? close() : show(idx + 1)), { w: 320, h: UI.ctaH, jp: last ? '始め！' : '次へ', icon: last ? 'check' : 'play' }));
  };
  show(0);
  return root;
}
