import Phaser from 'phaser';
import type { Terrain } from './Terrain';

/** Décor animé posé au sol pour chaque arène (props_<nom> livrés), sur les points « bento » de spawns.json. */
const GROUND_PROPS: Record<string, string[]> = {
  'shrine-torii': ['stone-lamp', 'koinobori', 'flag'],
  'neo-shibuya': ['vending', 'koinobori', 'neon-cat'],
  'onsen-volcan': ['monkey', 'koinobori', 'steam'],
  'moshi-salon': ['yarn', 'koinobori', 'scratch', 'carton'],
};
/** Météo de l'arène : particules tirées d'un atlas de props. */
const WEATHER: Record<string, { prop: string; speedY: [number, number]; speedX: [number, number]; freq: number; scale: number; rotate: boolean }> = {
  'neo-shibuya': { prop: 'rain', speedY: [900, 1100], speedX: [-60, -20], freq: 35, scale: 0.45, rotate: false },
  'onsen-volcan': { prop: 'snow', speedY: [60, 120], speedX: [-40, 40], freq: 140, scale: 0.4, rotate: true },
};

interface Placed { img: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image; x: number; y: number; falling: boolean; wind: boolean }

/**
 * Habillage de l'arène dans le combat :
 * - props animés (drapeaux et koinobori qui suivent le vent, lanterne de pierre, distributeur…),
 *   derrière le terrain, qui tombent si le sol dessous est creusé ;
 * - météo (pluie à Shibuya, neige à l'onsen) ;
 * - débris propres à l'arène (debris_0N) projetés à chaque cratère (événement 'terrain-carve').
 */
export class ArenaProps {
  private placed: Placed[] = [];
  private debrisKeys: string[] = [];
  private lastDebris = 0;

  constructor(
    private scene: Phaser.Scene,
    private arenaId: string,
    private terrain: Terrain,
    private wind: () => number,
    groundPoints: Array<[number, number]>,
  ) {
    for (let i = 1; i <= 9; i++) {
      const k = `debris-${arenaId}-0${i}`;
      if (scene.textures.exists(k)) this.debrisKeys.push(k);
    }
    this.placeProps(groundPoints);
    this.weather();
    scene.events.on('terrain-carve', this.onCarve, this);
    scene.events.on('update', this.update, this);
    scene.events.once('shutdown', () => {
      scene.events.off('terrain-carve', this.onCarve, this);
      scene.events.off('update', this.update, this);
    });
  }

  private placeProps(points: Array<[number, number]>) {
    const s = this.scene;
    const names = GROUND_PROPS[this.arenaId] ?? ['koinobori', 'flag'];
    names.forEach((name, i) => {
      const key = `prop-${this.arenaId}-${name}`;
      const pt = points[i % Math.max(1, points.length)];
      if (!pt || !s.textures.exists(key)) return;
      // Décalé du point de caisse pour ne pas masquer les bentos ; posé sur le sol trouvé
      const x = pt[0] + (i % 2 ? -70 : 70);
      const gy = this.terrain.groundBelow(x, pt[1] - 160, 400);
      if (gy === null) return;
      const animKey = s.anims.toJSON().anims.map((a) => a.key).find((k) => k.startsWith(`${key}:`));
      const img = animKey ? s.add.sprite(x, gy + 6, key).play({ key: animKey, startFrame: i }) : s.add.image(x, gy + 6, key);
      img.setOrigin(0.5, 1).setScale(0.5).setDepth(9);
      this.placed.push({ img, x, y: gy + 6, falling: false, wind: name === 'flag' || name === 'koinobori' });
    });
  }

  private weather() {
    const w = WEATHER[this.arenaId];
    if (!w) return;
    const key = `prop-${this.arenaId}-${w.prop}`;
    const s = this.scene;
    if (!s.textures.exists(key)) return;
    const frames = s.textures.get(key).getFrameNames();
    const em = s.add.particles(0, -150, key, {
      frame: frames.length ? frames : undefined,
      x: { min: -400, max: 2960 },
      speedY: { min: w.speedY[0], max: w.speedY[1] },
      speedX: { min: w.speedX[0], max: w.speedX[1] },
      lifespan: w.speedY[0] > 500 ? 1500 : 12000,
      scale: { min: w.scale * 0.7, max: w.scale },
      rotate: w.rotate ? { min: 0, max: 360 } : 12,
      alpha: { start: 0.85, end: 0.6 },
      frequency: w.freq,
      quantity: 2,
    });
    em.setDepth(70);
  }

  private onCarve(x: number, y: number, r: number) {
    const now = this.scene.time.now;
    if (!this.debrisKeys.length || now - this.lastDebris < 90) return;
    this.lastDebris = now;
    const s = this.scene;
    const n = Phaser.Math.Clamp(Math.round(r / 9), 4, 9);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const v = 260 + Math.random() * 360;
      const d = s.add.image(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, Phaser.Utils.Array.GetRandom(this.debrisKeys));
      d.setDepth(26).setScale(0.35 + Math.random() * 0.3).setAngle(Math.random() * 360);
      const vx = Math.cos(a) * v;
      const vy = Math.sin(a) * v;
      const t0 = now;
      const spin = (Math.random() - 0.5) * 900;
      const life = 900 + Math.random() * 500;
      s.tweens.addCounter({
        from: 0, to: life, duration: life,
        onUpdate: (tw) => {
          const t = (tw.getValue() ?? 0) / 1000;
          d.setPosition(x + vx * t, y + vy * t + 450 * t * t);
          d.setAngle(d.angle + spin / 60);
          d.setAlpha(1 - Math.max(0, (s.time.now - t0) / life - 0.6) * 2.5);
        },
        onComplete: () => d.destroy(),
      });
    }
  }

  private update(_t: number, dtMs: number) {
    const wind = this.wind();
    for (const p of this.placed) {
      if (!p.img.active) continue;
      // Drapeaux et koinobori flottent du côté où souffle le vent, plus vite s'il est fort
      if (p.wind && p.img instanceof Phaser.GameObjects.Sprite) {
        p.img.setFlipX(wind < 0);
        p.img.anims.timeScale = 0.4 + Math.min(1.6, Math.abs(wind) / 5);
      }
      // Sol creusé dessous : le prop tombe et disparaît
      if (!p.falling && !this.terrain.isSolid(p.x, p.y + 2) && !this.terrain.isSolid(p.x, p.y + 10)) {
        p.falling = true;
        this.scene.tweens.add({
          targets: p.img, y: p.img.y + 500, angle: (Math.random() - 0.5) * 120, alpha: 0,
          duration: 1100, ease: 'Quad.easeIn', onComplete: () => p.img.destroy(),
        });
      }
    }
    void dtMs;
  }
}
