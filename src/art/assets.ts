import Phaser from 'phaser';

/**
 * Chargement des vrais assets livrés par l'agent artistique (public/assets/).
 * `npm run sync-art` copie les livrables et génère assets/manifest.json ; ce module charge
 * les fichiers connus sous les clés qu'utilise le jeu. Tout ce qui manque est remplacé par
 * un placeholder (placeholders.ts) : le jeu tourne avec une livraison partielle.
 */

interface ManifestEntry { path: string; type: string }
interface Manifest { version: string; assets: ManifestEntry[] }
interface GunCatalogEntry { id: string; icon?: string; sprite?: string }

/** 'auto' : atlas si un .json du même nom est livré, sinon image. */
type Rule = [RegExp, (m: RegExpMatchArray) => string, 'image' | 'atlas' | 'json' | 'bitmap' | 'auto'];

/** Correspondance chemin du brief → clé du jeu. La première règle qui correspond gagne. */
const RULES: Rule[] = [
  // Moshi 2D : moshi_hero → 'moshi', moshi_<pose> → 'moshi-<pose>'
  [/^moshi\/2d\/moshi_hero\.png$/, () => 'moshi', 'image'],
  [/^moshi\/2d\/moshi_(idle_ui|roll)\.png$/, (m) => `moshi-${m[1].replace(/_/g, '-')}`, 'atlas'],
  [/^moshi\/2d\/moshi_(idle_ui|roll)\.animations\.json$/, (m) => `anims-moshi-${m[1].replace(/_/g, '-')}`, 'json'],
  [/^moshi\/2d\/moshi_([a-z_-]+)\.png$/, (m) => `moshi-${m[1].replace(/_/g, '-')}`, 'image'],
  // Chats
  [/^cats\/([a-z-]+)\/\1\.png$/, (m) => `cat-atlas-${m[1]}`, 'atlas'],
  [/^cats\/([a-z-]+)\/\1\.meta\.json$/, (m) => `cat-meta-${m[1]}`, 'json'],
  // Animations de la planche (ex. « melee » livrée plus tard) fusionnées dans la méta par artMeta.ts
  [/^cats\/([a-z-]+)\/\1\.animations\.json$/, (m) => `cat-anims-${m[1]}`, 'json'],
  [/^cats\/([a-z-]+)\/art_full\.png$/, (m) => `cat-art-${m[1]}`, 'image'],
  [/^cats\/([a-z-]+)\/art_hissatsu\.png$/, (m) => `cat-hissatsu-${m[1]}`, 'image'],
  [/^cats\/([a-z-]+)\/icon\.png$/, (m) => `cat-icon-${m[1]}`, 'image'],
  [/^cats\/([a-z-]+)\/name_jp\.png$/, (m) => `cat-name-${m[1]}`, 'image'],
  [/^cats\/([a-z-]+)\/portrait_([a-z]+)\.png$/, (m) => `cat-portrait-${m[1]}-${m[2]}`, 'image'],
  // Réactions (remplaçantes de la Kawaii Cam) : mini-atlas 4 frames + animations
  [/^cats\/([a-z-]+)\/reaction_([a-z]+)\.png$/, (m) => `cat-react-${m[1]}-${m[2]}`, 'atlas'],
  [/^cats\/([a-z-]+)\/reaction_([a-z]+)\.animations\.json$/, (m) => `anims-cat-react-${m[1]}-${m[2]}`, 'json'],
  // Guns (les ultimes passent par le catalogue, cf. queueManifestAssets)
  [/^guns\/guns\.meta\.json$/, () => 'guns-meta', 'json'],
  [/^guns\/(signature|basket)\/([a-z-]+)\.png$/, (m) => `gun-${m[2]}`, 'image'],
  [/^projectiles\/([a-z-]+)\.png$/, (m) => `proj-${m[1]}`, 'image'],
  // Arènes
  [/^arenas\/([a-z-]+)\/terrain\.png$/, (m) => `terrain-${m[1]}`, 'image'],
  [/^arenas\/([a-z-]+)\/terrain_mask\.png$/, (m) => `terrain-mask-${m[1]}`, 'image'],
  [/^arenas\/([a-z-]+)\/terrain_inner\.png$/, (m) => `terrain-inner-${m[1]}`, 'image'],
  [/^arenas\/([a-z-]+)\/spawns\.json$/, (m) => `spawns-${m[1]}`, 'json'],
  [/^arenas\/([a-z-]+)\/water\.png$/, (m) => `water-${m[1]}`, 'atlas'],
  // Props : atlas animé (props_X.json + .animations.json → anims `prop-<arène>-<X>:<nom>`), sinon image fixe
  [/^arenas\/([a-z-]+)\/props_([a-z-]+)\.png$/, (m) => `prop-${m[1]}-${m[2]}`, 'auto'],
  [/^arenas\/([a-z-]+)\/props_([a-z-]+)\.animations\.json$/, (m) => `anims-prop-${m[1]}-${m[2]}`, 'json'],
  // VFX : atlas multi-pages (vfx.png, vfx-02.png… chacune avec son .json) + vfx.animations.json → anims `vfx:<nom>`
  [/^vfx\/(vfx(?:-\d+)?)\.png$/, (m) => m[1], 'atlas'],
  [/^vfx\/vfx\.animations\.json$/, () => 'anims-vfx', 'json'],
  // Onomatopées dessinées : vfx/sfx-text/<nom>.png + index.json (texte JP → fichier)
  [/^vfx\/sfx-text\/([a-z0-9-]+)\.png$/, (m) => `ono-${m[1]}`, 'image'],
  [/^vfx\/sfx-text\/index\.json$/, () => 'ono-index', 'json'],
  [/^arenas\/([a-z-]+)\/crater_edge\.png$/, (m) => `crater-edge-${m[1]}`, 'image'],
  [/^arenas\/([a-z-]+)\/debris_(\d+)\.png$/, (m) => `debris-${m[1]}-${m[2]}`, 'image'],
  [/^arenas\/([a-z-]+)\/thumb\.png$/, (m) => `arena-thumb-${m[1]}`, 'image'],
  [/^arenas\/([a-z-]+)\/title_jp\.png$/, (m) => `arena-title-${m[1]}`, 'image'],
  // Jugements de Moshi
  [/^ui\/screens\/judgment\/icon_([a-z-]+)\.png$/, (m) => `judg-icon-${m[1]}`, 'image'],
  [/^ui\/screens\/judgment\/title_([a-z-]+)\.png$/, (m) => `judg-title-${m[1]}`, 'image'],
  // Kit UI : ui/common/X → ui-X, ui/hud/X → hud-X, ui/screens/<écran>/X → scr-<écran>-X.
  // Un X.json à côté d'un PNG donne ses marges 9-slice (clé `<clé>.9`).
  [/^ui\/common\/(loading-spinner)\.png$/, (m) => `ui-${m[1]}`, 'atlas'],
  [/^ui\/common\/loading-spinner/, () => '', 'json'],
  [/^ui\/common\/([a-z0-9_-]+)\.png$/, (m) => `ui-${m[1]}`, 'image'],
  [/^ui\/common\/([a-z0-9_-]+)\.json$/, (m) => `ui-${m[1]}.9`, 'json'],
  [/^ui\/hud\/([a-z0-9_-]+)\.png$/, (m) => `hud-${m[1]}`, 'image'],
  // Icônes du kit (ui/icons/X.png → icon-X ; les .svg ne sont pas chargés)
  [/^ui\/icons\/([a-z0-9_-]+)\.png$/, (m) => `icon-${m[1]}`, 'image'],
  [/^ui\/hud\/hud\.json$/, () => 'hud-meta', 'json'],
  [/^ui\/screens\/([a-z-]+)\/([a-z0-9_-]+)\.png$/, (m) => `scr-${m[1]}-${m[2]}`, 'image'],
  [/^ui\/screens\/([a-z-]+)\/(layout[a-z0-9_]*)\.json$/, (m) => `scr-${m[1]}-${m[2]}`, 'json'],
  // Marges 9-slice des visuels d'écran (ex. room/code-seal.json → `scr-room-code-seal.9`)
  [/^ui\/screens\/([a-z-]+)\/([a-z0-9_-]+)\.json$/, (m) => `scr-${m[1]}-${m[2]}.9`, 'json'],
  // Polices bitmap (chiffres de Furie, chrono)
  [/^fonts\/bitmap\/([a-z-]+)\.png$/, (m) => m[1], 'bitmap'],
  // Branding
  [/^branding\/logo\.png$/, () => 'logo', 'image'],
  [/^branding\/(logo_small|splash)\.png$/, (m) => m[1].replace('_', '-'), 'image'],
];

/** Fichiers JSON nécessaires avant de pouvoir lire le manifeste complet. */
export function queueManifest(scene: Phaser.Scene) {
  scene.load.json('manifest', 'assets/manifest.json');
  scene.load.json('guns-catalog', 'assets/guns/catalog.json');
}

/**
 * Petit lot prioritaire : ce qu'affiche l'écran de chargement (maquette 10-loading.png),
 * chargé avant tout le reste. Les fichiers absents sont ignorés (repli dessiné).
 */
export function queueLoadingScreen(scene: Phaser.Scene) {
  const L = scene.load;
  L.image('ui-bg-night', 'assets/ui/common/bg-night.png');
  L.image('scr-menu-lantern', 'assets/ui/screens/menu/lantern.png');
  L.image('moshi-sleep', 'assets/moshi/2d/moshi_sleep.png');
  L.image('ui-dialog-bubble', 'assets/ui/common/dialog-bubble.png');
  L.json('ui-dialog-bubble.9', 'assets/ui/common/dialog-bubble.json');
  for (const k of ['track', 'thread', 'yarn']) L.image(`scr-loading-${k}`, `assets/ui/screens/loading/${k}.png`);
}

export function queueManifestAssets(scene: Phaser.Scene) {
  const manifest = scene.cache.json.get('manifest') as Manifest | undefined;
  if (!manifest?.assets) return 0;
  const paths = new Set(manifest.assets.map((a) => a.path));

  // Catalogue des guns : sprite et icône de chaque gun, ultimes compris
  // (ex. guns/signature/bazooka-pelote_ultimate.png → gun-gatling-avalanche).
  const catalog = (scene.cache.json.get('guns-catalog') ?? {}) as Record<string, GunCatalogEntry>;
  const fromCatalog = new Map<string, string>();
  for (const g of Object.values(catalog)) {
    if (g.sprite) fromCatalog.set(g.sprite, `gun-${g.id}`);
    if (g.icon) fromCatalog.set(g.icon, `gun-icon-${g.id}`);
  }

  let n = 0;
  for (const { path } of manifest.assets) {
    const url = `assets/${path}`;
    const cat = fromCatalog.get(path);
    if (cat) {
      scene.load.image(cat, url);
      n++;
      continue;
    }
    for (const [re, toKey, kind] of RULES) {
      const m = path.match(re);
      if (!m) continue;
      const key = toKey(m);
      if (!key) break;
      // Déjà chargé par le lot prioritaire (écran de chargement, cf. BootScene)
      if (kind === 'json' ? scene.cache.json.exists(key) : scene.textures.exists(key)) break;
      if (kind === 'json') scene.load.json(key, url);
      else if (kind === 'image') scene.load.image(key, url);
      else if (kind === 'bitmap') {
        const fnt = path.replace(/\.png$/, '.fnt');
        if (!paths.has(fnt)) break;
        scene.load.bitmapFont(key, url, `assets/${fnt}`);
      } else if (kind === 'auto' && !paths.has(path.replace(/\.png$/, '.json'))) {
        scene.load.image(key, url);
      } else {
        const json = path.replace(/\.png$/, '.json');
        if (!paths.has(json)) break;
        scene.load.atlas(key, url, `assets/${json}`);
      }
      n++;
      break;
    }
  }
  return n;
}
