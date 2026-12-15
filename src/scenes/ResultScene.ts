import Phaser from 'phaser';
import { catById } from '../config/cats';
import { ASSET_SCALE, CSS, FONT, PALETTE, PLAYER_COLORS, PLAYER_CSS } from '../config/constants';
import { services, type MatchSetup } from '../services';
import { playJingle, playMusic } from '../audio/music';
import { Button, UI, firstTexture, fitArt, hanko, uiText, washiPanel } from '../ui/widgets';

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
      uiText(this, W * 0.3, H - 70, `${c.name}, champion de Moshi`, { size: UI.min, color: CSS.washi, stroke: CSS.ink });

      // Le tampon de Moshi
      const stamp = hanko(this, W * 0.3 + 150, H * 0.5 - 110, '勝', 80).setScale(4).setAlpha(0).setAngle(-15);
      this.tweens.add({
        targets: stamp, scale: 1, alpha: 1, delay: 700, duration: 220, ease: 'Cubic.easeIn',
        onComplete: () => this.cameras.main.shake(250, 0.015),
      });
    }

    // Classement (2 à 8 joueurs : les rangées se resserrent, texte jamais sous 24 px)
    const px = W * 0.72;
    washiPanel(this, px, 318, 460, 470);
    uiText(this, px, 118, 'Classement', { size: UI.body, heavy: true, color: UI.red });
    this.rankRows(data, px, 168, 365);
    this.buttons(data, px);
  }

  /** Lignes du classement : rang, tête du chat, pseudo à la couleur du joueur, nom japonais du chat. */
  private rankRows(data: ResultData, px: number, top: number, room: number) {
    const n = data.ranking.length;
    const compact = n > 4;
    const rowH = Math.min(62, room / Math.max(1, n));
    data.ranking.forEach((r, i) => {
      const y = top + rowH / 2 + i * rowH;
      const c = catById(r.catId);
      const medal = `scr-victory-rank_0${i + 1}`;
      if (this.textures.exists(medal)) fitArt(this.add.image(px - 190, y, medal), Math.min(48, rowH - 2));
      else {
        this.add.circle(px - 190, y, Math.min(22, rowH / 2 - 1), PLAYER_COLORS[r.index % PLAYER_COLORS.length]).setStrokeStyle(3, PALETTE.ink);
        uiText(this, px - 190, y, `${i + 1}`, { size: UI.min, heavy: true, color: CSS.washi, stroke: CSS.ink, strokeW: 4 });
      }
      fitArt(this.add.image(px - 140, y, firstTexture(this, `cat-icon-${c.id}`, `cat-${c.id}`)), Math.min(52, rowH));
      const name = uiText(this, px - 106, y, r.name, {
        size: compact ? 26 : UI.body, heavy: true, color: PLAYER_CSS[r.index % PLAYER_CSS.length], stroke: CSS.ink, strokeW: 5,
      }).setOrigin(0, 0.5);
      if (name.width > 220) name.setScale(220 / name.width);
      uiText(this, px + 214, y, c.nameJp, { size: UI.min, color: CSS.ink }).setOrigin(1, 0.5);
      if (i < n - 1) this.add.rectangle(px, y + rowH / 2, 430, 2, 0xb8865a, 0.6);
    });
  }

  private buttons(data: ResultData, px: number) {
    new Button(this, px - 112, UI.ctaY, 'Rejouer', () => this.scene.start('Intro', data.setup), { jp: 'もう一回', w: 290, h: UI.ctaH });
    new Button(this, px + 150, UI.ctaY, 'Menu', () => this.scene.start('Menu'), { jp: 'メニュー', w: 210, h: UI.ctaH, variant: 'secondary' });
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

    // Classement sur panneau washi (2 à 8 joueurs)
    const px = W * 0.74;
    washiPanel(this, px, 338, 500, 480);
    if (this.textures.exists('scr-victory-title_jp')) fitArt(this.add.image(px, 136, 'scr-victory-title_jp'), 180);
    uiText(this, px, 184, 'Classement', { size: UI.body, heavy: true, color: UI.red });
    this.rankRows(data, px, 208, 570 - 208);
    this.buttons(data, px);
  }
}
