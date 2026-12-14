/**
 * Accessoires et habillage de la Kawaii Cam (livrables assets/kawaii-cam/, servis dans
 * public/assets/kawaii-cam/). Chargés en <img> (le rendu se fait dans des canvas 2D hors Phaser).
 * overlays.json : repère du visage, point d'ancrage et largeur relative de chaque accessoire.
 * presets.json : recettes (listes d'accessoires) et repères de l'image de référence.
 * frames.json : bulles (centre et rayon de la zone du visage) et fonds rayonnants.
 */

export type LandmarkName =
  | 'head_top' | 'forehead_top' | 'between_eyes' | 'left_eye' | 'right_eye'
  | 'nose_tip' | 'mouth_center' | 'left_cheek' | 'right_cheek' | 'chin';

export interface OverlayDef {
  file: string;
  landmark: LandmarkName;
  anchor: [number, number];
  widthRatio: number;
  tintable?: boolean;
  animation?: { file: string; json: string; fps: number; loop: boolean; frames: string[] };
}

export interface BubbleFrameDef {
  file: string;
  frameSize: [number, number];
  center: [number, number];
  maskRadius: number;
}

export interface KawaiiAssets {
  overlays: Record<string, OverlayDef>;
  recipes: Record<string, string[]>;
  reference: { landmarks: Record<LandmarkName, [number, number]>; faceWidth: number } | null;
  bubbles: Record<string, BubbleFrameDef>;
  backgrounds: Record<string, string>;
  /** Images par nom de fichier. */
  img: Map<string, HTMLImageElement>;
  /** Frames des accessoires animés : id → rectangles dans l'image d'animation. */
  anim: Map<string, { image: HTMLImageElement; rects: [number, number, number, number][]; fps: number }>;
  nameplate: { img: HTMLImageElement; left: number; right: number; top: number; bottom: number } | null;
}

const BASE = 'assets/kawaii-cam/';

function url(file: string) {
  return new URL(BASE + file, document.baseURI).href;
}

function loadImage(file: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url(file);
  });
}

async function json<T>(file: string): Promise<T | null> {
  try {
    const r = await fetch(url(file));
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

let loading: Promise<KawaiiAssets> | null = null;

export function loadKawaiiAssets(): Promise<KawaiiAssets> {
  loading ??= (async () => {
    const [overlays, presets, frames, plate] = await Promise.all([
      json<Record<string, OverlayDef>>('overlays.json'),
      json<{ recipes: Record<string, string[]>; reference?: { landmarks: Record<LandmarkName, [number, number]>; faceWidth: number } }>('presets.json'),
      json<Record<string, unknown>>('frames.json'),
      json<{ left: number; right: number; top: number; bottom: number }>('nameplate.json'),
    ]);
    const a: KawaiiAssets = {
      overlays: overlays ?? {},
      recipes: presets?.recipes ?? { kawaii: [] },
      reference: presets?.reference ?? null,
      bubbles: {},
      backgrounds: {},
      img: new Map(),
      anim: new Map(),
      nameplate: null,
    };
    for (const [k, v] of Object.entries(frames ?? {})) {
      if (k === 'backgrounds') a.backgrounds = v as Record<string, string>;
      else if (v && typeof v === 'object' && 'maskRadius' in v) a.bubbles[k] = v as BubbleFrameDef;
    }
    const files = new Set<string>();
    for (const o of Object.values(a.overlays)) files.add(o.file);
    for (const b of Object.values(a.bubbles)) files.add(b.file);
    for (const f of Object.values(a.backgrounds)) files.add(f);
    files.add('nameplate.png');
    await Promise.all(
      [...files].map(async (f) => {
        const img = await loadImage(f);
        if (img) a.img.set(f, img);
      }),
    );
    // Accessoires animés (larmes, cœurs, fantôme) : atlas TexturePacker « hash »
    await Promise.all(
      Object.entries(a.overlays).map(async ([id, o]) => {
        if (!o.animation) return;
        const [img, atlas] = await Promise.all([
          loadImage(o.animation.file),
          json<{ frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }> }>(o.animation.json),
        ]);
        if (!img || !atlas) return;
        const rects = o.animation.frames
          .map((n) => atlas.frames[n]?.frame)
          .filter((f): f is { x: number; y: number; w: number; h: number } => !!f)
          .map((f): [number, number, number, number] => [f.x, f.y, f.w, f.h]);
        if (rects.length) a.anim.set(id, { image: img, rects, fps: o.animation.fps || 10 });
      }),
    );
    const np = a.img.get('nameplate.png');
    if (np) a.nameplate = { img: np, left: plate?.left ?? 50, right: plate?.right ?? 50, top: plate?.top ?? 36, bottom: plate?.bottom ?? 36 };
    return a;
  })();
  return loading;
}
