// Detén el video en 10.00 (2026-12-14): un cronómetro corre en tiempo real y el espectador tiene que pausar el video
// justo en la meta. El número exacto sale en UN solo cuadro (a 30 cuadros por segundo, cada cuadro suma 0,033 s), por
// eso las metas son múltiplos de 0,1. Cuatro rondas: normal, a ciegas (los números se esconden), con distracciones y
// temblando. No hay respuesta: al final de cada ronda se pregunta «¿en cuánto lo paraste?».
import { porAntiguedad } from '../memoria.mjs';

export const id = 'cronometro';
export const mezclable = false;
export const conRespuesta = false;
export const formato = {
  titulo: 'Detén el video en 10.00',
  corto: 'CRONÓMETRO',
  tema: 'tecnologia',
  n: 4,
  lineas: [{ texto: 'DETÉN', size: 150, color: 'acento' }, { texto: 'EL VIDEO EN', size: 100 }, { texto: '10.00', size: 190, color: 'acento' }, { texto: 'Pausa justo en la meta ⏸️', size: 54, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['⏱️', '⏸️', '🎯', '😤'],
  rapido: [['PAUSA EN EL', false], ['NÚMERO EXACTO', true]], // título del arranque rápido (la meta cambia en cada video)
  voz: 'Pausa el video justo cuando el cronómetro marque la meta. Casi nadie lo logra.',
  descripcion: '⏱️ Detén el video en 10.00: pausa justo en la meta. Cuatro rondas: normal, a ciegas, con distracciones y temblando. ¿Quién lo logra?',
  tags: ['retos', 'cronometro', 'reflejos', 'desafio', 'juegos'],
  cierre: ['¿EN CUÁNTO LO PARASTE? ⏱️', 'El número exacto dura un solo cuadro', '¿En cuánto lo paraste? El número exacto dura un solo cuadro.']
};

const RONDAS = [
  { modo: 'normal', metas: [10.0, 9.9, 8.8], titulo: 'NORMAL' },
  { modo: 'ciegas', metas: [5.5, 6.6, 4.4], titulo: 'A CIEGAS 🙈', oculta: 2.0 },
  { modo: 'distraccion', metas: [3.0, 3.3, 4.2], titulo: 'CON DISTRACCIONES 🤪' },
  { modo: 'temblor', metas: [7.7, 9.9, 10.0], titulo: 'TEMBLANDO 😵' }
];
const FPS = 30, PREP = 1.6, SIGUE = 1.1, FIN = 2.6;
let ronda = 0;
export function variante() { ronda = 0; return {}; }

export function crear(nivel, usados, h) {
  const R = RONDAS[ronda % RONDAS.length], { meta } = porAntiguedad(R.metas.map((m) => ({ id: `${R.modo}-${m}`, meta: m })), usados)[0], idx = ronda++;
  const corre = meta + SIGUE, piensa = +(PREP + corre).toFixed(2);
  const sonidos = [[0, 'whoosh'], [PREP - 0.9, 'tock'], [PREP - 0.45, 'tock'], [PREP, 'pop']];
  // Tic cada segundo (no en la ronda a ciegas: ahí hay que contar por dentro)
  if (R.modo !== 'ciegas') for (let s = 1; s < corre; s++) sonidos.push([PREP + s, 'tick']);
  if (R.modo === 'distraccion') for (let s = 0.5; s < corre; s += 0.7) sonidos.push([PREP + s, 'clic']);
  sonidos.push([piensa, 'zumbido', 0.4], [piensa + 0.5, 'pop']);
  const metaTxt = meta.toFixed(2);
  return {
    id: `${R.modo}-${meta}`, piensa, sinReloj: true, fijo: true, yRemate: 1455, finExtra: FIN, pisoDur: piensa + FIN,
    etiqueta: `RONDA ${idx + 1} · ${R.titulo}`, datos: { meta, metaTxt, modo: R.modo, oculta: R.oculta, corre }, sonidos
  };
}

// Tiempo del cronómetro en el cuadro actual: un número entero de cuadros, para que la meta salga en un cuadro exacto
const valor = (lt) => Math.max(0, Math.round((lt - PREP) * FPS)) / FPS;
const texto = (v) => { const s = Math.floor(v * 100 + 1e-6) / 100; return (s < 10 ? '0' : '') + s.toFixed(2); };
const DISTRAE = ['🤡', '🐸', '💥', '🦆', '👀', '🍌', '🔥', '🐔'];

function digitos(ctx, A, txt, cx, cy, size, color) {
  // Cada carácter en una celda de ancho fijo (si no, los números bailan al cambiar)
  const ancho = size * 0.62, w = ancho * txt.length;
  ctx.font = A.font(400, size, A.BLACK); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [...txt].forEach((ch, i) => ctx.fillText(ch, cx - w / 2 + ancho * (i + 0.5) - (ch === '.' ? 0 : 0), cy));
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, back, ease, clamp } = A, d = e.datos, v = Math.min(valor(lt), d.corre), corriendo = lt >= PREP && lt < e.piensa;
  const cx = W / 2, cy = 880, R = 280;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Arriba: la meta
  A.entrar(ctx, lt / 0.3, () => {
    ctx.font = font(600, 46); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillText('Pausa el video en', W / 2, 398);
  }, { dy: -20 });
  const pm = back((lt - 0.15) / 0.4);
  if (pm > 0.01) A.escala(ctx, pm * (lt < PREP ? 1 + 0.05 * Math.sin(lt * 9) : 1), W / 2, 482, () => {
    ctx.font = font(400, 92, BLACK); const w = ctx.measureText(d.metaTxt).width + 80;
    caja(ctx, (W - w) / 2, 430, w, 104, 52, e.tema.acento, '#fff', 4); digitos(ctx, A, d.metaTxt, W / 2, 485, 84, '#111');
  });
  const amp = d.modo === 'temblor' && corriendo ? 9 + 5 * Math.sin(lt * 2) : 0;
  A.temblor(ctx, amp, lt, () => {
    // Esfera del cronómetro con 60 marcas; la aguja da una vuelta por segundo
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#f6f7fb'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    caja(ctx, cx - 40, cy - R - 58, 80, 50, 12, '#cfd3de', '#555', 3);
    ctx.lineWidth = 16; ctx.strokeStyle = '#2b2f3a'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2 - Math.PI / 2, r0 = R - (k % 5 ? 30 : 50);
      ctx.lineWidth = k % 5 ? 3 : 7; ctx.strokeStyle = '#2b2f3a';
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16)); ctx.stroke();
    }
    const ciego = d.modo === 'ciegas' && v >= d.oculta && lt < e.piensa;
    if (!ciego) {
      // Arco de progreso hasta la meta y la aguja
      ctx.lineWidth = 14; ctx.strokeStyle = e.tema.acento; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, R - 72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(v / d.meta)); ctx.stroke(); ctx.lineCap = 'butt';
      const a = (v % 1) * Math.PI * 2 - Math.PI / 2;
      ctx.lineWidth = 8; ctx.strokeStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 40, cy - Math.sin(a) * 40); ctx.lineTo(cx + Math.cos(a) * (R - 40), cy + Math.sin(a) * (R - 40)); ctx.stroke();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill();
    }
    // Números grandes en una pantallita
    caja(ctx, cx - 230, cy + 60, 460, 150, 26, '#11131a', '#3a3f4d', 4);
    const parpadea = d.modo === 'temblor' && corriendo && Math.floor(lt * 15) % 9 === 0;
    if (ciego) digitos(ctx, A, '??.??', cx, cy + 137, 110, '#59f08f');
    else if (!parpadea) digitos(ctx, A, texto(v), cx, cy + 137, 110, lt >= e.piensa ? '#ffd60a' : '#59f08f');
    if (ciego) { ctx.font = font(400, 48, BLACK); ctx.fillStyle = '#2b2f3a'; ctx.fillText('🙈 Cuenta tú', cx, cy - 80); }
  });
  // Distracciones: emojis que cruzan la pantalla en arcos y rebotan
  if (d.modo === 'distraccion' && corriendo) {
    const r = A.azarDe(7);
    for (let i = 0; i < 9; i++) {
      const t0 = i * 0.45, u = ((lt - PREP - t0) / 1.6) % 1; if (lt - PREP < t0) continue;
      const izq = r() < 0.5, y0 = 520 + r() * 650, x = izq ? A.lerp(-80, W + 80, u) : A.lerp(W + 80, -80, u), y = y0 - 260 * A.campana(u);
      A.emoji(ctx, DISTRAE[i % DISTRAE.length], x, y, 110 + 30 * Math.sin(lt * 8 + i));
    }
  }
  // Cuenta de salida: 3, 2… ¡YA!
  if (lt < PREP + 0.4) {
    const k = lt < PREP - 0.9 ? '' : lt < PREP - 0.45 ? 'LISTOS…' : lt < PREP ? 'LISTOS…' : '¡YA!';
    if (k) { const s = back(((lt < PREP ? lt - (PREP - 0.9) : lt - PREP)) / 0.25); A.escala(ctx, Math.max(0.01, s), W / 2, 1290, () => { ctx.font = font(400, 80, BLACK); ctx.fillStyle = k === '¡YA!' ? '#59f08f' : '#fff'; ctx.fillText(k, W / 2, 1290); }); }
  }
  if (lt >= e.piensa) {
    const rt = lt - e.piensa, s = back(rt / 0.35);
    A.escala(ctx, s, W / 2, 1300, () => {
      const txt = '¿En cuánto lo paraste? 🤔'; ctx.font = font(400, 58, BLACK); const w = ctx.measureText(txt).width + 80;
      caja(ctx, (W - w) / 2, 1242, w, 116, 58, '#7b4bb7', '#fff', 4); ctx.fillStyle = '#fff'; ctx.fillText(txt, W / 2, 1302);
    });
  }
}
