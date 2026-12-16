// Simón dice (2026-12-14): cuatro botones de colores (cada uno con su figura y su nota) se encienden en una secuencia.
// Pregunta (2026-12-16, dueño: «no hay diferencias claras»): antes eran tres secuencias de bolitas casi iguales, imposibles
// de comparar en 3 s. Ahora es una prueba de memoria de verdad con una respuesta clara: «¿de qué color fue la quinta
// luz?» o «¿cuántas veces se encendió el azul?», con tres opciones bien distintas. Cada nivel, más luces y más rápidas.
export const id = 'simon';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Simón dice',
  corto: 'SIMÓN DICE',
  tema: 'emojis',
  n: 5,
  lineas: [{ texto: 'SIMÓN', size: 160, color: 'acento' }, { texto: 'DICE', size: 150 }, { texto: 'Memoriza las luces 🔴🟢🔵🟡', size: 54, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🔴', '🟢', '🔵', '🟡', '🧠'],
  descripcion: '🔴🟢🔵🟡 Simón dice: memoriza el orden de las luces. Después te pregunto de qué color fue una de ellas o cuántas veces se encendió un color. Cada nivel más larga y más rápida.',
  tags: ['retos', 'memoria', 'simondice', 'juegosmentales', 'agilidadmental']
};

// Botones: color apagado y encendido, figura, emoji de la opción y nota MIDI
const PADS = [
  { base: '#8f1d24', luz: '#ff4d57', forma: 'circulo', emo: '🔴', nombre: 'Rojo', nota: 64 },
  { base: '#17703c', luz: '#3cf08a', forma: 'triangulo', emo: '🟢', nombre: 'Verde', nota: 67 },
  { base: '#1d3f8f', luz: '#4d9bff', forma: 'estrella', emo: '🔵', nombre: 'Azul', nota: 72 },
  { base: '#8a6d0b', luz: '#ffe14d', forma: 'corazon', emo: '🟡', nombre: 'Amarillo', nota: 76 }
];
// Dificultad (2026-12-15): de 6 a 10 luces y más rápidas (con 4 era fácil para un adulto)
const NIVELES = [{ largo: 6, on: 0.36, gap: 0.1 }, { largo: 7, on: 0.32, gap: 0.09 }, { largo: 8, on: 0.28, gap: 0.08 }, { largo: 9, on: 0.25, gap: 0.07 }, { largo: 10, on: 0.22, gap: 0.06 }];
const INICIO = 0.7, PIENSA = 4;
const ORDINAL = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'];

export function crear(nivel, usados, h) {
  const L = NIVELES[Math.min(4, nivel)], seq = [];
  // Sin el mismo color tres veces seguidas
  while (seq.length < L.largo) { const c = h.entre(0, 3); if (seq.length >= 2 && seq.at(-1) === c && seq.at(-2) === c) continue; seq.push(c); }
  const texto = (s) => s.map((c) => PADS[c].emo).join(' ');
  // Dos preguntas con una sola respuesta clara: el color de una luz (nunca la primera ni la última, que se recuerdan
  // solas) o cuántas veces se encendió un color que salió al menos dos veces
  const veces = [0, 1, 2, 3].map((c) => seq.filter((x) => x === c).length), repetidos = [0, 1, 2, 3].filter((c) => veces[c] >= 2);
  let pregunta, opciones, respuesta, dato;
  if (repetidos.length && Math.random() < 0.4) {
    const c = h.azar(repetidos), n = veces[c], otras = h.mezclar([-1, 1, 2].filter((d) => n + d > 0)).slice(0, 2);
    const ops = h.mezclar([n, ...otras.map((d) => n + d)]);
    pregunta = `¿Cuántas veces se encendió el ${PADS[c].emo}?`; opciones = ops.map(String); respuesta = ops.indexOf(n); dato = `${PADS[c].nombre}: ${n} veces`;
  } else {
    const i = h.entre(2, seq.length - 2), c = seq[i], ops = h.mezclar([c, ...h.mezclar([0, 1, 2, 3].filter((x) => x !== c)).slice(0, 2)]);
    pregunta = `¿De qué color fue la ${ORDINAL[i]} luz?`; opciones = ops.map((k) => `${PADS[k].emo} ${PADS[k].nombre}`); respuesta = ops.indexOf(c); dato = `${ORDINAL[i]}: ${PADS[c].nombre}`;
  }
  const luces = seq.map((c, i) => ({ c, t: +(INICIO + i * (L.on + L.gap)).toFixed(3), d: L.on }));
  const fin = luces.at(-1).t + L.on, relojDesde = +(fin + 0.25).toFixed(2), piensa = +(relojDesde + PIENSA).toFixed(2);
  const sonidos = [[0, 'whoosh'], ...luces.map((l) => [l.t, 'nota', PADS[l.c].nota, l.d * 0.95]), [relojDesde, 'pop'], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick'], [piensa, 'pop']];
  return {
    piensa, relojDesde, pregunta, opciones, respuesta,
    resp: `${dato} · ${texto(seq)}`, datos: { luces, fin }, sonidos
  };
}

const lugar = (i) => [W2 + (i % 2 ? 1 : -1) * 205, 615 + Math.floor(i / 2) * 250];
const W2 = 540, PW = 390, PH = 230;

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, back, ease, clamp } = A, d = e.datos, termino = lt >= d.fin;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (!termino) A.entrar(ctx, lt / 0.3, () => { ctx.font = font(400, 60, BLACK); ctx.fillStyle = '#fff'; ctx.fillText('👀 Mira el orden', W / 2, 410); }, { dy: -30 });
  else { const s = back((lt - d.fin) / 0.35); if (s > 0.01) A.escala(ctx, s, W / 2, 410, () => { let t = 62; do { ctx.font = font(400, t, BLACK); } while (ctx.measureText(e.pregunta).width > 960 && (t -= 2) > 36); ctx.fillStyle = e.tema.acento; ctx.fillText(e.pregunta, W / 2, 410); }); }
  // Qué botón está encendido ahora (y cuánto: sube rápido y baja suave)
  const on = d.luces.find((l) => lt >= l.t && lt < l.t + l.d + 0.12);
  const brillo = on ? (lt < on.t + 0.05 ? (lt - on.t) / 0.05 : 1 - clamp((lt - on.t - on.d) / 0.12)) : 0;
  // Al terminar, los botones se achican y suben para dejar sitio a las opciones
  const sube = A.suave((lt - d.fin) / 0.45), k = 1 - 0.42 * sube, dy = -100 * sube;
  PADS.forEach((p, i) => {
    const [cx0, cy0] = lugar(i), cx = 540 + (cx0 - 540) * k, cy = 740 + (cy0 - 740) * k + dy, s = back((lt - 0.05 - i * 0.06) / 0.3) * k;
    if (s <= 0.01) return;
    const prendido = on && on.c === i ? brillo : 0;
    A.escala(ctx, s * (1 + 0.06 * prendido), cx, cy, () => {
      if (prendido > 0) A.brillo(ctx, cx, cy, 260, lt, { color: '255,255,255', fuerza: 0.35 * prendido });
      ctx.save(); ctx.shadowColor = prendido ? p.luz : 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 20 + 50 * prendido; ctx.shadowOffsetY = prendido ? 0 : 8;
      caja(ctx, cx - PW / 2, cy - PH / 2, PW, PH, 40, prendido ? p.luz : p.base, prendido ? '#fff' : 'rgba(0,0,0,0.35)', 6);
      ctx.restore();
      A.forma(ctx, p.forma, prendido ? '#ffffff' : 'rgba(255,255,255,0.35)', cx, cy, 58);
    });
  });
  // Puntitos: cuántas luces van (se llenan de blanco: con el color se podía pausar y leer la respuesta)
  if (!termino) {
    const n = d.luces.length, sep = 46;
    d.luces.forEach((l, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * sep, hecho = lt >= l.t;
      ctx.beginPath(); ctx.arc(x, 1175, 14, 0, Math.PI * 2); ctx.fillStyle = hecho ? '#ffffff' : 'rgba(255,255,255,0.22)'; ctx.fill();
    });
    alfaTexto(ctx, A, lt);
  } else {
    const corre = e.relojDesde;
    A.botones(ctx, { ...e, piensa: e.piensa - corre }, lt - corre, 880, { alto: 110, sep: 130 });
  }
}
function alfaTexto(ctx, A, lt) {
  A.alfa(ctx, A.ease((lt - 0.3) / 0.3)); ctx.font = A.font(600, 40); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillText('🔊 Con sonido es más fácil', 540, 1250); A.alfa(ctx, 1);
}
