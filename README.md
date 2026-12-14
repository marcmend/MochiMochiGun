# 🐱 Moshi Moshi Gun

Jeu d'artillerie au tour par tour, **100 % web, uniquement sur mobile en paysage**. Des chats armés de guns s'éjectent d'îles japonaises destructibles, sous l'arbitrage de Moshi, un Scottish Fold capricieux.

- Conception du jeu : [`GAME_DESIGN.md`](GAME_DESIGN.md)
- Brief artistique et UI (pour l'agent artistique) : [`ART_BRIEF.md`](ART_BRIEF.md)

## Lancer le jeu

```bash
npm install
npm run dev          # https://localhost:5173 (et l'adresse réseau pour tester sur ton téléphone)
```

- **Sur téléphone** : ouvre l'adresse « Network » affichée par Vite (même Wi-Fi), en paysage.
- **Sur ordinateur** : un écran bloquant affiche un QR code. Pour développer quand même : ajoute `?desktop=1` à l'URL.

```bash
npm run build        # build de production dans dist/
npm run typecheck
```

## Mode en ligne (un téléphone par joueur, même Wi-Fi)

```bash
npm run dev          # le jeu (port 5173)
npm run server       # serveur de salons WebSocket (0.0.0.0:2567, ou MMG_PORT)
```

- Sur chaque téléphone : `https://<IP de l'ordinateur>:5173/` → オンライン (créer un salon) ou 参加する (code à 4 lettres). Le QR code du salon ouvre directement `?room=ABCD`.
- Le client se connecte à `wss://<même hôte que la page>/ws`, que Vite relaie vers le serveur de salons (`server.proxy` de `vite.config.ts`, port 2567 ou `MMG_PORT`) ; page en HTTP : `ws://<hôte>:2567` en direct. Surcharge : `?ws=ws://hôte:port` ou `VITE_MMG_WS`.
- Hôte autoritaire : le téléphone du créateur du salon simule la partie ; les autres envoient leurs commandes et affichent l'état reçu (~20 Hz, interpolé). Le serveur ne fait que gérer les salons et relayer.
- Plusieurs joueurs peuvent prendre le même chat (la couleur de place les distingue). Un joueur qui part est éliminé ; si l'hôte part, le salon est fermé.
- Test : `node scripts/net-smoke.mjs` (lance son propre serveur sur le port 2598, deux téléphones émulés).

### HTTPS (obligatoire pour la caméra et le micro)

Les navigateurs n'ouvrent la caméra et le micro que sur une page sécurisée : le serveur de dev est donc en **HTTPS avec un certificat auto-signé** (`@vitejs/plugin-basic-ssl`). Sur **chaque téléphone**, à la première visite de `https://<IP>:5173/`, accepte l'avertissement (« Afficher les détails → visiter ce site » sur iPhone, « Paramètres avancés → Continuer » sur Android). `MMG_HTTP=1 npm run dev` repasse en HTTP (sans caméra ni micro sur téléphone).

### Chat vocal et Kawaii Cam

- **Chat vocal** (en ligne) : bouton micro dans le salon et en combat. WebRTC pair-à-pair entre les téléphones du salon (maillage complet, 2 à 4 joueurs ; STUN public `stun.l.google.com` seulement pour trouver un chemin, réseau local visé). Le serveur de salons ne relaie que la signalisation (messages `rtc`). Pastille dorée = le joueur parle.
- **Kawaii Cam** (facultative) : bouton caméra (salon, combat, et en Pass & Play). Au premier appui, écran d'autorisation (écran 21). Détection du visage sur le téléphone par MediaPipe Face Landmarker (modèle et wasm servis par le jeu depuis `public/mediapipe/`, préparés par `scripts/mediapipe-assets.mjs` avant `dev`/`build`), sinon détecteur natif `FaceDetector`, sinon ovale centré. Le visage seul est détouré (ovale du maillage), recadré image par image, filtré (lissage, éclaircissement, contour autocollant, accessoires de `assets/kawaii-cam/` posés sur les repères), sur fond rayonnant.
- Pendant le tour d'un joueur qui a activé sa caméra, sa bulle s'affiche dans le coin gauche chez tout le salon (flux déjà filtré 240 px / 15 i/s envoyé seulement pendant ses temps forts). Éjection ou gros dégâts : la bulle grossit (« jagged » / « burst ») ; sans caméra, la réaction animée du chat la remplace. En Pass & Play, la caméra du téléphone montre le joueur actif.
- Confidentialité : l'image brute de la caméra ne quitte jamais le téléphone, rien n'est enregistré, aucun service tiers.
- Code : `src/kawaii/` (caméra, suivi, filtre, bulle, écran d'autorisation, chef d'orchestre) et `src/net/rtc/RtcMesh.ts`.
- Test : `node scripts/rtc-smoke.mjs [url]` (Chrome avec caméra/micro factices ; si `/tmp/mmg-face/face.y4m` ou `MMG_FAKE_VIDEO` existe, cette vidéo de visage sert de caméra). Captures dans `/tmp/mmg-rtc-shots`.

## Tests automatisés (Chrome sans fenêtre, émulation d'iPhone en paysage)

Le serveur de dev doit tourner sur le port 5199 : `npx vite --port 5199`.

```bash
node scripts/smoke.mjs     # parcours complet titre → menu → sélection → intro → tir ; captures dans /tmp/mmg-shots
node scripts/sim.mjs       # partie entière à 4 joueurs automatiques ; captures dans /tmp/mmg-sim
```

## Ce que contient le prototype (Phase 1)

- Pass & Play (un téléphone qu'on se passe), 2 à 4 joueurs.
- 4 chats : Maine Coon « Taiga », Siamois « Kuro-mimi », Oriental « Kōmori », Bengal « Tora », chacun avec son gun signature, son passif et son Hissatsu.
- 4 guns de panier (Kunai Gun, Lance-Daruma, Canon Tengu, Mochi Blaster) : 2 au hasard proposés à chaque tour.
- Terrain destructible au pixel, PV (100 par vie, recul ×1 → ×3 quand ils baissent, mort « à la Mario » à 0), 3 Omamori, vent, éjections (mer et bords).
- Jugements de Moshi tous les 3 tours de table : Sieste, Neko Punch, Moshi est vexé.
- Intro de Moshi (shōji, présentation des combattants, « 始め! »), cut-in des Hissatsu, écran de victoire avec le sceau 勝.
- Décor 3D Three.js en arrière-plan (placeholder low poly + Moshi sur son nuage), parallaxe avec la caméra.
- Garde-fous mobile : QR code sur ordinateur, overlay « Tourne ton téléphone », PWA (ajout à l'écran d'accueil).

## Structure

```
src/
  main.ts                 démarrage : garde-fous, polices, décor 3D, Phaser
  config/                 données de jeu : chats, guns, Jugements, constantes
  game/                   moteur : Terrain (destructible), Cat (physique), Combat (tirs/explosions), Match (règles), Fx
  scenes/                 Boot, Title, Menu, Setup, Intro, Battle, Hud, Result
  three/Background3D.ts   décor 3D d'arrière-plan
  art/                    placeholders dessinés par le code + chargement des vrais assets
  audio/music.ts          musiques (fichiers optionnels)
  ui/widgets.ts           boutons, panneaux washi, titres bilingues, sceaux
public/assets/            livrables de l'agent artistique (voir ART_BRIEF.md)
scripts/                  tests automatisés et outils
```

`game/Match.ts` et `game/Combat.ts` ne dépendent pas du rendu : c'est la base du futur serveur en ligne (Colyseus).

## Intégrer les assets de l'agent artistique

1. Dépose les livrables dans `public/assets/` en respectant l'arborescence du brief.
2. Liste-les dans `public/assets/manifest.json`.
3. Au démarrage, `src/art/assets.ts` charge chaque fichier reconnu à la place de son placeholder (Moshi, illustrations des chats, guns, projectiles, terrain + masque de collision, logo…). Tout fichier absent garde son placeholder.

Les spritesheets animés des chats (atlas + `meta.json`) demanderont un petit branchement supplémentaire dans `game/Cat.ts` quand ils arriveront.

## Polices japonaises

Google Fonts découpe les polices japonaises en morceaux chargés à la demande, ce que le texte dessiné dans le canvas ne déclenche pas. `scripts/jp-chars.mjs` (lancé automatiquement avant `dev` et `build`) liste tous les caractères japonais du code dans `src/config/jpChars.ts`, que `main.ts` précharge.
