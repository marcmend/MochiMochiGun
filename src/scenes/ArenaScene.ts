import Phaser from 'phaser';
import { ASSET_SCALE, CSS, FONT, PALETTE } from '../config/constants';
import { services, type MatchSetup, type SetupPlayer } from '../services';
import { playMusic } from '../audio/music';
import { Button, fitArt } from '../ui/widgets';
import { brushBanner, fitRect, nightBackground, roundIconButton } from '../ui/artKit';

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
    const ox = (W - 1280) / 2;
    const playable = playableArenas(this);
    if (!playable.includes(this.selected)) this.selected = playable[0];

    nightBackground(this);
    const moon = this.add.graphics();
    moon.lineStyle(6, 0x4a4a8c, 0.7).strokeCircle(W / 2, 400, 470);
    roundIconButton(this, ox + 84, 62, 'back', () => this.scene.start('Setup'));

    if (this.textures.exists('scr-arena-title_jp')) fitRect(this.add.image(W / 2, 58, 'scr-arena-title_jp'), 260, 72);
    else this.add.text(W / 2, 58, '舞台選択', { fontFamily: FONT.brush, fontSize: '56px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 8 }).setOrigin(0.5);
    brushBanner(this, W / 2, 102, 'Choisis l’arène', { fontSize: 22 });

    ARENAS.forEach((a, i) => {
      // Rect de la maquette pour la 1re carte : 97,138 528×210 ; grille 2×2
      const x = ox + 97 + (i % 2) * 555 + 264;
      const y = 138 + Math.floor(i / 2) * 220 + 105;
      this.card(a, x, y, playable.includes(a.id));
    });
    this.refresh();

    new Button(this, ox + 451 + 189, 593 + 39, '✓  Valider', () => this.go(), { w: 378, h: 78, fontSize: 32 });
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
    root.add(this.add.text(-232, 26, a.fr, { fontFamily: FONT.title, fontSize: '22px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 5 }).setOrigin(0, 0.5));
    if (!open) {
      root.add(this.add.text(-232, 62, 'Bientôt', { fontFamily: FONT.ui, fontSize: '16px', color: CSS.gold, fontStyle: 'bold' }).setOrigin(0, 0.5));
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
      c.root.setScale(on ? 1.02 : 1);
    }
    // Le décor 3D d'arrière-plan suit la sélection (préchargé pendant l'intro)
    services.bg3d?.loadArena(this.selected);
  }

  private go() {
    const setup: MatchSetup = { players: this.players, arenaId: this.selected };
    this.scene.start('Intro', setup);
  }
}
