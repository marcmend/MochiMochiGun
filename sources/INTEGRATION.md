# Moshi Moshi Gun · Guide artistique et technique

**Les exports à intégrer sont dans `assets/`.** Le manifeste [manifest.json](../assets/manifest.json) répertorie les 1 400 ressources des quatre phases. Chaque chemin est relatif à `assets/`. Le manifeste ne s’indexe pas lui-même.

## Prise en main

- Comparer les [huit couleurs du HUD](previews/couleurs-joueurs.png) et leur rendu [dans les quatre arènes](previews/couleurs-arenes.png). Le [bilan des exports](OPTIMISATION.md) détaille les polices de secours, les poids et la mise à jour incrémentale.
- [Ouvrir l’atelier](index.html) pour examiner les poses, calques de pelage, points d’attache, facettes du modèle, scènes, effets, visages illustrés, sons et maquettes. Les flèches du clavier permettent de parcourir les vues. Le volet **Fichiers** recherche par chemin et filtre par phase.
- [Regarder le duel d’ouverture](previews/entree.mp4) pour voir le rythme proposé du shōji au premier tour. [Le minutage](motion/entree.json) indique les frappes à 60 images/s et les pistes sonores. Ce film de référence utilise la scène 2D et les dessins articulés de l’atelier. L’intégration du jeu reste du côté du développeur.
- [Essayer le HUD](livraisons/test-hud.html) en paysage. Parcourir les six vues, dont le déplacement au joystick et le contact en mêlée. Toucher les commandes puis ouvrir **Bilan** pour lire les tailles en pixels CSS et repérer celles qui manquent. Cette page autonome fonctionne sans accès à la caméra, au micro ou au réseau.
- [Essayer les huit coups](livraisons/deplacement-melee.html) à vitesse normale, au ralenti ou pose par pose. La [planche](previews/deplacement-melee.png) reprend la [capture 844 × 390](previews/hud-deplacer-844.png). La [fiche Déplacement et mêlée](DEPLACEMENT.md) détaille les exports et les essais dans le jeu.
- [Regarder les huit mouvements](previews/melee.mp4) à vitesse réelle puis au quart de la vitesse. Les six poses sous chaque chat indiquent le moment du contact. Le [minutage](reports/motion-melee.json) repère les seize impacts à 60 images/s.
- Consulter les planches [identité graphique](previews/identite.png), [distribution](previews/tournoi.png), [maquettes de la phase 1](previews/phase-1.png), [pelages](previews/pelages.png) et [projections 3D](previews/arenes-3d.png).

La galerie monofichier `livraisons/atelier-moshi.html` est également livrée séparément. Elle contient les ressources et fonctionne même si le navigateur limite les lectures voisines en `file://`. L’archive complète contient la galerie sous forme de dossier, le test mobile et les sources de génération. Le guide peut être lu comme texte brut dans la galerie. Ses liens relatifs fonctionnent dans le dossier décompressé.

## Choisir une livraison

| Utilisation | Contenu |
| --- | --- |
| Prototype local | `moshi-moshi-gun-prototype.zip` contient `assets/` avec 590 ressources, son propre manifeste et les atlas spécifiques aux quatre premiers combattants. |
| Quatre phases | `moshi-moshi-gun-complet.zip` contient `assets/` et `sources/`, y compris les polices originales, les programmes de dessin et les références. |
| Chargement progressif | [Plan du prototype](reports/chargement-prototype.json) et [plan complet](reports/chargement-complet.json). Chaque groupe répertorie ses chemins une seule fois. |

Les deux archives ont la même racine `assets/`. Décompresser dans des dossiers séparés. Utiliser ensemble la texture, le JSON Hash et les métadonnées d’une même édition. Les pages des effets et les atlas partagés changent entre les deux éditions.

Les 436 PNG du prototype totalisent **3 728 936 octets** avant WebP. Les 29 références de la phase 1 ajoutent 2 928 773 octets, soit 6 657 709 octets avec les maquettes. Les références restent dans le kit complet. Elles portent `usage: "reference"`. Le chemin `mockup` des plans reste informatif dans le prototype. Dans le kit complet, les pages partagées incluent les ajouts de la phase 4. Le total de PNG attribué à la phase 1, hors maquettes, y passe à 3 822 484 octets.

| Chargement cumulé pour Taiga et Kōmori à Torii | Prototype | Complet |
| --- | ---: | ---: |
| Écran titre | 244 661 o | 244 661 o |
| Menu | 702 060 o | 702 060 o |
| Sélection locale | 994 374 o | 994 374 o |
| Duel avec décors 2D | 2 856 319 o | 2 988 441 o |
| Duel avec décors 3D | 3 425 433 o | 3 557 555 o |

Ces chiffres additionnent les tailles brutes des chemins sélectionnés, hors code, manifeste, audio, autres combattants, préchargements facultatifs et transport HTTP. La galerie, le film et le dossier `sources/` sont des outils de production. Les garder hors du chargement du jeu.

### Mémoire des images sur mobile

Dans les deux plans de chargement, `scenarios` indique les transferts cumulés. La section `textures.scenes` propose les blocs de PNG à conserver **simultanément**. Pour connaître les chemins, chercher chaque bloc dans `textures.blocks`. Quand le dernier élément d’un écran a disparu, libérer les textures dont la scène suivante n’a plus besoin. Les fichiers téléchargés peuvent rester en cache.

| Un exemplaire des images décodées | Prototype | Complet |
| --- | ---: | ---: |
| Sélection de Taiga et Kōmori | 61,47 Mio | 61,47 Mio |
| Duel à Torii, fond 2D et Moshi animé | 180,08 Mio | 189,42 Mio |
| Duel à Torii, fond 3D et Moshi en GLB | 155,63 Mio | 164,96 Mio |

Ces estimations comptent quatre octets par pixel à la résolution de livraison, sans compter géométrie 3D, copies CPU ou GPU, niveaux de détail, tampons de rendu et superposition entre deux scènes. La mémoire réelle dépend du moteur et de l’appareil. Après lecture du masque de collision, conserver les données de collision et libérer la texture du masque. Éviter de garder les cinq planches de pelage en mémoire pour un seul chat.

Pour les effets, les pages `vfx.png`, `vfx-02.png` et `vfx-07.png` couvrent le combat courant, mêlée comprise. Elles occupent 33,07 Mio dans le prototype et 37,44 Mio dans le kit complet. Chaque animation courante tient sur une seule page. Les pages 03 et 04 regroupent les lignes de vitesse et la vignette du ralenti. Les pages 05 et 06 servent uniquement au flash du Hissatsu. Précharger ces groupes pendant le tour qui précède l’effet si possible. Le plan de mémoire les classe dans `optional` avec les accessoires de décor et les Jugements.

## Repères graphiques

Moshi est crème et blanc. Lui seul porte les oreilles pliées du Scottish Fold, sauf pendant son Jugement `oreilles`. Le kimono indigo à vagues seigaiha, le gunbai à coussinet doré, la clochette et l’eboshi de travers constituent ses repères stables. L’[étude de silhouette](art/moshi-concept.png) et sa [consigne ImageGen](art/direction.txt) documentent la recherche. Les dessins exportés sont construits en courbes, pièces articulées et aplats dans `art/`. Les SVG éditables sont dans `art/vectors/`.

Les quatre fontes WOFF2 se chargent avec `fonts/fonts.css`. Utiliser Dela Gothic One pour les titres, Yuji Syuku pour le pinceau japonais et M PLUS Rounded 1c pour les textes français en graisses 400 et 700. Pour **Kōmori**, choisir Dela ou M PLUS, qui contiennent le o à macron. Prévoir Dela en repli pour l’espace fine insécable. Les 288 caractères japonais du répertoire étendu sont vérifiés dans chaque fonte. Prévoir une [police de secours](OPTIMISATION.md) pour `☥` et les pictogrammes absents. Conserver les licences OFL de `fonts/LICENSES/`. Les TTF et le texte du sous-ensemble figurent dans `sources/fonts/`.

`fonts/bitmap/` contient les paires BMFont XML et PNG de `furie-digits` (0 à 9, + et %) et `timer-digits` (0 à 9). Les chiffres de Furie disposent d’un remplissage blanc pour une teinte multiplicative. Les six couleurs des joueurs sont ordonnées dans `ui/hud/hud.json`.

## Personnages et atlas

Les coordonnées source sont exprimées en pixels depuis le coin supérieur gauche, x vers la droite, y vers le bas. Les angles des attaches 2D sont en degrés, positifs dans le sens horaire. Les indices d’images commencent à `01`.

Le [contrôle dans Phaser](reports/phaser.json) fait lire le JSON Hash par les modules `JSONHash` et `Frame` de Phaser 3.90.0 et 4.3.0. Les deux versions retrouvent les mêmes découpes, tailles virtuelles et pivots sur les 5 364 images des 129 pages du kit complet et sur les 588 images des 20 pages du prototype. Le contrôle tient compte de l’orientation opposée de l’axe vertical des textures WebGL entre les deux versions. Aucune conversion des coordonnées du dessin n’est nécessaire dans le jeu.

- Chaque dossier `cats/<id>/` contient une page JSON Hash et PNG, 86 poses réparties entre 17 animations, le fichier `<id>.meta.json` et `<id>.animations.json`. La page conserve les dimensions virtuelles 256 × 256 via `sourceSize` et le décalage `spriteSourceSize`. Phaser rétablit ces décalages au chargement d’un atlas. En Canvas, recopier le rectangle `frame` à `spriteSourceSize.x,y` avant de calculer les attaches.
- Les pieds touchent la ligne `y = 224` sur les appuis. Les poses aériennes `jump-air`, `knockback`, `fall` et `respawn` gardent le même pivot. Le cercle de collision, `head` et `gunAnchor` s’expriment dans la frame virtuelle, même si les contours ont été rognés pour tenir sur la page.
- Pour chaque animation, lire `frames`, `fps` et `loop` dans l’ordre du JSON. Dans Phaser, inclure l’identifiant du chat dans le nom global des animations pour éviter les collisions entre plusieurs `idle`.
- Le miroir se fait autour de `x = 128`. Avec un conteneur déjà inversé, conserver les coordonnées locales non inversées. Avec un sprite inversé seul, appliquer aussi le signe à l’abscisse des attaches comme ci-dessous.

```js
// Phaser 3, après chargement de la paire d’atlas sous la clé « taiga ».
const chat = this.add.sprite(x, y, 'taiga', 'idle_01')
chat.setOrigin(128 / 256, 224 / 256).setScale(0.5)

function positionDansLeMonde([px, py]) {
  const sens = chat.flipX ? -1 : 1
  return [chat.x + sens * (px - 128) / 2, chat.y + (py - 224) / 2]
}

const cle = chat.frame.name
const patte = meta.gunAnchor[cle]
const position = patte && positionDansLeMonde(patte)
```

`guns/catalog.json` relie la clé graphique, l’identifiant de jeu, le fichier séparé et le pictogramme. Ainsi `bazooka-pelote_ultimate` correspond à `gatling-avalanche`. Les 23 jouets se trouvent aussi dans `guns/guns.png`. Les clés des jouets ne portent pas de numéro. Dans `guns/guns.meta.json`, utiliser `grip / frameSize` par composante pour le pivot normalisé et `displayScale` pour la taille à l’écran. `muzzle` repère le départ de l’effet lumineux dans le dessin. Masquer le jouet quand le nom du clip est dans `gunHiddenIn`. Pendant `melee`, les six poses incluent le jouet. Chaque attache reste disponible dans `gunAnchor`, avec son orientation dans `meleeProp`. La [vue des combattants](gallery/fighters.mjs) montre le calcul, y compris pour un personnage inversé.

`projectiles/projectiles.meta.json` relie les identifiants aux animations et aux variantes de mochi. `vfx/vfx.animations.json` indique la page de chaque image dans `pages[].keys`. Une même séquence peut traverser plusieurs pages. Associer chaque clé à la texture indiquée avant de créer l’animation. Les effets plein écran et la vignette utilisent le repère 1680 × 720 à 1×. Les dix-sept onomatopées sont indexées dans `vfx/sfx-text/index.json`.

## Pelages et accessoires

`cats/<id>/customization.json` contient les cinq motifs et l’ordre de dessin. Les calques partagent les mêmes rectangles, clés et décalages que le sprite complet.

1. Charger la paire `fur` du motif sélectionné. Multiplier les niveaux de gris par la couleur choisie. Pour un calico à plusieurs teintes, la table `calico` associe les valeurs de gris aux couleurs du motif.
2. Superposer la même frame de `details` avec une teinte blanche. Ce calque conserve encre, yeux, nez et ornements.
3. Lire `headTransform[cle]`. Translater à `position`, appliquer `angle` et `scale`. Appliquer ensuite `offset`, `angle` et `scale` de la race dans `cats/accessories/accessories.json`, puis dessiner l’accessoire à `-anchor`. Les 64 combinaisons race-accessoire ont leur propre réglage.

## Décors, modèles et monde

La caméra des fonds est centrée. Le cadre 16:9 correspond aux colonnes `[400, 2960[` d’une image source 3360 × 1440. Élargir symétriquement jusqu’au 21:9. Le fichier `scene.json` de chaque arène définit les calques nécessaires, les facteurs de parallaxe, la position des accessoires et l’échelle de Moshi.

- En 2D, empiler `sky`, `bg_far` et `bg_mid` puis ajouter Moshi. En 3D, utiliser `sky`, `bg_far` et `scene.glb`. La caméra orthographique, située en `[0,0,20]`, regarde l’origine. Hauteur 7,2 et largeur de 12,8 à 16,8. Les couleurs des matériaux toon sont intégrées aux modèles. La [vue Arènes](gallery/arenas.mjs) fournit un exemple Three.js.
- Attacher la scène racine de `moshi/3d/moshi.glb` au nœud vide `MOSHI_SPOT`. Appliquer le facteur local 0,82 ou 1,18 dans le salon. Moshi compte 4 124 triangles et 20 articulations. Les onze animations sont `idle`, `watch`, `laugh`, `sleep`, `punch`, `angry`, `eat`, `ears_unfold`, `paw_down`, `announce` et `stamp`.
- Le **monde du terrain** utilise un repère distinct de 2560 × 1080 à 1×. Les coordonnées de `spawns.json` donnent le contact des pieds et les points d’arrivée des caisses. Chaque arène dispose de six apparitions et de trois emplacements bento. Superposer `terrain.png` et `terrain_mask.png` sans translation ni changement d’échelle. Lire le masque à sa résolution d’origine, sans filtrage. Blanc opaque signifie solide, transparent signifie vide.
- Les quatre frames d’eau se répètent sur 512 pixels. Utiliser `scene.json → water.worldY` pour la surface. Les débris, le bord de cratère et la texture interne sont propres à chaque arène.

| Arène | Triangles du décor | Épaisseur minimale | Pente maximale | Différences masque / terrain |
| --- | ---: | ---: | ---: | ---: |
| Sanctuaire Torii | 14 170 | 91 px | 41,19° | 0 |
| Néo-Shibuya | 9 364 | 118 px | 35,91° | 0 |
| Onsen Volcanique | 14 139 | 86 px | 41,63° | 0 |
| Salon de Moshi | 12 228 | 120 px | 0° | 0 |

Les [fichiers Blender](art/blender/) incluent [Moshi seul](art/blender/moshi.blend) et les quatre décors. Dans une arène, la collection 01 correspond au GLB du décor. La collection 02 place Moshi à son repère et la 03 contient le ciel et l’horizon embarqués. La caméra orthographique conserve la hauteur. Pour passer de 21:9 à 16:9, régler la largeur du rendu sur 1280. Activer les superpositions pour voir l’armature, puis choisir un geste dans l’éditeur d’actions. Les valeurs de repos des accessoires sont inscrites dans chaque action. Le [rapport Blender](reports/blender.json) couvre les 110 transitions possibles dans chacun des cinq fichiers après leur réouverture.

## Interface et écrans

Les 25 écrans se déclinent en **53 maquettes** et autant de plans `ui/screens/<nom>/layout*.json`. La version 16:9 est dans `assets/mockups/`. Les 51 variantes panoramiques sont dans `sources/gallery/wide/`. La partie centrale est identique pixel par pixel. Les deux exceptions sont l’accès ordinateur à 1920 × 1080 et l’invitation à pivoter à 720 × 1280. Sur ordinateur, réserver le carré blanc `[760,340,400,400]` à la génération dynamique du QR.

| Champ | Interprétation |
| --- | --- |
| `canvas` et `pixelRatio` | Dimensions de référence et facteur de passage aux pixels du PNG. |
| `safe` | Rectangle `[x, y, largeur, hauteur]`, en pixels logiques. Marges de 48 à gauche et à droite, de 24 en haut et en bas. |
| `actions` | Rectangles interactifs. Les 191 cibles sont disjointes au sein de chaque vue et mesurent au moins 88 × 88 **logiques**, soit 44 × 44 pixels CSS au cadrage 640 × 360 sans réduction supplémentaire. |
| `visuals` | Rectangle du dessin lorsque la cible a été élargie. Sans entrée, utiliser celui de `actions`. |
| `slots` | Positions des portraits, textes, fenêtres vidéo, pièces graphiques et données d’exemple. |
| `layers` | Ordre de composition des cinq éléments du cri de Moshi sur `11e`. |

Les 28 composants extensibles renvoient à leur JSON de marges via `margins` dans le manifeste. Les valeurs sont en pixels du PNG à 2×. Les titres calligraphiés sont des images. Pseudonymes, libellés, montants et texte courant restent modifiables dans le jeu.

Le plan `layout.json` permet de passer de la visée au déplacement. Les plans `layout_move.json` et `layout_melee.json` placent le joystick et les boutons de droite. Leurs maquettes suivent la direction artistique initiale avec la Furie. Le [HUD capturé dans le jeu](previews/hud-deplacer-844.png) montre les points de vie de la version testée.

Pour la visée, la carte, le vent et les barres, `ui/hud/hud.json` fournit les repères internes aux sprites. Le plan du HUD à six joueurs `layout_six.json` réemploie deux races, comme dans le prototype. `layout_full.json` présente six races distinctes. Les exemples `layout_four.json` et `layout_impact.json` couvrent la grille à quatre et la sortie de champ.

Le tableau `colors` suit l’ordre `red`, `blue`, `green`, `yellow`, `purple`, `pink`, `orange`, `teal`. Les captures de la partie à huit montrent les tours du [joueur 7 en orange](previews/hud-huit-orange-844.png) et du [joueur 8 en turquoise](previews/hud-huit-teal-844.png).

Le jeu doit tenir compte de `env(safe-area-inset-*)`. Centrer les commandes sur le noyau 1280 × 720 et révéler du décor de part et d’autre. Si le navigateur réduit la hauteur disponible sous 360 pixels CSS, vérifier le bilan des tailles et prévoir un agrandissement ou un réagencement des cibles. Les essais couvrent les commandes sur Chrome de bureau, le cadrage du duel dans Safari à 662 × 391 pixels CSS et des vues réduites à [667 × 375](previews/hud-667.png), [812 × 375](previews/hud-812.png), [844 × 390](previews/hud-844.png) et [21:9](previews/hud-21-9.png). **L’ergonomie sur téléphone physique reste à confirmer.**

## Kawaii Cam

`kawaii-cam/overlays.json` décrit 22 accessoires, y compris les trois intensités de blush de chaque côté. `presets.json` regroupe les combinaisons et les repères du visage illustré. Les côtés sont ceux de l’image affichée. Si une transformation miroir est appliquée, transformer les points une seule fois dans le même espace.

- Le facteur de taille d’un accessoire est `widthRatio × largeurDuVisage / 512`. Placer `anchor` sur le repère `landmark`, puis faire tourner le dessin selon l’inclinaison de la tête. Respecter `tintable`.
- Pour les deux cascades de larmes, les cœurs et le fantôme, `animation` indique l’atlas à quatre images, l’ordre et la cadence. Le fichier simple permet aussi une pose fixe.
- Les trous transparents des bulles et du téléviseur sont décrits dans `frames.json`. Composer le fond rayonnant, le visage détouré avec ses ornements, puis le cadre et la plaque. Sans caméra, substituer `reaction_shock`, `reaction_scream`, `reaction_cry` ou `reaction_laugh` du chat.
- Les visages de l’atelier sont illustrés. La détection de points, le détourage, le traitement vidéo et les autorisations sont assurés par l’application.

## Audio

`audio/catalog.json` référence 88 sons originaux à 48 kHz, chacun en OGG Opus et en MP3. Les chemins sont relatifs à `assets/audio/`. Les neuf morceaux ou jingles figurent dans `score/`. Les autres familles couvrent les 23 jouets, 19 bruitages, 32 réactions des chats et cinq sons de Moshi. Les miaulements et « Hajime ! » utilisent une synthèse de formants.

Les sept boucles musicales et le ronronnement portent `loop: true`. Le départ est à l’échantillon zéro et la borne de fin exclusive est `samples`. Sélectionner un seul format par son. Le [rapport de décodage](reports/audio.json) vérifie la durée et les raccords après lecture des 176 fichiers.

## Reproduire et vérifier

L’atelier possède ses propres dépendances dans `sources/package.json`. Les commandes suivantes s’exécutent depuis **`sources/`** avec Node 22, npm, zip et unzip. Les fontes et les sons sont déjà exportés.

```sh
npm ci
npm run verify
npm run rebuild-check
```

`npm run rebuild-check` redessine les fichiers dans un dossier temporaire vide. Il reprend les 185 fichiers des exports audio et polices et compare les 1 215 autres fichiers ainsi que le manifeste. Les empreintes sont sensibles aux versions des bibliothèques de rendu. Le fichier de verrouillage fixe les dépendances de l’atelier.

- `npm run build` reconstruit les quatre phases. Pour une sélection d’écrans, utiliser par exemple `SCREENS=11,12 node build.mjs makeScreens` sur une livraison existante.
- `npm run prototype` isole le rendu de la première phase et vérifie l’archive extraite. Conserver cette commande pour obtenir le prototype avec ses propres pages d’atlas.
- `npm run review` examine les poses avec une marge de contrôle et repère les dessins qui touchent un bord. [L’inventaire des bords](reports/edge-inspection.json) inclut les fonds perdus, les tuiles, les cadres et les fils de suspension.
- `npm run previews` reconstruit les planches. `npm run motion` rend les deux films de référence avec FFmpeg, libx264 et AAC. `npm run motion:melee` isole le film des huit coups. `npm run gallery` recompose l’atelier, le test mobile et l’aperçu des coups.
- En option, `node tools/phaser.mjs chemin/vers/phaser3 chemin/vers/phaser4` relance les tests avec les dossiers des paquets npm décompressés. Les chemins doivent mener au dossier qui contient `package.json` et `src/`. Ajouter le ZIP du prototype à `livraisons/` ou le reconstruire pour vérifier les deux éditions.
- `npm run blender` reconstruit les cinq fichiers de travail depuis les GLB avec Blender sur le chemin d’exécution. Le script a été testé en version 5.3.1. Sauvegarder les retouches manuelles dans un autre dossier avant de le lancer.
- `npm run package` fabrique le ZIP complet et compare le contenu extrait aux originaux. `npm run delivery-check` vérifie les deux archives, les versions hors ligne et publie `livraisons/SHA256SUMS.txt`. `npm run release` enchaîne les étapes de la livraison.
- Pour recréer les exports Python, installer les dépendances de `requirements.txt` dans un environnement isolé. Exécuter `python3 tools/subset.py` pour les fontes puis `python3 sound/build.py` pour les sons. Le son requiert FFmpeg avec libopus et libmp3lame. `python3 sound/audit.py` permet de contrôler les flux existants. Refaire le manifeste avec `node tools/manifest.mjs` après tout changement d’export.

Les contrôles détaillés se trouvent dans [verification.json](reports/verification.json), [reproduction.json](reports/reproduction.json), [prototype.json](reports/prototype.json) et [motion.json](reports/motion.json). La galerie utilise Three.js sous [licence MIT](gallery/LICENSE-three.txt).
