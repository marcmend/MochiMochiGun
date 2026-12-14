import Phaser from 'phaser';
import { catById } from '../config/cats';
import { ASSET_SCALE, CSS, FONT, PALETTE, PLAYER_COLORS, PLAYER_CSS } from '../config/constants';
import { firstTexture, fitArt, hasKanji } from '../ui/widgets';
import { services, type MatchSetup } from '../services';
import { playMusic } from '../audio/music';

/**
 * Ouverture du combat par Moshi :
 * shōji qui s'ouvre → Moshi sur son trône → présentation de chaque combattant → arène → 「始め!」
 * Touche l'écran pour passer.
 */
export class IntroScene extends Phaser.Scene {
  private setup!: MatchSetup;
  private done = false;

  constructor() {
    super('Intro');
  }

  init(data: MatchSetup) {
    this.setup = data;
    this.done = false;
  }

  create() {
    const { width: W, height: H } = this.scale;
    services.bg3d?.setMode('menu');
    services.bg3d?.setMood('announce', 6);

    this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.35);
    this.input.on('pointerup', () => this.finish());

    const steps: Array<(next: () => void) => void> = [
      (n) => this.shoji(n),
      (n) => this.moshiWelcome(n),
      ...this.setup.players.map((_, i) => (n: () => void) => this.fighterCard(i, n)),
      (n) => this.arenaCard(n),
      (n) => this.hajime(n),
    ];
    const run = (i: number) => {
      if (this.done) return;
      if (i >= steps.length) return this.finish();
      steps[i](() => run(i + 1));
    };
    run(0);

    const skip = this.add
      .text(W - 30, H - 24, 'Touche pour passer ▸▸', { fontFamily: FONT.ui, fontSize: '16px', color: CSS.washi, fontStyle: 'bold' })
      .setOrigin(1, 1)
      .setAlpha(0.7)
      .setDepth(100);
    this.tweens.add({ targets: skip, alpha: 0.3, yoyo: true, repeat: -1, duration: 700 });
  }

  private finish() {
    if (this.done) return;
    this.done = true;
    this.cameras.main.fadeOut(200, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Battle', this.setup));
  }

  private shoji(next: () => void) {
    const { width: W, height: H } = this.scale;
    if (this.textures.exists('scr-intro-shoji-left') && this.textures.exists('scr-intro-shoji-right')) {
      // Panneaux livrés (1680×1440 @2x) : chacun couvre une moitié d'écran, jointure au centre
      const k = H / 720 / 2;
      const left = this.add.image(W / 2, 0, 'scr-intro-shoji-left').setOrigin(1, 0).setScale(k).setDepth(50);
      const right = this.add.image(W / 2, 0, 'scr-intro-shoji-right').setOrigin(0, 0).setScale(k).setDepth(50);
      this.tweens.add({ targets: left, x: 0 - 20, delay: 400, duration: 700, ease: 'Cubic.easeInOut' });
      this.tweens.add({
        targets: right, x: W + 20, delay: 400, duration: 700, ease: 'Cubic.easeInOut',
        onComplete: () => { left.destroy(); right.destroy(); next(); },
      });
      return;
    }
    const panel = (x: number) => {
      const g = this.add.graphics({ x, y: 0 }).setDepth(50);
      g.fillStyle(0xf8f1e3, 1);
      g.fillRect(0, 0, W / 2, H);
      g.lineStyle(10, 0x6e3a17, 1);
      g.strokeRect(0, 0, W / 2, H);
      g.lineStyle(5, 0x6e3a17, 1);
      for (let i = 1; i < 4; i++) g.lineBetween((W / 2 / 4) * i, 0, (W / 2 / 4) * i, H);
      for (let j = 1; j < 5; j++) g.lineBetween(0, (H / 5) * j, W / 2, (H / 5) * j);
      return g;
    };
    const left = panel(0);
    const right = panel(W / 2);
    this.tweens.add({ targets: left, x: -W / 2, delay: 400, duration: 700, ease: 'Cubic.easeInOut' });
    this.tweens.add({
      targets: right, x: W, delay: 400, duration: 700, ease: 'Cubic.easeInOut',
      onComplete: () => { left.destroy(); right.destroy(); next(); },
    });
  }

  private moshiWelcome(next: () => void) {
    const { width: W, height: H } = this.scale;
    const m = fitArt(this.add.image(W / 2, H + 300, firstTexture(this, 'moshi-announce', 'moshi')), 420);
    this.tweens.add({ targets: m, y: H * 0.58, duration: 500, ease: 'Back.easeOut' });
    const jp = this.add
      .text(W / 2, 80, 'モシの大会へようこそ！', { fontFamily: FONT.brush, fontSize: '52px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 })
      .setOrigin(0.5).setScale(0);
    const fr = this.add
      .text(W / 2, 140, 'Bienvenue au tournoi de Moshi !', { fontFamily: FONT.ui, fontSize: '24px', color: CSS.gold, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 6 })
      .setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: jp, scale: 1, delay: 300, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: fr, alpha: 1, delay: 500, duration: 300 });
    this.time.delayedCall(2000, () => {
      this.tweens.add({ targets: [m, jp, fr], alpha: 0, duration: 250, onComplete: () => { m.destroy(); jp.destroy(); fr.destroy(); next(); } });
    });
  }

  private fighterCard(i: number, next: () => void) {
    const { width: W, height: H } = this.scale;
    const p = this.setup.players[i];
    const c = catById(p.catId);
    const card = this.add.container(W + 600, H / 2);
    const band = this.add.graphics();
    band.fillStyle(PALETTE.ink, 1);
    band.fillRect(-W, -150, W * 2, 300);
    band.fillStyle(PLAYER_COLORS[i], 1);
    band.fillRect(-W, -140, W * 2, 280);
    band.fillStyle(0xffffff, 0.12);
    for (let k = -10; k < 10; k++) band.fillRect(k * 160, -140, 40, 280);
    const img = this.textures.exists(`cat-art-${c.id}`)
      ? this.add.image(-260, 0, `cat-art-${c.id}`).setScale(0.32)
      : this.add.image(-260, 120, `cat-${c.id}`).setScale(ASSET_SCALE * 3).setOrigin(0.5, 224 / 256);
    const jp = this.add
      .text(60, -60, c.nameJp, { fontFamily: hasKanji(c.nameJp) ? FONT.brush : FONT.title, fontSize: '96px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 14 })
      .setOrigin(0, 0.5);
    const fr = this.add
      .text(64, 20, `${c.name.toUpperCase()} — ${c.breed}`, { fontFamily: FONT.title, fontSize: '32px', color: CSS.ink })
      .setOrigin(0, 0.5);
    const pl = this.add
      .text(64, 70, `${p.name}`, { fontFamily: FONT.ui, fontSize: '26px', color: CSS.washi, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 6 })
      .setOrigin(0, 0.5);
    card.add([band, img, jp, fr, pl]);
    this.tweens.add({ targets: card, x: W / 2, duration: 320, ease: 'Cubic.easeOut' });
    this.cameras.main.shake(120, 0.004);
    this.time.delayedCall(1400, () => {
      this.tweens.add({ targets: card, x: -W, duration: 260, ease: 'Cubic.easeIn', onComplete: () => { card.destroy(); next(); } });
    });
    void PLAYER_CSS;
  }

  private arenaCard(next: () => void) {
    const { width: W, height: H } = this.scale;
    const titleKey = `arena-title-${this.setup.arenaId}`;
    const jp = this.textures.exists(titleKey)
      ? fitArt(this.add.image(W / 2, H / 2 - 30, titleKey), 640).setAlpha(0)
      : this.add
        .text(W / 2, H / 2 - 30, '鳥居', { fontFamily: FONT.brush, fontSize: '140px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 })
        .setOrigin(0.5).setAlpha(0);
    const fr = this.add
      .text(W / 2, H / 2 + 80, 'Arène : Sanctuaire Torii', { fontFamily: FONT.title, fontSize: '32px', color: CSS.gold, stroke: CSS.ink, strokeThickness: 8 })
      .setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: [jp, fr], alpha: 1, duration: 300 });
    this.time.delayedCall(1300, () => {
      this.tweens.add({ targets: [jp, fr], alpha: 0, duration: 200, onComplete: () => { jp.destroy(); fr.destroy(); next(); } });
    });
  }

  private hajime(next: () => void) {
    const { width: W, height: H } = this.scale;
    services.bg3d?.setMood('announce', 2);
    playMusic(this, 'battle-shrine');
    if (this.textures.exists('moshi-hajime')) {
      // Illustration plein écran livrée (Moshi + « 始め! FIGHT! ») : zoom-choc puis tremblement
      const art = this.add.image(W / 2, H / 2, 'moshi-hajime');
      const cover = Math.max(W / art.width, H / art.height);
      art.setScale(cover * 1.35).setAlpha(0);
      const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 0.9);
      this.tweens.add({ targets: flash, alpha: 0, delay: 180, duration: 350 });
      this.tweens.add({
        targets: art, scale: cover, alpha: 1, duration: 200, ease: 'Cubic.easeIn',
        onComplete: () => this.cameras.main.shake(350, 0.02),
      });
      this.tweens.add({ targets: art, scale: cover * 1.04, delay: 250, duration: 1300 });
      this.time.delayedCall(1600, next);
      return;
    }
    const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 0.8);
    this.tweens.add({ targets: flash, alpha: 0, duration: 300 });
    const lines = this.add.graphics();
    lines.lineStyle(6, 0xffffff, 0.6);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      lines.lineBetween(W / 2 + Math.cos(a) * 250, H / 2 + Math.sin(a) * 200, W / 2 + Math.cos(a) * 1200, H / 2 + Math.sin(a) * 1200);
    }
    const jp = this.add
      .text(W / 2, H / 2 - 30, '始め!', { fontFamily: FONT.brush, fontSize: '200px', color: CSS.vermilion, stroke: CSS.ink, strokeThickness: 18 })
      .setOrigin(0.5).setScale(3).setAlpha(0);
    const fr = this.add
      .text(W / 2, H / 2 + 120, 'HAJIME ! FIGHT !', { fontFamily: FONT.title, fontSize: '54px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 })
      .setOrigin(0.5).setAlpha(0);
    this.tweens.add({
      targets: jp, scale: 1, alpha: 1, duration: 220, ease: 'Cubic.easeIn',
      onComplete: () => this.cameras.main.shake(300, 0.02),
    });
    this.tweens.add({ targets: fr, alpha: 1, delay: 250, duration: 200 });
    this.time.delayedCall(1500, next);
  }
}
