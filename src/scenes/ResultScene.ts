import Phaser from 'phaser';
import { catById } from '../config/cats';
import { ASSET_SCALE, CSS, FONT, PALETTE, PLAYER_COLORS, PLAYER_CSS } from '../config/constants';
import { services, type MatchSetup } from '../services';
import { playJingle, playMusic } from '../audio/music';
import { Button, firstTexture, fitArt, hanko, washiPanel } from '../ui/widgets';

interface ResultData {
  setup: MatchSetup;
  ranking: { name: string; catId: string; index: number }[];
}

/** Fin de partie : Moshi tamponne le sceau 勝 sur le gagnant. */
export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(data: ResultData) {
    services.bg3d?.setMode('menu');
    services.bg3d?.setMood('announce', 5);
    playMusic(this, 'menu');
    playJingle(this, 'victory');
    const { width: W, height: H } = this.scale;
    this.cameras.main.fadeIn(300, 255, 255, 255);
    if (this.textures.exists('scr-victory-medallion') && this.textures.exists('scr-title-bg-sakura')) {
      this.buildKit(data);
      return;
    }
    this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.45);

    const winner = data.ranking[0];
    if (winner) {
      const c = catById(winner.catId);
      const glow = this.add.circle(W * 0.3, H * 0.5, 210, PLAYER_COLORS[winner.index], 0.9).setStrokeStyle(8, PALETTE.ink);
      this.tweens.add({ targets: glow, scale: 1.05, yoyo: true, repeat: -1, duration: 700 });
      const art = this.textures.exists(`cat-art-${c.id}`)
        ? this.add.image(W * 0.3, H * 0.5, `cat-art-${c.id}`).setScale(0.38)
        : this.add.image(W * 0.3, H * 0.5 + 150, `cat-${c.id}`).setScale(ASSET_SCALE * 3.2).setOrigin(0.5, 224 / 256);
      this.tweens.add({ targets: art, y: art.y - 14, yoyo: true, repeat: -1, duration: 400, ease: 'Sine.easeInOut' });
      this.add
        .text(W * 0.3, 70, `${winner.name} gagne !`, { fontFamily: FONT.title, fontSize: '44px', color: PLAYER_CSS[winner.index], stroke: CSS.ink, strokeThickness: 10 })
        .setOrigin(0.5);
      this.add
        .text(W * 0.3, H - 70, `${c.nameJp} ${c.name}, champion du tournoi de Moshi`, { fontFamily: FONT.ui, fontSize: '20px', color: CSS.washi, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 5 })
        .setOrigin(0.5);

      // Le tampon de Moshi
      const stamp = hanko(this, W * 0.3 + 150, H * 0.5 - 110, '勝', 80).setScale(4).setAlpha(0).setAngle(-15);
      this.tweens.add({
        targets: stamp, scale: 1, alpha: 1, delay: 700, duration: 220, ease: 'Cubic.easeIn',
        onComplete: () => this.cameras.main.shake(250, 0.015),
      });
    }

    // Classement
    const px = W * 0.72;
    washiPanel(this, px, H / 2 - 20, 440, 460);
    this.add.text(px, 90, '順位 · Classement', { fontFamily: FONT.title, fontSize: '30px', color: CSS.ink }).setOrigin(0.5);
    data.ranking.forEach((r, i) => {
      const y = 160 + i * 84;
      const c = catById(r.catId);
      this.add.circle(px - 170, y, 26, PLAYER_COLORS[r.index]).setStrokeStyle(4, PALETTE.ink);
      this.add.text(px - 170, y, `${i + 1}`, { fontFamily: FONT.title, fontSize: '26px', color: CSS.washi }).setOrigin(0.5);
      this.add.image(px - 100, y + 26, `cat-${c.id}`).setScale(ASSET_SCALE * 0.6).setOrigin(0.5, 224 / 256);
      this.add.text(px - 60, y - 14, r.name, { fontFamily: FONT.title, fontSize: '22px', color: CSS.ink });
      this.add.text(px - 60, y + 14, `${c.nameJp} ${c.name}`, { fontFamily: FONT.ui, fontSize: '16px', color: CSS.ink, fontStyle: 'bold' });
    });

    new Button(this, px - 110, H - 70, 'もう一回', () => this.scene.start('Intro', data.setup), { w: 200, h: 70, sub: 'Rejouer', fontSize: 22 });
    new Button(this, px + 110, H - 70, 'メニュー', () => this.scene.start('Menu'), { w: 200, h: 70, sub: 'Menu', variant: 'secondary', fontSize: 22 });
  }

  /** Écran de victoire du kit (mockups/22-victory.png). */
  private buildKit(data: ResultData) {
    const { width: W, height: H } = this.scale;
    const bg = this.add.image(W / 2, H / 2, 'scr-title-bg-sakura');
    bg.setScale(Math.max(W / bg.width, H / bg.height));
    const cx = W * 0.27;
    const winner = data.ranking[0];
    if (winner) {
      const c = catById(winner.catId);
      const med = fitArt(this.add.image(cx, H * 0.53, 'scr-victory-medallion'), 470);
      this.tweens.add({ targets: med, angle: 360, duration: 30000, repeat: -1 });
      // Le gagnant : animation « victory » de l'atlas si dispo, sinon l'illustration
      const art = this.anims.exists(`${c.id}-victory`)
        ? fitArt(this.add.sprite(cx, H * 0.55, `cat-atlas-${c.id}`).play(`${c.id}-victory`), 420)
        : fitArt(this.add.image(cx, H * 0.55, firstTexture(this, `cat-art-${c.id}`, `cat-${c.id}`)), 420);
      if (art instanceof Phaser.GameObjects.Image) this.tweens.add({ targets: art, y: art.y - 12, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.easeInOut' });
      // Moshi tamponne le sceau 勝
      if (this.textures.exists('moshi-stamp')) fitArt(this.add.image(cx + 230, H * 0.3, 'moshi-stamp'), 250);
      const win = fitArt(this.add.image(cx + 160, H * 0.68, 'scr-victory-win'), 170).setAngle(-12);
      const sc = win.scale;
      win.setScale(sc * 4).setAlpha(0);
      this.tweens.add({
        targets: win, scale: sc, alpha: 1, delay: 700, duration: 220, ease: 'Cubic.easeIn',
        onComplete: () => this.cameras.main.shake(250, 0.015),
      });
      // « Victoire ! » sur trait d'encre, nom du gagnant sur bandeau rouge
      if (this.textures.exists('scr-title-start-ink')) fitArt(this.add.image(cx - 20, 64, 'scr-title-start-ink'), 440).setAngle(-4);
      this.add.text(cx - 20, 62, 'Victoire !', { fontFamily: FONT.title, fontSize: '52px', color: CSS.gold }).setOrigin(0.5).setAngle(-4);
      if (this.textures.exists('scr-ring-out-banner')) this.add.image(cx, H - 70, 'scr-ring-out-banner').setScale(0.36);
      this.add
        .text(cx, H - 72, winner.name, { fontFamily: FONT.title, fontSize: '46px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 6 })
        .setOrigin(0.5);
    }

    // Classement sur panneau washi
    const px = W * 0.74;
    washiPanel(this, px, 300, 500, 420);
    if (this.textures.exists('scr-victory-title_jp')) fitArt(this.add.image(px, 145, 'scr-victory-title_jp'), 200);
    this.add.text(px, 190, 'Classement', { fontFamily: FONT.title, fontSize: '26px', color: '#9E1B14' }).setOrigin(0.5);
    const n = data.ranking.length;
    const rowH = Math.min(62, 260 / Math.max(1, n));
    data.ranking.forEach((r, i) => {
      const y = 240 + i * rowH;
      const c = catById(r.catId);
      const medal = `scr-victory-rank_0${i + 1}`;
      if (this.textures.exists(medal)) fitArt(this.add.image(px - 190, y, medal), 48);
      else this.add.text(px - 190, y, `${i + 1}`, { fontFamily: FONT.title, fontSize: '26px', color: CSS.ink }).setOrigin(0.5);
      fitArt(this.add.image(px - 120, y, firstTexture(this, `cat-icon-${c.id}`, `cat-${c.id}`)), 52);
      this.add.text(px - 80, y, r.name, { fontFamily: FONT.title, fontSize: '24px', color: PLAYER_CSS[r.index], stroke: CSS.ink, strokeThickness: 4 }).setOrigin(0, 0.5);
      this.add.text(px + 210, y, `${c.nameJp}`, { fontFamily: FONT.ui, fontSize: '18px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(1, 0.5);
      if (i < n - 1) this.add.rectangle(px, y + rowH / 2, 420, 2, 0xb8865a, 0.6);
    });

    new Button(this, px - 100, H - 112, 'もう一回', () => this.scene.start('Intro', data.setup), { w: 280, h: 80, sub: 'Rejouer', fontSize: 24 });
    new Button(this, px + 160, H - 112, 'メニュー', () => this.scene.start('Menu'), { w: 190, h: 80, sub: 'Menu', variant: 'secondary', fontSize: 22 });
  }
}
