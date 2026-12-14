import Phaser from 'phaser';
import { generatePlaceholders } from '../art/placeholders';
import { queueLoadingScreen, queueManifest, queueManifestAssets } from '../art/assets';
import { preloadMusic } from '../audio/music';
import { applyArtMeta } from '../art/artMeta';
import { CSS, FONT, PALETTE } from '../config/constants';
import { slice } from '../ui/widgets';
import { brushBanner, lanterns, nightBackground } from '../ui/artKit';

/** Astuces de Moshi affichées pendant le chargement. */
const TIPS = [
  'Le vent fait dévier les tirs.\nRegarde la carpe avant de viser.',
  'Tire en arrière comme un lance-pierre :\nplus l’élastique est long, plus ça part fort.',
  'Ta fleur de sakura pleine ?\nTouche-la pour lancer ton Hissatsu !',
  'Sortir de l’arène coûte un Omamori.\nLe dernier chat debout gagne.',
  'Tous les 3 tours, Moshi rend un Jugement\nqui change les règles.',
  'Glisse ailleurs sur l’écran\npour regarder toute l’arène.',
];

/**
 * Charge les vrais assets s'ils sont livrés, puis complète avec les placeholders.
 * Écran de chargement d'après la maquette 10-loading.png (Moshi endormi, astuce, pelote
 * qui roule sur le fil) : ses images sont chargées d'abord, en petit lot prioritaire.
 */
export class BootScene extends Phaser.Scene {
  private progress?: (p: number) => void;

  constructor() {
    super('Boot');
  }

  preload() {
    this.load.on('loaderror', () => undefined); // un asset absent n'est pas une erreur : placeholder
    queueManifest(this);
    queueLoadingScreen(this);
  }

  create() {
    this.buildLoadingScreen();
    const n = queueManifestAssets(this);
    if (n > 0) {
      this.load.on('progress', (p: number) => this.progress?.(p));
      this.load.once('complete', () => this.finish());
      this.load.start();
    } else {
      this.finish();
    }
  }

  private buildLoadingScreen() {
    const { width: W } = this.scale;
    const ox = (W - 1280) / 2;
    nightBackground(this);
    const moon = this.add.graphics();
    moon.lineStyle(6, 0x4a4a8c, 0.7).strokeCircle(W / 2, 360, 470);
    lanterns(this, [[ox + 76, -25, 1], [ox + 192, -60, 0.55], [W - ox - 76, -25, 1], [W - ox - 192, -60, 0.55]]);

    // Moshi qui dort sur son nuage
    if (this.textures.exists('moshi-sleep')) {
      const m = this.add.image(ox + 375, 370, 'moshi-sleep');
      m.setScale(470 / Math.max(m.width, m.height));
      this.tweens.add({ targets: m, scaleY: m.scaleY * 1.02, y: m.y - 3, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    // Bulle « Astuce de Moshi » (dialog-bubble 9-slice, queue vers Moshi)
    const bx = ox + 872;
    const bubble = slice(this, 'ui-dialog-bubble', 600, 240);
    if (bubble) bubble.setPosition(bx, 268);
    else this.add.graphics().fillStyle(PALETTE.washi, 1).fillRoundedRect(bx - 300, 148, 600, 240, 28);
    brushBanner(this, bx, 212, 'Astuce de Moshi', { fontSize: 22, angle: -3 });
    this.add.text(bx, 300, Phaser.Utils.Array.GetRandom(TIPS), {
      fontFamily: FONT.ui, fontSize: '25px', color: CSS.ink, fontStyle: 'bold', align: 'center', lineSpacing: 6,
    }).setOrigin(0.5);
    this.add.text(bx - 8, 497, 'Chargement', { fontFamily: FONT.title, fontSize: '54px', color: CSS.washi }).setOrigin(0.5);

    // Barre : fil rouge sur la piste (slot progress 184,590 884×56), pelote au bout
    const x0 = ox + 184;
    const pct = this.add.text(ox + 1140, 618, '0 %', { fontFamily: FONT.title, fontSize: '34px', color: CSS.gold }).setOrigin(0.5);
    if (this.textures.exists('scr-loading-track') && this.textures.exists('scr-loading-thread')) {
      this.add.image(x0, 590, 'scr-loading-track').setOrigin(0).setScale(0.5);
      const thread = this.add.image(x0, 590, 'scr-loading-thread').setOrigin(0).setScale(0.5);
      const yarn = this.textures.exists('scr-loading-yarn') ? this.add.image(x0 + 13, 618, 'scr-loading-yarn').setScale(0.5) : null;
      this.progress = (p) => {
        thread.setCrop(0, 0, 26 + 1704 * p, thread.height);
        if (yarn) {
          yarn.x = x0 + 13 + 852 * p;
          yarn.angle = p * 720;
        }
        pct.setText(`${Math.round(p * 100)} %`);
      };
    } else {
      const g = this.add.graphics();
      this.progress = (p) => {
        g.clear();
        g.fillStyle(0x6b6aa8, 1).fillRoundedRect(x0, 608, 884, 18, 9);
        g.fillStyle(PALETTE.vermilion, 1).fillRoundedRect(x0, 608, Math.max(18, 884 * p), 18, 9);
        pct.setText(`${Math.round(p * 100)} %`);
      };
    }
    this.progress(0);
  }

  private finish() {
    this.progress?.(1);
    applyArtMeta(this);
    generatePlaceholders(this);
    preloadMusic(this.game);
    this.scene.start('Title');
  }
}
