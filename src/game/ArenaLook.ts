import Phaser from 'phaser';
import type { Terrain } from './Terrain';
import { arenaLook } from '../config/arenaLook';

/** Résolution de l'ombre portée (1/4 : elle est floue de toute façon, et légère à renvoyer au GPU). */
const SHADOW_SCALE = 4;

/**
 * Séparation terrain / décor (réglages : src/config/arenaLook.ts) :
 * - ombre portée douce du terrain sur le décor : silhouette du terrain cuite une fois, floutée
 *   (réduction puis agrandissement lissé, sans ctx.filter), affichée sous le terrain et ses props ;
 *   chaque cratère la creuse aussi (événement 'terrain-carve') ;
 * - liseré d'encre le long des cratères, dessiné dans la texture du terrain sur la terre restante.
 * Purement visuel : le masque de collision n'est pas touché.
 */
export class ArenaLook {
  private shadowTex: Phaser.Textures.CanvasTexture | null = null;
  private shadowImg: Phaser.GameObjects.Image | null = null;
  private dirty = false;
  private readonly look;

  constructor(private scene: Phaser.Scene, arenaId: string, private terrain: Terrain) {
    this.look = arenaLook(arenaId).terrain;
    if (this.look.shadowAlpha > 0) this.bakeShadow();
    scene.events.on('terrain-carve', this.onCarve, this);
    scene.events.on('update', this.flush, this);
    scene.events.once('shutdown', () => {
      scene.events.off('terrain-carve', this.onCarve, this);
      scene.events.off('update', this.flush, this);
      this.shadowImg?.destroy();
      if (this.shadowTex) scene.textures.remove(this.shadowTex);
    });
  }

  private bakeShadow() {
    const { scene, terrain } = this;
    const key = 'terrain-shadow-live';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const w = Math.ceil(terrain.w / SHADOW_SCALE);
    const h = Math.ceil(terrain.h / SHADOW_SCALE);
    const tex = scene.textures.createCanvas(key, w, h);
    if (!tex) return;
    // Silhouette très réduite (1/16), teintée, puis agrandie avec lissage : flou d'environ 16 px monde
    const small = document.createElement('canvas');
    small.width = Math.ceil(terrain.w / 16);
    small.height = Math.ceil(terrain.h / 16);
    const sctx = small.getContext('2d')!;
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(terrain.texture.getSourceImage() as CanvasImageSource, 0, 0, small.width, small.height);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = '#' + this.look.shadowColor.toString(16).padStart(6, '0');
    sctx.fillRect(0, 0, small.width, small.height);
    const ctx = tex.context;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, w, h);
    tex.refresh();
    this.shadowTex = tex;
    const [ox, oy] = this.look.shadowOffset;
    // Sous le terrain (10) et ses props (9), au-dessus de la mer arrière (5)
    this.shadowImg = scene.add.image(ox, oy, key).setOrigin(0, 0).setScale(SHADOW_SCALE).setDepth(8).setAlpha(this.look.shadowAlpha);
  }

  private onCarve(cx: number, cy: number, r: number) {
    // Liseré d'encre sur le bord du cratère (sur la terre restante uniquement)
    const rim = this.look.craterRim;
    if (rim > 0) {
      const ctx = this.terrain.texture.context;
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.strokeStyle = this.look.craterRimColor;
      ctx.lineWidth = rim;
      ctx.beginPath();
      ctx.arc(cx, cy, r + rim / 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // L'ombre perd la même part de terrain (bord adouci)
    if (this.shadowTex) {
      const ctx = this.shadowTex.context;
      const x = cx / SHADOW_SCALE;
      const y = cy / SHADOW_SCALE;
      const rr = r / SHADOW_SCALE;
      const g = ctx.createRadialGradient(x, y, rr * 0.6, x, y, rr + 3);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rr + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.dirty = true;
    }
  }

  /** Une seule remontée GPU par frame, même pour un tunnel de Railgun (dizaines de cratères). */
  private flush() {
    if (this.dirty && this.shadowTex) {
      this.shadowTex.refresh();
      this.dirty = false;
    }
  }
}
