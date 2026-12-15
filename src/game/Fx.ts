import Phaser from 'phaser';
import { FONT, PALETTE } from '../config/constants';
import { DamagePopup } from './DamagePopup';

const BOOM = ['ドーン!', 'バーン!', 'ズドン!'];

/** Effets visuels (placeholders animés, à remplacer par les VFX du brief §7). */
export class Fx {
  constructor(private scene: Phaser.Scene) {}

  /** Joue une animation de l'atlas VFX livré (vfx:<nom>) ; false si elle n'existe pas. */
  vfx(name: string, x: number, y: number, size: number, opts: { depth?: number; angle?: number; originX?: number } = {}) {
    const key = `vfx:${name}`;
    const s = this.scene;
    if (!s.anims.exists(key)) return false;
    const first = s.anims.get(key)?.frames[0]?.frame;
    const spr = s.add.sprite(x, y, first?.texture.key ?? 'vfx', first?.name).setDepth(opts.depth ?? 41);
    spr.setOrigin(opts.originX ?? 0.5, 0.5).setRotation(opts.angle ?? 0);
    spr.setScale(size / Math.max(spr.width, spr.height));
    spr.play(key);
    spr.once('animationcomplete', () => spr.destroy());
    return true;
  }

  shake(intensity: number, duration = 220) {
    this.scene.cameras.main.shake(duration, intensity);
  }

  explosion(x: number, y: number, r: number, color = 0xff9f1c) {
    const s = this.scene;
    const flash = s.add.circle(x, y, r * 0.6, 0xffffff, 1).setDepth(40);
    s.tweens.add({ targets: flash, scale: 1.8, alpha: 0, duration: 160, onComplete: () => flash.destroy() });
    // Explosion animée livrée (vfx explosion-s/m/l selon le rayon), sinon boule vectorielle
    if (!this.vfx(r < 30 ? 'explosion-s' : r < 55 ? 'explosion-m' : 'explosion-l', x, y, r * 3.4, { depth: 39 })) {
      const ball = s.add.circle(x, y, r * 0.5, color, 1).setDepth(39).setStrokeStyle(5, PALETTE.ink);
      s.tweens.add({ targets: ball, scale: 2, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => ball.destroy() });
    }

    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      const puff = s.add.image(x, y, 'smoke').setDepth(38).setTint(0xcfc6bd).setScale(0.3 + Math.random() * 0.3);
      s.tweens.add({
        targets: puff,
        x: x + Math.cos(a) * r * (0.8 + Math.random()),
        y: y + Math.sin(a) * r * (0.8 + Math.random()) - 20,
        scale: puff.scale * 2.2,
        alpha: 0,
        duration: 600 + Math.random() * 400,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI * Math.random();
      const d = s.add.circle(x, y, 3 + Math.random() * 4, 0x5b3a26).setDepth(38);
      s.tweens.add({
        targets: d,
        x: x + Math.cos(a) * (60 + Math.random() * r * 1.5),
        y: y + Math.sin(a) * (40 + Math.random() * r) + 80,
        alpha: 0,
        duration: 700,
        ease: 'Quad.easeIn',
        onComplete: () => d.destroy(),
      });
    }
    if (r >= 30) this.onomatopoeia(x, y - r, BOOM[(Math.random() * BOOM.length) | 0], r >= 55 ? 54 : 40);
    this.shake(Math.min(0.02, r / 3000), 200 + r * 2);
  }

  onomatopoeia(x: number, y: number, text: string, size = 44, color = '#F2C14E') {
    const t = this.scene.add
      .text(x, y, text, {
        fontFamily: FONT.title,
        fontSize: `${size}px`,
        color,
        stroke: '#1B1B2F',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setDepth(45)
      .setAngle(-10 + Math.random() * 20)
      .setScale(0.3);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: t, y: y - 40, alpha: 0, delay: 500, duration: 400, onComplete: () => t.destroy() });
  }

  /**
   * Chiffre de dégâts « -N » qui jaillit d'un chat (+ bandeaux de bonus de trajectoire).
   * `key` = cible : les dégâts rapprochés sur la même clé se cumulent. Arguments sérialisables (rejoué en ligne).
   */
  damage(x: number, y: number, amount: number, key: string, bonuses: string[] = [], mul = 1) {
    this.damagePopup ??= new DamagePopup(this.scene);
    this.damagePopup.show(x, y, amount, key, bonuses, mul);
  }

  private damagePopup?: DamagePopup;

  popText(x: number, y: number, text: string, color = '#FF5A1F') {
    const t = this.scene.add
      .text(x, y, text, { fontFamily: FONT.title, fontSize: '30px', color, stroke: '#1B1B2F', strokeThickness: 7 })
      .setOrigin(0.5)
      .setDepth(46);
    this.scene.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 1100, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  muzzle(x: number, y: number, angle: number, color = 0xffe08a) {
    const s = this.scene;
    if (!this.vfx('muzzle-normal', x, y, 90, { angle, originX: 0.2 })) {
      const f = s.add.star(x, y, 6, 8, 26, color).setDepth(41).setRotation(angle).setStrokeStyle(3, PALETTE.ink);
      s.tweens.add({ targets: f, scale: 1.6, alpha: 0, duration: 140, onComplete: () => f.destroy() });
    }
    this.shake(0.004, 80);
  }

  trail(x: number, y: number, color: number) {
    const d = this.scene.add.circle(x, y, 4, color, 0.8).setDepth(30);
    this.scene.tweens.add({ targets: d, scale: 0.2, alpha: 0, duration: 380, onComplete: () => d.destroy() });
  }

  gust(x: number, y: number, dir: number, radius: number) {
    const s = this.scene;
    for (let i = 0; i < 14; i++) {
      const yy = y - radius * 0.5 + Math.random() * radius;
      const line = s.add.rectangle(x - dir * radius * 0.4, yy, 80 + Math.random() * 80, 6, 0xe8f8ff, 0.9).setDepth(41);
      s.tweens.add({
        targets: line,
        x: x + dir * radius,
        alpha: 0,
        duration: 500 + Math.random() * 300,
        delay: Math.random() * 150,
        onComplete: () => line.destroy(),
      });
    }
    this.onomatopoeia(x, y - 40, 'ビューン!', 44, '#E8F8FF');
  }

  beam(x0: number, y0: number, x1: number, y1: number, color = PALETTE.neon) {
    const s = this.scene;
    const g = s.add.graphics().setDepth(42);
    g.lineStyle(26, color, 0.5);
    g.lineBetween(x0, y0, x1, y1);
    g.lineStyle(10, 0xffffff, 1);
    g.lineBetween(x0, y0, x1, y1);
    s.tweens.add({ targets: g, alpha: 0, duration: 600, ease: 'Quad.easeIn', onComplete: () => g.destroy() });
    this.shake(0.015, 350);
  }

  /** Corde du Harpon-Câlin entre le tireur et sa cible (arguments sérialisables : rejoué en ligne). */
  rope(x0: number, y0: number, x1: number, y1: number) {
    const s = this.scene;
    const g = s.add.graphics().setDepth(42);
    g.lineStyle(10, PALETTE.ink, 1);
    g.lineBetween(x0, y0, x1, y1);
    g.lineStyle(5, 0xff8fb1, 1);
    g.lineBetween(x0, y0, x1, y1);
    const heart = s.add.text(x1, y1, '♥', { fontFamily: FONT.title, fontSize: '54px', color: '#FF8FB1', stroke: '#1B1B2F', strokeThickness: 8 })
      .setOrigin(0.5).setDepth(43);
    s.tweens.add({ targets: [g, heart], alpha: 0, delay: 350, duration: 500, onComplete: () => { g.destroy(); heart.destroy(); } });
    this.shake(0.008, 200);
  }

  /** Malédiction des momies : bandelettes et vent inversé autour du point (x, y). */
  curse(x: number, y: number) {
    const s = this.scene;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const band = s.add.rectangle(x + Math.cos(a) * 40, y + Math.sin(a) * 40, 70, 12, 0xeadfc4, 0.95)
        .setStrokeStyle(2, PALETTE.ink).setRotation(a + Math.PI / 2).setDepth(42);
      s.tweens.add({
        targets: band,
        x: x + Math.cos(a) * 190,
        y: y + Math.sin(a) * 190,
        angle: band.angle + 220,
        alpha: 0,
        duration: 900,
        ease: 'Cubic.easeOut',
        onComplete: () => band.destroy(),
      });
    }
    this.onomatopoeia(x, y - 80, '逆風!', 64, '#B59CFF');
    this.shake(0.012, 400);
  }

  cone(x: number, y: number, angle: number, radius: number) {
    const s = this.scene;
    for (let i = 0; i < 4; i++) {
      const g = s.add.graphics().setDepth(42);
      g.lineStyle(12, 0x9ef0c8, 0.9);
      g.beginPath();
      g.arc(0, 0, 60, angle - 0.6, angle + 0.6);
      g.strokePath();
      g.setPosition(x, y);
      s.tweens.add({
        targets: g,
        scale: radius / 60,
        alpha: 0,
        delay: i * 90,
        duration: 600,
        ease: 'Quad.easeOut',
        onComplete: () => g.destroy(),
      });
    }
    this.onomatopoeia(x + Math.cos(angle) * 120, y + Math.sin(angle) * 120 - 30, 'ニャー!!', 64, '#9EF0C8');
    this.shake(0.02, 450);
  }

  splash(x: number, y: number) {
    const s = this.scene;
    this.vfx('water-splash', x, y - 60, 240, { depth: 42 }); // gerbe livrée par-dessus les gouttes
    for (let i = 0; i < 16; i++) {
      const d = s.add.circle(x, y, 5 + Math.random() * 6, 0xbfe9ff).setDepth(41).setStrokeStyle(2, PALETTE.ink);
      s.tweens.add({
        targets: d,
        x: x + (Math.random() - 0.5) * 160,
        y: y - 80 - Math.random() * 140,
        duration: 420,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => d.destroy(),
      });
    }
    this.onomatopoeia(x, y - 120, 'バシャーン!', 46, '#BFE9FF');
  }

  ringOutStar(x: number, y: number) {
    const s = this.scene;
    if (!this.vfx('ring-out-star', x, y, 200, { depth: 46 })) {
      const star = s.add.star(x, y, 5, 8, 22, 0xffffff).setDepth(46).setStrokeStyle(3, PALETTE.gold);
      s.tweens.add({ targets: star, scale: 2.4, angle: 180, alpha: 0, duration: 900, onComplete: () => star.destroy() });
    }
    this.onomatopoeia(x, y - 40, 'キラーン!', 46, '#FFFFFF');
  }

  stickySplat(x: number, y: number, r: number) {
    const s = this.scene;
    const blob = s.add.circle(x, y, r * 0.5, 0xfff5f8, 0.95).setDepth(39).setStrokeStyle(4, PALETTE.ink);
    s.tweens.add({ targets: blob, scale: 1.8, alpha: 0, duration: 600, onComplete: () => blob.destroy() });
    this.onomatopoeia(x, y - 30, 'ベチャ!', 42, '#FFF5F8');
  }
}
