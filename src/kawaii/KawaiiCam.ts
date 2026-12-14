import { FaceTracker, type FaceGeom, type TrackerMode } from './FaceTracker';
import { KawaiiFilter, type PresetId } from './KawaiiFilter';
import { loadKawaiiAssets } from './kawaiiAssets';

/** Images par seconde du traitement (et du flux envoyé aux autres joueurs). */
const FPS = 15;
/** Taille de l'image Kawaii Cam (carrée). */
const SIZE = 240;

/**
 * Caméra frontale + détourage + filtre kawaii, entièrement sur le téléphone.
 * `canvas` contient l'image filtrée (visage détouré seulement) ; `track` en est le flux vidéo
 * (captureStream, 15 i/s, 240 px) que RtcMesh envoie aux joueurs du salon pendant les temps forts.
 * L'image brute de la caméra n'est jamais envoyée ni enregistrée.
 */
export class KawaiiCam {
  readonly video: HTMLVideoElement;
  filter: KawaiiFilter | null = null;
  tracker = new FaceTracker();
  stream: MediaStream | null = null;
  track: MediaStreamTrack | null = null;
  face: FaceGeom | null = null;
  mode: TrackerMode = 'center';
  /** Le traitement tourne (sinon la caméra reste ouverte mais rien n'est calculé : économie de batterie). */
  active = false;
  frames = 0;
  private timer = 0;

  constructor() {
    this.video = document.createElement('video');
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.setAttribute('playsinline', '');
    this.video.autoplay = true;
  }

  get canvas(): HTMLCanvasElement | null {
    return this.filter?.canvas ?? null;
  }

  get running() {
    return !!this.stream;
  }

  /** Ouvre la caméra frontale (lève une erreur si refusée / indisponible). */
  async start() {
    if (this.stream) return;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } },
      audio: false,
    });
    this.stream = stream;
    this.video.srcObject = stream;
    await this.video.play().catch(() => undefined);
    const [assets, mode] = await Promise.all([loadKawaiiAssets(), this.tracker.init()]);
    if (!this.stream) return; // coupée pendant le chargement
    this.mode = mode;
    this.filter = new KawaiiFilter(assets, SIZE);
    const cs = (this.filter.canvas as HTMLCanvasElement & { captureStream?: (fps: number) => MediaStream }).captureStream;
    this.track = cs ? cs.call(this.filter.canvas, FPS).getVideoTracks()[0] ?? null : null;
    this.tick();
  }

  stop() {
    this.setActive(false);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.track?.stop();
    this.track = null;
    this.video.srcObject = null;
    this.tracker.close();
    this.tracker = new FaceTracker();
    this.filter = null;
    this.face = null;
  }

  setActive(on: boolean) {
    if (on === this.active) return;
    this.active = on;
    if (on && !this.timer) this.timer = window.setInterval(() => this.tick(), 1000 / FPS);
    if (!on && this.timer) {
      clearInterval(this.timer);
      this.timer = 0;
    }
  }

  setPreset(p: PresetId) {
    if (this.filter) this.filter.preset = p;
  }

  setTint(css: string) {
    if (this.filter) this.filter.tint = css;
  }

  private tick() {
    if (!this.filter || !this.stream || this.video.readyState < 2) return;
    this.face = this.tracker.detect(this.video);
    this.filter.render(this.video, this.face);
    this.frames++;
  }
}
