# 移動と近接攻撃 · Déplacement et mêlée

> Cette fiche documente l’édition de 1 390 ressources. La [mise à jour des couleurs, polices et PNG](OPTIMISATION.md) lui succède. Appliquer les archives dans cet ordre sur une ancienne copie. Le kit complet actuel inclut déjà les deux mises à jour.

[Essayer les huit coups hors ligne](livraisons/deplacement-melee.html) · [Voir la planche](previews/deplacement-melee.png) · [Taille réelle](previews/deplacement-melee-1x.png) · [Test tactile](livraisons/test-hud.html)

Dans l’aperçu, choisir un chat, glisser le pouce à gauche et toucher **Mêlée**. Le bouton **Ralenti** permet de suivre le geste. Les six vignettes arrêtent le mouvement sur une pose. **Coup à vide** remplace l’effet propre au chat par l’arc de vent. L’aperçu permet de répéter les coups sans consommer de Ki. Dans le jeu, la mêlée coûte 40 Ki et se déclenche une fois par tour.

## Mettre à jour le jeu

Le dossier `assets/` du projet contient déjà cette livraison. Pour la transférer sur une autre copie du kit complet précédent, décompresser `moshi-moshi-gun-deplacement-melee.zip` à sa racine en fusionnant les dossiers. Le ZIP ajoute **47 ressources** et en remplace **150**, ainsi que le [manifeste](../assets/manifest.json). Il contient aussi les aperçus et les rapports d’essai. Conserver les autres ressources en place.

| Édition complète | Ressources | SHA-256 de `assets/manifest.json` |
| --- | ---: | --- |
| Avant la mêlée | 1 343 | `2c2928207eb438f6eef46c6d191eeec8595fcdb39cdd3967badf50f6afa10141` |
| Avec la mêlée | 1 390 | `3b490edac0d1cf414a378002b90c8aecded33d0a125a97671158501e9103cb9a` |

Pour une installation neuve ou une base différente, prendre `moshi-moshi-gun-complet.zip`. Le prototype dispose de son propre ZIP et de ses propres atlas pour Taiga, Kuro-mimi, Kōmori et Tora. Dans le dépôt du jeu, `npm run sync-art` à la racine copie les fichiers de jeu dans `public/assets/` et reconstruit le manifeste servi. Les maquettes restent dans le kit artistique.

## Commandes

Les 33 PNG de `ui/hud/` sont transparents et sans texte. Les libellés, identifiants et réglages du joystick sont regroupés sous `controls` dans [hud.json](../assets/ui/hud/hud.json).

| Visuel | Dimensions PNG | Variantes |
| --- | --- | --- |
| `joystick-base` | 280 × 280 | Fond washi à 60 % au centre |
| `joystick-knob` | 130 × 130 | `_normal`, `_pressed` |
| `btn-move`, `btn-aim` | 180 × 180 | `_normal`, `_pressed`, `_disabled` |
| `btn-melee-<catId>` | 180 × 180 | Trois états par chat |

Les plans [Viser](../assets/ui/screens/hud/layout.json), [Déplacer](../assets/ui/screens/hud/layout_move.json) et [Mêlée](../assets/ui/screens/hud/layout_melee.json) donnent les cibles en pixels logiques. La zone minimale est de 88 × 88. Le joystick suit le premier contact à gauche. Son emplacement dans le plan est un exemple.

Captures du jeu à 844 × 390 en paysage · [visée](previews/hud-viser-844.png) · [repos](previews/hud-repos-844.png) · [marche](previews/hud-deplacer-844.png) · [attaque utilisée](previews/hud-melee-utilisee-844.png) · [marche en double résolution](previews/hud-deplacer-1688.png).

## Les huit mouvements

| Chat | Identifiant | Coup | Effet à l’impact |
| --- | --- | --- | --- |
| Taiga | `maine-coon` | 毛玉ラリアット · Lariat Pelote | Pelotes et onde de laine |
| Kuro-mimi | `siamese` | 銃床打ち · Coup de crosse | Étoile de glace |
| Kōmori | `oriental` | 耳ビンタ · Gifle d’oreilles | Éventail de vent vert |
| Tora | `bengal` | 三連爪 · Triple griffe | Trois entailles successives |
| Kuma | `british-shorthair` | 張り手 · Harite | ドスコイ et poussière |
| Hime | `persian` | 扇子ビンタ · Gifle à l’éventail | Pétales et paillettes d’or |
| Fuwa | `ragdoll` | ぎゅっ投げ · Câlin-projection | Cœurs et plumes |
| Pharaon | `sphynx` | アンク突き · Coup d’Ankh | Onde violette ascendante |

**Personnages.** Le clip `melee` de chaque chat contient six poses à 16 images/s, sans boucle. Cadre virtuel 256 × 256, origine `[128, 224]`. Les poses 01 et 02 préparent le mouvement, 03 et 04 portent le coup, 05 et 06 ramènent le chat en garde. Les mêmes clés figurent sur les cinq pelages et sur `details`.

**Accessoires.** Pendant ces six poses, le jouet fait partie du dessin, en main pour Kuro-mimi et dans le dos pour les autres. Le champ `gunHiddenIn` masque le sprite de visée pour éviter un doublon. Les six points `gunAnchor` et les transformations `meleeProp` restent disponibles. Dans les sources complètes, chaque SVG de `art/vectors/cats/<catId>/melee_*.svg` isole le jouet dans un groupe `prop-…`. La fonction `actorFrame(d, 'melee', i, null, false)` de `art/characters.mjs` produit le chat seul.

**Effets.** L’[index VFX](../assets/vfx/vfx.animations.json) associe les neuf séquences à `vfx-07.png` et `vfx-07.json`. Le centre du cadre 256 × 256 correspond à l’impact. Lire à 20 images/s, sans boucle. Chaque `melee-<catId>` dure sept images, sauf Tora qui en utilise huit. `melee-whiff` dure cinq images. Les huit nouvelles [onomatopées](../assets/vfx/sfx-text/index.json) mesurent 512 × 256.

## Deux points à connaître côté jeu

- **Instant de l’impact.** `meleeHitFrame: 3` compte à partir de 1. La pose `melee_03` commence à 125 ms et le mouvement dure 375 ms. Dans la version testée, `Cat.meleeTiming()` interprète 3 comme un indice à partir de 0 et programme 187,5 ms. Pour caler le déclenchement sur le début de la troisième pose, utiliser `(meleeHitFrame - 1) / fps` avec la convention du brief, ou chercher la clé `meleeHitKey` dans la liste des poses. Le premier effet relevé dans les onze essais est apparu pendant `melee_03`.
- **Lecture de ドスコイ.** L’effet de Kuma contient du texte. Dans la version testée, `Fx.ts` retourne aussi le texte vers la gauche. Pour conserver sa lecture dans les deux sens, appliquer `flipX: dir < 0 && catId !== 'british-shorthair'` à l’effet de succès. Le chat conserve son miroir habituel. L’aperçu autonome montre ce rendu.

Les changements artistiques restent hors de `src/`.

## Vérifications

Le [rapport de jeu](reports/movement-game.json) couvre les huit attaques, le coup à vide, le saut avec le joystick maintenu et le coup de Kuma vers la gauche. Le [rapport hors ligne](reports/movement-offline.json) couvre les huit chats et 128 touchers sur six vues du HUD aux formats 640 × 360, 812 × 375, 844 × 390 et 896 × 384. La plus petite cible mesurée fait 44 pixels CSS. Ces tests utilisent l’émulation tactile de Chrome. Le confort des pouces et les encoches restent à confirmer sur téléphone physique.
