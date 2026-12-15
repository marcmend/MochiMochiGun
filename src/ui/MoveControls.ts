import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import { catById } from '../config/cats';
import { MELEE_KI, meleeOf } from '../config/melee';
import { playSfx } from '../audio/sfx';
import type { BattleScene } from '../scenes/BattleScene';

/**
 * Commandes tactiles du HUD, en deux modes :
 * - VISER (par défaut) : visée au lance-pierre ; un bouton « 移動 · Déplacer » bascule en mode déplacement ;
 * - DÉPLACER : joystick flottant à gauche (il apparaît sous le pouce), gros bouton Saut, bouton
 *   Corps à corps (icône propre au chat) et bouton « 狙う · Viser » pour revenir à la visée.
 *
 * Visuels : textures du kit HUD si l'agent artistique les a livrées dans assets/ui/hud/ (clés `hud-<fichier>`,
 * chargées automatiquement par src/art/assets.ts), sinon placeholders dessinés ici, sous les MÊMES clés :
 *   joystick-base.png, joystick-knob_{normal,pressed}.png,
 *   btn-move_{normal,pressed,disabled}.png, btn-aim_{normal,pressed,disabled}.png,
 *   btn-melee-<catId>_{normal,pressed,disabled}.png, jump_{normal,pressed,disabled}.png.
 * Les images sont affichées à une taille fixe (setDisplaySize) : n'importe quelle résolution convient.
 */

export type HudMode = 'aim' | 'move';
type BtnState = 'normal' | 'pressed' | 'disabled';

/** Rayon de course du bouton du joystick (px du jeu) et zone morte horizontale. */
const JOY_RADIUS = 78;
const JOY_DEAD = 20;
/** Zone du joystick : 40 % gauche de l'écran, sous les cartes joueurs. */
const JOY_ZONE_X = 0.4;
const JOY_ZONE_Y = 0.26;

const INK = CSS.ink;
const WASHI = CSS.washi;
const RED = CSS.vermilion;

// ---------------------------------------------------------------------------
// Placeholders dessinés (canvas 2D), créés seulement si la texture livrée manque
// ---------------------------------------------------------------------------

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  draw(tex.context);
  tex.refresh();
}

/** Disque de bouton « washi + encre » à trois états (256×256 @2x). */
function drawRoundButton(ctx: CanvasRenderingContext2D, state: BtnState, icon: (ctx: CanvasRenderingContext2D) => void, accent: string = RED) {
  const S = 256;
  const c = S / 2;
  const r = 104;
  const dy = state === 'pressed' ? 8 : 0;
  ctx.clearRect(0, 0, S, S);
  if (state !== 'pressed') {
    ctx.fillStyle = 'rgba(27,27,47,0.55)';
    ctx.beginPath();
    ctx.arc(c, c + 10, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = state === 'disabled' ? '#B9B1A6' : state === 'pressed' ? '#E6D5BE' : WASHI;
  ctx.beginPath();
  ctx.arc(c, c + dy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = state === 'disabled' ? '#8C857C' : accent;
  ctx.beginPath();
  ctx.arc(c, c + dy, r - 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(c, c + dy);
  if (state === 'disabled') ctx.globalAlpha = 0.4;
  icon(ctx);
  ctx.restore();
}

function tri(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, dir: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + dir * size, y);
  ctx.lineTo(x - dir * size * 0.6, y - size * 0.9);
  ctx.lineTo(x - dir * size * 0.6, y + size * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function paw(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(x, y + 10 * s, 30 * s, 25 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (const [tx, ty] of [[-32, -18], [-12, -36], [12, -36], [32, -18]]) {
    ctx.beginPath();
    ctx.ellipse(x + tx * s, y + ty * s, 11 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Crée les placeholders manquants pour les chats de la partie. */
export function ensureMoveArt(scene: Phaser.Scene, catIds: string[]) {
  const states: BtnState[] = ['normal', 'pressed', 'disabled'];
  canvasTex(scene, 'hud-joystick-base', 360, 360, (ctx) => {
    const c = 180;
    ctx.fillStyle = 'rgba(245,235,220,0.5)';
    ctx.beginPath();
    ctx.arc(c, c, 168, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.setLineDash([14, 12]);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(27,27,47,0.6)';
    ctx.beginPath();
    ctx.arc(c, c, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    tri(ctx, c - 140, c, 20, -1, RED);
    tri(ctx, c + 140, c, 20, 1, RED);
  });
  for (const st of ['normal', 'pressed'] as const) {
    canvasTex(scene, `hud-joystick-knob_${st}`, 176, 176, (ctx) => {
      const c = 88;
      ctx.fillStyle = 'rgba(27,27,47,0.5)';
      ctx.beginPath();
      ctx.arc(c, c + 6, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st === 'pressed' ? '#B8281F' : RED;
      ctx.beginPath();
      ctx.arc(c, c, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = st === 'pressed' ? CSS.gold : INK;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(c - 18, c - 26, 34, 18, -0.4, 0, Math.PI * 2);
      ctx.fill();
      paw(ctx, c, c + 8, 0.75, WASHI);
    });
  }
  for (const st of states) {
    canvasTex(scene, `hud-btn-move_${st}`, 256, 256, (ctx) => drawRoundButton(ctx, st, (g) => {
      tri(g, -56, 0, 26, -1, RED);
      tri(g, 56, 0, 26, 1, RED);
      paw(g, 0, 4, 0.7, hex(PALETTE.ink));
    }));
    canvasTex(scene, `hud-btn-aim_${st}`, 256, 256, (ctx) => drawRoundButton(ctx, st, (g) => {
      g.strokeStyle = INK;
      g.lineWidth = 10;
      g.beginPath();
      g.arc(0, 0, 52, 0, Math.PI * 2);
      g.stroke();
      for (const [x0, y0, x1, y1] of [[-76, 0, -30, 0], [30, 0, 76, 0], [0, -76, 0, -30], [0, 30, 0, 76]]) {
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      }
      g.fillStyle = RED;
      g.beginPath();
      g.arc(0, 0, 14, 0, Math.PI * 2);
      g.fill();
    }));
    canvasTex(scene, `hud-jump_${st}`, 256, 256, (ctx) => drawRoundButton(ctx, st, (g) => {
      g.fillStyle = RED;
      g.strokeStyle = INK;
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(0, -66);
      g.lineTo(54, -6);
      g.lineTo(22, -6);
      g.lineTo(22, 58);
      g.lineTo(-22, 58);
      g.lineTo(-22, -6);
      g.lineTo(-54, -6);
      g.closePath();
      g.fill();
      g.stroke();
    }));
    for (const id of catIds) {
      const def = catById(id);
      const m = meleeOf(id);
      canvasTex(scene, `hud-btn-melee-${id}_${st}`, 256, 256, (ctx) => drawRoundButton(ctx, st, (g) => {
        paw(g, -8, 2, 1.25, hex(def.fur));
        // Sceau rouge (hanko) avec le kanji du coup
        g.fillStyle = RED;
        g.strokeStyle = INK;
        g.lineWidth = 6;
        g.beginPath();
        g.roundRect(18, 14, 64, 64, 10);
        g.fill();
        g.stroke();
        g.fillStyle = WASHI;
        g.font = `bold 46px ${FONT.brush}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(m.glyph, 50, 48);
      }, m.color));
    }
  }
}

// ---------------------------------------------------------------------------
// Bouton à états
// ---------------------------------------------------------------------------

class StateButton {
  readonly img: Phaser.GameObjects.Image;
  private disabled = false;
  private down = false;

  constructor(
    scene: Phaser.Scene,
    private key: string,
    x: number,
    y: number,
    size: number,
    onDown: () => void,
    onUp: () => void = () => undefined,
  ) {
    this.img = scene.add.image(x, y, `${key}_normal`).setDisplaySize(size, size).setInteractive({ useHandCursor: true });
    this.img.on('pointerdown', () => {
      if (this.disabled) return;
      this.down = true;
      this.tex('pressed');
      playSfx(scene, 'ui-click');
      onDown();
    });
    const release = (fire: boolean) => {
      if (!this.down) return;
      this.down = false;
      this.tex(this.disabled ? 'disabled' : 'normal');
      if (fire) onUp();
    };
    this.img.on('pointerup', () => release(true));
    this.img.on('pointerout', () => release(false));
  }

  private tex(state: BtnState) {
    const k = `${this.key}_${state}`;
    const s = this.img.scene;
    if (s.textures.exists(k) && this.img.texture.key !== k) {
      const w = this.img.displayWidth;
      const h = this.img.displayHeight;
      this.img.setTexture(k).setDisplaySize(w, h);
    }
    // Pas de texture « disabled » livrée : on grise l'image normale
    if (state === 'disabled' && !s.textures.exists(k)) this.img.setTint(0x8c857c);
    else this.img.clearTint();
  }

  setDisabled(d: boolean) {
    if (d === this.disabled) return;
    this.disabled = d;
    this.down = false;
    this.tex(d ? 'disabled' : 'normal');
  }
}

function caption(scene: Phaser.Scene, x: number, y: number, jp: string, fr: string) {
  const t = scene.add
    .text(x, y, `${jp} · ${fr}`, {
      fontFamily: FONT.ui, fontSize: '17px', color: WASHI, fontStyle: 'bold', stroke: INK, strokeThickness: 5, align: 'center',
    })
    .setOrigin(0.5, 0);
  return t;
}

// ---------------------------------------------------------------------------
// Commandes
// ---------------------------------------------------------------------------

export class MoveControls {
  mode: HudMode = 'aim';
  /** Éléments du mode Viser (bouton Déplacer). */
  readonly aimGroup: Phaser.GameObjects.Container;
  /** Éléments du mode Déplacer (joystick, saut, corps à corps, retour à la visée). */
  readonly moveGroup: Phaser.GameObjects.Container;
  readonly moveBtn: StateButton;
  readonly aimBtn: StateButton;
  readonly jumpBtn: StateButton;
  private meleeBtns = new Map<string, StateButton>();
  private meleeLabel: Phaser.GameObjects.Text;
  private meleeSub: Phaser.GameObjects.Text;
  private joyBase: Phaser.GameObjects.Image;
  private joyKnob: Phaser.GameObjects.Image;
  private joyId: number | null = null;
  private joyDir: -1 | 0 | 1 = 0;
  private rest: { x: number; y: number };
  private visible = false;

  constructor(private scene: Phaser.Scene, private battle: BattleScene, private onModeChange: (m: HudMode) => void) {
    const W = scene.scale.width;
    const H = scene.scale.height;
    const catIds = [...new Set(battle.cats.map((c) => c.def.id))];
    ensureMoveArt(scene, catIds);
    // Multi-touch : pouce sur le joystick + saut / coup en même temps (souris + 4 doigts)
    const missing = 5 - scene.input.manager.pointersTotal;
    if (missing > 0) scene.input.addPointer(missing);

    // ---- mode Viser : bouton Déplacer en bas à gauche
    this.aimGroup = scene.add.container(0, 0);
    this.moveBtn = new StateButton(scene, 'hud-btn-move', 112, H - 118, 118, () => undefined, () => this.setMode('move'));
    this.aimGroup.add([this.moveBtn.img, caption(scene, 112, H - 52, '移動', 'Déplacer')]);

    // ---- mode Déplacer
    this.moveGroup = scene.add.container(0, 0);
    this.rest = { x: 205, y: H - 175 };
    this.joyBase = scene.add.image(this.rest.x, this.rest.y, 'hud-joystick-base').setDisplaySize(JOY_RADIUS * 2 + 64, JOY_RADIUS * 2 + 64).setAlpha(0.55);
    this.joyKnob = scene.add.image(this.rest.x, this.rest.y, 'hud-joystick-knob_normal').setDisplaySize(96, 96).setAlpha(0.75);
    const joyHint = scene.add
      .text(this.rest.x, H - 46, '◀ ▶  Glisse le pouce', { fontFamily: FONT.ui, fontSize: '15px', color: WASHI, fontStyle: 'bold', stroke: INK, strokeThickness: 4 })
      .setOrigin(0.5);
    this.jumpBtn = new StateButton(scene, 'hud-jump', W - 138, H - 150, 158, () => this.battle.jump());
    const jumpCap = caption(scene, W - 138, H - 66, '跳ぶ', 'Sauter');
    const mx = W - 335;
    const my = H - 150;
    for (const id of catIds) {
      const b = new StateButton(scene, `hud-btn-melee-${id}`, mx, my, 130, () => this.battle.melee());
      b.img.setVisible(false);
      this.meleeBtns.set(id, b);
    }
    this.meleeLabel = scene.add
      .text(mx, my + 66, '', { fontFamily: FONT.brush, fontSize: '22px', color: WASHI, stroke: INK, strokeThickness: 6 })
      .setOrigin(0.5, 0);
    this.meleeSub = scene.add
      .text(mx, my + 94, '', { fontFamily: FONT.ui, fontSize: '14px', color: WASHI, fontStyle: 'bold', stroke: INK, strokeThickness: 4 })
      .setOrigin(0.5, 0);
    this.aimBtn = new StateButton(scene, 'hud-btn-aim', W - 112, H - 330, 100, () => undefined, () => this.setMode('aim'));
    const aimCap = caption(scene, W - 112, H - 276, '狙う', 'Viser');
    this.moveGroup.add([
      this.joyBase, this.joyKnob, joyHint, this.jumpBtn.img, jumpCap,
      ...[...this.meleeBtns.values()].map((b) => b.img), this.meleeLabel, this.meleeSub, this.aimBtn.img, aimCap,
    ]);

    // ---- joystick flottant (écouteurs au niveau de la scène : plusieurs doigts à la fois)
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.joyDown(p));
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => this.joyMove(p));
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => this.joyUp(p));
    scene.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.joyUp(p));
    this.hide();
  }

  /** Le doigt est-il dans la zone du joystick (mode Déplacer) ? Le combat ignore alors le geste. */
  ownsPointer(p: Phaser.Input.Pointer) {
    if (!this.visible || this.mode !== 'move') return false;
    return p.id === this.joyId || this.inJoyZone(p);
  }

  private inJoyZone(p: Phaser.Input.Pointer) {
    const W = this.scene.scale.width;
    const H = this.scene.scale.height;
    return p.x < W * JOY_ZONE_X && p.y > H * JOY_ZONE_Y;
  }

  private joyDown(p: Phaser.Input.Pointer) {
    if (!this.visible || this.mode !== 'move' || this.joyId !== null || !this.inJoyZone(p)) return;
    if (this.scene.input.hitTestPointer(p).length > 0) return; // sur un bouton
    this.joyId = p.id;
    this.joyBase.setPosition(p.x, p.y).setAlpha(0.95);
    this.joyKnob.setPosition(p.x, p.y).setAlpha(1);
    this.setKnobTex('pressed');
  }

  private joyMove(p: Phaser.Input.Pointer) {
    if (p.id !== this.joyId) return;
    let dx = p.x - this.joyBase.x;
    let dy = p.y - this.joyBase.y;
    const len = Math.hypot(dx, dy);
    if (len > JOY_RADIUS) {
      dx *= JOY_RADIUS / len;
      dy *= JOY_RADIUS / len;
    }
    this.joyKnob.setPosition(this.joyBase.x + dx, this.joyBase.y + dy);
    const dir: -1 | 0 | 1 = Math.abs(dx) < JOY_DEAD ? 0 : dx < 0 ? -1 : 1;
    if (dir !== this.joyDir) {
      this.joyDir = dir;
      this.battle.setWalk(dir);
    }
  }

  private joyUp(p: Phaser.Input.Pointer) {
    if (p.id !== this.joyId) return;
    this.releaseJoy();
  }

  private releaseJoy() {
    const had = this.joyId !== null || this.joyDir !== 0;
    this.joyId = null;
    this.joyBase.setPosition(this.rest.x, this.rest.y).setAlpha(0.55);
    this.joyKnob.setPosition(this.rest.x, this.rest.y).setAlpha(0.75);
    this.setKnobTex('normal');
    if (had) {
      this.joyDir = 0;
      this.battle.setWalk(0);
    }
  }

  private setKnobTex(st: 'normal' | 'pressed') {
    const k = `hud-joystick-knob_${st}`;
    if (this.scene.textures.exists(k)) this.joyKnob.setTexture(k).setDisplaySize(96, 96);
  }

  setMode(m: HudMode) {
    if (m === this.mode) return;
    this.mode = m;
    if (m === 'aim') this.releaseJoy();
    this.apply();
    this.onModeChange(m);
  }

  /** Début de mon tour : commandes visibles, en mode Viser. */
  show() {
    this.visible = true;
    this.mode = 'aim';
    this.releaseJoy();
    const cur = this.battle.current;
    for (const [id, b] of this.meleeBtns) b.img.setVisible(!!cur && cur.def.id === id);
    if (cur) {
      const m = meleeOf(cur.def.id);
      this.meleeLabel.setText(m.nameJp);
      this.meleeSub.setText(`${m.name} · 気${MELEE_KI}`);
    }
    this.apply();
  }

  hide() {
    this.visible = false;
    this.releaseJoy();
    this.apply();
  }

  private apply() {
    this.aimGroup.setVisible(this.visible && this.mode === 'aim');
    this.moveGroup.setVisible(this.visible && this.mode === 'move');
  }

  /** À chaque frame : états des boutons (Ki, englué, coup déjà donné) et teinte de malédiction. */
  update() {
    if (!this.visible || this.mode !== 'move') return;
    const cur = this.battle.current;
    if (!cur) return;
    const b = this.meleeBtns.get(cur.def.id);
    const can = this.battle.canMelee;
    b?.setDisabled(!can);
    this.meleeSub.setText(
      this.battle.meleeUsed ? `${meleeOf(cur.def.id).name} · 使用済み` : `${meleeOf(cur.def.id).name} · 気${MELEE_KI}`,
    );
    this.jumpBtn.setDisabled(cur.stuckTurns > 0 || cur.kiLeft < 12);
    // Malédiction des momies : contrôles inversés, joystick teinté de violet
    if (cur.cursedTurns > 0) this.joyBase.setTint(0xb59cff);
    else this.joyBase.clearTint();
  }
}
