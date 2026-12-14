import Phaser from 'phaser';
import { GRAVITY, WIND_ACCEL } from '../config/constants';
import type { WeaponDef } from '../config/weapons';
import type { Cat } from '../game/Cat';
import type { Terrain } from '../game/Terrain';

/** Ce qu'il faut savoir pour dessiner la visée d'une image. */
export interface AimState {
  /** Chat qui vise (null : rien à afficher). */
  cat: Cat | null;
  /** Puissance 0..1 pendant la visée, null quand le doigt n'est pas posé. */
  power: number | null;
  minPower: number;
  weapon: WeaponDef;
  wind: number;
  terrain: Terrain;
  zoom: number;
}

const DOTS = 30;

/**
 * Rendu de la visée au lance-pierre avec le kit HUD livré (maquette 12-hud.png) :
 * poignée (aim-handle) au bout de l'élastique (elastic, répété), flèche de tir (aim-arrow),
 * arc de puissance (power-track / power-fill, rempli du haut vers le bas), angle (angle.png)
 * et points de trajectoire (trajectory-dot). Objets en coordonnées monde, taille constante
 * à l'écran (divisée par le zoom). `draw` renvoie false si le kit n'est pas livré : la scène
 * garde alors son dessin vectoriel.
 */
export class AimVisuals {
  readonly ok: boolean;
  private root?: Phaser.GameObjects.Container;
  private handle?: Phaser.GameObjects.Image;
  private elastic?: Phaser.GameObjects.TileSprite;
  private arrow?: Phaser.GameObjects.Image;
  private track?: Phaser.GameObjects.Image;
  private fill?: Phaser.GameObjects.Image;
  private angleBg?: Phaser.GameObjects.Image;
  private angleText?: Phaser.GameObjects.Text;
  private dots: Phaser.GameObjects.Image[] = [];

  constructor(private scene: Phaser.Scene) {
    const t = scene.textures;
    this.ok = ['hud-aim-handle', 'hud-aim-arrow', 'hud-trajectory-dot', 'hud-elastic', 'hud-power-track', 'hud-power-fill'].every((k) => t.exists(k));
    if (!this.ok) return;
    const s = scene;
    this.root = s.add.container(0, 0).setDepth(60);
    this.elastic = s.add.tileSprite(0, 0, 128, 20, 'hud-elastic').setOrigin(0, 0.5);
    this.track = s.add.image(0, 0, 'hud-power-track').setOrigin(0.5);
    this.fill = s.add.image(0, 0, 'hud-power-fill').setOrigin(0.5);
    this.arrow = s.add.image(0, 0, 'hud-aim-arrow').setOrigin(0.1, 0.5);
    this.handle = s.add.image(0, 0, 'hud-aim-handle');
    this.angleBg = t.exists('scr-hud-angle') ? s.add.image(0, 0, 'scr-hud-angle') : undefined;
    this.angleText = s.add.text(0, 0, '', { fontFamily: '"Dela Gothic One", sans-serif', fontSize: '30px', color: '#F5EBDC' }).setOrigin(0.5);
    for (let i = 0; i < DOTS; i++) this.dots.push(s.add.image(0, 0, 'hud-trajectory-dot'));
    this.root.add([...this.dots, this.elastic, this.track, this.fill, this.arrow, this.handle]);
    if (this.angleBg) this.root.add(this.angleBg);
    this.root.add(this.angleText);
    this.root.setVisible(false);
  }

  destroy() {
    this.root?.destroy();
  }

  draw(st: AimState): boolean {
    if (!this.ok || !this.root) return false;
    const { cat } = st;
    if (!cat) {
      this.root.setVisible(false);
      return true;
    }
    this.root.setVisible(true);
    const z = 1 / st.zoom; // monde → taille constante à l'écran
    const k = 0.5 * z; // assets @2x
    const a = cat.aimAngle;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const t = this.scene.time.now / 1000;

    if (st.power === null) {
      // Au repos : la poignée posée sur le chat invite à tirer, la flèche montre la direction
      this.handle!.setPosition(cat.cx, cat.cy).setScale(k * (0.72 + Math.sin(t * 4) * 0.05)).setAlpha(0.7);
      this.arrow!.setPosition(cat.cx + ca * 70 * z, cat.cy + sa * 70 * z).setRotation(a).setScale(k * 0.8).setAlpha(0.85);
      for (const o of [this.elastic!, this.track!, this.fill!, this.angleText!, this.angleBg]) o?.setVisible(false);
      this.handle!.setVisible(true);
      this.arrow!.setVisible(true);
      this.dots.forEach((d) => d.setVisible(false));
      return true;
    }

    const p = st.power;
    for (const o of [this.elastic!, this.track!, this.fill!, this.angleText!, this.angleBg, this.handle!, this.arrow!]) o?.setVisible(true);
    // Élastique tendu du chat jusqu'au doigt (à l'opposé du tir)
    const pull = (40 + 110 * p) * z;
    const hx = cat.cx - ca * pull;
    const hy = cat.cy - sa * pull;
    this.handle!.setPosition(hx, hy).setScale(k * 0.8).setAlpha(1);
    this.elastic!.setPosition(cat.cx, cat.cy).setRotation(a + Math.PI).setScale(k);
    this.elastic!.width = pull / k;
    // Flèche : s'allonge avec la puissance
    this.arrow!.setPosition(cat.cx + ca * 60 * z, cat.cy + sa * 60 * z).setRotation(a).setScale(k * (0.75 + p * 0.6), k).setAlpha(1);
    // Arc de puissance du côté du tir, rempli du haut (vert) vers le bas (rouge), 18 crans
    const side = ca >= 0 ? 1 : -1;
    const ax = cat.cx + side * 96 * z;
    const ay = cat.cy - 34 * z;
    this.track!.setPosition(ax, ay).setScale(k * 0.62).setFlipX(side < 0);
    const steps = Math.round(p * 18) / 18;
    this.fill!.setPosition(ax, ay).setScale(k * 0.62).setFlipX(side < 0);
    this.fill!.setCrop(0, 0, this.fill!.width, this.fill!.height * steps);
    // Angle d'élévation, dans son étiquette
    const deg = Math.round((Math.atan2(-sa, Math.abs(ca)) * 180) / Math.PI);
    const lx = ax + side * 62 * z;
    const ly = ay + 10 * z;
    this.angleBg?.setPosition(lx, ly).setScale(k * 0.75);
    this.angleText!.setPosition(lx, ly).setScale(z * 0.75).setText(`${deg}°`);

    // Trajectoire (début seulement ; plus longue pour les chats à l'œil de sniper)
    const dots = this.dots;
    dots.forEach((d) => d.setVisible(false));
    if (p < st.minPower) return true;
    const def = st.weapon;
    let n = 0;
    const put = (x: number, y: number, fade: number) => {
      if (n >= DOTS) return;
      dots[n++].setVisible(true).setPosition(x, y).setScale(k * (0.8 + 0.6 * fade)).setAlpha(0.95 * fade);
    };
    if (def.behavior === 'ray') {
      for (let d = 70; d < 1400 && n < DOTS; d += 48) put(cat.cx + ca * d, cat.cy + sa * d, 1 - d / 1600);
      return true;
    }
    if (def.behavior === 'cone') {
      for (let i = 0; i <= 8; i++) {
        const b = a - 0.65 + (1.3 * i) / 8;
        put(cat.cx + Math.cos(b) * def.radius, cat.cy + Math.sin(b) * def.radius, 0.9);
      }
      return true;
    }
    const m = cat.muzzleWorld();
    const v = def.speed * p;
    let x = m.x;
    let y = m.y;
    let vx = ca * v;
    let vy = sa * v;
    const step = 1 / 60;
    const total = Math.round(110 * cat.def.aimPreview);
    for (let i = 0; i < total; i++) {
      vy += GRAVITY * def.gravityScale * step;
      vx += st.wind * WIND_ACCEL * def.windScale * step;
      x += vx * step;
      y += vy * step;
      if (st.terrain.isSolid(x, y)) break;
      if (i % 4 === 0) put(x, y, 1 - i / total);
    }
    return true;
  }
}
