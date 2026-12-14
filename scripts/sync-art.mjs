// Synchronise les livrables de l'agent artistique (assets/, à la racine) vers public/assets/
// et régénère public/assets/manifest.json à partir de tout ce qui est servi.
// À relancer à chaque nouvelle livraison : `npm run sync-art`.
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve('assets');
const DST = path.resolve('public/assets');
/** Non servis au jeu : maquettes de référence et fichiers de travail. */
const SKIP = [/^mockups\//, /^sources\//, /\.(psd|aseprite|blend|kra|xcf)$/i, /(^|\/)\./];

const walk = (dir, base = dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).flatMap((f) => {
        const p = path.join(dir, f);
        return fs.statSync(p).isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join('/')];
      })
    : [];

let copied = 0;
for (const rel of walk(SRC)) {
  if (SKIP.some((re) => re.test(rel)) || rel === 'manifest.json') continue;
  const from = path.join(SRC, rel);
  const to = path.join(DST, rel);
  const a = fs.statSync(from);
  if (fs.existsSync(to)) {
    const b = fs.statSync(to);
    if (b.size === a.size && b.mtimeMs >= a.mtimeMs) continue;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  copied++;
}

const typeOf = (p) => {
  if (/\.png$/.test(p)) return fs.existsSync(path.join(DST, p.replace(/\.png$/, '.json'))) ? 'atlas' : 'image';
  if (/\.json$/.test(p)) return 'json';
  if (/\.glb$/.test(p)) return 'model';
  if (/\.(mp3|ogg|wav)$/.test(p)) return 'audio';
  if (/\.(woff2|css|txt)$/.test(p)) return 'font';
  return 'other';
};
const assets = walk(DST)
  .filter((p) => p !== 'manifest.json')
  .sort()
  .map((p) => ({ path: p, type: typeOf(p) }));
fs.writeFileSync(path.join(DST, 'manifest.json'), JSON.stringify({ version: '1.0', generated: new Date().toISOString(), assets }, null, 1) + '\n');
console.log(`sync-art : ${copied} fichier(s) copié(s), ${assets.length} dans le manifeste`);
