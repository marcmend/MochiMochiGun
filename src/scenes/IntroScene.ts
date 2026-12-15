import Phaser from 'phaser';
import { catById } from '../config/cats';
import { ASSET_SCALE, CSS, FONT, PALETTE, PLAYER_COLORS, PLAYER_CSS } from '../config/constants';
import { firstTexture, fitArt, hasKanji } from '../ui/widgets';
import { services, type MatchSetup } from '../services';
import { newBattleTrack, playMusic } from '../audio/music';
import { brushBanner, hueShift } from '../ui/artKit';
import { ARENAS } from './ArenaScene';

/**
 * Ouverture du combat par Moshi :
 * shōji qui s'ouvre → Moshi sur son trône → présentation de chaque combattant → arène → 「始め!」
 * Touche l'écran pour passer.
 */
export class IntroScene extends Phaser.Scene {
  private setup!: MatchSetup;
  private done = false;

  constructor() {
    super('Intro');
  }

  init(data: MatchSetup) {
    this.setup = data;
    this.done = false;
  }

  create() {
    const { width: W, height: H } = this.scale;
    services.bg3d?.setMode('menu');
    services.bg3d?.setMood('announce', 6);
    void services.bg3d?.loadArena(this.setup.arenaId); // décor de l'arène choisie derrière la présentation

    this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.35);
    this.input.on('pointerup', () => this.finish());

    const steps: Array<(next: () => void) => void> = [
      (n) => this.shoji(n),
      (n) => this.moshiWelcome(n),
      // Jusqu'à 4 joueurs : un écran par combattant ; au-delà, tous les combattants sur un seul écran
      ...(this.setup.players.length > 4
        ? [(n: () => void) => this.fighterLineup(n)]
        : this.setup.players.map((_, i) => (n: () => void) => this.fighterCard(i, n))),
      (n) => this.arenaCard(n),
      (n) => this.hajime(n),
    ];
    const run = (i: number) => {
      if (this.done) return;
      if (i >= steps.length) return this.finish();
      steps[i](() => run(i + 1));
    };
    run(0);

    const skip = this.add
      .text(W - 30, H - 24, 'Touche pour passer ▸▸', { fontFamily: FONT.ui, fontSize: '16px', color: CSS.washi, fontStyle: 'bold' })
      .setOrigin(1, 1)
      .setAlpha(0.7)
      .setDepth(100);
    this.tweens.add({ targets: skip, alpha: 0.3, yoyo: true, repeat: -1, duration: 700 });
  }

  private finish() {
    if (this.done) return;
    this.done = true;
    this.cameras.main.fadeOut(200, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Battle', this.setup));
  }

  private shoji(next: () => void) {
    const { width: W, height: H } = this.scale;
    if (this.textures.exists('scr-intro-shoji-left') && this.textures.exists('scr-intro-shoji-right')) {
      // Panneaux livrés (1680×1440 @2x) : chacun couvre une moitié d'écran, jointure au centre
      const k = H / 720 / 2;
      const left = this.add.image(W / 2, 0, 'scr-intro-shoji-left').setOrigin(1, 0).setScale(k).setDepth(50);
      const right = this.add.image(W / 2, 0, 'scr-intro-shoji-right').setOrigin(0, 0).setScale(k).setDepth(50);
      this.tweens.add({ targets: left, x: 0 - 20, delay: 400, duration: 700, ease: 'Cubic.easeInOut' });
      this.tweens.add({
        targets: right, x: W + 20, delay: 400, duration: 700, ease: 'Cubic.easeInOut',
        onComplete: () => { left.destroy(); right.destroy(); next(); },
      });
      return;
    }
    const panel = (x: number) => {
      const g = this.add.graphics({ x, y: 0 }).setDepth(50);
      g.fillStyle(0xf8f1e3, 1);
      g.fillRect(0, 0, W / 2, H);
      g.lineStyle(10, 0x6e3a17, 1);
      g.strokeRect(0, 0, W / 2, H);
      g.lineStyle(5, 0x6e3a17, 1);
      for (let i = 1; i < 4; i++) g.lineBetween((W / 2 / 4) * i, 0, (W / 2 / 4) * i, H);
      for (let j = 1; j < 5; j++) g.lineBetween(0, (H / 5) * j, W / 2, (H / 5) * j);
      return g;
    };
    const left = panel(0);
    const right = panel(W / 2);
    this.tweens.add({ targets: left, x: -W / 2, delay: 400, duration: 700, ease: 'Cubic.easeInOut' });
    this.tweens.add({
      targets: right, x: W, delay: 400, duration: 700, ease: 'Cubic.easeInOut',
      onComplete: () => { left.destroy(); right.destroy(); next(); },
    });
  }

  private moshiWelcome(next: () => void) {
    const { width: W, height: H } = this.scale;
    if (this.textures.exists('scr-intro-court') && this.textures.exists('scr-intro-battle_jp')) return this.moshiCourt(next);
    const m = fitArt(this.add.image(W / 2, H + 300, firstTexture(this, 'moshi-announce', 'moshi')), 420);
    this.tweens.add({ targets: m, y: H * 0.58, duration: 500, ease: 'Back.easeOut' });
    const jp = this.add
      .text(W / 2, 80, 'モシの大会へようこそ！', { fontFamily: FONT.brush, fontSize: '52px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 })
      .setOrigin(0.5).setScale(0);
    const fr = this.add
      .text(W / 2, 140, 'Bienvenue au tournoi de Moshi !', { fontFamily: FONT.ui, fontSize: '24px', color: CSS.gold, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 6 })
      .setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: jp, scale: 1, delay: 300, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: fr, alpha: 1, delay: 500, duration: 300 });
    this.time.delayedCall(2000, () => {
      this.tweens.add({ targets: [m, jp, fr], alpha: 0, duration: 250, onComplete: () => { m.destroy(); jp.destroy(); fr.destroy(); next(); } });
    });
  }

  private fighterCard(i: number, next: () => void) {
    const { width: W, height: H } = this.scale;
    if (this.textures.exists('scr-intro-burst') && this.textures.exists('scr-intro-fighter-sash')) return this.fighterKit(i, next);
    const p = this.setup.players[i];
    const c = catById(p.catId);
    const card = this.add.container(W + 600, H / 2);
    const band = this.add.graphics();
    band.fillStyle(PALETTE.ink, 1);
    band.fillRect(-W, -150, W * 2, 300);
    band.fillStyle(PLAYER_COLORS[i], 1);
    band.fillRect(-W, -140, W * 2, 280);
    band.fillStyle(0xffffff, 0.12);
    for (let k = -10; k < 10; k++) band.fillRect(k * 160, -140, 40, 280);
    const img = this.textures.exists(`cat-art-${c.id}`)
      ? this.add.image(-260, 0, `cat-art-${c.id}`).setScale(0.32)
      : this.add.image(-260, 120, `cat-${c.id}`).setScale(ASSET_SCALE * 3).setOrigin(0.5, 224 / 256);
    const jp = this.add
      .text(60, -60, c.nameJp, { fontFamily: hasKanji(c.nameJp) ? FONT.brush : FONT.title, fontSize: '96px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 14 })
      .setOrigin(0, 0.5);
    const fr = this.add
      .text(64, 20, `${c.name.toUpperCase()} — ${c.breed}`, { fontFamily: FONT.title, fontSize: '32px', color: CSS.ink })
      .setOrigin(0, 0.5);
    const pl = this.add
      .text(64, 70, `${p.name}`, { fontFamily: FONT.ui, fontSize: '26px', color: CSS.washi, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 6 })
      .setOrigin(0, 0.5);
    card.add([band, img, jp, fr, pl]);
    this.tweens.add({ targets: card, x: W / 2, duration: 320, ease: 'Cubic.easeOut' });
    this.cameras.main.shake(120, 0.004);
    this.time.delayedCall(1400, () => {
      this.tweens.add({ targets: card, x: -W, duration: 260, ease: 'Cubic.easeIn', onComplete: () => { card.destroy(); next(); } });
    });
    void PLAYER_CSS;
  }

  /**
   * 5 à 8 joueurs : présentation groupée (au lieu de 8 écrans successifs). Les cartes des combattants,
   * à la couleur de chaque joueur, entrent l'une après l'autre sur 2 rangées, puis tout part ensemble.
   */
  private fighterLineup(next: () => void) {
    const { width: W, height: H } = this.scale;
    const players = this.setup.players;
    const n = players.length;
    const root = this.add.container(0, 0);
    const night = this.add.rectangle(W / 2, H / 2, W, H, 0x2c2a5c);
    const waves = this.add.graphics();
    waves.lineStyle(4, 0x47448a, 0.8);
    for (let y = H - 120; y < H + 60; y += 44) for (let x = -60 + ((y / 44) % 2) * 44; x < W + 80; x += 88) waves.strokeCircle(x, y + 30, 40);
    const title = brushBanner(this, W / 2, 46, 'Les combattants', { fontSize: 30, angle: -2 });
    root.add([night, waves, title]);
    const cols = Math.ceil(n / 2);
    const gap = 18;
    const cw = Math.min(290, (Math.min(W, 1400) - 60 - gap * (cols - 1)) / cols);
    const ch = 290;
    players.forEach((p, i) => {
      const c = catById(p.catId);
      const row = i < cols ? 0 : 1;
      const inRow = row === 0 ? cols : n - cols;
      const col = row === 0 ? i : i - cols;
      const x = W / 2 + (col - (inRow - 1) / 2) * (cw + gap);
      const y = row === 0 ? 245 : 245 + ch + 22;
      const color = PLAYER_COLORS[i % PLAYER_COLORS.length];
      const card = this.add.container(x, y);
      const g = this.add.graphics();
      g.fillStyle(PALETTE.ink, 0.6);
      g.fillRoundedRect(-cw / 2 + 5, -ch / 2 + 7, cw, ch, 18);
      g.fillStyle(color, 1);
      g.fillRoundedRect(-cw / 2, -ch / 2, cw, ch, 18);
      g.fillStyle(0xffffff, 0.13);
      for (let k = -4; k < 5; k++) g.fillTriangle(k * 60 - 20, -ch / 2, k * 60 + 10, -ch / 2, k * 60 - 70, ch / 2 - 90);
      g.fillStyle(PALETTE.ink, 0.85);
      g.fillRoundedRect(-cw / 2, ch / 2 - 92, cw, 92, { tl: 0, tr: 0, bl: 18, br: 18 });
      g.lineStyle(5, PALETTE.ink, 1);
      g.strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, 18);
      const art = this.add.image(0, -32, firstTexture(this, `cat-art-${c.id}`, `cat-${c.id}`));
      art.setScale(Math.min((cw - 20) / art.width, 190 / art.height));
      const num = this.add
        .text(-cw / 2 + 12, -ch / 2 + 8, `J${i + 1}`, { fontFamily: FONT.title, fontSize: '24px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 6 });
      const jp = this.add
        .text(cw / 2 - 12, -ch / 2 + 6, c.nameJp, { fontFamily: hasKanji(c.nameJp) ? FONT.brush : FONT.title, fontSize: '34px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 7 })
        .setOrigin(1, 0);
      if (jp.width > cw * 0.62) jp.setScale((cw * 0.62) / jp.width);
      const name = this.add
        .text(0, ch / 2 - 66, c.name.toUpperCase(), { fontFamily: FONT.title, fontSize: '24px', color: PLAYER_CSS[i % PLAYER_CSS.length] })
        .setOrigin(0.5);
      if (name.width > cw - 16) name.setScale((cw - 16) / name.width);
      const nick = this.add
        .text(0, ch / 2 - 28, p.name, { fontFamily: FONT.ui, fontSize: '24px', color: CSS.washi, fontStyle: 'bold' })
        .setOrigin(0.5);
      if (nick.width > cw - 16) nick.setScale((cw - 16) / nick.width);
      card.add([g, art, num, jp, name, nick]);
      root.add(card);
      // Entrée en cascade (une carte toutes les 110 ms), petit choc à chaque arrivée
      card.setScale(1.6).setAlpha(0).setAngle(i % 2 ? 4 : -4);
      this.tweens.add({
        targets: card, scale: 1, alpha: 1, angle: 0, delay: 150 + i * 110, duration: 220, ease: 'Back.easeOut',
        onComplete: () => this.cameras.main.shake(70, 0.003),
      });
    });
    this.time.delayedCall(150 + n * 110 + 1700, () => {
      this.tweens.add({ targets: root, alpha: 0, duration: 220, onComplete: () => { root.destroy(); next(); } });
    });
  }

  private arenaCard(next: () => void) {
    const { width: W, height: H } = this.scale;
    if (this.textures.exists(`arena-title-${this.setup.arenaId}`)) return this.arenaKit(next);
    const titleKey = `arena-title-${this.setup.arenaId}`;
    const jp = this.textures.exists(titleKey)
      ? fitArt(this.add.image(W / 2, H / 2 - 30, titleKey), 640).setAlpha(0)
      : this.add
        .text(W / 2, H / 2 - 30, '鳥居', { fontFamily: FONT.brush, fontSize: '140px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 })
        .setOrigin(0.5).setAlpha(0);
    const fr = this.add
      .text(W / 2, H / 2 + 80, 'Arène : Sanctuaire Torii', { fontFamily: FONT.title, fontSize: '32px', color: CSS.gold, stroke: CSS.ink, strokeThickness: 8 })
      .setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: [jp, fr], alpha: 1, duration: 300 });
    this.time.delayedCall(1300, () => {
      this.tweens.add({ targets: [jp, fr], alpha: 0, duration: 200, onComplete: () => { jp.destroy(); fr.destroy(); next(); } });
    });
  }

  private hajime(next: () => void) {
    const { width: W, height: H } = this.scale;
    services.bg3d?.setMood('announce', 2);
    playMusic(this, newBattleTrack());
    if (['rays', 'moshi', 'shout', 'lettering', 'fight'].every((k) => this.textures.exists(`scr-intro-hajime-${k}`))) return this.hajimeKit(next);
    if (this.textures.exists('moshi-hajime')) {
      // Illustration plein écran livrée (Moshi + « 始め! FIGHT! ») : zoom-choc puis tremblement
      const art = this.add.image(W / 2, H / 2, 'moshi-hajime');
      const cover = Math.max(W / art.width, H / art.height);
      art.setScale(cover * 1.35).setAlpha(0);
      const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 0.9);
      this.tweens.add({ targets: flash, alpha: 0, delay: 180, duration: 350 });
      this.tweens.add({
        targets: art, scale: cover, alpha: 1, duration: 200, ease: 'Cubic.easeIn',
        onComplete: () => this.cameras.main.shake(350, 0.02),
      });
      this.tweens.add({ targets: art, scale: cover * 1.04, delay: 250, duration: 1300 });
      this.time.delayedCall(1600, next);
      return;
    }
    const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 0.8);
    this.tweens.add({ targets: flash, alpha: 0, duration: 300 });
    const lines = this.add.graphics();
    lines.lineStyle(6, 0xffffff, 0.6);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      lines.lineBetween(W / 2 + Math.cos(a) * 250, H / 2 + Math.sin(a) * 200, W / 2 + Math.cos(a) * 1200, H / 2 + Math.sin(a) * 1200);
    }
    const jp = this.add
      .text(W / 2, H / 2 - 30, '始め!', { fontFamily: FONT.brush, fontSize: '200px', color: CSS.vermilion, stroke: CSS.ink, strokeThickness: 18 })
      .setOrigin(0.5).setScale(3).setAlpha(0);
    const fr = this.add
      .text(W / 2, H / 2 + 120, 'HAJIME ! FIGHT !', { fontFamily: FONT.title, fontSize: '54px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 })
      .setOrigin(0.5).setAlpha(0);
    this.tweens.add({
      targets: jp, scale: 1, alpha: 1, duration: 220, ease: 'Cubic.easeIn',
      onComplete: () => this.cameras.main.shake(300, 0.02),
    });
    this.tweens.add({ targets: fr, alpha: 1, delay: 250, duration: 200 });
    this.time.delayedCall(1500, next);
  }

  // ---------------------------------------------------------------------------
  // Écrans livrés (ui/screens/intro, maquettes 11b → 11e), placés dans la zone 1280×720 centrée
  // ---------------------------------------------------------------------------

  /** Fond plein écran « cover » qui disparaît avec l'étape. */
  private cover(key: string) {
    const { width: W, height: H } = this.scale;
    const img = this.add.image(W / 2, H / 2, key);
    img.setScale(Math.max(W / img.width, H / img.height));
    return img;
  }

  /** 11b : Moshi sur son trône devant la cour, 「戦闘開始」 et « Le combat commence ! ». */
  private moshiCourt(next: () => void) {
    const { width: W, height: H } = this.scale;
    const bg = this.cover('scr-intro-court').setAlpha(0);
    const m = fitArt(this.add.image(W / 2, H + 300, firstTexture(this, 'moshi-announce', 'moshi')), 560);
    const jp = fitArt(this.add.image(W / 2, 545, 'scr-intro-battle_jp'), 560).setAlpha(0);
    const jpScale = jp.scale;
    jp.setScale(jpScale * 2.4);
    const fr = brushBanner(this, W / 2, 648, 'Le combat commence !', { fontSize: 30, angle: -2 }).setAlpha(0);
    this.tweens.add({ targets: bg, alpha: 1, duration: 250 });
    this.tweens.add({ targets: m, y: 330, duration: 520, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: jp, scale: jpScale, alpha: 1, delay: 450, duration: 240, ease: 'Cubic.easeIn',
      onComplete: () => this.cameras.main.shake(180, 0.008),
    });
    this.tweens.add({ targets: fr, alpha: 1, delay: 700, duration: 250 });
    this.time.delayedCall(2100, () => {
      this.tweens.add({ targets: [bg, m, jp, fr], alpha: 0, duration: 250, onComplete: () => [bg, m, jp, fr].forEach((o) => o.destroy()) });
      this.time.delayedCall(200, next);
    });
  }

  /** 11c : moitié gauche à la couleur du joueur (rayons), chat ; à droite son nom en kanji, l'écharpe et le pseudo. */
  private fighterKit(i: number, next: () => void) {
    const { width: W, height: H } = this.scale;
    const ox = (W - 1280) / 2;
    const p = this.setup.players[i];
    const c = catById(p.catId);
    const color = PLAYER_COLORS[i % PLAYER_COLORS.length];
    const root = this.add.container(0, 0);
    // Fond droit (nuit) puis panneau gauche en biais, rayons teintés à la couleur du joueur
    const night = this.add.rectangle(W / 2, H / 2, W, H, 0x2c2a5c);
    const waves = this.add.graphics();
    waves.lineStyle(4, 0x47448a, 0.8);
    for (let y = H - 120; y < H + 60; y += 44) for (let x = -60 + ((y / 44) % 2) * 44; x < W + 80; x += 88) waves.strokeCircle(x, y + 30, 40);
    const panel = this.add.container(-W, 0);
    const edgeTop = ox + 669;
    const edgeBot = ox + 470;
    const shape = this.add.graphics();
    shape.fillStyle(color, 1);
    shape.fillPoints([new Phaser.Math.Vector2(0, 0), new Phaser.Math.Vector2(edgeTop, 0), new Phaser.Math.Vector2(edgeBot, H), new Phaser.Math.Vector2(0, H)], true);
    const burst = this.add.image(edgeTop / 2, H / 2, 'scr-intro-burst').setScale(H / 720 / 2).setTint(color).setAlpha(0.55);
    burst.setCrop(0, 0, ((edgeTop + 20) / burst.scaleX), burst.height);
    burst.setX(0).setOrigin(0, 0.5);
    const gold = this.add.graphics();
    gold.lineStyle(10, PALETTE.ink, 1);
    gold.lineBetween(edgeTop + 4, 0, edgeBot + 4, H);
    gold.lineStyle(5, 0xf2c14e, 1);
    gold.lineBetween(edgeTop, 0, edgeBot, H);
    const art = this.textures.exists(`cat-art-${c.id}`)
      ? this.add.image(ox + 11 + 297, 57 + 297, `cat-art-${c.id}`)
      : this.add.image(ox + 11 + 297, 57 + 297, `cat-${c.id}`);
    art.setScale(594 / Math.max(art.width, art.height));
    panel.add([shape, burst, gold, art]);
    // Côté droit : étiquette joueur, nom kanji, écharpe au nom du chat, pseudo
    const right = this.add.container(W, 0);
    const tag = brushBanner(this, ox + 955, 112, `Joueur ${i + 1}`, { color, fontSize: 24, angle: -4 });
    const jp = this.add
      .text(ox + 915, 268, c.nameJp, { fontFamily: hasKanji(c.nameJp) ? FONT.brush : FONT.title, fontSize: '120px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 14 })
      .setOrigin(0.5);
    if (jp.width > 523) jp.setScale(523 / jp.width);
    const sash = this.add.image(ox + 900, 446, 'scr-intro-fighter-sash').setScale(0.44);
    hueShift(sash, 0xe63a2e, color);
    const name = this.add
      .text(ox + 900, 446, c.name, { fontFamily: FONT.title, fontSize: '60px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 10 })
      .setOrigin(0.5).setAngle(-8);
    const nick = brushBanner(this, ox + 880, 585, p.name, { color: 0xf2c14e, textColor: CSS.ink, fontSize: 32, angle: -2 });
    right.add([tag, jp, sash, name, nick]);
    root.add([night, waves, panel, right]);
    this.tweens.add({ targets: panel, x: 0, duration: 300, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: right, x: 0, duration: 300, delay: 80, ease: 'Cubic.easeOut' });
    this.cameras.main.shake(120, 0.004);
    this.time.delayedCall(1500, () => {
      this.tweens.add({ targets: root, alpha: 0, duration: 220, onComplete: () => { root.destroy(); next(); } });
    });
  }

  /** 11d : nom de l'arène calligraphié, bandeau noir en français et « X commence ! » avec sa tête. */
  private arenaKit(next: () => void) {
    const { width: W } = this.scale;
    const id = this.setup.arenaId;
    const def = ARENAS.find((a) => a.id === id);
    const first = this.setup.players[0];
    const title = fitArt(this.add.image(W / 2, 250, `arena-title-${id}`), 620).setAlpha(0);
    const ts = title.scale;
    title.setScale(ts * 1.6);
    const fr = brushBanner(this, W / 2, 385, def?.fr ?? id, { color: PALETTE.ink, fontSize: 44, angle: -4, padX: 110 }).setAlpha(0);
    const who = this.add.container(W / 2, 612).setAlpha(0);
    const b = brushBanner(this, 40, 0, `${first.name} commence !`, { fontSize: 30, angle: -1 });
    const headKey = firstTexture(this, `cat-icon-${first.catId}`, `cat-${first.catId}`);
    const head = this.add.image(40 - b.getBounds().width / 2 - 36, -4, headKey);
    head.setScale(88 / Math.max(head.width, head.height));
    who.add([b, head]);
    this.tweens.add({ targets: title, scale: ts, alpha: 1, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: fr, alpha: 1, delay: 200, duration: 250 });
    this.tweens.add({ targets: who, alpha: 1, y: 600, delay: 450, duration: 250 });
    this.time.delayedCall(1800, () => {
      this.tweens.add({ targets: [title, fr, who], alpha: 0, duration: 200, onComplete: () => { title.destroy(); fr.destroy(); who.destroy(); next(); } });
    });
  }

  /** 11e : rayons, Moshi en colère, éclat rouge, 「始め!」 et « FIGHT! », en calques (layout_e_hajime.json). */
  private hajimeKit(next: () => void) {
    const { width: W, height: H } = this.scale;
    const ox = (W - 1280) / 2;
    const rays = this.cover('scr-intro-hajime-rays');
    const raysScale = rays.scale;
    this.tweens.add({ targets: rays, angle: 4, scale: raysScale * 1.08, duration: 1600 });
    const put = (key: string, x: number, y: number, w: number, h: number) =>
      this.add.image(ox + x + w / 2, y + h / 2, key).setScale(Math.min(w / this.textures.getFrame(key).width, h / this.textures.getFrame(key).height));
    const moshi = put('scr-intro-hajime-moshi', 69.5, 3, 843.5, 717);
    const shout = put('scr-intro-hajime-shout', 654, 70, 602.5, 461);
    const jp = put('scr-intro-hajime-lettering', 664, 181.5, 537.5, 262);
    const fight = put('scr-intro-hajime-fight', 739.5, 410, 479, 187);
    const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 0.9);
    this.tweens.add({ targets: flash, alpha: 0, delay: 120, duration: 350 });
    moshi.setX(moshi.x - 400).setAlpha(0);
    this.tweens.add({ targets: moshi, x: moshi.x + 400, alpha: 1, duration: 260, ease: 'Back.easeOut' });
    for (const [o, d] of [[shout, 180], [jp, 300], [fight, 480]] as const) {
      const sc = o.scale;
      o.setScale(sc * 2.6).setAlpha(0);
      this.tweens.add({
        targets: o, scale: sc, alpha: 1, delay: d, duration: 200, ease: 'Cubic.easeIn',
        onComplete: () => this.cameras.main.shake(o === jp ? 320 : 120, o === jp ? 0.02 : 0.006),
      });
    }
    this.time.delayedCall(1700, next);
  }
}
