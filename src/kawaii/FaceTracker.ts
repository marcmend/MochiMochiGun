import type { LandmarkName } from './kawaiiAssets';

/**
 * Suivi du visage en temps réel, entièrement sur le téléphone :
 * 1. MediaPipe Face Landmarker (478 points, modèle et wasm servis par le jeu : public/mediapipe/) ;
 * 2. sinon le détecteur de visage natif du navigateur (FaceDetector, Shape Detection API) ;
 * 3. sinon un simple ovale centré.
 * Toutes les coordonnées sont en pixels de l'image caméra AFFICHÉE EN MIROIR (comme un selfie).
 */

export type Pt = [number, number];

export interface FaceGeom {
  /** Contour du visage (polygone fermé), pour le détourage. */
  oval: Pt[];
  /** Repères utilisés par les accessoires (overlays.json). */
  pts: Record<LandmarkName, Pt>;
  /** Largeur du visage (d'une tempe à l'autre). */
  width: number;
  /** Hauteur front → menton. */
  height: number;
  /** Inclinaison de la tête (rad). */
  roll: number;
  /** Ouverture de la bouche (0 fermée → 1 grande ouverte). */
  mouth: number;
  /** Visage réellement détecté dans cette image (sinon : dernière position connue / ovale par défaut). */
  found: boolean;
}

export type TrackerMode = 'mediapipe' | 'facedetector' | 'center';

// Contour du visage du maillage MediaPipe (FACEMESH_FACE_OVAL, dans l'ordre)
const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
  152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];

/** Repères relatifs (x / largeur, y / hauteur depuis le centre front-menton) de l'image de référence de presets.json. */
const REL: Record<LandmarkName, Pt> = {
  head_top: [0, -0.71],
  forehead_top: [0, -0.5],
  between_eyes: [0, -0.08],
  left_eye: [-0.22, -0.076],
  right_eye: [0.22, -0.076],
  nose_tip: [0, 0.08],
  mouth_center: [0, 0.24],
  left_cheek: [-0.33, 0.1],
  right_cheek: [0.33, 0.1],
  chin: [0, 0.5],
};

interface MpLandmarker {
  detectForVideo(v: HTMLVideoElement, t: number): { faceLandmarks: { x: number; y: number }[][] };
  close(): void;
}

interface NativeFaceDetector {
  detect(src: CanvasImageSource): Promise<{ boundingBox: DOMRectReadOnly }[]>;
}

export class FaceTracker {
  mode: TrackerMode = 'center';
  private mp: MpLandmarker | null = null;
  private fd: NativeFaceDetector | null = null;
  private fdBusy = false;
  private fdBox: { x: number; y: number; w: number; h: number; t: number } | null = null;
  private last: FaceGeom | null = null;
  private lastFoundAt = 0;
  private lastTs = 0;
  /** Nombre d'images où un visage a été trouvé (tests). */
  foundFrames = 0;

  async init(): Promise<TrackerMode> {
    try {
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
      const fileset = await FilesetResolver.forVisionTasks(new URL('mediapipe/wasm', document.baseURI).href);
      const make = (delegate: 'GPU' | 'CPU') =>
        FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: new URL('mediapipe/face_landmarker.task', document.baseURI).href, delegate },
          runningMode: 'VIDEO',
          numFaces: 1,
        });
      let lm: MpLandmarker;
      try {
        lm = (await make('GPU')) as unknown as MpLandmarker;
      } catch {
        lm = (await make('CPU')) as unknown as MpLandmarker;
      }
      this.mp = lm;
      this.mode = 'mediapipe';
      return this.mode;
    } catch (e) {
      console.warn('[kawaii] MediaPipe indisponible, repli', e);
    }
    const FD = (window as unknown as { FaceDetector?: new (o: object) => NativeFaceDetector }).FaceDetector;
    if (FD) {
      try {
        this.fd = new FD({ fastMode: true, maxDetectedFaces: 1 });
        this.mode = 'facedetector';
        return this.mode;
      } catch {
        /* non pris en charge */
      }
    }
    this.mode = 'center';
    return this.mode;
  }

  /** Analyse l'image courante de la vidéo et renvoie la géométrie lissée du visage. */
  detect(video: HTMLVideoElement): FaceGeom {
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const now = performance.now();
    let raw: FaceGeom | null = null;
    if (this.mp && video.readyState >= 2) {
      const ts = Math.max(now, this.lastTs + 1);
      this.lastTs = ts;
      try {
        const res = this.mp.detectForVideo(video, ts);
        const lm = res.faceLandmarks?.[0];
        if (lm && lm.length >= 468) raw = fromMesh(lm, vw, vh);
      } catch (e) {
        console.warn('[kawaii] détection impossible', e);
      }
    } else if (this.fd) {
      if (!this.fdBusy && video.readyState >= 2) {
        this.fdBusy = true;
        this.fd
          .detect(video)
          .then((faces) => {
            const b = faces[0]?.boundingBox;
            // Boîte native (non miroir) → miroir ; la boîte couvre ~ sourcils → bouche, on l'agrandit
            if (b) this.fdBox = { x: vw - (b.x + b.width / 2), y: b.y + b.height * 0.55, w: b.width * 1.05, h: b.height * 1.15, t: performance.now() };
          })
          .catch(() => undefined)
          .finally(() => (this.fdBusy = false));
      }
      if (this.fdBox && now - this.fdBox.t < 600) raw = synth(this.fdBox.x, this.fdBox.y, this.fdBox.w, this.fdBox.h, 0, true);
    }
    if (raw) {
      this.lastFoundAt = now;
      this.foundFrames++;
      this.last = this.last ? smooth(this.last, raw, 0.55) : raw;
      return this.last;
    }
    // Visage perdu : on garde la dernière position un moment, puis ovale centré par défaut
    if (this.last && now - this.lastFoundAt < 1500) return { ...this.last, found: false };
    const fw = Math.min(vw, vh) * 0.42;
    const def = synth(vw / 2, vh * 0.52, fw, fw * 1.25, 0, false);
    this.last = this.last ? smooth(this.last, def, 0.15) : def;
    return { ...this.last, found: false };
  }

  close() {
    try {
      this.mp?.close();
    } catch {
      /* déjà fermé */
    }
    this.mp = null;
  }
}

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const avg = (ps: Pt[]): Pt => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];

/** Maillage MediaPipe (coordonnées normalisées, image non miroir) → géométrie en pixels miroir. */
function fromMesh(lm: { x: number; y: number }[], vw: number, vh: number): FaceGeom {
  const P = (i: number): Pt => [(1 - lm[i].x) * vw, lm[i].y * vh];
  const oval = FACE_OVAL.map(P);
  const eyeA = avg([P(33), P(133), P(159), P(145)]);
  const eyeB = avg([P(263), P(362), P(386), P(374)]);
  const [le, re] = eyeA[0] < eyeB[0] ? [eyeA, eyeB] : [eyeB, eyeA];
  const chA = P(205);
  const chB = P(425);
  const [lc, rc] = chA[0] < chB[0] ? [chA, chB] : [chB, chA];
  const forehead = P(10);
  const chin = P(152);
  const height = dist(forehead, chin);
  const width = dist(P(234), P(454));
  const up: Pt = [(forehead[0] - chin[0]) / (height || 1), (forehead[1] - chin[1]) / (height || 1)];
  const headTop: Pt = [forehead[0] + up[0] * height * 0.21, forehead[1] + up[1] * height * 0.21];
  const lipGap = dist(P(13), P(14));
  return {
    oval,
    pts: {
      head_top: headTop,
      forehead_top: forehead,
      between_eyes: P(168),
      left_eye: le,
      right_eye: re,
      nose_tip: P(1),
      mouth_center: mid(P(13), P(14)),
      left_cheek: lc,
      right_cheek: rc,
      chin,
    },
    width,
    height,
    roll: Math.atan2(re[1] - le[1], re[0] - le[0]),
    mouth: Math.min(1, Math.max(0, (lipGap / (height || 1) - 0.02) / 0.16)),
    found: true,
  };
}

/** Géométrie déduite d'une boîte ou d'un ovale (repli sans maillage) : proportions de l'image de référence. */
function synth(cx: number, cy: number, w: number, h: number, roll: number, found: boolean): FaceGeom {
  const cos = Math.cos(roll);
  const sin = Math.sin(roll);
  const at = (rx: number, ry: number): Pt => {
    const x = rx * w;
    const y = ry * h;
    return [cx + x * cos - y * sin, cy + x * sin + y * cos];
  };
  const pts = {} as Record<LandmarkName, Pt>;
  for (const k of Object.keys(REL) as LandmarkName[]) pts[k] = at(REL[k][0], REL[k][1]);
  const oval: Pt[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 - Math.PI / 2;
    // Ovale un peu plus étroit en bas (menton)
    const sx = Math.cos(a) * 0.46 * (Math.sin(a) > 0 ? 1 - Math.sin(a) * 0.18 : 1);
    oval.push(at(sx, Math.sin(a) * 0.52 + 0.0));
  }
  return { oval, pts, width: w, height: h, roll, mouth: 0, found };
}

function lerpPt(a: Pt, b: Pt, k: number): Pt {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

/** Lissage exponentiel (anti-tremblement) entre deux images successives. */
function smooth(prev: FaceGeom, next: FaceGeom, k: number): FaceGeom {
  if (prev.oval.length !== next.oval.length) return next;
  const pts = {} as Record<LandmarkName, Pt>;
  for (const key of Object.keys(next.pts) as LandmarkName[]) pts[key] = lerpPt(prev.pts[key], next.pts[key], k);
  return {
    oval: next.oval.map((p, i) => lerpPt(prev.oval[i], p, k)),
    pts,
    width: prev.width + (next.width - prev.width) * k,
    height: prev.height + (next.height - prev.height) * k,
    roll: prev.roll + (next.roll - prev.roll) * k,
    mouth: prev.mouth + (next.mouth - prev.mouth) * 0.7,
    found: next.found,
  };
}
