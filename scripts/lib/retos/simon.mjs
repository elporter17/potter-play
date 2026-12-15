// Simón dice (2026-12-14): cuatro botones de colores (cada uno con su figura y su nota) se encienden en una secuencia;
// después sale la pregunta «¿cuál fue la secuencia?» con tres opciones casi iguales (dos colores cambiados de lugar o
// uno distinto). Cada nivel con una secuencia más larga y más rápida. El reloj arranca cuando termina (relojDesde).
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
  descripcion: '🔴🟢🔵🟡 Simón dice: mira el orden en que se encienden las luces y elige la secuencia correcta. Cada nivel más larga y más rápida.',
  tags: ['retos', 'memoria', 'simondice', 'juegosmentales', 'agilidadmental']
};

// Botones: color apagado y encendido, figura, emoji de la opción y nota MIDI
const PADS = [
  { base: '#8f1d24', luz: '#ff4d57', forma: 'circulo', emo: '🔴', nota: 64 },
  { base: '#17703c', luz: '#3cf08a', forma: 'triangulo', emo: '🟢', nota: 67 },
  { base: '#1d3f8f', luz: '#4d9bff', forma: 'estrella', emo: '🔵', nota: 72 },
  { base: '#8a6d0b', luz: '#ffe14d', forma: 'corazon', emo: '🟡', nota: 76 }
];
// Dificultad (2026-12-15): de 6 a 10 luces y más rápidas (con 4 era fácil para un adulto)
const NIVELES = [{ largo: 6, on: 0.36, gap: 0.1 }, { largo: 7, on: 0.32, gap: 0.09 }, { largo: 8, on: 0.28, gap: 0.08 }, { largo: 9, on: 0.25, gap: 0.07 }, { largo: 10, on: 0.22, gap: 0.06 }];
const INICIO = 0.7, PIENSA = 3.5;

export function crear(nivel, usados, h) {
  const L = NIVELES[Math.min(4, nivel)], seq = [];
  // Sin el mismo color tres veces seguidas
  while (seq.length < L.largo) { const c = h.entre(0, 3); if (seq.length >= 2 && seq.at(-1) === c && seq.at(-2) === c) continue; seq.push(c); }
  const clave = (s) => s.join('');
  // Opciones falsas: dos vecinos distintos cambiados de lugar, o uno cambiado de color
  const falsas = new Set();
  while (falsas.size < 2) {
    const s = [...seq];
    if (Math.random() < 0.55) { const i = h.entre(0, s.length - 2); if (s[i] === s[i + 1]) continue; [s[i], s[i + 1]] = [s[i + 1], s[i]]; }
    else { const i = h.entre(1, s.length - 1); s[i] = h.azar([0, 1, 2, 3].filter((c) => c !== s[i])); }
    if (clave(s) !== clave(seq)) falsas.add(clave(s));
  }
  const ops = h.mezclar([clave(seq), ...falsas]), texto = (k) => [...k].map((c) => PADS[+c].emo).join(' ');
  const luces = seq.map((c, i) => ({ c, t: +(INICIO + i * (L.on + L.gap)).toFixed(3), d: L.on }));
  const fin = luces.at(-1).t + L.on, relojDesde = +(fin + 0.25).toFixed(2), piensa = +(relojDesde + PIENSA).toFixed(2);
  const sonidos = [[0, 'whoosh'], ...luces.map((l) => [l.t, 'nota', PADS[l.c].nota, l.d * 0.95]), [relojDesde, 'pop'], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick'], [piensa, 'pop']];
  return {
    piensa, relojDesde, pregunta: '¿Cuál fue la secuencia?', opciones: ops.map(texto), respuesta: ops.indexOf(clave(seq)),
    resp: `${texto(clave(seq))} (${seq.length} luces)`, datos: { luces, fin }, sonidos
  };
}

const lugar = (i) => [W2 + (i % 2 ? 1 : -1) * 205, 615 + Math.floor(i / 2) * 250];
const W2 = 540, PW = 390, PH = 230;

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, back, ease, clamp } = A, d = e.datos, termino = lt >= d.fin;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (!termino) A.entrar(ctx, lt / 0.3, () => { ctx.font = font(400, 60, BLACK); ctx.fillStyle = '#fff'; ctx.fillText('👀 Mira el orden', W / 2, 410); }, { dy: -30 });
  else { const s = back((lt - d.fin) / 0.35); if (s > 0.01) A.escala(ctx, s, W / 2, 410, () => { ctx.font = font(400, 62, BLACK); ctx.fillStyle = e.tema.acento; ctx.fillText(e.pregunta, W / 2, 410); }); }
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
  // Puntitos: cuántas luces van (se llenan al encenderse)
  if (!termino) {
    const n = d.luces.length, sep = 46;
    d.luces.forEach((l, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * sep, hecho = lt >= l.t;
      ctx.beginPath(); ctx.arc(x, 1175, 14, 0, Math.PI * 2); ctx.fillStyle = hecho ? PADS[l.c].luz : 'rgba(255,255,255,0.22)'; ctx.fill();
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
