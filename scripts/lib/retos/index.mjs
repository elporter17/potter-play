// Registro de los retos nuevos (2026-11-29). Cada archivo de esta carpeta (menos index.mjs y los que empiezan con «_»)
// es un tipo de reto con su generador y su dibujo. Cómo se hace uno: LEEME.md. Los usa scripts/curiosidades-video.mjs
// (un formato por reto, más el «mixto») y scripts/lib/quiz-video.mjs (escena tipo «nuevo»).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const RETOS = {};
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.mjs') && x !== 'index.mjs' && !x.startsWith('_')).sort()) {
  const m = await import(pathToFileURL(path.join(DIR, f)).href);
  if (!m.id || !m.crear || !m.dibujar || !m.formato) throw new Error(`scripts/lib/retos/${f}: le falta id, formato, crear o dibujar`);
  RETOS[m.id] = m;
}
