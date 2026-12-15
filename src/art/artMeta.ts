import Phaser from 'phaser';
import { GUN_META } from './placeholders';

/**
 * Métadonnées des livrables art (cats/<id>/<id>.meta.json, guns/guns.meta.json, spawns.json),
 * lues une fois après le chargement. Sans livrable, ces tables restent vides et le jeu
 * utilise ses placeholders.
 */

export interface CatAnim { frames: string[]; fps: number; loop: boolean }
export interface CatArt {
  frameSize: [number, number];
  origin: [number, number];
  /** Point de la patte qui tient le gun, par frame (coordonnées de la frame 256×256). */
  gunAnchor: Record<string, [number, number]>;
  /** Animations pendant lesquelles le gun est masqué (déjà dessiné, ou chat hors de contrôle). */
  gunHiddenIn: string[];
  animations: Record<string, CatAnim>;
  /**
   * Frame d'impact de l'animation « melee » : index (0 = première frame) ou nom de frame.
   * Lu dans <id>.meta.json, ou dans la section `meta` de <id>.animations.json.
   */
  meleeHitFrame?: number | string;
}

export const CAT_ART: Record<string, CatArt> = {};
export const ARENA_SPAWNS: Record<string, Array<[number, number]>> = {};
/** Bassins d'eau décoratifs de l'arène ([x0, y0, x1, y1] dans spawns.json) : pas d'apparition dedans. */
export const ARENA_POOLS: Record<string, Array<[number, number, number, number]>> = {};

interface GunMetaFile { [spriteName: string]: { grip: [number, number]; muzzle: [number, number]; frameSize: [number, number] } }
interface GunCatalog { [spriteName: string]: { id: string } }

export function applyArtMeta(scene: Phaser.Scene) {
  const json = scene.cache.json;

  // ---------- Guns : points d'attache (grip) et de sortie (muzzle) ----------
  const gunMeta = json.get('guns-meta') as GunMetaFile | undefined;
  const catalog = (json.get('guns-catalog') ?? {}) as GunCatalog;
  if (gunMeta) {
    for (const [name, m] of Object.entries(gunMeta)) {
      const id = catalog[name]?.id ?? name;
      if (!scene.textures.exists(`gun-${id}`)) continue;
      GUN_META[id] = { grip: m.grip, muzzle: m.muzzle, frame: m.frameSize };
    }
  }

  // ---------- Atlas avec fichier .animations.json (réactions, Moshi UI) ----------
  // anims-<atlas> → une animation `<atlas>:<nom>` par entrée
  for (const key of json.getKeys()) {
    const m = key.match(/^anims-(.+)$/);
    if (!m || !scene.textures.exists(m[1])) continue;
    const file = json.get(key) as { pages?: Array<{ image: string }>; animations?: Record<string, { frames: string[]; fps: number; loop?: boolean }> };
    // Atlas sur plusieurs pages (ex. vfx.png, vfx-02.png…) : chaque frame est cherchée dans la page qui la contient
    const pages = [m[1], ...(file.pages ?? []).map((p) => p.image.replace(/\.png$/, ''))].filter((k, i, all) => all.indexOf(k) === i && scene.textures.exists(k));
    const pageOf = (frame: string) => pages.find((k) => scene.textures.get(k).has(frame)) ?? m[1];
    for (const [name, a] of Object.entries(file.animations ?? {})) {
      const animKey = `${m[1]}:${name}`;
      if (scene.anims.exists(animKey)) continue;
      scene.anims.create({
        key: animKey,
        frames: a.frames.map((frame) => ({ key: pageOf(frame), frame })),
        frameRate: a.fps,
        repeat: a.loop ? -1 : 0,
      });
    }
  }

  // ---------- Chats : animations + image fixe ----------
  for (const key of json.getKeys()) {
    const m = key.match(/^cat-meta-(.+)$/);
    if (!m) continue;
    const id = m[1];
    const atlas = `cat-atlas-${id}`;
    if (!scene.textures.exists(atlas)) continue;
    const meta = json.get(key) as CatArt;
    // <id>.animations.json : animations livrées après coup (ex. « melee ») absentes du .meta.json
    const extra = json.get(`cat-anims-${id}`) as { animations?: Record<string, CatAnim>; meta?: { meleeHitFrame?: number | string } } | undefined;
    if (extra?.animations) {
      for (const [name, a] of Object.entries(extra.animations)) {
        if (!meta.animations[name] && a.frames.every((f) => scene.textures.get(atlas).has(f))) meta.animations[name] = a;
      }
    }
    if (meta.meleeHitFrame === undefined && extra?.meta?.meleeHitFrame !== undefined) meta.meleeHitFrame = extra.meta.meleeHitFrame;
    CAT_ART[id] = meta;

    for (const [name, a] of Object.entries(meta.animations)) {
      const animKey = `${id}-${name}`;
      if (scene.anims.exists(animKey)) continue;
      scene.anims.create({
        key: animKey,
        frames: a.frames.map((frame) => ({ key: atlas, frame })),
        frameRate: a.fps,
        repeat: a.loop ? -1 : 0,
      });
    }

    // `cat-<id>` = première frame d'attente, à la taille de la frame (256×256) :
    // toutes les images fixes du jeu (sélection, HUD, résultats…) utilisent ainsi le vrai chat.
    if (!scene.textures.exists(`cat-${id}`)) {
      const first = meta.animations.idle?.frames[0] ?? 'idle_01';
      const frame = scene.textures.getFrame(atlas, first);
      const [fw, fh] = meta.frameSize;
      const tex = scene.textures.createCanvas(`cat-${id}`, fw, fh);
      if (frame && tex) {
        // frame.x / frame.y = décalage du rognage (trim) dans la frame d'origine
        tex.context.drawImage(
          frame.source.image as CanvasImageSource,
          frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
          frame.x, frame.y, frame.cutWidth, frame.cutHeight,
        );
        tex.refresh();
      }
    }
  }

  // ---------- Arènes : points d'apparition ----------
  for (const key of json.getKeys()) {
    const m = key.match(/^spawns-(.+)$/);
    if (!m) continue;
    const meta = json.get(key) as { spawns: Array<[number, number]>; pools?: Array<[number, number, number, number]> };
    ARENA_SPAWNS[m[1]] = meta.spawns;
    ARENA_POOLS[m[1]] = meta.pools ?? [];
  }

}
