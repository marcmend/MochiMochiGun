import Phaser from 'phaser';
import { CSS, FONT } from '../config/constants';
import { services } from '../services';
import { playMusic } from '../audio/music';
import { Button, bilingualTitle, fitArt, washiPanel } from '../ui/widgets';
import { roundIconButton } from '../ui/artKit';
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

    const px = W * 0.64;
    // Kit livré (mockups/04-menu.png) : nuit, lanternes, logo, rouleau ; sinon panneau washi
    const kit = this.textures.exists('ui-bg-night') && this.textures.exists('ui-scroll_body') && this.textures.exists('logo');
    const y0 = kit ? 215 : 230;
    if (kit) {
      const bg = this.add.image(W / 2, H / 2, 'ui-bg-night');
      bg.setScale(Math.max(W / bg.width, H / bg.height));
      for (const [lx, ly, d] of [[W * 0.05, 40, 0], [W * 0.44, 30, 500], [W * 0.95, 50, 900]] as const) {
        if (!this.textures.exists('scr-menu-lantern')) break;
        const l = this.add.image(lx, ly, 'scr-menu-lantern').setOrigin(0.5, 0).setScale(0.42);
        this.tweens.add({ targets: l, angle: { from: -4, to: 4 }, duration: 1800, delay: d, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      fitArt(this.add.image(W * 0.24, 128, 'logo'), 380);
      const moshi = fitArt(this.add.image(W * 0.24, H * 0.66, 'moshi'), 400);
      this.tweens.add({ targets: moshi, y: moshi.y - 8, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // Rouleau : corps 9-slice + baguettes haut/bas
      this.add.image(px, H / 2, 'ui-scroll_body').setDisplaySize(480, 560);
      this.add.image(px, H / 2 - 285, 'ui-scroll_top').setDisplaySize(540, 30);
      this.add.image(px, H / 2 + 285, 'ui-scroll_bottom').setDisplaySize(540, 30);
      if (this.textures.exists('scr-menu-title_jp')) fitArt(this.add.image(px, 92, 'scr-menu-title_jp'), 240);
      else bilingualTitle(this, px, 80, '道場', '', 50);
      this.add.text(px, 140, 'Menu principal', { fontFamily: FONT.title, fontSize: '26px', color: '#9E1B14' }).setOrigin(0.5);
    } else {
      const moshi = fitArt(this.add.image(W * 0.24, H * 0.56, 'moshi'), 380);
      this.tweens.add({ targets: moshi, angle: 3, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      washiPanel(this, px, H / 2, 520, 600);
      bilingualTitle(this, px, 92, 'モシの大会', 'Le Tournoi de Moshi', 50);
    }

    new Button(this, px, y0, 'ローカル対戦', () => this.scene.start('Setup'), { w: 400, h: 84, sub: 'Jouer en local — un seul téléphone' });
    new Button(this, px, y0 + 104, 'オンライン', () => this.scene.start('Lobby', { mode: 'create' }), { w: 400, h: 84, sub: 'Créer un salon — un téléphone chacun', variant: 'dark' });
    new Button(this, px, y0 + 208, '参加する', () => this.scene.start('Lobby', { mode: 'join' }), { w: 400, h: 84, sub: 'Rejoindre un salon (code ou QR)', variant: 'dark' });
    new Button(this, px, y0 + 312, '遊び方', () => this.showHelp(), { w: 400, h: 84, sub: 'Comment jouer', variant: 'secondary' });
    // Réglages (maquette 20-settings) : roue crantée en haut à droite
    roundIconButton(this, W - (W - 1280) / 2 - 84, 62, 'settings', () => openSettings(this));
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
