import Phaser from 'phaser';
import { CSS, FONT, PALETTE } from '../config/constants';
import { services } from '../services';
import { playMusic } from '../audio/music';
import { Button, bilingualTitle, fitArt, UI, jpText, uiText, washiPanel } from '../ui/widgets';
import { roundIconButton, screenHeader } from '../ui/artKit';
import { CATS } from '../config/cats';
import { playSfx } from '../audio/sfx';
import { openSettings } from '../ui/Settings';
import { hasTutorialKit, openTutorial } from '../ui/Tutorial';
import { hasSystemKit, openSystemScreen } from '../ui/SystemScreen';
// [réseau] mode en ligne
import { net } from '../net/NetSession';
import { netToast } from '../net/netUi';
import { takeRoomParam } from './LobbyScene';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(data?: { netMessage?: { jp: string; fr: string } }) {
    // [réseau] revenir au menu = quitter le salon en ligne ; lien/QR « ?room=ABCD » = rejoindre direct
    net.leave();
    const room = takeRoomParam();
    if (room) {
      this.scene.start('Lobby', { mode: 'join', code: room });
      return;
    }
    services.bg3d?.setMode('menu');
    playMusic(this, 'menu');
    const { width: W, height: H } = this.scale;
    this.cameras.main.fadeIn(250, 27, 27, 47);

    // Colonne gauche : logo + Moshi (décor) ; colonne droite : 4 grandes cartes (2×2)
    const cardW = 340;
    const cardH = 224;
    const gap = 24;
    const gridR = W - Math.max(48, (W - 1280) / 2 - 40);
    const gx = gridR - cardW * 2 - gap; // bord gauche de la grille
    const cx = (gx + gridR) / 2;
    const leftX = gx / 2;
    if (this.textures.exists('ui-bg-night')) {
      const bg = this.add.image(W / 2, H / 2, 'ui-bg-night');
      bg.setScale(Math.max(W / bg.width, H / bg.height));
    }
    if (this.textures.exists('logo')) fitArt(this.add.image(leftX, 132, 'logo'), Math.min(400, gx - 40));
    else bilingualTitle(this, leftX, 92, 'モシの大会', 'Le Tournoi de Moshi', 50, CSS.washi);
    const moshi = fitArt(this.add.image(leftX, H * 0.665, 'moshi'), Math.min(400, gx - 40));
    this.tweens.add({ targets: moshi, y: moshi.y - 8, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // En-tête de la colonne : 道場 + « Menu principal »
    screenHeader(this, { jp: '道場', fr: 'Menu principal', jpImage: 'scr-menu-title_jp', x: cx });

    const y1 = 190 + cardH / 2;
    const y2 = y1 + cardH + gap;
    const c1 = gx + cardW / 2;
    const c2 = c1 + cardW + gap;
    menuCard(this, c1, y1, cardW, cardH, { jp: 'ローカル対戦', fr: 'Jouer en local', hint: '1 téléphone pour tous', art: 'local', primary: true }, () => this.scene.start('Setup'));
    menuCard(this, c2, y1, cardW, cardH, { jp: 'オンライン', fr: 'Créer un salon', hint: '1 téléphone chacun', art: 'users' }, () => this.scene.start('Lobby', { mode: 'create' }));
    menuCard(this, c1, y2, cardW, cardH, { jp: '参加する', fr: 'Rejoindre', hint: 'Code ou QR code', art: 'qr' }, () => this.scene.start('Lobby', { mode: 'join' }));
    menuCard(this, c2, y2, cardW, cardH, { jp: '遊び方', fr: 'Comment jouer', hint: 'Les règles en 4 pages', art: 'help' }, () => this.showHelp());
    // Réglages : roue crantée en haut à droite, avec sa légende
    roundIconButton(this, W - Math.max(70, (W - 1280) / 2 + 20), 66, 'settings', () => openSettings(this), 92, 'Réglages');
    if (data?.netMessage) {
      // Écran système livré (salon fermé / connexion perdue), sinon simple bandeau
      const m = data.netMessage;
      const state = m.jp === '部屋が閉じた' ? 'left' : 'reconnecting';
      if (hasSystemKit(this, state)) {
        if (state === 'left') openSystemScreen(this, state, 'Salon fermé', m.fr, [{ label: 'Continuer', icon: 'user', onClick: () => {} }]);
        else openSystemScreen(this, state, 'Connexion perdue', m.fr, [{ label: 'Retour au menu', icon: 'home', onClick: () => {}, secondary: true }]);
      } else netToast(this, m.jp, m.fr, 4000);
    }
  }

  private showHelp() {
    if (hasTutorialKit(this)) return void openTutorial(this); // tutoriel illustré livré (src/ui/Tutorial.ts)
    const { width: W, height: H } = this.scale;
    const layer = this.add.container(0, 0).setDepth(100);
    const bg = this.add.rectangle(W / 2, H / 2, W, H, 0x1b1b2f, 0.7).setInteractive();
    const panel = washiPanel(this, W / 2, H / 2, 900, 580);
    const [t1, t2] = bilingualTitle(this, W / 2, 80, '遊び方', 'Comment jouer', 44);
    const lines = [
      '🎯  Viser : pose ton doigt sur ton chat, tire en arrière comme un lance-pierre, relâche pour tirer.',
      '❤️  PV : chaque coup reçu t\'en retire. Moins tu as de PV, plus tu voles loin. À 0 PV, K.O. : ton chat tombe de l\'arène.',
      '🧧  Omamori : tu en as 3 (une vie chacun). Un K.O. ou une sortie d\'arène (mer, vide, bords) en coûte un. Le dernier chat debout gagne.',
      '🎐  Vent : la carpe koinobori indique sa force et sa direction. Il change à chaque tour.',
      '🌸  Sakura : la fleur se remplit quand tu touches ou es touché. Pleine, elle débloque ton Hissatsu.',
      '🐱  Moshi : tous les 3 tours de table, il rend un Jugement qui change les règles.',
      '👆  Glisse ailleurs sur l\'écran pour regarder l\'arène. ◀ ▶ et ⤒ pour bouger (jauge de Ki).',
    ];
    const text = this.add
      .text(W / 2 - 400, 150, lines.join('\n\n'), {
        fontFamily: FONT.ui,
        fontSize: '19px',
        color: CSS.ink,
        fontStyle: 'bold',
        wordWrap: { width: 800 },
        lineSpacing: 2,
      });
    const close = new Button(this, W / 2, H - 70, '閉じる', () => layer.destroy(), { w: 220, h: 64, sub: 'Fermer' });
    layer.add([bg, panel, t1, t2, text, close]);
  }
}

/**
 * Carte de choix du menu : grande zone tactile avec une illustration (têtes de chats ou icône),
 * le libellé japonais en surtitre et le libellé français en gros, plus une ligne d'aide.
 * La carte principale est vermillon (texte washi), les autres en washi (texte encre).
 */
function menuCard(
  scene: Phaser.Scene, x: number, y: number, w: number, h: number,
  o: { jp: string; fr: string; hint: string; art: string; primary?: boolean }, onClick: () => void,
) {
  const c = scene.add.container(x, y);
  const fill = o.primary ? PALETTE.vermilion : PALETTE.washi;
  const ink = o.primary ? CSS.washi : CSS.ink;
  const g = scene.add.graphics();
  const draw = (pressed: boolean) => {
    const dy = pressed ? 5 : 0;
    g.clear();
    g.fillStyle(PALETTE.ink, 1).fillRoundedRect(-w / 2, -h / 2 + 8, w, h, 22);
    g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2 + dy, w, h, 22);
    g.lineStyle(5, PALETTE.ink, 1).strokeRoundedRect(-w / 2, -h / 2 + dy, w, h, 22);
    g.lineStyle(2, o.primary ? PALETTE.gold : 0xb08a4a, 0.9).strokeRoundedRect(-w / 2 + 8, -h / 2 + 8 + dy, w - 16, h - 16, 16);
    inner.y = dy;
  };
  const inner = scene.add.container(0, 0);
  // Illustration (haut de la carte) : pastille + icône, ou deux têtes de chats pour le local
  const artY = -h / 2 + 50;
  const disc = scene.add.circle(0, artY, 36, o.primary ? PALETTE.washi : PALETTE.gold).setStrokeStyle(4, PALETTE.ink);
  inner.add(disc);
  if (o.art === 'local') {
    disc.setRadius(0);
    const heads = [CATS[0], CATS[1]].map((cat) => `cat-icon-${cat.id}`).filter((k) => scene.textures.exists(k));
    heads.forEach((k, i) => {
      const d = scene.add.circle((i - (heads.length - 1) / 2) * 72, artY, 36, PALETTE.washi).setStrokeStyle(4, PALETTE.ink);
      inner.add([d, fitArt(scene.add.image(d.x, artY, k), 62)]);
    });
    if (scene.textures.exists('icon-users') && !heads.length) inner.add(fitArt(scene.add.image(0, artY, 'icon-users'), 48));
  } else if (scene.textures.exists(`icon-${o.art}`)) {
    inner.add(fitArt(scene.add.image(0, artY, `icon-${o.art}`), 44));
  }
  inner.add(jpText(scene, 0, artY + 62, o.jp, UI.buttonJp, ink).setAlpha(0.95));
  const fr = scene.add.text(0, artY + 104, o.fr, { fontFamily: FONT.title, fontSize: `${UI.button}px`, color: ink }).setOrigin(0.5);
  if (fr.width > w - 30) fr.setScale((w - 30) / fr.width);
  inner.add(fr);
  inner.add(uiText(scene, 0, artY + 144, o.hint, { size: UI.min, color: o.primary ? CSS.washi : UI.inkSoft }).setAlpha(0.95));
  c.add([g, inner]);
  draw(false);
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => draw(true));
  c.on('pointerout', () => draw(false));
  c.on('pointerup', () => {
    draw(false);
    playSfx(scene, 'ui-click');
    onClick();
  });
  return c;
}
