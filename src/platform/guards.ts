import QRCode from 'qrcode';
import { setupRotateOverlay } from './fullscreen';

/** Détection mobile (iPadOS se déclare « Macintosh » mais a un écran tactile). */
export function isMobileDevice(): boolean {
  const ua = navigator.userAgent;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
  return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
}

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/**
 * Garde-fous plateforme :
 * - ordinateur → écran bloquant avec QR code (sauf ?desktop=1 pour développer) ;
 * - mobile → overlay « Tourne ton téléphone » en portrait (CSS).
 * Renvoie false si le jeu ne doit pas démarrer.
 */
export async function applyPlatformGuards(): Promise<boolean> {
  const params = new URLSearchParams(location.search);
  if (params.get('desktop') === '1') sessionStorage.setItem('mmg-desktop', '1');
  const bypass = sessionStorage.getItem('mmg-desktop') === '1';

  if (isMobileDevice()) {
    document.body.classList.add('is-mobile');
    setupRotateOverlay(isIOS());
    return true;
  }
  if (bypass) return true;

  const block = document.getElementById('desktop-block')!;
  block.hidden = false;
  const canvas = document.getElementById('db-qr') as HTMLCanvasElement;
  const url = location.href.split('?')[0];
  await QRCode.toCanvas(canvas, url, { width: 400, margin: 1, color: { dark: '#1B1B2F', light: '#FFFFFF' } }); // cadre qr-frame.png : fond blanc
  return false;
}
