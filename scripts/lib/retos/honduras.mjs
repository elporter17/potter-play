// Reto catracho: preguntas de Honduras de varios tipos (cabeceras departamentales, ¿de qué departamento es este lugar o
// fiesta?, palabras catrachas, datos del país y verdadero o falso). Solo datos comprobados; la trampa suele ser un
// departamento o una ciudad vecina.
// El banco está en data/retos/honduras.json: { id, nivel 0-4, tipo, icono, p, ok, malas: [1 o 2], explica? }.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../node-env.mjs';
import { elegirNivel } from '../memoria.mjs';

export const id = 'honduras';
export const mezclable = false; // en pausa desde 2026-12-05 (el público se aburrió de lo de Honduras)
export const conRespuesta = true;
export const formato = {
  titulo: 'Reto catracho',
  corto: 'HONDURAS',
  tema: 'geografia',
  // Modo difícil: 5 + 8 × (4.5 + 0.8) + respuestas 6.4 + cierre 4.2 ≈ 58 s
  n: 8,
  lineas: [{ texto: 'RETO', size: 130, color: 'acento' }, { texto: 'CATRACHO', size: 130 }, { texto: '¿Qué tanto sabes de Honduras?', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🇭🇳', '🗿', '🌯', '🏝️', '🦜'],
  descripcion: '🇭🇳 Reto catracho: departamentos, palabras catrachas, datos de Honduras y verdadero o falso. ¿Cuántas sacas, maje?',
  tags: ['honduras', 'catracho', 'hondureños', 'trivia', 'retos'],
  cta: '¿Cuántas sacaste? 👀'
};

const BANCO = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'retos', 'honduras.json'), 'utf8'));
const TIPO = {
  capital: '🏛️ CABECERA DEPARTAMENTAL',
  depto: '📍 ¿DE QUÉ DEPARTAMENTO?',
  palabra: '🗣️ PALABRA CATRACHA',
  dato: '🇭🇳 DATO CATRACHO',
  vf: '¿VERDADERO O FALSO?'
};
const PIENSA = 5.5;

// Del nivel pedido (o el más cercano) sin usar, y si se puede de otro tipo que la anterior (para que el video varíe)
let ultimoTipo = null;
export function crear(nivel, usados, h) {
  let q;
  for (let d = 0; d <= 4 && !q; d++) {
    const c = BANCO.filter((x) => Math.abs(x.nivel - nivel) === d && !usados.has(x.id)), otro = c.filter((x) => x.tipo !== ultimoTipo);
    if (c.length) q = h.azar(otro.length ? otro : c);
  }
  q ||= elegirNivel(BANCO, usados, nivel); // banco agotado: lo que hace más tiempo que no sale
  ultimoTipo = q.tipo;
  // Verdadero o falso siempre en ese orden; las demás, mezcladas
  const opciones = q.tipo === 'vf' ? ['Verdadero', 'Falso'] : h.mezclar([q.ok, ...q.malas]);
  return {
    id: q.id, piensa: PIENSA,
    pregunta: q.p, opciones, respuesta: opciones.indexOf(q.ok),
    resp: q.explica ? `${q.ok} (${q.explica})` : q.ok,
    datos: { tipo: q.tipo, icono: q.icono, p: q.p }
  };
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, caja, fit, bloque, back, ease, emoji, escala, alfa, panel } = A, d = e.datos, vf = d.tipo === 'vf';
  // Tipo de pregunta en una etiqueta del color del tema
  alfa(ctx, ease(lt / 0.3));
  const et = TIPO[d.tipo] || TIPO.dato;
  ctx.font = font(700, 44); ctx.fillStyle = e.tema.acento; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(et, W / 2, 415);
  alfa(ctx, 1);
  // Panel con el emoji y la pregunta
  const y0 = 455, h = vf ? 445 : 400, s = back((lt - 0.05) / 0.35);
  escala(ctx, Math.max(0.01, s), W / 2, y0 + h / 2, () => {
    caja(ctx, 70, y0, W - 140, h, 44, panel(e), 'rgba(255,255,255,0.22)', 4);
    const pulso = lt < e.piensa ? 1 + 0.05 * Math.sin(lt * 4) : 1;
    escala(ctx, pulso, W / 2, y0 + 85, () => emoji(ctx, d.icono, W / 2, y0 + 85, 100));
    bloque(ctx, fit(ctx, d.p, W - 230, h - 175, { from: 68, to: 44, peso: 700, lh: 1.16 }), W / 2, y0 + 150, h - 175);
  });
  // Verdadero o falso: dos botones más altos; las demás, tres
  if (vf) A.botones(ctx, e, lt, 940, { alto: 130, sep: 165 });
  else A.botones(ctx, e, lt, 880, { alto: 110, sep: 130 });
}
