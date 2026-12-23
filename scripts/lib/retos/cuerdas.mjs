// ¿Qué cuerda lleva al premio? (2026-12-14): cuerdas enredadas que salen de A, B, C… y llegan abajo a un premio 🏆 o a
// una trampa (💣, 💀…). Todas del mismo color, para que haya que seguirlas con la vista. Al empezar, cada cuerda se
// dibuja de arriba abajo; al final del reloj una chispa recorre la buena hasta el premio (revelaEnRonda, también en
// modo difícil). Cada nivel con más cuerdas y más cruces. Se genera al azar.
export const id = 'cuerdas';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: '¿Qué cuerda lleva al premio?',
  corto: 'CUERDAS',
  tema: 'deportes',
  n: 5, sinRepaso: true,
  lineas: [{ texto: '¿QUÉ CUERDA', size: 120 }, { texto: 'LLEVA AL 🏆?', size: 130, color: 'acento' }, { texto: 'Síguela solo con los ojos 👀', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🪢', '🏆', '💣', '👀', '💀'],
  descripcion: '🪢 ¿Qué cuerda lleva al premio? Síguela solo con los ojos, sin el dedo. Cada nivel más enredado.',
  tags: ['retos', 'acertijos', 'atencion', 'retovisual', 'juegosmentales']
};

const NIVELES = [
  { n: 3, filas: 4, piensa: 6 }, { n: 3, filas: 6, piensa: 6.5 }, { n: 4, filas: 6, piensa: 7 },
  { n: 4, filas: 8, piensa: 7 }, { n: 5, filas: 8, piensa: 7.5 }
];
const TRAMPAS = ['💣', '💀', '🦨', '🕷️', '🧨', '🐍'];
const LETRAS = 'ABCDE';
const Y_ARRIBA = 540, Y_ABAJO = 1140, TRAZA = 0.9, RECORRE = 1.3, FIN = 2.3;
const xs = (n) => (i) => 540 + (i - (n - 1) / 2) * Math.min(230, 860 / (n - 1));

// Lo que menos se cruza una cuerda (cuántas veces cambia de carril)
function cruces(filas, n) {
  return Math.min(...[...Array(n).keys()].map((c) => filas.reduce((s, f, i) => s + (f[c] !== (i ? filas[i - 1][c] : c) ? 1 : 0), 0)));
}

export function crear(nivel, usados, h) {
  const L = NIVELES[Math.min(4, nivel)], n = L.n, X = xs(n);
  // Carriles por fila: en cada fila algunas cuerdas vecinas se cruzan (cambian de carril con la de al lado), así cada
  // cuerda se mueve de a un carril y se puede seguir. A dónde llega cada una sale de esos cruces
  let filas, destino, k = 0;
  do {
    let carril = [...Array(n).keys()]; filas = [];
    for (let f = 0; f < L.filas; f++) {
      const sig = [...carril];
      for (let j = h.entre(0, 1); j < n - 1; j += 2) if (Math.random() < 0.75) { const a = sig.indexOf(j), b = sig.indexOf(j + 1); sig[a] = j + 1; sig[b] = j; }
      filas.push(sig); carril = sig;
    }
    destino = carril;
    // 2026-12-16: cada cuerda se cruza al menos dos veces (antes podía salir una recta, sin tocar a nadie: regalada)
  } while ((destino.filter((d, i) => d === i).length > (n > 3 ? 1 : 0) || cruces(filas, n) < 2) && ++k < 200);
  const paso = (Y_ABAJO - Y_ARRIBA) / (L.filas + 1), lateral = Math.min(230, 860 / (n - 1)) * 0.16;
  const puntos = [...Array(n).keys()].map((c) => [
    [X(c), Y_ARRIBA],
    ...filas.map((f, k2) => [Math.max(110, Math.min(970, X(f[c]) + (Math.random() - 0.5) * lateral * 2)), Y_ARRIBA + paso * (k2 + 1) + (Math.random() - 0.5) * paso * 0.3]),
    [X(destino[c]), Y_ABAJO]
  ]);
  const premio = h.entre(0, n - 1), buena = destino.indexOf(premio), trampas = h.mezclar(TRAMPAS);
  const abajo = [...Array(n).keys()].map((i) => (i === premio ? '🏆' : trampas.pop()));
  const piensa = L.piensa;
  const sonidos = [[0, 'whoosh'], [0.1, 'pop'], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick'], [piensa, 'whoosh'], [piensa + RECORRE, 'tada']];
  return {
    piensa, fijo: true, arranqueEn: 1.3, finExtra: FIN, revelaEnRonda: true, sello: `¡LA ${LETRAS[buena]}!`, selloTras: RECORRE, yReloj: 1345,
    pregunta: '¿Qué cuerda llega al 🏆?', opciones: [...Array(n).keys()].map((i) => LETRAS[i]), respuesta: buena,
    resp: `Cuerda ${LETRAS[buena]}`, datos: { n, puntos, abajo, buena }, sonidos
  };
}

// Polilíneas suaves (se calculan una vez por escena)
function lineas(d, A) { return (d._polis ||= d.puntos.map((p) => A.curva(p, 14))); }
function cuerda(ctx, A, poly, u0, u1, { color = '#e3b878', borde = '#3a2410', ancho = 18, alfa = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= alfa; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  A.trazo(ctx, poly, u0, u1); ctx.strokeStyle = borde; ctx.lineWidth = ancho + 8; ctx.stroke();
  A.trazo(ctx, poly, u0, u1); ctx.strokeStyle = color; ctx.lineWidth = ancho; ctx.stroke();
  // Trenza: rayitas claras a lo largo
  A.trazo(ctx, poly, u0, u1); ctx.setLineDash([9, 11]); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = ancho * 0.35; ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, back, ease, clamp } = A, d = e.datos, X = xs(d.n), polis = lineas(d, A);
  const revela = lt >= e.piensa, rt = lt - e.piensa;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  A.entrar(ctx, lt / 0.3, () => { ctx.font = font(400, 60, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(e.pregunta, W / 2, 405); }, { dy: -30 });
  // Tablero claro detrás de las cuerdas
  A.caja(ctx, 60, Y_ARRIBA - 80, W - 120, Y_ABAJO - Y_ARRIBA + 165, 36, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.18)', 3);
  // Cuerdas: se dibujan de arriba abajo al empezar (una tras otra, un poco desfasadas)
  polis.forEach((p, i) => {
    const u = A.suave5((lt - 0.1 - i * 0.08) / TRAZA);
    cuerda(ctx, A, p, 0, u, { alfa: revela && i !== d.buena ? 1 - 0.6 * ease(rt / 0.3) : 1 });
  });
  // Al revelar: la buena se pinta verde de arriba abajo y una chispa la recorre
  if (revela) {
    const u = A.suave(rt / RECORRE), p = polis[d.buena];
    cuerda(ctx, A, p, 0, u, { color: '#59f08f', borde: '#0d4d26', ancho: 20 });
    if (u < 1) { const q = A.puntoEn(p, u); A.brillo(ctx, q.x, q.y, 70, lt, { color: '255,250,190', fuerza: 0.9 }); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, 12, 0, Math.PI * 2); ctx.fill(); }
  }
  // Letras arriba y premios abajo (el premio salta al llegar la chispa)
  for (let i = 0; i < d.n; i++) {
    const s = back((lt - 0.05 - i * 0.06) / 0.3); if (s <= 0.01) continue;
    const ok = revela && i === d.buena;
    A.escala(ctx, s * (ok ? 1 + 0.12 * A.campana(rt / 0.4) : 1), X(i), Y_ARRIBA - 30, () => {
      ctx.beginPath(); ctx.arc(X(i), Y_ARRIBA - 30, 42, 0, Math.PI * 2); ctx.fillStyle = ok ? A.VERDE : '#fff'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#1a0a2e'; ctx.stroke();
      ctx.font = font(400, 50, BLACK); ctx.fillStyle = '#1a0a2e'; ctx.fillText(LETRAS[i], X(i), Y_ARRIBA - 27);
    });
    const llega = revela && rt >= RECORRE && d.abajo[i] === '🏆', sa = back((lt - 0.6 - i * 0.06) / 0.3);
    if (sa <= 0.01) continue;
    const salto = llega ? -40 * A.campana((rt - RECORRE) / 0.45) : 0;
    A.escala(ctx, sa * (llega ? 1.25 : 1), X(i), Y_ABAJO + 45, () => A.emoji(ctx, d.abajo[i], X(i), Y_ABAJO + 45 + salto, 84));
  }
  if (revela && rt >= RECORRE) {
    const xp = X(d.abajo.indexOf('🏆'));
    A.revelar(ctx, rt - RECORRE, xp, Y_ABAJO + 40, { color: A.VERDE, semilla: (e.idx || 0) + 7, confetiN: 50, fuerza: 0.8 });
  }
}
