# 🐱 MOSHI MOSHI GUN — Document de conception (v1.0)

> *« L'arène appartient à Moshi. Vous n'êtes que ses jouets. »*

Jeu d'artillerie au tour par tour, 2D avec décors 3D en fond, **100 % web, pensé uniquement pour mobile** (Android & iOS via le navigateur). Des chats armés s'affrontent sur des îles japonaises destructibles, sous l'arbitrage capricieux de **Moshi**, un gros Scottish Fold. Les réactions des joueurs s'affichent en direct, filtrées façon kawaii.

---

## 1. Plateforme & accès

- **Pur web** : on va sur le domaine, on joue. Aucun téléchargement, aucun store.
- **Mobile uniquement** : sur ordinateur, écran bloquant avec QR code « Ce jeu se joue sur téléphone, nyaa~ ».
- **Paysage obligatoire** : en portrait, overlay « Tourne ton téléphone » (Moshi fait une roulade).
- **PWA** : « Ajouter à l'écran d'accueil » → icône + plein écran (contourne l'absence de plein écran dans Safari iOS).
- **Invitation par lien** : `<domaine>/r/NEKO42` ouvre directement le salon.
- **Écran titre « Touche pour commencer »** : débloque l'audio (contrainte navigateur).
- **Vibrations** sur Android uniquement ; sur iOS, compensées par tremblements d'écran et effets visuels.
- **Objectif de poids initial : < 5 Mo** (démarrage rapide en 4G).

---

## 2. Condition de victoire : Ring-Out + Omamori

- Chaque chat a des **PV (100 par vie)** qui baissent quand il est touché (les armes font ~6 à 32 dégâts).
- Moins il reste de PV, **plus le chat est projeté loin** par les explosions (recul ×1 à PV pleins → ×3 à 0 PV).
- **PV à 0 = K.O.** : mort « à la Mario » — le chat se fige, fait un petit saut, puis retombe à travers tout le décor jusqu'en bas de l'écran.
- K.O. ou sortie de l'arène (mer, vide, hors écran) = **perte d'un Omamori 🧧** (une vie). Réapparition en parachute avec les PV pleins.
- **3 Omamori par joueur.** Le dernier qui en possède encore gagne.
- Le **poids** de la race module le recul (lourd = résiste, léger = vole loin).

---

## 3. Déroulé d'un tour (~30 s)

1. **Déplacement** limité par la jauge de **Ki** (marcher, sauter, grimper).
2. **Visée lance-pierre** au pouce (angle + puissance). Seul le début de la trajectoire est affiché.
3. **Choix de l'arme** : signature (illimitée), arme du panier, ou Hissatsu si la jauge Sakura est pleine.
4. **Tir** : caméra qui suit, ralenti anime juste avant l'impact.
5. **Vent** 🎐 changeant à chaque tour, affiché par un *koinobori*.

Minuteur de tour : 30 s (configurable).

---

## 4. Les Neko Senshi — 8 races jouables

Moshi (Scottish Fold) **n'est pas jouable** : c'est la mascotte, le boss et l'arbitre (voir section 6). Aucun combattant ne partage sa race.

**Règle d'or : tous les chats se battent avec des GUNS.** Chaque race a son flingue signature, son Hissatsu est une version surpuissante de ce gun, et toutes les armes du panier sont aussi des guns. C'est *Moshi Moshi* **GUN**.

| Chat | Poids | Gun signature | Passif | Hissatsu (gun ultime) |
|---|---|---|---|---|
| **Maine Coon** « Taiga » | Lourd | **Bazooka Pelote** — tire une pelote de laine explosive, gros recul | Très dur à éjecter, lent | **Gatling Avalanche** : mitrailleuse rotative qui crache un déluge de pelotes |
| **British Shorthair** « Kuma » | Lourd | **Lance-grenades Croquettes** — tir en cloche, rebondit une fois | Encaisse, petits sauts | **Canon Sumo** : se charge lui-même dans un canon géant et s'écrase sur la cible |
| **Persan** « Hime » | Moyen | **Pistolets jumeaux à paillettes** — deux balles dorées | Saute son déplacement mais tire 2 fois | **Revolver Impérial** : six balles royales qui repoussent tous les adversaires |
| **Ragdoll** « Fuwa » | Moyen | **Fusil à pompe Plumeau** — décharge de plumes en éventail, courte portée | Devient mou quand touché : recul réduit | **Harpon-Câlin** : fusil-harpon qui agrippe et attire la cible |
| **Siamois** « Kuro-mimi » | Léger | **Sniper Laser** — balle ultra-précise, peu sensible au vent | Voit la trajectoire plus loin, tirs uniques | **Railgun Miaou** : rayon qui traverse tout le décor |
| **Bengal** « Tora » | Léger | **SMG Griffes** — rafale de 3 balles-griffes | Double saut, saute très haut | **Akimbo Sauvage** : bondit et vide deux SMG à bout portant |
| **Oriental** « Kōmori » | Léger | **Canon Sonique** — onde de choc en anneau, peu de dégâts mais gros recul | Oreilles géantes : plane lentement quand il saute ou tombe (peut se rattraper au bord) | **Méga-Nyaa Boom** : cri amplifié en cône qui repousse tout le monde devant lui |
| **Sphynx** « Pharaon » | Très léger | **Blaster Ankh** — orbe d'énergie maudite | Très rapide, fragile quand ses PV baissent | **Canon des Momies** : tir qui inverse le vent et les contrôles adverses 1 tour |

**Personnalisation** : couleur/motif du pelage (roux, tigré, tuxedo, calico…) + accessoires japonais (hachimaki, yukata, masque kitsune, clochette). Doublons de race autorisés.

**Jauge Sakura 🌸** : se remplit en touchant *et* en étant touché → Hissatsu (cut-in anime plein écran).

---

## 5. Armes du panier

Deux guns aléatoires par tour, livrés dans des **caisses bento** :

- **Kunai Gun** — tire un kunai qui rebondit 3 fois sur le décor
- **Lance-Daruma** — tire une poupée Daruma qui roule au sol puis explose
- **Canon Tengu** — souffle d'air sans dégât qui pousse tout le monde dans le sens du vent (le gun d'éjection)
- **Mochi Blaster** — balle de mochi collante qui immobilise la cible au tour suivant
- **Shotgun Shuriken** — 5 shurikens en éventail
- **Tanuki Launcher** — tire un faux chat explosif qui sert de leurre
- **Grappin Gun** — pistolet-grappin pour se déplacer en urgence

---

## 6. Moshi, l'arbitre suprême

**Moshi est un Scottish Fold** aux oreilles pliées : la mascotte du jeu, le big boss, et l'organisateur du **Tournoi de Moshi**. Il n'est jamais jouable.

### Ouverture de chaque combat
1. Rideau de papier shōji qui s'ouvre, Moshi apparaît en gros plan sur son coussin-trône.
2. **Présentation des combattants** : Moshi annonce chaque chat un par un (cut-in portrait + nom en kanji + pseudo du joueur), façon tournoi d'arts martiaux.
3. Annonce de l'arène et du premier joueur.
4. Moshi lève la patte : **「始め!」(« Hajime ! ») — FIGHT !** Gong, le combat commence.

### Pendant le combat
Moshi trône en 3D sur un nuage en arrière-plan et réagit à la partie. Tous les 3 tours : **Jugement de Moshi** (*Moshi no Sabaki*), gong + rouleau qui se déroule.

- 😴 **Sieste** — vent nul, musique lo-fi
- 🐾 **Neko Punch** — l'île penche, tout le monde glisse vers un bord
- 🍣 **Moshi a faim** — un sushi apparaît, le premier qui le touche remplit sa Sakura
- 😾 **Moshi est vexé** — le leader perd 25 PV (jamais mortel)
- 🙀 **Les oreilles se déplient !** (rare) — gravité réduite, tirs doublés pendant 1 tour
- 🫳 **Patte sur la map** — une zone du terrain est bloquée

**Vote de Moshi** : les joueurs éliminés votent pour le prochain Jugement.

---

## 7. Kawaii Cams — vos têtes au moment du drame

### Principe
La caméra frontale et le micro tournent **en local**, en basse résolution, avec un **buffer circulaire des 2 dernières secondes**. Lors d'un moment fort, ces 2 secondes sont filtrées et affichées dans une bulle manga chez tous les joueurs.

### Déclencheurs
- 💥 **Éjection** — tête de la victime + tête du tireur
- 😱 **Cri** — pic de volume au micro pendant un tir
- 🎯 **Tir spectaculaire** — gros recul, Hissatsu, éjection frôlée
- Limite : **1 Kawaii Cam tous les 2 tours max**

### Filtre (on reconnaît la personne, on ne voit rien de chez elle)
1. **Fond supprimé** — seule la silhouette du visage, façon sticker avec contour blanc épais
2. **Stylisation anime** (shader) — aplats de couleurs + contour, expressions lisibles, détails gommés
3. **Accessoires qui suivent le visage** — oreilles de chat (couleur de son chat), moustaches, nez rose, joues roses qui rougissent si on crie, yeux géants shōjo ; aléatoirement oreilles de lapin, couronne de fleurs, larmes, gouttes de sueur
4. **Effets manga** — lignes de vitesse, onomatopées 「ギャー!!」, sceau de Moshi
5. **Son** — voix déformée façon chipmunk, **désactivable** (par défaut : activé)

### Best-of de fin de partie 🏆
Moshi présente les 3 meilleures réactions (« Le Cri d'Or », « La Tête du Perdant »…), **téléchargeables en GIF**.

### Vie privée (non négociable)
- **Opt-in** : sans caméra, c'est le chat du joueur qui réagit à sa place.
- **Traitement 100 % sur l'appareil** ; seule l'animation déjà filtrée est envoyée aux joueurs du salon, jamais l'image brute.
- **Aucun stockage serveur.** Tout disparaît en fin de partie (sauf GIF téléchargés par le joueur).
- **Bouton Kawaii Cam** toujours visible pour couper en un toucher.

### Pass & Play
La caméra filme celui qui tient le téléphone (le tireur). Les réactions de tous ne sont possibles qu'en ligne (un téléphone par joueur).

---

## 8. Arènes

Premier plan 2D destructible au pixel ; arrière-plan 3D en parallaxe.

1. **Shrine Torii** — sanctuaire sur falaise, pétales de cerisier
2. **Néo-Shibuya** — toits et enseignes néon
3. **Onsen Volcanique** — bassins qui rendent des PV, pluie de pierres
4. **Le Salon de Moshi** — arène finale, coussins et cartons géants

---

## 9. Modes de jeu

- **Pass & Play** — un téléphone, 2–4 joueurs
- **En ligne** — 2–6 joueurs, salon par lien/code, tour par tour temps réel, reconnexion automatique
- **Équipes** — 2v2 / 3v3
- *(plus tard)* **Asynchrone** — notifications push PWA, avec les limites d'iOS

---

## 10. Direction artistique & UI

- **Style** : anime cel-shading, contours épais, couleurs vives, chats chibi
- **UI** : bilingue japonais/français (戦闘開始 « Le combat commence ! »), papier washi, sceaux hanko rouges pour valider, rouleaux makimono pour les menus, typographie pinceau
- **Mascotte** : Moshi (Scottish Fold) sur l'écran titre, les menus et l'icône du jeu
- **Victoire** : Moshi tamponne un sceau 勝 géant sur le portrait du gagnant
- **Son** : shamisen et taiko mêlés à des beats électroniques

---

## 11. Stack technique

| Rôle | Choix |
|---|---|
| Langage | TypeScript |
| Moteur 2D | **Phaser 3** (terrain destructible bitmap, physique, animations) |
| Décors 3D | **Three.js** sur un canvas derrière le jeu |
| Suivi du visage & découpe | **MediaPipe** Face Landmarker + segmentation (WASM/WebGL, dans le navigateur) |
| Filtre anime | Shader WebGL |
| Détection de cri | Web Audio API |
| Multijoueur | **Colyseus** (Node.js, serveur autoritaire) |
| Build | Vite, PWA |
| Hébergement | Statique (Vercel/Cloudflare) pour le client + petit serveur Node pour Colyseus |

---

## 12. Feuille de route

**Étape 1 — Prototype jouable (Pass & Play)**
1 arène (Shrine Torii), 4 chats (Maine Coon, Siamois, Oriental, Bengal), 4 armes du panier, PV, Omamori, vent, 3 Jugements de Moshi, garde-fous mobile (paysage, QR desktop, écran titre).

**Étape 2 — Kawaii Cams en local**
Filtre, buffer 2 s, déclenchement par cri et éjection, best-of GIF.

**Étape 3 — En ligne**
Salons par lien, Colyseus, Kawaii Cams partagées, reconnexion.

**Étape 4 — Contenu**
4 chats restants, arènes 2 à 4, toutes les armes et Jugements, équipes, personnalisation.

---

## 13. Points encore ouverts

- **Nom de domaine** (ex. `moshimoshigun.com` / `.gg`)
- **Assets graphiques** : génération IA, artiste, ou placeholders stylisés pour le prototype
