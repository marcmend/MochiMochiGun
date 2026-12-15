import Phaser from 'phaser';
import QRCode from 'qrcode';
import { CATS } from '../config/cats';
import { ASSET_SCALE, CSS, FONT, PALETTE, PLAYER_COLORS } from '../config/constants';
import { playMusic } from '../audio/music';
import { services } from '../services';
import { Button, fitArt, jpText, slice, UI, uiText, washiPanel } from '../ui/widgets';
import { screenHeader } from '../ui/artKit';
import { loadProfile, net, saveProfile, serverUrl } from '../net/NetSession';
import { NAME_MAX, ROOM_MAX_PLAYERS, ROOM_MIN_PLAYERS, type RoomInfo, type ServerMsg } from '../net/protocol';
import { domInput } from '../net/netUi';
import { kawaii } from '../kawaii/KawaiiDirector';
import { hasSystemKit, openSystemScreen } from '../ui/SystemScreen';

export interface LobbyData {
  /** 'create' : créer un salon ; 'join' : rejoindre (avec ou sans code déjà connu). */
  mode: 'create' | 'join';
  code?: string;
}

/** Code de salon passé dans l'URL (?room=ABCD, lien ou QR code) — lu une seule fois. */
export function takeRoomParam(): string | null {
  const params = new URLSearchParams(location.search);
  const code = params.get('room');
  if (!code) return null;
  params.delete('room');
  const q = params.toString();
  history.replaceState(null, '', `${location.pathname}${q ? `?${q}` : ''}${location.hash}`);
  return /^[A-Za-z]{4}$/.test(code) ? code.toUpperCase() : null;
}

/** Lien d'invitation : si la page est ouverte en localhost, on donne l'adresse réseau du serveur. */
function inviteUrl(code: string, lan: string[]): string {
  const local = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
  const host = local && lan[0] ? lan[0] : location.hostname;
  const port = location.port ? `:${location.port}` : '';
  const params = new URLSearchParams({ room: code });
  const ws = new URLSearchParams(location.search).get('ws');
  if (ws) params.set('ws', ws);
  return `${location.protocol}//${host}${port}${location.pathname}?${params.toString()}`;
}

/**
 * Salon en ligne : création / saisie du code, liste des joueurs, choix du nom et du chat,
 * QR code d'invitation, lancement par l'hôte.
 * Plusieurs joueurs peuvent prendre le même chat (comme en Pass & Play) : la couleur les distingue.
 */
export class LobbyScene extends Phaser.Scene {
  private layer!: Phaser.GameObjects.Container;
  private dyn!: Phaser.GameObjects.Container;
  private profile = loadProfile();
  private startBtn: Button | null = null;
  private qrFor = '';
  private unsub: (() => void) | null = null;
  private nameTimer: Phaser.Time.TimerEvent | null = null;
  /** [média] Pastille de place de chaque joueur : entourée d'or quand il parle (chat vocal). */
  private talkDots = new Map<string, Phaser.GameObjects.Arc>();

  constructor() {
    super('Lobby');
  }

  create(data: LobbyData) {
    services.bg3d?.setMode('menu');
    playMusic(this, 'menu');
    this.cameras.main.fadeIn(200, 27, 27, 47);
    this.layer = this.add.container(0, 0);
    this.dyn = this.add.container(0, 0);
    this.startBtn = null;
    this.qrFor = '';
    this.profile = loadProfile();
    this.unsub = net.on((m) => this.onMsg(m));
    this.events.once('shutdown', () => {
      this.unsub?.();
      this.unsub = null;
      kawaii()?.setLobbyLayout(null);
    });

    // Toujours une étape de saisie d'abord : ton nom (+ le code du salon pour rejoindre sans lien)
    this.stepEntry(data);
  }

  private clear() {
    this.layer.removeAll(true);
    this.dyn.removeAll(true);
    document.querySelectorAll('input.mmg-net').forEach((e) => e.remove());
  }

  private async connectThen(data: LobbyData) {
    this.clear();
    const { width: W, height: H } = this.scale;
    this.layer.add(washiPanel(this, W / 2, H / 2, 640, 240));
    const a = jpText(this, W / 2, H / 2 - 40, '接続中…', 56);
    this.layer.add([a, uiText(this, W / 2, H / 2 + 36, 'Connexion au serveur de salons', { size: UI.body })]);
    this.tweens.add({ targets: a, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });
    try {
      await net.connect();
    } catch {
      if (!this.sys.isActive()) return;
      this.showError('サーバーが見つからない', `Serveur injoignable (${serverUrl()}).\nLance « npm run server » sur l'ordinateur, même Wi-Fi.`);
      return;
    }
    if (!this.sys.isActive()) return;
    const { name, catId } = this.profile;
    if (data.mode === 'create') net.create(name, catId);
    else net.join(data.code ?? '', name, catId);
  }

  private onMsg(m: ServerMsg) {
    if (!this.sys.isActive()) return;
    if (m.t === 'room') this.renderRoom(m.room);
    else if (m.t === 'error') {
      if (net.room) this.flash(m.message);
      else if (!this.systemError(m.code, m.message)) this.showError('エラー', m.message, true);
    }
  }

  // ---------------------------------------------------------------------------
  // Saisie du code
  // ---------------------------------------------------------------------------

  /** Écran d'entrée : nom du joueur, code du salon (si on rejoint sans lien), puis Créer / Rejoindre. */
  private stepEntry(data: LobbyData) {
    this.clear();
    const { width: W } = this.scale;
    const join = data.mode === 'join';
    const needCode = join && !data.code;
    this.layer.add(screenHeader(this, join
      ? { jp: '参加する', fr: data.code ? `Rejoindre le salon ${data.code}` : 'Rejoindre un salon', back: () => this.quit() }
      : { jp: '部屋を作る', fr: 'Créer un salon', back: () => this.quit() }));

    // Panneau washi : un intitulé à gauche, le champ à droite (88 px de haut : bonne cible tactile)
    const rows = needCode ? 2 : 1;
    const pitch = 116;
    const cy = 340;
    this.layer.add(washiPanel(this, W / 2, cy, 800, 80 + rows * pitch));
    let y = cy - ((rows - 1) * pitch) / 2;
    const label = (yy: number, jp: string, fr: string) => {
      this.layer.add(jpText(this, W / 2 - 250, yy - 20, jp, 26, UI.red));
      this.layer.add(uiText(this, W / 2 - 250, yy + 18, fr, { size: UI.body }));
    };
    label(y, '名前', 'Ton nom');
    const name = domInput(this, W / 2 + 110, y, 460, 88, { value: this.profile.name, maxLength: NAME_MAX, placeholder: 'Ton pseudo', id: 'mmg-entry-name', label: '名前 · Ton nom' });
    name.classList.add('mmg-net');
    let code: HTMLInputElement | null = null;
    if (needCode) {
      y += pitch;
      label(y, 'コード', 'Code');
      code = domInput(this, W / 2 + 110, y, 460, 88, { maxLength: 4, upper: true, placeholder: 'ABCD', id: 'mmg-room-code', label: 'コード · Code du salon (4 lettres)' });
      code.classList.add('mmg-net');
    }
    this.layer.add(uiText(this, W / 2, cy + (80 + rows * pitch) / 2 + 40, 'Tu choisiras ton chat dans le salon.', { size: UI.sub, color: CSS.washi, stroke: CSS.ink, strokeW: 6 }));

    const go = () => {
      const n = name.value.trim().slice(0, NAME_MAX);
      if (!n) return this.flash('Entre ton nom');
      const c = code ? code.value.trim().toUpperCase() : data.code;
      if (join && !/^[A-Z]{4}$/.test(c ?? '')) return this.flash('Le code fait 4 lettres');
      this.profile = { name: n, catId: this.profile.catId };
      saveProfile(n, this.profile.catId);
      name.blur();
      code?.blur();
      void this.connectThen(join ? { mode: 'join', code: c } : { mode: 'create' });
    };
    name.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      if (code && !/^[A-Z]{4}$/.test(code.value)) code.focus(); // « Suivant » du clavier : va au code
      else go();
    });
    code?.addEventListener('keydown', (e) => e.key === 'Enter' && go());
    this.layer.add(new Button(this, W / 2, UI.ctaY, join ? 'Rejoindre' : 'Créer le salon', go, { w: 460, h: UI.ctaH, jp: join ? '参加！' : '作る！', icon: join ? 'play' : 'users' }));
  }



  // ---------------------------------------------------------------------------
  // Salon
  // ---------------------------------------------------------------------------

  private renderRoom(room: RoomInfo) {
    const { width: W } = this.scale;
    const ox = (W - 1280) / 2;
    // Trois colonnes : invitation (code + QR) | places (2 colonnes, jusqu'à ROOM_MAX_PLAYERS) | moi (nom + chat)
    const ax = ox + 165;
    const bx = ox + 610;
    const cx = ox + 1085;
    const top = 166;
    const ph = 420;
    const pcy = top + ph / 2;
    // Partie fixe (une seule fois par salon)
    if (this.qrFor !== room.code) {
      this.clear();
      this.qrFor = room.code;
      this.layer.add(screenHeader(this, { jp: '集合', fr: 'Salon : invite tes amis', jpImage: 'scr-lobby-title_jp', back: () => this.quit(), backLabel: 'Quitter' }));
      this.layer.add(washiPanel(this, ax, pcy, 300, ph));
      this.layer.add(washiPanel(this, bx, pcy, 560, ph));
      this.layer.add(washiPanel(this, cx, pcy, 360, ph));

      // Code du salon sur son sceau (room/code-seal, 9-slice), sinon texte seul
      const seal = slice(this, 'scr-room-code-seal', 264, 92);
      if (seal) this.layer.add(seal.setPosition(ax, top + 54));
      const code = this.add
        .text(ax, top + 52, room.code, seal
          ? { fontFamily: FONT.title, fontSize: '56px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 6 }
          : { fontFamily: FONT.title, fontSize: '64px', color: CSS.vermilion, stroke: CSS.ink, strokeThickness: 10 })
        .setOrigin(0.5)
        .setName('room-code');
      this.layer.add(code);
      const url = inviteUrl(room.code, room.lan);
      this.layer.add(uiText(this, ax, top + 316, 'Scanne le QR code\nou tape le code', { size: UI.min, color: CSS.ink }));
      const link = uiText(this, ax, top + 370, new URL(url).host, { size: UI.min, color: UI.inkSoft, wrap: 272 }); // adresse à taper (le QR porte le lien complet)
      if (link.height > 60) link.setScale(60 / link.height);
      this.layer.add(link);
      this.makeQr(url, ax, top + 186);
      // [média] boutons Kawaii Cam / micro en haut à droite (le rappel « caméra » s'ouvre à leur gauche)
      kawaii()?.setLobbyLayout({ cam: [ox + 1110, 62], mic: [ox + 1200, 62], size: 72, preview: [ox + 1000, 70, 96] });

      // Moi : nom et chat
      this.layer.add(jpText(this, cx - 160, top + 34, '名前', 24, UI.red).setOrigin(0, 0.5));
      this.layer.add(uiText(this, cx - 100, top + 34, 'Ton nom', { size: UI.sub }).setOrigin(0, 0.5));
      const input = domInput(this, cx, top + 90, 320, 72, {
        value: this.profile.name,
        maxLength: NAME_MAX,
        id: 'mmg-name',
        label: '名前 · Ton nom',
        onChange: (v) => {
          this.nameTimer?.remove();
          this.nameTimer = this.time.delayedCall(400, () => this.setProfile(v.trim() || this.profile.name, this.profile.catId));
        },
        onEnter: (v) => this.setProfile(v.trim() || this.profile.name, this.profile.catId),
      });
      input.classList.add('mmg-net');
      this.layer.add(jpText(this, cx - 160, top + 154, '猫', 24, UI.red).setOrigin(0, 0.5));

      this.startBtn = null;
      if (room.hostId === net.you) {
        this.startBtn = new Button(this, cx, UI.ctaY, 'Lancer la partie', () => net.start(), { w: 360, h: UI.ctaH, jp: '開始！', icon: 'play' });
        this.layer.add(this.startBtn);
      }
    }

    // Partie dynamique
    this.dyn.removeAll(true);
    this.talkDots.clear();
    const me = room.players.find((p) => p.id === net.you);
    const myCat = CATS.find((c) => c.id === (me?.catId ?? this.profile.catId)) ?? CATS[0];
    this.dyn.add(uiText(this, cx - 128, top + 154, `Ton chat : ${myCat.name}`, { size: UI.sub }).setOrigin(0, 0.5));
    this.dyn.add(this.add.text(bx, top + 34, `Joueurs  ${room.players.length} / ${ROOM_MAX_PLAYERS}`, { fontFamily: FONT.title, fontSize: '30px', color: CSS.ink }).setOrigin(0.5));

    // Places : 2 colonnes
    const rowsN = Math.ceil(ROOM_MAX_PLAYERS / 2);
    const sw = 262;
    const sh = Math.min(78, (ph - 96) / rowsN - 8);
    const pitchY = sh + 8;
    for (let i = 0; i < ROOM_MAX_PLAYERS; i++) {
      const p = room.players[i];
      const x = bx + ((i % 2) - 0.5) * (sw + 12);
      const y = top + 84 + sh / 2 + Math.floor(i / 2) * pitchY;
      this.dyn.add(p ? this.seat(p, room, x, y, sw, sh) : this.emptySeat(i, x, y, sw, sh));
    }

    // Choix du chat : grille de 4 colonnes
    CATS.forEach((c, i) => {
      const x = cx + ((i % 4) - 1.5) * 82;
      const y = top + 214 + Math.floor(i / 4) * 84;
      const sel = myCat.id === c.id;
      const card = this.add.container(x, y);
      const kit = this.textures.exists('scr-selection-portrait-frame');
      if (kit) card.add(this.add.image(0, 0, sel ? 'scr-selection-portrait-active' : 'scr-selection-portrait-frame').setDisplaySize(78, 78));
      else card.add(this.add.rectangle(0, 0, 74, 74, sel ? PALETTE.gold : PALETTE.washi).setStrokeStyle(sel ? 5 : 3, PALETTE.ink));
      card.add(this.textures.exists(`cat-icon-${c.id}`)
        ? fitArt(this.add.image(0, -1, `cat-icon-${c.id}`), 60)
        : this.add.image(0, 28, `cat-${c.id}`).setScale(ASSET_SCALE * 0.4).setOrigin(0.5, 224 / 256));
      if (sel && this.textures.exists('scr-selection-selected')) card.add(this.add.image(28, -26, 'scr-selection-selected').setScale(0.3));
      card.setSize(82, 84).setInteractive({ useHandCursor: true });
      card.on('pointerup', () => this.setProfile(this.profile.name, c.id));
      this.dyn.add(card);
    });

    const host = room.hostId === net.you;
    if (this.startBtn) this.startBtn.setDisabled(room.players.length < ROOM_MIN_PLAYERS);
    const status = host
      ? room.players.length < ROOM_MIN_PLAYERS ? `Il faut au moins ${ROOM_MIN_PLAYERS} joueurs` : `${room.players.length} joueurs prêts : lance quand tu veux !`
      : "En attente du lancement par l'hôte";
    const st = uiText(this, host ? bx : W / 2, UI.ctaY, status, { size: UI.sub, color: CSS.washi, stroke: CSS.ink, strokeW: 7, wrap: host ? 640 : 900 });
    this.dyn.add(st);
    if (!host) this.tweens.add({ targets: st, alpha: 0.75, duration: 700, yoyo: true, repeat: -1 });
  }

  /** Place occupée : bande à la couleur du joueur (numéro), tête du chat, nom ; hôte, caméra, micro. */
  private seat(p: RoomInfo['players'][number], room: RoomInfo, x: number, y: number, w: number, h: number) {
    const c = this.add.container(x, y);
    const mine = p.id === net.you;
    const color = PLAYER_COLORS[p.seat % PLAYER_COLORS.length];
    const g = this.add.graphics();
    g.fillStyle(PALETTE.ink, 1).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 14);
    g.fillStyle(mine ? 0xfff3d6 : 0xfffaf0, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.fillStyle(color, 1);
    g.fillPoints([
      new Phaser.Math.Vector2(-w / 2 + 3, -h / 2 + 3), new Phaser.Math.Vector2(-w / 2 + 62, -h / 2 + 3),
      new Phaser.Math.Vector2(-w / 2 + 46, h / 2 - 3), new Phaser.Math.Vector2(-w / 2 + 3, h / 2 - 3),
    ], true);
    g.lineStyle(mine ? 6 : 4, mine ? PALETTE.gold : PALETTE.ink, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
    const dot = this.add.circle(-w / 2 + 28, 0, 22, color).setStrokeStyle(3, PALETTE.ink);
    const n = this.add.text(-w / 2 + 28, 0, `${p.seat + 1}`, { fontFamily: FONT.title, fontSize: '28px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 6 }).setOrigin(0.5);
    const cat = CATS.find((k) => k.id === p.catId) ?? CATS[0];
    const head = this.textures.exists(`cat-icon-${cat.id}`)
      ? fitArt(this.add.image(-w / 2 + 88, 0, `cat-icon-${cat.id}`), h - 16)
      : this.add.image(-w / 2 + 88, 24, `cat-${cat.id}`).setScale(ASSET_SCALE * 0.5).setOrigin(0.5, 224 / 256);
    const name = this.add.text(-w / 2 + 122, mine ? -10 : 0, p.name, { fontFamily: FONT.title, fontSize: '26px', color: CSS.ink }).setOrigin(0, 0.5);
    const room4 = w / 2 - 34 - (-w / 2 + 122);
    if (name.width > room4) name.setScale(Math.max(0.7, room4 / name.width));
    if (name.displayWidth > room4) name.setCrop(0, 0, room4 / name.scaleX, name.height);
    c.add([g, dot, n, head, name]);
    if (mine) c.add(uiText(this, -w / 2 + 122, 20, 'toi', { size: UI.min, color: UI.red }).setOrigin(0, 0.5));
    // Pastilles à droite : couronne (hôte), caméra, micro
    const icons = [p.id === room.hostId ? 'crown' : '', p.cam ? 'camera-on' : '', p.mic ? 'mic-on' : ''].filter(Boolean);
    icons.forEach((ic, k) => {
      const iy = (k - (icons.length - 1) / 2) * 24;
      if (this.textures.exists(`icon-${ic}`)) c.add(fitArt(this.add.image(w / 2 - 20, iy, `icon-${ic}`), 24));
    });
    this.talkDots.set(p.id, dot);
    return c;
  }

  /** Place libre : cadre en pointillés, numéro et « Libre ». */
  private emptySeat(i: number, x: number, y: number, w: number, h: number) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(PALETTE.ink, 0.08).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(3, PALETTE.ink, 0.45);
    for (let k = -w / 2 + 14; k < w / 2 - 14; k += 22) {
      g.lineBetween(k, -h / 2, k + 11, -h / 2);
      g.lineBetween(k, h / 2, k + 11, h / 2);
    }
    g.lineBetween(-w / 2, -h / 2 + 14, -w / 2, h / 2 - 14);
    g.lineBetween(w / 2, -h / 2 + 14, w / 2, h / 2 - 14);
    const dot = this.add.circle(-w / 2 + 28, 0, 20, PLAYER_COLORS[i % PLAYER_COLORS.length], 0.45).setStrokeStyle(3, PALETTE.ink, 0.5);
    const n = this.add.text(-w / 2 + 28, 0, `${i + 1}`, { fontFamily: FONT.title, fontSize: '24px', color: CSS.ink }).setOrigin(0.5).setAlpha(0.7);
    const t = uiText(this, 20, 0, 'Place libre', { size: UI.min, color: UI.inkSoft }).setAlpha(0.85);
    c.add([g, dot, n, t]);
    return c;
  }

  /** [média] Indicateur « qui parle » (chat vocal). */
  update() {
    const k = kawaii();
    if (!k) return;
    for (const [id, dot] of this.talkDots) {
      if (!dot.active) continue;
      const on = k.speaking(id);
      dot.setStrokeStyle(on ? 6 : 3, on ? PALETTE.gold : PALETTE.ink);
      dot.setScale(on ? 1.12 + Math.sin(this.time.now / 90) * 0.06 : 1);
    }
  }

  private setProfile(name: string, catId: string) {
    this.profile = { name: name.slice(0, NAME_MAX), catId };
    saveProfile(this.profile.name, catId);
    net.profile(this.profile.name, catId);
  }

  private makeQr(url: string, x: number, y: number) {
    const key = `room-qr-${this.qrFor}`;
    const add = () => {
      if (!this.sys.isActive() || !this.textures.exists(key)) return;
      const img = this.add.image(x, y, key);
      img.setScale(172 / img.width);
      this.layer.add(img);
    };
    if (this.textures.exists(key)) return add();
    QRCode.toDataURL(url, { margin: 1, width: 300, color: { dark: '#1B1B2F', light: '#F5EBDC' } })
      .then((data) => {
        if (!this.sys.isActive()) return;
        this.textures.once(`addtexture-${key}`, add);
        this.textures.addBase64(key, data);
      })
      .catch(() => undefined);
  }

  // ---------------------------------------------------------------------------

  private showError(jp: string, fr: string, retry = false) {
    this.clear();
    net.leave();
    const { width: W, height: H } = this.scale;
    this.layer.add(washiPanel(this, W / 2, H / 2, 800, 420));
    this.layer.add(jpText(this, W / 2, H / 2 - 130, jp, 48, CSS.vermilion));
    this.layer.add(uiText(this, W / 2, H / 2 - 30, fr, { size: UI.body, wrap: 700 }));
    if (retry) this.layer.add(new Button(this, W / 2 + 160, H / 2 + 120, 'Autre code', () => this.stepEntry({ mode: 'join' }), { w: 300, h: UI.ctaH, jp: '再入力', icon: 'link' }));
    this.layer.add(new Button(this, retry ? W / 2 - 160 : W / 2, H / 2 + 120, 'Menu', () => this.quit(), { w: 300, h: UI.ctaH, jp: 'メニュー', variant: 'secondary', icon: 'home' }));
  }

  /** Écran système livré (ui/screens/system) pour une erreur de salon ; false si le kit manque. */
  private systemError(code: string, message: string) {
    const state = code === 'not-found' ? 'not-found' : code === 'full' ? 'full' : 'error';
    if (!hasSystemKit(this, state)) return false;
    this.clear();
    net.leave();
    const retry = () => this.stepEntry({ mode: 'join' });
    const menu = { label: 'Menu', icon: 'home', onClick: () => this.quit() };
    if (state === 'not-found') openSystemScreen(this, state, 'Salon introuvable', 'Vérifie le code ou demande un nouveau lien.', [{ label: 'Modifier le code', icon: 'link', onClick: retry }, menu]);
    else if (state === 'full') openSystemScreen(this, state, 'Salon complet', message, [{ label: 'Autre salon', icon: 'users', onClick: retry }, menu]);
    else openSystemScreen(this, state, 'Une erreur est survenue', message, [{ label: 'Réessayer', icon: 'refresh', onClick: retry }, menu]);
    return true;
  }

  private flash(msg: string) {
    const { width: W, height: H } = this.scale;
    const t = this.add
      .text(W / 2, H - 170, msg, { fontFamily: FONT.ui, fontSize: '30px', color: CSS.washi, fontStyle: 'bold', backgroundColor: CSS.ink, padding: { x: 22, y: 12 } })
      .setOrigin(0.5)
      .setDepth(50);
    this.time.delayedCall(2200, () => t.destroy());
  }

  private quit() {
    net.leave();
    this.scene.start('Menu');
  }
}
