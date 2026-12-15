export type WeaponBehavior =
  | 'explode'   // explose au premier contact
  | 'bounce'    // rebondit N fois sur le décor
  | 'roll'      // roule au sol puis explose
  | 'gust'      // bourrasque sans dégât
  | 'sticky'    // colle les chats touchés
  | 'sonic'     // onde de choc : peu de dégâts, gros recul
  | 'ray'       // rayon instantané qui traverse le décor
  | 'cone'      // onde en cône depuis le tireur, sans projectile
  | 'sumo'      // le tireur monte dans le boulet et s'écrase avec lui (Canon Sumo)
  | 'harpoon';  // harpon : agrippe le chat touché et l'attire vers le tireur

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
  /** Rafale en éventail régulier (plombs simultanés) au lieu d'une dispersion aléatoire. */
  fan?: boolean;
  /** Durée de vie (s) : au-delà le projectile s'évanouit sans exploser (courte portée). */
  life?: number;
  /** Couleur de l'explosion (défaut : orange). */
  boomColor?: number;
  /** Après la salve : repousse tous les adversaires loin du tireur (multiplicateur de recul). */
  pushAll?: number;
  /** Malédiction : inverse le vent au tir et les contrôles des adversaires pendant leur prochain tour. */
  curse?: boolean;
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
  'lance-grenades-croquettes': W({
    id: 'lance-grenades-croquettes', name: 'Lance-grenades Croquettes', nameJp: 'カリカリ擲弾筒', kind: 'signature',
    behavior: 'bounce', radius: 54, damage: 26, knock: 1.05, speed: 860, gravityScale: 1.2, windScale: 1,
    bounces: 1, color: 0xc98a4b, size: 11, muzzle: 'normal',
  }),
  'pistolets-paillettes': W({
    id: 'pistolets-paillettes', name: 'Pistolets à paillettes', nameJp: 'キラキラ双銃', kind: 'signature',
    behavior: 'explode', radius: 24, damage: 12, knock: 0.6, speed: 1250, gravityScale: 0.75, windScale: 0.6,
    shots: 2, shotDelay: 0.14, spread: 0.025, color: 0xf2c14e, size: 6, muzzle: 'magic', boomColor: 0xf2c14e,
  }),
  'fusil-plumeau': W({
    id: 'fusil-plumeau', name: 'Fusil à pompe Plumeau', nameJp: 'はたきショットガン', kind: 'signature',
    behavior: 'explode', radius: 22, damage: 6, knock: 0.24, speed: 900, gravityScale: 1, windScale: 1.2,
    shots: 5, shotDelay: 0, spread: 0.3, fan: true, life: 0.55, color: 0xff8fb1, size: 8, muzzle: 'feather', boomColor: 0xffd1e0,
  }),
  'blaster-ankh': W({
    id: 'blaster-ankh', name: 'Blaster Ankh', nameJp: 'アンク・ブラスター', kind: 'signature',
    behavior: 'explode', radius: 50, damage: 24, knock: 1.0, speed: 820, gravityScale: 0.4, windScale: 1.4,
    color: 0x9b5de5, size: 12, muzzle: 'magic', boomColor: 0x9b5de5,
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
  'canon-sumo': W({
    id: 'canon-sumo', name: 'Canon Sumo', nameJp: '相撲大砲', kind: 'ultimate',
    behavior: 'sumo', radius: 100, damage: 42, knock: 1.9, speed: 1000, gravityScale: 1, windScale: 0.5,
    color: 0x8a97a8, size: 26, muzzle: 'normal',
  }),
  'revolver-imperial': W({
    id: 'revolver-imperial', name: 'Revolver Impérial', nameJp: '皇帝リボルバー', kind: 'ultimate',
    behavior: 'explode', radius: 30, damage: 7, knock: 0.7, speed: 1350, gravityScale: 0.6, windScale: 0.4,
    shots: 6, shotDelay: 0.1, spread: 0.05, pushAll: 1.1, color: 0xf2c14e, size: 7, muzzle: 'magic', boomColor: 0xf2c14e,
  }),
  'harpon-calin': W({
    id: 'harpon-calin', name: 'Harpon-Câlin', nameJp: 'ぎゅっと銛', kind: 'ultimate',
    behavior: 'harpoon', radius: 36, damage: 30, knock: 1.0, speed: 1500, gravityScale: 0.35, windScale: 0.15,
    color: 0xff8fb1, size: 10, muzzle: 'normal',
  }),
  'canon-des-momies': W({
    id: 'canon-des-momies', name: 'Canon des Momies', nameJp: 'ミイラ砲', kind: 'ultimate',
    behavior: 'explode', radius: 70, damage: 30, knock: 1.3, speed: 900, gravityScale: 0.8, windScale: 1,
    curse: true, color: 0xd9c79a, size: 16, muzzle: 'magic', boomColor: 0xb59cff,
  }),
};

/** Guns du panier disponibles dans le prototype. */
export const BASKET_POOL = ['kunai-gun', 'lance-daruma', 'canon-tengu', 'mochi-blaster'];
