import Phaser from 'phaser';
import type { JudgmentDef } from '../config/judgments';
import { CSS, FONT, PALETTE } from '../config/constants';
import { firstTexture, fitArt, slice } from './widgets';
import { brushBanner, fitRect } from './artKit';

/** Le kit du Jugement (maquette 14-judgment.png) est-il livré ? */
export function hasJudgmentKit(scene: Phaser.Scene) {
  return scene.textures.exists('scr-judgment-scroll-body') && scene.textures.exists('scr-judgment-scroll-left');
}

/**
 * Jugement de Moshi plein écran (maquette 14-judgment.png, ui/screens/judgment/layout.json) :
 * gongs, titre モシの裁き, rouleau horizontal qui se déroule depuis le centre (ancre 640,415),
 * Moshi dans sa pose du jugement, titre calligraphié, nom et règle.
 * Renvoie le conteneur (profondeur 95) et la zone qui ferme au toucher.
 */
export function buildJudgment(scene: Phaser.Scene, j: JudgmentDef) {
  const { width: W, height: H } = scene.scale;
  const cx = W / 2;
  const o = scene.add.container(0, (H - 720) / 2).setDepth(95);

  // Fond : nuit + lignes de vitesse
  const shade = scene.add.rectangle(cx, 360, W, H + 4, 0x23224f, 0.88).setInteractive();
  o.add(shade);
  const lines = scene.add.graphics();
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + (i % 3) * 0.03;
    const r0 = 260 + (i % 5) * 30;
    lines.lineStyle(2 + (i % 3), 0xffffff, 0.08 + (i % 4) * 0.03);
    lines.lineBetween(cx + Math.cos(a) * r0, 415 + Math.sin(a) * r0 * 0.7, cx + Math.cos(a) * 1100, 415 + Math.sin(a) * 800);
  }
  o.add(lines);
  scene.tweens.add({ targets: lines, angle: 2, duration: 3000, yoyo: true, repeat: -1 });

  // Gongs et titre
  if (scene.textures.exists('scr-judgment-gong')) {
    for (const [x, d] of [[cx - 343, 0], [cx + 343, 120]] as const) {
      const g = fitArt(scene.add.image(x, 72, 'scr-judgment-gong'), 136);
      o.add(g);
      scene.tweens.add({ targets: g, angle: { from: -6, to: 6 }, duration: 160, delay: d, yoyo: true, repeat: 5, ease: 'Sine.easeInOut', onComplete: () => g.setAngle(0) });
    }
  }
  if (scene.textures.exists('scr-judgment-judgment_jp')) o.add(fitRect(scene.add.image(cx, 74, 'scr-judgment-judgment_jp'), 400, 92));
  else o.add(scene.add.text(cx, 74, 'モシの裁き', { fontFamily: FONT.brush, fontSize: '64px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 10 }).setOrigin(0.5));
  o.add(brushBanner(scene, cx, 137, 'Jugement de Moshi', { fontSize: 22 }));

  // Rouleau : corps 9-slice (1070×388) entre deux baguettes ; il se déroule horizontalement
  const scroll = scene.add.container(cx, 416);
  const body = slice(scene, 'scr-judgment-scroll-body', 1070, 388);
  if (body) scroll.add(body);
  else scroll.add(scene.add.rectangle(0, 0, 1070, 388, PALETTE.washi).setStrokeStyle(4, PALETTE.ink));
  const rodL = slice(scene, 'scr-judgment-scroll-left', 28, 432);
  const rodR = slice(scene, 'scr-judgment-scroll-right', 28, 432);
  rodL?.setPosition(-548, 0);
  rodR?.setPosition(548, 0);
  const content = scene.add.container(0, 0);
  const moshi = fitArt(scene.add.image(-272, -10, firstTexture(scene, `moshi-judgment-${j.id}`, 'moshi')), 520);
  const title = scene.textures.exists(`judg-title-${j.id}`)
    ? fitRect(scene.add.image(225, -92, `judg-title-${j.id}`), 520, 140)
    : scene.add.text(225, -92, `${j.emoji} ${j.nameJp}`, { fontFamily: FONT.brush, fontSize: '96px', color: CSS.ink }).setOrigin(0.5);
  const name = brushBanner(scene, 225, 12, j.name, { fontSize: 32, angle: -2, padX: 90 });
  const desc = scene.add
    .text(225, 107, j.description, { fontFamily: FONT.ui, fontSize: '26px', color: CSS.ink, fontStyle: 'bold', align: 'center', wordWrap: { width: 500 }, lineSpacing: 6 })
    .setOrigin(0.5);
  content.add([title, name, desc]);
  scroll.add(content);
  if (rodL) scroll.add(rodL);
  if (rodR) scroll.add(rodR);
  o.add(scroll);
  o.add(moshi);
  moshi.setPosition(cx - 272, 406);

  // Déroulé : le papier s'élargit depuis le centre, les baguettes s'écartent, le texte apparaît
  const reveal = { w: 60 };
  const apply = () => {
    body?.setSize(reveal.w * 2, 388 * 2);
    rodL?.setX(-reveal.w / 2 - 6);
    rodR?.setX(reveal.w / 2 + 6);
  };
  apply();
  content.setAlpha(0);
  scene.tweens.add({ targets: reveal, w: 1070, duration: 520, ease: 'Cubic.easeOut', onUpdate: apply, onComplete: apply });
  scene.tweens.add({ targets: content, alpha: 1, duration: 260, delay: 380 });
  moshi.setScale(moshi.scale * 0.3).setAlpha(0);
  scene.tweens.add({ targets: moshi, scale: moshi.scale / 0.3, alpha: 1, duration: 420, delay: 260, ease: 'Back.easeOut' });
  return { container: o, tapZone: shade };
}
