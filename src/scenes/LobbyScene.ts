import Phaser from 'phaser';
import QRCode from 'qrcode';
import { CATS } from '../config/cats';
import { ASSET_SCALE, CSS, FONT, PALETTE, PLAYER_COLORS, PLAYER_CSS } from '../config/constants';
import { playMusic } from '../audio/music';
import { services } from '../services';
import { Button, bilingualTitle, fitArt, slice, washiPanel } from '../ui/widgets';
import { brushBanner } from '../ui/artKit';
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
    this.layer.add(washiPanel(this, W / 2, H / 2, 600, 260));
    const [a, b] = bilingualTitle(this, W / 2, H / 2 - 40, '接続中…', 'Connexion au serveur de salons', 44);
    this.layer.add([a, b]);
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
    const { width: W, height: H } = this.scale;
    const join = data.mode === 'join';
    const needCode = join && !data.code;
    this.layer.add(washiPanel(this, W / 2, H / 2, 700, needCode ? 560 : 440));
    const top = H / 2 - (needCode ? 215 : 155);
    const [a, b] = join
      ? bilingualTitle(this, W / 2, top, '参加する', data.code ? `Rejoindre le salon ${data.code}` : 'Rejoindre un salon', 46)
      : bilingualTitle(this, W / 2, top, '部屋を作る', 'Créer un salon', 46);
    this.layer.add([a, b]);

    let y = top + 105;
    this.layer.add(this.add.text(W / 2 - 280, y, '名前 · Ton nom', { fontFamily: FONT.ui, fontSize: '20px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0, 0.5));
    const name = domInput(this, W / 2 + 70, y, 360, 64, { value: this.profile.name, maxLength: NAME_MAX, placeholder: 'Ton pseudo', id: 'mmg-entry-name', label: '名前 · Ton nom' });
    name.classList.add('mmg-net');
    let code: HTMLInputElement | null = null;
    if (needCode) {
      y += 100;
      this.layer.add(this.add.text(W / 2 - 280, y, 'コード · Code', { fontFamily: FONT.ui, fontSize: '20px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0, 0.5));
      code = domInput(this, W / 2 + 70, y, 360, 80, { maxLength: 4, upper: true, placeholder: 'ABCD', id: 'mmg-room-code', label: 'コード · Code du salon (4 lettres)' });
      code.classList.add('mmg-net');
    }
    y += 70;
    this.layer.add(this.add.text(W / 2, y, 'Tu choisiras ton chat dans le salon.', { fontFamily: FONT.ui, fontSize: '16px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0.5).setAlpha(0.7));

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
    const by = H / 2 + (needCode ? 210 : 150);
    this.layer.add(new Button(this, W / 2 + 130, by, join ? '参加!' : '作る!', go, { w: 280, h: 80, sub: join ? 'Rejoindre' : 'Créer le salon', fontSize: 28 }));
    this.layer.add(new Button(this, W / 2 - 170, by, '戻る', () => this.quit(), { w: 200, h: 80, sub: 'Retour', variant: 'secondary', fontSize: 24 }));
  }



  // ---------------------------------------------------------------------------
  // Salon
  // ---------------------------------------------------------------------------

  private renderRoom(room: RoomInfo) {
    const { width: W, height: H } = this.scale;
    const lx = W / 2 - 330;
    const rx = W / 2 + 290;
    // Partie fixe (une seule fois par salon)
    if (this.qrFor !== room.code) {
      this.clear();
      this.qrFor = room.code;
      this.layer.add(washiPanel(this, lx, H / 2, 520, 640));
      if (this.textures.exists('scr-lobby-title_jp')) {
        // Titre calligraphié 集合 + bandeau « Salon » (maquette 06-lobby)
        this.layer.add(fitArt(this.add.image(lx, 72, 'scr-lobby-title_jp'), 250));
        this.layer.add(brushBanner(this, lx, 118, 'Salon — invite tes amis', { fontSize: 18, angle: -2, padX: 36 }));
      } else {
        const [a, b] = bilingualTitle(this, lx, 70, 'オンライン対戦', 'Salon en ligne — invite tes amis', 40);
        this.layer.add([a, b]);
      }
      // Code du salon sur son sceau (room/code-seal, 9-slice), sinon texte seul
      const seal = slice(this, 'scr-room-code-seal', 330, 96);
      if (seal) this.layer.add(seal.setPosition(lx, 186));
      const code = this.add
        .text(lx, seal ? 184 : 168, room.code, seal
          ? { fontFamily: FONT.title, fontSize: '58px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 4 }
          : { fontFamily: FONT.title, fontSize: '72px', color: CSS.vermilion, stroke: CSS.ink, strokeThickness: 10 })
        .setOrigin(0.5)
        .setName('room-code');
      this.layer.add(code);
      const url = inviteUrl(room.code, room.lan);
      const hint = this.add
        .text(lx, 640, `Scanne le QR code ou tape le code\n${url}`, {
          fontFamily: FONT.ui, fontSize: '14px', color: CSS.ink, fontStyle: 'bold', align: 'center', wordWrap: { width: 480, useAdvancedWrap: true },
        })
        .setOrigin(0.5);
      this.layer.add(hint);
      this.makeQr(url, lx, 418);
      // [média] boutons Kawaii Cam / micro à droite du QR code, aperçu de sa Kawaii Cam à gauche
      kawaii()?.setLobbyLayout({ cam: [lx + 207, 360], mic: [lx + 207, 462], size: 62, preview: [lx - 207, 410, 100] });

      this.layer.add(washiPanel(this, rx, H / 2, 620, 640));
      this.layer.add(this.add.text(rx, 74, 'プレイヤー · Joueurs', { fontFamily: FONT.title, fontSize: '28px', color: CSS.ink }).setOrigin(0.5));

      // Mon nom
      this.layer.add(this.add.text(rx - 280, 392, '名前 · Ton nom', { fontFamily: FONT.ui, fontSize: '17px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0, 0.5));
      const input = domInput(this, rx + 90, 392, 300, 50, {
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
      this.layer.add(this.add.text(rx - 280, 438, 'あなたの猫 · Ton chat', { fontFamily: FONT.ui, fontSize: '17px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0, 0.5));

      this.layer.add(new Button(this, rx - 160, H - 58, '戻る', () => this.quit(), { w: 220, h: 72, sub: 'Quitter le salon', variant: 'secondary', fontSize: 24 }));
      this.startBtn = null;
      if (room.hostId === net.you) {
        this.startBtn = new Button(this, rx + 140, H - 58, '開始!', () => net.start(), { w: 280, h: 72, sub: 'Lancer la partie', fontSize: 30 });
        this.layer.add(this.startBtn);
      }
    }

    // Partie dynamique
    this.dyn.removeAll(true);
    this.talkDots.clear();
    const me = room.players.find((p) => p.id === net.you);
    room.players.forEach((p, i) => {
      const y = 128 + i * 62;
      const row = this.add.container(rx - 280, y);
      const g = this.add.graphics();
      g.fillStyle(p.id === net.you ? 0xfff3d6 : PALETTE.washi, 1);
      g.fillRoundedRect(0, -28, 560, 56, 12);
      g.lineStyle(3, PALETTE.ink, 1);
      g.strokeRoundedRect(0, -28, 560, 56, 12);
      const dot = this.add.circle(30, 0, 20, PLAYER_COLORS[p.seat]).setStrokeStyle(3, PALETTE.ink);
      const n = this.add.text(30, 0, `${p.seat + 1}`, { fontFamily: FONT.title, fontSize: '20px', color: CSS.washi }).setOrigin(0.5);
      const cat = CATS.find((c) => c.id === p.catId) ?? CATS[0];
      const img = this.textures.exists(`cat-icon-${cat.id}`)
        ? fitArt(this.add.image(84, 0, `cat-icon-${cat.id}`), 52) // tête livrée (cats/<id>/icon)
        : this.add.image(84, 26, `cat-${cat.id}`).setScale(ASSET_SCALE * 0.5).setOrigin(0.5, 224 / 256);
      const name = this.add.text(120, -12, p.name, { fontFamily: FONT.title, fontSize: '20px', color: PLAYER_CSS[p.seat], stroke: CSS.ink, strokeThickness: 4 }).setOrigin(0, 0.5);
      const sub = this.add.text(120, 14, `${cat.nameJp} ${cat.name}`, { fontFamily: FONT.ui, fontSize: '14px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0, 0.5);
      const tags = [p.id === room.hostId ? 'ホスト · hôte' : '', p.id === net.you ? '(toi)' : ''].filter(Boolean).join('  ');
      const media = [p.cam ? '📷 Cam' : '', p.mic ? '🎤 Micro' : ''].filter(Boolean).join('  ');
      const tag = this.add.text(548, media ? -11 : 0, tags, { fontFamily: FONT.ui, fontSize: '15px', color: CSS.vermilion, fontStyle: 'bold' }).setOrigin(1, 0.5);
      // [média] statut Kawaii Cam / micro du joueur
      const mediaTag = this.add.text(548, 13, media, { fontFamily: FONT.ui, fontSize: '13px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(1, 0.5);
      this.talkDots.set(p.id, dot);
      row.add([g, dot, n, img, name, sub, tag, mediaTag]);
      this.dyn.add(row);
    });
    for (let i = room.players.length; i < ROOM_MAX_PLAYERS; i++) {
      this.dyn.add(
        this.add.text(rx, 128 + i * 62, '— place libre · en attente d\'un joueur —', { fontFamily: FONT.ui, fontSize: '15px', color: '#8a7f70', fontStyle: 'bold' }).setOrigin(0.5),
      );
    }

    // Choix du chat
    // Plus de 4 chats : une seule rangée de petites cases (nom court), pour tenir dans le panneau
    const compact = CATS.length > 4;
    CATS.forEach((c, i) => {
      const x = compact ? rx + (i - (CATS.length - 1) / 2) * 72 : rx - 225 + i * 150;
      const y = compact ? 506 : 520;
      const sel = (me?.catId ?? this.profile.catId) === c.id;
      const card = this.add.container(x, y);
      if (compact && this.textures.exists('scr-selection-portrait-frame') && this.textures.exists(`cat-icon-${c.id}`)) {
        card.add(this.add.image(0, 0, sel ? 'scr-selection-portrait-active' : 'scr-selection-portrait-frame').setDisplaySize(68, 68));
        card.add(fitArt(this.add.image(0, -1, `cat-icon-${c.id}`), 52));
        card.add(this.add.text(0, 46, c.name, { fontFamily: FONT.ui, fontSize: '12px', color: CSS.ink, fontStyle: 'bold', stroke: CSS.washi, strokeThickness: 3 }).setOrigin(0.5));
        if (sel && this.textures.exists('scr-selection-selected')) card.add(this.add.image(26, 24, 'scr-selection-selected').setScale(0.28));
        card.setSize(70, 96).setInteractive({ useHandCursor: true });
        card.on('pointerup', () => this.setProfile(this.profile.name, c.id));
        this.dyn.add(card);
        return;
      }
      if (compact) card.setScale(0.5);
      if (this.textures.exists('scr-selection-portrait-frame') && this.textures.exists(`cat-icon-${c.id}`)) {
        // Cadres de la maquette 07-selection : portrait-frame / portrait-active + coche, tête du chat
        card.add(this.add.image(0, -6, sel ? 'scr-selection-portrait-active' : 'scr-selection-portrait-frame').setDisplaySize(104, 104));
        card.add(fitArt(this.add.image(0, -8, `cat-icon-${c.id}`), 80));
        card.add(this.add.text(0, 56, `${c.nameJp} ${c.name}`, { fontFamily: FONT.ui, fontSize: '13px', color: CSS.ink, fontStyle: 'bold', stroke: CSS.washi, strokeThickness: 3 }).setOrigin(0.5));
        if (sel && this.textures.exists('scr-selection-selected')) card.add(this.add.image(42, 34, 'scr-selection-selected').setScale(0.4));
        card.setSize(132, 124).setInteractive({ useHandCursor: true });
        card.on('pointerup', () => this.setProfile(this.profile.name, c.id));
        this.dyn.add(card);
        return;
      }
      const g = this.add.graphics();
      g.fillStyle(PALETTE.ink, 1);
      g.fillRoundedRect(-66, -56 + 4, 132, 112, 14);
      g.fillStyle(sel ? PLAYER_COLORS[me?.seat ?? 0] : PALETTE.washi, 1);
      g.fillRoundedRect(-66, -56, 132, 112, 14);
      g.lineStyle(sel ? 5 : 3, sel ? PALETTE.gold : PALETTE.ink, 1);
      g.strokeRoundedRect(-66, -56, 132, 112, 14);
      const img = this.add.image(0, 22, `cat-${c.id}`).setScale(ASSET_SCALE * 0.7).setOrigin(0.5, 224 / 256);
      const t = this.add.text(0, 40, `${c.nameJp} ${c.name}`, { fontFamily: FONT.ui, fontSize: '13px', color: CSS.ink, fontStyle: 'bold', stroke: CSS.washi, strokeThickness: 3 }).setOrigin(0.5);
      card.add([g, img, t]);
      card.setSize(132, 112).setInteractive({ useHandCursor: true });
      card.on('pointerup', () => this.setProfile(this.profile.name, c.id));
      this.dyn.add(card);
    });

    const host = room.hostId === net.you;
    if (this.startBtn) this.startBtn.setDisabled(room.players.length < ROOM_MIN_PLAYERS);
    const status = host
      ? room.players.length < ROOM_MIN_PLAYERS ? 'Il faut au moins 2 joueurs' : `${room.players.length} joueurs prêts : lance quand tu veux !`
      : "ホストを待っています… En attente du lancement par l'hôte";
    this.dyn.add(this.add.text(rx, 600, status, { fontFamily: FONT.ui, fontSize: '16px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0.5));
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
      img.setScale(300 / img.width);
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
    this.layer.add(washiPanel(this, W / 2, H / 2, 760, 400));
    const [a] = bilingualTitle(this, W / 2, H / 2 - 120, jp, '', 46, CSS.vermilion);
    this.layer.add(a);
    this.layer.add(
      this.add.text(W / 2, H / 2 - 20, fr, { fontFamily: FONT.ui, fontSize: '20px', color: CSS.ink, fontStyle: 'bold', align: 'center', wordWrap: { width: 680 } }).setOrigin(0.5),
    );
    if (retry) this.layer.add(new Button(this, W / 2 + 130, H / 2 + 110, '再入力', () => this.stepEntry({ mode: 'join' }), { w: 220, h: 72, sub: 'Autre code', fontSize: 24 }));
    this.layer.add(new Button(this, retry ? W / 2 - 130 : W / 2, H / 2 + 110, 'メニュー', () => this.quit(), { w: 220, h: 72, sub: 'Menu', variant: 'secondary', fontSize: 24 }));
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
      .text(W / 2, H - 140, msg, { fontFamily: FONT.ui, fontSize: '20px', color: CSS.washi, fontStyle: 'bold', backgroundColor: CSS.ink, padding: { x: 14, y: 8 } })
      .setOrigin(0.5)
      .setDepth(50);
    this.time.delayedCall(2200, () => t.destroy());
  }

  private quit() {
    net.leave();
    this.scene.start('Menu');
  }
}
