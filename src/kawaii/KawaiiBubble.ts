import type { KawaiiAssets } from './kawaiiAssets';

/** Une image d'animation (frame Phaser) à dessiner dans la bulle : réaction de remplacement du chat. */
export interface SpriteFrame {
  image: CanvasImageSource;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BubbleKind = 'round' | 'jagged' | 'burst';

export interface BubbleView {
  /** Image Kawaii Cam (canvas local ou <video> reçue) ou réaction dessinée du chat. */
  source: CanvasImageSource | SpriteFrame;
  kind: BubbleKind;
  name: string;
  color: string;
  /** Centre et diamètre de la bulle, en pixels CSS. */
  x: number;
  y: number;
  d: number;
  /** Secousse (temps fort). */
  shake: boolean;
}

const RES = 2; // définition interne du canvas (× diamètre CSS), plafonnée

/**
 * Bulle manga Kawaii Cam affichée au-dessus du jeu (overlay DOM, z-index 30 : sous l'overlay
 * « Tourne ton téléphone »). Ne capte aucun toucher. Taille et position animées en CSS.
 */
export class KawaiiBubble {
  readonly el: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private visible = false;
  private shown: Pick<BubbleView, 'x' | 'y' | 'd'> | null = null;
  /** Dernière source affichée (tests). */
  lastSource: 'local' | 'remote' | 'fallback' | '' = '';

  constructor(private assets: () => KawaiiAssets | null) {
    this.el = document.createElement('div');
    this.el.className = 'kc-bubble';
    this.el.id = 'kc-bubble';
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d')!;
    this.el.appendChild(this.canvas);
    document.body.appendChild(this.el);
  }

  get isVisible() {
    return this.visible;
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.el.classList.remove('kc-on', 'kc-shake');
    this.shown = null;
  }

  show(v: BubbleView, sourceTag: 'local' | 'remote' | 'fallback') {
    this.lastSource = sourceTag;
    if (!this.visible) {
      this.visible = true;
      this.el.classList.add('kc-on');
    }
    this.el.classList.toggle('kc-shake', v.shake);
    if (!this.shown || this.shown.x !== v.x || this.shown.y !== v.y || this.shown.d !== v.d) {
      this.shown = { x: v.x, y: v.y, d: v.d };
      const h = v.d * 1.12;
      Object.assign(this.el.style, { left: `${v.x - v.d / 2}px`, top: `${v.y - v.d / 2}px`, width: `${v.d}px`, height: `${h}px` });
    }
    this.draw(v);
  }

  private draw(v: BubbleView) {
    const a = this.assets();
    const D = Math.round(Math.min(720, v.d * RES));
    const H = Math.round(D * 1.12);
    const c = this.canvas;
    if (c.width !== D || c.height !== H) {
      c.width = D;
      c.height = H;
    }
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, D, H);
    const frame = a?.bubbles[v.kind] ?? a?.bubbles.round;
    const fimg = frame ? a?.img.get(frame.file) : undefined;
    const k = D / (frame?.frameSize[0] ?? 768);
    const cx = (frame?.center[0] ?? 384) * k;
    const cy = (frame?.center[1] ?? 384) * k;
    const r = (frame?.maskRadius ?? 249) * k + 2;

    // Visage (ou réaction du chat) dans le disque central
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const src = v.source;
    if (isSprite(src)) {
      // Fond rayonnant + réaction animée du chat
      const bg = a?.img.get(a.backgrounds.rose ?? '') ?? null;
      if (bg) ctx.drawImage(bg, cx - r * 1.4, cy - r * 1.4, r * 2.8, r * 2.8);
      else {
        ctx.fillStyle = '#FF8FB1';
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      const s = (r * 2.1) / Math.max(src.w, src.h);
      ctx.drawImage(src.image, src.x, src.y, src.w, src.h, cx - (src.w * s) / 2, cy - (src.h * s) / 2 + r * 0.06, src.w * s, src.h * s);
    } else {
      const sw = (src as HTMLVideoElement).videoWidth || (src as HTMLCanvasElement).width || 1;
      const sh = (src as HTMLVideoElement).videoHeight || (src as HTMLCanvasElement).height || 1;
      const s = (r * 2) / Math.min(sw, sh);
      ctx.drawImage(src, cx - (sw * s) / 2, cy - (sh * s) / 2, sw * s, sh * s);
    }
    ctx.restore();

    // Cadre de bulle manga
    if (fimg) ctx.drawImage(fimg, 0, 0, D, D);
    else {
      ctx.lineWidth = D * 0.03;
      ctx.strokeStyle = '#1B1B2F';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Plaque du pseudo
    const fs = Math.round(D * 0.075);
    ctx.font = `${fs}px "Dela Gothic One", "M PLUS Rounded 1c", sans-serif`;
    const tw = ctx.measureText(v.name).width;
    const pw = Math.max(D * 0.42, tw + D * 0.16);
    const ph = D * 0.14;
    const px = (D - pw) / 2;
    const py = H - ph - D * 0.01;
    const np = a?.nameplate;
    if (np) {
      const iw = (np.img as HTMLImageElement).naturalWidth;
      const ih = (np.img as HTMLImageElement).naturalHeight;
      const capL = (np.left / ih) * ph;
      const capR = (np.right / ih) * ph;
      ctx.drawImage(np.img, 0, 0, np.left, ih, px, py, capL, ph);
      ctx.drawImage(np.img, np.left, 0, iw - np.left - np.right, ih, px + capL, py, pw - capL - capR, ph);
      ctx.drawImage(np.img, iw - np.right, 0, np.right, ih, px + pw - capR, py, capR, ph);
    } else {
      ctx.fillStyle = '#1B1B2F';
      ctx.fillRect(px, py, pw, ph);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = fs * 0.22;
    ctx.strokeStyle = '#1B1B2F';
    ctx.strokeText(v.name, D / 2, py + ph / 2 + 1);
    ctx.fillStyle = v.color;
    ctx.fillText(v.name, D / 2, py + ph / 2 + 1);
  }
}

function isSprite(s: unknown): s is SpriteFrame {
  return !!s && typeof s === 'object' && 'image' in s && 'w' in s;
}
