import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import * as music from '../audio/music';
import { getSfxVolume, setSfxVolume } from '../audio/sfx';
import { fitArt, slice } from './widgets';
import { roundIconButton } from './artKit';

/**
 * Réglages du joueur (localStorage) et écran Réglages (maquette 20-settings.png,
 * ui/screens/settings/layout.json), ouvert depuis le menu principal et la pause.
 * - Musique : `mmg-music-volume` (0..1). Appliquée via music.setMusicVolume si le module
 *   audio l'expose, sinon directement aux musiques en cours (`music-*`).
 * - Effets : volume du module sfx (`mmg-sfx-volume`).
 * - Vibrations : `mmg-vibration` ('0' / '1') ; utiliser `vibrate()` pour la respecter.
 */
const MUSIC_KEY = 'mmg-music-volume';
const VIBRATION_KEY = 'mmg-vibration';

function read(key: string, def: number) {
  try {
    const v = parseFloat(localStorage.getItem(key) ?? '');
    return Number.isFinite(v) ? Phaser.Math.Clamp(v, 0, 1) : def;
  } catch {
    return def;
  }
}
function write(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {
    /* navigation privée : réglage non conservé */
  }
}

export function getMusicVolume() {
  return read(MUSIC_KEY, 1);
}

export function setMusicVolume(game: Phaser.Game, v: number) {
  v = Phaser.Math.Clamp(v, 0, 1);
  write(MUSIC_KEY, String(v));
  const api = (music as unknown as Record<string, unknown>).setMusicVolume;
  if (typeof api === 'function') {
    (api as (v: number) => void)(v);
  } else {
    // Module audio sans réglage : on ajuste les musiques en cours (volume de base 0,55)
    for (const s of game.sound.getAllPlaying()) {
      if (s.key.startsWith('music-')) (s as Phaser.Sound.WebAudioSound).setVolume?.(0.55 * v);
    }
  }
  window.dispatchEvent(new CustomEvent('mmg-settings', { detail: { music: v } }));
}

export function getVibration() {
  return read(VIBRATION_KEY, 1) >= 0.5;
}

export function setVibration(on: boolean) {
  write(VIBRATION_KEY, on ? '1' : '0');
  window.dispatchEvent(new CustomEvent('mmg-settings', { detail: { vibration: on } }));
}

/** Vibration courte, si le joueur l'a laissée activée et que l'appareil sait vibrer. */
export function vibrate(pattern: number | number[]) {
  if (!getVibration()) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* non pris en charge */
  }
}

/**
 * Ouvre l'écran Réglages par-dessus la scène (conteneur en profondeur 300).
 * `onClose` est appelé à la fermeture (bouton retour).
 */
export function openSettings(scene: Phaser.Scene, onClose?: () => void) {
  const { width: W, height: H } = scene.scale;
  const ox = (W - 1280) / 2;
  const o = scene.add.container(0, 0).setDepth(300).setScrollFactor(0);
  const close = () => {
    o.destroy();
    onClose?.();
  };

  // Fond de nuit et rouleau (maquette : corps 210..1070 × 50..675, baguettes en haut et en bas)
  const bg = scene.textures.exists('ui-bg-night') ? scene.add.image(W / 2, H / 2, 'ui-bg-night') : null;
  if (bg) bg.setScale(Math.max(W / bg.width, H / bg.height)).setInteractive();
  o.add(bg ?? scene.add.rectangle(W / 2, H / 2, W, H, 0x2b2a5e).setInteractive());
  const cx = W / 2;
  if (scene.textures.exists('ui-scroll_body')) {
    o.add(scene.add.image(cx, 350, 'ui-scroll_body').setDisplaySize(860, 540));
    if (scene.textures.exists('ui-scroll_top')) o.add(scene.add.image(cx, 82, 'ui-scroll_top').setDisplaySize(910, 30));
    if (scene.textures.exists('ui-scroll_bottom')) o.add(scene.add.image(cx, 620, 'ui-scroll_bottom').setDisplaySize(910, 30));
  } else {
    const g = scene.add.graphics();
    g.fillStyle(PALETTE.washi, 1).fillRoundedRect(cx - 430, 80, 860, 540, 16);
    o.add(g);
  }
  if (scene.textures.exists('moshi-portraits-happy')) o.add(fitArt(scene.add.image(ox + 1060, 150, 'moshi-portraits-happy'), 180).setAngle(8));
  o.add(roundIconButton(scene, ox + 84, 62, 'back', close));

  if (scene.textures.exists('scr-settings-title_jp')) o.add(scene.add.image(cx, 138, 'scr-settings-title_jp').setScale(0.42));
  else o.add(scene.add.text(cx, 138, '設定', { fontFamily: FONT.brush, fontSize: '56px', color: CSS.ink }).setOrigin(0.5));
  o.add(scene.add.text(cx, 186, 'Réglages', { fontFamily: FONT.title, fontSize: '30px', color: '#9E1B14' }).setOrigin(0.5));

  const rowX = ox + 290;
  const rows: Array<{ icon: string; label: string; y: number }> = [];
  let y = 256;
  const addRow = (icon: string, label: string) => {
    if (rows.length) {
      const sepY = y - 40;
      if (scene.textures.exists('scr-settings-row-separator')) o.add(scene.add.image(cx, sepY, 'scr-settings-row-separator').setScale(0.5));
      else o.add(scene.add.rectangle(cx, sepY, 714, 2, 0xd9b58c));
    }
    if (scene.textures.exists(`icon-${icon}`)) o.add(fitArt(scene.add.image(rowX, y, `icon-${icon}`), 34));
    o.add(scene.add.text(rowX + 44, y, label, { fontFamily: FONT.ui, fontSize: '25px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0, 0.5));
    rows.push({ icon, label, y });
    const rowY = y;
    y += 80;
    return rowY;
  };

  slider(scene, o, ox + 755, addRow('music-on', 'Musique'), getMusicVolume(), (v) => setMusicVolume(scene.game, v));
  slider(scene, o, ox + 755, addRow('sound-on', 'Effets sonores'), getSfxVolume(), (v) => setSfxVolume(v));
  toggle(scene, o, ox + 937, addRow('vibration', 'Vibrations'), getVibration(), (on) => {
    setVibration(on);
    if (on) vibrate(60);
  });
  const ly = addRow('info', 'Langue');
  if (scene.textures.exists('icon-lock')) o.add(fitArt(scene.add.image(ox + 810, ly, 'icon-lock'), 28).setAlpha(0.6));
  o.add(scene.add.text(ox + 975, ly, 'Français', { fontFamily: FONT.ui, fontSize: '24px', color: '#6B5A8A', fontStyle: 'bold' }).setOrigin(1, 0.5));
  return o;
}

/** Glissière : rail 9-slice, remplissage vermillon, pouce patte, pourcentage à droite. */
function slider(scene: Phaser.Scene, o: Phaser.GameObjects.Container, x: number, y: number, value: number, onChange: (v: number) => void) {
  const w = 214;
  const x0 = x - w / 2;
  const rail = slice(scene, 'ui-slider_rail', w, 18);
  if (rail) o.add(rail.setPosition(x, y));
  else o.add(scene.add.rectangle(x, y, w, 14, 0x8d86a8).setStrokeStyle(3, PALETTE.ink));
  const fill = scene.add.graphics();
  o.add(fill);
  const thumb = scene.textures.exists('ui-slider_thumb')
    ? scene.add.image(x0, y, 'ui-slider_thumb').setDisplaySize(38, 38)
    : scene.add.circle(x0, y, 17, PALETTE.gold).setStrokeStyle(3, PALETTE.ink);
  o.add(thumb);
  const pct = scene.add.text(x + 222, y, '', { fontFamily: FONT.title, fontSize: '24px', color: '#9E1B14' }).setOrigin(1, 0.5);
  o.add(pct);
  const draw = (v: number) => {
    fill.clear();
    fill.fillStyle(PALETTE.ink, 1).fillRoundedRect(x0 + 1, y - 8, Math.max(14, (w - 2) * v), 16, 8);
    fill.fillStyle(PALETTE.vermilion, 1).fillRoundedRect(x0 + 3, y - 6, Math.max(10, (w - 6) * v), 12, 6);
    thumb.x = x0 + w * v;
    pct.setText(`${Math.round(v * 100)} %`);
  };
  draw(value);
  // Zone tactile large (toute la ligne de la glissière)
  const hit = scene.add.zone(x, y, w + 40, 54).setInteractive({ useHandCursor: true, draggable: false });
  o.add(hit);
  let dragging = false;
  const set = (p: Phaser.Input.Pointer) => {
    const v = Phaser.Math.Clamp((p.x - x0) / w, 0, 1);
    draw(v);
    onChange(v);
  };
  hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
    dragging = true;
    set(p);
  });
  const move = (p: Phaser.Input.Pointer) => dragging && p.isDown && set(p);
  const up = () => (dragging = false);
  scene.input.on('pointermove', move);
  scene.input.on('pointerup', up);
  o.once('destroy', () => {
    scene.input.off('pointermove', move);
    scene.input.off('pointerup', up);
  });
}

/** Interrupteur lanterne (toggle_on / toggle_off) avec l'état écrit à gauche. */
function toggle(scene: Phaser.Scene, o: Phaser.GameObjects.Container, x: number, y: number, value: boolean, onChange: (on: boolean) => void) {
  let on = value;
  const kit = scene.textures.exists('ui-toggle_on') && scene.textures.exists('ui-toggle_off');
  const img = kit ? scene.add.image(x, y, 'ui-toggle_on').setDisplaySize(80, 48) : null;
  const g = kit ? null : scene.add.graphics();
  const label = scene.add.text(x - 70, y, '', { fontFamily: FONT.ui, fontSize: '22px', fontStyle: 'bold' }).setOrigin(1, 0.5);
  const draw = () => {
    img?.setTexture(on ? 'ui-toggle_on' : 'ui-toggle_off').setDisplaySize(80, 48);
    if (g) {
      g.clear();
      g.fillStyle(on ? PALETTE.vermilion : 0x8d86a8, 1).fillRoundedRect(x - 40, y - 18, 80, 36, 18);
      g.fillStyle(PALETTE.washi, 1).fillCircle(on ? x + 22 : x - 22, y, 14);
    }
    label.setText(on ? 'Activé' : 'Désactivé').setColor(on ? '#2E7D32' : '#6B5A8A');
  };
  draw();
  const target = (img ?? g)!;
  o.add([target, label]);
  const hit = scene.add.zone(x, y, 100, 56).setInteractive({ useHandCursor: true });
  o.add(hit);
  hit.on('pointerup', () => {
    on = !on;
    draw();
    onChange(on);
  });
}
