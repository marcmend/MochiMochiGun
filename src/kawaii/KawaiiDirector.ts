import type Phaser from 'phaser';
import './kawaii.css';
import { PLAYER_CSS } from '../config/constants';
import { net } from '../net/NetSession';
import { RtcMesh } from '../net/rtc/RtcMesh';
import { KawaiiCam } from './KawaiiCam';
import { KawaiiBubble, type BubbleKind, type SpriteFrame } from './KawaiiBubble';
import type { PresetId } from './KawaiiFilter';
import { loadKawaiiAssets, type KawaiiAssets } from './kawaiiAssets';
import { askMediaPermission, hasMediaConsent } from './permission';
import { cameraGranted, camPref, micGranted, micPref, setCamPref, setMicPref } from './primeCamera';

/**
 * Chef d'orchestre du chat vocal et de la Kawaii Cam.
 *
 * Ne modifie aucune scène : il observe l'état du jeu à chaque image (scène active, chat dont c'est
 * le tour, Omamori / Furie des chats) et en déduit :
 * - quelle bulle afficher (visage filtré du joueur actif ; temps forts : éjection, gros dégâts) ;
 * - quand ce téléphone envoie son flux Kawaii Cam aux autres (uniquement quand SA bulle est à l'écran) ;
 * - les boutons caméra / micro et les indicateurs « qui parle ».
 * Comme tous les téléphones voient le même état de partie, ils prennent tous la même décision.
 */

/** Chat observé (sous-ensemble de game/Cat). */
interface CatLike {
  /** PV restants (système de vies) ; à défaut, Furie (ancien système : monte avec les dégâts). */
  hp?: number;
  furie?: number;
  omamori: number;
  alive: boolean;
  def: { id: string };
  player: { index: number; name: string };
}

/** Scène de combat observée (sous-ensemble de BattleScene). */
interface BattleLike extends Phaser.Scene {
  cats: CatLike[];
  current: CatLike | null;
  state: string;
  net: { seat: number; isHost: boolean } | null;
}

type ReactKind = 'ring' | 'elim' | 'hit' | 'laugh';

interface Reaction {
  cat: number;
  kind: ReactKind;
  until: number;
}

/** Disposition des boutons (coordonnées logiques du jeu). */
export interface MediaLayout {
  cam: [number, number];
  mic: [number, number];
  size: number;
  /** Aperçu de sa propre Kawaii Cam (centre x, y, diamètre). */
  preview?: [number, number, number];
}

const REACT_MS = 2300;
/** Dégâts (PV perdus, ou Furie gagnée) en moins d'une seconde pour déclencher un temps fort. */
const HIT_DAMAGE = 18;
const SEND_TAIL_MS = 1500;
const FALLBACK_TYPE: Record<ReactKind, string> = { ring: 'scream', elim: 'cry', hit: 'shock', laugh: 'laugh' };
const FRAME_FOR: Record<ReactKind, BubbleKind> = { ring: 'burst', elim: 'burst', hit: 'jagged', laugh: 'round' };
const PRESET_FOR: Record<ReactKind, PresetId> = { ring: 'shriek', elim: 'cry', hit: 'shriek', laugh: 'laugh' };
/** Couleur des oreilles / pattes teintables : pelage du chat choisi. */
const FUR: Record<string, string> = { 'maine-coon': '#E0954F', siamese: '#EFE2C8', oriental: '#9A6A4A', bengal: '#E8A93C',
  'british-shorthair': '#8A97A8', persian: '#F4EAD8', ragdoll: '#E9DFD2', sphynx: '#E9B8A8',
};

export class KawaiiDirector {
  readonly mesh = new RtcMesh(net);
  readonly cam = new KawaiiCam();
  camOn = false;
  micOn = false;
  private micStream: MediaStream | null = null;
  private micAutoTried = false;
  private assets: KawaiiAssets | null = null;
  readonly bubble = new KawaiiBubble(() => this.assets);
  private camBtn: HTMLButtonElement;
  private micBtn: HTMLButtonElement;
  private micIco: HTMLImageElement;
  private talk: HTMLDivElement;
  private lobbyLayout: MediaLayout | null = null;
  private busy = false;

  // Observation du combat
  private battleRef: BattleLike | null = null;
  private prev: { hurt: number; om: number; alive: boolean; acc: number; accT: number; hit: boolean }[] = [];
  private reactions: Reaction[] = [];
  private laughUntil = new Map<number, number>();
  private liveUntil = 0;
  private lastSync = 0;
  private lastAnnounce = 0;
  private camNeededAt = 0;
  private fallbackFrames = new Map<string, { frames: SpriteFrame[]; fps: number } | null>();

  constructor(private game: Phaser.Game) {
    void loadKawaiiAssets().then((a) => (this.assets = a));
    this.camBtn = this.makeButton('kc-cam', 'カメラ · Kawaii Cam', () => void this.toggleCam());
    const camImg = document.createElement('img');
    camImg.alt = '';
    this.camBtn.prepend(camImg);
    this.micBtn = this.makeButton('kc-mic', 'マイク · Micro', () => void this.toggleMic());
    // Bouton micro : texture hud/btn-mic-* si livrée, sinon bouton rond + icône micro
    const micImg = document.createElement('img');
    micImg.alt = '';
    this.micIco = document.createElement('img');
    this.micIco.className = 'kc-ico';
    this.micIco.alt = '';
    this.micBtn.prepend(micImg, this.micIco);
    this.talk = document.createElement('div');
    this.talk.className = 'kc-talk';
    document.body.appendChild(this.talk);
    this.refreshButtons();
    // Caméra autorisée dès l'écran « Tourne ton téléphone » : la Kawaii Cam s'allumera quand elle sert
    window.addEventListener('mmg-cam-primed', () => {
      this.camOn = true;
      this.refreshButtons();
    });
    // Partie suivante : on remet la caméra si le joueur l'avait laissée allumée
    if (hasMediaConsent() && camPref() === 'on') {
      void cameraGranted().then((g) => {
        if (g && !this.camOn) {
          this.camOn = true;
          this.refreshButtons();
        }
      });
    }
    // Voix : allumée d'office en ligne si le micro est déjà autorisé et que le joueur ne l'a pas coupé
    // (sa voix part avec sa tête kawaii ; l'icône micro à côté de la caméra la coupe)
    window.addEventListener('mmg-cam-primed', () => (this.micAutoTried = false));
    const loop = () => {
      try {
        this.update();
      } catch (e) {
        console.warn('[kawaii]', e);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /** Disposition des boutons dans le salon (null : disposition de combat par défaut). */
  setLobbyLayout(l: MediaLayout | null) {
    this.lobbyLayout = l;
  }

  speaking(playerId: string): boolean {
    return this.mesh.speaking(playerId);
  }

  // ---------------------------------------------------------------------------
  // Caméra / micro
  // ---------------------------------------------------------------------------

  async toggleCam() {
    if (this.busy) return;
    this.hideNudge();
    if (this.camOn) {
      this.camOn = false;
      setCamPref('off');
      this.cam.stop();
      this.mesh.setVideoTrack(null);
      this.refreshButtons();
      return;
    }
    if (!(await this.ensureSecure())) return;
    if (!(await askMediaPermission('cam'))) return;
    this.busy = true;
    this.refreshButtons();
    try {
      await this.cam.start();
      this.camOn = true;
      setCamPref('on');
      this.camNeededAt = performance.now();
    } catch (e) {
      this.cam.stop();
      this.toast('カメラが使えない', `Caméra indisponible ou refusée (${(e as Error).name ?? 'erreur'}). Ton chat réagira à ta place.`);
    }
    this.busy = false;
    this.refreshButtons();
  }

  /** auto : allumage d'office (silencieux en cas d'échec, ne touche pas au choix du joueur). */
  async toggleMic(auto = false) {
    if (this.busy) return;
    if (this.micOn) {
      this.stopMic();
      setMicPref('off');
      return;
    }
    if (!auto) setMicPref('on');
    if (auto) {
      if (!window.isSecureContext || typeof navigator.mediaDevices?.getUserMedia !== 'function') return;
    } else {
      if (!(await this.ensureSecure())) return;
      if (!(await askMediaPermission('mic'))) return;
    }
    this.busy = true;
    this.refreshButtons();
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      this.micOn = true;
      this.mesh.setAudioTrack(this.micStream.getAudioTracks()[0] ?? null);
    } catch (e) {
      if (!auto) this.toast('マイクが使えない', `Micro indisponible ou refusé (${(e as Error).name ?? 'erreur'}).`);
    }
    this.busy = false;
    this.refreshButtons();
  }

  private stopMic() {
    this.micOn = false;
    this.micStream?.getTracks().forEach((t) => t.stop());
    this.micStream = null;
    this.mesh.setAudioTrack(null);
    this.refreshButtons();
  }

  private async ensureSecure(): Promise<boolean> {
    if (window.isSecureContext && typeof navigator.mediaDevices?.getUserMedia === 'function') return true;
    this.toast('HTTPS が必要', 'Caméra et micro : ouvre le jeu en https:// (voir README, accepter le certificat).');
    return false;
  }

  // ---------------------------------------------------------------------------
  // Boucle principale
  // ---------------------------------------------------------------------------

  private update() {
    const now = performance.now();
    const sm = this.game.scene;
    const online = !!net.room;
    if (now - this.lastSync > 300) {
      this.lastSync = now;
      this.mesh.sync();
      // Annonce de l'état caméra / micro (et correction si le serveur ne l'a pas encore)
      const me = net.me;
      if (me && (!!me.cam !== this.camOn || !!me.mic !== this.micOn) && now - this.lastAnnounce > 1000) {
        this.lastAnnounce = now;
        net.sendMedia(this.camOn, this.micOn);
      }
      // Plus de salon : le micro se ferme (on ne laisse pas un micro ouvert hors partie)
      if (!online && this.micOn) this.stopMic();
    }

    const battle = sm.isActive('Battle') ? (sm.getScene('Battle') as unknown as BattleLike) : null;
    const lobby = sm.isActive('Lobby') && online;
    this.maybeNudge(lobby ? 'lobby' : battle ? 'battle' : '');
    const showControls = online ? lobby || sm.isActive('Intro') || !!battle || sm.isActive('Result') : !!battle;

    // ---- temps forts (éjections, gros dégâts) observés sur l'état des chats
    if (battle !== this.battleRef) {
      this.battleRef = battle;
      this.prev = [];
      this.reactions = [];
      this.laughUntil.clear();
    }
    let curIdx = -1;
    if (battle && battle.cats?.length) {
      const cur = battle.current;
      curIdx = cur ? battle.cats.indexOf(cur) : -1;
      this.observe(battle, curIdx, now);
    }
    this.reactions = this.reactions.filter((r) => r.until > now);

    // ---- qui est dans la bulle ?
    const mySeat = battle?.net ? battle.net.seat : net.me?.seat ?? -1;
    const reaction = this.reactions.reduce<Reaction | null>((a, r) => (!a || r.until > a.until ? r : a), null);
    let target = -1;
    let big = false;
    if (battle) {
      if (reaction) {
        target = reaction.cat;
        big = true;
      } else if ((battle.state === 'play' || battle.state === 'resolve') && curIdx >= 0) {
        target = curIdx;
      }
    }

    // ---- ma caméra : préréglage, teinte, envoi
    const camIsTarget = !!battle && target >= 0 && (battle.net ? target === mySeat : target === curIdx);
    const meIdx = battle ? (battle.net ? mySeat : curIdx) : -1;
    if (this.camOn && this.cam.filter) {
      const r = this.reactions.find((x) => x.cat === meIdx && x.kind !== 'laugh');
      const preset: PresetId = r ? PRESET_FOR[r.kind] : (this.laughUntil.get(meIdx) ?? 0) > now ? 'laugh' : 'kawaii';
      this.cam.setPreset(preset);
      const catId = battle && meIdx >= 0 ? battle.cats[meIdx]?.def.id : net.me?.catId;
      this.cam.setTint(FUR[catId ?? ''] ?? '#F4B26B');
    }
    const preview = lobby && !!this.lobbyLayout?.preview;
    if (this.camOn && camIsTarget) this.liveUntil = now + SEND_TAIL_MS;
    if (online && showControls && !this.micOn && !this.busy && !this.micAutoTried && hasMediaConsent() && micPref() !== 'off') {
      this.micAutoTried = true;
      void micGranted().then((g) => {
        if (g && !this.micOn && micPref() !== 'off') void this.toggleMic(true);
      });
    }
    const live = this.camOn && online && !!battle && this.liveUntil > now;
    this.mesh.setVideoTrack(live ? this.cam.track : null);

    // La caméra matérielle ne tourne que quand elle peut servir (salon, combat)
    const camUseful = this.camOn && (preview || !!battle || (online && showControls));
    if (camUseful) this.camNeededAt = now;
    if (this.camOn && !this.cam.running && camUseful && !this.busy) {
      this.busy = true;
      this.cam.start().catch(() => (this.camOn = false)).finally(() => {
        this.busy = false;
        this.refreshButtons();
      });
    }
    if (this.camOn && this.cam.running && now - this.camNeededAt > 4000) this.cam.stop();
    this.cam.setActive(this.camOn && this.cam.running && (preview || camIsTarget || this.liveUntil > now));

    // ---- bulle
    this.drawBubble(battle, target, big, reaction, mySeat, curIdx, preview);

    // ---- boutons et « qui parle »
    this.placeControls(showControls, online);
  }

  private observe(b: BattleLike, curIdx: number, now: number) {
    // « Blessure » croissante avec les dégâts : PV perdus (ou Furie gagnée)
    const hurt = (c: CatLike) => (typeof c.hp === 'number' ? -c.hp : c.furie ?? 0);
    b.cats.forEach((c, i) => {
      const p = this.prev[i];
      const h = hurt(c);
      if (!p) {
        this.prev[i] = { hurt: h, om: c.omamori, alive: c.alive, acc: 0, accT: now, hit: false };
        return;
      }
      if (p.alive && !c.alive) this.react(i, 'elim', now);
      else if (c.omamori < p.om) this.react(i, 'ring', now);
      if (h > p.hurt + 0.01 && c.omamori === p.om) {
        if (now - p.accT > 900) {
          p.acc = 0;
          p.hit = false;
        }
        p.acc += h - p.hurt;
        p.accT = now;
        if (!p.hit && p.acc >= HIT_DAMAGE && c.alive) {
          p.hit = true;
          this.react(i, 'hit', now);
          if (curIdx >= 0 && curIdx !== i) this.laughUntil.set(curIdx, now + REACT_MS + 400);
        }
      }
      p.hurt = h;
      p.om = c.omamori;
      p.alive = c.alive;
    });
  }

  private react(cat: number, kind: ReactKind, now: number) {
    // Une éjection remplace un « gros dégâts » en cours sur le même chat
    this.reactions = this.reactions.filter((r) => r.cat !== cat);
    this.reactions.push({ cat, kind, until: now + REACT_MS });
  }

  private drawBubble(battle: BattleLike | null, target: number, big: boolean, reaction: Reaction | null, mySeat: number, curIdx: number, preview: boolean) {
    const toCss = this.toCss();
    if (preview && this.camOn && this.cam.canvas && this.lobbyLayout?.preview) {
      const [x, y, d] = this.lobbyLayout.preview;
      const p = toCss(x, y);
      this.bubble.show({ source: this.cam.canvas, kind: 'round', name: net.me?.name ?? 'Toi', color: PLAYER_CSS[net.me?.seat ?? 0], x: p.x, y: p.y, d: d * p.s, shake: false }, 'local');
      return;
    }
    if (!battle || target < 0) return this.bubble.hide();
    const cat = battle.cats[target];
    if (!cat) return this.bubble.hide();
    let source: CanvasImageSource | SpriteFrame | null = null;
    let tag: 'local' | 'remote' | 'fallback' = 'local';
    if (battle.net) {
      if (target === mySeat) source = this.camOn && this.cam.frames > 0 ? this.cam.canvas : null;
      else {
        const pl = net.room?.players.find((p) => p.seat === target);
        source = pl?.cam ? this.mesh.remoteVideo(pl.id) : null;
        tag = 'remote';
      }
    } else if (target === curIdx && this.camOn && this.cam.frames > 0) {
      source = this.cam.canvas;
    }
    if (!source) {
      if (!big || !reaction) return this.bubble.hide();
      source = this.fallbackFrame(cat.def.id, FALLBACK_TYPE[reaction.kind]);
      tag = 'fallback';
      if (!source) return this.bubble.hide();
    }
    const W = this.game.scale.width;
    const [gx, gy, gd] = big ? [Math.min(300, W * 0.22), 350, 370] : [176, 330, 250];
    const p = toCss(gx, gy);
    this.bubble.show(
      {
        source,
        kind: big && reaction ? FRAME_FOR[reaction.kind] : 'round',
        name: cat.player.name,
        color: PLAYER_CSS[cat.player.index] ?? '#FFF8EC',
        x: p.x,
        y: p.y,
        d: gd * p.s,
        shake: big && reaction?.kind !== 'laugh',
      },
      tag,
    );
  }

  /** Réaction de remplacement du chat (atlas cat-react-<id>-<type>, chargé par le jeu) : frame courante. */
  private fallbackFrame(catId: string, type: string): SpriteFrame | null {
    const key = `cat-react-${catId}-${type}`;
    let entry = this.fallbackFrames.get(key);
    if (entry === undefined) {
      entry = null;
      const anim = this.game.anims.get(`${key}:${type}`);
      const toSprite = (f: Phaser.Textures.Frame): SpriteFrame => ({
        image: f.source.image as CanvasImageSource, x: f.cutX, y: f.cutY, w: f.cutWidth, h: f.cutHeight,
      });
      if (anim?.frames.length) {
        entry = { frames: anim.frames.map((af) => toSprite(af.frame)), fps: anim.frameRate || 10 };
      } else {
        for (const k of [`cat-portrait-${catId}-${type === 'laugh' ? 'happy' : 'panic'}`, `cat-${catId}`]) {
          if (this.game.textures.exists(k)) {
            entry = { frames: [toSprite(this.game.textures.getFrame(k))], fps: 1 };
            break;
          }
        }
      }
      // Pas encore chargé : on réessaiera
      if (entry) this.fallbackFrames.set(key, entry);
    }
    if (!entry) return null;
    return entry.frames[Math.floor((performance.now() / 1000) * entry.fps) % entry.frames.length];
  }

  // ---------------------------------------------------------------------------
  // DOM : boutons, indicateurs
  // ---------------------------------------------------------------------------

  private toCss() {
    const r = this.game.canvas.getBoundingClientRect();
    const s = r.width / this.game.scale.width;
    return (x: number, y: number) => ({ x: r.left + x * s, y: r.top + y * s, s });
  }

  private makeButton(cls: string, label: string, onTap: () => void) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `kc-ctl ${cls}`;
    b.setAttribute('aria-label', label);
    b.title = label;
    const l = document.createElement('span');
    l.className = 'kc-lbl';
    b.appendChild(l);
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onTap();
    });
    document.body.appendChild(b);
    return b;
  }

  private refreshButtons() {
    const hud = (p: string) => new URL(`assets/ui/${p}`, document.baseURI).href;
    const camImg = this.camBtn.querySelector('img')!;
    const camSrc = hud(`hud/btn-camera-${this.camOn ? 'on' : 'off'}_normal.png`);
    if (camImg.src !== camSrc) camImg.src = camSrc;
    this.camBtn.querySelector('.kc-lbl')!.textContent = this.camOn ? 'Cam ON' : 'Cam';
    this.camBtn.classList.toggle('kc-busy', this.busy);
    this.camBtn.setAttribute('aria-pressed', String(this.camOn));
    const [micImg] = this.micBtn.querySelectorAll('img');
    const want = hud(`hud/btn-mic-${this.micOn ? 'on' : 'off'}_normal.png`);
    // Texture livrée ? (le chargeur la nomme hud-btn-mic-*) Sinon, repli direct, sans requête 404
    const delivered = this.game.textures.exists(`hud-btn-mic-${this.micOn ? 'on' : 'off'}_normal`);
    if (micImg.dataset.want !== want) {
      micImg.dataset.want = want;
      if (!delivered) {
        micImg.onerror = null;
        micImg.src = hud('common/btn-round_normal.png');
        this.micIco.src = hud(`icons/mic-${this.micOn ? 'on' : 'off'}.png`);
        this.micIco.style.display = '';
      } else {
      micImg.onerror = () => {
        // Repli : bouton rond du kit + icône micro
        micImg.onerror = null;
        micImg.src = hud('common/btn-round_normal.png');
        this.micIco.src = hud(`icons/mic-${this.micOn ? 'on' : 'off'}.png`);
        this.micIco.style.display = '';
      };
      micImg.onload = () => {
        if (micImg.src === want) this.micIco.style.display = 'none';
      };
      micImg.src = want;
      }
    }
    if (this.micIco.style.display !== 'none') this.micIco.src = hud(`icons/mic-${this.micOn ? 'on' : 'off'}.png`);
    this.micBtn.querySelector('.kc-lbl')!.textContent = this.micOn ? 'Micro ON' : 'Micro';
    this.micBtn.classList.toggle('kc-busy', this.busy);
    this.micBtn.setAttribute('aria-pressed', String(this.micOn));
  }

  private placeControls(show: boolean, online: boolean) {
    const toCss = this.toCss();
    const W = this.game.scale.width;
    const lay: MediaLayout = this.lobbyLayout && this.game.scene.isActive('Lobby')
      ? this.lobbyLayout
      : { cam: [W - 81, 140], mic: [W - 153, 140], size: 60 };
    const put = (b: HTMLButtonElement, [x, y]: [number, number], visible: boolean) => {
      b.classList.toggle('kc-show', visible);
      if (!visible) return;
      const p = toCss(x, y);
      const d = lay.size * p.s;
      const st = `${p.x - d / 2}px|${p.y - d / 2}px|${d}px`;
      if (b.dataset.pos === st) return;
      b.dataset.pos = st;
      Object.assign(b.style, { left: `${p.x - d / 2}px`, top: `${p.y - d / 2}px`, width: `${d}px`, height: `${d}px` });
    };
    put(this.camBtn, lay.cam, show);
    put(this.micBtn, lay.mic, show && online);
    // Légendes sous les boutons : seulement dans le salon (en combat, la place est comptée)
    const labels = lay === this.lobbyLayout;
    this.camBtn.classList.toggle('kc-nolbl', !labels);
    this.micBtn.classList.toggle('kc-nolbl', !labels);
    this.micBtn.classList.toggle('kc-speaking', this.micOn && !!net.you && this.mesh.speaking(net.you));

    // Qui parle (en combat / intro / résultats ; le salon a ses propres indicateurs)
    const talking = show && online && !this.game.scene.isActive('Lobby')
      ? (net.room?.players ?? []).filter((p) => p.id !== net.you && this.mesh.speaking(p.id))
      : [];
    const sig = talking.map((p) => p.id).join(',');
    if (this.talk.dataset.sig !== sig) {
      this.talk.dataset.sig = sig;
      // Jusqu'à 7 autres joueurs : 3 étiquettes au plus, puis « +N » (la colonne reste courte)
      const chips = talking.slice(0, 3).map((p) => {
        const c = document.createElement('div');
        c.className = 'kc-chip';
        c.style.setProperty('--c', PLAYER_CSS[p.seat % PLAYER_CSS.length] ?? '#F2C14E');
        c.textContent = `🔊 ${p.name}`;
        return c;
      });
      if (talking.length > 3) {
        const more = document.createElement('div');
        more.className = 'kc-chip';
        more.textContent = `🔊 +${talking.length - 3}`;
        chips.push(more);
      }
      this.talk.replaceChildren(...chips);
    }
    if (talking.length) {
      const p = toCss(W - 30, lay.mic[1] + lay.size / 2 + 14);
      Object.assign(this.talk.style, { right: `${window.innerWidth - p.x}px`, top: `${p.y}px` });
    }
  }

  // ---------------------------------------------------------------------------
  // Rappel « active ta caméra » (salon, début de combat) tant qu'elle est éteinte
  // ---------------------------------------------------------------------------
  private nudgePlace = '';
  private nudgeCount = 0;
  private nudgeEl: HTMLDivElement | null = null;
  private nudgeTimer = 0;

  private maybeNudge(place: '' | 'lobby' | 'battle') {
    if (place === this.nudgePlace) return;
    this.nudgePlace = place;
    if (!place) return this.hideNudge();
    // Pas plus de 3 rappels par session, et pas si le joueur a coupé sa caméra volontairement
    if (this.camOn || this.busy || this.nudgeCount >= 3 || camPref() === 'off') return;
    if (!window.isSecureContext || typeof navigator.mediaDevices?.getUserMedia !== 'function') return;
    this.nudgeCount++;
    window.setTimeout(() => this.showNudge(), place === 'battle' ? 2600 : 900);
  }

  private showNudge() {
    if (this.camOn || this.nudgeEl || !this.nudgePlace) return;
    const el = document.createElement('div');
    el.className = 'kc-nudge';
    el.innerHTML = `
      <div class="kc-nudge-jp">📷 カメラON?</div>
      <div class="kc-nudge-fr">Active ta caméra : ta tête kawaii en jeu !</div>
      <div class="kc-nudge-btns">
        <button type="button" class="kc-nudge-no">あとで</button>
        <button type="button" class="kc-nudge-yes">有効にする · Activer</button>
      </div>`;
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.querySelector('.kc-nudge-no')!.addEventListener('click', () => this.hideNudge());
    el.querySelector('.kc-nudge-yes')!.addEventListener('click', () => {
      this.hideNudge();
      void this.toggleCam();
    });
    // Salon : en bas au centre (la liste des joueurs occupe le haut). Combat : collé au bouton caméra.
    const r = this.camBtn.getBoundingClientRect();
    if (this.nudgePlace === 'lobby') {
      el.classList.add('kc-nudge-wide');
      el.style.bottom = '8px';
      el.style.left = '50%';
      el.style.transform = 'translateX(-50%)';
    } else if (r.width > 0 && this.camBtn.style.display !== 'none') {
      el.style.top = `${Math.max(8, r.top)}px`;
      el.style.right = `${Math.max(8, window.innerWidth - r.left + 10)}px`;
    } else {
      el.style.top = '12px';
      el.style.left = '50%';
      el.style.transform = 'translateX(-50%)';
    }
    document.body.appendChild(el);
    this.nudgeEl = el;
    this.nudgeTimer = window.setTimeout(() => this.hideNudge(), 9000);
  }

  private hideNudge() {
    window.clearTimeout(this.nudgeTimer);
    this.nudgeEl?.remove();
    this.nudgeEl = null;
  }

  private toast(jp: string, fr: string) {
    const t = document.createElement('div');
    t.className = 'kc-toast';
    t.innerHTML = `<div style="font-family:'Dela Gothic One',sans-serif;color:#F2C14E">${jp}</div>`;
    const f = document.createElement('div');
    f.textContent = fr;
    t.appendChild(f);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3600);
  }

  /** État pour les tests automatisés. */
  debug() {
    return {
      camOn: this.camOn,
      micOn: this.micOn,
      tracker: this.cam.mode,
      camFrames: this.cam.frames,
      faceFound: this.cam.tracker.foundFrames,
      camActive: this.cam.active,
      sendingVideo: this.liveUntil > performance.now() && this.camOn,
      bubble: this.bubble.isVisible ? this.bubble.lastSource : '',
      peers: this.mesh.debug(),
      reactions: this.reactions.map((r) => `${r.cat}:${r.kind}`),
    };
  }
}

let director: KawaiiDirector | null = null;

/** Démarre le chat vocal / la Kawaii Cam (une fois, au lancement du jeu). */
export function startKawaii(game: Phaser.Game): KawaiiDirector {
  director ??= new KawaiiDirector(game);
  if (import.meta.env.DEV) (window as unknown as { __mmgKawaii: KawaiiDirector }).__mmgKawaii = director;
  return director;
}

export function kawaii(): KawaiiDirector | null {
  return director;
}
