/**
 * Bonus de trajectoire (« trick shots ») : plus un tir est difficile, plus il retire de PV.
 *
 * Multiplicateur final = min(MAX_MUL, 1 + somme des bonus déclenchés).
 * Un tir direct simple garde ×1. Les bonus ne s'appliquent qu'aux adversaires (jamais au tireur)
 * et seulement si le chat est près du point d'impact (dégâts de zone ≥ MIN_FALL × dégâts max).
 * Distances en px monde (monde = 2560 × 1080), temps en secondes.
 */
export const TRICKSHOT = {
  /** Plafond du multiplicateur de difficulté. */
  MAX_MUL: 2.0,
  /** Proportion minimale des dégâts max (proximité de l'explosion) pour profiter des bonus. */
  MIN_FALL: 0.45,

  /**
   * 天空 Tir du ciel : apogée très haute au-dessus du point de tir puis retombée presque verticale.
   * La hauteur se mesure en fraction de l'apogée maximale de l'arme (tir vertical à pleine puissance :
   * vitesse² / (2 × gravité)), pour que chaque gun puisse y prétendre. Le plus haut palier atteint compte.
   */
  sky: {
    /** Hauteur minimale absolue (px au-dessus du canon), quelle que soit l'arme. */
    minRise: 250,
    tiers: [
      { ratio: 0.55, bonus: 0.3, jp: '高弾', fr: 'Tir en cloche' },
      { ratio: 0.75, bonus: 0.5, jp: '天空', fr: 'Tir du ciel' },
      { ratio: 0.92, bonus: 0.75, jp: '超天空', fr: 'Tombé des étoiles' },
    ],
    /** Retombée « verticale » : |vx| ≤ STEEP × vy à l'impact (0.7 ≈ 55° sous l'horizontale). */
    steep: 0.7,
  },

  /** 跳弾 Ricochet : touche après au moins un rebond sur le décor. */
  ricochet: { perBounce: 0.3, max: 0.6, jp: '跳弾', fr: 'Ricochet' },

  /** 遠距離 Longue portée : distance horizontale entre le canon et l'impact. */
  range: {
    tiers: [
      { dist: 900, bonus: 0.2, jp: '遠距離', fr: 'Longue portée' },
      { dist: 1500, bonus: 0.35, jp: '超遠距離', fr: 'Bout du monde' },
    ],
  },

  /** 風読み Lecture du vent : le vent a dévié le tir d'au moins `drift` px et il touche quand même. */
  wind: { drift: 120, bonus: 0.25, bigDrift: 300, bigBonus: 0.4, jp: '風読み', fr: 'Lecture du vent' },

  /** 滞空 Long vol : temps de vol avant l'impact. */
  hang: { time: 2.6, bonus: 0.15, jp: '滞空', fr: 'Long vol' },
} as const;

export interface TrickResult {
  /** Multiplicateur appliqué aux dégâts (1 = tir simple). */
  mul: number;
  /** Libellés prêts à afficher, ex. « 天空! Tir du ciel ×1.5 ». */
  labels: string[];
}

/** Mesures d'une trajectoire au moment de l'impact. */
export interface FlightStats {
  /** Hauteur de l'apogée au-dessus du point de tir (px, ≥ 0). */
  rise: number;
  /** Apogée maximale possible pour cette arme (px). */
  maxRise: number;
  /** Distance horizontale canon → impact (px). */
  dist: number;
  /** Temps de vol (s). */
  time: number;
  /** Rebonds effectués. */
  bounces: number;
  /** Déviation horizontale due au vent (px, signée). */
  drift: number;
  /** Vitesse à l'impact (ou à l'atterrissage pour une arme qui roule). */
  vx: number;
  vy: number;
}

const fmt = (b: number) => `×${(1 + b).toFixed(2).replace(/0$/, '').replace(/\.0$/, '')}`;

/** Calcule le multiplicateur de difficulté et les bonus nommés d'une trajectoire. */
export function evalTrickShot(s: FlightStats): TrickResult {
  const T = TRICKSHOT;
  const found: Array<{ bonus: number; jp: string; fr: string }> = [];

  const steep = s.vy > 0 && Math.abs(s.vx) <= s.vy * T.sky.steep;
  if (steep && s.rise >= T.sky.minRise && s.maxRise > 0) {
    const ratio = s.rise / s.maxRise;
    const tier = [...T.sky.tiers].reverse().find((t) => ratio >= t.ratio);
    if (tier) found.push(tier);
  }

  if (s.bounces > 0) {
    const b = Math.min(T.ricochet.max, T.ricochet.perBounce * s.bounces);
    found.push({ bonus: b, jp: s.bounces > 1 ? `${T.ricochet.jp}×${s.bounces}` : T.ricochet.jp, fr: T.ricochet.fr });
  }

  const range = [...T.range.tiers].reverse().find((t) => s.dist >= t.dist);
  if (range) found.push(range);

  const drift = Math.abs(s.drift);
  if (drift >= T.wind.drift) {
    found.push({ bonus: drift >= T.wind.bigDrift ? T.wind.bigBonus : T.wind.bonus, jp: T.wind.jp, fr: T.wind.fr });
  }

  if (s.time >= T.hang.time) found.push(T.hang);

  const mul = Math.min(T.MAX_MUL, 1 + found.reduce((n, f) => n + f.bonus, 0));
  return { mul, labels: found.map((f) => `${f.jp}! ${f.fr} ${fmt(f.bonus)}`) };
}
