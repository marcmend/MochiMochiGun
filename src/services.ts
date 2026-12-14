import type { Background3D } from './three/Background3D';

/** Services partagés entre les scènes. */
export const services: { bg3d: Background3D | null } = { bg3d: null };

export interface SetupPlayer {
  name: string;
  catId: string;
}

/** Réglages d'une partie, transmis de la sélection au combat. */
export interface MatchSetup {
  players: SetupPlayer[];
  arenaId: string;
}
