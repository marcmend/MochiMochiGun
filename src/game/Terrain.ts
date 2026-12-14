import Phaser from 'phaser';
import { WORLD_W, WORLD_H } from '../config/constants';
import { ARENA_SPAWNS } from '../art/artMeta';

/**
 * Terrain destructible au pixel.
 * - Rendu : une CanvasTexture peinte (asset terrain.png ou placeholder procédural).
 * - Collision : un masque binaire (1 octet/pixel) dérivé de terrain_mask.png ou de l'alpha.
 * Les explosions creusent le canvas ET le masque, puis la texture est renvoyée au GPU.
 */
export class Terrain {
  readonly w = WORLD_W;
  readonly h = WORLD_H;
  readonly mask: Uint8Array;
  readonly texture: Phaser.Textures.CanvasTexture;
  readonly image: Phaser.GameObjects.Image;
  /** Points d'apparition (spawns.json de l'arène livrée, sinon ceux du terrain procédural). */
  readonly spawns: Array<[number, number]>;
  private ctx: CanvasRenderingContext2D;
  private dirty = false;
  /** Mode en ligne (hôte) : prévenu de chaque cratère pour le rejouer chez les autres joueurs. */
  onCarve: ((x: number, y: number, r: number) => void) | null = null;
  /** Bordure de cratère livrée (arenas/<id>/crater_edge.png, 512×64 répétable), si présente. */
  private craterEdge: CanvasImageSource | null = null;

  constructor(private scene: Phaser.Scene, arenaId: string) {
    const key = 'terrain-live';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const tex = scene.textures.createCanvas(key, this.w, this.h);
    if (!tex) throw new Error('Impossible de créer la texture du terrain');
    this.texture = tex;
    this.ctx = tex.context;
    this.mask = new Uint8Array(this.w * this.h);

    const edgeKey = `crater-edge-${arenaId}`;
    if (scene.textures.exists(edgeKey)) this.craterEdge = scene.textures.get(edgeKey).getSourceImage() as CanvasImageSource;
    const painted = `terrain-${arenaId}`;
    const maskKey = `terrain-mask-${arenaId}`;
    if (scene.textures.exists(painted)) {
      this.ctx.drawImage(scene.textures.get(painted).getSourceImage() as CanvasImageSource, 0, 0, this.w, this.h);
      this.spawns = ARENA_SPAWNS[arenaId] ?? SHRINE_SPAWNS;
    } else {
      paintShrineTorii(this.ctx, this.w, this.h);
      this.spawns = SHRINE_SPAWNS;
    }

    if (scene.textures.exists(maskKey)) {
      const c = document.createElement('canvas');
      c.width = this.w;
      c.height = this.h;
      const mctx = c.getContext('2d', { willReadFrequently: true })!;
      mctx.drawImage(scene.textures.get(maskKey).getSourceImage() as CanvasImageSource, 0, 0, this.w, this.h);
      this.readMask(mctx);
    } else {
      this.readMask(this.ctx);
    }

    tex.refresh();
    this.image = scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(10);
  }

  private readMask(ctx: CanvasRenderingContext2D) {
    const data = ctx.getImageData(0, 0, this.w, this.h).data;
    // Solide = opaque ET clair : accepte un masque blanc sur transparent comme blanc sur noir.
    for (let i = 0, p = 0; i < this.mask.length; i++, p += 4) {
      this.mask[i] = data[p + 3] > 128 && data[p] + data[p + 1] + data[p + 2] > 384 ? 1 : 0;
    }
  }

  isSolid(x: number, y: number): boolean {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    return this.mask[y * this.w + x] === 1;
  }

  /** Teste un disque (approximé par 8 points + centre). */
  hitsCircle(x: number, y: number, r: number): boolean {
    if (this.isSolid(x, y)) return true;
    for (let a = 0; a < 8; a++) {
      const t = (a / 8) * Math.PI * 2;
      if (this.isSolid(x + Math.cos(t) * r, y + Math.sin(t) * r)) return true;
    }
    return false;
  }

  /** Première ligne solide en descendant depuis y. */
  groundBelow(x: number, y: number, maxDist = WORLD_H): number | null {
    for (let yy = Math.max(0, y | 0); yy < Math.min(this.h, y + maxDist); yy++) {
      if (this.isSolid(x, yy)) return yy;
    }
    return null;
  }

  /** Normale approximative de la surface autour d'un point (pour les rebonds). */
  normalAt(x: number, y: number, r = 8): { x: number; y: number } {
    let nx = 0;
    let ny = 0;
    for (let a = 0; a < 16; a++) {
      const t = (a / 16) * Math.PI * 2;
      const dx = Math.cos(t);
      const dy = Math.sin(t);
      if (this.isSolid(x + dx * r, y + dy * r)) {
        nx -= dx;
        ny -= dy;
      }
    }
    const len = Math.hypot(nx, ny) || 1;
    return { x: nx / len, y: ny / len };
  }

  /** Creuse un cratère circulaire. */
  carve(cx: number, cy: number, r: number) {
    this.onCarve?.(cx, cy, r);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    // Bordure brûlée, seulement sur la terre restante
    ctx.globalCompositeOperation = 'source-atop';
    if (this.craterEdge) {
      this.stampCraterEdge(cx, cy, r);
    } else {
      ctx.strokeStyle = 'rgba(40, 22, 18, 0.85)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // Débris et autres effets d'arène (src/game/ArenaProps.ts)
    this.scene.events.emit('terrain-carve', cx, cy, r);

    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) this.mask[y * this.w + x] = 0;
      }
    }
    this.dirty = true;
  }

  /**
   * Pose la bordure livrée tout autour du cratère : des tranches de crater_edge.png, tournées
   * le long du cercle, côté dentelé vers le vide (le contexte est déjà en « source-atop »).
   */
  private stampCraterEdge(cx: number, cy: number, r: number) {
    const img = this.craterEdge!;
    const ctx = this.ctx;
    const band = Math.min(20, Math.max(10, r * 0.35)); // épaisseur à l'écran (px monde)
    const k = band / 64; // échelle source → monde
    const seg = 18; // largeur d'une tranche (px monde)
    const n = Math.max(8, Math.ceil((2 * Math.PI * (r + band / 2)) / seg));
    const srcW = seg / k;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const sx = ((i * srcW) % (512 - srcW)) | 0;
      ctx.save();
      ctx.translate(cx + Math.cos(t) * (r + band), cy + Math.sin(t) * (r + band));
      ctx.rotate(t + Math.PI / 2);
      ctx.drawImage(img, sx, 0, srcW, 64, -seg / 2 - 1, 0, seg + 2, band);
      ctx.restore();
    }
  }

  /** Creuse un tunnel (rayon du Railgun). */
  carveLine(x0: number, y0: number, x1: number, y1: number, r: number) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.ceil(len / (r * 0.8));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.carve(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r);
    }
  }

  /** À appeler une fois par frame : renvoie la texture au GPU seulement si besoin. */
  flush() {
    if (this.dirty) {
      this.texture.refresh();
      this.dirty = false;
    }
  }

  destroy() {
    this.image.destroy();
    this.scene.textures.remove(this.texture);
  }
}

// ---------------------------------------------------------------------------
// Placeholder procédural de l'arène « Sanctuaire Torii »
// ---------------------------------------------------------------------------

interface Island { x0: number; x1: number; top: number; bottom: number; seed: number; amp: number }

const SHRINE_ISLANDS: Island[] = [
  { x0: 230, x1: 640, top: 560, bottom: 860, seed: 1, amp: 26 },
  { x0: 760, x1: 1820, top: 640, bottom: 980, seed: 2, amp: 44 },
  { x0: 1120, x1: 1430, top: 400, bottom: 470, seed: 3, amp: 8 },
  { x0: 1950, x1: 2350, top: 590, bottom: 880, seed: 4, amp: 30 },
];

/** Points d'apparition (sur le sol) — l'équivalent de spawns.json. */
export const SHRINE_SPAWNS: Array<[number, number]> = [
  [380, 520], [2150, 540], [960, 600], [1600, 600], [1270, 380], [1300, 620],
];

function islandTop(is: Island, x: number) {
  const t = (x - is.x0) / (is.x1 - is.x0);
  const edge = Math.sin(Math.PI * t) ** 0.35; // bords arrondis
  const n =
    Math.sin(x * 0.011 + is.seed) * 0.5 +
    Math.sin(x * 0.027 + is.seed * 3) * 0.3 +
    Math.sin(x * 0.005 + is.seed * 7) * 0.6;
  return is.top + n * is.amp + (1 - edge) * 60;
}

function paintShrineTorii(ctx: CanvasRenderingContext2D, _w: number, _h: number) {
  for (const is of SHRINE_ISLANDS) {
    const path = new Path2D();
    path.moveTo(is.x0, islandTop(is, is.x0));
    for (let x = is.x0; x <= is.x1; x += 6) path.lineTo(x, islandTop(is, x));
    // dessous en pointe de rocher flottant
    const mid = (is.x0 + is.x1) / 2;
    path.quadraticCurveTo(is.x1 - 20, is.bottom - 60, mid + 40, is.bottom);
    path.quadraticCurveTo(is.x0 + 20, is.bottom - 40, is.x0, islandTop(is, is.x0));
    path.closePath();

    const grad = ctx.createLinearGradient(0, is.top - 50, 0, is.bottom);
    grad.addColorStop(0, '#8a5a3c');
    grad.addColorStop(0.4, '#6b4230');
    grad.addColorStop(1, '#3d2620');
    ctx.fillStyle = grad;
    ctx.fill(path);

    // strates
    ctx.save();
    ctx.clip(path);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 6;
    for (let y = is.top + 40; y < is.bottom; y += 38) {
      ctx.beginPath();
      for (let x = is.x0; x <= is.x1; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.02 + y) * 8);
      ctx.stroke();
    }
    // pierres
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < (is.x1 - is.x0) / 30; i++) {
      const x = is.x0 + ((i * 97 + is.seed * 31) % (is.x1 - is.x0));
      const y = islandTop(is, x) + 40 + ((i * 53) % 200);
      ctx.beginPath();
      ctx.ellipse(x, y, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // herbe + mousse sakura sur le dessus
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#5f9e4a';
    ctx.lineWidth = 22;
    ctx.beginPath();
    for (let x = is.x0 + 6; x <= is.x1 - 6; x += 6) ctx.lineTo(x, islandTop(is, x) + 8);
    ctx.stroke();
    ctx.strokeStyle = '#7fb069';
    ctx.lineWidth = 10;
    ctx.stroke();
    // contour encre
    ctx.strokeStyle = '#1B1B2F';
    ctx.lineWidth = 5;
    ctx.stroke(path);
  }

  // Torii vermillon sur l'île centrale (destructible, il fait partie du sol)
  drawTorii(ctx, 1270, islandTop(SHRINE_ISLANDS[1], 1270) + 6);
  // Lanternes de pierre
  drawLantern(ctx, 880, islandTop(SHRINE_ISLANDS[1], 880) + 8);
  drawLantern(ctx, 1700, islandTop(SHRINE_ISLANDS[1], 1700) + 8);
  drawLantern(ctx, 520, islandTop(SHRINE_ISLANDS[0], 520) + 8);
}

function drawTorii(ctx: CanvasRenderingContext2D, x: number, groundY: number) {
  const h = 210;
  ctx.save();
  ctx.fillStyle = '#E63A2E';
  ctx.strokeStyle = '#1B1B2F';
  ctx.lineWidth = 5;
  const pillar = (px: number) => {
    ctx.fillRect(px - 12, groundY - h, 24, h);
    ctx.strokeRect(px - 12, groundY - h, 24, h);
    ctx.fillStyle = '#1B1B2F';
    ctx.fillRect(px - 15, groundY - 22, 30, 22);
    ctx.fillStyle = '#E63A2E';
  };
  pillar(x - 90);
  pillar(x + 90);
  // nuki
  ctx.fillRect(x - 125, groundY - h + 50, 250, 18);
  ctx.strokeRect(x - 125, groundY - h + 50, 250, 18);
  // kasagi (linteau courbé)
  ctx.fillStyle = '#1B1B2F';
  ctx.beginPath();
  ctx.moveTo(x - 160, groundY - h - 6);
  ctx.quadraticCurveTo(x, groundY - h + 10, x + 160, groundY - h - 6);
  ctx.lineTo(x + 150, groundY - h + 12);
  ctx.quadraticCurveTo(x, groundY - h + 26, x - 150, groundY - h + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E63A2E';
  ctx.fillRect(x - 135, groundY - h + 12, 270, 16);
  ctx.strokeRect(x - 135, groundY - h + 12, 270, 16);
  // plaque
  ctx.fillStyle = '#1B1B2F';
  ctx.fillRect(x - 18, groundY - h + 26, 36, 26);
  ctx.restore();
}

function drawLantern(ctx: CanvasRenderingContext2D, x: number, groundY: number) {
  ctx.save();
  ctx.fillStyle = '#a7a29a';
  ctx.strokeStyle = '#1B1B2F';
  ctx.lineWidth = 4;
  const r = (x0: number, y0: number, w: number, h: number) => {
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeRect(x0, y0, w, h);
  };
  r(x - 22, groundY - 14, 44, 14);
  r(x - 8, groundY - 60, 16, 46);
  r(x - 20, groundY - 84, 40, 24);
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(x - 10, groundY - 80, 20, 14);
  ctx.fillStyle = '#a7a29a';
  ctx.beginPath();
  ctx.moveTo(x - 30, groundY - 84);
  ctx.lineTo(x, groundY - 104);
  ctx.lineTo(x + 30, groundY - 84);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
