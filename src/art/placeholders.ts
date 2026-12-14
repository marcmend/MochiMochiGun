import Phaser from 'phaser';
import { CATS, type CatDef } from '../config/cats';
import { WEAPONS } from '../config/weapons';
import { PALETTE } from '../config/constants';

/**
 * Génère par le code des visuels provisoires aux dimensions du brief art (@2x).
 * Chaque texture n'est créée que si la vraie (chargée depuis /assets) est absente :
 * les livrables de l'agent artistique remplacent donc les placeholders sans toucher au code.
 */

const INK = PALETTE.ink;

/** Points d'attache des guns (cf. brief §5.3) — mêmes valeurs que guns.meta.json. */
export const GUN_META: Record<string, { grip: [number, number]; muzzle: [number, number]; frame?: [number, number] }> = {};

/** Points d'attache des chats (cf. brief §3.4). */
export const CAT_FRAME = { size: 256, origin: [128, 224] as [number, number], gunAnchor: [170, 168] as [number, number] };

function has(scene: Phaser.Scene, key: string) {
  return scene.textures.exists(key);
}

function drawCat(g: Phaser.GameObjects.Graphics, c: CatDef) {
  const s = c.height / 80; // échelle relative
  const cx = 128;
  const feet = 224;
  const bodyH = 70 * s;
  const bodyW = 84 * s;
  const headR = 52 * s;
  const headY = feet - bodyH - headR * 0.55;

  g.lineStyle(6, INK, 1);

  // Queue
  g.fillStyle(c.fur, 1);
  g.beginPath();
  g.moveTo(cx - bodyW * 0.45, feet - 26 * s);
  g.lineTo(cx - bodyW * 0.95, feet - 70 * s);
  g.lineTo(cx - bodyW * 0.8, feet - 84 * s);
  g.lineTo(cx - bodyW * 0.3, feet - 40 * s);
  g.closePath();
  g.fillPath();
  g.strokePath();

  // Corps
  g.fillStyle(c.fur, 1);
  g.fillEllipse(cx, feet - bodyH / 2, bodyW, bodyH);
  g.strokeEllipse(cx, feet - bodyH / 2, bodyW, bodyH);

  // Pattes
  for (const dx of [-0.25, 0.22]) {
    g.fillStyle(c.id === 'siamese' ? c.furDark : c.fur, 1);
    g.fillEllipse(cx + bodyW * dx, feet - 6, 26 * s, 16);
    g.strokeEllipse(cx + bodyW * dx, feet - 6, 26 * s, 16);
  }

  // Oreilles
  const earH = 34 * s * c.earScale;
  const earW = 26 * s * Math.sqrt(c.earScale);
  for (const side of [-1, 1]) {
    const bx = cx + side * headR * 0.55;
    const by = headY - headR * 0.6;
    g.fillStyle(c.id === 'siamese' ? c.furDark : c.fur, 1);
    g.beginPath();
    g.moveTo(bx - earW * 0.6, by + 10);
    g.lineTo(bx + side * earW * 0.35, by - earH);
    g.lineTo(bx + earW * 0.6, by + 10);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.fillStyle(PALETTE.sakura, 1);
    g.beginPath();
    g.moveTo(bx - earW * 0.3, by + 4);
    g.lineTo(bx + side * earW * 0.3, by - earH * 0.65);
    g.lineTo(bx + earW * 0.3, by + 4);
    g.closePath();
    g.fillPath();
  }

  // Tête
  g.fillStyle(c.fur, 1);
  g.fillCircle(cx + 6, headY, headR);
  g.strokeCircle(cx + 6, headY, headR);

  // Marques de race
  if (c.id === 'siamese') {
    g.fillStyle(c.furDark, 0.85);
    g.fillEllipse(cx + 18, headY + 14 * s, headR * 1.0, headR * 0.8);
  }
  if (c.id === 'bengal') {
    g.fillStyle(c.furDark, 0.9);
    for (const [x, y] of [[-20, -30], [10, -38], [30, -18], [-30, -5], [-10, 20], [24, 26]]) {
      g.fillCircle(cx + x * s, feet - bodyH / 2 + y * 0.6 * s, 6 * s);
    }
    g.fillCircle(cx - 14 * s, headY - 26 * s, 5 * s);
    g.fillCircle(cx + 22 * s, headY - 30 * s, 5 * s);
  }
  if (c.id === 'maine-coon') {
    // crinière
    g.fillStyle(0xf0d2a8, 1);
    g.fillEllipse(cx + 8, headY + headR * 0.85, headR * 1.3, headR * 0.6);
    g.fillStyle(c.furDark, 1);
    g.fillRect(cx + 6 - headR * 0.9, headY - headR * 0.55, headR * 1.8, 9); // hachimaki
    g.fillStyle(PALETTE.vermilion, 1);
    g.fillRect(cx + 6 - headR * 0.9, headY - headR * 0.55, headR * 1.8, 7);
  }

  // Yeux (regard vers la droite)
  for (const ex of [-14, 26]) {
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(cx + ex * s + 6, headY - 2, 22 * s, 26 * s);
    g.fillStyle(c.eye, 1);
    g.fillEllipse(cx + ex * s + 10, headY, 15 * s, 21 * s);
    g.fillStyle(INK, 1);
    g.fillEllipse(cx + ex * s + 11, headY, 6 * s, 15 * s);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx + ex * s + 8, headY - 6 * s, 3.5 * s);
  }
  // Nez + bouche ω
  g.fillStyle(PALETTE.sakura, 1);
  g.fillTriangle(cx + 12, headY + 16 * s, cx + 20, headY + 16 * s, cx + 16, headY + 22 * s);
  g.lineStyle(3, INK, 1);
  g.beginPath();
  g.arc(cx + 12, headY + 24 * s, 4, 0, Math.PI);
  g.strokePath();
  g.beginPath();
  g.arc(cx + 20, headY + 24 * s, 4, 0, Math.PI);
  g.strokePath();
  // Moustaches
  g.lineStyle(2, INK, 0.8);
  for (const dy of [-3, 4]) {
    g.lineBetween(cx + 34, headY + 20 * s + dy, cx + 62, headY + 16 * s + dy * 2);
    g.lineBetween(cx - 4, headY + 20 * s + dy, cx - 30, headY + 16 * s + dy * 2);
  }
  // Joues
  g.fillStyle(PALETTE.sakura, 0.45);
  g.fillEllipse(cx - 12, headY + 16 * s, 16, 9);
  g.fillEllipse(cx + 40, headY + 16 * s, 16, 9);
}

function drawGun(g: Phaser.GameObjects.Graphics, id: string, big = false) {
  const w = WEAPONS[id];
  const k = big ? 1.4 : 1;
  const col = w.color;
  g.lineStyle(5, INK, 1);
  // crosse / poignée
  g.fillStyle(0x6e3a17, 1);
  g.fillRoundedRect(44, 60, 30, 46, 8);
  g.strokeRoundedRect(44, 60, 30, 46, 8);
  // corps
  g.fillStyle(col, 1);
  const len = (id.includes('sniper') || id.includes('railgun') ? 210 : 170) * (big ? 1 : 1);
  g.fillRoundedRect(30, 36, len * 0.75, 34 * k, 12);
  g.strokeRoundedRect(30, 36, len * 0.75, 34 * k, 12);
  // canon
  g.fillStyle(0x2b2b3a, 1);
  g.fillRoundedRect(30 + len * 0.7, 44, len * 0.35, 18 * k, 6);
  g.strokeRoundedRect(30 + len * 0.7, 44, len * 0.35, 18 * k, 6);
  // déco sakura
  g.fillStyle(PALETTE.sakura, 1);
  g.fillCircle(70, 53, 7);
  g.fillStyle(PALETTE.gold, 1);
  g.fillCircle(100, 53, 5);
  GUN_META[id] = { grip: [60, 70], muzzle: [Math.min(250, 30 + len * 1.05), 53] };
}

export function generatePlaceholders(scene: Phaser.Scene) {
  const g = scene.make.graphics({}, false);

  // ---------- Chats ----------
  for (const c of CATS) {
    if (!has(scene, `cat-${c.id}`)) {
      g.clear();
      drawCat(g, c);
      g.generateTexture(`cat-${c.id}`, 256, 256);
    }
  }

  // ---------- Guns ----------
  for (const id of Object.keys(WEAPONS)) {
    const w = WEAPONS[id];
    if (w.behavior === 'cone' || w.behavior === 'ray') {
      // les ultimes sans projectile utilisent quand même un sprite de gun
    }
    if (!has(scene, `gun-${id}`)) {
      g.clear();
      drawGun(g, id, w.kind === 'ultimate');
      g.generateTexture(`gun-${id}`, 256, 128);
    } else {
      GUN_META[id] ??= { grip: [60, 70], muzzle: [240, 52] };
    }
  }

  // ---------- Projectiles ----------
  for (const id of Object.keys(WEAPONS)) {
    const w = WEAPONS[id];
    if (has(scene, `proj-${id}`) || w.size === 0) continue;
    g.clear();
    const r = w.size * 2;
    const c = 64;
    if (w.behavior === 'sonic' || w.behavior === 'gust') {
      g.lineStyle(5, w.color, 1);
      g.strokeCircle(c, c, r);
      g.lineStyle(3, 0xffffff, 0.8);
      g.strokeCircle(c, c, r * 0.6);
    } else if (w.behavior === 'bounce') {
      g.fillStyle(w.color, 1);
      g.fillTriangle(c - r * 1.6, c - r * 0.5, c + r * 1.8, c, c - r * 1.6, c + r * 0.5);
      g.lineStyle(3, 0xcfd3dc, 1);
      g.strokeTriangle(c - r * 1.6, c - r * 0.5, c + r * 1.8, c, c - r * 1.6, c + r * 0.5);
    } else if (w.behavior === 'roll') {
      g.fillStyle(w.color, 1);
      g.fillCircle(c, c, r);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(c + r * 0.25, c - r * 0.1, r * 0.45);
      g.fillStyle(INK, 1);
      g.fillCircle(c + r * 0.35, c - r * 0.1, r * 0.15);
      g.lineStyle(4, INK, 1);
      g.strokeCircle(c, c, r);
    } else {
      g.fillStyle(w.color, 1);
      g.fillCircle(c, c, r);
      g.lineStyle(4, INK, 1);
      g.strokeCircle(c, c, r);
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(c - r * 0.3, c - r * 0.3, r * 0.3);
    }
    g.generateTexture(`proj-${id}`, 128, 128);
  }

  // ---------- Moshi (Scottish Fold, oreilles pliées !) ----------
  if (!has(scene, 'moshi')) {
    g.clear();
    drawMoshi(g);
    g.generateTexture('moshi', 512, 512);
  }

  // ---------- Petits éléments ----------
  const small = (key: string, w: number, h: number, draw: () => void) => {
    if (has(scene, key)) return;
    g.clear();
    draw();
    g.generateTexture(key, w, h);
  };
  small('dot', 16, 16, () => { g.fillStyle(0xffffff, 1); g.fillCircle(8, 8, 7); });
  small('spark', 32, 32, () => {
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(16, 0, 20, 16, 12, 16);
    g.fillTriangle(16, 32, 20, 16, 12, 16);
    g.fillTriangle(0, 16, 16, 12, 16, 20);
    g.fillTriangle(32, 16, 16, 12, 16, 20);
  });
  small('petal', 24, 24, () => { g.fillStyle(0xffc2d4, 1); g.fillEllipse(12, 12, 20, 11); });
  small('smoke', 64, 64, () => { g.fillStyle(0xffffff, 1); g.fillCircle(32, 32, 30); });
  small('omamori', 48, 64, () => drawOmamori(g, false));
  small('omamori-broken', 48, 64, () => drawOmamori(g, true));
  small('koinobori', 160, 64, () => drawKoinobori(g));

  g.destroy();
}

function drawOmamori(g: Phaser.GameObjects.Graphics, broken: boolean) {
  g.lineStyle(4, INK, 1);
  g.fillStyle(broken ? 0x8a8a8a : PALETTE.vermilion, 1);
  g.fillRoundedRect(8, 12, 32, 46, 6);
  g.strokeRoundedRect(8, 12, 32, 46, 6);
  g.fillStyle(PALETTE.gold, broken ? 0.4 : 1);
  g.fillRect(14, 26, 20, 4);
  g.fillRect(14, 36, 20, 4);
  g.lineStyle(3, broken ? 0x555555 : PALETTE.gold, 1);
  g.strokeCircle(24, 8, 5);
  if (broken) {
    g.lineStyle(4, INK, 1);
    g.lineBetween(10, 20, 26, 34);
    g.lineBetween(26, 34, 18, 44);
    g.lineBetween(18, 44, 38, 56);
  }
}

function drawKoinobori(g: Phaser.GameObjects.Graphics) {
  g.lineStyle(4, INK, 1);
  g.fillStyle(PALETTE.vermilion, 1);
  g.beginPath();
  g.moveTo(10, 14);
  g.lineTo(120, 10);
  g.lineTo(150, 0);
  g.lineTo(140, 32);
  g.lineTo(150, 64);
  g.lineTo(120, 54);
  g.lineTo(10, 50);
  g.closePath();
  g.fillPath();
  g.strokePath();
  g.fillStyle(0xffffff, 1);
  g.fillCircle(28, 30, 10);
  g.fillStyle(INK, 1);
  g.fillCircle(28, 30, 5);
  g.lineStyle(3, PALETTE.gold, 1);
  for (const x of [55, 80, 105]) {
    g.beginPath();
    g.arc(x, 32, 12, -Math.PI / 2, Math.PI / 2);
    g.strokePath();
  }
}

function drawMoshi(g: Phaser.GameObjects.Graphics) {
  const cx = 256;
  const fur = 0xd9d2c5;
  const cream = 0xf6efe2;
  g.lineStyle(10, INK, 1);
  // Coussin zabuton
  g.fillStyle(PALETTE.vermilion, 1);
  g.fillRoundedRect(70, 400, 372, 80, 30);
  g.strokeRoundedRect(70, 400, 372, 80, 30);
  g.fillStyle(PALETTE.gold, 1);
  g.fillCircle(cx, 440, 12);
  // Corps très dodu
  g.fillStyle(fur, 1);
  g.fillEllipse(cx, 340, 300, 190);
  g.strokeEllipse(cx, 340, 300, 190);
  g.fillStyle(cream, 1);
  g.fillEllipse(cx, 360, 170, 130);
  // Kimono gyōji (bande)
  g.fillStyle(PALETTE.indigo, 1);
  g.fillRect(cx - 150, 370, 300, 26);
  // Tête toute ronde
  g.fillStyle(fur, 1);
  g.fillCircle(cx, 190, 130);
  g.strokeCircle(cx, 190, 130);
  // Oreilles PLIÉES vers l'avant (signature Scottish Fold)
  for (const side of [-1, 1]) {
    g.fillStyle(fur, 1);
    g.fillEllipse(cx + side * 70, 82, 70, 34);
    g.strokeEllipse(cx + side * 70, 82, 70, 34);
    g.fillStyle(PALETTE.sakura, 1);
    g.fillEllipse(cx + side * 70, 90, 40, 12);
  }
  // Grands yeux ronds
  for (const side of [-1, 1]) {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx + side * 50, 190, 34);
    g.fillStyle(0xd9a521, 1);
    g.fillCircle(cx + side * 50, 194, 27);
    g.fillStyle(INK, 1);
    g.fillCircle(cx + side * 50, 196, 17);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx + side * 50 - 9, 184, 8);
  }
  // Nez, bouche ω, joues
  g.fillStyle(PALETTE.sakura, 1);
  g.fillTriangle(cx - 11, 236, cx + 11, 236, cx, 248);
  g.lineStyle(5, INK, 1);
  g.beginPath(); g.arc(cx - 10, 254, 10, 0, Math.PI); g.strokePath();
  g.beginPath(); g.arc(cx + 10, 254, 10, 0, Math.PI); g.strokePath();
  g.fillStyle(PALETTE.sakura, 0.5);
  g.fillEllipse(cx - 95, 240, 40, 20);
  g.fillEllipse(cx + 95, 240, 40, 20);
  // Éventail gunbai
  g.lineStyle(8, INK, 1);
  g.fillStyle(PALETTE.gold, 1);
  g.fillEllipse(cx + 170, 260, 80, 100);
  g.strokeEllipse(cx + 170, 260, 80, 100);
  g.fillStyle(0x6e3a17, 1);
  g.fillRect(cx + 164, 305, 12, 70);
  g.fillStyle(PALETTE.vermilion, 1);
  g.fillCircle(cx + 170, 260, 18);
}
