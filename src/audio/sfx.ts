import Phaser from 'phaser';

/**
 * Effets sonores (public/assets/audio/sfx/<id>.mp3, générés avec ElevenLabs).
 * Chargés EN ARRIÈRE-PLAN après l'écran titre (comme les musiques) : un son pas encore prêt
 * ou absent est simplement ignoré. Volume « effets » séparé de la musique (localStorage
 * `mmg-sfx-volume`, 0..1), légère variation de hauteur/volume à chaque lecture, nombre de voix
 * limité, boucles de vol attachées aux projectiles, silence quand l'onglet est caché.
 */
export const SFX_IDS = [
  // Tirs (un par arme)
  'fire-bazooka-pelote', 'fire-sniper-laser', 'fire-canon-sonique', 'fire-smg-griffes',
  'fire-kunai-gun', 'fire-lance-daruma', 'fire-canon-tengu', 'fire-mochi-blaster',
  'fire-gatling-avalanche', 'fire-railgun-miaou', 'fire-mega-nyaa-boom', 'fire-akimbo-sauvage',
  'fire-lance-grenades-croquettes', 'fire-pistolets-paillettes', 'fire-fusil-plumeau', 'fire-blaster-ankh',
  'fire-canon-sumo', 'fire-revolver-imperial', 'fire-harpon-calin', 'fire-canon-des-momies',
  // Impacts (un par type de projectile)
  'impact-pelote', 'impact-laser', 'impact-sonic', 'impact-griffe', 'impact-kunai',
  'impact-daruma', 'impact-tengu', 'impact-mochi', 'impact-railgun',
  'impact-croquette', 'impact-paillette', 'impact-plume', 'impact-ankh', 'impact-sumo', 'impact-harpon', 'impact-momies',
  // Chats / partie
  'bounce', 'hit-cat', 'big-damage', 'ringout', 'death', 'splash', 'jump', 'step',
  'aim', 'weapon-switch', 'turn-start', 'hissatsu-cutin', 'ui-click',
  // Boucles de vol
  'fly-pelote', 'fly-laser', 'fly-sonic', 'fly-bullet', 'fly-kunai', 'fly-daruma',
  'roll-daruma', 'fly-tengu', 'fly-mochi',
] as const;
export type SfxId = (typeof SFX_IDS)[number];

/** Arme → sons de son projectile. */
const WEAPON_SFX: Record<string, { fly: SfxId | null; impact: SfxId }> = {
  'bazooka-pelote': { fly: 'fly-pelote', impact: 'impact-pelote' },
  'sniper-laser': { fly: 'fly-laser', impact: 'impact-laser' },
  'canon-sonique': { fly: 'fly-sonic', impact: 'impact-sonic' },
  'smg-griffes': { fly: 'fly-bullet', impact: 'impact-griffe' },
  'kunai-gun': { fly: 'fly-kunai', impact: 'impact-kunai' },
  'lance-daruma': { fly: 'fly-daruma', impact: 'impact-daruma' },
  'canon-tengu': { fly: 'fly-tengu', impact: 'impact-tengu' },
  'mochi-blaster': { fly: 'fly-mochi', impact: 'impact-mochi' },
  'gatling-avalanche': { fly: 'fly-pelote', impact: 'impact-pelote' },
  'railgun-miaou': { fly: null, impact: 'impact-railgun' },
  'mega-nyaa-boom': { fly: null, impact: 'impact-sonic' },
  'akimbo-sauvage': { fly: 'fly-bullet', impact: 'impact-griffe' },
  'lance-grenades-croquettes': { fly: 'fly-pelote', impact: 'impact-croquette' },
  'pistolets-paillettes': { fly: 'fly-bullet', impact: 'impact-paillette' },
  'fusil-plumeau': { fly: null, impact: 'impact-plume' },
  'blaster-ankh': { fly: 'fly-sonic', impact: 'impact-ankh' },
  'canon-sumo': { fly: 'fly-daruma', impact: 'impact-sumo' },
  'revolver-imperial': { fly: 'fly-bullet', impact: 'impact-paillette' },
  'harpon-calin': { fly: 'fly-kunai', impact: 'impact-harpon' },
  'canon-des-momies': { fly: 'fly-tengu', impact: 'impact-momies' },
};
/** Rafales dont le son de tir couvre déjà toute la salve : joué au premier coup seulement. */
const BURST_ONCE = new Set(['gatling-avalanche', 'akimbo-sauvage', 'pistolets-paillettes', 'fusil-plumeau', 'revolver-imperial']);

/** Volume de base par son (mixage). */
const BASE_VOL: Partial<Record<SfxId, number>> = {
  step: 0.35, aim: 0.45, 'ui-click': 0.6, 'weapon-switch': 0.6, 'turn-start': 0.55,
  'fly-pelote': 0.35, 'fly-laser': 0.3, 'fly-sonic': 0.35, 'fly-bullet': 0.25, 'fly-kunai': 0.35,
  'fly-daruma': 0.35, 'roll-daruma': 0.45, 'fly-tengu': 0.35, 'fly-mochi': 0.35,
  'fire-smg-griffes': 0.7, 'impact-griffe': 0.6, 'hit-cat': 0.8,
};
/** Sons sans variation de hauteur (jingles). */
const NO_VARY = new Set<SfxId>(['death', 'turn-start', 'hissatsu-cutin']);

const MAX_VOICES = 16;
const MAX_PER_ID = 3;
const MAX_LOOPS_PER_ID = 2;
const STORAGE_KEY = 'mmg-sfx-volume';

export interface SfxOpts {
  /** Multiplicateur de volume (1 = mixage par défaut). */
  volume?: number;
  /** Décalage de hauteur en cents (s'ajoute à la variation aléatoire). */
  detune?: number;
  /** false : pas de variation aléatoire. */
  vary?: boolean;
  /** Ignore l'appel si le même son a été joué il y a moins de N ms. */
  throttleMs?: number;
  /** Position monde : panoramique gauche/droite selon la caméra. */
  x?: number;
  loop?: boolean;
}

type Voice = { id: SfxId; sound: Phaser.Sound.WebAudioSound; loop: boolean };

let game: Phaser.Game | null = null;
let volume = readVolume();
let hidden = typeof document !== 'undefined' && document.hidden;
const voices: Voice[] = [];
const lastPlayed = new Map<SfxId, number>();
const flyLoops = new WeakMap<object, Voice>();

const key = (id: SfxId) => `sfx-${id}`;

// ---------------------------------------------------------------------------
// Relevé de dev (tests automatisés : scripts/sim.mjs lit window.__mmgSfxLog)
// ---------------------------------------------------------------------------
interface SfxLog { requested: Record<string, number>; played: Record<string, number>; loaded: number }
const log: SfxLog | null = import.meta.env.DEV ? { requested: {}, played: {}, loaded: 0 } : null;
if (log && typeof window !== 'undefined') (window as unknown as { __mmgSfxLog: SfxLog }).__mmgSfxLog = log;

function readVolume(): number {
  try {
    const v = parseFloat(localStorage.getItem(STORAGE_KEY) ?? '');
    return Number.isFinite(v) ? Phaser.Math.Clamp(v, 0, 1) : 1;
  } catch {
    return 1;
  }
}

export function getSfxVolume() {
  return volume;
}

export function setSfxVolume(v: number) {
  volume = Phaser.Math.Clamp(v, 0, 1);
  try {
    localStorage.setItem(STORAGE_KEY, String(volume));
  } catch {
    /* stockage indisponible */
  }
  for (const vc of voices) if (vc.loop) vc.sound.setVolume((BASE_VOL[vc.id] ?? 1) * volume);
}

/** Télécharge + décode les effets en arrière-plan (tirs et impacts d'abord). */
export function preloadSfx(g: Phaser.Game) {
  if (game === g) return; // déjà lancé
  game = g;
  const sound = g.sound as Phaser.Sound.WebAudioSoundManager;
  if (!('decodeAudio' in sound)) return; // pas de Web Audio : pas d'effets
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      hidden = document.hidden;
      for (const vc of [...voices]) {
        if (!vc.loop) {
          if (hidden) stopVoice(vc);
        } else vc.sound.setMute(hidden);
      }
    });
  }
  (async () => {
    for (const id of SFX_IDS) {
      try {
        const res = await fetch(`assets/audio/sfx/${id}.mp3`);
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('audio')) continue;
        sound.decodeAudio(key(id), await res.arrayBuffer());
        if (log) log.loaded++;
      } catch {
        /* réseau indisponible : on continue sans ce son */
      }
    }
  })();
}

function stopVoice(vc: Voice) {
  const i = voices.indexOf(vc);
  if (i >= 0) voices.splice(i, 1);
  try {
    vc.sound.stop();
    vc.sound.destroy();
  } catch {
    /* déjà détruit */
  }
}

function panFor(scene: Phaser.Scene | null, x: number | undefined) {
  if (x === undefined || !scene?.cameras?.main) return 0;
  const cam = scene.cameras.main;
  const half = cam.width / cam.zoom / 2 || 1;
  return Phaser.Math.Clamp((x - cam.midPoint.x) / half, -1, 1) * 0.6;
}

// ---------------------------------------------------------------------------
// Mode en ligne : l'hôte fait tourner le combat ; ses sons de combat (ponctuels) sont relayés
// aux autres téléphones par NetBattle, qui les rejoue avec playSfx.
// ---------------------------------------------------------------------------
type SfxRelay = (id: SfxId, opts: SfxOpts) => void;
let relay: SfxRelay | null = null;
const RELAYED = /^(fire-|impact-)|^(bounce|hit-cat|big-damage|death|ringout|splash)$/;

/** Branché par l'hôte d'une partie en ligne ; null pour débrancher. */
export function setSfxRelay(fn: SfxRelay | null) {
  relay = fn;
}

/** Joue un effet. Renvoie le son (ou null s'il n'est pas chargé / limité / onglet caché). */
export function playSfx(scene: Phaser.Scene | null, id: SfxId, opts: SfxOpts = {}): Phaser.Sound.WebAudioSound | null {
  if (log) log.requested[id] = (log.requested[id] ?? 0) + 1;
  if (relay && !opts.loop && RELAYED.test(id)) relay(id, { x: opts.x, volume: opts.volume, detune: opts.detune, throttleMs: opts.throttleMs });
  if (!game || hidden) return null;
  const now = performance.now();
  if (opts.throttleMs && now - (lastPlayed.get(id) ?? -1e9) < opts.throttleMs) return null;
  if (!game.cache.audio.exists(key(id))) return null;
  lastPlayed.set(id, now);

  // Limites de voix : on coupe le plus ancien du même son, puis le plus ancien tout court
  const same = voices.filter((v) => v.id === id && !v.loop);
  if (!opts.loop && same.length >= MAX_PER_ID) stopVoice(same[0]);
  if (voices.length >= MAX_VOICES) {
    const oldest = voices.find((v) => !v.loop) ?? voices[0];
    stopVoice(oldest);
  }

  const vary = opts.vary ?? !NO_VARY.has(id);
  const base = (BASE_VOL[id] ?? 1) * (opts.volume ?? 1);
  const vol = base * (vary ? Phaser.Math.FloatBetween(0.88, 1.05) : 1) * volume;
  const detune = (opts.detune ?? 0) + (vary ? Phaser.Math.Between(-70, 70) : 0);
  const sound = game.sound.add(key(id), { volume: vol, detune, loop: !!opts.loop }) as Phaser.Sound.WebAudioSound;
  const pan = panFor(scene, opts.x);
  const vc: Voice = { id, sound, loop: !!opts.loop };
  voices.push(vc);
  sound.once(Phaser.Sound.Events.COMPLETE, () => stopVoice(vc));
  sound.play();
  if (pan) sound.setPan(pan);
  if (log) log.played[id] = (log.played[id] ?? 0) + 1;
  return sound;
}

// ---------------------------------------------------------------------------
// Raccourcis de combat (une ligne par point d'appel dans Combat / BattleScene)
// ---------------------------------------------------------------------------

/** Son de tir spécifique à l'arme (rafales : un son par coup, ou un seul pour toute la salve). */
export function playFireSfx(scene: Phaser.Scene | null, weaponId: string, shotIndex = 0, x?: number) {
  if (shotIndex > 0 && BURST_ONCE.has(weaponId)) return;
  const id = `fire-${weaponId}` as SfxId;
  if (!(SFX_IDS as readonly string[]).includes(id)) return;
  playSfx(scene, id, { x, detune: shotIndex * 15 });
}

/** Son d'impact / d'explosion du projectile de l'arme. */
export function playImpactSfx(scene: Phaser.Scene | null, weaponId: string, x?: number) {
  const s = WEAPON_SFX[weaponId];
  if (!s) return;
  // Salves : impacts plus discrets et espacés pour ne pas saturer
  const burst = BURST_ONCE.has(weaponId) || weaponId === 'smg-griffes';
  playSfx(scene, s.impact, { x, volume: burst ? 0.75 : 1, throttleMs: burst ? 70 : 0 });
}

/** Chat touché : miaou de douleur, plus un gros « bonk » si les dégâts sont lourds. */
export function playHitSfx(scene: Phaser.Scene | null, dmg: number, x?: number) {
  if (dmg < 1) return;
  playSfx(scene, 'hit-cat', { x, throttleMs: 120 });
  if (dmg >= 15) playSfx(scene, 'big-damage', { x, throttleMs: 200 });
}

/** Boucle de vol attachée à un projectile (arrêtée par stopFlyLoop). */
export function attachFlyLoop(scene: Phaser.Scene | null, owner: object, weaponId: string) {
  const id = WEAPON_SFX[weaponId]?.fly;
  if (!id) return;
  startLoop(scene, owner, id);
}

/** La Daruma touche le sol : la boucle de vol devient une boucle de roulement. */
export function setRollLoop(scene: Phaser.Scene | null, owner: object) {
  stopFlyLoop(owner);
  startLoop(scene, owner, 'roll-daruma');
}

function startLoop(scene: Phaser.Scene | null, owner: object, id: SfxId) {
  if (voices.filter((v) => v.loop && v.id === id).length >= MAX_LOOPS_PER_ID) return;
  const s = playSfx(scene, id, { loop: true, vary: true });
  if (!s) return;
  const vc = voices.find((v) => v.sound === s);
  if (vc) flyLoops.set(owner, vc);
}

export function stopFlyLoop(owner: object) {
  const vc = flyLoops.get(owner);
  if (!vc) return;
  flyLoops.delete(owner);
  stopVoice(vc);
}
