import Phaser from 'phaser';
import { WEAPONS, type WeaponDef } from '../config/weapons';
import { ASSET_SCALE, GRAVITY, OUT_MARGIN, WIND_ACCEL, WORLD_H, WORLD_W } from '../config/constants';
import type { Cat } from './Cat';
import type { Terrain } from './Terrain';
import type { Fx } from './Fx';
import { evalTrickShot, TRICKSHOT, type TrickResult } from '../config/trickshots';
import { meleeOf, type MeleeDef } from '../config/melee';
import { attachFlyLoop, playFireSfx, playImpactSfx, playSfx, setRollLoop, stopFlyLoop } from '../audio/sfx';

/** Recul de base (px/s) avant multiplicateurs. */
const BASE_KNOCK = 270;

export interface CombatEvents {
  /** `damage` = PV réellement retirés (0 pour une bourrasque sans dégât). */
  onHit(attacker: Cat, victim: Cat, damage: number): void;
  /** Canon des Momies : malédiction (vent inversé, contrôles adverses inversés un tour). */
  onCurse?(owner: Cat): void;
}

/** Dégâts en attente d'affichage (cumul des plombs d'une même frame sur un chat). */
interface PendingDamage {
  cat: Cat;
  amount: number;
  mul: number;
  labels: string[];
}

class Projectile {
  private static seq = 0;
  /** Identifiant stable (mode en ligne : suivi du projectile chez les autres joueurs). */
  readonly id = ++Projectile.seq;
  alive = true;
  age = 0;
  bounces: number;
  rolling = false;
  rollTime = 0;
  trailT = 0;
  sprite: Phaser.GameObjects.Image;
  /** Canon Sumo : le tireur voyage dans le boulet. */
  rider: Cat | null = null;

  // ---- Suivi de trajectoire (bonus de difficulté) ----
  readonly x0: number;
  readonly y0: number;
  /** Point le plus haut atteint (y monde minimal). */
  minY: number;
  /** Rebonds effectués sur le décor. */
  bounced = 0;
  /** Vitesse horizontale ajoutée par le vent, et déviation cumulée qui en résulte (px). */
  windV = 0;
  drift = 0;
  /** Vitesse au moment de toucher le sol (armes qui roulent) ; null tant qu'en vol. */
  landV: { vx: number; vy: number; t: number } | null = null;

  constructor(
    scene: Phaser.Scene,
    public x: number,
    public y: number,
    public vx: number,
    public vy: number,
    readonly def: WeaponDef,
    readonly owner: Cat,
  ) {
    this.bounces = def.bounces ?? 0;
    this.x0 = x;
    this.y0 = y;
    this.minY = y;
    this.sprite = scene.add.image(x, y, `proj-${def.id}`).setScale(ASSET_SCALE * projScale(def.id)).setDepth(35);
    attachFlyLoop(scene, this, def.id);
  }

  destroy() {
    stopFlyLoop(this);
    this.alive = false;
    this.sprite.destroy();
  }
}

/** Taille d'affichage d'un projectile (le boulet du Canon Sumo contient le chat : plus gros). Partagé avec le mode en ligne. */
export function projScale(weaponId: string) {
  return WEAPONS[weaponId]?.behavior === 'sumo' ? 1.6 : 1;
}

/** Tirs, projectiles, explosions et reculs. Logique pure côté jeu (portable vers le serveur en ligne). */
export class Combat {
  private projectiles: Projectile[] = [];
  private pending = 0;
  private lockUntil = 0;
  private time = 0;
  private hurtQueue = new Map<Cat, PendingDamage>();

  constructor(
    private scene: Phaser.Scene,
    private terrain: Terrain,
    private cats: () => Cat[],
    private fx: Fx,
    private events: CombatEvents,
  ) {}

  /** Un tir est en cours (projectiles en vol, rafale en attente, effet instantané). */
  get busy() {
    return this.projectiles.length > 0 || this.pending > 0 || this.time < this.lockUntil;
  }

  /** Projectile à suivre avec la caméra. */
  /** Mode en ligne (hôte) : projectiles en vol à afficher chez les autres joueurs [id, arme, x, y, rotation]. */
  netProjectiles(): Array<[number, string, number, number, number]> {
    return this.projectiles.filter((p) => p.alive).map((p) => [p.id, p.def.id, p.x, p.y, p.sprite.rotation]);
  }

  get focus(): { x: number; y: number } | null {
    const p = this.projectiles[this.projectiles.length - 1];
    return p ? { x: p.x, y: p.y } : null;
  }

  fire(cat: Cat, weaponId: string, power: number) {
    const def = WEAPONS[weaponId];
    if (!def) return;
    cat.setGun(weaponId);

    if (def.behavior === 'ray') return this.fireRay(cat, def);
    if (def.behavior === 'cone') return this.fireCone(cat, def);
    if (def.curse) this.events.onCurse?.(cat);

    const shots = def.shots ?? 1;
    const delay = (def.shotDelay ?? 0) * 1000;
    for (let i = 0; i < shots; i++) {
      this.pending++;
      this.scene.time.delayedCall(i * delay, () => {
        this.pending--;
        if (!cat.alive) return;
        const spread = def.fan && shots > 1
          ? (def.spread ?? 0) * ((i / (shots - 1)) * 2 - 1)
          : (def.spread ?? 0) * (shots > 1 ? (Math.random() - 0.5) * 2 : 0);
        const a = cat.aimAngle + spread;
        const m = cat.muzzleWorld();
        cat.playShoot();
        playFireSfx(this.scene, def.id, i, m.x);
        const v = def.speed * Phaser.Math.Clamp(power, 0.08, 1);
        const p = new Projectile(this.scene, m.x, m.y, Math.cos(a) * v, Math.sin(a) * v, def, cat);
        this.projectiles.push(p);
        this.fx.muzzle(m.x, m.y, a, def.color);
        if (def.behavior === 'sumo') {
          // Le chat entre dans le boulet : il voyage avec lui jusqu'à l'impact
          p.rider = cat;
          cat.riding = true;
          this.fx.onomatopoeia(m.x, m.y - 60, 'ドスコイ!', 56, '#F2C14E');
        }
      });
    }
    // Revolver Impérial : après la salve, décret royal qui repousse tous les adversaires
    if (def.pushAll) {
      this.pending++;
      this.scene.time.delayedCall((shots - 1) * delay + 280, () => {
        this.pending--;
        if (cat.alive) this.royalPush(cat, def);
      });
    }
  }

  /**
   * Coup au corps à corps du chat (hôte uniquement : le résultat est diffusé par l'état et les Fx).
   * L'impact tombe sur la frame d'impact de l'animation « melee » (ou ~0,13 s avec l'animation de repli).
   */
  melee(cat: Cat) {
    const d = meleeOf(cat.def.id);
    const dir = cat.facing;
    const { duration, hitAt } = cat.meleeTiming();
    cat.playMelee(duration);
    this.lockUntil = Math.max(this.lockUntil, this.time + duration + 0.1);
    this.pending++;
    this.scene.time.delayedCall(hitAt * 1000, () => {
      this.pending--;
      this.meleeStrike(cat, d, dir, 0, null);
    });
  }

  /** Premier adversaire devant le chat, à portée (petite tolérance verticale). */
  private meleeTarget(cat: Cat, d: MeleeDef, dir: number): Cat | null {
    let best: Cat | null = null;
    let bestD = Infinity;
    for (const c of this.cats()) {
      if (c === cat || !c.alive || c.dying || c.riding) continue;
      const ahead = (c.x - cat.x) * dir;
      const dy = Math.abs(c.cy - cat.cy);
      if (ahead < -12 || ahead > d.reach + c.hitRadius * 0.5 || dy > 40 + c.height * 0.25) continue;
      if (ahead < bestD) {
        bestD = ahead;
        best = c;
      }
    }
    return best;
  }

  private meleeStrike(cat: Cat, d: MeleeDef, dir: number, n: number, locked: Cat | null) {
    if (!cat.alive || cat.dying || cat.riding) return;
    const hits = d.hits ?? 1;
    // Coups enchaînés : on garde la même cible tant qu'elle reste à portée
    let t = locked;
    if (t && (!t.alive || t.dying || Math.abs(t.x - cat.x) > d.reach + 80 || Math.abs(t.cy - cat.cy) > 120)) t = null;
    if (!t && n === 0) t = this.meleeTarget(cat, d, dir);
    if (!t) {
      this.fx.melee(cat.cx + dir * d.reach * 0.6, cat.cy, dir, cat.def.id, false, n);
      playSfx(this.scene, 'impact-plume', { x: cat.cx, volume: 0.45 });
    } else {
      const hx = t.cx - dir * t.hitRadius * 0.4;
      const hy = t.cy;
      // Recul calculé avec les PV d'avant le coup (comme les armes)
      const km = t.knockMul();
      const removed = this.hurt(t, d.damage, null);
      const mag = (BASE_KNOCK * d.knock * km) / t.def.weight;
      if (d.throwBehind) {
        // Câlin-projection : la cible est soulevée et lancée derrière l'attaquante, par-dessus l'épaule
        t.vx = 0;
        t.vy = 0;
        t.x = cat.x + dir * Math.min(Math.abs(t.x - cat.x), 30);
        t.knock(-dir * d.kx * mag, -d.ky * mag);
      } else {
        t.knock(dir * d.kx * mag, -d.ky * mag);
      }
      this.fx.melee(hx, hy, dir, cat.def.id, true, n);
      playSfx(this.scene, d.sfx, { x: hx });
      this.events.onHit(cat, t, removed);
      this.flushDamage();
    }
    if (n + 1 < hits) {
      this.pending++;
      this.scene.time.delayedCall(d.hitGap ?? 120, () => {
        this.pending--;
        this.meleeStrike(cat, d, dir, n + 1, t);
      });
    }
  }

  private royalPush(owner: Cat, d: WeaponDef) {
    this.fx.onomatopoeia(owner.cx, owner.cy - owner.height - 30, '控えおろう!', 58, '#F2C14E');
    this.fx.shake(0.012, 300);
    for (const c of this.cats()) {
      if (!c.alive || c === owner || c.dying) continue;
      const dir = Math.sign(c.x - owner.x) || 1;
      const mag = (BASE_KNOCK * (d.pushAll ?? 1) * c.knockMul()) / c.def.weight;
      this.fx.gust(c.cx - dir * 40, c.cy, dir, 140);
      c.knock(dir * mag, -mag * 0.55);
      this.events.onHit(owner, c, 0);
    }
  }

  /** Canon Sumo : le boulet a fini sa course, le chat en ressort (rebondit, ou tombe s'il est hors du monde). */
  private releaseRider(p: Projectile) {
    const c = p.rider;
    if (!c) return;
    p.rider = null;
    c.riding = false;
    c.x = p.x;
    c.y = p.y + c.height * 0.45;
    c.vx = 0;
    c.vy = 0;
    c.knock(-Math.sign(p.vx || 1) * 90, -260);
  }

  /** Harpon-Câlin : agrippe le chat touché et le tire vers le tireur (atterrit à côté de lui). */
  private harpoon(p: Projectile, c: Cat) {
    const d = p.def;
    const owner = p.owner;
    const trick = this.trickShot(p);
    playImpactSfx(this.scene, d.id, p.x);
    const m = owner.muzzleWorld();
    this.fx.rope(m.x, m.y, c.cx, c.cy);
    this.fx.onomatopoeia(c.cx, c.cy - c.height, 'ギュッ!', 50, '#FF8FB1');
    const removed = this.hurt(c, d.damage * (trick.mul > 1 ? trick.mul : 1), trick.mul > 1 ? trick : null);
    // Vitesse initiale pour retomber à ~50 px du tireur (gravité + freinage de l'air de Cat.updateAir)
    const side = Math.sign(c.x - owner.x) || 1;
    const dx = owner.x + side * 55 - c.x;
    const dy = owner.y - c.y;
    const vy0 = 560;
    const disc = vy0 * vy0 + 2 * GRAVITY * dy;
    const T = disc > 0 ? (vy0 + Math.sqrt(disc)) / GRAVITY : (2 * vy0) / GRAVITY;
    const drag = -Math.log(0.6);
    const vx0 = Phaser.Math.Clamp((dx * drag) / (1 - Math.pow(0.6, T)), -1500, 1500);
    c.vx = 0;
    c.vy = 0;
    c.knock(vx0, -vy0);
    if (removed > 0) this.events.onHit(owner, c, removed);
    else this.events.onHit(owner, c, 0);
    p.destroy();
  }

  update(dt: number, wind: number) {
    this.time += dt;
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.age += dt;
      if (p.rolling) this.updateRolling(p, dt);
      else this.updateFlying(p, dt, wind);
      if (p.rider) {
        if (p.alive) {
          p.rider.x = p.x;
          p.rider.y = p.y + p.rider.height * 0.45;
        } else this.releaseRider(p);
      }
      if (p.alive) {
        p.sprite.setPosition(p.x, p.y);
        if (p.def.behavior === 'sumo') p.sprite.rotation += Math.sign(p.vx || 1) * dt * 9;
        else if (!p.rolling) p.sprite.setRotation(Math.atan2(p.vy, p.vx));
        else p.sprite.rotation += Math.sign(p.vx) * dt * 10;
        p.trailT += dt;
        if (p.trailT > 0.03 && !p.rolling) {
          p.trailT = 0;
          this.fx.trail(p.x, p.y, p.def.color);
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
    this.flushDamage();
  }

  private updateFlying(p: Projectile, dt: number, wind: number) {
    const speed = Math.hypot(p.vx, p.vy);
    const steps = Math.max(1, Math.ceil((speed * dt) / 5));
    const sdt = dt / steps;
    const r = p.def.size * 0.6;
    // Courte portée (Plumeau) : les plumes retombent sans effet
    if (p.def.life && p.age > p.def.life) {
      this.fx.trail(p.x, p.y, p.def.color);
      p.destroy();
      return;
    }
    for (let i = 0; i < steps && p.alive; i++) {
      p.vy += GRAVITY * p.def.gravityScale * sdt;
      const wa = wind * WIND_ACCEL * p.def.windScale * sdt;
      p.vx += wa;
      p.windV += wa;
      p.drift += p.windV * sdt;
      const nx = p.x + p.vx * sdt;
      const ny = p.y + p.vy * sdt;

      // Hors du monde : perdu
      if (nx < -OUT_MARGIN * 3 || nx > WORLD_W + OUT_MARGIN * 3 || ny > WORLD_H + 200) {
        p.destroy();
        return;
      }

      // Contact chat
      const hitCat = this.cats().find(
        (c) => c.alive && !c.dying && !(c === p.owner && (p.age < 0.3 || p.rider === c)) && Math.hypot(c.cx - nx, c.cy - ny) < c.hitRadius + r,
      );
      if (hitCat) {
        p.x = nx;
        p.y = ny;
        if (p.def.behavior === 'harpoon') this.harpoon(p, hitCat);
        else this.impact(p);
        return;
      }

      // Contact terrain
      if (this.terrain.hitsCircle(nx, ny, r)) {
        if (p.def.behavior === 'bounce' && p.bounces > 0) {
          const n = this.terrain.normalAt(nx, ny, r + 4);
          const dot = p.vx * n.x + p.vy * n.y;
          p.vx = (p.vx - 2 * dot * n.x) * 0.72;
          p.vy = (p.vy - 2 * dot * n.y) * 0.72;
          p.bounces--;
          p.bounced++;
          this.fx.onomatopoeia(p.x, p.y - 20, 'カン!', 26, '#FFFFFF');
          playSfx(this.scene, 'bounce', { x: p.x });
          continue; // reste à la position actuelle (hors du sol)
        }
        if (p.def.behavior === 'roll') {
          p.landV = { vx: p.vx, vy: p.vy, t: p.age };
          p.rolling = true;
          setRollLoop(this.scene, p);
          p.vx = Math.sign(p.vx || 1) * Math.max(Math.abs(p.vx) * 0.5, 170);
          p.vy = 0;
          // posé sur la surface
          let up = 0;
          while (up < 40 && this.terrain.isSolid(p.x, p.y - up)) up++;
          p.y -= up;
          return;
        }
        p.x = nx;
        p.y = ny;
        this.impact(p);
        return;
      }
      p.x = nx;
      p.y = ny;
      if (p.y < p.minY) p.minY = p.y;
    }
  }

  /** La Daruma roule le long du sol puis explose. */
  private updateRolling(p: Projectile, dt: number) {
    p.rollTime += dt;
    const r = p.def.size * 0.6;
    const nx = p.x + p.vx * dt;
    let ny = p.y;
    // mur
    if (this.terrain.isSolid(nx + Math.sign(p.vx) * r, ny - r * 1.2) || p.rollTime > 1.8) {
      this.impact(p);
      return;
    }
    // suivre le sol
    let up = 0;
    while (up <= 12 && this.terrain.isSolid(nx, ny + r - up)) up++;
    ny -= up;
    if (!this.terrain.isSolid(nx, ny + r + 1)) {
      // tombe un peu
      p.vy += GRAVITY * dt;
      ny += p.vy * dt;
    } else {
      p.vy = 0;
    }
    p.x = nx;
    p.y = ny;
    const hitCat = this.cats().find((c) => c.alive && Math.hypot(c.cx - p.x, c.cy - p.y) < c.hitRadius + r);
    if (hitCat || p.y > WORLD_H) this.impact(p);
  }

  /** Mesure la trajectoire du projectile à l'impact et en déduit le bonus de difficulté. */
  private trickShot(p: Projectile): TrickResult {
    const v = p.landV ?? { vx: p.vx, vy: p.vy, t: p.age };
    const r = evalTrickShot({
      rise: Math.max(0, p.y0 - p.minY),
      maxRise: (p.def.speed * p.def.speed) / (2 * GRAVITY * Math.max(0.05, p.def.gravityScale)),
      dist: Math.abs(p.x - p.x0),
      time: v.t,
      bounces: p.bounced,
      drift: p.drift,
      vx: v.vx,
      vy: v.vy,
    });
    return r;
  }

  private impact(p: Projectile) {
    const d = p.def;
    const trick = this.trickShot(p);
    playImpactSfx(this.scene, d.id, p.x);
    switch (d.behavior) {
      case 'gust':
        this.gust(p.x, p.y, d, p.owner, Math.sign(p.vx) || 1);
        break;
      case 'sticky':
        this.terrain.carve(p.x, p.y, 26);
        this.fx.stickySplat(p.x, p.y, d.radius);
        this.blast(p.x, p.y, d, p.owner, { stick: true, trick });
        break;
      case 'sonic':
        this.terrain.carve(p.x, p.y, d.radius * 0.6);
        this.fx.explosion(p.x, p.y, d.radius, 0x9ef0c8);
        this.blast(p.x, p.y, d, p.owner, { trick });
        break;
      case 'sumo':
        // Le chat s'écrase avec son boulet : gros cratère, il ne se blesse pas lui-même
        this.terrain.carve(p.x, p.y, d.radius * 0.8);
        this.fx.explosion(p.x, p.y, d.radius, 0x8a97a8);
        this.fx.onomatopoeia(p.x, p.y - d.radius - 20, 'ドスーン!!', 70, '#F2C14E');
        this.blast(p.x, p.y, d, p.owner, { trick, skip: p.owner });
        this.releaseRider(p);
        break;
      case 'harpoon':
        // Harpon planté dans le décor : petite explosion, pas de câlin
        this.terrain.carve(p.x, p.y, d.radius * 0.6);
        this.fx.explosion(p.x, p.y, d.radius, 0xff8fb1);
        this.blast(p.x, p.y, { ...d, damage: d.damage * 0.5 }, p.owner, { trick });
        break;
      default:
        this.terrain.carve(p.x, p.y, d.radius);
        this.fx.explosion(p.x, p.y, d.radius, d.boomColor ?? 0xff9f1c);
        this.blast(p.x, p.y, d, p.owner, { trick });
    }
    p.destroy();
  }

  /** Dégâts (PV) + recul autour d'un point. `trick` : bonus de trajectoire du projectile. */
  private blast(x: number, y: number, d: WeaponDef, owner: Cat, opts: { stick?: boolean; trick?: TrickResult; skip?: Cat } = {}) {
    const reach = Math.max(70, d.radius * 1.7);
    for (const c of this.cats()) {
      if (!c.alive || c === opts.skip) continue;
      const dist = Math.max(0, Math.hypot(c.cx - x, c.cy - y) - c.hitRadius);
      if (dist > reach) continue;
      const fall = Phaser.Math.Clamp(1 - dist / reach, 0, 1);
      const trick = opts.trick && c !== owner && fall >= TRICKSHOT.MIN_FALL && opts.trick.mul > 1 ? opts.trick : null;
      const dmg = d.damage * fall * (trick?.mul ?? 1);
      // Recul calculé avec les PV d'avant le coup (sinon un coup fatal éjecterait à ×3).
      const km = c.knockMul();
      const removed = this.hurt(c, dmg, trick);
      let dx = c.cx - x;
      let dy = c.cy - y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy = dy / len - 0.65;
      const n = Math.hypot(dx, dy) || 1;
      const mag = (BASE_KNOCK * d.knock * (0.35 + 0.65 * fall) * km) / c.def.weight;
      c.knock((dx / n) * mag, (dy / n) * mag);
      if (opts.stick && dist < d.radius) c.setStuck(1);
      if (removed > 0) this.events.onHit(owner, c, removed);
    }
  }

  private gust(x: number, y: number, d: WeaponDef, owner: Cat, shotDir: number) {
    const wind = (this.scene.registry.get('wind') as number) ?? 0;
    const dir = Math.abs(wind) >= 2 ? Math.sign(wind) : shotDir;
    this.fx.gust(x, y, dir, d.radius);
    for (const c of this.cats()) {
      if (!c.alive) continue;
      const dist = Math.hypot(c.cx - x, c.cy - y);
      if (dist > d.radius) continue;
      const fall = 0.45 + 0.55 * (1 - dist / d.radius);
      const mag = (BASE_KNOCK * d.knock * fall * c.knockMul()) / c.def.weight;
      c.knock(dir * mag, -mag * 0.35);
      if (c !== owner) this.events.onHit(owner, c, 0);
    }
  }

  private fireRay(cat: Cat, d: WeaponDef) {
    const m = cat.muzzleWorld();
    const a = cat.aimAngle;
    const ex = m.x + Math.cos(a) * 3200;
    const ey = m.y + Math.sin(a) * 3200;
    this.lockUntil = this.time + 0.9;
    playFireSfx(this.scene, d.id, 0, m.x);
    this.fx.beam(m.x, m.y, ex, ey);
    this.terrain.carveLine(m.x, m.y, ex, ey, 20);
    playImpactSfx(this.scene, d.id, m.x);
    for (const c of this.cats()) {
      if (!c.alive || c === cat) continue;
      // distance du chat au segment
      const t = Phaser.Math.Clamp(((c.cx - m.x) * Math.cos(a) + (c.cy - m.y) * Math.sin(a)), 0, 3200);
      const px = m.x + Math.cos(a) * t;
      const py = m.y + Math.sin(a) * t;
      if (Math.hypot(c.cx - px, c.cy - py) > c.hitRadius + d.radius) continue;
      const mag = (BASE_KNOCK * d.knock * c.knockMul()) / c.def.weight;
      const removed = this.hurt(c, d.damage, null);
      c.knock(Math.cos(a) * mag, Math.sin(a) * mag - mag * 0.4);
      if (removed > 0) this.events.onHit(cat, c, removed);
    }
    this.flushDamage();
  }

  private fireCone(cat: Cat, d: WeaponDef) {
    const a = cat.aimAngle;
    this.lockUntil = this.time + 0.9;
    playFireSfx(this.scene, d.id, 0, cat.cx);
    this.fx.cone(cat.cx, cat.cy, a, d.radius);
    for (const c of this.cats()) {
      if (!c.alive || c === cat) continue;
      const dx = c.cx - cat.cx;
      const dy = c.cy - cat.cy;
      const dist = Math.hypot(dx, dy);
      if (dist > d.radius) continue;
      const diff = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - a));
      if (diff > 0.65) continue;
      const fall = 0.4 + 0.6 * (1 - dist / d.radius);
      const mag = (BASE_KNOCK * d.knock * fall * c.knockMul()) / c.def.weight;
      const removed = this.hurt(c, d.damage * fall, null);
      c.knock(Math.cos(a) * mag, Math.sin(a) * mag - mag * 0.35);
      if (removed > 0) this.events.onHit(cat, c, removed);
    }
    this.flushDamage();
  }

  /** Retire des PV au chat et met le chiffre en file d'affichage. Renvoie les PV réellement retirés. */
  private hurt(c: Cat, amount: number, trick: TrickResult | null): number {
    const removed = c.takeDamage(Math.round(amount * (c.def.damageTaken ?? 1)));
    if (removed <= 0) return 0;
    const q = this.hurtQueue.get(c) ?? { cat: c, amount: 0, mul: 1, labels: [] };
    q.amount += removed;
    if (trick) {
      q.mul = Math.max(q.mul, trick.mul);
      for (const l of trick.labels) if (!q.labels.includes(l)) q.labels.push(l);
    }
    this.hurtQueue.set(c, q);
    return removed;
  }

  /** Affiche un seul chiffre par chat pour tous les dégâts de la frame (rejoué tel quel en ligne via Fx). */
  private flushDamage() {
    if (this.hurtQueue.size === 0) return;
    for (const q of this.hurtQueue.values()) {
      const c = q.cat;
      this.fx.damage(c.cx, c.cy - c.height * 0.75, q.amount, `cat-${c.player.index}`, q.labels, q.mul);
      if (q.labels.length && import.meta.env.DEV) {
        console.info(`[trick] ${c.def.id} -${q.amount} PV ×${q.mul.toFixed(2)} ${q.labels.join(' | ')}`);
      }
    }
    this.hurtQueue.clear();
  }

  clear() {
    for (const p of this.projectiles) {
      p.destroy();
      this.releaseRider(p);
    }
    this.projectiles = [];
    this.hurtQueue.clear();
  }
}
