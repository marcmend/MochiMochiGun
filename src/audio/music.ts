import Phaser from 'phaser';
import { preloadSfx } from './sfx';

/**
 * Musiques (public/assets/audio/music/<id>.mp3), chargées EN ARRIÈRE-PLAN après l'écran titre
 * pour ne pas ralentir le démarrage en 4G. Un fichier absent est simplement ignoré.
 * Une seule musique de fond en boucle à la fois (fondu) ; les jingles se jouent par-dessus.
 * Si on demande une musique pas encore chargée, elle démarre dès qu'elle est prête.
 */
export const MUSIC_TRACKS = ['title', 'menu', 'battle-lofi-1', 'battle-lofi-2', 'judgment-sting', 'victory', 'sieste-lofi'] as const;
export type MusicId = (typeof MUSIC_TRACKS)[number];

const LOOPS: MusicId[] = ['title', 'menu', 'battle-lofi-1', 'battle-lofi-2', 'sieste-lofi'];

/** Musiques de combat : uniquement du lofi calme, un thème tiré au sort par match. */
const BATTLE_TRACKS: MusicId[] = ['battle-lofi-1', 'battle-lofi-2'];
let battlePick: MusicId | null = null;

/** Nouveau match : tire le thème lofi qui jouera pendant tout le combat. */
export function newBattleTrack(): MusicId {
  battlePick = BATTLE_TRACKS[(Math.random() * BATTLE_TRACKS.length) | 0];
  return battlePick;
}

/** Thème lofi du match en cours. */
export function battleTrack(): MusicId {
  return battlePick ?? newBattleTrack();
}
const BASE_VOLUME = 0.55;
/** Réglage joueur (écran Réglages), conservé dans localStorage. */
let userVolume = (() => {
  try {
    const v = Number(localStorage.getItem('mmg-music-volume'));
    return localStorage.getItem('mmg-music-volume') === null || !Number.isFinite(v) ? 1 : Math.min(1, Math.max(0, v));
  } catch {
    return 1;
  }
})();
let VOLUME = BASE_VOLUME * userVolume;

/** Appelé par l'écran Réglages : s'applique à la musique en cours et aux suivantes. */
export function setMusicVolume(v: number) {
  userVolume = Math.min(1, Math.max(0, v));
  VOLUME = BASE_VOLUME * userVolume;
  if (current?.sound) (current.sound as Phaser.Sound.WebAudioSound).setVolume?.(VOLUME);
}

let game: Phaser.Game | null = null;
let current: { id: MusicId; sound: Phaser.Sound.BaseSound } | null = null;
/** Musique de fond voulue (même si pas encore chargée). */
let wanted: MusicId | null = null;
let lastScene: Phaser.Scene | null = null;

const key = (id: MusicId) => `music-${id}`;

/** Lance le téléchargement + décodage des musiques, dans l'ordre de priorité, sans bloquer le jeu. */
export function preloadMusic(g: Phaser.Game) {
  preloadSfx(g); // effets sonores : même chargement en arrière-plan (voir sfx.ts)
  game = g;
  const sound = g.sound as Phaser.Sound.WebAudioSoundManager;
  if (!('decodeAudio' in sound)) return; // pas de Web Audio : pas de musique
  sound.on(Phaser.Sound.Events.DECODED, (k: string) => {
    if (wanted && k === key(wanted) && current?.id !== wanted) startNow(wanted);
  });
  (async () => {
    for (const id of MUSIC_TRACKS) {
      try {
        const res = await fetch(`assets/audio/music/${id}.mp3`);
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('audio')) continue;
        sound.decodeAudio(key(id), await res.arrayBuffer());
      } catch {
        /* réseau indisponible : on continue sans cette musique */
      }
    }
  })();
}

const has = (id: MusicId) => !!game?.cache.audio.exists(key(id));

/** Demande une musique de fond en boucle (ne fait rien si elle joue déjà). */
export function playMusic(scene: Phaser.Scene, id: MusicId) {
  lastScene = scene;
  wanted = id;
  if (current?.id === id) return;
  if (current) fadeOut(scene, current.sound);
  current = null;
  if (has(id)) startNow(id);
}

function startNow(id: MusicId) {
  if (!game) return;
  const sound = game.sound.add(key(id), { loop: LOOPS.includes(id), volume: 0 });
  sound.play();
  current = { id, sound };
  const scene = lastScene;
  if (scene && scene.sys.isActive()) scene.tweens.add({ targets: sound, volume: VOLUME, duration: 600 });
  else (sound as Phaser.Sound.WebAudioSound).setVolume(VOLUME);
}

/** Jingle ponctuel (Jugement, victoire) : baisse la musique de fond pendant qu'il joue. */
export function playJingle(scene: Phaser.Scene, id: MusicId) {
  if (!game || !has(id)) return;
  const bg = current?.sound as Phaser.Sound.WebAudioSound | undefined;
  if (bg) scene.tweens.add({ targets: bg, volume: VOLUME * 0.25, duration: 200 });
  const s = game.sound.add(key(id), { volume: 0.85 * userVolume });
  s.once('complete', () => {
    s.destroy();
    if (bg && current?.sound === bg) (bg as Phaser.Sound.WebAudioSound).setVolume(VOLUME);
  });
  s.play();
}

export function stopMusic(scene: Phaser.Scene) {
  wanted = null;
  if (current) fadeOut(scene, current.sound);
  current = null;
}

function fadeOut(scene: Phaser.Scene, sound: Phaser.Sound.BaseSound) {
  scene.tweens.add({ targets: sound, volume: 0, duration: 500, onComplete: () => sound.destroy() });
}
