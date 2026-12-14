export type WeaponBehavior =
  | 'explode'   // explose au premier contact
  | 'bounce'    // rebondit N fois sur le décor
  | 'roll'      // roule au sol puis explose
  | 'gust'      // bourrasque sans dégât
  | 'sticky'    // colle les chats touchés
  | 'sonic'     // onde de choc : peu de dégâts, gros recul
  | 'ray'       // rayon instantané qui traverse le décor
  | 'cone';     // onde en cône depuis le tireur, sans projectile

export interface WeaponDef {
  id: string;
  name: string;
  nameJp: string;
  kind: 'signature' | 'basket' | 'ultimate';
  behavior: WeaponBehavior;
  /** Rayon d'explosion / de creusement (px monde). */
  radius: number;
  /**
   * PV retirés au centre de l'explosion / par coup direct (un chat a 100 PV par vie).
   * Par projectile pour les rafales. Multiplié par le bonus de trajectoire (src/config/trickshots.ts).
   */
  damage: number;
  /** Multiplicateur de recul. */
  knock: number;
  /** Vitesse de sortie à 100 % de puissance (px/s). */
  speed: number;
  gravityScale: number;
  windScale: number;
  /** Nombre de projectiles et délai entre eux (rafales). */
  shots?: number;
  shotDelay?: number;
  /** Dispersion angulaire (radians) par projectile. */
  spread?: number;
  bounces?: number;
  /** Couleur du placeholder de projectile. */
  color: number;
  /** Taille du projectile placeholder (rayon px). */
  size: number;
  muzzle: 'normal' | 'laser' | 'wool' | 'sonic' | 'feather' | 'magic';
}

const W = (d: WeaponDef) => d;

export const WEAPONS: Record<string, WeaponDef> = {
  // ---------- Signatures ----------
  'bazooka-pelote': W({
    id: 'bazooka-pelote', name: 'Bazooka Pelote', nameJp: '毛玉バズーカ', kind: 'signature',
    behavior: 'explode', radius: 58, damage: 28, knock: 1.15, speed: 900, gravityScale: 1, windScale: 1,
    color: 0xe63a2e, size: 11, muzzle: 'wool',
  }),
  'sniper-laser': W({
    id: 'sniper-laser', name: 'Sniper Laser', nameJp: 'レーザー狙撃', kind: 'signature',
    behavior: 'explode', radius: 26, damage: 24, knock: 0.95, speed: 1500, gravityScale: 0.45, windScale: 0.25,
    color: 0x3ee6ff, size: 6, muzzle: 'laser',
  }),
  'canon-sonique': W({
    id: 'canon-sonique', name: 'Canon Sonique', nameJp: '音波キャノン', kind: 'signature',
    behavior: 'sonic', radius: 30, damage: 9, knock: 1.9, speed: 950, gravityScale: 0.8, windScale: 0.7,
    color: 0x9ef0c8, size: 12, muzzle: 'sonic',
  }),
  'smg-griffes': W({
    id: 'smg-griffes', name: 'SMG Griffes', nameJp: '爪マシンガン', kind: 'signature',
    behavior: 'explode', radius: 22, damage: 10, knock: 0.55, speed: 1150, gravityScale: 0.9, windScale: 0.8,
    shots: 3, shotDelay: 0.12, spread: 0.035, color: 0xf2c14e, size: 6, muzzle: 'normal',
  }),

  // ---------- Panier (bento) ----------
  'kunai-gun': W({
    id: 'kunai-gun', name: 'Kunai Gun', nameJp: 'クナイガン', kind: 'basket',
    behavior: 'bounce', radius: 34, damage: 20, knock: 0.9, speed: 1000, gravityScale: 1, windScale: 0.8,
    bounces: 3, color: 0x2b2b3a, size: 7, muzzle: 'normal',
  }),
  'lance-daruma': W({
    id: 'lance-daruma', name: 'Lance-Daruma', nameJp: 'ダルマ砲', kind: 'basket',
    behavior: 'roll', radius: 70, damage: 30, knock: 1.2, speed: 800, gravityScale: 1, windScale: 1,
    color: 0xd7263d, size: 13, muzzle: 'normal',
  }),
  'canon-tengu': W({
    id: 'canon-tengu', name: 'Canon Tengu', nameJp: '天狗砲', kind: 'basket',
    behavior: 'gust', radius: 380, damage: 0, knock: 2.2, speed: 900, gravityScale: 0.7, windScale: 1.4,
    color: 0xc8f0ff, size: 12, muzzle: 'sonic',
  }),
  'mochi-blaster': W({
    id: 'mochi-blaster', name: 'Mochi Blaster', nameJp: '餅ブラスター', kind: 'basket',
    behavior: 'sticky', radius: 75, damage: 12, knock: 0.35, speed: 900, gravityScale: 1, windScale: 1,
    color: 0xfff5f8, size: 12, muzzle: 'normal',
  }),

  // ---------- Ultimes (Hissatsu) ----------
  'gatling-avalanche': W({
    id: 'gatling-avalanche', name: 'Gatling Avalanche', nameJp: 'ガトリング雪崩', kind: 'ultimate',
    behavior: 'explode', radius: 46, damage: 11, knock: 0.9, speed: 950, gravityScale: 1, windScale: 0.9,
    shots: 8, shotDelay: 0.09, spread: 0.07, color: 0xe63a2e, size: 10, muzzle: 'wool',
  }),
  'railgun-miaou': W({
    id: 'railgun-miaou', name: 'Railgun Miaou', nameJp: 'レールガン・ニャー', kind: 'ultimate',
    behavior: 'ray', radius: 30, damage: 45, knock: 1.7, speed: 0, gravityScale: 0, windScale: 0,
    color: 0x3ee6ff, size: 8, muzzle: 'laser',
  }),
  'mega-nyaa-boom': W({
    id: 'mega-nyaa-boom', name: 'Méga-Nyaa Boom', nameJp: 'メガニャーブーム', kind: 'ultimate',
    behavior: 'cone', radius: 560, damage: 35, knock: 2.6, speed: 0, gravityScale: 0, windScale: 0,
    color: 0x9ef0c8, size: 0, muzzle: 'sonic',
  }),
  'akimbo-sauvage': W({
    id: 'akimbo-sauvage', name: 'Akimbo Sauvage', nameJp: '野生アキンボ', kind: 'ultimate',
    behavior: 'explode', radius: 28, damage: 9, knock: 0.75, speed: 1300, gravityScale: 0.7, windScale: 0.5,
    shots: 8, shotDelay: 0.07, spread: 0.05, color: 0xf2c14e, size: 6, muzzle: 'normal',
  }),
};

/** Guns du panier disponibles dans le prototype. */
export const BASKET_POOL = ['kunai-gun', 'lance-daruma', 'canon-tengu', 'mochi-blaster'];
