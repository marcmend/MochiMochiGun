import Phaser from 'phaser';
import { catById } from '../config/cats';
import { WEAPONS } from '../config/weapons';
import type { JudgmentDef } from '../config/judgments';
import {
  GRAVITY, OUT_MARGIN, PALETTE, PLAYER_COLORS, PLAYER_CSS, SEA_Y, TURN_TIME, WIND_ACCEL, WORLD_H, WORLD_W,
} from '../config/constants';
import { services, type MatchSetup } from '../services';
import { Terrain } from '../game/Terrain';
import { Cat } from '../game/Cat';
import { Fx } from '../game/Fx';
import { Combat } from '../game/Combat';
import { Match, type TurnInfo } from '../game/Match';
import type { HudScene } from './HudScene';
import { battleTrack, playJingle, playMusic } from '../audio/music';
import { playHitSfx, playSfx } from '../audio/sfx';
// [réseau] mode en ligne (hôte autoritaire) — tout le code réseau vit dans src/net/
import { NetBattle } from '../net/NetBattle';
import type { NetSetup } from '../net/NetSession';
import { showNetBanner } from '../net/netUi';
import { AimVisuals } from '../ui/AimVisuals';
import { ArenaProps } from '../game/ArenaProps';
import { MELEE_KI } from '../config/melee';
import { ARENA_POOLS } from '../art/artMeta';
import { ArenaLook } from '../game/ArenaLook';
import { arenaLook } from '../config/arenaLook';

type State = 'start' | 'judgment' | 'banner' | 'play' | 'resolve' | 'between' | 'over';

const AIM_GRAB_RADIUS = 140; // px monde autour du chat pour commencer à viser
const AIM_MAX_PULL = 240; // px écran pour 100 % de puissance
const MIN_POWER = 0.12;
/** Jugement « Moshi est vexé » : PV retirés au leader. */
const VEXE_DAMAGE = 25;

export class BattleScene extends Phaser.Scene {
  setup!: MatchSetup;
  terrain!: Terrain;
  fx!: Fx;
  combat!: Combat;
  match!: Match;
  cats: Cat[] = [];
  state: State = 'start';
  turn: TurnInfo | null = null;
  weapon = '';
  timer = TURN_TIME;
  /** Classement : les éliminés dans l'ordre (le premier éliminé est dernier). */
  eliminated: Cat[] = [];

  /** Public pour l'adaptateur réseau (src/net/NetBattle.ts). */
  hud!: HudScene;
  /** [réseau] Adaptateur du mode en ligne ; null en Pass & Play. */
  net: NetBattle | null = null;
  private aimGfx!: Phaser.GameObjects.Graphics;
  private aimVis!: AimVisuals;
  /** Vagues animées de l'arène (water.png livré : 4 bandes de 512×128). */
  private waves: Phaser.GameObjects.TileSprite[] = [];
  private waveFrames: string[] = [];
  private waveT = 0;
  private aiming: { id: number; power: number } | null = null;
  private panning: { id: number; x: number; y: number } | null = null;
  private manualCamUntil = 0;
  private wasStuck = false;
  private resolveT = 0;
  private resolveTotal = 0;
  private camTarget = new Phaser.Math.Vector2();
  /** Un cut-in de Hissatsu est à l'écran : le tir n'est pas encore parti. */
  private cutInPending = false;
  private siesteRound = -1;
  /** Persan (Hime) : seconde salve due (elle n'a pas bougé avant son premier tir). */
  private extraShotPending = false;
  private extraShotUsed = false;
  /** Coup au corps à corps déjà donné ce tour (public : synchronisé en ligne pour le HUD). */
  meleeUsed = false;

  constructor() {
    super('Battle');
  }

  init(data: NetSetup) {
    this.setup = data;
    this.net = data.net ? new NetBattle(this, data.net) : null;
    this.cats = [];
    this.eliminated = [];
    this.state = 'start';
    this.aiming = null;
    this.panning = null;
  }

  create() {
    services.bg3d?.setMode('battle');
    void services.bg3d?.loadArena(this.setup.arenaId); // décor 3D de l'arène choisie (sans effet si déjà chargé)
    playMusic(this, battleTrack());
    const cam = this.cameras.main;
    cam.fadeIn(250, 255, 255, 255);
    cam.setBounds(-OUT_MARGIN - 200, -700, WORLD_W + OUT_MARGIN * 2 + 400, WORLD_H + 700);
    cam.setZoom(this.baseZoom());
    const onResize = () => cam.setZoom(this.baseZoom());
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => this.scale.off('resize', onResize));

    this.drawSea();
    this.terrain = new Terrain(this, this.setup.arenaId);
    new ArenaLook(this, this.setup.arenaId, this.terrain); // ombre portée du terrain, liseré des cratères (lisibilité)
    this.arenaProps(); // props animés, météo et débris de l'arène livrée (src/game/ArenaProps.ts)
    this.fx = new Fx(this);
    if (this.net?.isHost) this.fx = this.net.wrapFx(this.fx); // [réseau] effets rejoués chez les autres

    // Placement des chats sur des points d'apparition mélangés (complétés au-delà de 6 joueurs)
    const spawns = this.spawnPoints(this.setup.players.length);
    this.setup.players.forEach((p, i) => {
      const [sx, sy] = spawns[i % spawns.length];
      const gy = this.terrain.groundBelow(sx, sy - 120) ?? sy;
      const cat = new Cat(this, catById(p.catId), { index: i, name: p.name, color: PLAYER_COLORS[i], colorCss: PLAYER_CSS[i] }, sx, gy, arenaLook(this.setup.arenaId).cats);
      cat.grounded = true;
      cat.facing = sx < WORLD_W / 2 ? 1 : -1;
      cat.aimAngle = cat.facing > 0 ? -0.6 : Math.PI + 0.6;
      this.cats.push(cat);
    });

    this.combat = new Combat(this, this.terrain, () => this.cats, this.fx, {
      onHit: (attacker, victim, dmg) => {
        playHitSfx(this, dmg, victim.cx);
        // La jauge Sakura (Hissatsu) se remplit avec les dégâts infligés / reçus
        if (attacker !== victim) attacker.addSakura(dmg * 0.7 + 4);
        victim.addSakura(dmg * 0.45);
        if (dmg >= 18) services.bg3d?.setMood('laugh', 1.5);
      },
      onCurse: (owner) => this.mummyCurse(owner),
    });
    this.match = new Match(this.cats);
    this.aimGfx = this.add.graphics().setDepth(60);
    this.aimVis = new AimVisuals(this); // visée avec le kit HUD livré (src/ui/AimVisuals.ts)

    this.scene.launch('Hud', { battle: this });
    this.hud = this.scene.get('Hud') as HudScene;

    this.setupInput();
    const first = this.cats[0];
    cam.centerOn(first.x, first.y - 100);
    this.camTarget.set(first.x, first.y - 100);
    if (!this.net) {
      this.time.delayedCall(500, () => this.beginTurn());
    } else {
      // [réseau] l'hôte attend les autres téléphones ; chez les autres, rien n'est simulé
      this.net.attach();
      if (this.net.isHost) this.net.waitReady(() => this.beginTurn());
      // Le menu pause du HUD ne doit pas geler la partie de tout le monde
      this.events.on('pause', () => this.scene.resume());
    }

    this.events.once('shutdown', () => {
      this.scene.stop('Hud');
      this.input.removeAllListeners();
    });
  }

  /**
   * n points d'apparition : ceux de l'arène (spawns.json, 6 points) mélangés, puis, s'il y a plus de
   * joueurs que de points, des points générés sur la surface du terrain : sol plat, place au-dessus
   * pour le chat, loin de la mer et des bassins, et le plus loin possible des points déjà pris.
   */
  private spawnPoints(n: number): Array<[number, number]> {
    const t = this.terrain;
    const far = (x: number, y: number, pts: Array<[number, number]>) => Math.min(Infinity, ...pts.map(([px, py]) => Math.hypot(px - x, (py - y) * 1.5)));
    // Points de l'arène ramenés sur la surface réelle (un point dans la roche remonte à sa surface),
    // sans doublons : deux points qui retombent au même endroit n'en font qu'un.
    const chosen: Array<[number, number]> = [];
    for (const [x, y] of Phaser.Utils.Array.Shuffle([...t.spawns])) {
      let g = t.groundBelow(x, y - 120) ?? y;
      while (g > 0 && t.isSolid(x, g - 1)) g--;
      if (far(x, g, chosen) >= 70) chosen.push([x, g]);
    }
    if (n <= chosen.length) return chosen;
    const pools = ARENA_POOLS[this.setup.arenaId] ?? [];
    const candidates: Array<[number, number]> = [];
    for (let x = 120; x <= WORLD_W - 120; x += 16) {
      // Toutes les surfaces de la colonne (plateformes empilées comprises)
      let y = 0;
      while (y < SEA_Y - 70) {
        const g = t.groundBelow(x, y, SEA_Y - 70 - y);
        if (g === null) break;
        const flat = [-22, 22].every((dx) => {
          const gy = t.groundBelow(x + dx, g - 30, 60);
          return gy !== null && Math.abs(gy - g) <= 16;
        });
        let room = true;
        for (let k = 8; k <= 124 && room; k += 8) room = !t.isSolid(x, g - k) && !t.isSolid(x - 18, g - k) && !t.isSolid(x + 18, g - k);
        const wet = pools.some(([x0, y0, x1]) => x > x0 - 40 && x < x1 + 40 && Math.abs(g - y0) < 60);
        if (flat && room && !wet) candidates.push([x, g]);
        // Surface suivante : sous l'épaisseur de ce sol
        let yy = g;
        while (yy < SEA_Y && t.isSolid(x, yy)) yy++;
        y = yy + 1;
      }
    }
    while (chosen.length < n && candidates.length) {
      let best = -1;
      let bestD = -1;
      candidates.forEach(([cx, cy], k) => {
        const d = far(cx, cy, chosen);
        if (d > bestD) { bestD = d; best = k; }
      });
      if (bestD < 70) break; // plus de place : les derniers joueurs partagent un point existant
      chosen.push(candidates.splice(best, 1)[0]);
    }
    return chosen;
  }

  private baseZoom() {
    // On veut voir ~880 px de monde en hauteur.
    return this.scale.height / 880;
  }

  private drawSea() {
    const key = `water-${this.setup.arenaId}`;
    if (this.textures.exists(key)) {
      this.waveFrames = this.textures.get(key).getFrameNames().sort();
      const x0 = -2000;
      const w = WORLD_W + 4000;
      this.add.rectangle(x0, SEA_Y + 90, w, 1200, 0x253566).setOrigin(0, 0).setDepth(5);
      // Bande arrière (derrière les chats) et bande avant translucide (les chats « coulent »)
      this.waves.push(this.add.tileSprite(x0, SEA_Y - 30, w, 128, key, this.waveFrames[0]).setOrigin(0, 0).setDepth(5));
      this.waves.push(
        this.add.tileSprite(x0, SEA_Y + 26, w, 128, key, this.waveFrames[2 % this.waveFrames.length])
          .setOrigin(0, 0).setDepth(25).setAlpha(0.7),
      );
      this.add.rectangle(x0, SEA_Y + 150, w, 1200, 0x253566, 0.7).setOrigin(0, 0).setDepth(25);
      return;
    }
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0x2d6cc0, 0.9);
    g.fillRect(-2000, SEA_Y, WORLD_W + 4000, 1200);
    g.lineStyle(6, 0xbfe9ff, 0.9);
    for (let x = -2000; x < WORLD_W + 2000; x += 120) {
      g.beginPath();
      g.arc(x + 60, SEA_Y + 6, 30, Math.PI * 1.1, Math.PI * 1.9);
      g.strokePath();
    }
    const front = this.add.graphics().setDepth(25);
    front.fillStyle(0x2d6cc0, 0.55);
    front.fillRect(-2000, SEA_Y + 24, WORLD_W + 4000, 1200);
  }

  // ---------------------------------------------------------------------------
  // Déroulé des tours
  // ---------------------------------------------------------------------------

  get current(): Cat | null {
    if (this.net?.isClient) return this.net.currentCat; // [réseau]
    return this.match.current;
  }

  private beginTurn() {
    if (this.match.over) return this.finish();
    this.turn = this.match.nextTurn();
    this.net?.emit({
      k: 'turn', cur: this.cats.indexOf(this.turn.cat), rd: this.turn.round, w: this.turn.wind,
      wps: this.turn.weapons, j: this.turn.judgment?.id ?? null,
    });
    this.registry.set('wind', this.turn.wind);
    // Fin de la sieste de Moshi : retour à la musique de combat
    if (this.match.round !== this.siesteRound) playMusic(this, battleTrack());
    if (this.turn.judgment) {
      this.state = 'judgment';
      const j = this.turn.judgment;
      playJingle(this, 'judgment-sting');
      this.hud.showJudgment(j, () => {
        this.applyJudgment(j);
        // Laisser retomber les chats avant de jouer
        this.time.delayedCall(j.id === 'neko-punch' ? 2200 : 300, () => this.waitSettled(() => this.showBanner()));
      });
    } else {
      this.showBanner();
    }
  }

  private waitSettled(cb: () => void, tries = 0) {
    if (this.match.over) return this.finish();
    if (this.cats.every((c) => c.settled) || tries > 40) return cb();
    this.time.delayedCall(150, () => this.waitSettled(cb, tries + 1));
  }

  private showBanner() {
    if (this.match.over) return this.finish();
    const cat = this.turn!.cat;
    if (!cat.alive) return this.beginTurn();
    this.state = 'banner';
    this.manualCamUntil = 0;
    if (this.net) {
      // [réseau] chacun joue sur son téléphone : bandeau automatique, pas de « passe le téléphone »
      this.net.emit({ k: 'banner', cur: this.cats.indexOf(cat) });
      showNetBanner(this.hud, cat, this.net.isMyTurn(), () => {
        if (this.state !== 'banner') return;
        if (cat.alive) this.startPlay();
        else this.beginTurn();
      });
      return;
    }
    this.hud.showTurnBanner(cat, () => this.startPlay());
  }

  private startPlay() {
    const t = this.turn!;
    const cat = t.cat;
    this.state = 'play';
    cat.startTurn();
    this.wasStuck = cat.stuckTurns > 0;
    this.meleeUsed = false;
    this.extraShotPending = false;
    this.extraShotUsed = false;
    if (cat.cursedTurns > 0) this.fx.popText(cat.cx, cat.cy - cat.height - 40, '呪い! Contrôles inversés', '#B59CFF');
    this.weapon = cat.def.signature;
    cat.setGun(this.weapon);
    this.timer = TURN_TIME;
    this.cats.forEach((c) => c.setActive(c === cat));
    this.hud.onTurnStart(t);
    playSfx(this, 'turn-start');
    if (this.net) {
      this.net.emit({ k: 'play' });
      if (!this.net.isMyTurn()) this.hud.onResolve(); // [réseau] commandes réservées au joueur actif
    }
  }

  /** Appelé par le HUD. */
  selectWeapon(id: string) {
    if (this.state !== 'play' || !this.turn?.weapons.includes(id)) return;
    if (this.net && !this.net.gate({ a: 'weapon', id })) {
      // [réseau] affichage immédiat chez le joueur actif, l'hôte confirmera
      if (this.net.isClient && this.net.isMyTurn()) {
        this.weapon = id;
        this.current?.setGun(id);
      }
      return;
    }
    if (id !== this.weapon) playSfx(this, 'weapon-switch');
    this.weapon = id;
    this.current?.setGun(id);
  }

  setWalk(dir: -1 | 0 | 1) {
    const c = this.current;
    if (!c || this.state !== 'play') return;
    if (this.net && !this.net.gate({ a: 'walk', d: dir })) return; // [réseau]
    // Malédiction des momies : gauche et droite inversées (appliqué par l'hôte, donc aussi en ligne)
    c.walkDir = c.cursedTurns > 0 ? (-dir as -1 | 0 | 1) : dir;
  }

  jump() {
    const c = this.current;
    if (!c || this.state !== 'play' || c.stuckTurns > 0) return;
    if (this.net && !this.net.gate({ a: 'jump' })) return; // [réseau]
    if (c.jump()) playSfx(this, 'jump', { x: c.cx });
  }

  /** Le chat actif peut-il donner son coup au corps à corps ? (HUD : bouton actif ou grisé) */
  get canMelee(): boolean {
    const c = this.current;
    return !!c && this.state === 'play' && !this.meleeUsed && c.kiLeft >= MELEE_KI && c.stuckTurns === 0
      && !c.knocked && !c.parachute && !c.dying && !c.riding;
  }

  /** Coup au corps à corps : une fois par tour, coûte du Ki, ne termine pas le tour. */
  melee() {
    const c = this.current;
    if (!c || !this.canMelee) return;
    if (this.net && !this.net.gate({ a: 'melee' })) return; // [réseau]
    this.meleeUsed = true;
    c.kiLeft = Math.max(0, c.kiLeft - MELEE_KI);
    this.combat.melee(c);
  }

  skipTurn() {
    if (this.state !== 'play') return;
    if (this.net && !this.net.gate({ a: 'skip' })) return; // [réseau]
    this.toResolve();
  }

  /** Public pour l'adaptateur réseau (tir commandé à distance). */
  fire(power: number) {
    const cat = this.current;
    if (!cat || this.state !== 'play') return;
    if (this.net && !this.net.gate({ a: 'fire', ang: cat.aimAngle, pw: power })) return; // [réseau]
    const def = WEAPONS[this.weapon];
    cat.walkDir = 0;
    // Persan : si elle n'a ni marché ni sauté, elle aura une seconde salve (une fois par tour)
    if (cat.def.doubleShot && def.kind !== 'ultimate' && !this.extraShotUsed && !this.wasStuck && cat.kiLeft >= cat.def.ki) {
      this.extraShotPending = true;
    }
    this.toResolve();
    if (def.kind === 'ultimate') {
      cat.sakura = 0;
      services.bg3d?.setMood('laugh', 2);
      this.net?.emit({ k: 'cutin', i: this.cats.indexOf(cat), w: def.id });
      this.cutInPending = true;
      this.hud.cutIn(cat, def.id, () => {
        this.cutInPending = false;
        this.combat.fire(cat, def.id, power);
      });
    } else {
      this.combat.fire(cat, def.id, power);
    }
    // Le gun signature reste en main après coup
    if (def.kind !== 'signature') this.time.delayedCall(1200, () => cat.setGun(cat.def.signature));
  }

  private toResolve() {
    this.state = 'resolve';
    this.resolveT = 0;
    this.resolveTotal = 0;
    this.aiming = null;
    this.aimGfx.clear();
    if (this.current) this.current.walkDir = 0;
    this.hud.onResolve();
    this.net?.emit({ k: 'resolve' });
  }

  /** Persan : seconde salve, sans déplacement, avec un chrono court. */
  private resumeForExtraShot(cat: Cat) {
    this.extraShotPending = false;
    this.extraShotUsed = true;
    this.state = 'play';
    cat.kiLeft = 0;
    cat.jumpsLeft = 0;
    this.weapon = cat.def.signature;
    cat.setGun(this.weapon);
    this.timer = 12;
    cat.setActive(true);
    this.fx.popText(cat.cx, cat.cy - cat.height - 40, '二発目! Encore un tir', '#F2C14E');
    if (this.turn) this.hud.onTurnStart(this.turn);
    playSfx(this, 'turn-start');
    if (this.net) {
      this.net.emit({ k: 'play' });
      if (!this.net.isMyTurn()) this.hud.onResolve();
    }
  }

  /** Canon des Momies : le vent s'inverse tout de suite, les adversaires ont les contrôles inversés à leur prochain tour. */
  private mummyCurse(owner: Cat) {
    this.match.wind = -this.match.wind;
    this.registry.set('wind', this.match.wind);
    if (this.turn) this.turn.wind = this.match.wind;
    this.fx.curse(owner.cx, owner.cy);
    for (const c of this.cats) if (c !== owner && c.alive) c.cursedTurns = Math.max(c.cursedTurns, 1);
  }

  private endTurn() {
    const cat = this.current;
    if (cat) {
      cat.setActive(false);
      if (this.wasStuck) cat.consumeStuck();
      if (cat.cursedTurns > 0) cat.cursedTurns--;
    }
    this.state = 'between';
    if (this.match.over) return this.finish();
    this.time.delayedCall(350, () => this.beginTurn());
  }

  private applyJudgment(j: JudgmentDef) {
    switch (j.id) {
      case 'sieste':
        services.bg3d?.setMood('sleep', 4);
        this.siesteRound = this.match.round;
        playMusic(this, 'sieste-lofi');
        this.match.wind = 0;
        this.registry.set('wind', 0);
        if (this.turn) this.turn.wind = 0;
        break;
      case 'neko-punch': {
        services.bg3d?.setMood('punch', 2.5);
        const dir = Math.random() < 0.5 ? -1 : 1;
        this.fx.shake(0.03, 600);
        this.fx.onomatopoeia(this.cameras.main.midPoint.x, this.cameras.main.midPoint.y - 150, '猫パンチ!!', 90, '#FF8FB1');
        for (const c of this.cats) {
          if (!c.alive) continue;
          const k = c.knockMul();
          c.knock((dir * 230 * k) / c.def.weight, (-280 * Math.sqrt(k)) / c.def.weight);
        }
        break;
      }
      case 'vexe': {
        services.bg3d?.setMood('angry', 3);
        const l = this.match.leader();
        if (l) {
          // Moshi pique des PV au leader, sans jamais l'achever
          const lost = l.takeDamage(Math.min(VEXE_DAMAGE, l.hp - 1));
          this.fx.popText(l.cx, l.cy - 80, `-${Math.round(lost)} PV 💢`, '#C1121F');
        }
        break;
      }
    }
  }

  private finish() {
    if (this.state === 'over') return;
    this.state = 'over';
    const winner = this.match.winner;
    const ranking = [...(winner ? [winner] : []), ...[...this.eliminated].reverse()];
    const rankingData = ranking.map((c) => ({ name: c.player.name, catId: c.def.id, index: c.player.index }));
    services.bg3d?.setMood('announce', 4);
    if (this.net) {
      this.net.emit({ k: 'over', ranking: rankingData }); // [réseau]
      this.net.flush();
    }
    this.time.delayedCall(900, () => {
      this.scene.stop('Hud');
      this.scene.start('Result', { setup: this.setup, ranking: rankingData });
    });
  }

  /** [réseau] Un joueur a quitté la partie en ligne : son chat est éliminé. */
  forfeit(c: Cat) {
    if (!c.alive || this.state === 'over') return;
    c.omamori = 0;
    c.eliminated = true;
    c.container.setVisible(false);
    this.eliminated.push(c);
    this.net?.emit({ k: 'ring', i: this.cats.indexOf(c), om: 0, elim: true, left: true });
    this.hud.ringOut(c);
    if (this.state === 'play' && (c === this.current || this.match.over)) this.toResolve();
  }

  // ---------------------------------------------------------------------------
  // Éjections
  // ---------------------------------------------------------------------------

  /** PV à 0 : mort « à la Mario », puis perte d'un Omamori quand le chat est passé sous l'écran. */
  private checkDeaths() {
    for (const c of this.cats) {
      if (!c.alive) continue;
      if (!c.dying && c.isDead) {
        c.startDeath();
        playSfx(this, 'death');
        this.fx.onomatopoeia(c.cx, c.cy - c.height, 'K.O.!', 64, '#C1121F');
        services.bg3d?.setMood('laugh', 2);
        if (c === this.current && this.state === 'play') this.toResolve();
      } else if (c.dying && c.deathDone) {
        this.loseLife(c, true);
      }
    }
  }

  private checkRingOuts() {
    for (const c of this.cats) {
      if (!c.alive || c.parachute || c.dying || c.riding) continue;
      const out = c.x < -OUT_MARGIN || c.x > WORLD_W + OUT_MARGIN || c.y > SEA_Y + 30;
      if (!out) continue;
      playSfx(this, c.y > SEA_Y ? 'splash' : 'ringout', { x: c.x });
      if (c.y > SEA_Y) this.fx.splash(Phaser.Math.Clamp(c.x, 0, WORLD_W), SEA_Y);
      else this.fx.ringOutStar(Phaser.Math.Clamp(c.x, -OUT_MARGIN + 40, WORLD_W + OUT_MARGIN - 40), Math.max(c.y, -500));
      this.loseLife(c, false);
    }
  }

  /** Perte d'un Omamori (éjection ou K.O.) : réapparition PV pleins, ou élimination. */
  private loseLife(c: Cat, ko: boolean) {
    c.omamori--;
    if (c === this.current) this.extraShotPending = false; // Persan éjectée : pas de seconde salve
    this.net?.emit({ k: 'ring', i: this.cats.indexOf(c), om: c.omamori, elim: c.omamori <= 0, ko });
    services.bg3d?.setMood('laugh', 2.5);
    this.hud.ringOut(c, ko);
    // Le tireur nargue sa victime
    if (this.current && this.current !== c) this.current.emote('taunt');
    if (c.omamori <= 0) {
      c.eliminated = true;
      c.container.setVisible(false);
      this.eliminated.push(c);
      if (c === this.current && this.state === 'play') this.toResolve();
    } else {
      const others = this.cats.filter((o) => o !== c && o.alive);
      const spot = [...this.terrain.spawns].sort((a, b) => minDist(b, others) - minDist(a, others))[0];
      c.respawnAt(spot[0], -80);
      if (c === this.current && this.state === 'play') this.toResolve();
    }
  }

  // ---------------------------------------------------------------------------
  // Boucle
  // ---------------------------------------------------------------------------

  update(_t: number, deltaMs: number) {
    const dt = Math.min(deltaMs / 1000, 1 / 30);
    if (!this.match) return;
    // [réseau] chez les autres joueurs, l'hôte simule : ici on ne fait qu'afficher son état
    const netClient = !!this.net?.isClient;

    if (!netClient) this.combat.update(dt, this.match.wind);
    if (this.waves.length) {
      this.waveT += dt;
      const f = Math.floor(this.waveT * 5);
      this.waves.forEach((wv, i) => {
        const frame = this.waveFrames[(f + i * 2) % this.waveFrames.length];
        if (wv.frame.name !== frame) wv.setFrame(frame);
        wv.tilePositionX = this.waveT * (i ? -18 : 12);
      });
    }
    if (netClient) {
      this.net!.clientUpdate(dt);
    } else {
      const active = this.current;
      for (const c of this.cats) c.update(dt, this.terrain, this.state === 'play' && c === active);
      if (active && this.state === 'play' && active.grounded && active.walkDir !== 0) playSfx(this, 'step', { throttleMs: 260, x: active.cx });
      this.terrain.flush();
      this.checkDeaths();
      this.checkRingOuts();

      if (this.state === 'play') {
        this.timer -= dt;
        if (this.timer <= 0) this.toResolve();
      } else if (this.state === 'resolve') {
        this.resolveTotal += dt;
        const calm = !this.cutInPending && !this.combat.busy && this.cats.every((c) => c.settled);
        this.resolveT = calm ? this.resolveT + dt : 0;
        if (this.resolveT > 0.7 || this.resolveTotal > 14) {
          const cur = this.current;
          if (this.extraShotPending && cur?.alive && !cur.dying && !cur.isDead && !this.match.over && this.resolveTotal <= 14) this.resumeForExtraShot(cur);
          else this.endTurn();
        }
      }
      if (this.net?.isHost) this.net.hostUpdate(dt); // [réseau] diffusion de l'état
    }

    this.updateCamera(dt);
    this.drawAim();
    this.hud?.refresh();
  }

  private updateCamera(dt: number) {
    const cam = this.cameras.main;
    const focus = this.net?.isClient ? this.net.focus : this.combat.focus;
    const now = this.time.now;
    if (focus) {
      this.camTarget.set(focus.x, focus.y);
      this.manualCamUntil = 0;
    } else if (now > this.manualCamUntil) {
      const flying = this.cats.find((c) => c.alive && (c.knocked || c.parachute || c.dying));
      const c = flying ?? this.current;
      if (c) this.camTarget.set(c.x, c.y - 120);
    }
    if (now > this.manualCamUntil || focus) {
      const k = 1 - Math.pow(0.03, dt);
      const mid = cam.midPoint;
      cam.centerOn(mid.x + (this.camTarget.x - mid.x) * k, mid.y + (this.camTarget.y - mid.y) * k);
    }
    const mid = cam.midPoint;
    services.bg3d?.setView(mid.x / WORLD_W, mid.y / WORLD_H);
  }

  // ---------------------------------------------------------------------------
  // Visée au lance-pierre + panoramique
  // ---------------------------------------------------------------------------

  private setupInput() {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.hud?.isOverUI(p)) return;
      const cat = this.current;
      const w = this.cameras.main.getWorldPoint(p.x, p.y);
      const mine = !this.net || this.net.isMyTurn(); // [réseau] seul le joueur actif vise
      const moving = this.hud?.mode === 'move'; // mode Déplacer : pas de visée ni de tir
      if (this.state === 'play' && cat && mine && !moving && !this.aiming && Math.hypot(w.x - cat.cx, w.y - cat.cy) < AIM_GRAB_RADIUS) {
        this.aiming = { id: p.id, power: 0 };
        playSfx(this, 'aim');
        cat.walkDir = 0;
        if (this.net) this.setWalk(0);
        return;
      }
      if (!this.panning) this.panning = { id: p.id, x: p.x, y: p.y };
    });

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const cat = this.current;
      if (this.aiming && p.id === this.aiming.id && cat) {
        const cam = this.cameras.main;
        // vecteur en coordonnées écran : du doigt vers le chat (on tire à l'opposé)
        const sx = (cat.cx - cam.worldView.x) * cam.zoom;
        const sy = (cat.cy - cam.worldView.y) * cam.zoom;
        const dx = sx - p.x;
        const dy = sy - p.y;
        const len = Math.hypot(dx, dy);
        if (len > 8) cat.aimAngle = Math.atan2(dy, dx);
        this.aiming.power = Phaser.Math.Clamp(len / AIM_MAX_PULL, 0, 1);
        this.net?.aim(cat.aimAngle, this.aiming.power); // [réseau]
        return;
      }
      if (this.panning && p.id === this.panning.id) {
        const cam = this.cameras.main;
        const dx = (p.x - this.panning.x) / cam.zoom;
        const dy = (p.y - this.panning.y) / cam.zoom;
        if (Math.abs(dx) + Math.abs(dy) > 2) {
          cam.scrollX -= dx;
          cam.scrollY -= dy;
          this.panning.x = p.x;
          this.panning.y = p.y;
          this.manualCamUntil = this.time.now + 2500;
        }
      }
    });

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.aiming && p.id === this.aiming.id) {
        const power = this.aiming.power;
        this.aiming = null;
        this.aimGfx.clear();
        if (power >= MIN_POWER) this.fire(power);
        return;
      }
      if (this.panning && p.id === this.panning.id) this.panning = null;
    });
    this.setupKeyboard();
  }

  /** Clavier (ordinateur) : flèches / A-D marcher, Espace / W / ↑ sauter, F corps à corps. */
  private setupKeyboard() {
    const kb = this.input.keyboard;
    if (!kb) return;
    const held = new Set<string>();
    let lastDir: -1 | 0 | 1 = 0;
    const LEFT = new Set(['ArrowLeft', 'KeyA']);
    const RIGHT = new Set(['ArrowRight', 'KeyD']);
    const JUMP = new Set(['Space', 'KeyW', 'ArrowUp']);
    const typing = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    };
    const walk = () => {
      const dir = ((([...held].some((k) => RIGHT.has(k)) ? 1 : 0) - ([...held].some((k) => LEFT.has(k)) ? 1 : 0)) as -1 | 0 | 1);
      if (dir === lastDir) return;
      lastDir = dir;
      this.setWalk(dir);
    };
    const onDown = (e: KeyboardEvent) => {
      if (typing(e)) return;
      if (LEFT.has(e.code) || RIGHT.has(e.code) || JUMP.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (LEFT.has(e.code) || RIGHT.has(e.code)) {
        held.add(e.code);
        walk();
      } else if (JUMP.has(e.code)) this.jump();
      else if (e.code === 'KeyF') this.melee();
    };
    const onUp = (e: KeyboardEvent) => {
      if (!held.delete(e.code)) return;
      walk();
    };
    kb.on('keydown', onDown);
    kb.on('keyup', onUp);
    this.events.once('shutdown', () => {
      kb.off('keydown', onDown);
      kb.off('keyup', onUp);
    });
  }

  private arenaProps() {
    const id = this.setup.arenaId;
    const sp = this.cache.json.get(`spawns-${id}`) as { bento?: Array<[number, number]> } | undefined;
    new ArenaProps(this, id, this.terrain, () => this.match?.wind ?? 0, sp?.bento ?? this.terrain.spawns.slice(0, 3));
  }

  private drawAim() {
    const g = this.aimGfx;
    g.clear();
    const cat = this.hud?.mode === 'move' ? null : this.current;
    if (this.aimVis.draw({
      cat: this.state === 'play' ? cat : null, power: this.aiming?.power ?? null, minPower: MIN_POWER,
      weapon: WEAPONS[this.weapon], wind: this.match.wind, terrain: this.terrain, zoom: this.cameras.main.zoom,
    })) return;
    if (this.state !== 'play' || !cat) return;
    const def = WEAPONS[this.weapon];
    const a = cat.aimAngle;
    const z = 1 / this.cameras.main.zoom;

    if (!this.aiming) {
      // Indicateur discret de direction + invitation à viser
      g.lineStyle(4 * z, 0xffffff, 0.5);
      g.strokeCircle(cat.cx, cat.cy, AIM_GRAB_RADIUS * 0.55);
      g.fillStyle(cat.player.color, 0.9);
      g.fillCircle(cat.cx + Math.cos(a) * 80, cat.cy + Math.sin(a) * 80, 7 * z);
      return;
    }

    const power = this.aiming.power;
    // Jauge de puissance en arc autour du chat
    const R = 70;
    g.lineStyle(14 * z, PALETTE.ink, 0.6);
    g.beginPath();
    g.arc(cat.cx, cat.cy, R, a - 1.2, a + 1.2);
    g.strokePath();
    const col = power < 0.5 ? PALETTE.matcha : power < 0.85 ? PALETTE.gold : PALETTE.vermilion;
    g.lineStyle(9 * z, col, 1);
    g.beginPath();
    g.arc(cat.cx, cat.cy, R, a - 1.2, a - 1.2 + 2.4 * power);
    g.strokePath();
    // Élastique (vers l'arrière)
    g.lineStyle(5 * z, PALETTE.ink, 0.8);
    g.lineBetween(cat.cx, cat.cy, cat.cx - Math.cos(a) * (40 + 110 * power), cat.cy - Math.sin(a) * (40 + 110 * power));
    g.fillStyle(PALETTE.vermilion, 1);
    g.fillCircle(cat.cx - Math.cos(a) * (40 + 110 * power), cat.cy - Math.sin(a) * (40 + 110 * power), 10 * z);

    if (power < MIN_POWER) return;

    // Prévisualisation de trajectoire (seulement le début ; plus long pour le Siamois)
    if (def.behavior === 'ray') {
      g.lineStyle(4 * z, PALETTE.neon, 0.8);
      for (let d = 60; d < 1400; d += 40) g.lineBetween(cat.cx + Math.cos(a) * d, cat.cy + Math.sin(a) * d, cat.cx + Math.cos(a) * (d + 20), cat.cy + Math.sin(a) * (d + 20));
      return;
    }
    if (def.behavior === 'cone') {
      g.lineStyle(4 * z, 0x9ef0c8, 0.8);
      g.beginPath();
      g.arc(cat.cx, cat.cy, def.radius, a - 0.65, a + 0.65);
      g.strokePath();
      g.lineBetween(cat.cx, cat.cy, cat.cx + Math.cos(a - 0.65) * def.radius, cat.cy + Math.sin(a - 0.65) * def.radius);
      g.lineBetween(cat.cx, cat.cy, cat.cx + Math.cos(a + 0.65) * def.radius, cat.cy + Math.sin(a + 0.65) * def.radius);
      return;
    }
    const m = cat.muzzleWorld();
    const v = def.speed * power;
    let x = m.x;
    let y = m.y;
    let vx = Math.cos(a) * v;
    let vy = Math.sin(a) * v;
    const step = 1 / 60;
    const total = Math.round(110 * cat.def.aimPreview);
    for (let i = 0; i < total; i++) {
      vy += GRAVITY * def.gravityScale * step;
      vx += this.match.wind * WIND_ACCEL * def.windScale * step;
      x += vx * step;
      y += vy * step;
      if (this.terrain.isSolid(x, y)) break;
      if (i % 4 === 0) {
        const fade = 1 - i / total;
        g.fillStyle(0xffffff, 0.9 * fade);
        g.fillCircle(x, y, (6 * fade + 2) * z);
      }
    }
  }
}

function minDist(p: [number, number], cats: Cat[]) {
  if (!cats.length) return 9999;
  return Math.min(...cats.map((c) => Math.hypot(c.x - p[0], c.y - p[1])));
}
