import type { FaceGeom, Pt } from './FaceTracker';
import type { KawaiiAssets } from './kawaiiAssets';

/**
 * Rendu Kawaii Cam d'une image caméra : visage DÉTOURÉ (rien d'autre que l'ovale du visage),
 * recadré sur le visage à chaque image, posé sur un fond rayonnant manga, contour blanc façon
 * autocollant, peau lissée / éclaircie, accessoires kawaii accrochés aux repères du visage.
 * Le résultat (carré, fond opaque) est ce qui est envoyé aux autres joueurs : le décor réel
 * autour du visage ne quitte jamais le téléphone.
 */

export type PresetId = 'kawaii' | 'shriek' | 'cry' | 'laugh' | 'bloom' | 'natural';

const BG_FOR: Record<PresetId, string> = {
  kawaii: 'rose', shriek: 'rouge', cry: 'bleu', laugh: 'or', bloom: 'rose', natural: 'rose',
};

/** Part de la largeur de l'image occupée par la largeur du visage. */
const FACE_SCALE = 0.42;
/** Position verticale (0..1) du milieu front-menton dans l'image. */
const FACE_Y = 0.62;

export class KawaiiFilter {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private soft: HTMLCanvasElement;
  private softCtx: CanvasRenderingContext2D;
  private hasFilter: boolean;
  private tintCache = new Map<string, HTMLCanvasElement>();
  private t0 = performance.now();
  preset: PresetId = 'kawaii';
  /** Couleur des accessoires teintables (oreilles, pattes) : celle du chat du joueur. */
  tint = '#F4B26B';

  constructor(private assets: KawaiiAssets, readonly size = 240) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d')!;
    this.soft = document.createElement('canvas');
    this.soft.width = this.soft.height = Math.round(size / 4);
    this.softCtx = this.soft.getContext('2d')!;
    this.ctx.filter = 'blur(1px)';
    this.hasFilter = this.ctx.filter === 'blur(1px)';
    this.ctx.filter = 'none';
  }

  render(video: HTMLVideoElement, face: FaceGeom) {
    const { ctx, size: S } = this;
    const now = performance.now();
    const vw = video.videoWidth || 640;
    // Recadrage : échelle et translation qui placent le visage au centre de l'image
    const k = (FACE_SCALE * S) / Math.max(20, face.width);
    const c = midPt(face.pts.forehead_top, face.pts.chin);
    const ox = S / 2 - c[0] * k;
    const oy = S * FACE_Y - c[1] * k;
    const T = (p: Pt): Pt => [p[0] * k + ox, p[1] * k + oy];

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.drawBackground(now);

    // Contour du visage (front un peu rehaussé pour garder tout le front)
    const oval = this.facePath(face, T);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1B1B2F';
    ctx.lineWidth = Math.max(10, S * 0.06);
    ctx.stroke(oval);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(7, S * 0.04);
    ctx.stroke(oval);

    // Visage détouré : uniquement l'intérieur de l'ovale
    ctx.save();
    ctx.clip(oval);
    const drawVideo = (c2: CanvasRenderingContext2D) => {
      // Image caméra en miroir (selfie) : x' = vw - x
      c2.translate(ox + vw * k, oy);
      c2.scale(-k, k);
      c2.drawImage(video, 0, 0);
    };
    ctx.save();
    if (this.hasFilter) ctx.filter = 'brightness(1.1) saturate(1.3) contrast(1.04)';
    drawVideo(ctx);
    ctx.restore();
    // Lissage de la peau : copie floue (réduite puis agrandie) mêlée par-dessus
    const sc = this.softCtx;
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, this.soft.width, this.soft.height);
    sc.save();
    sc.scale(this.soft.width / S, this.soft.height / S);
    drawVideo(sc);
    sc.restore();
    ctx.globalAlpha = 0.42;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.soft, 0, 0, S, S);
    // Éclaircissement rosé
    ctx.globalAlpha = 0.16;
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = '#FFC4D6';
    ctx.fillRect(0, 0, S, S);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // Accessoires
    const scale = face.width * k;
    const recipe = this.assets.recipes[this.preset] ?? [];
    for (let id of recipe) {
      // Joues : plus rouges quand le joueur crie (bouche ouverte)
      if (/^blush-(left|right)_\d$/.test(id) && face.mouth > 0.45) id = id.replace(/_\d$/, '_3');
      this.drawOverlay(id, face, T, scale, now);
    }
  }

  private drawBackground(now: number) {
    const { ctx, size: S } = this;
    const name = this.assets.backgrounds[BG_FOR[this.preset]] ?? Object.values(this.assets.backgrounds)[0];
    const img = name ? this.assets.img.get(name) : undefined;
    if (!img) {
      ctx.fillStyle = '#FF8FB1';
      ctx.fillRect(0, 0, S, S);
      return;
    }
    // Fond rayonnant qui tourne lentement
    ctx.save();
    ctx.translate(S / 2, S / 2);
    ctx.rotate(((now - this.t0) / 1000) * 0.25);
    const d = S * 1.45;
    ctx.drawImage(img, -d / 2, -d / 2, d, d);
    ctx.restore();
  }

  private facePath(face: FaceGeom, T: (p: Pt) => Pt): Path2D {
    // Le haut du contour MediaPipe s'arrête à la naissance des cheveux : on le remonte un peu
    const c = midPt(face.pts.forehead_top, face.pts.chin);
    const pts = face.oval.map((p) => {
      const dy = p[1] - c[1];
      const lift = dy < 0 ? 1.06 : 1.01;
      return T([c[0] + (p[0] - c[0]) * 1.02, c[1] + dy * lift]);
    });
    const path = new Path2D();
    const n = pts.length;
    if (n < 3) return path;
    // Courbe lissée passant par les milieux des segments
    const m0 = midPt(pts[n - 1], pts[0]);
    path.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const m = midPt(p, pts[(i + 1) % n]);
      path.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    path.closePath();
    return path;
  }

  private drawOverlay(id: string, face: FaceGeom, T: (p: Pt) => Pt, faceW: number, now: number) {
    const o = this.assets.overlays[id];
    if (!o) return;
    const anim = this.assets.anim.get(id);
    let src: CanvasImageSource | undefined;
    let rect: [number, number, number, number] = [0, 0, 512, 512];
    if (anim) {
      const i = Math.floor((now / 1000) * anim.fps) % anim.rects.length;
      src = anim.image;
      rect = anim.rects[i];
    } else {
      const img = this.assets.img.get(o.file);
      if (!img) return;
      src = o.tintable ? this.tinted(o.file, img) : img;
      rect = [0, 0, img.naturalWidth, img.naturalHeight];
    }
    let q = face.pts[o.landmark];
    // Visage détouré sans les cheveux : ce qui s'accroche en haut de la tête descend se poser sur l'ovale
    const drop = o.landmark === 'forehead_top' ? 0.15 : o.landmark === 'head_top' ? 0.3 : 0;
    if (drop) {
      const c = face.pts.chin;
      const f = face.pts.forehead_top;
      q = [q[0] + (c[0] - f[0]) * drop, q[1] + (c[1] - f[1]) * drop];
    }
    const p = T(q);
    const w = o.widthRatio * faceW;
    const s = w / rect[2];
    const { ctx } = this;
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(face.roll);
    ctx.drawImage(src, rect[0], rect[1], rect[2], rect[3], -o.anchor[0] * s, -o.anchor[1] * s, rect[2] * s, rect[3] * s);
    ctx.restore();
  }

  /** Accessoire gris clair teinté à la couleur du chat (multiplication, transparence conservée). */
  private tinted(file: string, img: HTMLImageElement): HTMLCanvasElement {
    const key = `${file}|${this.tint}`;
    const hit = this.tintCache.get(key);
    if (hit) return hit;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext('2d')!;
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = this.tint;
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(img, 0, 0);
    this.tintCache.set(key, c);
    return c;
  }
}

function midPt(a: Pt, b: Pt): Pt {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}
