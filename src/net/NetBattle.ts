import Phaser from 'phaser';
import { playSfx, setSfxRelay, type SfxId, type SfxOpts } from '../audio/sfx';
import { ASSET_SCALE } from '../config/constants';
import { JUDGMENTS, type JudgmentDef } from '../config/judgments';
import { WEAPONS } from '../config/weapons';
import { projScale } from '../game/Combat';
import { services } from '../services';
import { battleTrack, playJingle, playMusic } from '../audio/music';
import type { Cat } from '../game/Cat';
import type { Fx } from '../game/Fx';
import type { BattleScene } from '../scenes/BattleScene';
import type { CatSnap, GameMsg, NetEvent, NetInput, ProjSnap, Snap } from './protocol';
import { net, type HostSink, type NetMatchInfo, type TickMsg } from './NetSession';
import { netToast, showNetBanner, waitingPanel } from './netUi';

/** Fréquence d'envoi de l'état par l'hôte. */
const TICK_MS = 50;
/** Retard d'affichage chez les autres joueurs (lisse les à-coups du Wi-Fi). */
const INTERP_DELAY_MS = 110;
/** Attente maximale des autres téléphones avant de lancer le premier tour. */
const READY_TIMEOUT_MS = 12000;

const FX_METHODS = new Set([
  'shake', 'explosion', 'onomatopoeia', 'popText', 'muzzle', 'gust', 'beam', 'cone', 'splash', 'ringOutStar', 'stickySplat', 'damage',
  'rope', 'curse', 'melee',
]);

const F_GROUNDED = 1;
const F_KNOCKED = 2;
const F_PARACHUTE = 4;
const F_ELIM = 8;
const F_DYING = 16;
const F_RIDING = 32;
const F_CURSED = 64;

const r1 = (v: number) => Math.round(v * 10) / 10;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

interface BufferedTick extends TickMsg {
  applied: boolean;
}

/**
 * Adaptateur réseau du combat (mode en ligne).
 *
 * - HÔTE : la BattleScene tourne normalement ; cet adaptateur enregistre les événements (effets,
 *   cratères, tours…), envoie l'état ~20 fois/s et applique les commandes reçues du joueur actif.
 * - AUTRES : la BattleScene ne simule plus rien ; cet adaptateur applique l'état reçu (interpolé),
 *   rejoue les événements et transmet les gestes du joueur local à l'hôte quand c'est son tour.
 */
export class NetBattle implements HostSink {
  readonly isHost: boolean;
  readonly isClient: boolean;
  readonly seat: number;

  // --- hôte ---
  private mid = Math.random().toString(36).slice(2, 10);
  private t0 = performance.now();
  private sendAcc = 0;
  private events: NetEvent[] = [];
  private gunOf = new Map<Cat, string>();
  private ready = new Set<number>();
  /** Une commande reçue du réseau est en cours d'application (contourne le filtre de tour). */
  private applyingRemote = false;

  // --- autres ---
  private ticks: BufferedTick[] = [];
  private clockOffset = Infinity;
  private curIdx = -1;
  private gotFirst = false;
  private readyTimer: Phaser.Time.TimerEvent | null = null;
  private waiting: Phaser.GameObjects.Container | null = null;
  private projSprites = new Map<number, { img: Phaser.GameObjects.Image; w: string; trailT: number }>();
  private lastWalk: -1 | 0 | 1 = 0;
  private lastAimSent = 0;
  private siesteRound = -1;
  /** Position du dernier projectile affiché (suivi caméra). */
  focus: { x: number; y: number } | null = null;

  constructor(private battle: BattleScene, info: NetMatchInfo) {
    this.isHost = info.host;
    this.isClient = !info.host;
    this.seat = info.seat;
  }

  // ===========================================================================
  // Commun
  // ===========================================================================

  /** Index du chat actif côté affichage (autres joueurs). */
  get currentCat(): Cat | null {
    return this.battle.cats[this.curIdx] ?? null;
  }

  isMyTurn(): boolean {
    const c = this.battle.current;
    return !!c && c.player.index === this.seat;
  }

  /**
   * Filtre des actions du joueur (marcher, sauter, arme, tir, passer).
   * Renvoie true si l'action doit être simulée ici (hôte, à son tour, ou commande distante),
   * false sinon (pas son tour, ou client qui l'a envoyée à l'hôte).
   */
  gate(input: NetInput): boolean {
    if (this.applyingRemote) return true;
    if (!this.isMyTurn()) return false;
    if (this.isHost) return true;
    if (input.a === 'walk') {
      if (input.d === this.lastWalk) return false;
      this.lastWalk = input.d;
    }
    net.sendGame('host', { k: 'in', i: input });
    return false;
  }

  /** Client : diffuse la visée en cours (limité à ~12/s). */
  aim(angle: number, power: number) {
    if (!this.isClient || !this.isMyTurn()) return;
    const now = performance.now();
    if (now - this.lastAimSent < 80) return;
    this.lastAimSent = now;
    net.sendGame('host', { k: 'in', i: { a: 'aim', ang: r3(angle), pw: r3(power) } });
  }

  /** Appelé à la création de la scène, une fois chats/terrain/Fx créés. */
  attach() {
    if (this.isHost) {
      net.hostSink = this;
      this.instrumentHost();
    } else {
      for (const c of this.battle.cats) c.container.setVisible(false);
      const hud = this.battle.hud;
      const showWaiting = () => {
        if (!this.gotFirst && hud.sys.isActive()) this.waiting = waitingPanel(hud, 'ホストを待っています…', "En attente de l'hôte");
      };
      // Le HUD vient d'être lancé : il ne sera créé qu'à la frame suivante
      if (hud.sys.settings.status === Phaser.Scenes.RUNNING) showWaiting();
      else hud.events.once(Phaser.Scenes.Events.CREATE, showWaiting);
      const sendReady = () => {
        // Renvoie « prêt » tant que l'hôte n'a pas commencé (le premier envoi peut arriver trop tôt)
        if (this.battle.state !== 'start' && this.gotFirst) return;
        net.sendGame('host', { k: 'ready' });
      };
      sendReady();
      this.readyTimer = this.battle.time.addEvent({ delay: 1000, loop: true, callback: sendReady });
      // Ticks reçus avant la création de la scène : on garde l'état, on ne rejoue que les cratères
      const old = net.mid !== net.overMid ? net.buffered : [];
      net.buffered = [];
      const backlog = old.slice(0, -10);
      for (const t of backlog) for (const e of t.e) if (e.k === 'carve') this.battle.terrain.carve(e.x, e.y, e.r);
      for (const t of old.slice(-10)) this.onTick(t);
      net.clientSink = (t) => this.onTick(t);
    }
    this.battle.events.once('shutdown', () => {
      setSfxRelay(null);
      this.detach();
    });
  }

  private detach() {
    if (net.hostSink === this) net.hostSink = null;
    if (net.clientSink) net.clientSink = null;
    this.readyTimer?.remove();
    for (const p of this.projSprites.values()) p.img.destroy();
    this.projSprites.clear();
  }

  // ===========================================================================
  // HÔTE
  // ===========================================================================

  /** Enveloppe le Fx de la scène : chaque effet joué est aussi envoyé aux autres. */
  wrapFx(fx: Fx): Fx {
    return new Proxy(fx, {
      get: (target, prop, recv) => {
        const v = Reflect.get(target, prop, recv);
        if (typeof v !== 'function' || typeof prop !== 'string' || !FX_METHODS.has(prop)) return v;
        return (...a: unknown[]) => {
          this.emit({ k: 'fx', m: prop, a });
          return (v as (...x: unknown[]) => unknown).apply(target, a);
        };
      },
    });
  }

  private instrumentHost() {
    const b = this.battle;
    b.terrain.onCarve = (x, y, r) => this.emit({ k: 'carve', x, y, r });
    // Sons de combat (tirs, impacts, coups, mort, éjection) relayés aux autres téléphones
    setSfxRelay((id, opts) => this.emit({ k: 'fx', m: 'sfx', a: [id, opts] }));
    b.cats.forEach((cat, i) => {
      this.gunOf.set(cat, cat.def.signature);
      const setGun = cat.setGun.bind(cat);
      cat.setGun = (id: string) => {
        this.gunOf.set(cat, id);
        setGun(id);
      };
      const playMelee = cat.playMelee.bind(cat);
      cat.playMelee = (d: number) => {
        this.emit({ k: 'melee', i, d: r3(d) });
        playMelee(d);
      };
      const playShoot = cat.playShoot.bind(cat);
      cat.playShoot = () => {
        this.emit({ k: 'shoot', i });
        playShoot();
      };
    });
  }

  emit(e: NetEvent) {
    if (this.isHost) this.events.push(e);
  }

  /** Hôte : attend que les autres téléphones aient ouvert le combat, puis lance le premier tour. */
  waitReady(cb: () => void) {
    const start = performance.now();
    const check = () => {
      const others = (net.room?.players ?? []).filter((p) => p.seat !== this.seat).map((p) => p.seat);
      if (others.every((s) => this.ready.has(s)) || performance.now() - start > READY_TIMEOUT_MS) cb();
      else this.battle.time.delayedCall(150, check);
    };
    this.battle.time.delayedCall(500, check);
  }

  /** Hôte : à appeler à chaque frame, après la simulation. */
  hostUpdate(dt: number) {
    this.sendAcc += dt * 1000;
    if (this.sendAcc < TICK_MS) return;
    this.sendAcc = 0;
    this.flush();
  }

  flush() {
    const b = this.battle;
    const cats: CatSnap[] = b.cats.map((c) => [
      r1(c.x), r1(c.y), r1(c.vx), r1(c.vy),
      (c.grounded ? F_GROUNDED : 0) | (c.knocked ? F_KNOCKED : 0) | (c.parachute ? F_PARACHUTE : 0) | (c.eliminated ? F_ELIM : 0) | (c.dying ? F_DYING : 0)
        | (c.riding ? F_RIDING : 0) | (c.cursedTurns > 0 ? F_CURSED : 0),
      r1(c.hp), c.omamori, r1(c.sakura), c.stuckTurns, r1(c.kiLeft), r3(c.aimAngle), c.walkDir, this.gunOf.get(c) ?? c.def.signature,
    ]);
    const cur = b.current;
    const s: Snap = {
      st: b.state,
      tm: r1(b.timer),
      w: b.match.wind,
      rd: b.match.round,
      cur: cur ? b.cats.indexOf(cur) : -1,
      wp: b.weapon,
      cats,
      pr: b.combat.netProjectiles().map((p): ProjSnap => [p[0], p[1], r1(p[2]), r1(p[3]), r3(p[4])]),
      ml: b.meleeUsed ? 1 : 0,
    };
    const e = this.events;
    this.events = [];
    net.sendGame('others', { k: 'tick', mid: this.mid, ht: Math.round(performance.now() - this.t0), s, e });
  }

  onGame(seat: number, d: GameMsg) {
    if (d.k === 'ready') {
      this.ready.add(seat);
      return;
    }
    if (d.k !== 'in') return;
    const b = this.battle;
    const cur = b.current;
    // Seul le joueur dont c'est le tour peut agir, et seulement pendant la phase de jeu.
    if (!cur || cur.player.index !== seat || b.state !== 'play') return;
    const i = d.i;
    this.applyingRemote = true;
    try {
      switch (i.a) {
        case 'walk':
          b.setWalk(i.d === -1 || i.d === 1 ? i.d : 0);
          break;
        case 'jump':
          b.jump();
          break;
        case 'melee':
          b.melee();
          break;
        case 'weapon':
          if (typeof i.id === 'string') b.selectWeapon(i.id);
          break;
        case 'skip':
          b.skipTurn();
          break;
        case 'aim':
          if (Number.isFinite(i.ang)) cur.aimAngle = i.ang;
          break;
        case 'fire':
          if (Number.isFinite(i.ang) && Number.isFinite(i.pw)) {
            cur.aimAngle = i.ang;
            b.fire(Phaser.Math.Clamp(i.pw, 0, 1));
          }
          break;
      }
    } finally {
      this.applyingRemote = false;
    }
  }

  /** Un joueur a quitté le salon en pleine partie : son chat est éliminé. */
  onLeft(seat: number, name: string) {
    const cat = this.battle.cats.find((c) => c.player.index === seat);
    netToast(this.battle.hud, '退出', `${name} a quitté la partie`);
    if (cat) this.battle.forfeit(cat);
  }

  // ===========================================================================
  // AUTRES JOUEURS
  // ===========================================================================

  private onTick(t: TickMsg) {
    const now = performance.now();
    this.clockOffset = Math.min(this.clockOffset, now - t.ht);
    this.ticks.push({ ...t, applied: false });
    if (!this.gotFirst) {
      this.gotFirst = true;
      this.waiting?.destroy();
      this.waiting = null;
    }
  }

  /** Remplace la simulation chez les autres joueurs. */
  clientUpdate(dt: number) {
    const b = this.battle;
    if (!this.ticks.length) return;
    const renderT = performance.now() - this.clockOffset - INTERP_DELAY_MS;

    // Événements des ticks désormais « passés »
    for (const t of this.ticks) {
      if (t.ht > renderT) break;
      if (!t.applied) {
        t.applied = true;
        this.applyDiscrete(t.s);
        for (const e of t.e) this.applyEvent(e);
        if (b.state === 'over') return;
      }
    }
    // Garder un seul tick avant renderT
    while (this.ticks.length > 2 && this.ticks[1].ht <= renderT) this.ticks.shift();

    const a = this.ticks[0];
    const z = this.ticks.find((t) => t.ht > renderT) ?? this.ticks[this.ticks.length - 1];
    const k = z === a || z.ht === a.ht ? 1 : Phaser.Math.Clamp((renderT - a.ht) / (z.ht - a.ht), 0, 1);
    if (!a.applied) return; // pas encore assez d'historique

    this.applyCats(a.s, z.s, k, dt);
    this.applyProjectiles(a.s, z.s, k, dt);
    b.timer = Phaser.Math.Linear(a.s.tm, z.s.tm, k);
    b.terrain.flush();
  }

  private applyDiscrete(s: Snap) {
    const b = this.battle;
    b.state = s.st as BattleScene['state'];
    this.curIdx = s.cur;
    b.match.wind = s.w;
    b.match.round = s.rd;
    b.registry.set('wind', s.w);
    b.meleeUsed = !!s.ml;
    // Pendant mon tour, l'arme affichée est celle que je viens de choisir (sans attendre l'aller-retour)
    if (!(this.isMyTurn() && s.st === 'play')) b.weapon = s.wp;
  }

  private applyCats(a: Snap, z: Snap, k: number, dt: number) {
    const b = this.battle;
    const myAim = this.isMyTurn() && b.state === 'play';
    b.cats.forEach((cat, i) => {
      const sa = a.cats[i];
      const sz = z.cats[i];
      if (!sa || !sz) return;
      const jump = Math.hypot(sz[0] - sa[0], sz[1] - sa[1]) > 300; // réapparition : pas d'interpolation
      const kk = jump ? 1 : k;
      cat.x = Phaser.Math.Linear(sa[0], sz[0], kk);
      cat.y = Phaser.Math.Linear(sa[1], sz[1], kk);
      const s = kk < 0.5 ? sa : sz;
      const f = s[4];
      cat.grounded = !!(f & F_GROUNDED);
      cat.knocked = !!(f & F_KNOCKED);
      const para = !!(f & F_PARACHUTE);
      if (para && !cat.parachute) cat.container.setRotation(0);
      cat.parachute = para;
      cat.riding = !!(f & F_RIDING);
      cat.cursedTurns = f & F_CURSED ? 1 : 0;
      const elim = !!(f & F_ELIM);
      if (elim !== cat.eliminated) cat.eliminated = elim;
      cat.container.setVisible(!elim);
      cat.hp = s[5];
      // Mort « à la Mario » : rejouée localement (pose, petit saut), position imposée par l'hôte
      const dying = !!(f & F_DYING);
      if (dying && !cat.dying) cat.startDeath();
      else if (!dying && cat.dying) {
        cat.dying = false;
        cat.container.setDepth(20);
      }
      cat.omamori = s[6];
      cat.sakura = s[7];
      while (cat.stuckTurns > s[8]) cat.consumeStuck();
      if (s[8] > cat.stuckTurns) cat.setStuck(s[8]);
      cat.kiLeft = s[9];
      if (!(myAim && cat === this.currentCat)) {
        // angle : interpolation par le plus court chemin
        cat.aimAngle = sa[10] + Phaser.Math.Angle.Wrap(sz[10] - sa[10]) * kk;
      }
      cat.walkDir = (s[11] === -1 || s[11] === 1 ? s[11] : 0) as -1 | 0 | 1;
      if (this.gunOf.get(cat) !== s[12] && WEAPONS[s[12]]) {
        this.gunOf.set(cat, s[12]);
        cat.setGun(s[12]);
      }
      if (elim) return;
      // Rendu/animations via Cat.update, sans laisser sa physique déplacer le chat
      const x = cat.x;
      const y = cat.y;
      cat.vx = 0;
      cat.vy = 0;
      cat.update(dt, this.battle.terrain, false);
      cat.x = x;
      cat.y = y;
      cat.container.setPosition(x, y);
      cat.vx = s[2];
      cat.vy = s[3];
      cat.grounded = !!(f & F_GROUNDED);
      cat.knocked = !!(f & F_KNOCKED);
    });
  }

  private applyProjectiles(a: Snap, z: Snap, k: number, dt: number) {
    const b = this.battle;
    const seen = new Set<number>();
    this.focus = null;
    for (const pz of z.pr) {
      const pa = a.pr.find((p) => p[0] === pz[0]);
      if (!pa && k < 1) continue; // pas encore tiré à l'instant affiché
      seen.add(pz[0]);
      const x = pa ? Phaser.Math.Linear(pa[2], pz[2], k) : pz[2];
      const y = pa ? Phaser.Math.Linear(pa[3], pz[3], k) : pz[3];
      let sp = this.projSprites.get(pz[0]);
      if (!sp) {
        const key = b.textures.exists(`proj-${pz[1]}`) ? `proj-${pz[1]}` : '__WHITE';
        sp = { img: b.add.image(x, y, key).setScale(ASSET_SCALE * projScale(pz[1])).setDepth(35), w: pz[1], trailT: 0 };
        this.projSprites.set(pz[0], sp);
      }
      sp.img.setPosition(x, y).setRotation(pz[4]);
      sp.trailT += dt;
      if (sp.trailT > 0.03) {
        sp.trailT = 0;
        b.fx.trail(x, y, WEAPONS[sp.w]?.color ?? 0xffffff);
      }
      this.focus = { x, y };
    }
    for (const pa of a.pr) {
      // encore en vol à l'instant affiché, mais disparu du tick suivant (impact imminent)
      if (seen.has(pa[0]) || k >= 1) continue;
      const sp = this.projSprites.get(pa[0]);
      if (sp) {
        seen.add(pa[0]);
        sp.img.setPosition(pa[2], pa[3]);
      }
    }
    for (const [id, sp] of this.projSprites) {
      if (seen.has(id)) continue;
      sp.img.destroy();
      this.projSprites.delete(id);
    }
  }

  private applyEvent(e: NetEvent) {
    const b = this.battle;
    switch (e.k) {
      case 'fx': {
        if (e.m === 'sfx') {
          const [id, opts] = e.a as [SfxId, SfxOpts];
          if (typeof id === 'string') playSfx(b, id, opts ?? {});
          return;
        }
        if (!FX_METHODS.has(e.m)) return;
        const fn = (b.fx as unknown as Record<string, (...a: unknown[]) => void>)[e.m];
        if (typeof fn === 'function') fn.apply(b.fx, e.a);
        return;
      }
      case 'carve':
        b.terrain.carve(e.x, e.y, e.r);
        return;
      case 'turn': {
        const cat = b.cats[e.cur];
        if (!cat) return;
        this.curIdx = e.cur;
        const judgment: JudgmentDef | null = JUDGMENTS.find((j) => j.id === e.j) ?? null;
        b.turn = { cat, round: e.rd, wind: e.w, judgment, weapons: e.wps };
        b.match.wind = e.w;
        b.match.round = e.rd;
        b.registry.set('wind', e.w);
        if (e.rd !== this.siesteRound) playMusic(b, battleTrack());
        if (judgment) {
          playJingle(b, 'judgment-sting');
          b.hud.showJudgment(judgment, () => undefined);
          this.judgmentCosmetics(judgment, e.rd);
        }
        return;
      }
      case 'banner': {
        const cat = b.cats[e.cur];
        if (!cat) return;
        this.curIdx = e.cur;
        b.hud.onResolve();
        showNetBanner(b.hud, cat, cat.player.index === this.seat, () => undefined);
        return;
      }
      case 'play': {
        const cur = this.currentCat;
        b.state = 'play';
        b.cats.forEach((c) => c.setActive(c === cur));
        if (cur) b.weapon = cur.def.signature;
        this.lastWalk = 0;
        if (cur && cur.player.index === this.seat && b.turn) b.hud.onTurnStart(b.turn);
        else b.hud.onResolve();
        return;
      }
      case 'resolve':
        b.hud.onResolve();
        return;
      case 'cutin': {
        const cat = b.cats[e.i];
        if (!cat) return;
        services.bg3d?.setMood('laugh', 2);
        b.hud.cutIn(cat, e.w, () => undefined);
        return;
      }
      case 'shoot':
        b.cats[e.i]?.playShoot();
        return;
      case 'melee':
        if (Number.isFinite(e.d)) b.cats[e.i]?.playMelee(e.d);
        return;
      case 'ring': {
        const cat = b.cats[e.i];
        if (!cat) return;
        cat.omamori = e.om;
        if (e.elim) {
          cat.eliminated = true;
          cat.container.setVisible(false);
          if (!b.eliminated.includes(cat)) b.eliminated.push(cat);
        }
        services.bg3d?.setMood('laugh', 2.5);
        b.hud.ringOut(cat, !!e.ko);
        const cur = this.currentCat;
        if (!e.left && cur && cur !== cat) cur.emote('taunt');
        return;
      }
      case 'over':
        b.state = 'over';
        services.bg3d?.setMood('announce', 4);
        b.time.delayedCall(900, () => {
          b.scene.stop('Hud');
          b.scene.start('Result', { setup: b.setup, ranking: e.ranking });
        });
        return;
    }
  }

  private judgmentCosmetics(j: JudgmentDef, round: number) {
    if (j.id === 'sieste') {
      services.bg3d?.setMood('sleep', 4);
      this.siesteRound = round;
      playMusic(this.battle, 'sieste-lofi');
    } else if (j.id === 'neko-punch') {
      services.bg3d?.setMood('punch', 2.5);
    } else {
      services.bg3d?.setMood('angry', 3);
    }
  }
}
