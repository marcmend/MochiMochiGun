/**
 * Plein écran de TOUTE la page (pas seulement le canvas Phaser) : le fond 3D,
 * les champs de saisie HTML (nom, code de salon) et les overlays restent visibles.
 * Sur Android, on verrouille aussi en paysage. iPhone : l'API n'existe pas pour une page,
 * il faut « Partager → Sur l'écran d'accueil ».
 */
import { cameraGranted, camPref, mediaSupported, primeCamera } from '../kawaii/primeCamera';

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

export function canFullscreen(): boolean {
  const el = document.documentElement as FsEl;
  return !!(el.requestFullscreen || el.webkitRequestFullscreen);
}

export function isFullscreen(): boolean {
  const d = document as FsDoc;
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
}

/** À appeler dans un geste utilisateur (tap). Ne lève jamais d'erreur. */
export async function enterFullscreen(): Promise<boolean> {
  if (isFullscreen()) return lockLandscape().then(() => true);
  const el = document.documentElement as FsEl;
  try {
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else return false;
  } catch {
    return false;
  }
  await lockLandscape();
  return true;
}

async function lockLandscape() {
  const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  try {
    await o?.lock?.('landscape');
  } catch {
    /* non supporté (desktop, iOS) : l'overlay « tourne ton téléphone » prend le relais */
  }
}

/** Met à jour l'overlay portrait : bouton plein écran si possible, sinon astuce iOS. */
export function setupRotateOverlay(ios: boolean) {
  const btn = document.getElementById('rotate-fs') as HTMLButtonElement | null;
  const tip = document.getElementById('rotate-ios');
  if (!btn || !tip) return;
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  const refresh = () => {
    btn.hidden = !canFullscreen() || isFullscreen();
    tip.hidden = !(ios && !standalone);
  };
  btn.addEventListener('click', () => void enterFullscreen().then(refresh));
  setupCameraPrompt(btn, refresh);
  document.addEventListener('fullscreenchange', refresh);
  document.addEventListener('webkitfullscreenchange', refresh);
  refresh();
}

/**
 * Bouton « Active ta caméra » sur l'écran portrait : on demande caméra + micro AVANT le plein
 * écran (la fenêtre d'autorisation fait sortir du plein écran). Si le tap est encore « frais »
 * après l'autorisation, on enchaîne directement sur le plein écran, sinon le bouton plein écran
 * clignote pour le tap suivant.
 */
function setupCameraPrompt(fsBtn: HTMLButtonElement, refresh: () => void) {
  const cam = document.getElementById('rotate-cam') as HTMLButtonElement | null;
  const note = document.getElementById('rotate-cam-note');
  if (!cam || !note || !mediaSupported()) return;
  const say = (txt: string) => {
    note.textContent = txt;
    note.hidden = false;
  };
  void cameraGranted().then((granted) => {
    // Déjà autorisée et pas coupée volontairement : rien à demander
    if (granted && camPref() !== 'off') return;
    cam.hidden = false;
  });
  cam.addEventListener('click', async () => {
    cam.disabled = true;
    const ok = await primeCamera();
    cam.hidden = true;
    if (!ok) {
      say('Caméra non autorisée : ton chat réagira à ta place (tu pourras l\'activer en jeu).');
      return;
    }
    say('✓ カメラOK ! Caméra prête.');
    const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
    if (canFullscreen() && !isFullscreen() && ua?.isActive) {
      if (await enterFullscreen()) return refresh();
    }
    if (canFullscreen() && !isFullscreen()) {
      fsBtn.classList.add('fs-next');
      say('✓ カメラOK ! Maintenant : plein écran, puis tourne ton téléphone.');
    }
    refresh();
  });
}
