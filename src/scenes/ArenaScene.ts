import Phaser from 'phaser';
import { ASSET_SCALE, CSS, FONT, PALETTE } from '../config/constants';
import { services, type MatchSetup, type SetupPlayer } from '../services';
import { playMusic } from '../audio/music';
import { Button, fitArt, UI } from '../ui/widgets';
import { fitRect, nightBackground, screenHeader } from '../ui/artKit';

/** Arènes connues, dans l'ordre de la maquette 09-arena.png. */
export const ARENAS: Array<{ id: string; jp: string; fr: string }> = [
  { id: 'shrine-torii', jp: '鳥居', fr: 'Sanctuaire Torii' },
  { id: 'neo-shibuya', jp: '渋谷', fr: 'Néo-Shibuya' },
  { id: 'onsen-volcan', jp: '温泉', fr: 'Onsen volcanique' },
  { id: 'moshi-salon', jp: 'モシの部屋', fr: 'Le Salon de Moshi' },
];

/**
 * Arènes jouables : terrain peint + masque livrés (arenas/<id>/terrain*.png).
 * Le Sanctuaire Torii reste toujours jouable (terrain procédural de repli).
 */
export function playableArenas(scene: Phaser.Scene): string[] {
  const ids = ARENAS.map((a) => a.id).filter(
    (id) => scene.textures.exists(`terrain-${id}`) && scene.textures.exists(`terrain-mask-${id}`),
  );
  return ids.includes('shrine-torii') ? ids : ['shrine-torii', ...ids];
}

/** Choix de l'arène (maquette 09-arena.png, ui/screens/arena/layout.json), avant l'intro. */
export class ArenaScene extends Phaser.Scene {
  private players: SetupPlayer[] = [];
  private selected = 'shrine-torii';
  private cards = new Map<string, { frame: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics; check?: Phaser.GameObjects.Image; root: Phaser.GameObjects.Container }>();

  constructor() {
    super('Arena');
  }

  init(data: { players: SetupPlayer[] }) {
    this.players = data.players ?? [];
    this.cards.clear();
  }

  create() {
    playMusic(this, 'menu');
    const { width: W } = this.scale;
    const playable = playableArenas(this);
    if (!playable.includes(this.selected)) this.selected = playable[0];

    nightBackground(this);
    const moon = this.add.graphics();
    moon.lineStyle(6, 0x4a4a8c, 0.7).strokeCircle(W / 2, 400, 470);
    screenHeader(this, { jp: '舞台選択', fr: 'Choisis l’arène', jpImage: 'scr-arena-title_jp', back: () => this.scene.start('Setup') });

    ARENAS.forEach((a, i) => {
      // Rect de la maquette pour la 1re carte : 97,138 528×210 ; grille 2×2
      const x = W / 2 + ((i % 2) - 0.5) * 540;
      const y = 272 + Math.floor(i / 2) * 210;
      this.card(a, x, y, playable.includes(a.id));
    });
    this.refresh();

    new Button(this, W / 2, UI.ctaY, 'Valider', () => this.go(), { w: 437, h: UI.ctaH, jp: '決定', icon: 'check' });
  }

  private card(a: { id: string; jp: string; fr: string }, x: number, y: number, open: boolean) {
    const root = this.add.container(x, y);
    const kitFrame = this.textures.exists('scr-arena-thumb_normal');
    let frame: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
    if (kitFrame) {
      frame = this.add.image(0, 0, open ? 'scr-arena-thumb_normal' : 'scr-arena-thumb_locked').setDisplaySize(540, 218);
    } else {
      frame = this.add.graphics();
      frame.fillStyle(PALETTE.ink, 1).fillRoundedRect(-270, -109, 540, 218, 16);
    }
    root.add(frame);

    // Illustration : preview dédiée (déjà assombrie à gauche), sinon vignette de l'arène recadrée
    const pv = `scr-arena-preview_${a.id}`;
    const inner = { w: 512, h: 196 };
    if (this.textures.exists(pv)) {
      root.add(this.add.image(0, 0, pv).setDisplaySize(inner.w, inner.h));
    } else if (this.textures.exists(`arena-thumb-${a.id}`)) {
      const img = this.add.image(0, 0, `arena-thumb-${a.id}`);
      const k = inner.w / img.width;
      const ch = inner.h / k;
      img.setCrop(0, (img.height - ch) / 2, img.width, ch).setScale(k);
      root.add(img);
      if (this.textures.exists('scr-arena-label')) root.add(this.add.image(-inner.w / 2, 0, 'scr-arena-label').setOrigin(0, 0.5).setScale(ASSET_SCALE * (inner.h / 210)));
    }
    if (!open) root.add(this.add.rectangle(0, 0, inner.w, inner.h, PALETTE.ink, 0.55));

    // Nom japonais (title_jp de l'arène) et français
    const tk = `arena-title-${a.id}`;
    if (this.textures.exists(tk)) root.add(fitRect(this.add.image(-150, -40, tk), 210, 66));
    else root.add(this.add.text(-150, -40, a.jp, { fontFamily: FONT.brush, fontSize: '46px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 8 }).setOrigin(0.5));
    const fr = this.add.text(-236, 30, a.fr, { fontFamily: FONT.title, fontSize: '30px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 8 }).setOrigin(0, 0.5);
    if (fr.width > 300) fr.setScale(300 / fr.width);
    root.add(fr);
    if (!open) {
      root.add(this.add.text(-236, 72, 'Bientôt', { fontFamily: FONT.title, fontSize: '26px', color: CSS.gold, stroke: CSS.ink, strokeThickness: 7 }).setOrigin(0, 0.5));
      if (!kitFrame && this.textures.exists('icon-lock')) root.add(fitArt(this.add.image(222, -62, 'icon-lock'), 40));
    }

    let check: Phaser.GameObjects.Image | undefined;
    if (this.textures.exists('scr-pass-play-selected')) {
      check = this.add.image(214, -58, 'scr-pass-play-selected').setScale(ASSET_SCALE * 1.1);
      root.add(check);
    }
    if (open) {
      root.setSize(540, 218).setInteractive({ useHandCursor: true });
      root.on('pointerup', () => {
        this.selected = a.id;
        this.refresh();
      });
    }
    this.cards.set(a.id, { frame, check, root });
  }

  private refresh() {
    for (const [id, c] of this.cards) {
      const on = id === this.selected;
      if (c.frame instanceof Phaser.GameObjects.Image && c.frame.texture.key !== 'scr-arena-thumb_locked') {
        c.frame.setTexture(on && this.textures.exists('scr-arena-thumb_active') ? 'scr-arena-thumb_active' : 'scr-arena-thumb_normal').setDisplaySize(540, 218);
      }
      c.check?.setVisible(on);
      c.root.setScale(on ? 0.94 : 0.9);
    }
    // Le décor 3D d'arrière-plan suit la sélection (préchargé pendant l'intro)
    services.bg3d?.loadArena(this.selected);
  }

  private go() {
    const setup: MatchSetup = { players: this.players, arenaId: this.selected };
    this.scene.start('Intro', setup);
  }
}
