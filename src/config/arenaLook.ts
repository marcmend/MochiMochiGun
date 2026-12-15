/**
 * Lisibilité du combat : séparer le DÉCOR (fond 3D : ciel, lointain, scene.glb, Moshi) du CONTENU
 * jouable (terrain destructible, plateformes) et des CHATS. Réglages par arène, ajustables ici.
 *
 * - bg      : traitement du fond 3D (src/three/Background3D.ts), appliqué dans les shaders des
 *             matériaux (aucune passe en plus) : saturation, contraste, luminosité, voile
 *             atmosphérique teinté, et rendu à résolution réduite (flou doux + économie GPU).
 *             N'agit qu'en combat ; les menus gardent le décor tel quel.
 * - terrain : ombre portée douce du terrain sur le décor (cuite une fois, creusée avec les cratères)
 *             et liseré d'encre le long des cratères (src/game/ArenaLook.ts).
 * - cats    : contour « autocollant » autour des chats et ombre au sol (src/game/Cat.ts).
 */
export interface ArenaLook {
  bg: {
    /** 1 = inchangé, 0 = noir et blanc. */
    saturation: number;
    /** 1 = inchangé ; < 1 aplatit les valeurs autour du gris moyen. */
    contrast: number;
    /** Multiplicateur de luminosité (1 = inchangé). */
    brightness: number;
    /** Couleur du voile atmosphérique (chaude au couchant, froide la nuit). */
    hazeColor: number;
    /** Opacité du voile (0..1). */
    haze: number;
    /** Part du traitement appliquée à Moshi (arbitre au second plan, à garder lisible). */
    moshi: number;
    /** Résolution du fond en combat, relative à celle des menus (< 1 = plus doux, moins coûteux). */
    resolution: number;
  };
  terrain: {
    /** Couleur et opacité de l'ombre portée du terrain sur le décor. */
    shadowColor: number;
    shadowAlpha: number;
    /** Décalage de l'ombre (px monde). */
    shadowOffset: [number, number];
    /** Liseré d'encre le long des bords de cratères (px monde, 0 = aucun). */
    craterRim: number;
    craterRimColor: string;
  };
  cats: {
    /** Contour autour des chats (px monde, 0 = aucun). */
    outline: number;
    outlineColor: number;
    outlineAlpha: number;
    /** Ombre ovale au sol sous le chat (opacité, 0 = aucune). */
    groundShadow: number;
  };
}

const INK = 0x1b1b2f;

const BASE: ArenaLook = {
  bg: { saturation: 0.75, contrast: 0.85, brightness: 1, hazeColor: 0xffffff, haze: 0.2, moshi: 0.35, resolution: 0.7 },
  terrain: { shadowColor: INK, shadowAlpha: 0.45, shadowOffset: [10, 16], craterRim: 4, craterRimColor: 'rgba(27, 27, 47, 0.9)' },
  cats: { outline: 4, outlineColor: 0xfff8ec, outlineAlpha: 1, groundShadow: 0.35 },
};

export const ARENA_LOOK: Record<string, ArenaLook> = {
  // Couchant : voile pêche, fond un peu éclairci (le terrain est brun foncé)
  'shrine-torii': {
    ...BASE,
    bg: { ...BASE.bg, saturation: 0.78, contrast: 0.8, brightness: 1.02, hazeColor: 0xf6c7b0, haze: 0.24 },
  },
  // Nuit néon : fond assombri et refroidi, néons du fond éteints (les toits jouables restent vifs)
  'neo-shibuya': {
    ...BASE,
    bg: { ...BASE.bg, saturation: 0.45, contrast: 0.7, brightness: 0.78, hazeColor: 0x2a2552, haze: 0.42 },
    terrain: { ...BASE.terrain, shadowColor: 0x07060f, shadowAlpha: 0.7, shadowOffset: [8, 14] },
  },
  // Neige : voile bleu pâle, les rochers du fond s'effacent derrière les rochers jouables
  'onsen-volcan': {
    ...BASE,
    bg: { ...BASE.bg, saturation: 0.62, contrast: 0.72, brightness: 1.03, hazeColor: 0xe4eefa, haze: 0.36 },
    terrain: { ...BASE.terrain, shadowColor: 0x1d2550, shadowAlpha: 0.5 },
  },
  // Intérieur chaud : cartons et coussins du fond passés sous un voile crème
  'moshi-salon': {
    ...BASE,
    bg: { ...BASE.bg, saturation: 0.62, contrast: 0.72, brightness: 0.97, hazeColor: 0xf3dfbf, haze: 0.36 },
    terrain: { ...BASE.terrain, shadowColor: 0x3a1f14, shadowAlpha: 0.55 },
  },
};

export function arenaLook(id: string | null | undefined): ArenaLook {
  return (id && ARENA_LOOK[id]) || BASE;
}
