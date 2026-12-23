// Acertijos de lógica: ecuaciones con dibujos (🍎 + 🍎 = 10…), edades, balanzas, relojes, trenes y preguntas trampa.
// El banco está en data/retos/acertijos.json: { id, nivel 0-4, eq?: [líneas de la ecuación], p: pregunta, ok, malas: [2], explica }.
// Cada uno se lee en 3-4 s, así que la cuenta atrás es más larga que en los otros retos (y el video tiene 6 rondas).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../node-env.mjs';
import { elegirNivel, familiaDe } from '../memoria.mjs';

export const id = 'acertijos';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Acertijos de lógica',
  corto: 'ACERTIJO',
  tema: 'inventos',
  // Modo difícil: 5 + 6 × (piensa × 0.8 + 0.8) + respuestas 5.5 + cierre 4.2 ≈ 58.5 s
  n: 6,
  lineas: [{ texto: '6 ACERTIJOS', size: 130, color: 'acento' }, { texto: 'DE LÓGICA', size: 110 }, { texto: 'Todos tienen trampa 👀', size: 58, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🧠', '🍎', '⚖️', '⏰', '🚆'],
  descripcion: '🧠 6 acertijos de lógica, de difícil a GOD 💀: ecuaciones con dibujos, edades, balanzas y relojes. Todos tienen trampa. ¿Cuántos sacas?',
  tags: ['acertijos', 'retos', 'logica', 'retomental', 'adivinanzas'],
  cta: '¿Cuántas sacaste? 👀'
};

const BANCO = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'retos', 'acertijos.json'), 'utf8'));
// Segundos de cuenta atrás por nivel (antes del × 0.8 del modo difícil)
const PIENSA = [7.5, 8, 8, 8.5, 9];

// La familia (campo opcional; si no, el id) es la misma que la del gemelo en debates, matemáticas y retos del quiz
const CON_FAMILIA = BANCO.map((x) => ({ ...x, familia: familiaDe(x) }));

export function crear(nivel, usados, h) {
  const a = elegirNivel(CON_FAMILIA, usados, nivel), opciones = h.mezclar([a.ok, ...a.malas]);
  return {
    id: a.id, familia: a.familia, piensa: PIENSA[Math.min(4, a.nivel)],
    pregunta: a.p, opciones, respuesta: opciones.indexOf(a.ok),
    resp: a.explica ? `${a.ok} (${a.explica})` : a.ok,
    datos: { eq: a.eq || null, p: a.p }
  };
}

export function dibujar(ctx, e, lt, A) {
  const { W, caja, fit, bloque, back, ease, escala, alfa, panel } = A, d = e.datos;
  const x0 = 70, y0 = 390, w = W - 140, h = 460;
  // Panel de la pregunta que entra con un rebote
  const s = back(lt / 0.35);
  escala(ctx, Math.max(0.01, s), W / 2, y0 + h / 2, () => {
    caja(ctx, x0, y0, w, h, 44, panel(e), 'rgba(255,255,255,0.22)', 4);
    if (d.eq) {
      // Ecuación con dibujos: cada línea aparece después de la anterior; la pregunta al final en el color del tema
      const filas = [...d.eq, d.p], lh = Math.min(118, (h - 40) / filas.length), top = y0 + (h - lh * filas.length) / 2;
      filas.forEach((t, i) => {
        alfa(ctx, ease((lt - 0.15 - i * 0.18) / 0.3));
        const f = fit(ctx, t, w - 80, lh, { from: 86, to: 44, peso: 700, lh: 1.05 });
        bloque(ctx, f, W / 2, top + i * lh, lh, i === filas.length - 1 ? e.tema.acento : '#fff');
      });
      alfa(ctx, 1);
    } else {
      alfa(ctx, ease((lt - 0.1) / 0.3));
      bloque(ctx, fit(ctx, d.p, w - 90, h - 60, { from: 72, to: 44, peso: 700, lh: 1.18 }), W / 2, y0 + 30, h - 60);
      alfa(ctx, 1);
    }
  });
  A.botones(ctx, e, lt, 880, { alto: 110, sep: 130 });
}
