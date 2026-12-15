import Phaser from 'phaser';
import { WEAPONS } from '../config/weapons';
import type { JudgmentDef } from '../config/judgments';
import { ASSET_SCALE, CSS, FONT, OMAMORI_PER_PLAYER, PALETTE, SAKURA_MAX } from '../config/constants';
import type { Cat } from '../game/Cat';
import type { TurnInfo } from '../game/Match';
import type { BattleScene } from './BattleScene';
import { Button, bilingualTitle, firstTexture, fitArt, hasKanji, washiPanel } from '../ui/widgets';
import { buildPauseMenu } from '../ui/PauseMenu';
import { buildWeaponPanel, hasWeaponKit } from '../ui/WeaponPanel';
import { buildJudgment, hasJudgmentKit } from '../ui/JudgmentScroll';
import { OffscreenIndicators } from '../ui/OffscreenIndicators';
import { playSfx } from '../audio/sfx';
import { MoveControls, type HudMode } from '../ui/MoveControls';
import { hudColorKey } from '../ui/teamColors';

interface Card {
  cat: Cat;
  root: Phaser.GameObjects.Container;
  /** Fond dessiné (placeholder) ou carte livrée player-card_<couleur>.png */
  bg: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
  /** PV restants (chiffre). */
  hpText: Phaser.GameObjects.Text | Phaser.GameObjects.BitmapText;
  /** Barre de PV (vert → jaune → rouge) avec traînée blanche des dégâts récents. */
  hpBar: Phaser.GameObjects.Graphics;
  hpBox: { x: number; y: number; w: number; h: number };
  omamori: Phaser.GameObjects.Image[];
  sakura: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
  portrait: Phaser.GameObjects.Image;
  lastHp: number;
  /** PV affichés par la traînée (rattrapent lentement les PV réels). */
  hpTrail: number;
  hpX: number;
}

/** Couleur de la barre de PV : vert à PV pleins, jaune à mi-vie, rouge dans le dernier quart. */
function hpColor(ratio: number): number {
  const C = Phaser.Display.Color;
  const lerp = (a: number, b: number, t: number) => {
    const c = C.Interpolate.ColorWithColor(C.ValueToColor(a), C.ValueToColor(b), 100, Phaser.Math.Clamp(t, 0, 1) * 100);
    return C.GetColor(c.r, c.g, c.b);
  };
  return ratio > 0.5 ? lerp(0xf2c14e, 0x4cd964, (ratio - 0.5) * 2) : lerp(0xe63a2e, 0xf2c14e, (ratio - 0.15) / 0.35);
}

const SAFE_X = 48;
const SAFE_Y = 16;
/** Échelle des cartes joueurs à partir de 5 joueurs (textes agrandis d'autant pour rester lisibles). */
const COMPACT_SCALE = 0.66;
/** Décalage du vent et du chrono quand les cartes compactes occupent 4 colonnes. */
const WIND_SHIFT = 110;

/** HUD en jeu (scène superposée au combat, non affectée par le zoom de la caméra). */
export class HudScene extends Phaser.Scene {
  private battle!: BattleScene;
  private cards: Card[] = [];
  private uiObjects: Phaser.GameObjects.GameObject[] = [];
  private koi!: Phaser.GameObjects.Image;
  private windText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private timerRing!: Phaser.GameObjects.Graphics;
  private kiBar!: Phaser.GameObjects.Graphics;
  private weaponBtn!: Phaser.GameObjects.Container;
  private weaponLabel!: Phaser.GameObjects.Text;
  private weaponIcon!: Phaser.GameObjects.Image;
  private sakuraBtn!: Phaser.GameObjects.Container;
  private sakuraGfx!: Phaser.GameObjects.Graphics;
  private controls!: Phaser.GameObjects.Container;
  private panel: Phaser.GameObjects.Container | null = null;
  private overlay: Phaser.GameObjects.Container | null = null;
  private stuckLabel!: Phaser.GameObjects.Text;
  private t = 0;
  /** Kit HUD livré par l'agent artistique (ui/hud/*.png, layout de ui/screens/hud/layout*.json). */
  private kit = false;
  private kitTimer?: { bg: Phaser.GameObjects.Image; digits: Phaser.GameObjects.BitmapText };
  private kitWind?: { digits: Phaser.GameObjects.BitmapText; arrow: Phaser.GameObjects.Image };
  private kitKi?: { fill: Phaser.GameObjects.Image };
  private kitHissatsu?: Phaser.GameObjects.Image;
  private turnOrder?: Phaser.GameObjects.Container;
  /** Mode Viser / Déplacer (joystick, saut, corps à corps) : src/ui/MoveControls.ts. */
  private moveUi?: MoveControls;
  private controlsOn = false;

  constructor() {
    super('Hud');
  }

  init(data: { battle: BattleScene }) {
    this.battle = data.battle;
    this.cards = [];
    this.uiObjects = [];
    this.panel = null;
    this.overlay = null;
  }

  create() {
    this.kit = this.textures.exists('hud-player-card_red') && this.cache.bitmapFont.exists('furie-digits');
    if (this.kit) {
      this.buildKitCards();
      this.buildKitWindAndTimer();
      this.buildKitControls();
      this.buildKitWeaponButtons();
    } else {
      this.buildCards();
      this.buildWindAndTimer();
      this.buildControls();
      this.buildWeaponButtons();
    }
    this.buildPause();
    this.moveUi = new MoveControls(this, this.battle, (m) => {
      if (m === 'move') this.closePanel();
      playSfx(this, 'weapon-switch');
      this.applyControls();
    });
    this.setControlsVisible(false);
    new OffscreenIndicators(this, this.battle, () => this.cardsBottom); // pastilles au bord de l'écran pour les chats hors champ
  }

  // ---------------------------------------------------------------------------
  // Kit HUD livré — positions de mockups/12-hud.png (canevas 1280×720, éléments @2x)
  // ---------------------------------------------------------------------------

  /** Abscisse du layout 1280 px, ancrée à gauche, au centre ou à droite de l'écran réel. */
  private lx(x: number, anchor: 'l' | 'c' | 'r') {
    const W = this.scale.width;
    return anchor === 'l' ? x : anchor === 'r' ? W - (1280 - x) : W / 2 + (x - 640);
  }

  /** Bouton image à états (<clé>_normal / _pressed / _disabled). */
  private kitButton(key: string, x: number, y: number, size: number, onDown: () => void, onUp: () => void = () => undefined) {
    const img = this.add.image(x, y, `hud-${key}_normal`);
    img.setScale(size / img.width).setInteractive({ useHandCursor: true });
    const tex = (state: string) => {
      const k = `hud-${key}_${state}`;
      if (this.textures.exists(k)) img.setTexture(k);
    };
    img.on('pointerdown', () => { tex('pressed'); onDown(); });
    img.on('pointerdown', () => playSfx(this, 'ui-click'));
    img.on('pointerup', () => { tex('normal'); onUp(); });
    img.on('pointerout', () => { tex('normal'); onUp(); });
    return img;
  }

  /**
   * Place de la carte i sur n (coin haut gauche, échelle) :
   * - 2 joueurs : en ligne ; 3-4 joueurs : grille 2×2 (layout_four.json) ;
   * - 5-8 joueurs : cartes réduites (COMPACT_SCALE), 4 colonnes × 2 rangées si la place à gauche du
   *   vent le permet (téléphones ≥ 19:9), sinon 2 colonnes × 4 rangées (16:9, tablettes).
   */
  private cardSlot(i: number, n: number, w: number, h: number, x0: number, y0: number, gap: number) {
    if (n <= 4) {
      const col = n <= 2 ? i : i % 2;
      const row = n <= 2 ? 0 : Math.floor(i / 2);
      return { x: x0 + col * (w + gap), y: y0 + row * (h + gap), s: 1 };
    }
    const s = COMPACT_SCALE;
    const cw = w * s + 4;
    const ch = h * s + 4;
    const cols = this.fourCols(w) ? 4 : 2;
    return { x: x0 + (i % cols) * cw, y: y0 + Math.floor(i / cols) * ch, s };
  }

  /**
   * 5-8 joueurs sur écran large : 4 colonnes de cartes, le vent et le chrono glissent de WIND_SHIFT px
   * vers la droite (place libre avant la bande d'ordre de passage).
   */
  private fourCols(w = 220) {
    if (this.battle.cats.length <= 4) return false;
    // Le koinobori s'étire jusqu'à ~120 px à gauche de son mât quand le vent souffle vers la gauche
    const room = this.lx(535, 'c') + WIND_SHIFT - 120 - 12 - 48;
    return room >= (w * COMPACT_SCALE + 4) * 4;
  }

  private get windShift() {
    return this.fourCols() ? WIND_SHIFT : 0;
  }

  /** Bas de la zone des cartes joueurs (px HUD), pour ne rien poser dessous. */
  cardsBottom = 0;

  private buildKitCards() {
    const n = this.battle.cats.length;
    const compact = n > 4;
    this.battle.cats.forEach((cat, i) => {
      const slot = this.cardSlot(i, n, 220, 72, 48, 25, 4);
      const root = this.add.container(slot.x, slot.y).setScale(slot.s);
      this.cardsBottom = Math.max(this.cardsBottom, slot.y + 72 * slot.s);
      const bg = this.add.image(0, 0, hudColorKey(this, 'player-card', cat.player.index) ?? 'hud-player-card_red').setOrigin(0).setScale(0.5);
      const portrait = fitArt(this.add.image(35, 34, firstTexture(this, `cat-portrait-${cat.def.id}-neutral`, `cat-icon-${cat.def.id}`, `cat-${cat.def.id}`)), 60);
      const name = this.add
        .text(77, 16, cat.player.name, { fontFamily: FONT.ui, fontSize: compact ? '19px' : '14px', color: CSS.washi, fontStyle: 'bold', fixedWidth: compact ? 86 : 80 })
        .setOrigin(0, 0.5);
      const hpBar = this.add.graphics();
      const hpText = this.add.bitmapText(196, 41, 'furie-digits', `${cat.maxHp}`, compact ? 25 : 22).setOrigin(0.5);
      const omamori = Array.from({ length: OMAMORI_PER_PLAYER }, (_, k) =>
        this.add.image(164 + k * 18, 20, 'hud-omamori-full').setScale(0.2),
      );
      const track = this.add.image(73, 56, 'hud-sakura-track').setOrigin(0).setScale(0.5);
      const sakura = this.add.image(73, 56, 'hud-sakura-fill').setOrigin(0).setScale(0.5);
      root.add([bg, portrait, name, hpBar, hpText, ...omamori, track, sakura]);
      this.cards.push({
        cat, root, bg, hpText, hpBar, hpBox: { x: 75, y: 35, w: 88, h: 12 }, omamori, sakura, portrait,
        lastHp: cat.hp, hpTrail: cat.hp, hpX: 196,
      });
    });
  }

  private buildKitWindAndTimer() {
    // Vent : koinobori sur son mât (pivot = pied du mât), flèche + force
    const wx = this.lx(535, 'c') + this.windShift;
    this.koi = this.add.image(wx + 8, 27 + 26, 'hud-koinobori_weak').setOrigin(16 / 236, 52 / 148).setScale(0.5);
    const arrow = this.add.image(wx + 40, 27 + 62, 'hud-wind-arrow').setScale(0.3);
    const digits = this.add.bitmapText(wx + 92, 27 + 58, 'furie-digits', '0', 24).setOrigin(0.5);
    this.kitWind = { digits, arrow };
    // Chrono
    const tx = this.lx(642, 'c') + 42 + this.windShift;
    const bg = this.add.image(tx, 24 + 42, 'hud-timer').setScale(0.5);
    const tdigits = this.add.bitmapText(tx, 24 + 44, 'timer-digits', '30', 40).setOrigin(0.5).setTint(PALETTE.ink);
    this.kitTimer = { bg, digits: tdigits };
    this.turnOrder = this.add.container(this.lx(876, 'r'), 31);
  }

  private buildKitControls() {
    // Mode Déplacer : jauge de Ki (endurance de déplacement) ; joystick et boutons dans MoveControls
    this.controls = this.add.container(0, 0);
    // Jauge de Ki (endurance de déplacement)
    const kx = this.lx(479, 'c');
    const track = this.add.image(kx, 630, 'hud-ki-track').setOrigin(0).setScale(0.5);
    const fill = this.add.image(kx + 34, 630 + 16, 'hud-ki-fill').setOrigin(0).setScale(0.5);
    this.kitKi = { fill };
    this.kiBar = this.add.graphics();
    this.stuckLabel = this.add
      .text(kx + 165, 610, '餅で動けない！ Collé par le mochi', {
        fontFamily: FONT.ui, fontSize: '17px', color: CSS.washi, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.controls.add([track, fill, this.kiBar, this.stuckLabel]);
  }

  private buildKitWeaponButtons() {
    const x = this.lx(1017, 'r') + 47;
    this.weaponBtn = this.add.container(x, 596 + 47);
    const btn = this.kitButton('btn-weapon', 0, 0, 94, () => undefined, () => undefined);
    btn.off('pointerup');
    btn.on('pointerup', () => { btn.setTexture('hud-btn-weapon_normal'); this.toggleWeaponPanel(); });
    this.weaponIcon = this.add.image(0, -3, 'gun-bazooka-pelote');
    this.weaponLabel = this.add.text(0, 0, '').setVisible(false); // le nom s'affiche dans le panneau des armes
    this.weaponBtn.add([btn, this.weaponIcon, this.weaponLabel]);
    this.reg(btn);

    // Hissatsu : fleur qui se remplit pétale par pétale (hissatsu_0…5), bouton actif quand pleine
    this.sakuraBtn = this.add.container(this.lx(1117, 'r') + 56, 582 + 56);
    this.sakuraGfx = this.add.graphics();
    this.kitHissatsu = this.add.image(0, 0, 'hud-hissatsu_0').setScale(0.5).setInteractive({ useHandCursor: true });
    this.kitHissatsu.on('pointerup', () => {
      const c = this.battle.current;
      if (c && c.sakura >= SAKURA_MAX) {
        this.battle.selectWeapon(c.def.ultimate);
        this.refreshWeapon();
      }
    });
    this.sakuraBtn.add([this.sakuraGfx, this.kitHissatsu]);
    this.reg(this.kitHissatsu);
  }

  /** Ordre de passage : joueur actif en grand, puis les suivants. */
  private drawTurnOrder() {
    const o = this.turnOrder;
    if (!o) return;
    o.removeAll(true);
    const cats = this.battle.cats;
    const cur = this.battle.current;
    const start = cur ? cats.indexOf(cur) : 0;
    // Tous les chats en lice (jusqu'à 8) : au-delà de 4, pastilles plus petites et plus serrées
    const order = cats.map((_, k) => cats[(start + k) % cats.length]).filter((c) => c.alive);
    const many = order.length > 4;
    const small = many ? 38 : 46;
    // Largeur max de la bande : jusqu'à la colonne des boutons pause / caméra (≈ W - 150)
    const maxW = this.scale.width - 150 - o.x;
    const step = Math.min(small - 6, (maxW - 70) / Math.max(1, order.length - 1));
    let x = 0;
    order.forEach((c, k) => {
      const size = k === 0 ? 70 : small;
      const cx = x + size / 2;
      const ring = this.add.image(cx, 35, k === 0 ? 'hud-turn-active' : 'hud-turn').setDisplaySize(size, size);
      const face = fitArt(this.add.image(cx, 35, firstTexture(this, `cat-portrait-${c.def.id}-neutral`, `cat-${c.def.id}`)), size * 0.8);
      // Liseré à la couleur du joueur (8 joueurs : on reconnaît plus vite qui suit)
      const dot = this.add.circle(cx, 35 + size / 2 - 4, many ? 5 : 6, c.player.color).setStrokeStyle(2, PALETTE.ink);
      o.addAt([ring, face, dot], 0); // les suivants passent sous le précédent
      x += k === 0 ? size - 6 : step;
    });
  }

  /** Le doigt est-il sur un élément d'UI ? (le combat ignore alors le geste) */
  isOverUI(p: Phaser.Input.Pointer): boolean {
    if (this.overlay || this.panel) return true;
    if (this.moveUi?.ownsPointer(p)) return true;
    return this.input.hitTestPointer(p).length > 0;
  }

  private reg<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.uiObjects.push(o);
    return o;
  }

  // ---------------------------------------------------------------------------
  // Construction
  // ---------------------------------------------------------------------------

  private buildCards() {
    const cats = this.battle.cats;
    const w = 196;
    cats.forEach((cat, i) => {
      // Placeholder : en ligne jusqu'à 4 joueurs, puis cartes réduites comme le kit
      const slot = cats.length <= 4 ? { x: SAFE_X + i * (w + 10), y: SAFE_Y, s: 1 } : this.cardSlot(i, cats.length, w, 72, SAFE_X, SAFE_Y, 10);
      const root = this.add.container(slot.x, slot.y).setScale(slot.s);
      this.cardsBottom = Math.max(this.cardsBottom, slot.y + 77 * slot.s);
      const bg = this.add.graphics();
      // Portrait expressif livré (portrait_<humeur>.png), sinon le chat en pied
      const portrait = this.textures.exists(`cat-portrait-${cat.def.id}-neutral`)
        ? fitArt(this.add.image(33, 36, `cat-portrait-${cat.def.id}-neutral`), 66)
        : this.add.image(36, 46, `cat-${cat.def.id}`).setScale(ASSET_SCALE * 0.55).setOrigin(0.5, 0.75);
      const name = this.add.text(72, 4, cat.player.name, {
        fontFamily: FONT.ui, fontSize: '13px', color: CSS.ink, fontStyle: 'bold',
        fixedWidth: w - 80,
      });
      const hpBar = this.add.graphics();
      const hpText = this.add
        .text(w - 8, 45, `${cat.maxHp}`, { fontFamily: FONT.ui, fontSize: '20px', color: CSS.washi, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 5 })
        .setOrigin(1, 0.5);
      const omamori = Array.from({ length: OMAMORI_PER_PLAYER }, (_, k) =>
        this.add.image(78 + k * 12, 46, 'omamori').setScale(0.24),
      );
      const sakura = this.add.graphics();
      root.add([bg, portrait, name, hpBar, hpText, ...omamori, sakura]);
      this.cards.push({
        cat, root, bg, hpText, hpBar, hpBox: { x: 71, y: 22, w: w - 80, h: 10 }, omamori, sakura, portrait,
        lastHp: cat.hp, hpTrail: cat.hp, hpX: w - 8,
      });
    });
  }

  private drawCard(c: Card, active: boolean) {
    if (c.bg instanceof Phaser.GameObjects.Image && c.sakura instanceof Phaser.GameObjects.Image) {
      const key = hudColorKey(this, 'player-card', c.cat.player.index, active ? '_active' : '');
      if (key && c.bg.texture.key !== key) c.bg.setTexture(key);
      const ratio = Phaser.Math.Clamp(c.cat.sakura / SAKURA_MAX, 0, 1);
      c.sakura.setCrop(0, 0, c.sakura.width * ratio, c.sakura.height);
      c.sakura.setTint(ratio >= 1 ? PALETTE.gold : 0xffffff);
      return;
    }
    const w = 196;
    const h = 72;
    const g = c.bg as Phaser.GameObjects.Graphics;
    g.clear();
    g.fillStyle(PALETTE.ink, 0.5);
    g.fillRoundedRect(3, 5, w, h, 14);
    g.fillStyle(c.cat.alive ? PALETTE.washi : 0x9a9a9a, 1);
    g.fillRoundedRect(0, 0, w, h, 14);
    g.fillStyle(c.cat.player.color, 1);
    g.fillRoundedRect(0, 0, 66, h, { tl: 14, bl: 14, tr: 0, br: 0 });
    g.lineStyle(active ? 5 : 3, active ? PALETTE.gold : PALETTE.ink, 1);
    g.strokeRoundedRect(0, 0, w, h, 14);
    // jauge Sakura
    const s = c.sakura as Phaser.GameObjects.Graphics;
    s.clear();
    s.fillStyle(PALETTE.ink, 0.25);
    s.fillRoundedRect(70, 64, w - 80, 5, 2);
    const ratio = c.cat.sakura / SAKURA_MAX;
    s.fillStyle(ratio >= 1 ? PALETTE.gold : PALETTE.sakura, 1);
    s.fillRoundedRect(70, 64, (w - 80) * ratio, 5, 2);
  }

  /** Barre + chiffre de PV d'une carte joueur. Renvoie le ratio de PV (0..1). */
  private drawHp(c: Card): number {
    const hp = Math.max(0, Math.ceil(c.cat.hp));
    const ratio = Phaser.Math.Clamp(c.cat.hp / c.cat.maxHp, 0, 1);
    const dt = this.game.loop.delta / 1000;
    // La traînée blanche rattrape les PV réels ; une vie neuve remplit tout de suite
    c.hpTrail = c.cat.hp > c.hpTrail ? c.cat.hp : Math.max(c.cat.hp, c.hpTrail - c.cat.maxHp * 0.6 * dt);
    const { x, y, w, h } = c.hpBox;
    const col = hpColor(ratio);
    const g = c.hpBar;
    g.clear();
    g.fillStyle(PALETTE.ink, 0.85);
    g.fillRoundedRect(x - 2, y - 2, w + 4, h + 4, (h + 4) / 2);
    const trail = Phaser.Math.Clamp(c.hpTrail / c.cat.maxHp, 0, 1);
    if (trail > ratio) {
      g.fillStyle(0xffffff, 0.9);
      g.fillRoundedRect(x, y, Math.max(h, w * trail), h, h / 2);
    }
    if (ratio > 0) {
      g.fillStyle(col, 1);
      g.fillRoundedRect(x, y, Math.max(h, w * ratio), h, h / 2);
      g.fillStyle(0xffffff, 0.35);
      g.fillRoundedRect(x + 2, y + 1, Math.max(h - 4, w * ratio - 4), h * 0.35, h * 0.17);
    }
    c.hpText.setText(`${hp}`);
    if (c.hpText instanceof Phaser.GameObjects.BitmapText) c.hpText.setTint(col);
    else c.hpText.setColor(Phaser.Display.Color.IntegerToColor(col).rgba);
    // Dans le rouge : le chiffre tremble
    c.hpText.setX(c.hpX + (ratio > 0 && ratio <= 0.25 ? Math.sin(this.t * 60) * 1.5 : 0));
    if (hp < c.lastHp) this.tweens.add({ targets: c.hpText, scale: 1.35, duration: 90, yoyo: true });
    c.lastHp = hp;
    return ratio;
  }

  private buildWindAndTimer() {
    const W = this.scale.width;
    const x = W - 330;
    const panel = this.add.graphics();
    panel.fillStyle(PALETTE.ink, 0.55);
    panel.fillRoundedRect(x - 95, SAFE_Y, 190, 72, 14);
    this.add.rectangle(x - 70, SAFE_Y + 36, 6, 56, 0x6e3a17).setStrokeStyle(2, PALETTE.ink);
    this.koi = this.add.image(x - 68, SAFE_Y + 22, 'koinobori').setOrigin(0.05, 0.3).setScale(0.55);
    this.windText = this.add
      .text(x + 62, SAFE_Y + 36, '風 0', { fontFamily: FONT.ui, fontSize: '22px', color: CSS.washi, fontStyle: 'bold' })
      .setOrigin(0.5);

    const tx = W - 170;
    this.timerRing = this.add.graphics();
    this.timerText = this.add
      .text(tx, SAFE_Y + 38, '30', { fontFamily: FONT.title, fontSize: '30px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 6 })
      .setOrigin(0.5);
  }

  private buildControls() {
    // Mode Déplacer : jauge de Ki ; joystick et boutons dans MoveControls
    const W = this.scale.width;
    const H = this.scale.height;
    this.controls = this.add.container(0, 0);
    this.kiBar = this.add.graphics();
    this.controls.add(this.kiBar);
    this.stuckLabel = this.add
      .text(W / 2, H - 120, '餅で動けない！ Collé par le mochi', {
        fontFamily: FONT.ui, fontSize: '17px', color: CSS.washi, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.controls.add(this.stuckLabel);
  }

  private buildWeaponButtons() {
    const W = this.scale.width;
    const H = this.scale.height;
    // Bouton arme
    this.weaponBtn = this.add.container(W - 280, H - 74);
    const g = this.add.graphics();
    g.fillStyle(PALETTE.ink, 1);
    g.fillRoundedRect(-110, -36, 220, 78, 16);
    g.fillStyle(PALETTE.vermilion, 1);
    g.fillRoundedRect(-110, -40, 220, 76, 16);
    g.lineStyle(4, PALETTE.ink, 1);
    g.strokeRoundedRect(-110, -40, 220, 76, 16);
    this.weaponIcon = this.add.image(-60, -2, 'gun-bazooka-pelote');
    this.weaponLabel = this.add
      .text(18, -2, '', { fontFamily: FONT.ui, fontSize: '16px', color: CSS.washi, fontStyle: 'bold', align: 'center', wordWrap: { width: 110 } })
      .setOrigin(0.5);
    this.weaponBtn.add([g, this.weaponIcon, this.weaponLabel]);
    this.weaponBtn.setSize(220, 80).setInteractive({ useHandCursor: true });
    this.weaponBtn.on('pointerup', () => this.toggleWeaponPanel());
    this.reg(this.weaponBtn);

    // Bouton Hissatsu (fleur de sakura)
    this.sakuraBtn = this.add.container(W - SAFE_X - 56, H - 84);
    this.sakuraGfx = this.add.graphics();
    const label = this.add.text(0, 0, '必殺', { fontFamily: FONT.brush, fontSize: '22px', color: CSS.ink }).setOrigin(0.5);
    this.sakuraBtn.add([this.sakuraGfx, label]);
    this.sakuraBtn.setSize(120, 120).setInteractive({ useHandCursor: true });
    this.sakuraBtn.on('pointerup', () => {
      const c = this.battle.current;
      if (c && c.sakura >= SAKURA_MAX) {
        this.battle.selectWeapon(c.def.ultimate);
        this.refreshWeapon();
      }
    });
    this.reg(this.sakuraBtn);
  }

  private buildPause() {
    const W = this.scale.width;
    if (this.kit && this.textures.exists('hud-btn-pause_normal')) {
      const p = this.kitButton('btn-pause', this.lx(1169, 'r') + 30, 26 + 30, 60, () => undefined);
      p.on('pointerup', () => this.showPause());
      this.reg(p);
      return;
    }
    const b = new Button(this, W - SAFE_X - 30, SAFE_Y + 36, 'Ⅱ', () => this.showPause(), { w: 60, h: 60, variant: 'secondary', fontSize: 24 });
    this.reg(b);
  }

  /** Mode des commandes tactiles du joueur actif (le combat ne vise pas en mode Déplacer). */
  get mode(): HudMode {
    return this.controlsOn && this.moveUi ? this.moveUi.mode : 'aim';
  }

  private setControlsVisible(v: boolean) {
    this.controlsOn = v;
    if (v) this.moveUi?.show();
    else this.moveUi?.hide();
    this.applyControls();
  }

  /** Viser : arme + Hissatsu (+ bouton Déplacer) ; Déplacer : jauge de Ki (+ joystick, saut, corps à corps). */
  private applyControls() {
    const move = this.mode === 'move';
    this.controls.setVisible(this.controlsOn && move);
    this.weaponBtn.setVisible(this.controlsOn && !move);
    this.sakuraBtn.setVisible(this.controlsOn && !move);
  }

  // ---------------------------------------------------------------------------
  // Mise à jour
  // ---------------------------------------------------------------------------

  refresh() {
    this.t += this.game.loop.delta / 1000;
    const cur = this.battle.current;
    for (const c of this.cards) {
      const active = c.cat === cur && this.battle.state === 'play';
      this.drawCard(c, active);
      const ratio = this.drawHp(c);
      const om = this.kit ? ['hud-omamori-full', 'hud-omamori-broken'] : ['omamori', 'omamori-broken'];
      c.omamori.forEach((o, k) => o.setTexture(k < c.cat.omamori ? om[0] : om[1]));
      c.root.setAlpha(c.cat.alive ? 1 : 0.5);
      // Humeur du portrait : les PV baissent, le chat panique
      const mood = !c.cat.alive || c.cat.dying ? 'ko'
        : c.cat.knocked ? 'hurt'
          : ratio <= 0.25 ? 'panic' : ratio <= 0.5 ? 'angry' : active ? 'happy' : 'neutral';
      const key = `cat-portrait-${c.cat.def.id}-${mood}`;
      if (this.textures.exists(key) && c.portrait.texture.key !== key) c.portrait.setTexture(key);
    }

    this.moveUi?.update();
    if (this.kit) return this.refreshKit(cur);

    // Vent
    const wind = this.battle.match.wind;
    const strength = Math.abs(wind) / 10;
    this.koi.setScale(0.55 * (wind < 0 ? -1 : 1) * (0.5 + strength * 0.6), 0.55);
    this.koi.setRotation(Math.sin(this.t * (3 + strength * 8)) * 0.08 + (1 - strength) * 0.5 * (wind < 0 ? -1 : 1));
    this.windText.setText(`風 ${wind === 0 ? '0' : (wind > 0 ? '▶' : '◀') + Math.abs(wind)}`);

    // Timer
    const W = this.scale.width;
    const tx = W - 170;
    const time = Math.max(0, this.battle.timer);
    const playing = this.battle.state === 'play';
    this.timerText.setText(playing ? `${Math.ceil(time)}` : '–');
    this.timerText.setColor(playing && time < 5.5 ? CSS.vermilion : CSS.washi);
    this.timerRing.clear();
    this.timerRing.fillStyle(PALETTE.ink, 0.6);
    this.timerRing.fillCircle(tx, SAFE_Y + 38, 36);
    if (playing) {
      this.timerRing.lineStyle(6, time < 5.5 ? PALETTE.vermilion : PALETTE.gold, 1);
      this.timerRing.beginPath();
      this.timerRing.arc(tx, SAFE_Y + 38, 32, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * time) / 30);
      this.timerRing.strokePath();
    }

    // Ki + Sakura
    if (cur && playing) {
      const H = this.scale.height;
      const kx = W / 2 - 90;
      const ratio = Phaser.Math.Clamp(cur.kiLeft / cur.def.ki, 0, 1);
      this.kiBar.clear();
      this.kiBar.fillStyle(PALETTE.ink, 0.6);
      this.kiBar.fillRoundedRect(kx, H - 92, 180, 26, 10);
      this.kiBar.fillStyle(PALETTE.matcha, 1);
      this.kiBar.fillRoundedRect(kx + 3, H - 89, 174 * ratio, 20, 8);
      this.stuckLabel.setVisible(cur.stuckTurns > 0);
      this.drawSakura(cur);
    }
  }

  /** Vent, chrono, Ki et Hissatsu du kit livré. */
  private refreshKit(cur: Cat | null) {
    const wind = this.battle.match.wind;
    const a = Math.abs(wind);
    const level = a <= 2 ? 'weak' : a <= 6 ? 'medium' : 'strong';
    const dir = wind < 0 ? -1 : 1;
    if (this.koi.texture.key !== `hud-koinobori_${level}`) this.koi.setTexture(`hud-koinobori_${level}`);
    this.koi.setScale(0.5 * dir, 0.5);
    this.koi.setRotation(Math.sin(this.t * (3 + a)) * 0.05 * (a > 0 ? 1 : 0.4));
    if (this.kitWind) {
      this.kitWind.digits.setText(`${a}`);
      this.kitWind.arrow.setScale(0.3 * dir, 0.3).setVisible(a > 0);
    }

    const time = Math.max(0, this.battle.timer);
    const playing = this.battle.state === 'play';
    if (this.kitTimer) {
      const low = playing && time < 5.5;
      const key = low ? 'hud-timer-low' : 'hud-timer';
      if (this.kitTimer.bg.texture.key !== key) this.kitTimer.bg.setTexture(key);
      this.kitTimer.digits.setText(playing ? `${Math.ceil(time)}` : '').setTint(low ? PALETTE.washi : PALETTE.ink);
      this.kitTimer.bg.setScale(0.5 * (low ? 1 + Math.max(0, Math.sin(this.t * 10)) * 0.06 : 1));
    }

    if (cur && playing) {
      const ratio = Phaser.Math.Clamp(cur.kiLeft / cur.def.ki, 0, 1);
      const fill = this.kitKi?.fill;
      if (fill) fill.setCrop(0, 0, fill.width * ratio, fill.height);
      this.stuckLabel.setVisible(cur.stuckTurns > 0);
      const s = cur.sakura / SAKURA_MAX;
      const full = s >= 1;
      const key = full ? 'hud-btn-hissatsu_normal' : `hud-hissatsu_${Math.min(5, Math.floor(s * 5))}`;
      if (this.kitHissatsu && this.kitHissatsu.texture.key !== key) this.kitHissatsu.setTexture(key);
      this.sakuraBtn.setScale(full ? 1 + Math.sin(this.t * 8) * 0.06 : 1);
    }
  }

  private drawSakura(cat: Cat) {
    const g = this.sakuraGfx;
    g.clear();
    const ratio = cat.sakura / SAKURA_MAX;
    const full = ratio >= 1;
    const pulse = full ? 1 + Math.sin(this.t * 8) * 0.08 : 1;
    this.sakuraBtn.setScale(pulse);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      const filled = ratio >= (i + 1) / 5;
      g.fillStyle(filled ? (full ? PALETTE.gold : PALETTE.sakura) : 0xe8d9cf, 1);
      g.fillEllipse(Math.cos(a) * 28, Math.sin(a) * 28, 40, 40);
      g.lineStyle(3, PALETTE.ink, 1);
      g.strokeEllipse(Math.cos(a) * 28, Math.sin(a) * 28, 40, 40);
    }
    g.fillStyle(PALETTE.washi, 1);
    g.fillCircle(0, 0, 24);
    g.lineStyle(3, PALETTE.ink, 1);
    g.strokeCircle(0, 0, 24);
  }

  private refreshWeapon() {
    const id = this.battle.weapon;
    const def = WEAPONS[id];
    if (!def) return;
    // Icône carrée livrée (ui/icons/gun_<id>.png), sinon le sprite du gun
    const icon = this.textures.exists(`gun-icon-${id}`);
    this.weaponIcon.setTexture(icon ? `gun-icon-${id}` : `gun-${id}`);
    fitArt(this.weaponIcon, this.kit ? (icon ? 62 : 70) : icon ? 70 : 97);
    this.weaponLabel.setText(def.name);
  }

  // ---------------------------------------------------------------------------
  // Appels du combat
  // ---------------------------------------------------------------------------

  onTurnStart(_t: TurnInfo) {
    this.setControlsVisible(true);
    this.refreshWeapon();
    this.drawTurnOrder();
  }

  onResolve() {
    this.setControlsVisible(false);
    this.closePanel();
  }

  private toggleWeaponPanel() {
    if (this.panel) return this.closePanel();
    const t = this.battle.turn;
    if (!t || this.battle.state !== 'play') return;
    // Kit livré (maquettes 13-weapons*.png) : panneau sombre, lignes 9-slice par arme
    if (hasWeaponKit(this)) {
      this.panel = buildWeaponPanel(this, {
        weapons: t.weapons,
        current: this.battle.weapon,
        onPick: (id) => {
          this.battle.selectWeapon(id);
          this.refreshWeapon();
          this.closePanel();
        },
        onSkip: () => {
          this.closePanel();
          this.battle.skipTurn();
        },
        onClose: () => this.closePanel(),
      });
      return;
    }
    const W = this.scale.width;
    const H = this.scale.height;
    const p = this.add.container(0, 0).setDepth(80);
    const shade = this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.35).setInteractive();
    shade.on('pointerup', () => this.closePanel());
    p.add(shade);
    const n = t.weapons.length + 1;
    const pw = 320;
    const ph = 30 + n * 86;
    p.add(washiPanel(this, W - 320, H - 110 - ph / 2, pw, ph));
    t.weapons.forEach((id, i) => {
      const def = WEAPONS[id];
      const isUlt = def.kind === 'ultimate';
      const tag = def.kind === 'signature' ? 'Signature' : isUlt ? 'HISSATSU' : 'Bento 🍱';
      const b = new Button(this, W - 320, H - 110 - ph + 58 + i * 86, def.nameJp, () => {
        this.battle.selectWeapon(id);
        this.refreshWeapon();
        this.closePanel();
      }, {
        w: pw - 40, h: 72, fontSize: 20, sub: `${def.name} · ${tag}`,
        variant: id === this.battle.weapon ? 'primary' : isUlt ? 'dark' : 'secondary',
      });
      p.add(b);
    });
    p.add(
      new Button(this, W - 320, H - 110 - ph + 58 + t.weapons.length * 86, 'パス', () => {
        this.closePanel();
        this.battle.skipTurn();
      }, { w: pw - 40, h: 60, fontSize: 18, sub: 'Passer mon tour', variant: 'secondary' }),
    );
    this.panel = p;
  }

  private closePanel() {
    this.panel?.destroy();
    this.panel = null;
  }

  /** Bandeau « À toi de jouer » (Pass & Play : on se passe le téléphone). */
  showTurnBanner(cat: Cat, onGo: () => void) {
    this.setControlsVisible(false);
    const W = this.scale.width;
    const H = this.scale.height;
    const o = this.add.container(0, 0).setDepth(90);
    const shade = this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.25).setInteractive();
    const band = this.add.graphics();
    band.fillStyle(PALETTE.ink, 1);
    band.fillRect(0, H / 2 - 92, W, 184);
    band.fillStyle(cat.player.color, 1);
    band.fillRect(0, H / 2 - 84, W, 168);
    const portrait = this.add.image(W / 2 - 330, H / 2 + 80, `cat-${cat.def.id}`).setScale(ASSET_SCALE * 1.8).setOrigin(0.5, 224 / 256);
    // Kit : trait d'encre (turn-banner.png) + « あなたの番 » calligraphié (turn_jp.png)
    if (this.textures.exists('scr-hud-turn-banner')) {
      band.clear();
      band.fillStyle(cat.player.color, 1);
      band.fillRect(0, H / 2 - 84, W, 6);
      band.fillRect(0, H / 2 + 78, W, 6);
      o.add(this.add.image(W / 2, H / 2, 'scr-hud-turn-banner').setDisplaySize(W * 1.15, 200));
    }
    const jp = this.textures.exists('scr-hud-turn_jp')
      ? fitArt(this.add.image(W / 2 + 40, H / 2 - 36, 'scr-hud-turn_jp'), 300)
      : this.add
        .text(W / 2 + 40, H / 2 - 36, 'あなたの番！', { fontFamily: FONT.brush, fontSize: '56px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 8 })
        .setOrigin(0.5);
    const fr = this.add
      .text(W / 2 + 40, H / 2 + 22, `Au tour de ${cat.player.name} (${cat.def.name})`, { fontFamily: FONT.ui, fontSize: '24px', color: CSS.washi, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 5 })
      .setOrigin(0.5);
    const hint = this.add
      .text(W / 2 + 40, H / 2 + 60, 'Touche pour jouer', { fontFamily: FONT.ui, fontSize: '18px', color: CSS.washi, fontStyle: 'bold' })
      .setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });
    o.add([shade, band, portrait, jp, fr, hint]);
    o.setX(-W);
    this.tweens.add({ targets: o, x: 0, duration: 260, ease: 'Cubic.easeOut' });
    this.overlay = o;
    shade.once('pointerup', () => {
      this.tweens.add({
        targets: o, x: W, duration: 200, ease: 'Cubic.easeIn',
        onComplete: () => { o.destroy(); if (this.overlay === o) this.overlay = null; onGo(); },
      });
    });
  }

  /** Jugement de Moshi : gong + rouleau. */
  showJudgment(j: JudgmentDef, onDone: () => void) {
    this.setControlsVisible(false);
    const W = this.scale.width;
    const H = this.scale.height;
    // Kit livré (maquette 14-judgment.png) : rouleau horizontal, gongs, pose de Moshi
    const kit = hasJudgmentKit(this) ? buildJudgment(this, j) : null;
    const o = kit?.container ?? this.add.container(0, 0).setDepth(95);
    const shade = kit?.tapZone ?? this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.55).setInteractive();
    const gong = this.add
      .text(W / 2, 150, 'ゴォーン…', { fontFamily: FONT.title, fontSize: '40px', color: CSS.gold, stroke: CSS.ink, strokeThickness: 8 })
      .setOrigin(0.5);
    const scroll = this.add.container(W / 2, H / 2 + 30);
    const paper = washiPanel(this, 0, 0, 760, 380);
    const rodL = this.add.rectangle(-390, 0, 30, 420, 0x6e3a17).setStrokeStyle(4, PALETTE.ink);
    const rodR = this.add.rectangle(390, 0, 30, 420, 0x6e3a17).setStrokeStyle(4, PALETTE.ink);
    const moshi = fitArt(this.add.image(-230, 20, firstTexture(this, `moshi-judgment-${j.id}`, 'moshi')), 290);
    const [kicker, kickerFr] = bilingualTitle(this, 110, -140, 'モシの裁き', 'Jugement de Moshi', 30, CSS.vermilion);
    // Titre calligraphié livré par l'agent artistique, sinon texte au pinceau
    const title = this.textures.exists(`judg-title-${j.id}`)
      ? fitArt(this.add.image(110, -40, `judg-title-${j.id}`), 330)
      : this.add
        .text(110, -40, `${j.emoji} ${j.nameJp}`, { fontFamily: FONT.brush, fontSize: '62px', color: CSS.ink })
        .setOrigin(0.5);
    const name = this.add
      .text(110, 30, j.name, { fontFamily: FONT.title, fontSize: '28px', color: CSS.ink })
      .setOrigin(0.5);
    const desc = this.add
      .text(110, 100, j.description, { fontFamily: FONT.ui, fontSize: '19px', color: CSS.ink, fontStyle: 'bold', align: 'center', wordWrap: { width: 400 } })
      .setOrigin(0.5);
    scroll.add([paper, rodL, rodR, moshi, kicker, kickerFr, title, name, desc]);
    scroll.setScale(0.05, 1);
    if (kit) {
      gong.destroy();
      scroll.destroy();
    } else {
      o.add([shade, gong, scroll]);
      this.tweens.add({ targets: scroll, scaleX: 1, duration: 500, ease: 'Cubic.easeOut' });
    }
    this.overlay = o;
    this.cameras.main.shake(400, 0.01);
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      this.tweens.add({
        targets: o, alpha: 0, duration: 250,
        onComplete: () => { o.destroy(); if (this.overlay === o) this.overlay = null; onDone(); },
      });
    };
    this.time.delayedCall(3200, close);
    this.time.delayedCall(700, () => shade.once('pointerup', close));
  }

  /** Cut-in plein écran du Hissatsu. */
  cutIn(cat: Cat, weaponId: string, onDone: () => void) {
    playSfx(this, 'hissatsu-cutin');
    const W = this.scale.width;
    const H = this.scale.height;
    const def = WEAPONS[weaponId];
    if (this.textures.exists('scr-hissatsu-slashes') && this.textures.exists('scr-hissatsu-ink')) return this.cutInKit(cat, weaponId, onDone);
    const o = this.add.container(0, 0).setDepth(96);
    const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 1);
    const band = this.add.graphics();
    band.fillStyle(PALETTE.ink, 1);
    band.fillPoints(pts([0, H * 0.22, W, H * 0.08, W, H * 0.78, 0, H * 0.92]), true);
    band.fillStyle(cat.player.color, 1);
    band.fillPoints(pts([0, H * 0.25, W, H * 0.11, W, H * 0.75, 0, H * 0.89]), true);
    band.lineStyle(5, 0xffffff, 0.35);
    for (let i = 0; i < 30; i++) {
      const y = Math.random() * H;
      band.lineBetween(0, y, W, y - 120);
    }
    const art = this.textures.exists(`cat-hissatsu-${cat.def.id}`)
      ? this.add.image(-400, H / 2, `cat-hissatsu-${cat.def.id}`).setScale(0.5)
      : this.add.image(-400, H / 2 + 170, `cat-${cat.def.id}`).setScale(ASSET_SCALE * 4).setOrigin(0.5, 224 / 256);
    const jp = this.add
      .text(W * 0.62, H / 2 - 40, def.nameJp, { fontFamily: hasKanji(def.nameJp) ? FONT.brush : FONT.title, fontSize: '72px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 10 })
      .setOrigin(0.5).setScale(2).setAlpha(0);
    const fr = this.add
      .text(W * 0.62, H / 2 + 40, `必殺技 — ${def.name}`, { fontFamily: FONT.brush, fontSize: '30px', color: CSS.gold, stroke: CSS.ink, strokeThickness: 8 })
      .setOrigin(0.5).setAlpha(0);
    o.add([band, art, jp, fr, flash]);
    this.overlay = o;
    this.tweens.add({ targets: flash, alpha: 0, duration: 200 });
    this.tweens.add({ targets: art, x: W * 0.24, duration: 300, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: jp, scale: 1, alpha: 1, delay: 150, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({ targets: fr, alpha: 1, delay: 300, duration: 200 });
    this.cameras.main.shake(500, 0.008);
    this.time.delayedCall(1300, () => {
      this.tweens.add({
        targets: o, alpha: 0, duration: 180,
        onComplete: () => { o.destroy(); if (this.overlay === o) this.overlay = null; onDone(); },
      });
    });
  }

  /** Cut-in Hissatsu du kit (mockups/16-hissatsu.png). */
  private cutInKit(cat: Cat, weaponId: string, onDone: () => void) {
    const W = this.scale.width;
    const H = this.scale.height;
    const def = WEAPONS[weaponId];
    const o = this.add.container(0, 0).setDepth(96);
    const bg = this.add.graphics();
    bg.fillStyle(PALETTE.ink, 1);
    bg.fillRect(0, 0, W, H);
    bg.fillStyle(PALETTE.vermilion, 1);
    bg.fillPoints(pts([0, H * 0.2, W, H * 0.06, W, H * 0.82, 0, H * 0.9]), true);
    bg.lineStyle(6, 0xff9a4a, 0.6);
    for (let i = 0; i < 34; i++) {
      const y = Math.random() * H;
      bg.lineBetween(W * (0.3 + Math.random() * 0.4), y, W, y - 60 + Math.random() * 40);
    }
    const artKey = this.textures.exists(`cat-hissatsu-${cat.def.id}`) ? `cat-hissatsu-${cat.def.id}` : `cat-art-${cat.def.id}`;
    const art = fitArt(this.add.image(-300, H * 0.58, firstTexture(this, artKey, `cat-${cat.def.id}`)), H * 0.95);
    const slashes = this.add.image(W / 2, H / 2, 'scr-hissatsu-slashes').setDisplaySize(W, H);
    const kanji = this.textures.exists('scr-hissatsu-title_jp')
      ? fitArt(this.add.image(W * 0.15, H * 0.13, 'scr-hissatsu-title_jp'), 280).setAngle(-6).setTint(0xffd6c8)
      : this.add.text(W * 0.15, H * 0.13, '必殺技', { fontFamily: FONT.brush, fontSize: '64px', color: CSS.vermilion, stroke: CSS.washi, strokeThickness: 8 }).setOrigin(0.5);
    const titleKey = `scr-hissatsu-title_${weaponId}`;
    const title = this.textures.exists(titleKey)
      ? fitArt(this.add.image(W * 0.7, H * 0.22, titleKey), 560).setAngle(-6)
      : this.add.text(W * 0.7, H * 0.22, def.nameJp, { fontFamily: FONT.brush, fontSize: '72px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 10 }).setOrigin(0.5).setAngle(-6);
    const ink = fitArt(this.add.image(W * 0.76, H * 0.36, 'scr-hissatsu-ink'), 480).setAngle(-8);
    const fr = this.add
      .text(W * 0.77, H * 0.355, def.name, { fontFamily: FONT.title, fontSize: '34px', color: CSS.gold })
      .setOrigin(0.5).setAngle(-8);
    const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 1);
    o.add([bg, art, slashes, kanji, ink, fr, title, flash]);
    this.overlay = o;
    for (const t of [title, kanji, ink, fr]) {
      const sc = t.scale;
      t.setScale(sc * 2).setAlpha(0);
      this.tweens.add({ targets: t, scale: sc, alpha: 1, delay: 120, duration: 220, ease: 'Back.easeOut' });
    }
    this.tweens.add({ targets: flash, alpha: 0, duration: 200 });
    // L'illustration est coupée net à gauche : elle doit toucher le bord de l'écran
    const ax = art.displayWidth / 2 - 6;
    this.tweens.add({ targets: art, x: ax, duration: 320, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: art, scale: art.scale * 1.04, delay: 320, duration: 1100 });
    this.cameras.main.shake(500, 0.008);
    this.time.delayedCall(1500, () => {
      this.tweens.add({
        targets: o, alpha: 0, duration: 180,
        onComplete: () => { o.destroy(); if (this.overlay === o) this.overlay = null; onDone(); },
      });
    });
  }

  /** Bannière d'éjection (non bloquante). */
  /** Perte d'un Omamori : éjection (ring-out) ou K.O. (PV à 0, `ko`). */
  ringOut(cat: Cat, ko = false) {
    const W = this.scale.width;
    const elim = cat.omamori <= 0;
    if (this.textures.exists('scr-ring-out-burst') && this.textures.exists('scr-ring-out-title_jp')) return this.ringOutKit(cat, elim, ko);
    const o = this.add.container(W / 2, 170).setDepth(85);
    const band = this.add.graphics();
    band.fillStyle(PALETTE.ink, 1);
    band.fillRect(-W / 2, -52, W, 104);
    band.fillStyle(elim ? PALETTE.ink : PALETTE.vermilion, 1);
    band.fillRect(-W / 2, -46, W, 92);
    const jp = this.add
      .text(-40, -6, elim ? '脱落!' : ko ? '撃沈!' : '場外!', { fontFamily: FONT.brush, fontSize: '64px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 8 })
      .setOrigin(1, 0.5);
    const fr = this.add
      .text(-20, -6, elim ? `${cat.player.name} est éliminé !` : `${ko ? 'K.O.' : 'RING OUT'} ! ${cat.player.name} perd un Omamori`, {
        fontFamily: FONT.title, fontSize: '26px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 6,
      })
      .setOrigin(0, 0.5);
    const charm = this.add.image(W / 2 - 80, -4, 'omamori-broken').setScale(1.3);
    o.add([band, jp, fr, charm]);
    o.setScale(1, 0);
    this.tweens.add({ targets: o, scaleY: 1, duration: 180, ease: 'Back.easeOut' });
    this.tweens.add({ targets: charm, angle: 25, yoyo: true, repeat: 3, duration: 80 });
    this.time.delayedCall(1700, () => this.tweens.add({ targets: o, alpha: 0, duration: 250, onComplete: () => o.destroy() }));
  }

  /** Éjection, version kit (mockups/17-ring-out.png en format bandeau, le jeu continue dessous). */
  private ringOutKit(cat: Cat, elim: boolean, ko: boolean) {
    const W = this.scale.width;
    const o = this.add.container(W / 2, 215).setDepth(85);
    const burst = fitArt(this.add.image(-230, 0, 'scr-ring-out-burst'), 230);
    // Réaction animée (remplaçante Kawaii Cam) si livrée, sinon portrait paniqué
    const react = `cat-react-${cat.def.id}-${elim ? 'cry' : 'scream'}`;
    const face = this.textures.exists(react) && this.anims.exists(`${react}:${elim ? 'cry' : 'scream'}`)
      ? fitArt(this.add.sprite(-230, 0, react).play(`${react}:${elim ? 'cry' : 'scream'}`), 190)
      : fitArt(this.add.image(-230, 0, firstTexture(this, `cat-portrait-${cat.def.id}-${elim ? 'ko' : 'panic'}`, `cat-${cat.def.id}`)), 150);
    const title = elim || ko
      ? this.add.text(40, -40, elim ? '脱落!' : '撃沈!', { fontFamily: FONT.brush, fontSize: '96px', color: CSS.gold, stroke: CSS.ink, strokeThickness: 12 }).setOrigin(0.5)
      : fitArt(this.add.image(40, -40, 'scr-ring-out-title_jp'), 300);
    const banner = this.add.image(60, 52, 'scr-ring-out-banner').setScale(0.36).setAngle(-4);
    const label = this.add
      .text(60, 50, elim || ko ? 'K.O. !' : 'RING OUT !', { fontFamily: FONT.title, fontSize: '40px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 6 })
      .setOrigin(0.5).setAngle(-4);
    const sub = this.add
      .text(60, 108, elim ? `${cat.player.name} est éliminé !` : `${cat.player.name} : un Omamori perdu !`, {
        fontFamily: FONT.title, fontSize: '22px', color: CSS.gold, stroke: CSS.ink, strokeThickness: 6,
      })
      .setOrigin(0.5);
    o.add([burst, face, banner, label, title, sub]);
    if (!elim && this.textures.exists('scr-ring-out-omamori_top')) {
      // L'Omamori se brise : les deux moitiés s'écartent
      const top = fitArt(this.add.image(-150, 70, 'scr-ring-out-omamori_top'), 56);
      const bot = fitArt(this.add.image(-150, 84, 'scr-ring-out-omamori_bottom'), 56);
      o.add([top, bot]);
      this.tweens.add({ targets: top, y: 50, x: -170, angle: -25, delay: 350, duration: 400, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: bot, y: 112, x: -132, angle: 20, delay: 350, duration: 400, ease: 'Cubic.easeOut' });
    }
    o.setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: o, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({ targets: burst, angle: 360, duration: 6000 });
    this.tweens.add({ targets: face, angle: { from: -8, to: 8 }, yoyo: true, repeat: 5, duration: 90 });
    this.time.delayedCall(1800, () => this.tweens.add({ targets: o, alpha: 0, scale: 0.9, duration: 250, onComplete: () => o.destroy() }));
  }

  private showPause() {
    if (this.overlay) return;
    const W = this.scale.width;
    const H = this.scale.height;
    // Kit livré (maquettes 19-pause / 19-pause-confirm) : rouleau, Réglages, confirmation de sortie
    if (this.textures.exists('ui-scroll_body') && this.textures.exists('scr-pause-title_jp')) {
      const menu = buildPauseMenu(this, {
        onResume: () => {
          menu.destroy();
          if (this.overlay === menu) this.overlay = null;
          this.battle.scene.resume();
        },
        onQuit: () => {
          this.battle.scene.stop();
          this.scene.start('Menu');
        },
      });
      if (this.anims.exists('moshi-idle-ui:idle')) {
        menu.add(fitArt(this.add.sprite(W / 2 - 440, 470, 'moshi-idle-ui').play('moshi-idle-ui:idle'), 220));
      }
      this.overlay = menu;
      this.battle.scene.pause();
      return;
    }
    const o = this.add.container(0, 0).setDepth(99);
    const shade = this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.7).setInteractive();
    const panel = washiPanel(this, W / 2, H / 2, 460, 380);
    const [a, b] = bilingualTitle(this, W / 2, H / 2 - 130, '一時停止', 'Pause', 46);
    // Moshi patiente à côté du panneau (atlas animé idle_ui)
    if (this.anims.exists('moshi-idle-ui:idle')) {
      const m = fitArt(this.add.sprite(W / 2 - 340, H / 2 + 60, 'moshi-idle-ui').play('moshi-idle-ui:idle'), 240);
      o.add(m);
    }
    const resume = new Button(this, W / 2, H / 2 + 10, '再開', () => {
      o.destroy();
      if (this.overlay === o) this.overlay = null;
      this.battle.scene.resume();
    }, { w: 320, h: 72, sub: 'Reprendre' });
    const quit = new Button(this, W / 2, H / 2 + 110, 'やめる', () => {
      this.battle.scene.stop();
      this.scene.start('Menu');
    }, { w: 320, h: 72, sub: 'Quitter la partie', variant: 'secondary' });
    o.add([shade, panel, a, b, resume, quit]);
    this.overlay = o;
    this.battle.scene.pause();
  }
}

function pts(xy: number[]) {
  const out: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < xy.length; i += 2) out.push(new Phaser.Math.Vector2(xy[i], xy[i + 1]));
  return out;
}
