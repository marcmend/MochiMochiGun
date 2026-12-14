/**
 * Serveur de salons du mode en ligne de Moshi Moshi Gun.
 *
 * Rôle volontairement minimal : créer/rejoindre des salons par code, tenir la liste des joueurs,
 * lancer la partie et RELAYER les messages de jeu. La simulation tourne sur le téléphone de l'hôte
 * (créateur du salon) : le serveur ne connaît ni la physique ni les règles.
 *
 * Lancement : `npm run server` (écoute sur 0.0.0.0:2567, ou MMG_PORT).
 * Node ≥ 22.18 exécute ce fichier TypeScript directement (suppression des types).
 */
import { WebSocketServer, WebSocket } from 'ws';
import { networkInterfaces } from 'node:os';
import { randomBytes } from 'node:crypto';
import type { ClientMsg, ErrorCode, LobbyPlayer, RoomInfo, ServerMsg } from '../src/net/protocol.ts';

const PORT = Number(process.env.MMG_PORT ?? 2567);
const HOST = process.env.MMG_HOST ?? '0.0.0.0';
// Valeurs reprises de protocol.ts (import de types seulement, pour rester exécutable sans build)
const ROOM_MAX_PLAYERS = 4;
const ROOM_MIN_PLAYERS = 2;
const NAME_MAX = 12;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O (confusion avec 1 et 0)

interface Member {
  id: string;
  ws: WebSocket;
  name: string;
  catId: string;
  seat: number;
  cam: boolean;
  mic: boolean;
}

interface Room {
  code: string;
  hostId: string;
  started: boolean;
  members: Member[];
}

interface Conn {
  id: string;
  room: Room | null;
  alive: boolean;
}

const rooms = new Map<string, Room>();
const conns = new Map<WebSocket, Conn>();

function lanAddresses(): string[] {
  const out: string[] = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  }
  return out;
}

function newCode(): string {
  for (;;) {
    let code = '';
    const bytes = randomBytes(4);
    for (let i = 0; i < 4; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    if (!rooms.has(code)) return code;
  }
}

function cleanName(v: unknown, fallback: string): string {
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, NAME_MAX) : '';
  return s || fallback;
}

function cleanCat(v: unknown): string {
  return typeof v === 'string' && /^[a-z0-9-]{1,32}$/.test(v) ? v : 'maine-coon';
}

function info(room: Room): RoomInfo {
  return {
    code: room.code,
    hostId: room.hostId,
    started: room.started,
    players: room.members
      .map((m): LobbyPlayer => ({ id: m.id, name: m.name, catId: m.catId, seat: m.seat, cam: m.cam, mic: m.mic }))
      .sort((a, b) => a.seat - b.seat),
    lan: lanAddresses(),
  };
}

function send(ws: WebSocket, msg: ServerMsg) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

function sendError(ws: WebSocket, code: ErrorCode, message: string) {
  send(ws, { t: 'error', code, message });
}

function broadcastRoom(room: Room) {
  const r = info(room);
  for (const m of room.members) send(m.ws, { t: 'room', room: r, you: m.id });
}

function freeSeat(room: Room): number {
  for (let s = 0; s < ROOM_MAX_PLAYERS; s++) if (!room.members.some((m) => m.seat === s)) return s;
  return -1;
}

function leave(ws: WebSocket) {
  const c = conns.get(ws);
  const room = c?.room;
  if (!c || !room) return;
  c.room = null;
  const me = room.members.find((m) => m.id === c.id);
  room.members = room.members.filter((m) => m.id !== c.id);
  if (c.id === room.hostId) {
    // L'hôte fait tourner la partie : sans lui, le salon s'arrête.
    for (const m of room.members) {
      send(m.ws, { t: 'closed', reason: 'host-left' });
      const mc = conns.get(m.ws);
      if (mc) mc.room = null;
    }
    rooms.delete(room.code);
    log(`salon ${room.code} fermé (hôte parti)`);
    return;
  }
  if (me && room.started) {
    for (const m of room.members) send(m.ws, { t: 'left', id: me.id, seat: me.seat, name: me.name });
  }
  if (room.members.length === 0) rooms.delete(room.code);
  else broadcastRoom(room);
  log(`${me?.name ?? c.id} quitte ${room.code}`);
}

function handle(ws: WebSocket, c: Conn, msg: ClientMsg) {
  switch (msg.t) {
    case 'create': {
      leave(ws);
      const room: Room = { code: newCode(), hostId: c.id, started: false, members: [] };
      room.members.push({ id: c.id, ws, name: cleanName(msg.name, 'Joueur 1'), catId: cleanCat(msg.catId), seat: 0, cam: false, mic: false });
      rooms.set(room.code, room);
      c.room = room;
      broadcastRoom(room);
      log(`salon ${room.code} créé`);
      return;
    }
    case 'join': {
      const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
      const room = rooms.get(code);
      if (!room) return sendError(ws, 'not-found', `Salon ${code || '?'} introuvable`);
      if (room.members.some((m) => m.id === c.id)) return broadcastRoom(room);
      if (room.started) return sendError(ws, 'started', 'La partie a déjà commencé');
      const seat = freeSeat(room);
      if (seat < 0) return sendError(ws, 'full', 'Salon complet (4 joueurs)');
      leave(ws);
      room.members.push({ id: c.id, ws, name: cleanName(msg.name, `Joueur ${seat + 1}`), catId: cleanCat(msg.catId), seat, cam: false, mic: false });
      c.room = room;
      broadcastRoom(room);
      log(`${c.id} rejoint ${room.code} (place ${seat})`);
      return;
    }
    case 'profile': {
      const room = c.room;
      const me = room?.members.find((m) => m.id === c.id);
      if (!room || !me || room.started) return;
      me.name = cleanName(msg.name, me.name);
      me.catId = cleanCat(msg.catId);
      broadcastRoom(room);
      return;
    }
    case 'start': {
      const room = c.room;
      if (!room) return;
      if (room.hostId !== c.id) return sendError(ws, 'not-host', "Seul l'hôte peut lancer la partie");
      if (room.members.length < ROOM_MIN_PLAYERS) return sendError(ws, 'too-few', 'Il faut au moins 2 joueurs');
      room.started = true;
      // Places compactées 0..n-1 dans l'ordre d'arrivée : ordre de jeu et couleurs
      room.members.sort((a, b) => a.seat - b.seat).forEach((m, i) => (m.seat = i));
      const r = info(room);
      for (const m of room.members) send(m.ws, { t: 'start', room: r });
      log(`salon ${room.code} : partie lancée (${room.members.length} joueurs)`);
      return;
    }
    case 'leave':
      leave(ws);
      return;
    case 'media': {
      // [média] état caméra / micro, montré aux autres joueurs du salon
      const room = c.room;
      const me = room?.members.find((m) => m.id === c.id);
      if (!room || !me) return;
      const cam = msg.cam === true;
      const mic = msg.mic === true;
      if (me.cam === cam && me.mic === mic) return;
      me.cam = cam;
      me.mic = mic;
      broadcastRoom(room);
      return;
    }
    case 'rtc': {
      // [média] signalisation WebRTC (offre / réponse / candidats ICE) : relais vers UN joueur du même salon.
      // Aucune image ni aucun son ne passe par ici : ils vont directement de téléphone à téléphone.
      const room = c.room;
      if (!room || !room.members.some((m) => m.id === c.id)) return;
      const d = msg.d;
      if (!d || typeof d !== 'object' || !['offer', 'answer', 'ice'].includes(d.k)) return;
      const to = room.members.find((m) => m.id === msg.to);
      if (to) send(to.ws, { t: 'rtc', from: c.id, d });
      return;
    }
    case 'game': {
      const room = c.room;
      const me = room?.members.find((m) => m.id === c.id);
      if (!room || !me || !room.started) return;
      const isHost = room.hostId === c.id;
      const out: ServerMsg = { t: 'game', from: c.id, seat: me.seat, d: msg.d };
      const data = JSON.stringify(out);
      for (const m of room.members) {
        if (m.id === c.id) continue;
        // Les non-hôtes ne parlent qu'à l'hôte ; l'hôte parle à tout le monde.
        if (!isHost && m.id !== room.hostId) continue;
        if (msg.to === 'host' && m.id !== room.hostId) continue;
        if (m.ws.readyState === WebSocket.OPEN) m.ws.send(data);
      }
      return;
    }
  }
}

function log(s: string) {
  console.log(`[mmg-server] ${s}`);
}

const wss = new WebSocketServer({ host: HOST, port: PORT, maxPayload: 256 * 1024 });

wss.on('connection', (ws) => {
  const c: Conn = { id: randomBytes(6).toString('hex'), room: null, alive: true };
  conns.set(ws, c);
  ws.on('pong', () => (c.alive = true));
  ws.on('message', (raw) => {
    let msg: ClientMsg;
    try {
      msg = JSON.parse(String(raw)) as ClientMsg;
    } catch {
      return sendError(ws, 'bad-request', 'JSON invalide');
    }
    if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return sendError(ws, 'bad-request', 'Message invalide');
    handle(ws, c, msg);
  });
  ws.on('close', () => {
    leave(ws);
    conns.delete(ws);
  });
  ws.on('error', () => ws.terminate());
});

// Détection des téléphones disparus (veille, Wi-Fi coupé) : ping toutes les 10 s.
const heartbeat = setInterval(() => {
  for (const [ws, c] of conns) {
    if (!c.alive) {
      ws.terminate();
      continue;
    }
    c.alive = false;
    ws.ping();
  }
}, 10000);

wss.on('listening', () => {
  log(`WebSocket en écoute sur ws://${HOST}:${PORT}`);
  for (const ip of lanAddresses()) log(`  depuis un téléphone (même Wi-Fi) : page https://${ip}:5173/  (salons relayés par Vite sur /ws → ws://localhost:${PORT})`);
});

const stop = () => {
  clearInterval(heartbeat);
  wss.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
