// Kawaii Cam : prépare les fichiers de MediaPipe Face Landmarker servis par le jeu lui-même
// (public/mediapipe/), pour ne dépendre d'aucun CDN quand les joueurs jouent :
// - wasm/ : copié depuis node_modules/@mediapipe/tasks-vision/wasm (à chaque lancement s'il a changé) ;
// - face_landmarker.task : le modèle (3,7 Mo), téléchargé UNE fois depuis le dépôt public de modèles
//   MediaPipe s'il manque (aucune donnée envoyée, simple téléchargement de fichier).
// Lancé automatiquement avant `npm run dev` et `npm run build`. Sans réseau : avertit sans bloquer
// (la Kawaii Cam se rabat alors sur le détecteur de visage natif ou un recadrage centré).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(root, 'node_modules/@mediapipe/tasks-vision/wasm');
const DST = path.join(root, 'public/mediapipe');
const MODEL = path.join(DST, 'face_landmarker.task');
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

fs.mkdirSync(path.join(DST, 'wasm'), { recursive: true });
let copied = 0;
if (fs.existsSync(SRC)) {
  for (const f of fs.readdirSync(SRC)) {
    const from = path.join(SRC, f);
    const to = path.join(DST, 'wasm', f);
    const a = fs.statSync(from);
    if (fs.existsSync(to) && fs.statSync(to).size === a.size) continue;
    fs.copyFileSync(from, to);
    copied++;
  }
} else {
  console.warn('mediapipe : @mediapipe/tasks-vision absent (npm install) — Kawaii Cam en mode de repli');
}

if (!fs.existsSync(MODEL) || fs.statSync(MODEL).size < 1_000_000) {
  try {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fs.writeFileSync(MODEL, Buffer.from(await res.arrayBuffer()));
    console.log('mediapipe : modèle face_landmarker.task téléchargé');
  } catch (e) {
    console.warn(`mediapipe : modèle non téléchargé (${e.message}) — Kawaii Cam en mode de repli`);
  }
}
console.log(`mediapipe : ${copied} fichier(s) wasm copié(s) dans public/mediapipe/`);
