/**
 * Demande caméra + micro TÔT (écran « Tourne ton téléphone »), avant le plein écran :
 * la fenêtre d'autorisation du navigateur fait sortir du plein écran, donc on la passe d'abord.
 * Les pistes sont coupées aussitôt : on ne garde que l'autorisation, la Kawaii Cam s'allume
 * ensuite d'elle-même quand elle sert (KawaiiDirector écoute l'évènement « mmg-cam-primed »).
 */
import { saveMediaConsent } from './permission';

const PREF_KEY = 'mmg-cam-pref'; // 'on' | 'off' : dernier choix du joueur

export function mediaSupported(): boolean {
  return window.isSecureContext && typeof navigator.mediaDevices?.getUserMedia === 'function';
}

export function camPref(): 'on' | 'off' | null {
  try {
    const v = localStorage.getItem(PREF_KEY);
    return v === 'on' || v === 'off' ? v : null;
  } catch {
    return null;
  }
}

export function setCamPref(v: 'on' | 'off') {
  try {
    localStorage.setItem(PREF_KEY, v);
  } catch {
    /* navigation privée */
  }
}

/** Caméra déjà autorisée par le navigateur pour ce site ? (null : impossible à savoir) */
export async function cameraGranted(): Promise<boolean | null> {
  try {
    const st = await navigator.permissions.query({ name: 'camera' as PermissionName });
    return st.state === 'granted';
  } catch {
    return null; // Safari / Firefox anciens
  }
}

/** À appeler dans un geste utilisateur. Résout true si caméra (et micro) autorisés. */
export async function primeCamera(): Promise<boolean> {
  if (!mediaSupported()) return false;
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
  } catch {
    try {
      // Pas de micro (ou refusé) : la caméra seule suffit pour la Kawaii Cam
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    } catch {
      return false;
    }
  }
  stream.getTracks().forEach((t) => t.stop());
  saveMediaConsent();
  setCamPref('on');
  window.dispatchEvent(new CustomEvent('mmg-cam-primed'));
  return true;
}

const MIC_KEY = 'mmg-mic-pref';

/** Choix du joueur pour la voix : 'off' s'il a coupé le micro (on ne le rallume plus d'office). */
export function micPref(): 'on' | 'off' | null {
  try {
    const v = localStorage.getItem(MIC_KEY);
    return v === 'on' || v === 'off' ? v : null;
  } catch {
    return null;
  }
}

export function setMicPref(v: 'on' | 'off') {
  try {
    localStorage.setItem(MIC_KEY, v);
  } catch {
    /* stockage indisponible */
  }
}

/** Micro déjà autorisé par le navigateur (null = inconnu). */
export async function micGranted(): Promise<boolean | null> {
  try {
    const st = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return st.state === 'granted';
  } catch {
    return null;
  }
}
