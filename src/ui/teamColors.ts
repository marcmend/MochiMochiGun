import type Phaser from 'phaser';
import { PLAYER_COLOR_NAMES, PLAYER_CSS } from '../config/constants';

/** Visuels du kit HUD déclinés par couleur de joueur (ui/hud/<base>_<couleur>[suffixe].png). */
export type HudColorBase = 'player-card' | 'marker' | 'offscreen';

/** Nom de couleur (suffixe des fichiers du kit) du joueur à la place `index`. */
export function playerColorName(index: number): string {
  return PLAYER_COLOR_NAMES[index % PLAYER_COLOR_NAMES.length];
}

/**
 * Clé de texture du kit HUD pour la couleur du joueur `index` (ex. `hud-player-card_orange_active`).
 * Si la couleur n'est pas livrée (orange, teal…), fabrique une seule fois une copie recolorée de la
 * version rouge (`…~tint`) : seuls les pixels rouges changent de teinte, l'encre, l'or et le blanc restent.
 * Renvoie null si même la version rouge manque (l'appelant garde alors son placeholder dessiné).
 */
export function hudColorKey(scene: Phaser.Scene, base: HudColorBase, index: number, suffix = ''): string | null {
  const name = playerColorName(index);
  const key = `hud-${base}_${name}${suffix}`;
  const tex = scene.textures;
  if (tex.exists(key)) return key;
  const src = `hud-${base}_red${suffix}`;
  if (!tex.exists(src)) return null;
  const tinted = `${key}~tint`;
  if (tex.exists(tinted)) return tinted;
  const img = tex.get(src).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const canvas = tex.createCanvas(tinted, img.width, img.height);
  if (!canvas) return src;
  const ctx = canvas.context;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, img.width, img.height);
  recolorReds(data.data, PLAYER_CSS[index % PLAYER_CSS.length]);
  ctx.putImageData(data, 0, 0);
  canvas.refresh();
  return tinted;
}

/** Remplace la teinte des pixels rouges (ceux de la couleur d'équipe) par celle de `css`. */
function recolorReds(px: Uint8ClampedArray, css: string) {
  const [th, ts, tl] = rgbToHsl(parseInt(css.slice(1, 3), 16), parseInt(css.slice(3, 5), 16), parseInt(css.slice(5, 7), 16));
  const [, , rl] = rgbToHsl(0xe6, 0x3a, 0x2e); // rouge de référence du kit
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
    const dh = Math.min(Math.abs(h - 0.011), 1 - Math.abs(h - 0.011));
    if (s < 0.35 || dh > 0.06) continue; // pas un pixel rouge : on n'y touche pas
    const [r, g, b] = hslToRgb(th, Math.min(1, ts * (s / 0.78)), Math.min(0.95, (l * tl) / rl));
    px[i] = r;
    px[i + 1] = g;
    px[i + 2] = b;
  }
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
}
