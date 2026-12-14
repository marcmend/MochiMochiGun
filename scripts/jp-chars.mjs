// Extrait tous les caractères japonais/CJK du code source vers src/config/jpChars.ts.
// Google Fonts découpe les polices japonaises en sous-ensembles chargés à la demande :
// le texte dessiné dans le canvas ne déclenche pas ce chargement, il faut donc précharger.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('src');
const chars = new Set();
const walk = (dir) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(f) && !p.endsWith('jpChars.ts')) {
      for (const ch of fs.readFileSync(p, 'utf8')) if (ch.codePointAt(0) >= 0x2000) chars.add(ch);
    }
  }
};
walk(root);
const list = [...chars].sort().join('');
fs.writeFileSync(
  path.join(root, 'config/jpChars.ts'),
  `// Généré par scripts/jp-chars.mjs — ne pas modifier à la main.\nexport const JP_CHARS = ${JSON.stringify(list)};\n`,
);
console.log(`jpChars : ${chars.size} caractères`);
