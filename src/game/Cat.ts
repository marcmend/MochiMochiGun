import Phaser from 'phaser';
import { hudColorKey } from '../ui/teamColors';
import type { CatDef } from '../config/cats';
import { WEAPONS } from '../config/weapons';
import {
  ASSET_SCALE, GRAVITY, MAX_HP, MAX_STEP_UP, OMAMORI_PER_PLAYER, PALETTE, SAKURA_MAX, WORLD_H,
} from '../config/constants';
import { CAT_FRAME, GUN_META } from '../art/placeholders';
import { CAT_ART, type CatArt } from '../art/artMeta';
import type { Terrain } from './Terrain';
import type { ArenaLook } from '../config/arenaLook';

/** Directions du contour « autocollant » (copies teintées du corps et du gun, décalées). */
const OUTLINE_DIRS = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3 + Math.PI / 6), Math.sin((i * Math.PI) / 3 + Math.PI / 6)] as const);

/** Mort « à la Mario » : durée de la pause figée (s) et vitesse du petit saut (px/s). */
const DEATH_FREEZE = 0.45;
const DEATH_HOP = 620;

export interface PlayerInfo {
  index: number;
  name: string;
  color: number;
  colorCss: string;
}

/** Un chat en jeu. Position (x, y) = point au sol, entre les pattes. */
/** Hauteur de rebord (px) que le chat peut agripper en sautant contre un mur (au moins ~55 % de sa taille). */
const LEDGE_GRAB = 34;
const LEDGE_GRAB_BODY = 0.56;
/** Élan horizontal minimal d'un saut (px/s), aussi vitesse visée par le contrôle en l'air. */
const JUMP_VX_MIN = 190;
/** Accélération du contrôle en l'air (px/s²). */
const AIR_ACCEL = 520;

export class Cat {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  grounded = false;
  /** Projeté par une explosion : rebondit, ne contrôle plus rien. */
  knocked = false;
  /** Redescend du ciel sous son Omamori-parachute. */
  parachute = false;
  facing: 1 | -1 = 1;
  /** Mort « à la Mario » en cours (PV à 0) : petit saut puis chute à travers le décor. */
  dying = false;
  /** Mort terminée (le chat est passé sous l'écran) : la scène lui retire un Omamori. */
  deathDone = false;
  private deathT = 0;

  /** Canon Sumo : le chat voyage dans le boulet (position imposée par Combat, corps masqué). */
  riding = false;
  /** Malédiction des momies : contrôles gauche/droite inversés pendant N tours de ce chat. */
  cursedTurns = 0;

  omamori = OMAMORI_PER_PLAYER;
  sakura = 0;
  stuckTurns = 0;
  eliminated = false;

  kiLeft = 0;
  jumpsLeft = 0;
  walkDir: -1 | 0 | 1 = 0;
  aimAngle = -0.6;

  readonly container: Phaser.GameObjects.Container;
  private body: Phaser.GameObjects.Sprite;
  private gun: Phaser.GameObjects.Image;
  private marker: Phaser.GameObjects.Triangle | Phaser.GameObjects.Image;
  private chute: Phaser.GameObjects.Image;
  private mochi: Phaser.GameObjects.Ellipse;
  /** Lisibilité sur le décor (src/config/arenaLook.ts) : contour clair et ombre au sol. */
  private outlineBody: Phaser.GameObjects.Sprite[] = [];
  private outlineGun: Phaser.GameObjects.Image[] = [];
  private outlineW = 0;
  private groundShadow: Phaser.GameObjects.Ellipse | null = null;
  private groundShadowAlpha = 0;
  private gunId: string;
  private t = Math.random() * 10;
  private spin = 0;
  /** Planche animée livrée par l'agent artistique (sinon : image fixe placeholder). */
  private art: CatArt | undefined;
  private shootT = 0;
  /** Coup au corps à corps en cours (s restantes / durée totale) : animation « melee » + élan vers l'avant. */
  private meleeT = 0;
  private meleeDur = 0;
  /** Animation ponctuelle en cours (tir, provocation…), prioritaire sur l'attente. */
  private emoteAnim: string | null = null;

  constructor(
    scene: Phaser.Scene,
    readonly def: CatDef,
    readonly player: PlayerInfo,
    x: number,
    y: number,
    look?: ArenaLook['cats'],
  ) {
    this.x = x;
    this.y = y;
    this.gunId = def.signature;

    this.art = CAT_ART[def.id];
    if (this.art) {
      this.body = scene.add
        .sprite(0, 0, `cat-atlas-${def.id}`, this.art.animations.idle?.frames[0])
        .setOrigin(this.art.origin[0] / this.art.frameSize[0], this.art.origin[1] / this.art.frameSize[1])
        .setScale(ASSET_SCALE);
      this.body.play(`${def.id}-idle`);
      this.body.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => (this.emoteAnim = null));
    } else {
      this.body = scene.add
        .sprite(0, 0, `cat-${def.id}`)
        .setOrigin(CAT_FRAME.origin[0] / CAT_FRAME.size, CAT_FRAME.origin[1] / CAT_FRAME.size)
        .setScale(ASSET_SCALE);
    }
    this.gun = scene.add.image(0, 0, `gun-${this.gunId}`).setScale(this.gunScale());
    this.applyGunOrigin();
    // Marqueur du joueur actif : patte dans un triangle à sa couleur (kit HUD), sinon triangle simple
    const markerKey = hudColorKey(scene, 'marker', player.index);
    this.marker = markerKey
      ? scene.add.image(0, -def.height - 34, markerKey).setScale(0.45).setVisible(false)
      : scene.add
        .triangle(0, -def.height - 34, 0, 0, 24, 0, 12, 16, player.color)
        .setStrokeStyle(3, PALETTE.ink)
        .setVisible(false);
    this.chute = scene.add.image(0, -def.height - 40, 'omamori').setScale(1.6).setVisible(false);
    this.mochi = scene.add.ellipse(0, -def.height * 0.3, def.height * 1.1, def.height * 0.7, 0xfff5f8, 0.85)
      .setStrokeStyle(4, PALETTE.ink).setVisible(false);

    // Contour « autocollant » : copies du corps et du gun en aplat clair, décalées tout autour,
    // dessinées derrière (même atlas : un seul lot de rendu, pas de filtre ni de framebuffer)
    const under: Phaser.GameObjects.GameObject[] = [];
    if (look && look.groundShadow > 0) {
      this.groundShadowAlpha = look.groundShadow;
      this.groundShadow = scene.add.ellipse(0, 2, def.height * 0.95, def.height * 0.22, PALETTE.ink, look.groundShadow);
      under.push(this.groundShadow);
    }
    if (look && look.outline > 0) {
      this.outlineW = look.outline;
      const fill = <T extends Phaser.GameObjects.Sprite | Phaser.GameObjects.Image>(o: T): T =>
        o.setTint(look.outlineColor).setTintMode(Phaser.TintModes.FILL).setAlpha(look.outlineAlpha) as T;
      for (let i = 0; i < OUTLINE_DIRS.length; i++) {
        this.outlineBody.push(fill(scene.add.sprite(0, 0, this.body.texture.key, this.body.frame.name).setOrigin(this.body.originX, this.body.originY)));
        this.outlineGun.push(fill(scene.add.image(0, 0, this.gun.texture.key).setOrigin(this.gun.originX, this.gun.originY)));
      }
      under.push(...this.outlineGun, ...this.outlineBody);
    }

    this.container = scene.add
      .container(x, y, [this.chute, ...under, this.body, this.gun, this.mochi, this.marker])
      .setDepth(20);
  }

  /** Recopie la pose du corps et du gun sur leur contour. */
  private syncOutline() {
    const b = this.body;
    const g = this.gun;
    const w = this.outlineW;
    OUTLINE_DIRS.forEach(([dx, dy], i) => {
      const ob = this.outlineBody[i];
      if (ob.frame !== b.frame) ob.setFrame(b.frame.name);
      ob.setPosition(b.x + dx * w, b.y + dy * w).setScale(b.scaleX, b.scaleY).setFlip(b.flipX, b.flipY).setVisible(b.visible);
      const og = this.outlineGun[i];
      if (og.texture !== g.texture) og.setTexture(g.texture.key);
      og.setOrigin(g.originX, g.originY).setPosition(g.x + dx * w, g.y + dy * w).setScale(g.scaleX, g.scaleY)
        .setRotation(g.rotation).setFlipY(g.flipY).setVisible(g.visible);
    });
  }

  get height() {
    return this.def.height;
  }

  get alive() {
    return !this.eliminated;
  }

  /** Centre approximatif du corps (pour les distances d'explosion). */
  get cx() {
    return this.x;
  }
  get cy() {
    return this.y - this.def.height * 0.45;
  }

  get hitRadius() {
    return this.def.height * 0.42;
  }

  /** Point de sortie du canon, en coordonnées monde. */
  muzzleWorld(): { x: number; y: number } {
    const meta = GUN_META[this.gunId] ?? { grip: [60, 70], muzzle: [240, 52] };
    const s = this.gunScale();
    const len = (meta.muzzle[0] - meta.grip[0]) * s;
    const ax = this.gun.x;
    const ay = this.gun.y;
    return { x: this.x + ax + Math.cos(this.aimAngle) * len, y: this.y + ay + Math.sin(this.aimAngle) * len };
  }

  setGun(id: string) {
    if (!WEAPONS[id]) return;
    this.gunId = id;
    this.gun.setTexture(`gun-${id}`).setScale(this.gunScale());
    this.applyGunOrigin();
  }

  /** Les guns sont dessinés en 256×128 (ultimes en 512×256, affichés un peu plus gros). */
  private gunScale() {
    const fw = GUN_META[this.gunId]?.frame?.[0] ?? 256;
    const big = WEAPONS[this.gunId]?.kind === 'ultimate' && fw > 256 ? 1.25 : 1;
    return ASSET_SCALE * 0.8 * (256 / fw) * big;
  }

  private applyGunOrigin() {
    const meta = GUN_META[this.gunId] ?? { grip: [60, 70], muzzle: [240, 52] };
    const [fw, fh] = meta.frame ?? [256, 128];
    this.gun.setOrigin(meta.grip[0] / fw, meta.grip[1] / fh);
  }

  /** Recul du tir (animation « shoot »). */
  playShoot() {
    this.shootT = 0.3;
  }

  /**
   * Coup au corps à corps : animation « melee » de la planche si livrée (sinon « shoot ») et petit élan
   * vers l'avant. `duration` en secondes (rejoué tel quel chez les autres joueurs en ligne).
   */
  playMelee(duration: number) {
    this.meleeDur = Math.max(0.1, duration);
    this.meleeT = this.meleeDur;
    this.emoteAnim = null;
  }

  /** Durée de l'animation de corps à corps et instant de l'impact (s), d'après la planche livrée. */
  meleeTiming(): { duration: number; hitAt: number } {
    const a = this.art?.animations.melee;
    if (!a || !a.frames.length || !a.fps) return { duration: 0.34, hitAt: 0.13 };
    const duration = a.frames.length / a.fps;
    const hf = this.art?.meleeHitFrame;
    let idx = typeof hf === 'number' ? hf : typeof hf === 'string' ? a.frames.indexOf(hf) : -1;
    if (idx < 0 || idx >= a.frames.length) idx = Math.floor(a.frames.length / 2);
    return { duration, hitAt: idx / a.fps };
  }

  /** Animation ponctuelle (ex. « taunt » après une éjection), si le chat est libre. */
  emote(name: string) {
    if (!this.art?.animations[name] || this.knocked || !this.grounded || this.parachute) return;
    this.emoteAnim = name;
  }

  setActive(active: boolean) {
    this.marker.setVisible(active);
  }

  setStuck(turns: number) {
    this.stuckTurns = Math.max(this.stuckTurns, turns);
    this.mochi.setVisible(this.stuckTurns > 0);
  }

  consumeStuck() {
    if (this.stuckTurns > 0) this.stuckTurns--;
    this.mochi.setVisible(this.stuckTurns > 0);
  }

  // ---------- Vies (PV) : contrat partagé entre le système de vies et le calcul des dégâts ----------
  /** PV max d'une vie (un Omamori). */
  maxHp = MAX_HP;
  /** PV restants : 0 = mort. */
  hp = MAX_HP;

  /** Retire des PV (jamais sous 0). Renvoie les PV réellement retirés. */
  takeDamage(amount: number): number {
    const d = Math.min(this.hp, Math.max(0, amount));
    this.hp -= d;
    return d;
  }

  /** Multiplicateur de recul : 1 à PV pleins, jusqu'à 3 à 0 PV (moins de vies = plus facile à éjecter). */
  knockMul(): number {
    // Courbe légèrement convexe : on reste solide à mi-vie, on devient très léger dans le rouge.
    const lost = Phaser.Math.Clamp(1 - this.hp / this.maxHp, 0, 1);
    return 1 + 2 * (this.def.lowHpFragility ?? 1) * Math.pow(lost, 1.3);
  }

  get isDead(): boolean {
    return this.hp <= 0;
  }

  /** Remet une vie neuve (PV pleins). */
  resetHp() {
    this.hp = this.maxHp;
  }

  /** PV à 0 : lance la mort « à la Mario » (petite pause, petit saut, chute à travers tout). */
  startDeath() {
    if (this.dying || this.eliminated) return;
    this.dying = true;
    this.deathDone = false;
    this.deathT = 0;
    this.knocked = false;
    this.parachute = false;
    this.grounded = false;
    this.emoteAnim = null;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    this.walkDir = 0;
    this.stuckTurns = 0;
    this.mochi.setVisible(false);
    this.marker.setVisible(false);
    this.container.setRotation(0).setDepth(70); // passe devant le décor
  }

  addSakura(amount: number) {
    this.sakura = Math.min(SAKURA_MAX, this.sakura + amount);
  }

  /** Applique une impulsion de recul (déjà multipliée par knockMul()). Ignorée pendant la mort. */
  knock(ix: number, iy: number) {
    if (this.dying || this.riding) return;
    // Ragdoll : tout mou, il encaisse le recul
    const soft = this.def.knockTaken ?? 1;
    ix *= soft;
    iy *= soft;
    this.vx += ix;
    this.vy += iy;
    this.knocked = true;
    this.grounded = false;
    this.parachute = false;
    this.emoteAnim = null;
    this.spin = Math.sign(ix || 1) * Math.min(18, Math.hypot(ix, iy) / 60);
  }

  startTurn() {
    this.kiLeft = this.def.ki;
    this.jumpsLeft = this.def.doubleJump ? 2 : 1;
    this.walkDir = 0;
  }

  jump() {
    if (this.knocked || this.stuckTurns > 0 || this.parachute || this.dying) return false;
    if (this.jumpsLeft <= 0 || this.kiLeft < 12) return false;
    if (!this.grounded && !this.def.doubleJump) return false;
    this.vy = -this.def.jumpPower * (this.grounded ? 1 : 0.85);
    // Élan horizontal franc (avant : walkSpeed×1,2 ≈ 60 px de portée, trop court pour franchir un obstacle)
    this.vx = this.facing * Math.max(JUMP_VX_MIN, this.def.walkSpeed * 2.1);
    this.grounded = false;
    this.jumpsLeft--;
    this.kiLeft -= 12;
    return true;
  }

  respawnAt(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.resetHp();
    this.dying = false;
    this.deathDone = false;
    this.container.setDepth(20);
    this.knocked = false;
    this.grounded = false;
    this.parachute = true;
    this.stuckTurns = 0;
    this.cursedTurns = 0;
    this.riding = false;
    this.mochi.setVisible(false);
    this.spin = 0;
    this.container.setRotation(0);
  }

  /** Le chat ne bouge plus (utile pour savoir quand le tour peut finir). */
  get settled() {
    if (this.riding) return false;
    return this.eliminated || (!this.dying && this.grounded && !this.knocked && Math.abs(this.vx) < 1);
  }

  update(dt: number, terrain: Terrain, controllable: boolean) {
    this.t += dt;
    if (this.eliminated) return;

    if (this.riding) this.grounded = false;
    else if (this.dying) this.updateDeath(dt);
    else if (this.grounded) this.updateGrounded(dt, terrain, controllable);
    else this.updateAir(dt, terrain);

    this.render();
  }

  private updateGrounded(dt: number, terrain: Terrain, controllable: boolean) {
    const dir = controllable && this.stuckTurns === 0 ? this.walkDir : 0;
    if (dir !== 0) {
      this.facing = dir;
      // La visée suit le sens de marche
      if (Math.sign(Math.cos(this.aimAngle)) !== dir) this.aimAngle = Math.PI - this.aimAngle;
    }
    if (dir !== 0 && this.kiLeft > 0) {
      const dx = dir * this.def.walkSpeed * dt;
      const nx = this.x + dx;
      // mur au niveau du corps ?
      if (!terrain.isSolid(nx + dir * 10, this.y - this.def.height * 0.5)) {
        let ny = this.y;
        if (terrain.isSolid(nx, ny)) {
          let up = 0;
          while (up <= MAX_STEP_UP && terrain.isSolid(nx, ny - up)) up++;
          if (up <= MAX_STEP_UP) ny -= up;
          else ny = NaN;
        }
        if (!Number.isNaN(ny)) {
          this.x = nx;
          this.y = ny;
          this.kiLeft = Math.max(0, this.kiLeft - Math.abs(dx));
        }
      }
    }
    // Toujours au sol ? Sinon descendre la pente, ou tomber.
    if (!terrain.isSolid(this.x, this.y + 1)) {
      let down = 1;
      while (down <= MAX_STEP_UP && !terrain.isSolid(this.x, this.y + down)) down++;
      if (down <= MAX_STEP_UP) this.y += down - 1;
      else this.grounded = false;
    }
    // Enfoncé dans le sol (terrain qui a bougé) : remonter.
    let guard = 0;
    while (terrain.isSolid(this.x, this.y - 1) && guard++ < 20) this.y--;
  }

  private updateAir(dt: number, terrain: Terrain) {
    this.vy += GRAVITY * dt;
    // Plané : oreilles géantes de l'Oriental, ou parachute Omamori
    if (this.parachute && this.vy > 260) this.vy = 260;
    if (this.def.glide && !this.knocked && this.vy > 110) this.vy = 110;
    // Contrôle en l'air : le joueur oriente son saut (pas quand il est projeté)
    if (!this.knocked && !this.parachute && this.walkDir !== 0 && this.stuckTurns === 0) {
      const target = this.walkDir * Math.max(JUMP_VX_MIN, this.def.walkSpeed * 2.1);
      this.vx += Phaser.Math.Clamp(target - this.vx, -AIR_ACCEL * dt, AIR_ACCEL * dt);
      this.facing = this.walkDir;
    }
    // Freinage de l'air quand projeté
    if (this.knocked) {
      this.vx *= Math.pow(0.6, dt);
    }

    const speed = Math.max(Math.abs(this.vx), Math.abs(this.vy));
    const steps = Math.max(1, Math.ceil((speed * dt) / 4));
    const sdt = dt / steps;
    const h = this.def.height;

    for (let i = 0; i < steps; i++) {
      let nx = this.x + this.vx * sdt;
      let ny = this.y + this.vy * sdt;

      // Mur
      if (terrain.isSolid(nx, ny - h * 0.5)) {
        // Rebord : en saut (pas projeté), on s'agrippe et on se hisse si le haut du mur est proche
        let climbed = false;
        if (!this.knocked && !this.parachute) {
          const grab = Math.max(LEDGE_GRAB, h * LEDGE_GRAB_BODY);
          for (let k = 4; k <= grab; k += 2) {
            if (!terrain.isSolid(nx, ny - k) && !terrain.isSolid(nx, ny - k - h * 0.5) && !terrain.isSolid(nx, ny - k - h + 4)) {
              ny -= k;
              this.vy = Math.min(this.vy, -60);
              climbed = true;
              break;
            }
          }
        }
        if (!climbed) {
          this.vx = this.knocked ? -this.vx * 0.35 : 0;
          nx = this.x;
        }
      }
      // Plafond
      if (this.vy < 0 && terrain.isSolid(nx, ny - h)) {
        this.vy = 0;
        ny = this.y;
      }
      // Sol
      if (this.vy >= 0 && terrain.isSolid(nx, ny)) {
        let up = 0;
        while (up <= 18 && terrain.isSolid(nx, ny - up)) up++;
        if (up > 18) {
          // Pieds contre la face d'un mur (le haut du corps est déjà au-dessus) : on s'agrippe au rebord s'il est
          // à portée, sinon on glisse le long du mur au lieu de rester figé en l'air.
          if (!this.knocked && !this.parachute) {
            const grab = Math.max(LEDGE_GRAB, h * LEDGE_GRAB_BODY);
            let k = up;
            while (k <= grab && terrain.isSolid(nx, ny - k)) k++;
            if (k <= grab && !terrain.isSolid(nx, ny - k - h * 0.5) && !terrain.isSolid(nx, ny - k - h + 4)) {
              this.x = nx;
              this.y = ny - k + 1;
              this.land();
              return;
            }
          }
          if (!terrain.isSolid(this.x, ny)) {
            this.vx = this.knocked ? -this.vx * 0.35 : 0;
            this.y = ny;
            continue;
          }
          this.vx = 0;
          this.vy = 0;
          break;
        }
        ny -= up - 1;
        const impact = Math.hypot(this.vx, this.vy);
        if (this.knocked && impact > 380) {
          // rebond
          this.vy = -this.vy * 0.32;
          this.vx *= 0.55;
          this.x = nx;
          this.y = ny - 1;
          continue;
        }
        this.x = nx;
        this.y = ny;
        this.land();
        return;
      }
      this.x = nx;
      this.y = ny;
    }
  }

  /** Mort « à la Mario » : figé 0,45 s, petit saut, puis chute sans aucune collision. */
  private updateDeath(dt: number) {
    this.deathT += dt;
    if (this.deathT < DEATH_FREEZE) return;
    if (this.vy === 0 && this.deathT - dt < DEATH_FREEZE) this.vy = -DEATH_HOP;
    this.vy = Math.min(this.vy + GRAVITY * 1.1 * dt, 1500);
    this.y += this.vy * dt;
    if (this.y > WORLD_H + 260) this.deathDone = true;
  }

  private land() {
    this.grounded = true;
    this.knocked = false;
    this.parachute = false;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    this.jumpsLeft = this.def.doubleJump ? 2 : 1;
  }

  /** Animation à jouer d'après l'état physique du chat. */
  private animState(walking: boolean): string {
    if (this.dying) return this.deathT < DEATH_FREEZE ? 'hit' : 'defeat';
    if (this.parachute) return 'respawn';
    if (this.knocked) return 'knockback';
    if (this.stuckTurns > 0) return 'stuck';
    if (this.meleeT > 0) return this.art?.animations.melee ? 'melee' : 'shoot';
    if (this.shootT > 0) return 'shoot';
    if (!this.grounded) return 'jump-air';
    if (walking) return 'walk';
    if (this.emoteAnim) return this.emoteAnim;
    if (this.marker.visible) return 'aim';
    return 'idle';
  }

  private render() {
    const c = this.container;
    c.setPosition(this.x, this.y);
    this.shootT = Math.max(0, this.shootT - 1 / 60);
    this.meleeT = Math.max(0, this.meleeT - 1 / 60);
    // Élan du corps à corps : le corps (et le gun) avance puis revient
    const lunge = this.meleeT > 0 && !this.knocked && !this.dying
      ? Math.sin((1 - this.meleeT / this.meleeDur) * Math.PI) * 22 * this.facing
      : 0;

    // Rotation pendant la projection (les planches animées ont déjà leur culbute)
    if (this.knocked && !this.art) c.rotation += this.spin * 0.016;
    else c.rotation = Phaser.Math.Linear(c.rotation, 0, 0.3);

    const walking = this.grounded && this.walkDir !== 0 && this.kiLeft > 0;
    const aimLeft = Math.cos(this.aimAngle) < 0;
    if (this.grounded && !this.knocked) this.facing = aimLeft ? -1 : 1;
    this.body.setFlipX(this.facing < 0);

    let anchorX: number;
    let anchorY: number;
    let gunHidden = this.knocked || this.parachute || this.dying || this.riding;
    this.body.setVisible(!this.riding);
    // Maudit par les momies : teinte violette
    if (this.cursedTurns > 0) this.body.setTint(0x9f86ff);
    else this.body.clearTint();
    if (this.art) {
      const state = this.animState(walking);
      const anim = this.art.animations[state]
        ? state
        : this.dying && this.art.animations.knockback ? 'knockback' : 'idle';
      this.body.play(`${this.def.id}-${anim}`, true);
      const frame = String(this.body.frame.name);
      const [ax, ay] = this.art.gunAnchor[frame] ?? [170, 170];
      anchorX = (ax - this.art.origin[0]) * ASSET_SCALE * this.facing;
      anchorY = (ay - this.art.origin[1]) * ASSET_SCALE;
      gunHidden ||= this.art.gunHiddenIn.includes(anim);
    } else {
      // Placeholder : squash and stretch d'attente / de marche
      const breathe = Math.sin(this.t * (walking ? 16 : 3)) * (walking ? 0.05 : 0.025);
      this.body.setScale(ASSET_SCALE * (1 - breathe * 0.5), ASSET_SCALE * (1 + breathe));
      anchorX = (CAT_FRAME.gunAnchor[0] - CAT_FRAME.origin[0]) * ASSET_SCALE * (this.def.height / 80) * this.facing * 0.6;
      anchorY = (CAT_FRAME.gunAnchor[1] - CAT_FRAME.origin[1]) * ASSET_SCALE * (this.def.height / 80);
    }

    // Gun attaché à la patte, orienté par la visée
    this.body.x = lunge;
    this.gun.setPosition(anchorX + lunge, anchorY);
    this.gun.setRotation(this.aimAngle);
    this.gun.setFlipY(aimLeft);
    this.gun.setVisible(!gunHidden);

    // Mort : le placeholder (sans planche) se retourne, façon Mario
    if (this.dying && !this.art) this.body.setFlipY(this.deathT >= DEATH_FREEZE);
    else if (!this.art) this.body.setFlipY(false);

    if (this.outlineW > 0) this.syncOutline();
    if (this.groundShadow) {
      // Ombre au sol seulement posé (en l'air, elle tomberait à côté du sol réel)
      const on = this.grounded && !this.knocked && !this.dying && !this.parachute && this.body.visible;
      const a = this.groundShadow.fillAlpha + ((on ? this.groundShadowAlpha : 0) - this.groundShadow.fillAlpha) * 0.3;
      this.groundShadow.setFillStyle(PALETTE.ink, a).setVisible(a > 0.01).setPosition(lunge, 2);
    }
    this.chute.setVisible(this.parachute && !this.art); // la planche « respawn » a son parachute
    this.chute.setRotation(Math.sin(this.t * 3) * 0.15);
    this.marker.y = -this.def.height - 34 + Math.sin(this.t * 6) * 5;
  }

  destroy() {
    this.container.destroy();
  }
}
