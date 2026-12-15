import Phaser from 'phaser';
import { fitArt } from '../ui/widgets';
import { CSS, FONT } from '../config/constants';
import { isIOS } from '../platform/guards';
import { enterFullscreen } from '../platform/fullscreen';
import { services } from '../services';
import { playMusic } from '../audio/music';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    services.bg3d?.setMode('menu');
    services.bg3d?.setMood('idle');
    playMusic(this, 'title');
    const { width: W, height: H } = this.scale;

    if (this.textures.exists('logo') && this.textures.exists('scr-title-bg-sakura')) {
      this.buildKitTitle(W, H);
    } else {
      this.buildBasicTitle(W, H);
    }

    this.input.once('pointerup', () => {
      // Plein écran : Android oui ; iOS Safari non (passer par « Ajouter à l'écran d'accueil »).
      // Toute la page passe en plein écran (pas seulement le canvas) + verrou paysage sur Android
      if (!isIOS()) void enterFullscreen();
      this.cameras.main.fadeOut(250, 27, 27, 47);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Menu'));
    });
  }

  /** Écran titre du kit livré (mockups/03-title.png). */
  private buildKitTitle(W: number, H: number) {
    const bg = this.add.image(W / 2, H / 2, 'scr-title-bg-sakura');
    bg.setScale(Math.max(W / bg.width, H / bg.height));
    const moshi = fitArt(this.add.image(W * 0.75, H * 0.53, 'moshi'), 600);
    this.tweens.add({ targets: moshi, y: moshi.y - 10, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const logo = fitArt(this.add.image(W * 0.3, H * 0.37, 'logo'), 620);
    this.tweens.add({ targets: logo, scale: logo.scale * 1.03, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.startPrompt(W * 0.3, H * 0.81);
  }

  /**
   * « Touche pour commencer » : gros, très contrasté (washi cerné d'encre sur trait d'encre),
   * qui respire doucement (échelle) sans jamais devenir pâle.
   */
  private startPrompt(x: number, y: number) {
    const c = this.add.container(x, y);
    const jp = this.add.text(0, -30, 'タッチしてスタート', { fontFamily: FONT.title, fontSize: '34px', color: CSS.gold, stroke: CSS.ink, strokeThickness: 8 }).setOrigin(0.5);
    const fr = this.add.text(0, 22, 'Touche pour commencer', { fontFamily: FONT.title, fontSize: '46px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 10 }).setOrigin(0.5);
    const w = Math.max(jp.width, fr.width) + 150;
    if (this.textures.exists('scr-title-start-ink')) {
      const ink = this.add.image(0, -2, 'scr-title-start-ink');
      ink.setDisplaySize(w, 150);
      c.add(ink);
    } else {
      c.add(this.add.rectangle(0, 0, w, 130, 0x1b1b2f, 0.92).setStrokeStyle(4, 0xf2c14e));
    }
    c.add([jp, fr]);
    this.tweens.add({ targets: c, scale: 1.06, duration: 750, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return c;
  }

  /** Écran titre de repli (sans le kit). */
  private buildBasicTitle(W: number, H: number) {
    const shade = this.add.graphics();
    shade.fillGradientStyle(0x1b1b2f, 0x1b1b2f, 0x1b1b2f, 0x1b1b2f, 0, 0, 0.6, 0.6);
    shade.fillRect(0, 0, W, H);

    const moshi = fitArt(this.add.image(W * 0.5, H * 0.54, 'moshi'), 360);
    this.tweens.add({ targets: moshi, y: moshi.y - 10, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    if (this.textures.exists('logo')) {
      this.add.image(W / 2, 130, 'logo').setScale(0.4);
    } else {
      this.add
        .text(W / 2, 92, 'モシモシ・ガン', { fontFamily: FONT.title, fontSize: '76px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 14 })
        .setOrigin(0.5);
      this.add
        .text(W / 2, 168, 'MOSHI MOSHI GUN', { fontFamily: FONT.title, fontSize: '46px', color: CSS.vermilion, stroke: CSS.ink, strokeThickness: 10 })
        .setOrigin(0.5);
    }

    this.startPrompt(W / 2, H - 80);
  }
}
