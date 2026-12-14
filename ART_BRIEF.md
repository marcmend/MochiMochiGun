# 🎨 MOSHI MOSHI GUN — Brief artistique & UI complet

> Ce brief s'adresse à l'agent chargé de **créer tous les assets visuels et l'UI** du jeu. Un autre agent (le développeur) code le jeu et intègre tes livrables. **Respecte à la lettre les specs techniques (formats, tailles, nommage, ancres)** : c'est ce qui permet l'intégration sans aller-retour.

---

## 0. Le jeu en 30 secondes

**Moshi Moshi Gun** est un jeu d'artillerie au tour par tour, en 2D avec des décors 3D en arrière-plan, **100 % web, uniquement sur mobile, en mode paysage**. Des **chats armés de guns** s'affrontent sur des îles japonaises destructibles. Le but est d'**éjecter** les adversaires hors de l'arène. Chaque chat a une jauge de **Furie (0 → 300 %)** : plus elle monte, plus il vole loin. Chaque joueur a **3 Omamori** (porte-bonheur japonais), soit 3 vies.

Le tournoi appartient à **Moshi**, un gros **Scottish Fold** (oreilles pliées), à la fois **mascotte, big boss et arbitre suprême**. Il présente les combattants, crie « 始め! Hajime ! FIGHT ! », et modifie les règles en cours de partie avec ses **Jugements**.

Fonctionnalité phare, les **Kawaii Cams** : au moment d'une éjection ou d'un cri, le visage du joueur apparaît dans une bulle manga, **fond supprimé**, stylisé anime, avec des **filtres kawaii exagérés** (oreilles de chat, joues roses, yeux géants…).

Ton : **fun, mignon, explosif, absurde**. Imagine un mélange entre un anime de combat shōnen et des chibis kawaii.

---

## 1. Direction artistique

### 1.1 Style
- **Anime cel-shading** : aplats de couleurs, 1 à 2 niveaux d'ombre francs, pas de dégradés mous.
- **Contours épais** (ink lines), couleur `#1B1B2F`, épaisseur constante d'environ 3 px à la taille d'affichage (6 px dans l'asset @2x).
- **Chats chibi** : proportions de 2 à 2,5 têtes, grosse tête, grands yeux expressifs, petits corps, pattes rondes. Ils restent **reconnaissables par leur race** (silhouette, pelage, oreilles, museau).
- **Guns** surdimensionnés et jouets : couleurs vives, formes arrondies, détails japonais (motifs seigaiha, sakura, ornements dorés). Jamais réalistes ni militaires.
- **Esthétique japonaise partout** : washi, sceaux hanko, torii, lanternes, koinobori, rouleaux makimono, onomatopées en katakana.
- **Lisibilité mobile avant tout** : silhouettes claires et contrastes forts, l'ensemble doit rester lisible sur un écran de 6 pouces en plein soleil.

### 1.2 Palette principale

| Nom | Hex | Usage |
|---|---|---|
| Encre | `#1B1B2F` | Contours, textes principaux |
| Washi | `#F5EBDC` | Fonds de panneaux, papier |
| Vermillon torii | `#E63A2E` | Accent principal, sceaux, boutons d'action |
| Sakura | `#FF8FB1` | Accent kawaii, jauge Sakura, joues |
| Or | `#F2C14E` | Récompenses, victoire, Hissatsu |
| Indigo | `#2E3A87` | Fonds nuit, panneaux secondaires |
| Matcha | `#7FB069` | Validation, nature |
| Néon cyan | `#3EE6FF` | Arène Néo-Shibuya, effets laser |
| Furie | `#FF5A1F` → `#C1121F` | Jauge de Furie (0 → 300 %) |

Couleurs de joueur (jusqu'à 6, pour distinguer les joueurs dans le HUD, les contours et les indicateurs) : `#E63A2E` rouge, `#2F80ED` bleu, `#27AE60` vert, `#F2C14E` jaune, `#9B51E0` violet, `#FF8FB1` rose.

### 1.3 Typographie (polices web libres de droits, OFL / Google Fonts uniquement)
- **Titres / logos / bannières** : *Dela Gothic One*
- **Effets pinceau / onomatopées / Jugements** : *Yuji Boku* ou *Yuji Syuku*
- **UI / textes courants** : *M PLUS Rounded 1c* (Bold et Regular)
- **Chiffres du HUD (Furie %, timer)** : **police bitmap** à créer (voir §8.6)
- Livrer en **WOFF2**, avec un sous-ensemble limité aux caractères utilisés (latin, accents français, et les kanji et kana listés en annexe A).

### 1.4 UI bilingue
Les titres et éléments clés sont en **japonais en grand + français en petit dessous**. Exemple : **戦闘開始** / *Le combat commence !*. Les textes fonctionnels (réglages, aide) sont uniquement en français. Liste des textes en **annexe A**.

---

## 2. Spécifications techniques (OBLIGATOIRES)

### 2.1 Résolution & échelle
- **Résolution logique du jeu : 1280 × 720** (paysage, 16:9).
- Les écrans de téléphone vont jusqu'à **21:9** : tous les fonds et arrière-plans doivent **déborder jusqu'à 1680 × 720** (zone utile centrale 1280 × 720, débord de 200 px de chaque côté, sans élément important dedans).
- **Safe area** : pas d'élément d'UI interactif à moins de **48 px** des bords gauche et droit (encoche, coins arrondis), ni à moins de **24 px** des bords haut et bas.
- **Tous les assets raster sont livrés en @2x** de leur taille d'affichage logique (un élément affiché à 64 px fait 128 px dans le fichier).
- **Zones tactiles d'au moins 88 × 88 px en @2x** (44 pt).

### 2.2 Formats
| Type | Format |
|---|---|
| Sprites, UI, VFX | **PNG 32 bits** avec alpha, non compressés à la source (je fais la conversion WebP) |
| Spritesheets | PNG + **atlas JSON au format « JSON Hash »** compatible Phaser 3 / TexturePacker |
| Icônes vectorielles simples | SVG en plus du PNG |
| Grandes illustrations / fonds | PNG (je convertis) |
| Modèles 3D | **glTF binaire `.glb`**, animations intégrées |
| Polices | WOFF2 |
| Sources | Fichiers sources (PSD, Aseprite, Blend…) dans `/sources`, facultatif mais apprécié |

### 2.3 Budgets (le jeu doit démarrer vite en 4G)
- **Atlas : 2048 × 2048 maximum** par page.
- **Prototype complet (Phase 1) : environ 6 Mo maximum de PNG au total**, avant ma conversion WebP.
- **3D : 15 000 triangles maximum par scène de fond, 5 000 pour Moshi, textures de 1024 px maximum**, éclairage intégré aux textures (baked) ou toon, pas de PBR lourd.
- Préfère **peu de frames bien choisies** à beaucoup de frames.

### 2.4 Ancres & points d'attache
Chaque sprite de personnage ou de gun est livré avec un **fichier JSON de métadonnées** (voir §3.4 et §5.3) qui indique :
- l'**origine** (pivot) du sprite, en pixels dans la frame ;
- les **points d'attache** (patte qui tient le gun, centre de la tête, point de sortie du canon) ;
- la **hitbox** (cercle : centre + rayon).

### 2.5 Nommage & arborescence
- **kebab-case**, sans espace, sans accent : `maine-coon_walk_03.png`
- Frames numérotées sur 2 chiffres à partir de `01`.
- Livrer **exactement** cette arborescence :

```
assets/
  manifest.json            ← liste de tous les fichiers livrés (voir §12)
  fonts/
  branding/                ← logo, icônes d'app, favicon, image de partage
  moshi/
    2d/
    3d/
  cats/
    maine-coon/
    british-shorthair/
    persian/
    ragdoll/
    siamese/
    bengal/
    oriental/
    sphynx/
  guns/
    signature/
    basket/
  projectiles/
  vfx/
  arenas/
    shrine-torii/
    neo-shibuya/
    onsen-volcan/
    moshi-salon/
  ui/
    common/                ← boutons, panneaux, cadres 9-slice
    hud/
    screens/               ← maquettes de référence + éléments spécifiques par écran
    icons/
  kawaii-cam/
  mockups/                 ← maquettes d'écrans complètes en PNG 2560×1440
sources/
```

---

## 3. Les 8 chats jouables (Neko Senshi)

### 3.1 Fiche de chaque chat

| ID dossier | Race | Nom | Poids | Personnalité visuelle | Gun signature | Hissatsu |
|---|---|---|---|---|---|---|
| `maine-coon` | Maine Coon | **Taiga** | Lourd | Grand, crinière fournie, oreilles à houppes, air de gentil géant, bandeau hachimaki | **Bazooka Pelote** | **Gatling Avalanche** |
| `british-shorthair` | British Shorthair | **Kuma** | Lourd | Gris-bleu, tout rond, joues pleines, yeux cuivre, calme de lutteur sumo, ceinture mawashi | **Lance-grenades Croquettes** | **Canon Sumo** |
| `persian` | Persan | **Hime** | Moyen | Blanc crème, poils longs, face plate, air hautain de princesse, petite tiare + kimono de soie | **Pistolets jumeaux à paillettes** | **Revolver Impérial** |
| `ragdoll` | Ragdoll | **Fuwa** | Moyen | Colorpoint, yeux bleus, toujours mou et câlin, yeux mi-clos, écharpe pelucheuse | **Fusil à pompe Plumeau** | **Harpon-Câlin** |
| `siamese` | Siamois | **Kuro-mimi** | Léger | Élancé mais **oreilles de taille normale** (ne pas confondre avec l'Oriental), masque et oreilles foncés, yeux bleu glacier, air de sniper froid, cache-œil ou visière | **Sniper Laser** | **Railgun Miaou** |
| `bengal` | Bengal | **Tora** | Léger | Pelage tacheté doré, athlétique, sourire carnassier, bandana, énergie de chasseur | **SMG Griffes** | **Akimbo Sauvage** |
| `oriental` | Oriental Shorthair | **Kōmori** | Léger | Corps fin et élancé, **oreilles immenses en ailes de chauve-souris** (sa signature, à exagérer), pelage uni chocolat (havane), yeux vert émeraude en amande, air curieux et un peu fou, casque audio autour du cou | **Canon Sonique** | **Méga-Nyaa Boom** |
| `sphynx` | Sphynx | **Pharaon** | Très léger | Sans poils, peau rose et ridée, grandes oreilles, regard mystique, collier égyptien + bijoux dorés | **Blaster Ankh** | **Canon des Momies** |

⚠️ **Aucun chat ne doit ressembler à un Scottish Fold** : les oreilles pliées sont réservées à Moshi.
⚠️ **Siamois et Oriental sont cousins** : distingue-les clairement (Siamois : colorpoint crème + masque foncé, yeux bleus, oreilles normales ; Oriental : uni chocolat, yeux verts, oreilles gigantesques).

### 3.2 Gabarit
- Taille d'affichage en jeu : **environ 80 px de haut** (lourds ~90 px ; les oreilles de l'Oriental peuvent dépasser, prévoir la place dans la frame), soit des **frames de 256 × 256 px en @2x**, chat centré, pieds posés sur une ligne de sol à **y = 224**.
- Tous les chats sont dessinés **tournés vers la droite**. Je fais le miroir dans le code.
- **Le gun n'est PAS dessiné sur le corps** : c'est un sprite séparé, attaché à la patte et orienté selon la visée (voir §5). Le chat a une **patte avant libre** positionnée pour tenir un gun : le point d'attache est indiqué dans le JSON pour chaque frame.

### 3.3 Animations requises (par chat)

| Animation | Fichier | Frames | FPS | Boucle | Notes |
|---|---|---|---|---|---|
| Attente | `idle` | 6 | 8 | ✅ | Respiration, queue qui bouge, clignement |
| Marche | `walk` | 8 | 12 | ✅ | |
| Saut – impulsion | `jump-start` | 2 | 12 | ❌ | |
| Saut – en l'air | `jump-air` | 2 | 8 | ✅ | |
| Saut – atterrissage | `jump-land` | 3 | 12 | ❌ | Écrasement façon squash and stretch |
| Visée | `aim` | 2 | 4 | ✅ | Corps stable, concentré, patte tendue |
| Tir (recul) | `shoot` | 4 | 16 | ❌ | Le corps encaisse le recul |
| Touché | `hit` | 3 | 12 | ❌ | Yeux en croix ou spirale, poils hérissés |
| Projeté (vol) | `knockback` | 6 | 16 | ✅ | Tourne sur lui-même, panique |
| Chute dans le vide | `fall` | 4 | 10 | ✅ | Bras en l'air, bouche ouverte |
| Collé (Mochi) | `stuck` | 4 | 8 | ✅ | Englué dans du mochi blanc, il se débat |
| Réapparition | `respawn` | 6 | 12 | ❌ | Descend du ciel accroché à un Omamori-parachute |
| Provocation | `taunt` | 8 | 12 | ❌ | Propre à la personnalité du chat |
| Victoire | `victory` | 10 | 12 | ✅ | Danse ou pose triomphale |
| Défaite | `defeat` | 6 | 10 | ✅ | Pleure, boude ou s'effondre |
| Attente longue | `sleepy` | 6 | 6 | ✅ | S'endort si le joueur met trop de temps |

Total : environ 80 frames par chat, soit **1 atlas 2048² par chat** (`cats/<id>/<id>.png` + `<id>.json`).

### 3.4 Métadonnées par chat (`cats/<id>/<id>.meta.json`)
```json
{
  "id": "maine-coon",
  "frameSize": [256, 256],
  "origin": [128, 224],
  "hitbox": { "x": 128, "y": 170, "r": 52 },
  "head": { "x": 140, "y": 110 },
  "gunAnchor": {
    "idle_01": [168, 160], "idle_02": [168, 161], "...": "un point par frame où le gun est visible"
  },
  "gunHiddenIn": ["knockback", "fall", "stuck", "respawn", "victory", "defeat", "sleepy"]
}
```

### 3.5 Illustrations & portraits (par chat)
| Asset | Fichier | Taille | Usage |
|---|---|---|---|
| Illustration pleine | `cats/<id>/art_full.png` | 1024 × 1024 | Sélection de personnage, présentation de Moshi |
| Illustration Hissatsu | `cats/<id>/art_hissatsu.png` | 1600 × 900 | Cut-in plein écran : pose dynamique avec le gun ultime, cadrage serré, fond transparent |
| Portraits HUD | `cats/<id>/portrait_<expr>.png` | 192 × 192 | Expressions : `neutral`, `happy`, `hurt`, `angry`, `panic`, `ko` |
| Icône | `cats/<id>/icon.png` | 128 × 128 | Listes, ordre des tours |
| Nom en kanji ou katakana | `cats/<id>/name_jp.png` | ~600 × 200 | Présentation et cut-in (Taiga 大河, Kuma 熊, Hime 姫, Fuwa ふわ, Kuro-mimi 黒耳, Tora 虎, Kōmori コウモリ, Pharaon ファラオ) |
| Réaction de remplacement | `cats/<id>/reaction_<type>.png` | 4 frames de 384 × 384 en mini-atlas | Remplace la Kawaii Cam si le joueur refuse la caméra. Types : `shock`, `scream`, `cry`, `laugh` |

### 3.6 Personnalisation (Phase 4, à prévoir dès maintenant dans la construction)
- **Pelages** : pour chaque chat, le pelage doit pouvoir être **recoloré dans le jeu**. Pour cela, livrer en Phase 4 un calque `fur` en **niveaux de gris clairs** (que je teinte) et un calque `details` (yeux, nez, contours, accessoires) non teinté, avec les mêmes frames. Motifs à prévoir : uni, tigré, tuxedo, calico, colorpoint.
- **Accessoires** (sprites séparés, attachés au point `head`) : hachimaki, masque kitsune, clochette, fleur de cerisier, bandeau de festival, lunettes de soleil, chapeau de paille, couronne. Taille 128 × 128.
- **Phase 1** : seulement le pelage par défaut, dessiné en entier.

---

## 4. Moshi — mascotte, boss, arbitre

### 4.1 Design
- **Scottish Fold** : **oreilles pliées vers l'avant** (signe distinctif absolu), tête très ronde, grands yeux ronds, **gros chat dodu**.
- Pelage à proposer, au choix : **gris-crème ou crème et blanc**, très doux.
- Tenue d'arbitre suprême façon **gyōji** (l'arbitre de sumo) : kimono de cérémonie, chapeau eboshi posé de travers, **éventail gunbai** dans la patte. Petit côté empereur capricieux : blasé, paresseux, mais tout-puissant.
- Toujours assis sur son **coussin-trône zabuton géant**, posé sur un nuage.
- C'est le **visage du jeu** : il doit être **iconique, ultra mignon, mémorable**, et dessiné de manière à pouvoir finir sur un tee-shirt.

### 4.2 Moshi 2D (`moshi/2d/`)
| Asset | Taille | Usage |
|---|---|---|
| `moshi_hero.png` | 2048 × 2048 | Illustration principale (écran titre, partage) |
| `moshi_announce.png` | 1200 × 1200 | Il présente les combattants, la patte tendue |
| `moshi_hajime.png` | 1600 × 900 | Il crie « 始め! », éventail levé, lignes de vitesse : le moment fort de l'intro |
| `moshi_judgment_<id>.png` | 1200 × 1200 | Une pose par Jugement (voir 4.4) |
| `moshi_stamp.png` | 1200 × 1200 | Il tamponne un sceau géant (écran de victoire) |
| `moshi_sleep.png` | 1200 × 1200 | Il dort (écran de chargement, inactivité) |
| `moshi_roll.png` | 4 à 6 frames de 512² | Roulade (écran « Tourne ton téléphone ») |
| `moshi_idle_ui.png` | 6 frames de 512² en atlas | Version animée pour les menus (respire, cligne, bâille) |
| `moshi_chibi.png` | 512 × 512 | Tête chibi seule, pour bulles et astuces |
| `moshi_paw.png` | 1024 × 1024 | Patte géante vue de dessus (Jugement « Patte sur la map ») |
| `moshi_portraits_<expr>.png` | 256 × 256 | `bored`, `happy`, `angry`, `surprised`, `smug`, `sleepy` (bulles de dialogue) |

### 4.3 Moshi 3D (`moshi/3d/moshi.glb`)
- Modèle low poly toon (≤ 5 000 triangles), assis sur son coussin et son nuage, visible en arrière-plan de toutes les arènes.
- **Riggé**, avec ces animations dans le `.glb` (noms exacts) :
  `idle` (respire, queue), `watch` (suit l'action de la tête), `laugh`, `sleep`, `punch` (coup de patte vers le bas), `angry`, `eat`, `ears_unfold` (⚠️ les oreilles se **déplient** : moment rare et dramatique, très drôle), `paw_down` (pose la patte), `announce` (lève l'éventail), `stamp`.
- **Solution de repli si la 3D n'est pas possible** : Moshi en 2D découpé en calques (corps, tête, queue, pattes, oreilles) pour que je l'anime en pantin, avec les mêmes intentions d'animation.

### 4.4 Les Jugements de Moshi (rouleau + pose de Moshi + icône)
| ID | Nom JP | Nom FR | Visuel |
|---|---|---|---|
| `sieste` | お昼寝 | Sieste de Moshi | Moshi ronfle, bulle de morve, « Zzz » |
| `neko-punch` | 猫パンチ | Neko Punch | Coup de patte, l'île penche |
| `faim` | 腹ペコ | Moshi a faim | Bave devant un sushi, sushi-bonus à faire (sprite 128²) |
| `vexe` | 不機嫌 | Moshi est vexé | Furieux, veine qui palpite, il désigne le leader |
| `oreilles` | 耳が開いた！ | Les oreilles se déplient ! | Choc total, oreilles dressées, fond psychédélique |
| `patte` | 肉球 | Patte sur la map | Patte géante, gros coussinets roses |

Pour chaque Jugement :
- `ui/screens/judgment/icon_<id>.png` (256²) ;
- un **titre calligraphié** `title_<id>.png` (~800 × 240, style pinceau).

---

## 5. Guns

### 5.1 Guns signature (`guns/signature/`)
| ID | Chat | Description visuelle | Projectile |
|---|---|---|---|
| `bazooka-pelote` | Maine Coon | Bazooka en bois laqué rouge, gueule en forme de corbeille à laine | Grosse pelote de laine explosive |
| `lance-grenades-croquettes` | British | Tambour rond en forme de gamelle, motifs poisson | Boulette de croquette qui rebondit |
| `pistolets-paillettes` | Persan | Deux pistolets dorés ornés de perles et de nœuds | Balle dorée scintillante |
| `fusil-plumeau` | Ragdoll | Fusil à pompe en bois clair, plumes roses au bout du canon | Gerbe de plumes |
| `sniper-laser` | Siamois | Long fusil blanc et bleu glacier, lunette en forme d'œil de chat | Rayon et balle laser cyan |
| `smg-griffes` | Bengal | Mitraillette dorée tachetée, chargeur en forme de patte | Balles-griffes |
| `canon-sonique` | Oriental | Mégaphone-canon rétro chromé et vert menthe, pavillon évasé, petites enceintes et câbles | Anneau d'onde sonore translucide (3 anneaux concentriques animés) |
| `blaster-ankh` | Sphynx | Blaster en forme d'ankh doré, gemme turquoise | Orbe d'énergie violette maudite |

**Version ultime (Hissatsu)** : un sprite par chat, `<id>_ultimate.png`, plus gros et plus spectaculaire (Gatling Avalanche, Canon Sumo, Revolver Impérial, Harpon-Câlin, Railgun Miaou, deux SMG pour l'Akimbo Sauvage, méga-enceinte géante du Méga-Nyaa Boom, Canon des Momies).

### 5.2 Guns du panier (`guns/basket/`)
| ID | Nom | Description | Projectile |
|---|---|---|---|
| `kunai-gun` | Kunai Gun | Arbalète-pistolet ninja noire | Kunai qui rebondit |
| `lance-daruma` | Lance-Daruma | Canon court peint comme une poupée Daruma | Poupée Daruma rouge qui roule |
| `canon-tengu` | Canon Tengu | Canon en forme de masque de Tengu (long nez rouge) | Rafale d'air, sans dégât |
| `mochi-blaster` | Mochi Blaster | Pistolet à eau pastel, réservoir rempli de mochi | Balle de mochi collante (blanc, rose, vert matcha) |
| `shotgun-shuriken` | Shotgun Shuriken | Fusil à canon scié avec un barillet en étoile | 5 shurikens |
| `tanuki-launcher` | Tanuki Launcher | Lanceur en forme de feuille, la feuille de transformation du tanuki | Tanuki-leurre explosif (avec son animation `idle` en 4 frames, puis `boom`) |
| `grappin-gun` | Grappin Gun | Pistolet à grappin avec une corde tressée shimenawa | Crochet + segment de corde à répéter |

### 5.3 Specs des guns
- Dessinés **horizontalement, canon vers la droite**, à l'échelle du chat (un gun normal fait environ 40 à 60 % de la largeur du chat, les ultimes peuvent la dépasser).
- **Frame : 256 × 128 en @2x** (512 × 256 pour les ultimes).
- Tous les guns dans **1 atlas** `guns/guns.png` + `guns.json`.
- Métadonnées `guns/guns.meta.json` :
```json
{ "bazooka-pelote": { "grip": [60, 70], "muzzle": [240, 52] } }
```
  `grip` = point qui se colle au `gunAnchor` du chat ; `muzzle` = point de sortie du projectile et de la lueur de tir.
- **Icône de bouton** pour chaque gun : `ui/icons/gun_<id>.png` (160 × 160), gun en diagonale dans un cadre carré, lisible en petit.

### 5.4 Projectiles (`projectiles/`)
- Un sprite par projectile, **64 × 64 à 128 × 128 @2x**, avec 1 à 4 frames de rotation ou d'animation.
- Les projectiles qui tournent sont dessinés à plat : je les fais tourner dans le code.
- Atlas unique `projectiles/projectiles.png` + `.json`.

---

## 6. Arènes

Chaque arène est faite de **3 couches** :
1. **Ciel et fond lointain** (2D) ;
2. **Décor 3D** en parallaxe derrière, avec Moshi sur son nuage ;
3. **Terrain destructible 2D** au premier plan, là où l'on joue.

### 6.1 Liste
| ID | Nom | Ambiance | Particularités |
|---|---|---|---|
| `shrine-torii` | Sanctuaire Torii 鳥居 | Falaise côtière au coucher de soleil, cerisiers en fleurs, torii vermillon, lanternes de pierre, mer en contrebas | **Phase 1, priorité absolue** |
| `neo-shibuya` | Néo-Shibuya 渋谷 | Toits de buildings la nuit, néons, enseignes en katakana, distributeurs automatiques, pluie fine | Vide entre les toits |
| `onsen-volcan` | Onsen Volcanique 温泉 | Montagne enneigée, bassins fumants, singes des neiges au loin, volcan qui fume | Bassins qui réduisent la Furie, pluie de pierres |
| `moshi-salon` | Le Salon de Moshi | Salon japonais géant vu à hauteur de chat : coussins, cartons, kotatsu, pelotes géantes, griffoir-tour | Arène finale, Moshi en grand au fond |

### 6.2 Livrables par arène (`arenas/<id>/`)
| Fichier | Taille | Description |
|---|---|---|
| `sky.png` | 1680 × 720 @1x (ou 3360 × 1440 @2x) | Ciel et horizon, peut être étiré horizontalement |
| `bg_far.png`, `bg_mid.png` | 3360 × 1440 @2x | Calques de parallaxe 2D (aussi la **solution de repli si la 3D n'est pas possible**) |
| `scene.glb` | ≤ 15 000 triangles | Décor 3D d'arrière-plan, avec un **emplacement vide nommé `MOSHI_SPOT`** où je place Moshi. Animations d'ambiance bienvenues (pétales, enseignes qui clignotent, fumée) |
| `terrain.png` | **2560 × 1080 @1x** | Terrain jouable peint en entier, fond transparent : îles, plateformes, décor intégré (torii, rochers, toits) |
| `terrain_mask.png` | 2560 × 1080 | **Masque de collision** : blanc pur = sol solide, transparent = vide, mêmes contours que `terrain.png` |
| `crater_edge.png` | 512 × 64, répétable | Bordure brûlée ou cassée que je dessine autour des cratères |
| `terrain_inner.png` | 512 × 512, répétable | Texture de l'intérieur du sol, visible si besoin |
| `debris_*.png` | 32 à 64 px | 4 à 6 particules de débris propres à l'arène (terre, pierre, tuile, bois) |
| `water.png` ou animation | 512 × 128, répétable, 4 frames | Surface de mer, eau ou vide en bas de l'arène (zone d'éjection) |
| `props_*.png` | variable | Éléments animés séparés : lanternes, drapeaux, koinobori sur mât… |
| `thumb.png` | 640 × 360 | Vignette pour l'écran de sélection d'arène |
| `title_jp.png` | ~800 × 240 | Nom de l'arène calligraphié |

**Règles de gameplay pour dessiner le terrain :**
- Le monde fait **2560 × 1080** (environ 2 écrans de large, 1,5 de haut).
- Prévois **de la place pour 2 à 6 chats** sur des positions de départ variées, en hauteur et à plat.
- Il faut **du vide** : les bords gauche et droit et le bas sont des zones d'éjection (mer, gouffre). Les îles ne touchent pas les bords.
- Le sol doit être **épais d'au moins 80 px** pour pouvoir être creusé, avec des pentes douces (≤ 45°) là où l'on marche.
- Indique dans `arenas/<id>/spawns.json` **6 points d'apparition** `[x, y]` (posés sur le sol) et **3 points de chute de caisses bento**.

---

## 7. VFX (`vfx/`)

Style anime : formes nettes, couleurs saturées, **onomatopées japonaises intégrées**. Chaque effet est une animation en atlas (`vfx/vfx.png` + `.json`, plusieurs pages si besoin).

| ID | Frames | Taille @2x | Description |
|---|---|---|---|
| `explosion-s` / `-m` / `-l` | 8 / 10 / 12 | 256 / 384 / 512 | Explosion cartoon (flash blanc → boule orange → fumée ronde), la grande avec un kanji 爆 |
| `muzzle-<type>` | 3 | 128 | Lueur de tir : `normal`, `laser`, `magic`, `wool`, `feather`, `sonic` |
| `hit-spark` | 5 | 128 | Étincelle d'impact sur un chat |
| `dust-puff` | 6 | 128 | Poussière (atterrissage, marche, impact au sol) |
| `smoke-trail` | 4 | 64 | Traînée de fumée des roquettes |
| `sparkle-trail` | 4 | 64 | Traînée scintillante (paillettes, magie) |
| `laser-beam` | 4 | 64 × 32, répétable | Segment de rayon (Sniper, Railgun) |
| `water-splash` | 8 | 384 | Grosse éclaboussure (éjection dans l'eau) |
| `ring-out-star` | 6 | 128 | Le chat éjecté devient une étoile qui scintille au loin (« キラーン ! ») |
| `furie-aura-1/2/3` | 6 | 256 | Aura du chat selon la Furie : 100 %, 200 %, 300 % (de plus en plus enflammée et rouge) |
| `sakura-petals` | particule | 32 | 3 variantes de pétale |
| `wind-streak` | particule | 128 × 16 | Trait de vent |
| `mochi-splat` | 5 | 256 | Éclaboussure de mochi collant |
| `tengu-gust` | 8 | 384 | Bourrasque en spirale |
| `speed-lines` | 3 | plein écran 1680 × 720 @1x | Lignes de vitesse manga (ralenti, cut-in) |
| `vignette-slowmo` | 1 | 1680 × 720 @1x | Vignette sombre du ralenti |
| `hissatsu-flash` | 4 | plein écran | Flash blanc puis rayons dorés |
| `crate-bento` | idle 2 + open 6 | 160 | Caisse bento (boîte laquée, furoshiki noué) avec parachute (en sprite séparé) |
| `respawn-halo` | 6 | 256 | Halo doré de réapparition |
| `confetti` | particule | 32 | Victoire |

**Onomatopées** (`vfx/sfx-text/`, PNG 512 × 256, style manga, contour épais) :
ドーン (boum), バーン (bang), ギャー (aaah), キラーン (scintillement de l'éjection), ズドン (impact lourd), ビューン (vitesse), ニャー (miaou), ポン (pop), ベチャ (splash collant).

---

## 8. UI

### 8.1 Principes
- **Matières** : papier washi (`#F5EBDC`, légère texture de fibres), bois laqué (vermillon et noir), cordelettes rouges, **sceaux hanko rouges**, rouleaux makimono, lanternes.
- **Les boutons ressemblent à des sceaux ou à des plaquettes de bois** ; l'action principale est toujours un **sceau vermillon**.
- **Les panneaux et menus** sont des feuilles de washi ou des rouleaux qui se déroulent.
- **Animation** (je l'implémente, mais dessine en ayant ça en tête) : les sceaux « tamponnent », les rouleaux se déroulent, les éléments rebondissent avec un léger overshoot.
- **Tout panneau extensible est livré en 9-slice** : PNG + un JSON qui donne les marges `{ "left": 48, "right": 48, "top": 48, "bottom": 48 }`.

### 8.2 Composants communs (`ui/common/`)
Pour chaque bouton, livrer **3 états** : `normal`, `pressed`, `disabled`.

| Composant | Variantes |
|---|---|
| `btn-primary` (sceau vermillon, 9-slice) | normal / pressed / disabled |
| `btn-secondary` (plaquette de bois clair, 9-slice) | idem |
| `btn-round` (bouton rond 112 px @2x) | idem, pour les icônes |
| `btn-close` | croix calligraphiée |
| `panel-washi` (9-slice) | grand panneau |
| `panel-scroll` | rouleau makimono : `scroll_top.png`, `scroll_bottom.png` (les bâtons) + `scroll_body.png` (répétable verticalement) |
| `panel-dark` (indigo laqué, 9-slice) | panneaux secondaires, infobulles |
| `toggle` | interrupteur on/off (lanterne allumée/éteinte) |
| `slider` | rail + curseur (petite patte de chat) |
| `checkbox` | case + coche au pinceau |
| `input-field` (9-slice) | champ texte (pseudo, code de salon) |
| `tab` | onglets actif/inactif (marque-pages en tissu) |
| `badge` | pastille de notification |
| `divider` | trait de pinceau horizontal |
| `tooltip` (9-slice) | bulle avec pointe |
| `dialog-bubble` (9-slice) | bulle de dialogue de Moshi, style manga |
| `hanko-stamp` | sceaux vierges ronds et carrés (512²) sur lesquels j'écris du texte |
| `loading-spinner` | 8 frames (pelote qui roule ou patte qui tape) |

### 8.3 Icônes (`ui/icons/`, 96 × 96 @2x, SVG + PNG, style trait épais cohérent)
`play`, `pause`, `settings`, `sound-on`, `sound-off`, `music-on`, `music-off`, `vibration`, `camera-on`, `camera-off`, `mic-on`, `mic-off`, `share`, `copy`, `link`, `back`, `home`, `close`, `check`, `info`, `help`, `refresh`, `crown`, `trophy`, `users`, `user`, `lock`, `qr`, `download`, `rotate-phone`, `wifi-off`, `report`, `block`, `move-left`, `move-right`, `jump`, `fire`, `swap-weapon`, `skip-turn`, `wind`, `timer`, `omamori`, `sakura`, `furie`, `ki`, `team`.

### 8.4 Écrans à concevoir
Pour chaque écran : livrer **une maquette complète en PNG 2560 × 1440** (`mockups/<nn>-<nom>.png`) **+ tous ses éléments propres découpés** (`ui/screens/<nom>/`). Les textes de la maquette servent de référence : je les rends en police dans le code, sauf les titres calligraphiés livrés en image.

| # | Écran | Contenu |
|---|---|---|
| 01 | **Blocage ordinateur** | Moshi qui croise les bras, gros QR code au centre (zone blanche réservée de 400², c'est moi qui le génère), texte « Ce jeu se joue sur téléphone, nyaa~ ». Ici en **format paysage ordinateur 1920 × 1080** |
| 02 | **Tourne ton téléphone** | Overlay en **portrait (720 × 1280 @1x)** : Moshi qui roule, icône de téléphone qui pivote, « 横向きにしてね / Tourne ton téléphone » |
| 03 | **Écran titre** | Logo géant, Moshi hero, fond sakura animé, « タッチしてスタート / Touche pour commencer » qui clignote |
| 04 | **Menu principal** | Rouleau vertical avec : Jouer en local, Créer un salon, Rejoindre, Personnaliser (verrouillé en Phase 1), Réglages, Comment jouer. Moshi animé sur le côté |
| 05 | **Créer / Rejoindre un salon** | Code du salon en gros (ex. NEKO42) sur un sceau, bouton Partager le lien, bouton Copier, champ de saisie du code pour rejoindre |
| 06 | **Lobby** | 6 emplacements de joueurs (portrait du chat, pseudo, sceau « Prêt ! »), choix de l'arène, bouton Lancer (hôte), statut Kawaii Cam par joueur |
| 07 | **Sélection du chat** | Grille de 8 chats, grande illustration `art_full` du chat choisi, nom en kanji, jauge de poids, gun signature + Hissatsu en aperçu, bouton Valider (sceau) |
| 08 | **Sélection en Pass & Play** | Variante de 07 : « Joueur 1, choisis ton chat » → passe le téléphone → Joueur 2… |
| 09 | **Sélection de l'arène** | Vignettes des 4 arènes, noms calligraphiés |
| 10 | **Chargement** | Moshi endormi, astuce dans une bulle, barre de chargement en forme de pelote qui se déroule |
| 11 | **Intro du combat** | Séquence en étapes, une maquette par étape : (a) rideau shōji fermé → ouverture, (b) Moshi sur son trône, (c) **carte de présentation d'un combattant** (illustration, nom JP + FR, pseudo, couleur du joueur), en gabarit réutilisable pour chaque chat, (d) annonce de l'arène, (e) **「始め!」 FIGHT !** plein écran |
| 12 | **HUD en jeu** | Voir §8.5 |
| 13 | **Sélection d'arme** | Panneau qui s'ouvre depuis le HUD : gun signature, 2 guns du panier, Hissatsu (verrouillé ou disponible), infos courtes |
| 14 | **Jugement de Moshi** | Gong, rouleau horizontal qui se déroule, pose de Moshi + titre calligraphié + description courte |
| 15 | **Vote de Moshi** | Pour les joueurs éliminés : 3 cartes de Jugements à choisir, minuteur |
| 16 | **Cut-in Hissatsu** | Bandes diagonales, illustration `art_hissatsu` qui glisse, nom de l'attaque en kanji énorme, lignes de vitesse. Gabarit réutilisable |
| 17 | **Ring-out / Omamori perdu** | Bannière « 場外! RING OUT ! », un Omamori qui se brise sous le portrait du joueur |
| 18 | **Bulle Kawaii Cam** | Voir §9 |
| 19 | **Pause** | Reprendre, Réglages, Quitter, avec confirmation |
| 20 | **Réglages** | Volume musique et effets, vibrations, Kawaii Cam on/off, voix chipmunk on/off, sensibilité du micro, langue (plus tard) |
| 21 | **Autorisation caméra** | Moshi explique la Kawaii Cam : exemple de visage filtré avant/après, « Tout reste sur ton téléphone », boutons Activer / Plus tard |
| 22 | **Fin de partie / Victoire** | Chat gagnant en `victory`, Moshi tamponne le sceau 勝 géant sur son portrait, classement, stats (éjections, cris détectés…) |
| 23 | **Best-of Kawaii Cams** | 3 cartes de récompenses avec la vidéo filtrée (zone réservée) : « 金の叫び / Le Cri d'Or », « 負け顔 / La Tête du Perdant », « 神エイム / Le Tir Divin ». Boutons Télécharger le GIF, Rejouer, Menu |
| 24 | **Comment jouer** | 4 à 5 pages illustrées : viser au lance-pierre, la Furie, les Omamori, le vent, les Jugements |
| 25 | **Modales système** | Déconnecté / reconnexion en cours, salon plein, salon introuvable, joueur parti, erreur générique : chaque modale illustrée par une tête de Moshi |

### 8.5 HUD en jeu (le plus important : à tester sur un téléphone réel)
Disposition en paysage, en respectant les safe areas :

```
┌──────────────────────────────────────────────────────────────┐
│ [Cartes joueurs ×2-6]      [🎐 Vent + ⏱ Timer]   [Ordre tours]│
│                                                              │
│                                                              │
│                         (zone de jeu)                        │
│                                                              │
│ [◀][▶] [⤒saut]        [Jauge Ki]           [🔫 Arme][🌸 Hiss.]│
└──────────────────────────────────────────────────────────────┘
```

| Élément | Specs |
|---|---|
| **Carte joueur** | ~220 × 72 @1x : portrait du chat (change d'expression), pseudo, **Furie en %** (police bitmap, couleur qui chauffe de blanc à orange puis rouge, tremble au-delà de 200 %), **3 Omamori** (plein / brisé), mini-jauge Sakura. Contour à la couleur du joueur, état « c'est son tour » en surbrillance |
| **Vent** | Un **koinobori** (carpe en tissu) sur un petit mât, qui s'étire et s'oriente selon la force (0 à 10) et la direction. Livrer la carpe en 3 états (faible, moyen, fort) + une flèche de force |
| **Minuteur** | Cadran ou bâton d'encens qui se consume, rouge sous 5 s |
| **Ordre des tours** | Pile d'icônes de chats, le joueur actif en grand |
| **Contrôles de déplacement** | Boutons ◀ ▶ + saut, semi-transparents, en bas à gauche |
| **Jauge Ki** | Barre de déplacement restant (pinceau qui se vide), en bas au centre |
| **Bouton arme** | Icône du gun équipé, ouvre l'écran 13 |
| **Bouton Hissatsu** | Fleur de sakura qui se remplit pétale par pétale, puis brille et pulse quand elle est pleine |
| **Visée lance-pierre** | Quand le joueur tire en arrière avec le doigt : élastique, flèche de direction, **jauge de puissance** courbe autour du chat, angle en degrés, pointillés de trajectoire courte. Livrer : point de trajectoire, élastique (segment répétable), jauge de puissance (fond + remplissage), poignée sous le doigt |
| **Indicateur hors écran** | Flèche au bord de l'écran avec l'icône d'un chat hors champ |
| **Marqueur de joueur actif** | Petit triangle ou patte au-dessus du chat, à sa couleur |
| **Nombres de Furie** | « +12 % » qui s'envolent au-dessus du chat touché |
| **Bouton pause** | En haut à droite |
| **Bouton Kawaii Cam** | Petite icône caméra on/off, toujours visible |

### 8.6 Polices bitmap (`fonts/bitmap/`)
- `furie-digits` : chiffres 0 à 9, `%` et `+`, style comique gras, contour épais, en **blanc** (je teinte). Format **BMFont (.fnt + .png)** ou atlas JSON.
- `timer-digits` : 0 à 9, style pinceau.

### 8.7 Branding (`branding/`)
| Asset | Taille | Notes |
|---|---|---|
| `logo.png` | 2048 × 1024 | « MOSHI MOSHI GUN » + « モシモシ・ガン », avec Moshi intégré (ex. Moshi qui sort du logo avec un gun ou son éventail) |
| `logo_small.png` | 1024 × 512 | Version simplifiée |
| `icon-512.png`, `icon-192.png` | | Icônes PWA : tête de Moshi sur fond vermillon |
| `icon-maskable-512.png` | | Version « maskable » (sujet dans les 80 % centraux) |
| `apple-touch-icon.png` | 180 × 180 | |
| `favicon.svg` + `favicon-32.png` | | |
| `og-image.png` | **1200 × 630** | **Image de partage des liens d'invitation** (WhatsApp, iMessage) : Moshi + logo + « Rejoins ma partie ! ». Très important, c'est le premier contact avec le jeu |
| `splash.png` | 2560 × 1440 | Écran de lancement de la PWA |

---

## 9. Kawaii Cam (`kawaii-cam/`)

Fonctionnement côté code : je détecte le visage (478 points MediaPipe), je **supprime le fond**, j'applique un shader anime et un **contour blanc façon autocollant**. **Toi, tu fournis les accessoires** posés sur le visage et l'habillage de la bulle.

### 9.1 Accessoires de visage
Chaque accessoire est un PNG 512 × 512 @2x, accompagné d'une ligne dans `kawaii-cam/overlays.json` qui précise **à quel repère du visage il s'accroche**, son **point d'ancrage** dans l'image et son **échelle relative à la largeur du visage** :

```json
{
  "cat-ears": { "file": "cat-ears.png", "landmark": "forehead_top", "anchor": [256, 400], "widthRatio": 1.3, "tintable": true }
}
```
Repères disponibles : `forehead_top`, `between_eyes`, `nose_tip`, `left_cheek`, `right_cheek`, `left_eye`, `right_eye`, `mouth_center`, `chin`, `head_top`.

| ID | Description | Ancre | Teintable |
|---|---|---|---|
| `cat-ears` | Oreilles de chat pointues, intérieur rose (dessinées en **gris très clair** pour que je les teinte à la couleur du chat du joueur) | forehead_top | ✅ |
| `cat-ears-fold` | Oreilles pliées façon Moshi (événement spécial « Jugement ») | forehead_top | ❌ |
| `bunny-ears` | Oreilles de lapin, l'une pliée | head_top | ✅ |
| `whiskers-left` / `-right` | Moustaches dessinées au trait | left/right_cheek | ❌ |
| `cat-nose` | Petit nez triangulaire rose + bouche en « ω » | nose_tip | ❌ |
| `blush-left` / `-right` | Joues roses hachurées façon anime, **3 intensités** (`_1`, `_2`, `_3`), la plus forte quand le joueur crie | left/right_cheek | ❌ |
| `sparkle-eyes-left` / `-right` | Reflets d'yeux shōjo géants (étoiles, cœurs), à poser sur l'œil | left/right_eye | ❌ |
| `tears-left` / `-right` | Cascade de larmes animée (4 frames) | left/right_eye | ❌ |
| `sweat-drop` | Grosse goutte de sueur manga | forehead_top (côté) | ❌ |
| `flower-crown` | Couronne de fleurs de cerisier | head_top | ❌ |
| `anger-vein` | Veine de colère 💢 | forehead_top (côté) | ❌ |
| `paw-hands` | 2 pattes de chat qui encadrent le visage par en dessous | chin | ✅ |
| `hearts-float` | Cœurs qui flottent (4 frames) | head_top | ❌ |
| `skull-soul` | Petit fantôme qui sort de la bouche (perdant, 4 frames) | mouth_center | ❌ |

### 9.2 Habillage de la bulle
| Asset | Description |
|---|---|
| `bubble-burst.png` | Bulle manga explosive (cri), 768 × 768, zone centrale réservée au visage |
| `bubble-round.png` | Bulle ronde douce (réaction) |
| `bubble-jagged.png` | Bulle en dents de scie (éjection) |
| `frame-tv.png` | Cadre façon vieille TV japonaise (best-of) |
| `nameplate.png` (9-slice) | Plaque du pseudo sous la bulle |
| `moshi-seal.png` | Petit sceau de Moshi dans le coin (256²) |
| `bg-burst-<couleur>.png` | Fond rayonnant derrière le visage (rose, or, rouge, bleu), 1024² |

### 9.3 Mascotte de la permission caméra
Illustration « avant/après » pour l'écran 21 : un visage de personne **illustré** (pas une vraie photo) d'un côté, et sa version filtrée kawaii (fond supprimé, oreilles, joues) de l'autre.

---

## 10. Audio (optionnel : à livrer seulement si tu peux produire du son, sinon ignore cette section)
- **Musique** (OGG + MP3, boucles parfaites) : `title` (shamisen + beat électro joyeux), `menu`, `battle-shrine`, `battle-shibuya` (city pop / synthwave japonaise), `battle-onsen`, `battle-salon`, `judgment-sting` (court), `victory` (jingle), `sieste-lofi` (lo-fi pour le Jugement Sieste).
- **Effets sonores** : tir de chaque gun, explosions S/M/L, impact, saut, atterrissage, pas, splash, « kiran » d'éjection, gong, taiko de l'intro, tampon hanko, rouleau qui se déroule, clic UI, caisse qui tombe et s'ouvre, miaous variés par chat (attaque, touché, victoire, défaite), Moshi (ronronnement, « Hajime ! », miaou grave et autoritaire, bâillement, colère).

---

## 11. Priorités de livraison

### 🔴 Phase 1 — Prototype (à livrer en premier)
- **Chats** : `maine-coon`, `siamese`, `oriental`, `bengal` (atlas + meta + portraits + art_full + art_hissatsu + icône + nom JP)
- **Moshi** : `moshi_hero`, `moshi_announce`, `moshi_hajime`, `moshi_stamp`, `moshi_sleep`, `moshi_chibi`, `moshi_roll`, portraits, `moshi.glb` (ou la version 2D en pantin de repli) + Jugements `sieste`, `neko-punch`, `vexe`
- **Guns** : les 4 guns signature correspondants + leurs ultimes + `kunai-gun`, `lance-daruma`, `canon-tengu`, `mochi-blaster` + projectiles + icônes
- **Arène** : `shrine-torii` complète
- **VFX** : explosions, muzzle `normal`/`laser`/`wool`/`sonic`, hit-spark, dust, trails, water-splash, ring-out-star, furie-aura, sakura-petals, speed-lines, hissatsu-flash, crate-bento, respawn-halo, onomatopées
- **UI** : composants communs, icônes, police bitmap de Furie, écrans 01, 02, 03, 04, 08, 09, 10, 11, 12, 13, 14, 16, 17, 19, 20, 22
- **Branding** : logo, icônes PWA, favicon, og-image

### 🟠 Phase 2 — Kawaii Cam
Section 9 complète + écrans 18, 21, 23 + réactions de remplacement des 4 chats de la Phase 1.

### 🟡 Phase 3 — En ligne
Écrans 05, 06, 07, 15, 25.

### 🟢 Phase 4 — Contenu complet
Les 4 chats restants, les 3 arènes restantes, les guns du panier restants, tous les Jugements, la personnalisation (calques de pelage, accessoires), l'écran 24, l'audio.

---

## 12. Manifeste de livraison (`assets/manifest.json`)
Liste **tous** les fichiers livrés, avec leur type et leur phase :
```json
{
  "version": "1.0",
  "assets": [
    { "path": "cats/maine-coon/maine-coon.png", "type": "atlas", "json": "cats/maine-coon/maine-coon.json", "meta": "cats/maine-coon/maine-coon.meta.json", "phase": 1 },
    { "path": "arenas/shrine-torii/terrain.png", "type": "image", "phase": 1 }
  ]
}
```

---

## 13. Checklist qualité avant livraison
- [ ] Tous les chats regardent **vers la droite**, pieds sur la ligne `y = 224` de leur frame.
- [ ] Aucun chat ne ressemble à un Scottish Fold (oreilles pliées réservées à Moshi).
- [ ] Les guns sont horizontaux, canon à droite, avec `grip` et `muzzle` renseignés.
- [ ] Chaque `terrain_mask.png` correspond **au pixel près** à son `terrain.png`.
- [ ] Les fonds débordent jusqu'au 21:9 sans élément important dans les débords.
- [ ] Toutes les maquettes respectent les safe areas (48 px sur les côtés, 24 px en haut et en bas, @1x).
- [ ] Contours `#1B1B2F` d'épaisseur cohérente sur tous les assets.
- [ ] Atlas ≤ 2048², noms en kebab-case, `manifest.json` à jour.
- [ ] Le HUD est lisible sur une capture réduite à la taille réelle d'un téléphone (environ 6 pouces).
- [ ] Polices WOFF2, sous-ensemble de caractères, licences OFL incluses dans `fonts/LICENSES/`.

---

## Annexe A — Textes japonais de l'UI (à intégrer dans le sous-ensemble des polices)

| Japonais | Français | Où |
|---|---|---|
| モシモシ・ガン | Moshi Moshi Gun | Logo |
| タッチしてスタート | Touche pour commencer | Écran titre |
| 横向きにしてね | Tourne ton téléphone | Overlay portrait |
| 戦闘開始 | Le combat commence ! | Intro |
| 始め! | Hajime ! FIGHT ! | Intro |
| 場外! | Ring out ! | Éjection |
| 勝 | Victoire | Sceau de victoire |
| 負け | Défaite | Fin de partie |
| 必殺技 | Hissatsu (coup spécial) | Cut-in |
| モシの裁き | Jugement de Moshi | Jugements |
| お昼寝 / 猫パンチ / 腹ペコ / 不機嫌 / 耳が開いた！ / 肉球 | Noms des Jugements | Jugements |
| お守り | Omamori | HUD |
| 風 | Vent | HUD |
| 怒り | Furie | HUD |
| 気 | Ki | HUD |
| 桜 | Sakura | HUD |
| あなたの番 | À toi de jouer | Début de tour |
| 準備OK! | Prêt ! | Lobby |
| 一時停止 | Pause | Pause |
| 設定 | Réglages | Réglages |
| 金の叫び / 負け顔 / 神エイム | Le Cri d'Or / La Tête du Perdant / Le Tir Divin | Best-of |
| 鳥居 / 渋谷 / 温泉 | Torii / Shibuya / Onsen | Arènes |
| 大河 / 熊 / 姫 / ふわ / 黒耳 / 虎 / コウモリ / ファラオ | Noms des chats | Présentation |
| ドーン / バーン / ギャー / キラーン / ズドン / ビューン / ニャー / ポン / ベチャ | Onomatopées | VFX |
