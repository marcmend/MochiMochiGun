import type { SfxId } from '../audio/sfx';

/** Coût d'un coup au corps à corps (Ki = endurance de déplacement du tour). */
export const MELEE_KI = 40;

/**
 * Attaque au corps à corps propre à chaque chat : une fois par tour, ne termine pas le tour.
 * Le coup part devant le chat (sens `facing`) et touche le premier adversaire à portée.
 * Recul : BASE_KNOCK × knock × knockMul() / poids, orienté par (kx, −ky) dans le sens du coup.
 */
export interface MeleeDef {
  name: string;
  nameJp: string;
  /** Dégâts d'un coup (avant damageTaken de la cible). */
  damage: number;
  /** Nombre de coups enchaînés (Bengal : 3). */
  hits?: number;
  /** Écart entre deux coups enchaînés (ms). */
  hitGap?: number;
  /** Portée devant le chat (px monde, mesurée entre les deux chats). */
  reach: number;
  /** Multiplicateur de recul (comme WeaponDef.knock). */
  knock: number;
  /** Direction du recul : part horizontale (dans le sens du coup) et part verticale (vers le haut). */
  kx: number;
  ky: number;
  /** Ragdoll : la cible est agrippée et projetée DERRIÈRE l'attaquante, par-dessus l'épaule. */
  throwBehind?: boolean;
  /** Onomatopée d'impact et sa couleur. */
  ono: string;
  color: string;
  /** Son d'impact (sons existants, relayés en ligne). */
  sfx: SfxId;
  /** Kanji du sceau sur le bouton dessiné par défaut (placeholder). */
  glyph: string;
  /** Persan : paillettes ; Sphynx : éclair violet de malédiction (sans malédiction réelle). */
  extra?: 'sparkles' | 'curse-flash' | 'yarn' | 'claws' | 'hug';
}

export const MELEE: Record<string, MeleeDef> = {
  'maine-coon': {
    name: 'Lariat Pelote', nameJp: '毛玉ラリアット', damage: 12, reach: 80, knock: 1.5, kx: 1, ky: 0.6,
    ono: 'ドスン!', color: '#F2C14E', sfx: 'impact-pelote', glyph: '毛', extra: 'yarn',
  },
  siamese: {
    name: 'Coup de crosse', nameJp: '銃床打ち', damage: 10, reach: 95, knock: 1.0, kx: 1, ky: 0.55,
    ono: 'ガツン!', color: '#6EC6FF', sfx: 'impact-daruma', glyph: '銃',
  },
  oriental: {
    name: "Gifle d'oreilles", nameJp: '耳ビンタ', damage: 7, reach: 80, knock: 1.9, kx: 1, ky: 0.22,
    ono: 'ペチーン!', color: '#3DDC84', sfx: 'impact-sonic', glyph: '耳',
  },
  bengal: {
    name: 'Triple griffe', nameJp: '三連爪', damage: 5, hits: 3, hitGap: 120, reach: 80, knock: 0.3, kx: 1, ky: 0.5,
    ono: 'シャキーン!', color: '#9BE15D', sfx: 'impact-griffe', glyph: '爪', extra: 'claws',
  },
  'british-shorthair': {
    name: 'Harite', nameJp: '張り手', damage: 10, reach: 80, knock: 2.3, kx: 1, ky: 0.55,
    ono: 'ドスコイ!', color: '#F2C14E', sfx: 'impact-sumo', glyph: '張',
  },
  persian: {
    name: "Gifle à l'éventail", nameJp: '扇子ビンタ', damage: 9, reach: 80, knock: 1.0, kx: 1, ky: 0.55,
    ono: 'パシッ!', color: '#FF8FB1', sfx: 'impact-paillette', glyph: '扇', extra: 'sparkles',
  },
  ragdoll: {
    name: 'Câlin-projection', nameJp: 'ぎゅっ投げ', damage: 10, reach: 80, knock: 1.1, kx: 0.9, ky: 1.6,
    throwBehind: true, ono: 'ぎゅっ!', color: '#FF8FB1', sfx: 'impact-harpon', glyph: '投', extra: 'hug',
  },
  sphynx: {
    name: "Coup d'Ankh", nameJp: 'アンク突き', damage: 9, reach: 80, knock: 1.15, kx: 0.3, ky: 1.25,
    ono: 'バシッ!', color: '#B59CFF', sfx: 'impact-ankh', glyph: '☥', extra: 'curse-flash',
  },
};

/** Coup par défaut (chat inconnu). */
export const MELEE_DEFAULT: MeleeDef = {
  name: 'Patte', nameJp: '猫パンチ', damage: 8, reach: 80, knock: 1, kx: 1, ky: 0.55,
  ono: 'バシッ!', color: '#F2C14E', sfx: 'impact-pelote', glyph: '拳',
};

export const meleeOf = (catId: string): MeleeDef => MELEE[catId] ?? MELEE_DEFAULT;
