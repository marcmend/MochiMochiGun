/** Résolution logique (paysage). Le mode EXPAND élargit jusqu'au 21:9. */
export const GAME_W = 1280;
export const GAME_H = 720;

/** Taille du monde d'une arène (cf. brief art §6.2). */
export const WORLD_W = 2560;
export const WORLD_H = 1080;

/** Ligne de la mer : en dessous, c'est l'éjection. */
export const SEA_Y = WORLD_H - 40;
/** Marge hors des bords gauche/droite avant éjection. */
export const OUT_MARGIN = 160;

export const GRAVITY = 900; // px/s²
export const WIND_ACCEL = 9; // px/s² par unité de vent (-10..10)
export const MAX_STEP_UP = 14; // px franchissables en marchant

export const TURN_TIME = 30; // s
export const OMAMORI_PER_PLAYER = 3;
/** PV d'une vie (un Omamori). Les armes font ~6 à 32 dégâts : 4 à 8 coups par vie. */
export const MAX_HP = 100;
export const SAKURA_MAX = 100;
export const JUDGMENT_EVERY_ROUNDS = 3;

/** Les assets sont livrés en @2x : on les affiche à 0.5. */
export const ASSET_SCALE = 0.5;

export const PALETTE = {
  ink: 0x1b1b2f,
  washi: 0xf5ebdc,
  vermilion: 0xe63a2e,
  sakura: 0xff8fb1,
  gold: 0xf2c14e,
  indigo: 0x2e3a87,
  matcha: 0x7fb069,
  neon: 0x3ee6ff,
} as const;

export const CSS = {
  ink: '#1B1B2F',
  washi: '#F5EBDC',
  vermilion: '#E63A2E',
  sakura: '#FF8FB1',
  gold: '#F2C14E',
  indigo: '#2E3A87',
  matcha: '#7FB069',
} as const;

/** Nombre maximal de joueurs dans une partie (Pass & Play et en ligne). */
export const MAX_PLAYERS = 8;
/**
 * Couleurs des joueurs, dans l'ordre des places (0 = joueur 1 / hôte). 8 couleurs distinctes :
 * les 6 d'origine puis orange et turquoise (lisibles sur les 4 arènes, cernées d'encre).
 */
export const PLAYER_COLORS = [0xe63a2e, 0x2f80ed, 0x27ae60, 0xf2c14e, 0x9b51e0, 0xff8fb1, 0xff8a3d, 0x2ec4b6];
export const PLAYER_CSS = ['#E63A2E', '#2F80ED', '#27AE60', '#F2C14E', '#9B51E0', '#FF8FB1', '#FF8A3D', '#2EC4B6'];
/**
 * Nom de chaque couleur = suffixe des fichiers du kit HUD (ui/hud/player-card_<nom>.png, marker_<nom>.png,
 * offscreen_<nom>.png). orange et teal ne sont pas encore livrés : repli teinté (cf. hudColorKey).
 */
export const PLAYER_COLOR_NAMES = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange', 'teal'] as const;

export const FONT = {
  title: '"Dela Gothic One", sans-serif',
  brush: '"Yuji Syuku", serif',
  ui: '"M PLUS Rounded 1c", sans-serif',
} as const;
