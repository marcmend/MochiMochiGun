import type { NetSession } from '../NetSession';
import type { RtcIce, ServerMsg } from '../protocol';

/**
 * Chat vocal + flux Kawaii Cam : WebRTC pair-à-pair entre les téléphones d'un salon (maillage
 * complet, 2 à 8 joueurs → au plus 7 connexions par téléphone).
 *
 * - Signalisation (offre / réponse / candidats ICE) relayée par le serveur de salons (messages `rtc`).
 * - Le son et l'image vont DIRECTEMENT d'un téléphone à l'autre (réseau local visé ; STUN public
 *   pour trouver un chemin si besoin). Rien n'est enregistré, rien ne part ailleurs que vers le salon.
 * - Chaque connexion porte d'emblée un émetteur audio et un émetteur vidéo (transceivers
 *   « sendrecv ») : activer / couper le micro ou la caméra se fait par replaceTrack, sans renégocier.
 * - Image : seul le joueur actif (ou celui qui réagit) envoie sa Kawaii Cam (KawaiiDirector). Comme il
 *   l'encode une fois par connexion, au-delà de 3 autres joueurs le débit et la cadence par connexion
 *   sont plafonnés (VIDEO_CAP_*) ; le son reste libre (léger, Opus).
 * - Initiateur déterministe : le joueur dont l'identifiant est le plus petit envoie l'offre
 *   (pas de collision d'offres). Une connexion en échec est recréée.
 */

const ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
/** Seuil de niveau audio (0..1, RMS des stats WebRTC) au-dessus duquel on considère que le joueur parle. */
const SPEAK_LEVEL = 0.02;
const SPEAK_HOLD_MS = 400;
/** Au-delà de ce nombre de connexions, l'envoi vidéo est plafonné (le téléphone actif encode une fois par connexion). */
const VIDEO_CAP_PEERS = 3;
const VIDEO_CAP_BITRATE = 300_000; // bit/s par connexion
const VIDEO_CAP_FPS = 20;

interface Peer {
  id: string;
  pc: RTCPeerConnection;
  initiator: boolean;
  audio: RTCRtpSender | null;
  video: RTCRtpSender | null;
  pendingIce: RtcIce[];
  remoteSet: boolean;
  audioEl: HTMLAudioElement;
  videoEl: HTMLVideoElement;
  level: number;
  speakingUntil: number;
  createdAt: number;
  connectedOnce: boolean;
}

export class RtcMesh {
  readonly peers = new Map<string, Peer>();
  private localAudio: MediaStreamTrack | null = null;
  private localVideo: MediaStreamTrack | null = null;
  /** Candidats reçus avant la création de la connexion correspondante. */
  private earlyIce = new Map<string, RtcIce[]>();
  private statsTimer = 0;
  private localLevel = 0;
  private localSpeakingUntil = 0;
  private holder: HTMLDivElement | null = null;

  constructor(private session: NetSession) {
    session.on((m) => this.onMsg(m));
    // iOS / Chrome : la lecture du son distant peut exiger un geste ; on réessaie à chaque toucher.
    const unlock = () => this.peers.forEach((p) => void p.audioEl.play().catch(() => undefined));
    document.addEventListener('pointerdown', unlock, { capture: true });
  }

  get myId() {
    return this.session.you;
  }

  /** Aligne les connexions sur la liste des joueurs du salon (à appeler régulièrement). */
  sync() {
    const room = this.session.room;
    const me = this.session.you;
    const others = new Set(room && me ? room.players.filter((p) => p.id !== me).map((p) => p.id) : []);
    for (const [id] of this.peers) if (!others.has(id)) this.drop(id);
    if (!me) return;
    for (const id of others) {
      const p = this.peers.get(id);
      if (p) {
        // Connexion perdue : l'initiateur la recrée (l'autre côté remplace la sienne à la nouvelle offre)
        const st = p.pc.connectionState;
        const stale = st === 'failed' || st === 'closed' || (!p.connectedOnce && performance.now() - p.createdAt > 20000);
        if (stale && p.initiator) {
          this.drop(id);
          void this.offer(id);
        }
        continue;
      }
      if (me < id) void this.offer(id);
    }
    // Niveaux audio : 250 ms jusqu'à 3 connexions, 400 ms au-delà (getStats sur 7 connexions coûte)
    if (this.peers.size && !this.statsTimer) this.statsTimer = window.setInterval(() => void this.pollLevels(), this.peers.size > VIDEO_CAP_PEERS ? 400 : 250);
    if (!this.peers.size && this.statsTimer) {
      clearInterval(this.statsTimer);
      this.statsTimer = 0;
    }
  }

  /** Micro local (null = coupé). */
  setAudioTrack(t: MediaStreamTrack | null) {
    if (t === this.localAudio) return;
    this.localAudio = t;
    if (!t) this.localLevel = 0;
    for (const p of this.peers.values()) void p.audio?.replaceTrack(t).catch(() => undefined);
  }

  /** Flux Kawaii Cam local (déjà détouré et filtré ; null = rien n'est envoyé). */
  setVideoTrack(t: MediaStreamTrack | null) {
    if (t === this.localVideo) return;
    this.localVideo = t;
    for (const p of this.peers.values()) {
      void p.video?.replaceTrack(t).catch(() => undefined);
      if (t) void this.capVideo(p);
    }
  }

  /** 4+ connexions (5 à 8 joueurs) : plafonne débit et cadence de la vidéo envoyée sur cette connexion. */
  private async capVideo(p: Peer) {
    const sender = p.video;
    if (!sender || this.peers.size <= VIDEO_CAP_PEERS) return;
    try {
      const params = sender.getParameters();
      if (!params.encodings?.length) return; // pas encore négociée : rappelé au prochain envoi
      let changed = false;
      for (const e of params.encodings) {
        if (e.maxBitrate !== VIDEO_CAP_BITRATE || e.maxFramerate !== VIDEO_CAP_FPS) {
          e.maxBitrate = VIDEO_CAP_BITRATE;
          e.maxFramerate = VIDEO_CAP_FPS;
          changed = true;
        }
      }
      if (changed) await sender.setParameters(params);
    } catch {
      /* navigateur sans setParameters : tant pis, débit par défaut */
    }
  }

  /** Vidéo reçue d'un joueur (élément <video> muet, hors écran), ou null. */
  remoteVideo(id: string): HTMLVideoElement | null {
    const p = this.peers.get(id);
    if (!p) return null;
    const v = p.videoEl;
    return v.readyState >= 2 && v.videoWidth > 0 ? v : null;
  }

  speaking(id: string): boolean {
    const now = performance.now();
    if (id === this.session.you) return !!this.localAudio && this.localSpeakingUntil > now;
    const p = this.peers.get(id);
    return !!p && p.speakingUntil > now;
  }

  /** Infos de débogage / tests automatisés. */
  debug() {
    return [...this.peers.values()].map((p) => ({
      id: p.id,
      initiator: p.initiator,
      state: p.pc.connectionState,
      ice: p.pc.iceConnectionState,
      level: Math.round(p.level * 1000) / 1000,
      video: p.videoEl.videoWidth ? `${p.videoEl.videoWidth}x${p.videoEl.videoHeight}` : '',
      sendingAudio: !!p.audio?.track,
      sendingVideo: !!p.video?.track,
    }));
  }

  /** Octets audio/vidéo reçus (tests automatisés). */
  async inboundBytes(): Promise<{ audio: number; video: number }> {
    let audio = 0;
    let video = 0;
    for (const p of this.peers.values()) {
      const stats = await p.pc.getStats();
      stats.forEach((s: RTCStats & { kind?: string; bytesReceived?: number }) => {
        if (s.type !== 'inbound-rtp') return;
        if (s.kind === 'audio') audio += s.bytesReceived ?? 0;
        if (s.kind === 'video') video += s.bytesReceived ?? 0;
      });
    }
    return { audio, video };
  }

  closeAll() {
    for (const id of [...this.peers.keys()]) this.drop(id);
  }

  // ---------------------------------------------------------------------------

  private onMsg(m: ServerMsg) {
    if (m.t !== 'rtc') return;
    const d = m.d;
    if (d.k === 'offer') void this.answer(m.from, d.sdp);
    else if (d.k === 'answer') void this.onAnswer(m.from, d.sdp);
    else if (d.k === 'ice') void this.onIce(m.from, d.c);
  }

  private create(id: string, initiator: boolean): Peer {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.setAttribute('playsinline', '');
    const videoEl = document.createElement('video');
    videoEl.autoplay = true;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.setAttribute('playsinline', '');
    this.ensureHolder().append(audioEl, videoEl);
    const p: Peer = {
      id, pc, initiator, audio: null, video: null, pendingIce: [], remoteSet: false,
      audioEl, videoEl, level: 0, speakingUntil: 0, createdAt: performance.now(), connectedOnce: false,
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') p.connectedOnce = true;
    };
    pc.onicecandidate = (e) => {
      const c = e.candidate ? (e.candidate.toJSON() as RtcIce) : null;
      this.session.sendRtc(id, { k: 'ice', c });
    };
    pc.ontrack = (e) => {
      const stream = new MediaStream([e.track]);
      if (e.track.kind === 'audio') {
        audioEl.srcObject = stream;
        void audioEl.play().catch(() => undefined);
      } else {
        videoEl.srcObject = stream;
        void videoEl.play().catch(() => undefined);
      }
    };
    this.peers.set(id, p);
    return p;
  }

  private drop(id: string) {
    const p = this.peers.get(id);
    if (!p) return;
    this.peers.delete(id);
    try {
      p.pc.close();
    } catch {
      /* déjà fermée */
    }
    p.audioEl.srcObject = null;
    p.videoEl.srcObject = null;
    p.audioEl.remove();
    p.videoEl.remove();
  }

  private async offer(id: string) {
    const p = this.create(id, true);
    const a = p.pc.addTransceiver('audio', { direction: 'sendrecv' });
    const v = p.pc.addTransceiver('video', { direction: 'sendrecv' });
    p.audio = a.sender;
    p.video = v.sender;
    try {
      await a.sender.replaceTrack(this.localAudio);
      await v.sender.replaceTrack(this.localVideo);
      const offer = await p.pc.createOffer();
      await p.pc.setLocalDescription(offer);
      if (this.peers.get(id) !== p) return;
      this.session.sendRtc(id, { k: 'offer', sdp: p.pc.localDescription?.sdp ?? offer.sdp ?? '' });
    } catch (e) {
      console.warn('[rtc] offre impossible', e);
    }
  }

  private async answer(from: string, sdp: string) {
    // Nouvelle offre : on repart d'une connexion neuve (première fois, ou l'initiateur a recréé la sienne)
    this.drop(from);
    const p = this.create(from, false);
    try {
      await p.pc.setRemoteDescription({ type: 'offer', sdp });
      p.remoteSet = true;
      for (const t of p.pc.getTransceivers()) {
        t.direction = 'sendrecv';
        if (t.receiver.track.kind === 'audio') {
          p.audio = t.sender;
          await t.sender.replaceTrack(this.localAudio);
        } else {
          p.video = t.sender;
          await t.sender.replaceTrack(this.localVideo);
        }
      }
      const answer = await p.pc.createAnswer();
      await p.pc.setLocalDescription(answer);
      if (this.peers.get(from) !== p) return;
      this.session.sendRtc(from, { k: 'answer', sdp: p.pc.localDescription?.sdp ?? answer.sdp ?? '' });
      await this.flushIce(p);
    } catch (e) {
      console.warn('[rtc] réponse impossible', e);
    }
  }

  private async onAnswer(from: string, sdp: string) {
    const p = this.peers.get(from);
    if (!p || !p.initiator || p.remoteSet) return;
    try {
      await p.pc.setRemoteDescription({ type: 'answer', sdp });
      p.remoteSet = true;
      await this.flushIce(p);
    } catch (e) {
      console.warn('[rtc] réponse refusée', e);
    }
  }

  private async onIce(from: string, c: RtcIce | null) {
    if (!c) return;
    const p = this.peers.get(from);
    if (!p) {
      const q = this.earlyIce.get(from) ?? [];
      q.push(c);
      this.earlyIce.set(from, q.slice(-30));
      return;
    }
    if (!p.remoteSet) {
      p.pendingIce.push(c);
      return;
    }
    await p.pc.addIceCandidate(c).catch(() => undefined);
  }

  private async flushIce(p: Peer) {
    const early = this.earlyIce.get(p.id) ?? [];
    this.earlyIce.delete(p.id);
    const list = [...early, ...p.pendingIce];
    p.pendingIce = [];
    for (const c of list) await p.pc.addIceCandidate(c).catch(() => undefined);
  }

  /** Niveaux audio (qui parle ?) lus dans les statistiques WebRTC, sans toucher au son du jeu. */
  private async pollLevels() {
    const now = performance.now();
    let local = 0;
    for (const p of this.peers.values()) {
      if (p.pc.connectionState !== 'connected') continue;
      const stats = await p.pc.getStats().catch(() => null);
      if (!stats) continue;
      let lvl = 0;
      stats.forEach((s: RTCStats & { kind?: string; audioLevel?: number }) => {
        if (s.type === 'inbound-rtp' && s.kind === 'audio' && typeof s.audioLevel === 'number') lvl = Math.max(lvl, s.audioLevel);
        if (s.type === 'media-source' && s.kind === 'audio' && typeof s.audioLevel === 'number') local = Math.max(local, s.audioLevel);
      });
      p.level = lvl;
      if (lvl > SPEAK_LEVEL) p.speakingUntil = now + SPEAK_HOLD_MS;
    }
    this.localLevel = this.localAudio ? local : 0;
    if (this.localLevel > SPEAK_LEVEL) this.localSpeakingUntil = now + SPEAK_HOLD_MS;
  }

  /** Conteneur invisible des éléments <audio>/<video> distants (doivent être dans le DOM sur iOS). */
  private ensureHolder() {
    if (this.holder) return this.holder;
    const h = document.createElement('div');
    h.id = 'mmg-rtc-media';
    Object.assign(h.style, {
      position: 'fixed', left: '0', top: '0', width: '2px', height: '2px', overflow: 'hidden', opacity: '0.01', pointerEvents: 'none', zIndex: '-1',
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.appendChild(h);
    this.holder = h;
    return h;
  }
}
