import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import { playSfx } from '../audio/sfx';

/**
 * Composants d'UI. Ils utilisent les 9-slice du kit livré (ui/common/*.png + marges .json,
 * en @2x) et retombent sur un dessin vectoriel (sceaux, washi, laque) si le kit est absent.
 */

/** Marges 9-slice livrées (pixels @2x). */
interface Slices { left: number; right: number; top: number; bottom: number }

/**
 * Crée un 9-slice @2x affiché à la taille logique w×h, ou null si la texture manque.
 * Les marges viennent de `<clé>.9` (ex. ui-btn-primary_normal.9), sinon du fichier « _normal ».
 */
export function slice(scene: Phaser.Scene, key: string, w: number, h: number): Phaser.GameObjects.NineSlice | null {
  if (!scene.textures.exists(key)) return null;
  const json = scene.cache.json;
  const m = (json.get(`${key}.9`) ?? json.get(`${key.replace(/_(pressed|disabled)$/, '_normal')}.9`)) as Slices | undefined;
  const { left = 0, right = 0, top = 0, bottom = 0 } = m ?? {};
  // Les marges ne doivent pas dépasser la taille demandée
  const k = Math.min(1, (w * 2) / Math.max(1, left + right), (h * 2) / Math.max(1, top + bottom));
  return scene.add
    .nineslice(0, 0, key, undefined, w * 2, h * 2, left * k, right * k, top * k, bottom * k)
    .setScale(0.5);
}

export type ButtonVariant = 'primary' | 'secondary' | 'dark';

export interface ButtonOpts {
  w?: number;
  h?: number;
  variant?: ButtonVariant;
  sub?: string;
  fontSize?: number;
  disabled?: boolean;
}

const FILL: Record<ButtonVariant, number> = {
  primary: PALETTE.vermilion,
  secondary: 0xe9d3a8,
  dark: PALETTE.indigo,
};
const TEXT: Record<ButtonVariant, string> = {
  primary: CSS.washi,
  secondary: CSS.ink,
  dark: CSS.washi,
};

export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  /** 9-slice livrés par état (normal / pressed / disabled), si le kit est là. */
  private skins: Partial<Record<'normal' | 'pressed' | 'disabled', Phaser.GameObjects.NineSlice>> = {};
  private label: Phaser.GameObjects.Text;
  private subLabel?: Phaser.GameObjects.Text;
  private disabled: boolean;
  readonly w: number;
  readonly h: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    private onClick: () => void,
    private opts: ButtonOpts = {},
  ) {
    super(scene, x, y);
    this.w = opts.w ?? 300;
    this.h = opts.h ?? 76;
    this.disabled = !!opts.disabled;
    this.bg = scene.add.graphics();
    this.label = scene.add
      .text(0, opts.sub ? -9 : 0, text, {
        // Les kanji denses deviennent des pâtés en Dela Gothic : police pinceau dans ce cas
        fontFamily: hasKanji(text) ? FONT.brush : FONT.title,
        fontSize: `${opts.fontSize ?? 26}px`,
        color: TEXT[opts.variant ?? 'primary'],
        align: 'center',
      })
      .setOrigin(0.5);
    this.add([this.bg]);
    const kit = (opts.variant ?? 'primary') === 'primary' ? 'primary' : 'secondary';
    for (const state of ['normal', 'pressed', 'disabled'] as const) {
      const sk = slice(scene, `ui-btn-${kit}_${state}`, this.w, this.h);
      if (sk) {
        this.skins[state] = sk;
        this.add(sk);
      }
    }
    this.add(this.label);
    if (opts.sub) {
      this.subLabel = scene.add
        .text(0, 20, opts.sub, { fontFamily: FONT.ui, fontSize: '15px', color: TEXT[opts.variant ?? 'primary'], fontStyle: 'bold' })
        .setOrigin(0.5)
        .setAlpha(0.85);
      this.add(this.subLabel);
    }
    this.draw(false);
    this.setSize(this.w, this.h);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => !this.disabled && this.draw(true));
    this.on('pointerout', () => this.draw(false));
    this.on('pointerup', () => {
      if (this.disabled) return;
      this.draw(false);
      playSfx(this.scene, 'ui-click');
      this.onClick();
    });
    scene.add.existing(this);
  }

  setDisabled(d: boolean) {
    this.disabled = d;
    this.draw(false);
    return this;
  }

  setText(t: string) {
    this.label.setText(t);
    return this;
  }

  private draw(pressed: boolean) {
    const g = this.bg;
    const { w, h } = this;
    const v = this.opts.variant ?? 'primary';
    const off = pressed ? 2 : 6;
    g.clear();
    if (this.skins.normal) {
      const state = this.disabled ? 'disabled' : pressed ? 'pressed' : 'normal';
      for (const [k, sk] of Object.entries(this.skins)) sk.setVisible(k === (this.skins[state] ? state : 'normal'));
      // Le bouton livré s'enfonce de ~4 px logiques quand on appuie
      const dy = pressed ? 3 : -2;
      this.label.y = (this.subLabel ? -9 : 0) + dy;
      if (this.subLabel) this.subLabel.y = 20 + dy;
      this.label.setColor(this.disabled ? '#6b6470' : TEXT[v === 'primary' ? 'primary' : 'secondary']);
      this.subLabel?.setColor(this.disabled ? '#6b6470' : TEXT[v === 'primary' ? 'primary' : 'secondary']);
      this.setAlpha(1);
      return;
    }
    g.fillStyle(PALETTE.ink, 1);
    g.fillRoundedRect(-w / 2, -h / 2 + off, w, h, 16);
    g.fillStyle(this.disabled ? 0x9a9a9a : FILL[v], 1);
    g.fillRoundedRect(-w / 2, -h / 2 + (pressed ? 4 : 0), w, h, 16);
    g.lineStyle(4, PALETTE.ink, 1);
    g.strokeRoundedRect(-w / 2, -h / 2 + (pressed ? 4 : 0), w, h, 16);
    // liseré doré intérieur façon laque
    g.lineStyle(2, v === 'secondary' ? 0xb08a4a : PALETTE.gold, 0.8);
    g.strokeRoundedRect(-w / 2 + 6, -h / 2 + 6 + (pressed ? 4 : 0), w - 12, h - 12, 11);
    this.label.y = (this.subLabel ? -9 : 0) + (pressed ? 4 : 0);
    if (this.subLabel) this.subLabel.y = 20 + (pressed ? 4 : 0);
    this.setAlpha(this.disabled ? 0.6 : 1);
  }
}

/** Panneau en papier washi (9-slice livré, sinon dessiné). */
export function washiPanel(
  scene: Phaser.Scene, x: number, y: number, w: number, h: number, color: number = PALETTE.washi,
): Phaser.GameObjects.Graphics | Phaser.GameObjects.NineSlice {
  const sk = color === PALETTE.washi ? slice(scene, 'ui-panel-washi', w, h) : null;
  if (sk) return sk.setPosition(x, y);
  const g = scene.add.graphics({ x, y });
  g.fillStyle(PALETTE.ink, 0.35);
  g.fillRoundedRect(-w / 2 + 8, -h / 2 + 10, w, h, 20);
  g.fillStyle(color, 1);
  g.fillRoundedRect(-w / 2, -h / 2, w, h, 20);
  g.lineStyle(5, PALETTE.ink, 1);
  g.strokeRoundedRect(-w / 2, -h / 2, w, h, 20);
  // fibres du papier
  g.lineStyle(1, 0xd8c8ad, 0.6);
  for (let i = 0; i < 18; i++) {
    const yy = -h / 2 + 14 + ((i * 37) % (h - 28));
    const xx = -w / 2 + 14 + ((i * 71) % (w - 80));
    g.lineBetween(xx, yy, xx + 30 + (i % 4) * 10, yy + (i % 3) - 1);
  }
  return g;
}

/** Titre bilingue : japonais en grand, français en petit dessous. */
export function bilingualTitle(scene: Phaser.Scene, x: number, y: number, jp: string, fr: string, size = 56, color: string = CSS.ink) {
  // Les kanji denses deviennent illisibles en Dela Gothic : police pinceau dans ce cas.
  const family = hasKanji(jp) ? FONT.brush : FONT.title;
  const jpText = scene.add
    .text(x, y, jp, { fontFamily: family, fontSize: `${size}px`, color, stroke: color === CSS.ink ? CSS.washi : CSS.ink, strokeThickness: size / 9 })
    .setOrigin(0.5);
  const frText = scene.add
    .text(x, y + size * 0.72, fr, { fontFamily: FONT.ui, fontSize: `${Math.round(size * 0.34)}px`, color, fontStyle: 'bold' })
    .setOrigin(0.5);
  return [jpText, frText] as const;
}

/** Sceau hanko rouge (cercle) avec un caractère. */
export function hanko(scene: Phaser.Scene, x: number, y: number, char: string, r = 60) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(PALETTE.vermilion, 0.95);
  g.fillCircle(0, 0, r);
  g.lineStyle(r * 0.08, 0x9e1b14, 1);
  g.strokeCircle(0, 0, r * 0.86);
  const t = scene.add
    .text(0, 0, char, { fontFamily: FONT.brush, fontSize: `${r * 1.1}px`, color: CSS.washi })
    .setOrigin(0.5);
  c.add([g, t]);
  return c;
}

/** Fond plein écran avec bandes diagonales (écrans de menu). */
export function menuBackdrop(scene: Phaser.Scene, alpha = 0.55) {
  const { width, height } = scene.scale;
  const g = scene.add.graphics().setScrollFactor(0);
  g.fillStyle(PALETTE.ink, alpha);
  g.fillRect(0, 0, width, height);
  return g;
}

/** Le texte contient-il des kanji (idéogrammes CJK) ? */
export function hasKanji(t: string) {
  return /[\u4e00-\u9fff]/.test(t);
}

/**
 * Met une image à l'échelle pour tenir dans un carré de `size` px (logiques), quelle que
 * soit la résolution de la source : placeholder 512 px ou illustration livrée en 2048 px.
 */
export function fitArt<T extends Phaser.GameObjects.Image | Phaser.GameObjects.Sprite>(img: T, size: number): T {
  img.setScale(size / Math.max(img.width, img.height));
  return img;
}

/** Première clé de texture existante (ex. pose dédiée de Moshi, sinon son portrait générique). */
export function firstTexture(scene: Phaser.Scene, ...keys: string[]): string {
  return keys.find((k) => scene.textures.exists(k)) ?? keys[keys.length - 1];
}
