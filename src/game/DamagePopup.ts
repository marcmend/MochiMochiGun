import Phaser from 'phaser';
import { FONT, PALETTE } from '../config/constants';

/** Rendu des chiffres de dégâts (« -23 ») et des étiquettes de bonus de trajectoire. */

/** Paliers de couleur selon les PV retirés (blanc → jaune → rouge). */
const TIERS: Array<{ min: number; color: number; css: string }> = [
  { min: 30, color: 0xff3b2e, css: '#FF3B2E' },
  { min: 15, color: 0xffd23f, css: '#FFD23F' },
  { min: 0, color: 0xffffff, css: '#FFFFFF' },
];

/** Fenêtre (ms) pendant laquelle des dégâts sur le même chat se cumulent dans le même chiffre (plombs, rafales). */
const MERGE_MS = 260;

interface Live {
  box: Phaser.GameObjects.Container;
  digits: Phaser.GameObjects.BitmapText | Phaser.GameObjects.Text;
  minus: Phaser.GameObjects.Graphics | null;
  amount: number;
  born: number;
  labels: Set<string>;
  labelCount: number;
  rise: Phaser.Tweens.Tween | null;
}

function tier(amount: number, mul: number) {
  // Un gros bonus de trajectoire fait passer le chiffre au palier supérieur.
  const a = mul >= 1.5 ? amount * 1.6 : amount;
  return TIERS.find((t) => a >= t.min) ?? TIERS[TIERS.length - 1];
}

export class DamagePopup {
  private live = new Map<string, Live>();
  private bitmap: boolean;

  constructor(private scene: Phaser.Scene) {
    this.bitmap = scene.cache.bitmapFont.exists('furie-digits');
  }

  /**
   * Affiche « -amount » au-dessus de (x, y). `key` identifie la cible : deux appels rapprochés
   * avec la même clé additionnent leurs dégâts dans un seul chiffre. `bonuses` : libellés déjà formatés.
   */
  show(x: number, y: number, amount: number, key: string, bonuses: string[] = [], mul = 1) {
    const n = Math.round(amount);
    if (n < 1) return;
    const now = this.scene.time.now;
    const prev = this.live.get(key);
    if (prev && prev.box.active && now - prev.born < MERGE_MS) {
      prev.amount += n;
      prev.born = now;
      this.restyle(prev, mul);
      this.scene.tweens.add({ targets: prev.box, scale: { from: 1.45, to: 1.15 }, duration: 140, ease: 'Back.easeOut' });
      this.addLabels(prev, bonuses);
      this.startRise(prev);
      return;
    }

    const box = this.scene.add.container(x + (Math.random() - 0.5) * 24, y).setDepth(72);
    box.setAngle(-8 + Math.random() * 16);
    let digits: Live['digits'];
    let minus: Live['minus'] = null;
    if (this.bitmap) {
      digits = this.scene.add.bitmapText(0, 0, 'furie-digits', '0', 50).setOrigin(0.5);
      minus = this.scene.add.graphics();
      box.add([minus, digits]);
    } else {
      digits = this.scene.add
        .text(0, 0, '0', { fontFamily: FONT.title, fontSize: '50px', color: '#FFFFFF', stroke: '#1B1B2F', strokeThickness: 10 })
        .setOrigin(0.5);
      box.add(digits);
    }
    const p: Live = { box, digits, minus, amount: n, born: now, labels: new Set(), labelCount: 0, rise: null };
    this.live.set(key, p);
    this.restyle(p, mul);
    box.setScale(0.25);
    this.scene.tweens.add({ targets: box, scale: 1.15, duration: 170, ease: 'Back.easeOut' });
    this.addLabels(p, bonuses);
    this.startRise(p);
  }

  /** Texte, taille et couleur selon le total actuel. */
  private restyle(p: Live, mul: number) {
    const t = tier(p.amount, mul);
    const size = Math.round(Phaser.Math.Clamp(38 + p.amount * 0.9, 40, 84));
    if (p.digits instanceof Phaser.GameObjects.BitmapText) {
      p.digits.setText(String(p.amount)).setFontSize(size).setTint(t.color);
      // La police bitmap n'a pas de signe moins : barre dessinée, même style (fond couleur, contour encre).
      const g = p.minus!;
      const w = size * 0.42;
      const h = size * 0.16;
      const shift = size * 0.2;
      const cx = shift - p.digits.width / 2 - size * 0.12 - w / 2 - 4;
      g.clear();
      g.fillStyle(PALETTE.ink, 1).fillRoundedRect(cx - w / 2 - 4, -h / 2 - 4 + size * 0.05, w + 8, h + 8, 5);
      g.fillStyle(t.color, 1).fillRoundedRect(cx - w / 2, -h / 2, w, h, 3);
      p.digits.setX(shift);
    } else {
      p.digits.setText(`-${p.amount}`).setFontSize(size).setColor(t.css);
    }
  }

  /** Montée en grossissant puis disparition (relancée à chaque cumul). */
  private startRise(p: Live) {
    p.rise?.stop();
    p.box.setAlpha(1);
    const y0 = p.box.y;
    p.rise = this.scene.tweens.add({
      targets: p.box,
      y: y0 - 95,
      scale: 1.55,
      alpha: 0,
      delay: p.labelCount ? 850 : 420,
      duration: 900,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        p.box.destroy();
        for (const [k, v] of this.live) if (v === p) this.live.delete(k);
      },
    });
  }

  /** Petits bandeaux de bonus empilés sous le chiffre. */
  private addLabels(p: Live, bonuses: string[]) {
    for (const label of bonuses) {
      if (p.labels.has(label)) continue;
      p.labels.add(label);
      const i = p.labelCount++;
      const txt = this.scene.add
        .text(0, 0, label, { fontFamily: FONT.title, fontSize: '17px', color: '#1B1B2F' })
        .setOrigin(0.5);
      const w = txt.width + 26;
      const h = 28;
      const band = this.scene.add.graphics();
      band.fillStyle(PALETTE.ink, 1).fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
      band.fillStyle(0xf5ebdc, 1).fillRect(-w / 2, -h / 2, w, h);
      band.fillStyle(0xe63a2e, 1).fillRect(-w / 2, -h / 2, 8, h).fillRect(w / 2 - 8, -h / 2, 8, h);
      band.lineStyle(3, PALETTE.ink, 1).strokeRect(-w / 2, -h / 2, w, h);
      const tag = this.scene.add.container(0, 46 + i * 33, [band, txt]);
      tag.setAngle(-p.box.angle + (i % 2 ? 2 : -2));
      p.box.add(tag);
      tag.setScale(0.2, 1).setAlpha(0);
      this.scene.tweens.add({ targets: tag, scaleX: 1, alpha: 1, delay: 90 + i * 110, duration: 180, ease: 'Back.easeOut' });
    }
  }
}
