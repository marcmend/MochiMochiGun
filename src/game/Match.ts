import { BASKET_POOL } from '../config/weapons';
import { JUDGMENTS, type JudgmentDef } from '../config/judgments';
import { JUDGMENT_EVERY_ROUNDS, SAKURA_MAX } from '../config/constants';
import type { Cat } from './Cat';

export interface TurnInfo {
  cat: Cat;
  round: number;
  wind: number;
  /** Jugement à rendre avant ce tour (début d'un nouveau tour de table). */
  judgment: JudgmentDef | null;
  weapons: string[];
}

/**
 * Règles du tour par tour, sans rendu : ordre de jeu, tours de table, vent, Jugements, victoire.
 * Gardé indépendant de Phaser pour pouvoir tourner plus tard côté serveur (Colyseus).
 */
export class Match {
  round = 1;
  wind = 0;
  private turnIdx = -1;
  private siesteRound = -1;
  private lastJudgment: string | null = null;

  constructor(readonly cats: Cat[], private rng: () => number = Math.random) {}

  get alive() {
    return this.cats.filter((c) => c.alive);
  }

  get current(): Cat | null {
    return this.cats[this.turnIdx] ?? null;
  }

  get winner(): Cat | null {
    const a = this.alive;
    return a.length === 1 ? a[0] : null;
  }

  get over() {
    return this.alive.length <= 1;
  }

  nextTurn(): TurnInfo {
    const n = this.cats.length;
    let idx = this.turnIdx;
    let wrapped = this.turnIdx === -1;
    for (let i = 0; i < n; i++) {
      idx = (idx + 1) % n;
      if (idx === 0 && this.turnIdx !== -1) wrapped = true;
      if (this.cats[idx].alive) break;
    }
    const newRound = wrapped && this.turnIdx !== -1;
    this.turnIdx = idx;
    if (newRound) this.round++;

    let judgment: JudgmentDef | null = null;
    if (newRound && (this.round - 1) % JUDGMENT_EVERY_ROUNDS === 0) {
      const pool = JUDGMENTS.filter((j) => j.id !== this.lastJudgment);
      judgment = pool[Math.floor(this.rng() * pool.length)];
      this.lastJudgment = judgment.id;
      if (judgment.id === 'sieste') this.siesteRound = this.round;
    }

    this.wind = this.siesteRound === this.round ? 0 : Math.round((this.rng() * 2 - 1) * 10);

    const cat = this.cats[idx];
    return { cat, round: this.round, wind: this.wind, judgment, weapons: this.weaponsFor(cat) };
  }

  private weaponsFor(cat: Cat): string[] {
    const pool = [...BASKET_POOL];
    const pick = () => pool.splice(Math.floor(this.rng() * pool.length), 1)[0];
    const list = [cat.def.signature, pick(), pick()];
    if (cat.sakura >= SAKURA_MAX) list.push(cat.def.ultimate);
    return list;
  }

  /** Le chat à qui Moshi en veut : le plus d'Omamori, puis le plus de PV. */
  leader(): Cat | null {
    const a = [...this.alive].sort((x, y) => y.omamori - x.omamori || y.hp - x.hp);
    return a[0] ?? null;
  }
}
