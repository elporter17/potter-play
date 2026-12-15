// Elige uno, elimina uno: cuatro opciones de una categoría (comida, superpoderes, apps, futbolistas…) en una
// cuadrícula de 2 × 2 con su emoji grande. El espectador comenta cuál se queda y cuál elimina: no hay respuesta correcta.
// El banco está en data/retos/eligeuno.json: { id, cat, items: [[emoji, nombre] × 4] }.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../node-env.mjs';

export const id = 'eligeuno';
export const mezclable = false;
export const conRespuesta = false;
export const formato = {
  titulo: 'Elige uno, elimina uno',
  corto: 'ELIGE UNO',
  tema: 'prefieres',
  // Sin respuesta no hay modo difícil: intro 2.6 + 8 × 6.3 + cierre 3.2 ≈ 56.2 s
  n: 8,
  lineas: [{ texto: 'ELIGE UNO', size: 140, color: 'acento' }, { texto: 'ELIMINA UNO', size: 120 }, { texto: '¿Con cuál te quedas? 🤔', size: 58, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['✅', '❌', '🍕', '⚽', '🦸'],
  descripcion: '✅❌ Elige uno, elimina uno: comida catracha, superpoderes, apps, futbolistas y más. ¿Con cuál te quedas y cuál eliminas de cada uno? 🤔',
  tags: ['eligeuno', 'queprefieres', 'retos', 'tuopinion'],
  cta: '¿Cuál eliminas? 🤔'
};

// Los grupos de Honduras (catracho, -hn) en pausa desde 2026-12-05; con HONDURAS=1 vuelven
const HN = (x) => /catrach|honduras|-hn|^equipos-hn|^lugares-hn|^ciudades-hn|^ferias-hn|baleada/i.test(`${x.id} ${x.cat}`);
const BANCO = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'retos', 'eligeuno.json'), 'utf8')).filter((x) => process.env.HONDURAS === '1' || !HN(x));
const PIENSA = 4.5, DUR = 6.3;

// El nivel no aplica (no hay respuesta): cualquier grupo sin usar; que no salgan dos seguidos de la misma categoría
let ultimaCat = null;
export function crear(nivel, usados, h) {
  let c = BANCO.filter((x) => !usados.has(x.id));
  if (!c.length) c = BANCO;
  const sinRepetir = c.filter((x) => x.cat !== ultimaCat), g = h.azar(sinRepetir.length ? sinRepetir : c);
  ultimaCat = g.cat;
  const items = h.mezclar(g.items);
  return {
    id: g.id, piensa: PIENSA, dur: DUR,
    pregunta: g.cat, opciones: items.map((x) => x[1]), respuesta: null, sello: '¿CUÁL ELIMINAS?',
    voz: `${g.cat}. ${items.slice(0, 3).map((x) => x[1]).join(', ')} o ${items[3][1]}.`,
    datos: { cat: g.cat, items }
  };
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, fit, bloque, back, ease, emoji, escala, alfa, panel } = A, d = e.datos;
  // Categoría y la instrucción
  alfa(ctx, ease(lt / 0.3));
  bloque(ctx, fit(ctx, d.cat.toUpperCase(), W - 160, 90, { from: 84, to: 50, peso: 400, fam: BLACK, lh: 1.05 }), W / 2, 385, 90, e.tema.acento);
  ctx.font = font(700, 48); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Elige 1 ✅  ·  Elimina 1 ❌', W / 2, 520);
  alfa(ctx, 1);
  // Cuadrícula de 2 × 2 entre y = 570 y y = 1265
  const sep = 24, cw = (W - 140 - sep) / 2, ch = (1265 - 570 - sep) / 2;
  d.items.forEach(([ic, nombre], i) => {
    const x = 70 + (i % 2) * (cw + sep), y = 570 + Math.floor(i / 2) * (ch + sep), s = back((lt - 0.25 - i * 0.15) / 0.35);
    if (s <= 0.01) return;
    escala(ctx, s, x + cw / 2, y + ch / 2, () => {
      caja(ctx, x, y, cw, ch, 36, panel(e), 'rgba(255,255,255,0.25)', 4);
      // Letra de la opción en un círculo (para comentar «me quedo con la B y elimino la D»)
      ctx.beginPath(); ctx.arc(x + 48, y + 48, 32, 0, Math.PI * 2); ctx.fillStyle = e.tema.acento; ctx.fill();
      ctx.font = font(400, 40, BLACK); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ABCD'[i], x + 48, y + 51);
      // El emoji late un poco mientras corre el reloj
      // Con un nombre de dos líneas el emoji sube y se achica un poco para no tocarlo
      const f = fit(ctx, nombre, cw - 40, 112, { from: 54, to: 40, peso: 700, lh: 1.1 }), dos = f.lines.length > 1;
      const pulso = lt < e.piensa ? 1 + 0.04 * Math.sin(lt * 5 + i * 1.6) : 1, ey = y + ch * (dos ? 0.32 : 0.4);
      escala(ctx, pulso, x + cw / 2, ey, () => emoji(ctx, ic, x + cw / 2, ey, dos ? 116 : 140));
      bloque(ctx, f, x + cw / 2, y + ch - (dos ? 132 : 128), 112);
    });
  });
  alfa(ctx, 1);
}
