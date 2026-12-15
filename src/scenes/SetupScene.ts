import Phaser from 'phaser';
import { CATS, type CatDef } from '../config/cats';
import { WEAPONS } from '../config/weapons';
import { ASSET_SCALE, CSS, FONT, MAX_PLAYERS, PALETTE, PLAYER_COLORS, PLAYER_CSS } from '../config/constants';
import { playSfx } from '../audio/sfx';
import type { MatchSetup, SetupPlayer } from '../services';
import { playMusic } from '../audio/music';
import { bilingualTitle, Button, fitArt, hasKanji, UI, uiText, washiPanel } from '../ui/widgets';
import { brushBanner, fitRect, hueShift, lanterns, nightBackground, roundIconButton, screenHeader } from '../ui/artKit';
import { playableArenas } from './ArenaScene';

/** Cases de poids livrées (weight_1..4) d'après l'étiquette du chat. */
const WEIGHT_STEPS: Record<string, number> = { Plume: 1, 'Très léger': 1, Léger: 2, Moyen: 3, Lourd: 4 };

/**
 * Pass & Play (maquettes 08-pass-play*.png, ui/screens/pass-play/layout*.json) :
 * nombre de joueurs, puis chaque joueur choisit son chat à tour de rôle, avec un écran
 * « passe le téléphone » entre deux joueurs. Repli dessiné si le kit n'est pas livré.
 */
export class SetupScene extends Phaser.Scene {
  private count = 2;
  private players: SetupPlayer[] = [];
  private layer!: Phaser.GameObjects.Container;
  private selected: CatDef = CATS[0];
  private detail!: Phaser.GameObjects.Container;

  constructor() {
    super('Setup');
  }

  create() {
    this.players = [];
    playMusic(this, 'menu');
    this.layer = this.add.container(0, 0);
    this.stepCount();
  }

  /** Décalage horizontal de la maquette 1280×720 sur un écran plus large (EXPAND). */
  private get ox() {
    return (this.scale.width - 1280) / 2;
  }

  private get kit() {
    return this.textures.exists('scr-pass-play-portrait-frame') && this.textures.exists('ui-bg-night');
  }

  private clear() {
    this.layer.removeAll(true);
  }

  // ---------------------------------------------------------------- nombre de joueurs
  private stepCount() {
    this.clear();
    const { width: W } = this.scale;
    const ox = this.ox;
    this.layer.add(nightBackground(this));
    this.layer.add(lanterns(this, [[W - ox - 60, -30, 0.8], [W - ox - 170, -50, 0.55]]));
    this.layer.add(screenHeader(this, { jp: '何人で遊ぶ？', fr: 'Combien de joueurs ?', back: () => this.scene.start('Menu') }));
    // 2 à MAX_PLAYERS joueurs : une rangée de grandes cartes (chiffre, « joueurs », pastilles de couleur)
    const counts = Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => i + 2);
    const gap = 16;
    const cw = Math.min(170, (1200 - gap * (counts.length - 1)) / counts.length);
    const ch = 250;
    const y = 372;
    counts.forEach((n, i) => {
      const x = W / 2 + (i - (counts.length - 1) / 2) * (cw + gap);
      const card = this.add.container(x, y);
      const g = this.add.graphics();
      const draw = (p: boolean) => {
        g.clear();
        g.fillStyle(PALETTE.ink, 1).fillRoundedRect(-cw / 2, -ch / 2 + 8, cw, ch, 20);
        g.fillStyle(p ? PALETTE.gold : PALETTE.washi, 1).fillRoundedRect(-cw / 2, -ch / 2 + (p ? 5 : 0), cw, ch, 20);
        g.lineStyle(5, PALETTE.ink, 1).strokeRoundedRect(-cw / 2, -ch / 2 + (p ? 5 : 0), cw, ch, 20);
      };
      draw(false);
      const num = this.add.text(0, -54, `${n}`, { fontFamily: FONT.title, fontSize: '96px', color: CSS.ink }).setOrigin(0.5);
      const sub = uiText(this, 0, 22, 'joueurs', { size: UI.sub, heavy: true });
      card.add([g, num, sub]);
      // Pastilles aux couleurs des joueurs (2 rangées de 4 au plus)
      const per = 4;
      for (let k = 0; k < n; k++) {
        const row = Math.floor(k / per);
        const inRow = Math.min(per, n - row * per);
        const dx = ((k % per) - (inRow - 1) / 2) * 32;
        card.add(this.add.circle(dx, 70 + row * 32, 12, PLAYER_COLORS[k % PLAYER_COLORS.length]).setStrokeStyle(3, PALETTE.ink));
      }
      card.setSize(cw, ch).setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => draw(true));
      card.on('pointerout', () => draw(false));
      card.on('pointerup', () => {
        playSfx(this, 'ui-click');
        this.pickCount(n);
      });
      this.layer.add(card);
    });
    this.layer.add(uiText(this, W / 2, 560, 'Un seul téléphone : chacun joue à son tour', { size: UI.sub, color: CSS.washi, stroke: CSS.ink, strokeW: 6 }));
  }

  private pickCount(n: number) {
    this.count = n;
    this.stepPick();
  }

  // ---------------------------------------------------------------- choix du chat
  private taken(c: CatDef) {
    return this.players.findIndex((p) => p.catId === c.id);
  }

  private stepPick(sel?: CatDef) {
    this.clear();
    const idx = this.players.length;
    this.selected = sel ?? CATS.find((c) => this.taken(c) < 0) ?? CATS[idx % CATS.length]; // doublons permis
    if (!this.kit) return this.stepPickFallback(idx);

    const ox = this.ox;
    this.layer.add(nightBackground(this));
    // Panneau de gauche (rayons de soleil à la couleur du joueur) ; la diagonale tombe sur la maquette
    if (this.textures.exists('scr-pass-play-sash')) {
      const sash = this.add.image(ox - 215, 0, 'scr-pass-play-sash').setOrigin(0, 0).setScale(ASSET_SCALE);
      const pc = PLAYER_COLORS[idx % PLAYER_COLORS.length];
      if (idx > 0) hueShift(sash, PLAYER_COLORS[0], pc);
      // Écran plus large que la maquette : on comble le bord gauche
      if (ox - 215 > 0) this.layer.add(this.add.rectangle(0, 0, ox - 215 + 2, 720, pc).setOrigin(0));
      this.layer.add(sash);
    }
    this.detail = this.add.container(0, 0);
    this.layer.add(this.detail);

    this.layer.add(brushBanner(this, ox + 320, 64, 'Neko Senshi', { color: PALETTE.ink, fontSize: 28, angle: -2, padX: 50 }));
    this.layer.add(roundIconButton(this, ox + 84, 66, 'back', () => (idx === 0 ? this.stepCount() : this.undoLast()), 92));

    const tx = ox + 895;
    const pc = PLAYER_COLORS[idx % PLAYER_COLORS.length];
    if (this.textures.exists('scr-pass-play-title_jp')) this.layer.add(fitRect(this.add.image(tx, 48, 'scr-pass-play-title_jp'), 330, 72));
    else this.layer.add(this.add.text(tx, 48, '戦士選択', { fontFamily: FONT.brush, fontSize: '56px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 }).setOrigin(0.5));
    this.layer.add(brushBanner(this, tx, 104, `Joueur ${idx + 1} / ${this.count} : choisis ton chat`, { fontSize: 28, color: pc, padX: 36 }));

    // Portraits : 4 cases de la maquette ; au-delà de 4 chats, deux rangées de cases réduites
    // (la fiche descend d'autant, cf. renderDetail).
    const compact = CATS.length > 4;
    CATS.forEach((c, i) => {
      const x = compact ? ox + 894.5 + ((i % 4) - 1.5) * 124 : ox + 597 + (i % 4) * 153 + 68;
      const y = compact ? 192 + Math.floor(i / 4) * 112 : 154 + Math.floor(i / 4) * 150 + 68;
      const card = this.portrait(c, x, y, idx);
      if (compact) card.setScale(0.8);
      this.layer.add(card);
    });

    // Bouton Valider (rect de la maquette : 686,590 437×80)
    this.layer.add(new Button(this, ox + 895, UI.ctaY, 'Valider', () => this.confirm(), { w: 437, h: UI.ctaH, jp: '決定', icon: 'check' }));
    this.renderDetail();
  }

  private portrait(c: CatDef, x: number, y: number, playerIdx: number) {
    const card = this.add.container(x, y);
    const sel = this.selected.id === c.id;
    const pc = PLAYER_COLORS[playerIdx % PLAYER_COLORS.length];
    const frame = this.add.image(0, 0, sel ? 'scr-pass-play-portrait-active' : 'scr-pass-play-portrait-frame').setDisplaySize(136, 136);
    card.add(frame);
    if (sel && playerIdx > 0) {
      // Liseré à la couleur du joueur par-dessus le cadre actif (rouge = joueur 1)
      const g = this.add.graphics();
      g.lineStyle(7, pc, 1).strokeRoundedRect(-60, -60, 120, 120, 14);
      card.add(g);
    }
    const head = this.textures.exists(`cat-icon-${c.id}`)
      ? fitArt(this.add.image(0, 2, `cat-icon-${c.id}`), 112)
      : this.add.image(0, 40, `cat-${c.id}`).setScale(ASSET_SCALE * 0.8).setOrigin(0.5, 224 / 256);
    card.add(head);
    // Joueurs précédents qui ont déjà ce chat (doublons permis) : pastilles numérotées en bas
    const by = this.players.map((p, i) => (p.catId === c.id ? i : -1)).filter((i) => i >= 0);
    by.slice(0, 3).forEach((pi, k, arr) => {
      const dx = (k - (arr.length - 1) / 2) * 40;
      card.add(this.add.circle(dx, 50, 20, PLAYER_COLORS[pi % PLAYER_COLORS.length]).setStrokeStyle(4, PALETTE.ink));
      card.add(this.add.text(dx, 50, `${pi + 1}`, { fontFamily: FONT.title, fontSize: '26px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 5 }).setOrigin(0.5));
    });
    if (by.length > 3) card.add(this.add.text(62, 50, `+${by.length - 3}`, { fontFamily: FONT.title, fontSize: '26px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 6 }).setOrigin(0.5));
    if (sel && this.textures.exists('scr-pass-play-selected')) {
      const check = this.add.image(54, -48, 'scr-pass-play-selected').setScale(ASSET_SCALE);
      if (playerIdx > 0) hueShift(check, PLAYER_COLORS[0], pc);
      card.add(check);
    }
    card.setSize(136, 136).setInteractive({ useHandCursor: true });
    card.on('pointerup', () => this.selected.id !== c.id && this.stepPick(c));
    return card;
  }

  private renderDetail() {
    const d = this.detail;
    d.removeAll(true);
    const ox = this.ox;
    const c = this.selected;

    // Illustration du chat (slot « art » 61,109 462×462) et nom japonais (147,511 300×100)
    const art = this.textures.exists(`cat-art-${c.id}`)
      ? fitArt(this.add.image(ox + 61 + 231, 109 + 231, `cat-art-${c.id}`), 462)
      : this.add.image(ox + 292, 520, `cat-${c.id}`).setScale(ASSET_SCALE * 3).setOrigin(0.5, 224 / 256);
    d.add(art);
    this.tweens.add({ targets: art, y: art.y - 6, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const name = this.textures.exists(`cat-name-${c.id}`)
      ? fitRect(this.add.image(ox + 147 + 150, 511 + 50, `cat-name-${c.id}`), 300, 100)
      : this.add.text(ox + 297, 561, c.nameJp, {
        fontFamily: hasKanji(c.nameJp) ? FONT.brush : FONT.title, fontSize: '72px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 10,
      }).setOrigin(0.5);
    d.add(name);
    d.add(brushBanner(this, ox + 300, 640, c.name, { color: PALETTE.ink, textColor: CSS.gold, fontSize: 34, angle: -3, padX: 80 }));

    // Fiche : poids, signature, hissatsu, passif — encre sur washi, ≥ 26 px
    const px = ox + 892;
    d.add(washiPanel(this, px, 474, 616, 228));
    const valFont = { fontFamily: FONT.title, fontSize: '28px', color: CSS.ink };
    const labFont = (color: string) => ({ fontFamily: FONT.ui, fontSize: '26px', color, fontStyle: 'bold' });
    const wy = 392;
    d.add(this.add.text(ox + 612, wy, 'Poids', labFont(UI.inkSoft)).setOrigin(0, 0.5));
    const steps = WEIGHT_STEPS[c.weightLabel] ?? 2;
    if (this.textures.exists(`scr-pass-play-weight_${steps}`)) d.add(this.add.image(ox + 840, wy - 1, `scr-pass-play-weight_${steps}`).setScale(ASSET_SCALE));
    d.add(this.add.text(ox + 1172, wy, c.weightLabel, valFont).setOrigin(1, 0.5));

    const rows: Array<[string, string, string, string]> = [
      [c.signature, 'Signature', UI.inkSoft, WEAPONS[c.signature]?.name ?? c.signature],
      [c.ultimate, 'Hissatsu', UI.red, WEAPONS[c.ultimate]?.name ?? c.ultimate],
    ];
    rows.forEach(([wid, label, color, wname], i) => {
      const y = 440 + i * 48;
      const fs = 44; // taille du cadre d'icône
      const frame = this.add.graphics();
      frame.fillStyle(PALETTE.ink, 1).fillRoundedRect(ox + 606, y - fs / 2, fs, fs, 9);
      frame.fillStyle(i === 0 ? 0xfbe1dc : 0xfff1c8, 1).fillRoundedRect(ox + 609, y - fs / 2 + 3, fs - 6, fs - 6, 7);
      d.add(frame);
      const key = this.textures.exists(`gun-icon-${wid}`) ? `gun-icon-${wid}` : this.textures.exists(`gun-${wid}`) ? `gun-${wid}` : null;
      if (key) d.add(fitArt(this.add.image(ox + 606 + fs / 2, y, key), fs - 8));
      d.add(this.add.text(ox + 662, y, label, labFont(color)).setOrigin(0, 0.5));
      const wt = this.add.text(ox + 1172, y, wname, valFont).setOrigin(1, 0.5);
      if (wt.width > 350) wt.setScale(350 / wt.width); // noms longs (Lance-grenades Croquettes)
      d.add(wt);
    });
    const g = this.add.graphics();
    g.lineStyle(2, 0xc0874f, 1).lineBetween(ox + 606, 514, ox + 1178, 514);
    d.add(g);
    if (c.passive) {
      const t = uiText(this, px, 550, c.passive, { size: UI.min, color: CSS.ink, wrap: 570 });
      if (t.height > 64) t.setScale(64 / t.height);
      d.add(t);
    }
  }

  /** Revenir au joueur précédent (bouton retour pendant la sélection du joueur 2+). */
  private undoLast() {
    this.players.pop();
    this.stepPick();
  }

  private confirm() {
    const idx = this.players.length;
    this.players.push({ name: `Joueur ${idx + 1}`, catId: this.selected.id });
    if (this.players.length < this.count) {
      this.passPhone(this.players.length);
      return;
    }
    const arenas = playableArenas(this);
    if (arenas.length > 1) {
      this.scene.start('Arena', { players: this.players });
    } else {
      const setup: MatchSetup = { players: this.players, arenaId: arenas[0] ?? 'shrine-torii' };
      this.scene.start('Intro', setup);
    }
  }

  // ---------------------------------------------------------------- passe le téléphone
  private passPhone(next: number) {
    this.clear();
    const { width: W, height: H } = this.scale;
    if (!this.kit || !this.textures.exists('scr-pass-play-phone')) {
      const bg = this.add.rectangle(W / 2, H / 2, W, H, PLAYER_COLORS[next % PLAYER_COLORS.length], 0.92).setInteractive();
      const [a, b] = bilingualTitle(this, W / 2, H / 2 - 60, '次の人へ！', `Passe le téléphone au Joueur ${next + 1}`, 64, CSS.washi);
      const hint = this.add
        .text(W / 2, H / 2 + 80, 'Touche pour continuer', { fontFamily: FONT.ui, fontSize: '22px', color: CSS.washi, fontStyle: 'bold' })
        .setOrigin(0.5);
      this.tweens.add({ targets: hint, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });
      this.layer.add([bg, a, b, hint]);
      bg.once('pointerup', () => this.stepPick());
      return;
    }
    const ox = this.ox;
    this.layer.add(nightBackground(this));
    // Grand cercle de lune (maquette 08-pass-play-pass)
    const moon = this.add.graphics();
    moon.lineStyle(6, 0x4a4a8c, 0.8).strokeCircle(W / 2, 330, 420);
    moon.lineStyle(3, 0x4a4a8c, 0.6).strokeCircle(W / 2, 330, 395);
    this.layer.add(moon);
    this.layer.add(lanterns(this, [[ox + 76, -25, 1], [ox + 192, -60, 0.55], [W - ox - 76, -25, 1], [W - ox - 192, -60, 0.55]]));

    if (this.textures.exists('scr-pass-play-pass_jp')) this.layer.add(this.add.image(W / 2, 84, 'scr-pass-play-pass_jp').setScale(0.6));
    else this.layer.add(this.add.text(W / 2, 84, '交代', { fontFamily: FONT.brush, fontSize: '80px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 12 }).setOrigin(0.5));
    this.layer.add(brushBanner(this, W / 2, 158, `Passe le téléphone au joueur ${next + 1}`, { fontSize: UI.ribbon, color: PLAYER_COLORS[next % PLAYER_COLORS.length], padX: 50 }));

    // Téléphone couché, « J2 » peint dessus, tenu par deux pattes
    const phone = this.add.container(W / 2, 356);
    const ph = this.add.image(0, 0, 'scr-pass-play-phone').setAngle(-90).setScale(ASSET_SCALE * 1.02);
    phone.add(ph);
    if (this.textures.exists('scr-pass-play-paint')) phone.add(this.add.image(0, -20, 'scr-pass-play-paint').setScale(ASSET_SCALE));
    phone.add(this.add.text(0, -24, `J${next + 1}`, { fontFamily: FONT.title, fontSize: '46px', color: CSS.ink }).setOrigin(0.5));
    if (this.textures.exists('scr-pass-play-hand')) {
      phone.add(this.add.image(-92, 108, 'scr-pass-play-hand').setScale(ASSET_SCALE * 0.9).setAngle(-8));
      phone.add(this.add.image(92, 108, 'scr-pass-play-hand').setScale(ASSET_SCALE * 0.9).setFlipX(true).setAngle(8));
    }
    this.layer.add(phone);
    this.tweens.add({ targets: phone, x: { from: W / 2 - 14, to: W / 2 + 14 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Flèches ▶▶ ◀◀ qui invitent à faire passer
    const arrows = this.add.graphics();
    const tri = (x: number, y: number, dir: number, color: number) => {
      arrows.fillStyle(color, 1);
      arrows.fillTriangle(x - dir * 18, y - 26, x - dir * 18, y + 26, x + dir * 20, y);
    };
    tri(ox + 268, 366, 1, PALETTE.washi);
    tri(ox + 318, 366, 1, 0xfde08a);
    tri(W - ox - 268, 366, -1, PALETTE.washi);
    tri(W - ox - 318, 366, -1, 0xfde08a);
    this.layer.add(arrows);
    this.tweens.add({ targets: arrows, alpha: 0.45, duration: 500, yoyo: true, repeat: -1 });

    this.layer.add(new Button(this, W / 2, UI.ctaY - 8, `C’est à moi, joueur ${next + 1} !`, () => this.stepPick(), { w: 620, h: UI.ctaH, jp: 'はい！', icon: 'play' }));
  }

  // ---------------------------------------------------------------- repli sans kit
  private stepPickFallback(idx: number) {
    const { width: W } = this.scale;
    const head = this.add
      .text(W / 2, 40, `Joueur ${idx + 1}, choisis ton chat !`, {
        fontFamily: FONT.title, fontSize: '40px', color: PLAYER_CSS[idx % PLAYER_CSS.length], stroke: CSS.ink, strokeThickness: 8,
      })
      .setOrigin(0.5);
    this.layer.add(head);
    const gridX = 60 + (W - 1280) / 2;
    CATS.forEach((c, i) => {
      const cols = CATS.length > 4 ? 4 : 2;
      const x = gridX + 110 + (i % cols) * 210;
      const y = 180 + Math.floor(i / cols) * 230;
      const card = this.add.container(x, y);
      const g = this.add.graphics();
      const sel = this.selected.id === c.id;
      g.fillStyle(PALETTE.ink, 1).fillRoundedRect(-95, -94, 190, 200, 18);
      g.fillStyle(sel ? PLAYER_COLORS[idx % PLAYER_COLORS.length] : PALETTE.washi, 1).fillRoundedRect(-95, -100, 190, 200, 18);
      g.lineStyle(sel ? 6 : 4, sel ? PALETTE.gold : PALETTE.ink, 1).strokeRoundedRect(-95, -100, 190, 200, 18);
      const img = this.add.image(0, 30, `cat-${c.id}`).setScale(ASSET_SCALE * 1.05).setOrigin(0.5, 224 / 256);
      const name = this.add
        .text(0, 52, c.name, { fontFamily: FONT.title, fontSize: '26px', color: CSS.ink, stroke: CSS.washi, strokeThickness: 4 })
        .setOrigin(0.5);
      card.add([g, img, name]);
      card.setSize(190, 200).setInteractive({ useHandCursor: true });
      card.on('pointerup', () => {
        this.stepPick(c);
      });
      this.layer.add(card);
    });
    this.layer.add(
      new Button(this, W - 240 - (W - 1280) / 2, UI.ctaY, 'Valider', () => this.confirm(), { w: 320, h: UI.ctaH, jp: '決定' }),
    );
  }
}
