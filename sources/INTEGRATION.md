# Moshi Moshi Gun · Intégration artistique

Les exports vivent dans `assets/` à la racine du projet. Les outils de dessin et de vérification restent dans `sources/`. Le développeur conserve la main sur le jeu, ses dépendances et la diffusion de `public/`.

## Contrat de la première livraison

- Chaque atlas de chat contient 80 poses, avec des clés de type `idle_01`, `jump-air_02` ou `victory_10`. Le JSON Hash restitue la frame logique en pixels source de 256 × 256 à partir des rectangles rognés. Dans Phaser, régler l’origine à (0.5, 0.875) et l’échelle de base à 0.5. Le miroir horizontal se fait autour de x = 128. Utiliser les points de la frame courante du .meta.json.
- Pour chaque jouet, utiliser son ID sans extension comme clé d’atlas. Le suffixe d’un ultime est `_ultimate`. Placer l’origine au `grip` et le point lumineux au `muzzle`. L’échelle des jouets est indépendante de celle du chat.
- Les effets et projectiles ont une numérotation à partir de 01. Les pages sont indépendantes. Les clés des frames et les cadences se trouvent dans les JSON d’animation.
- Le sol et son masque partagent le repère du monde 2560 × 1080. Les calques de fond se cadrent autour de leur milieu, avec 400 pixels source de débord de chaque côté en 16:9.
- Les maquettes sont des références pour le développeur et ne sont jamais à précharger. Consulter `assets/manifest.json` pour les chemins définitifs.

