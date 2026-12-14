import type Phaser from 'phaser';
import { CATS } from '../config/cats';
import type { MatchSetup } from '../services';
import {
  NAME_MAX, NET_DEFAULT_PORT, type ClientMsg, type GameMsg, type NetEvent, type RoomInfo, type RtcSignal, type ServerMsg, type Snap,
} from './protocol';

/** Infos réseau jointes au MatchSetup d'une partie en ligne (transmises Intro → Battle → Result). */
export interface NetMatchInfo {
  seat: number;
  host: boolean;
}

export type NetSetup = MatchSetup & { net?: NetMatchInfo };

export interface TickMsg {
  k: 'tick';
  mid: string;
  ht: number;
  s: Snap;
  e: NetEvent[];
}

/** Côté hôte : reçoit les messages des autres joueurs pendant le combat. */
export interface HostSink {
  onGame(seat: number, d: GameMsg): void;
  onLeft(seat: number, name: string): void;
}

type Listener = (msg: ServerMsg) => void;

/**
 * Adresse du serveur : ?ws=…, sinon VITE_MMG_WS, sinon :
 * - page en HTTPS (serveur de dev Vite, obligatoire pour la caméra et le micro) : wss://<même origine>/ws,
 *   que Vite relaie vers le serveur de salons (server.proxy dans vite.config.ts) — pas de contenu mixte ;
 * - page en HTTP : ws://<même machine>:2567 en direct.
 */
export function serverUrl(): string {
  const p = new URLSearchParams(location.search).get('ws');
  if (p) return p;
  const env = import.meta.env.VITE_MMG_WS as string | undefined;
  if (env) return env;
  if (location.protocol === 'https:') return `wss://${location.host}/ws`;
  return `ws://${location.hostname || 'localhost'}:${NET_DEFAULT_PORT}`;
}

/**
 * Connexion au serveur de salons (une seule par onglet).
 * Garde l'état du salon, construit le MatchSetup au lancement et route les messages de jeu
 * vers la scène de combat (hôte) ou les met en mémoire tampon (autres joueurs).
 */
export class NetSession {
  game: Phaser.Game | null = null;
  ws: WebSocket | null = null;
  room: RoomInfo | null = null;
  you: string | null = null;
  setup: NetSetup | null = null;

  /** Hôte : scène de combat en cours, à qui passer les commandes reçues. */
  hostSink: HostSink | null = null;
  /** Autres : scène de combat en cours, à qui passer les ticks reçus. */
  clientSink: ((t: TickMsg) => void) | null = null;
  /** Autres : ticks reçus de la manche en cours avant que la scène de combat soit prête. */
  buffered: TickMsg[] = [];
  /** Identifiant de la manche en cours (diffusé par l'hôte). */
  mid: string | null = null;
  /** Dernière manche terminée (on n'en rejoue pas l'état). */
  overMid: string | null = null;

  private listeners = new Set<Listener>();
  private leaving = false;

  get connected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  get isHost() {
    return !!this.room && this.room.hostId === this.you;
  }

  get me() {
    return this.room?.players.find((p) => p.id === this.you) ?? null;
  }

  on(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  connect(): Promise<void> {
    if (this.connected) return Promise.resolve();
    this.close();
    this.leaving = false;
    return new Promise((resolve, reject) => {
      let ws: WebSocket;
      try {
        ws = new WebSocket(serverUrl());
      } catch (e) {
        reject(e);
        return;
      }
      this.ws = ws;
      const timer = setTimeout(() => {
        ws.close();
        reject(new Error('timeout'));
      }, 5000);
      ws.onopen = () => {
        clearTimeout(timer);
        resolve();
      };
      ws.onerror = () => {
        clearTimeout(timer);
        reject(new Error('connexion impossible'));
      };
      ws.onclose = () => {
        clearTimeout(timer);
        if (this.ws !== ws) return;
        this.ws = null;
        const wasIn = !!this.room;
        this.resetRoom();
        if (wasIn && !this.leaving) this.backToMenu('接続が切れた', 'Connexion au salon perdue');
      };
      ws.onmessage = (ev) => {
        let msg: ServerMsg;
        try {
          msg = JSON.parse(String(ev.data)) as ServerMsg;
        } catch {
          return;
        }
        this.handle(msg);
      };
    });
  }

  private send(msg: ClientMsg) {
    if (this.connected) this.ws!.send(JSON.stringify(msg));
  }

  create(name: string, catId: string) {
    this.send({ t: 'create', name, catId });
  }

  join(code: string, name: string, catId: string) {
    this.send({ t: 'join', code: code.toUpperCase(), name, catId });
  }

  profile(name: string, catId: string) {
    this.send({ t: 'profile', name, catId });
  }

  start() {
    this.send({ t: 'start' });
  }

  sendGame(to: 'host' | 'others', d: GameMsg) {
    this.send({ t: 'game', to, d });
  }

  /** [média] Signalisation WebRTC vers un joueur du salon (src/net/rtc/RtcMesh.ts). */
  sendRtc(to: string, d: RtcSignal) {
    this.send({ t: 'rtc', to, d });
  }

  /** [média] Annonce l'état caméra / micro de ce téléphone aux autres joueurs du salon. */
  sendMedia(cam: boolean, mic: boolean) {
    this.send({ t: 'media', cam, mic });
  }

  /** Quitte volontairement le salon et ferme la connexion. */
  leave() {
    if (!this.ws) return;
    this.leaving = true;
    this.send({ t: 'leave' });
    this.close();
  }

  private close() {
    const ws = this.ws;
    this.ws = null;
    this.resetRoom();
    if (ws && ws.readyState <= WebSocket.OPEN) ws.close();
  }

  private resetRoom() {
    this.room = null;
    this.you = null;
    this.setup = null;
    this.hostSink = null;
    this.clientSink = null;
    this.buffered = [];
    this.mid = null;
    this.overMid = null;
  }

  private handle(msg: ServerMsg) {
    switch (msg.t) {
      case 'room':
        this.room = msg.room;
        this.you = msg.you;
        break;
      case 'start':
        this.room = msg.room;
        this.startMatch();
        break;
      case 'game':
        this.onGame(msg.seat, msg.d);
        break;
      case 'left':
        this.hostSink?.onLeft(msg.seat, msg.name);
        break;
      case 'closed':
        this.leaving = true;
        this.close();
        this.backToMenu('部屋が閉じた', "L'hôte a quitté : le salon est fermé");
        break;
      case 'error':
      case 'rtc': // [média] traité par RtcMesh (abonné via on())
        break;
    }
    for (const fn of [...this.listeners]) fn(msg);
  }

  private onGame(seat: number, d: GameMsg) {
    if (this.isHost) {
      if (d.k !== 'tick') this.hostSink?.onGame(seat, d);
      return;
    }
    if (d.k !== 'tick' || d.mid === this.overMid) return;
    if (d.mid !== this.mid) {
      // Nouvelle manche (première, ou « Rejouer » lancé par l'hôte)
      this.mid = d.mid;
      this.buffered = [];
      this.followHostIntoBattle();
    }
    if (d.e.some((e) => e.k === 'over')) this.overMid = d.mid;
    if (this.clientSink) this.clientSink(d);
    else this.buffered.push(d);
  }

  /** L'hôte a relancé une manche alors que ce joueur est sur l'écran de résultats : on le suit. */
  private followHostIntoBattle() {
    const g = this.game;
    if (!g || !this.setup) return;
    const sm = g.scene;
    if (sm.isActive('Battle') || sm.isActive('Intro')) return;
    if (!sm.isActive('Result')) return;
    sm.stop('Result');
    sm.start('Battle', this.setup);
  }

  private startMatch() {
    const room = this.room;
    const me = this.me;
    if (!room || !me) return;
    const players = room.players.map((p) => ({
      name: p.name.slice(0, NAME_MAX),
      catId: CATS.some((c) => c.id === p.catId) ? p.catId : CATS[0].id,
    }));
    this.setup = { players, arenaId: 'shrine-torii', net: { seat: me.seat, host: this.isHost } };
    this.mid = null;
    this.overMid = null;
    this.buffered = [];
    const g = this.game;
    if (!g) return;
    for (const s of g.scene.getScenes(true)) s.scene.stop();
    g.scene.start('Intro', this.setup);
  }

  /** Retour au menu avec un message (hôte parti, connexion perdue…). */
  private backToMenu(jp: string, fr: string) {
    const g = this.game;
    if (!g) return;
    for (const s of g.scene.getScenes(true)) s.scene.stop();
    g.scene.start('Menu', { netMessage: { jp, fr } });
  }
}

export const net = new NetSession();

const NAME_KEY = 'mmg-name';
const CAT_KEY = 'mmg-cat';

/** Profil mémorisé du joueur sur ce téléphone. */
export function loadProfile(): { name: string; catId: string } {
  let name = '';
  let catId = '';
  try {
    name = localStorage.getItem(NAME_KEY) ?? '';
    catId = localStorage.getItem(CAT_KEY) ?? '';
  } catch {
    /* navigation privée */
  }
  if (!name) name = `Neko${Math.floor(100 + Math.random() * 900)}`;
  if (!CATS.some((c) => c.id === catId)) catId = CATS[Math.floor(Math.random() * CATS.length)].id;
  return { name: name.slice(0, NAME_MAX), catId };
}

export function saveProfile(name: string, catId: string) {
  try {
    localStorage.setItem(NAME_KEY, name);
    localStorage.setItem(CAT_KEY, catId);
  } catch {
    /* navigation privée */
  }
}
