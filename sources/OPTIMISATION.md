# Huit couleurs, polices et PNG-8

[Planche des huit joueurs](previews/couleurs-joueurs.png) · [Comparaison des arènes](previews/couleurs-arenes.png) · [Contrôle dans le jeu](reports/couleurs-jeu.json)

## Joueurs 7 et 8

| Joueur | Couleur | Suffixe | Valeur finale | Contraste avec l’encre `#1B1B2F` |
| --- | --- | --- | --- | ---: |
| 7 | Orange | `orange` | `#FF8A3D` | 7,20∶1 |
| 8 | Turquoise | `teal` | `#2EC4B6` | 7,78∶1 |

Les teintes du jeu conviennent sur les quatre décors. Les deux couleurs utilisent le dessin de la version bleue. Leur transparence et les pixels communs des versions bleue et rouge, dont l’encre et les reflets, ont été comparés sur les 32 sprites du HUD. Les huit nouveaux PNG du HUD pèsent ensemble **7 807 octets**.

| Gabarit | Dimensions du fichier | Dossier |
| --- | ---: | --- |
| `player-card_<couleur>.png` et `player-card_<couleur>_active.png` | 440 × 144 | `assets/ui/hud/` |
| `marker_<couleur>.png` | 76 × 52 | `assets/ui/hud/` |
| `offscreen_<couleur>.png` | 144 × 128 | `assets/ui/hud/` |
| `bg-burst-<couleur>.png` | 1 024 × 1 024 | `assets/kawaii-cam/` |

Les deux fonds rayonnants de Kawaii Cam ajoutent 34 928 octets. Les autres écrans ne comportent aucune série supplémentaire de fichiers par couleur. Les listes de couleurs et de fonds ont été complétées dans `ui/hud/hud.json` et `kawaii-cam/frames.json`.

Dans Chrome en émulation tactile 844 × 390 à 2×, le jeu a chargé 32 textures depuis les PNG dans chacune des quatre arènes. Les huit cartes normales et actives, les huit marqueurs et les huit indicateurs ont tous été vérifiés. Les tours 7 et 8 ont été avancés dans une partie de test. Aucune texture de secours `~tint` n’a été créée. Les captures montrent [le tour orange](previews/hud-huit-orange-844.png) et [le tour turquoise](previews/hud-huit-teal-844.png). Les illustrations de la planche utilisent la Furie du brief. Les captures du jeu montrent les points de vie de la version intégrée.

## Polices

Les quatre WOFF2 ont été régénérées avec les mêmes noms. `fonts.css` est identique à l’original. Les [298 points de code demandés](fonts/jeu.txt) figurent dans [le répertoire de génération](fonts/glyphes.txt). Le contrôle compare les tables et les tracés avec les TTF d’origine. Tous les caractères demandés disponibles dans chaque TTF ont été conservés. Les quatre fontes couvrent les 288 caractères japonais du répertoire étendu.

**全画面 et ♥** ont été rendus dans les quatre polices web, sans repli du navigateur. Le caractère `面` était présent dans les exports précédents. Les deux caractères manquants de ce libellé étaient `全` et `画`.

**Prévoir une police de secours pour ☥** (U+2625). Les quatre TTF partagent les mêmes 20 absences dans la liste du jeu, auxquelles s’ajoutent quelques signes propres à chaque famille.

- Les caractères communs à déléguer au système sont `⎋ ▸ ☥ ✨ ❤ ⤒ 🌸 🍱 🎐 🎤 🎯 🐱 🐾 👆 💢 📷 🔊 😴 😾 🧧`. Le cœur `❤` U+2764 est distinct du cœur `♥` U+2665.
- Le sélecteur de variante U+FE0F accompagne le caractère précédent. Il est inclus dans la liste et exclu du décompte des 297 caractères autonomes.

| Police | Caractères du jeu couverts | Autres signes à déléguer |
| --- | ---: | --- |
| Dela Gothic One | 273 / 297 | `▶ ◀ ✓ ✕` |
| M PLUS Rounded 1c Regular | 277 / 297 | Aucun |
| M PLUS Rounded 1c Bold | 277 / 297 | Aucun |
| Yuji Syuku | 270 / 297 | `▶ ◀ ✓ ✕ ≈ ≤ ≥` |

Hors de cette liste, Dela couvre l’espace fine insécable U+202F absente de M PLUS et de Yuji. Pour `Ō` et `ō` dans les textes de Yuji, utiliser Dela ou M PLUS. Les quatre fichiers WOFF2 passent de 300 572 à 304 588 octets.

## Poids mesurés

Les valeurs incluent les dix ajouts, les polices révisées et les manifestes. Le décompte porte sur les fichiers, hors métadonnées du Finder. Le seul fichier caché dans `assets/` ajoute 6 148 octets dans les deux versions.

| Ensemble | Avant, octets | Après, octets | Baisse |
| --- | ---: | ---: | ---: |
| `assets/` complet | 45 156 790 | 35 877 315 | **20,55 %** |
| PNG de `assets/`, 834 puis 844 images | 26 799 873 | 17 513 945 | 34,65 % |
| Les 834 PNG d’origine seuls | 26 799 873 | 17 471 210 | 34,81 % |
| `public/assets/` complet | 46 076 910 | 39 385 141 | 14,52 % |
| PNG de `public/assets/` | 19 422 011 | 12 725 414 | 34,48 % |
| Fichiers demandés au démarrage | 12 968 993 | 9 326 706 | **28,08 %** |
| Dont PNG au démarrage | 10 077 277 | 6 430 162 | 36,19 % |

Le [relevé du démarrage](reports/demarrage.json) compare deux contextes Chrome vierges et le même jeu local, avec un essai par version du dossier `public/assets/`. Il additionne une fois chaque chemin sous `/assets/` demandé jusqu’à l’activation de l’écran titre, soit 963 pour la version précédente et 973 pour la nouvelle. Les en-têtes HTTP, la compression de transport, le code et le temps de décodage sont exclus. Les essais ne mesurent ni le débit 4G ni les performances d’un téléphone physique.

## Fidélité des images

Le rendu et le montage des atlas restent en RGBA jusqu’à la dernière étape. L’export utilise une palette de 256 entrées maximum, de profondeur 8 bits, avec transparence par entrée. Quand le dessin contient davantage de teintes, libimagequant propose les couleurs à la qualité 90. L’atelier protège les aplats et minimise les écarts sur fonds sombre et clair sans tramage. La passe sans perte Oxipng est conservée lorsqu’elle réduit la taille.

- Les 834 images d’origine gardent leurs noms et dimensions. Chacune pèse moins lourd. Les 129 JSON d’atlas sont identiques octet par octet.
- Sur 724 560 906 pixels comparés, 99,48 % conservent exactement leurs quatre canaux. 632 images entières sont identiques après décodage. Les 4 masques de terrain et les 40 calques de pelage en font partie.
- La catégorie d’opacité de chaque pixel est conservée. L’alpha est identique sur 731 fichiers, dont les atlas des chats. L’écart maximal sur les autres est de 6 sur 255 pour les pixels semi-transparents.
- La comparaison visuelle des quatre fonds d’arène et des huit illustrations Hissatsu n’a révélé aucune nouvelle bande de couleur. Six Hissatsu sont identiques après décodage. Les écarts maximaux des deux autres atteignent 4 sur 255 pour Taiga et 1 sur 255 pour Kōmori.

Le [rapport complet](reports/optimisation.json) précise les écarts, les poids image par image et la couverture par police.

## Intégration

Les fichiers sont en place dans le projet et synchronisés dans `public/assets/`. Sur une autre copie de l’édition Déplacement et mêlée, fusionner le contenu de `moshi-moshi-gun-polices-png8-couleurs.zip` à la racine du jeu, puis exécuter `npm run sync-art` à cette racine. Le ZIP incrémental inclut le manifeste et les fichiers modifiés ou ajoutés. Le kit complet contient le nécessaire pour reconstruire les dessins.

| Version | Ressources | SHA-256 de `assets/manifest.json` |
| --- | ---: | --- |
| Déplacement et mêlée | 1 390 | `3b490edac0d1cf414a378002b90c8aecded33d0a125a97671158501e9103cb9a` |
| Huit couleurs et PNG-8 | 1 400 | `926e55ebbffe1564a202dad0e0883ff0de2c78cc4105c1ae81316d34fd92d9b2` |

Les commandes de l’atelier s’exécutent depuis `sources/` dans le kit complet. `python3 tools/subset.py` reconstruit les polices. `npm run build` inclut automatiquement l’export PNG-8. `npm run verify` contrôle les contrats. `node tools/color-board.mjs` recrée les deux planches. Le test facultatif `MMG_URL=http://127.0.0.1:5173/ node tools/palette-smoke.mjs` nécessite le jeu lancé en mode développement, Chrome et Playwright.
