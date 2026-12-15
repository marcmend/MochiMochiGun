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

/**
 * Échelle typographique et d'espacement des menus, en pixels LOGIQUES du jeu (720 de haut).
 * Sur un téléphone paysage (~390 px CSS de haut), tout est affiché à ~0,54 : 28 px ≈ 15 px CSS.
 */
export const UI = {
  /** Titre d'écran (japonais décoratif). */
  title: 68,
  /** Banderole française sous le titre. */
  ribbon: 32,
  /** Libellé principal d'un bouton. */
  button: 40,
  /** Surtitre japonais d'un bouton. */
  buttonJp: 26,
  /** Texte courant / intitulés. */
  body: 30,
  /** Sous-libellés. */
  sub: 28,
  /** Plancher : rien de fonctionnel en dessous. */
  min: 24,
  /** Hauteur de zone tactile minimale. */
  hit: 88,
  /** Hauteur des boutons d'action principaux. */
  ctaH: 96,
  /** Espacements. */
  gap: { s: 12, m: 24, l: 40 },
  /** Bandeau d'en-tête : titre, banderole, bouton retour. */
  titleY: 60,
  ribbonY: 128,
  /** Ligne des boutons d'action en bas d'écran. */
  ctaY: 642,
  /** Encre « atténuée » lisible sur washi (remplace les gris/violets pâles). */
  inkSoft: '#3D3550',
  /** Rouge foncé des intitulés sur washi. */
  red: '#9E1B14',
} as const;

/**
 * Style d'un libellé japonais fonctionnel : kana en Dela Gothic One ; s'il y a des kanji
 * (illisibles en Dela à petite taille), M PLUS Rounded 1c Bold épaissi d'un contour de même couleur.
 */
export function jpStyle(size: number, color: string): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT.ui, fontStyle: 'bold', fontSize: `${size}px`, color, stroke: color, strokeThickness: Math.max(1, Math.round(size / 24)) };
}

/** Libellé japonais fonctionnel (voir jpStyle) : kana seuls en Dela Gothic One. */
export function jpText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color: string = CSS.ink) {
  const t = scene.add.text(x, y, text, hasKanji(text) ? jpStyle(size, color) : { fontFamily: FONT.title, fontSize: `${size}px`, color });
  return t.setOrigin(0.5);
}

/** Texte français de menu : gras, contraste fort, taille ≥ UI.min. */
export function uiText(
  scene: Phaser.Scene, x: number, y: number, text: string,
  o: { size?: number; color?: string; heavy?: boolean; stroke?: string; strokeW?: number; wrap?: number; align?: string } = {},
) {
  const size = Math.max(UI.min, o.size ?? UI.body);
  const t = scene.add.text(x, y, text, {
    fontFamily: o.heavy ? FONT.title : FONT.ui,
    fontStyle: o.heavy ? undefined : 'bold',
    fontSize: `${size}px`,
    color: o.color ?? CSS.ink,
    align: o.align ?? 'center',
    stroke: o.stroke,
    strokeThickness: o.stroke ? (o.strokeW ?? Math.round(size / 5)) : 0,
    wordWrap: o.wrap ? { width: o.wrap, useAdvancedWrap: true } : undefined,
    lineSpacing: 4,
  });
  return t.setOrigin(0.5);
}

export type ButtonVariant = 'primary' | 'secondary' | 'dark';

export interface ButtonOpts {
  w?: number;
  h?: number;
  variant?: ButtonVariant;
  sub?: string;
  fontSize?: number;
  disabled?: boolean;
  /**
   * Bouton de menu bilingue : `jp` en surtitre (≥ 26 px, police épaisse) au-dessus du libellé
   * principal (le texte, en français, 40 px par défaut). Sans `jp`, rendu historique (HUD).
   */
  jp?: string;
  /** Icône (clé `icon-<nom>`) posée à gauche du libellé. */
  icon?: string;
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
  private iconParts: Phaser.GameObjects.GameObject[] = [];
  private labelY = 0;
  private subY = 20;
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
    const color = TEXT[opts.variant ?? 'primary'];
    if (opts.jp !== undefined) {
      // Menu : libellé français en gros, japonais en surtitre ; les deux en police épaisse.
      // jp === '' : libellé français seul, centré.
      const fs = opts.fontSize ?? UI.button;
      this.label = scene.add.text(0, 0, text, { fontFamily: FONT.title, fontSize: `${fs}px`, color, align: 'center' }).setOrigin(0.5);
      if (opts.jp) {
        this.subLabel = scene.add
          .text(0, 0, opts.jp, hasKanji(opts.jp) ? jpStyle(UI.buttonJp, color) : { fontFamily: FONT.title, fontSize: `${UI.buttonJp}px`, color }).setOrigin(0.5).setAlpha(0.92);
        // Deux lignes serrées : surtitre japonais en haut, libellé français centré un peu plus bas
        this.subY = -this.h * 0.23;
        this.labelY = this.h * 0.15;
      } else {
        this.labelY = -2;
      }
    } else {
      this.label = scene.add
        .text(0, opts.sub ? -9 : 0, text, {
          // Les kanji denses deviennent des pâtés en Dela Gothic : police pinceau dans ce cas
          fontFamily: hasKanji(text) ? FONT.brush : FONT.title,
          fontSize: `${opts.fontSize ?? 26}px`,
          color,
          align: 'center',
        })
        .setOrigin(0.5);
      this.labelY = opts.sub ? -9 : 0;
      this.subY = 20;
    }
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
    if (opts.jp !== undefined) {
      if (this.subLabel) this.add(this.subLabel);
    }
    else if (opts.sub) {
      this.subLabel = scene.add
        .text(0, 20, opts.sub, { fontFamily: FONT.ui, fontSize: '15px', color: TEXT[opts.variant ?? 'primary'], fontStyle: 'bold' })
        .setOrigin(0.5)
        .setAlpha(0.85);
      this.add(this.subLabel);
    }
    if (opts.icon) {
      // Icône à gauche dans une pastille ; les libellés se recentrent dans la place restante
      const d = Math.min(this.h * 0.62, 60);
      const ix = -this.w / 2 + 22 + d / 2;
      // Icônes livrées en trait d'encre : toujours sur une pastille claire (washi / or)
      const disc = scene.add.circle(ix, 0, d / 2, (opts.variant ?? 'primary') === 'primary' ? PALETTE.washi : PALETTE.gold, 1);
      if ((opts.variant ?? 'primary') !== 'primary') disc.setStrokeStyle(3, PALETTE.ink);
      this.add(disc);
      if (scene.textures.exists(`icon-${opts.icon}`)) {
        const ic = fitArt(scene.add.image(ix, 0, `icon-${opts.icon}`), d * 0.62);
        this.add(ic);
        this.iconParts = [disc, ic];
      } else this.iconParts = [disc];
      const shift = (d + 22) / 2;
      this.label.x = shift;
      if (this.subLabel) this.subLabel.x = shift;
      const room = this.w - d - 56;
      for (const t of [this.label, this.subLabel]) if (t && t.width > room) t.setScale(room / t.width);
    } else if (opts.jp !== undefined) {
      for (const t of [this.label, this.subLabel]) if (t && t.width > this.w - 40) t.setScale((this.w - 40) / t.width);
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
      this.label.y = this.labelY + dy;
      if (this.subLabel) this.subLabel.y = this.subY + dy;
      for (const o of this.iconParts) (o as Phaser.GameObjects.Image).y = dy;
      const tc = this.disabled ? '#6b6470' : TEXT[v === 'primary' ? 'primary' : 'secondary'];
      this.label.setColor(tc);
      this.subLabel?.setColor(tc);
      if (this.subLabel?.style.strokeThickness) this.subLabel.setStroke(tc, this.subLabel.style.strokeThickness);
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
    this.label.y = this.labelY + (pressed ? 4 : 0);
    if (this.subLabel) this.subLabel.y = this.subY + (pressed ? 4 : 0);
    for (const o of this.iconParts) (o as Phaser.GameObjects.Image).y = pressed ? 4 : 0;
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
