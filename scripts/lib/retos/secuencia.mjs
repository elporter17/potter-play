// Completa la secuencia: números con un patrón escondido; cada nivel con una regla más difícil de ver.
// Es el ejemplo de referencia de un reto nuevo (ver LEEME.md).
import { fresco } from '../memoria.mjs';

export const id = 'secuencia';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Completa la secuencia',
  tema: 'matematicas',
  n: 8,
  lineas: [{ texto: 'COMPLETA', size: 130, color: 'acento' }, { texto: 'LA SECUENCIA', size: 100 }],
  iconos: ['🔢', '🧠', '❓', '➕', '✖️'],
  descripcion: '🔢 Completa la secuencia: ¿qué número sigue? Cada una con un patrón más escondido que la anterior.',
  tags: ['retos', 'logica', 'secuencias', 'matematicas', 'acertijos'],
  cta: '¿Cuántas sacaste? 👀'
};

const PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
// Cada regla: () => { serie: números (el último es la respuesta), trampa: el error más común, regla: explicación corta }
const REGLAS = [
  // nivel 0: suma o multiplica siempre lo mismo
  [
    (h) => { const a = h.entre(2, 9), k = h.entre(3, 9), s = [0, 1, 2, 3, 4, 5].map((i) => a + i * k); return { serie: s, trampa: s[5] + 1, regla: `suma ${k}` }; },
    (h) => { const a = h.entre(2, 4), k = h.azar([2, 3]), s = [0, 1, 2, 3, 4].map((i) => a * k ** i); return { serie: s, trampa: s[4] - a, regla: `por ${k}` }; }
  ],
  // nivel 1: la diferencia crece
  [
    (h) => { const a = h.entre(1, 6), s = [a]; for (let i = 1; i < 6; i++) s.push(s[i - 1] + 2 * i); return { serie: s, trampa: s[5] - 2, regla: 'suma 2, 4, 6, 8…' }; },
    (h) => { const a = h.entre(2, 9), s = [a]; for (let i = 1; i < 6; i++) s.push(s[i - 1] + i); return { serie: s, trampa: s[5] + 1, regla: 'suma 1, 2, 3, 4…' }; }
  ],
  // nivel 2: cuadrados, cubos o dos series intercaladas
  [
    (h) => { const k = h.azar([0, 1, -1]), s = [1, 2, 3, 4, 5, 6].map((n) => n * n + k); return { serie: s, trampa: s[5] - 2, regla: `n × n${k > 0 ? ' + 1' : k < 0 ? ' − 1' : ''}` }; },
    (h) => { const a = h.entre(2, 5), b = h.entre(10, 20), s = [a, b, a + 2, b - 3, a + 4, b - 6, a + 6]; return { serie: s, trampa: b - 9, regla: 'dos series: una suma 2 y la otra resta 3' }; }
  ],
  // nivel 3: cada uno es la suma de los dos anteriores, o ×2 + 1
  [
    (h) => { const s = [h.entre(1, 3), h.entre(2, 5)]; while (s.length < 7) s.push(s.at(-1) + s.at(-2)); return { serie: s, trampa: s.at(-2) * 2, regla: 'suma los dos anteriores' }; },
    (h) => { const s = [h.entre(1, 3)]; while (s.length < 6) s.push(s.at(-1) * 2 + 1); return { serie: s, trampa: s.at(-2) * 2, regla: '× 2 + 1' }; }
  ],
  // nivel 4 (GOD): primos, factoriales o × que crece
  [
    () => { const i = Math.floor(Math.random() * 5), s = PRIMOS.slice(i, i + 6); return { serie: s, trampa: s.at(-2) + 2 === s.at(-1) ? s.at(-1) + 2 : s.at(-2) + 2, regla: 'números primos' }; },
    () => { const s = [1, 1, 2, 6, 24, 120]; return { serie: s, trampa: 96, regla: '× 1, × 2, × 3, × 4, × 5' }; },
    (h) => { const a = h.entre(1, 3), s = [a]; for (let i = 1; i < 6; i++) s.push(s[i - 1] * (i + 1) - i); return { serie: s, trampa: s[5] + 1, regla: '× 2 − 1, × 3 − 2, × 4 − 3…' }; }
  ]
];

export function crear(nivel, usados, h) {
  const de = (r) => ({ id: r.serie.join(','), familia: `serie-${r.serie.join('-')}` }), r = fresco(() => h.azar(REGLAS[Math.min(4, nivel)])(h), usados, de);
  const ok = r.serie.at(-1), malas = new Set([r.trampa]);
  while (malas.size < 2 || malas.has(ok)) { malas.delete(ok); malas.add(ok + h.azar([-6, -4, -3, -2, 2, 3, 4, 6, 10])); }
  const opciones = h.mezclar([ok, ...[...malas].slice(0, 2)]).map(String);
  return {
    ...de(r), piensa: [5, 5, 5.5, 6, 6][Math.min(4, nivel)],
    pregunta: '¿Qué número sigue?', opciones, respuesta: opciones.indexOf(String(ok)),
    resp: `${ok} (${r.regla})`, datos: { serie: r.serie.slice(0, -1) }
  };
}

// Movimiento (2026-12-14): cada número llega en arco desde un lado, el «?» brilla y late, y al revelar la casilla da
// la vuelta como una carta y muestra la respuesta en verde con chispas.
export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, back, escala, clamp } = A, s = e.datos.serie, n = s.length + 1;
  const revela = lt >= e.piensa && !e.ocultar, rt = lt - e.piensa;
  A.entrar(ctx, lt / 0.3, () => { ctx.font = font(700, 54); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.pregunta, W / 2, 425); }, { dy: -30 });
  // Casillas en dos filas de hasta 4, la última con «?» que late
  const porFila = n > 4 ? Math.ceil(n / 2) : n, lado = Math.min(170, (W - 140 - 20 * (porFila - 1)) / porFila);
  const casilla = (x, y, t, fondo, borde, color) => {
    caja(ctx, x - lado / 2, y - lado / 2, lado, lado, 28, fondo, borde, 4);
    let k = lado * 0.48; ctx.font = font(400, k, BLACK);
    while (ctx.measureText(t).width > lado - 24 && k > 24) { k -= 2; ctx.font = font(400, k, BLACK); }
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 4);
  };
  for (let i = 0; i < n; i++) {
    const fila = Math.floor(i / porFila), col = i % porFila, enFila = Math.min(porFila, n - fila * porFila);
    const x = W / 2 + (col - (enFila - 1) / 2) * (lado + 20), y = 575 + fila * (lado + 24);
    const u = clamp((lt - 0.1 - i * 0.12) / 0.45); if (u <= 0.01) continue;
    const ultima = i === n - 1;
    // Llega en arco desde un lado (girando un poco) y aterriza con rebote
    const [px, py] = A.arco([i % 2 ? W + 140 : -140, y + 40], [x, y], 60, A.suave(u)), giro = (1 - A.suave(u)) * (i % 2 ? 0.6 : -0.6);
    const sc = 0.5 + 0.5 * back(u);
    if (!ultima) { ctx.save(); ctx.translate(px, py); ctx.rotate(giro); ctx.scale(sc, sc); ctx.translate(-x, -y); casilla(x, y, String(s[i]), 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.25)', '#fff'); ctx.restore(); continue; }
    // El «?»: brilla y late; al revelar, voltea (ancho por coseno) y sale la respuesta
    const vuelta = revela ? clamp(rt / 0.45) : 0, ancho = Math.abs(Math.cos(vuelta * Math.PI)), cara = vuelta >= 0.5;
    if (!revela && u >= 1) A.brillo(ctx, x, y, lado, lt, { color: '255,255,255', fuerza: 0.22 });
    if (cara) A.brillo(ctx, x, y, lado * 1.2, lt, { color: '46,204,113', fuerza: 0.4 });
    const pulso = revela ? 1 + 0.12 * A.campana(clamp((rt - 0.45) / 0.35)) : 1 + 0.06 * Math.sin(lt * 6);
    ctx.save(); ctx.translate(px, py); ctx.rotate(giro); ctx.scale(sc * pulso * Math.max(0.03, ancho), sc * pulso); ctx.translate(-x, -y);
    if (cara) casilla(x, y, String(e.opciones[e.respuesta]), A.VERDE, '#fff', '#fff');
    else casilla(x, y, '?', e.tema.acento, '#fff', '#111');
    ctx.restore();
    if (cara) A.chispas(ctx, x, y, rt - 0.45, { n: 16, semilla: (e.idx || 0) + 9, r1: 200 });
  }
  A.botones(ctx, e, lt, 880, { alto: 110, sep: 130 });
}
