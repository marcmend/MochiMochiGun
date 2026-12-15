/**
 * Protocole réseau du mode en ligne (partagé entre le client et server/index.ts).
 * Types uniquement : ce fichier ne doit rien importer ni rien exécuter.
 *
 * Architecture « hôte autoritaire » :
 * - le serveur WebSocket ne gère que les salons (code, joueurs, lancement) et relaie les messages ;
 * - le téléphone du créateur du salon (l'hôte) fait tourner la vraie simulation ;
 * - les autres téléphones envoient leurs commandes à l'hôte et affichent l'état qu'il diffuse.
 */

export const NET_DEFAULT_PORT = 2567;
export const ROOM_MAX_PLAYERS = 4;
export const ROOM_MIN_PLAYERS = 2;
export const NAME_MAX = 12;

export interface LobbyPlayer {
  id: string;
  name: string;
  catId: string;
  /** Place autour de la table (0 = hôte). Donne l'ordre de jeu et la couleur. */
  seat: number;
  /** [média] Kawaii Cam activée sur ce téléphone. */
  cam?: boolean;
  /** [média] Micro du chat vocal ouvert. */
  mic?: boolean;
}

export interface RoomInfo {
  code: string;
  hostId: string;
  started: boolean;
  players: LobbyPlayer[];
  /** Adresses IPv4 du réseau local de la machine serveur (pour le QR code). */
  lan: string[];
}

// ---------------------------------------------------------------------------
// Client → serveur
// ---------------------------------------------------------------------------

export type ClientMsg =
  | { t: 'create'; name: string; catId: string }
  | { t: 'join'; code: string; name: string; catId: string }
  | { t: 'profile'; name: string; catId: string }
  | { t: 'start' }
  | { t: 'leave' }
  /** Relais d'un message de jeu : vers l'hôte, ou de l'hôte vers tous les autres. */
  | { t: 'game'; to: 'host' | 'others'; d: GameMsg }
  /** [média] État caméra / micro de ce joueur (affiché dans le salon et utilisé pour la bulle Kawaii Cam). */
  | { t: 'media'; cam: boolean; mic: boolean }
  /** [média] Signalisation WebRTC vers un autre joueur du salon (relayée telle quelle). */
  | { t: 'rtc'; to: string; d: RtcSignal };

// ---------------------------------------------------------------------------
// Serveur → client
// ---------------------------------------------------------------------------

export type ErrorCode = 'not-found' | 'full' | 'started' | 'bad-request' | 'not-host' | 'too-few';

export type ServerMsg =
  | { t: 'room'; room: RoomInfo; you: string }
  | { t: 'start'; room: RoomInfo }
  | { t: 'game'; from: string; seat: number; d: GameMsg }
  | { t: 'left'; id: string; seat: number; name: string }
  | { t: 'closed'; reason: 'host-left' }
  /** [média] Signalisation WebRTC venant d'un autre joueur du salon. */
  | { t: 'rtc'; from: string; d: RtcSignal }
  | { t: 'error'; code: ErrorCode; message: string };

// ---------------------------------------------------------------------------
// [média] Chat vocal + Kawaii Cam : WebRTC pair-à-pair (maillage complet entre les téléphones
// du salon). Le serveur ne fait que relayer cette signalisation : le son et l'image (déjà
// détourée et filtrée sur le téléphone) passent directement d'un téléphone à l'autre.
// ---------------------------------------------------------------------------

/** Candidat ICE (copie de RTCIceCandidateInit, sans dépendre des types DOM côté serveur). */
export interface RtcIce {
  candidate: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
  usernameFragment?: string | null;
}

export type RtcSignal =
  | { k: 'offer'; sdp: string }
  | { k: 'answer'; sdp: string }
  | { k: 'ice'; c: RtcIce | null };

// ---------------------------------------------------------------------------
// Messages de jeu (relayés tels quels par le serveur)
// ---------------------------------------------------------------------------

export type NetInput =
  | { a: 'walk'; d: -1 | 0 | 1 }
  | { a: 'jump' }
  /** Coup au corps à corps (une fois par tour). */
  | { a: 'melee' }
  | { a: 'weapon'; id: string }
  | { a: 'skip' }
  | { a: 'aim'; ang: number; pw: number }
  | { a: 'fire'; ang: number; pw: number };

/**
 * État d'un chat : [x, y, vx, vy, drapeaux, pv, omamori, sakura, englué, ki, visée, marche, gun].
 * Drapeaux : 1 au sol, 2 projeté, 4 parachute, 8 éliminé, 16 mort en cours (chute « à la Mario »),
 * 32 dans le boulet du Canon Sumo, 64 maudit par les momies (contrôles inversés).
 */
export type CatSnap = [number, number, number, number, number, number, number, number, number, number, number, number, string];

/** Projectile affiché : [id, arme, x, y, rotation]. */
export type ProjSnap = [number, string, number, number, number];

export interface Snap {
  /** État de la machine du combat (cf. BattleScene). */
  st: string;
  /** Minuteur du tour (s). */
  tm: number;
  w: number;
  rd: number;
  /** Index du chat actif (-1 si aucun). */
  cur: number;
  /** Arme choisie par le joueur actif. */
  wp: string;
  cats: CatSnap[];
  pr: ProjSnap[];
  /** Coup au corps à corps déjà donné ce tour (1) : grise le bouton chez le joueur actif. */
  ml?: number;
}

export type NetEvent =
  /** Appel d'effet visuel (Fx) rejoué tel quel chez les autres. */
  | { k: 'fx'; m: string; a: unknown[] }
  /** Cratère : rejoué à l'identique pour que tous les terrains restent les mêmes. */
  | { k: 'carve'; x: number; y: number; r: number }
  | { k: 'turn'; cur: number; rd: number; w: number; wps: string[]; j: string | null }
  | { k: 'banner'; cur: number }
  | { k: 'play' }
  | { k: 'resolve' }
  | { k: 'cutin'; i: number; w: string }
  /** Perte d'un Omamori : éjection, ou K.O. (PV à 0, `ko`), ou départ du joueur (`left`). */
  | { k: 'ring'; i: number; om: number; elim: boolean; left?: boolean; ko?: boolean }
  | { k: 'shoot'; i: number }
  /** Coup au corps à corps du chat i : animation de durée d (s). */
  | { k: 'melee'; i: number; d: number }
  | { k: 'over'; ranking: { name: string; catId: string; index: number }[] };

export type GameMsg =
  /** Hôte → autres, ~20 fois par seconde. `mid` identifie la manche, `ht` l'horloge de l'hôte (ms). */
  | { k: 'tick'; mid: string; ht: number; s: Snap; e: NetEvent[] }
  /** Autre → hôte : ma scène de combat est prête (renvoyé jusqu'à réception du premier tick). */
  | { k: 'ready' }
  /** Autre → hôte : commande du joueur actif. */
  | { k: 'in'; i: NetInput };
