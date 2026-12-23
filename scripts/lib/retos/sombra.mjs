// ¿De quién es la sombra? (2026-12-14): la silueta negra de un emoji bajo un foco y tres opciones con formas parecidas.
// Al final del reloj la sombra se llena de color con un barrido circular (revelaEnRonda: también en modo difícil).
// Dificultad: grupos más parecidos y, en los niveles altos, la sombra volteada, girada o vista de cerca.
import { createCanvas } from '@napi-rs/canvas';
import { porAntiguedad } from '../memoria.mjs';

export const id = 'sombra';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: '¿De quién es la sombra?',
  corto: '¿DE QUIÉN ES LA SOMBRA?',
  tema: 'animales',
  n: 6, sinRepaso: true,
  lineas: [{ texto: '¿DE QUIÉN', size: 130, color: 'acento' }, { texto: 'ES LA SOMBRA?', size: 104 }, { texto: 'Cada nivel más difícil 👀', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🐈', '🦊', '🐕', '🔦'],
  descripcion: '🔦 ¿De quién es la sombra? Mira la silueta y elige entre tres formas casi iguales. Cada nivel más difícil.',
  tags: ['retos', 'sombras', 'retovisual', 'adivina', 'juegosmentales']
};

// Grupos de formas parecidas: [emoji, nombre]; de más fácil a más difícil
// Revisado el 2026-12-16 con la hoja de siluetas (out/revision): solo grupos cuyas sombras SÍ se distinguen si miras
// bien (cuernos, cuello, cola, trompa…). Fuera: tigre/leopardo/gato (sombras idénticas), manzana/tomate/durazno (tres
// bolas) y «Dinosaurio» junto a «T-rex» (el T-rex también es dinosaurio: dos respuestas buenas)
const GRUPOS = [
  [['🦒', 'Jirafa'], ['🦙', 'Llama'], ['🐪', 'Camello']],
  [['🦆', 'Pato'], ['🦢', 'Cisne'], ['🕊️', 'Paloma']],
  [['🦌', 'Venado'], ['🐐', 'Cabra'], ['🐑', 'Oveja']],
  [['🐘', 'Elefante'], ['🦣', 'Mamut'], ['🦏', 'Rinoceronte']],
  [['🦉', 'Búho'], ['🦅', 'Águila'], ['🐧', 'Pingüino']],
  [['🐓', 'Gallo'], ['🦃', 'Pavo'], ['🦚', 'Pavo real']],
  [['🦏', 'Rinoceronte'], ['🦛', 'Hipopótamo'], ['🐃', 'Búfalo']],
  [['🐇', 'Conejo'], ['🐿️', 'Ardilla'], ['🐁', 'Ratón']],
  [['🦈', 'Tiburón'], ['🐬', 'Delfín'], ['🐋', 'Ballena']],
  [['🎻', 'Violín'], ['🎸', 'Guitarra'], ['🪕', 'Banjo']],
  [['🦖', 'T-rex'], ['🐊', 'Cocodrilo'], ['🦎', 'Lagartija']],
  [['🐎', 'Caballo'], ['🦓', 'Cebra'], ['🫏', 'Burro']]
];
// Qué grupos tocan por nivel y cómo se deforma la sombra
// Dificultad (2026-12-15, con la vara del escondido nuevo): solo grupos de formas casi iguales, opciones solo con el
// nombre (sin el emoji para comparar), y desde el primer nivel volteada; luego girada y de cerca
const NIVELES = [
  { grupos: [0, 4], espejo: true, giro: 0.3, cerca: 1, piensa: 5 },
  { grupos: [2, 6], espejo: true, giro: 0.45, cerca: 1, piensa: 5 },
  { grupos: [4, 8], espejo: true, giro: 0.6, cerca: 1.35, piensa: 5 },
  { grupos: [6, 10], espejo: true, giro: 0.8, cerca: 1.55, piensa: 5 },
  { grupos: [7, 11], espejo: true, giro: 1.0, cerca: 1.75, piensa: 5 }
];
const CX = 540, CY = 650, TAM = 330, BARRE = 0.8;

// Siluetas cacheadas: el emoji pintado en un lienzo aparte y rellenado de negro (source-in)
const cache = new Map();
function silueta(emo, A) {
  if (cache.has(emo)) return cache.get(emo);
  const L = Math.round(TAM * 1.5), cv = createCanvas(L, L), c = cv.getContext('2d');
  A.emoji(c, emo, L / 2, L / 2, TAM); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0d0d14'; c.fillRect(0, 0, L, L);
  cache.set(emo, cv); return cv;
}

export function crear(nivel, usados, h) {
  const L = NIVELES[Math.min(4, nivel)];
  const { gi } = porAntiguedad(GRUPOS.map((_, i) => ({ id: 'g' + i, gi: i })).slice(L.grupos[0], L.grupos[1] + 1), usados)[0];
  // y del grupo, el animal que hace más tiempo que no es la respuesta
  const grupo = GRUPOS[gi], [sale] = porAntiguedad(grupo.map((g) => g[0]), usados), bueno = grupo.findIndex((x) => x[0] === sale), ops = h.mezclar([0, 1, 2]);
  const piensa = L.piensa, giro = L.giro ? (Math.random() < 0.5 ? -1 : 1) * L.giro : 0;
  const sonidos = [[0, 'whoosh'], [0.15, 'zumbido', 0.5], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick'], [piensa, 'brillo'], [piensa + BARRE, 'bien']];
  return {
    id: 'g' + gi, claves: [grupo[bueno][0]], piensa, fijo: true, finExtra: 2.0, revelaEnRonda: true, sello: `¡${grupo[bueno][1].toUpperCase()}!`, selloTras: BARRE * 0.7,
    pregunta: '¿De quién es la sombra?', opciones: ops.map((i) => grupo[i][1]), respuesta: ops.indexOf(bueno),
    resp: `${grupo[bueno][0]} ${grupo[bueno][1]}`,
    datos: { emo: grupo[bueno][0], espejo: L.espejo && Math.random() < 0.8, giro, cerca: L.cerca, dx: (Math.random() - 0.5) * 0.5 }, sonidos
  };
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, back } = A, d = e.datos, revela = lt >= e.piensa, rt = lt - e.piensa;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  A.entrar(ctx, lt / 0.3, () => { ctx.font = font(400, 62, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(e.pregunta, W / 2, 400); }, { dy: -30 });
  // Panel con foco que se enciende parpadeando como una lámpara
  const prende = lt < 0.12 ? 0 : lt < 0.2 ? 1 : lt < 0.28 ? 0.3 : A.clamp((lt - 0.28) / 0.2);
  ctx.save(); ctx.beginPath(); ctx.roundRect(150, 455, W - 300, 390, 40); ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(150, 455, W - 300, 390);
  const g = ctx.createRadialGradient(CX, CY, 20, CX, CY, 260); g.addColorStop(0, `rgba(255,244,200,${0.95 * prende})`); g.addColorStop(1, `rgba(255,244,200,${0.15 * prende})`);
  ctx.fillStyle = g; ctx.fillRect(150, 455, W - 300, 390);
  // La sombra (o el emoji con color dentro de un círculo que crece) con su deformación; ya revelada vuelve a su forma
  const vuelve = revela ? A.suave(rt / BARRE) : 0, s0 = back((lt - 0.2) / 0.4);
  const cerca = A.lerp(d.cerca, 1, vuelve), giro = A.lerp(d.giro, 0, vuelve), esp = d.espejo ? A.lerp(-1, 1, vuelve) : 1;
  const flota = Math.sin(lt * 1.8) * 6, img = silueta(d.emo, A), L = img.width;
  const dibuja = (fn) => { ctx.save(); ctx.translate(CX + (d.cerca > 1 ? d.dx * TAM * (1 - vuelve) : 0), CY + flota); ctx.rotate(giro); ctx.scale(esp * cerca * s0, cerca * s0); fn(); ctx.restore(); };
  if (s0 > 0.01) {
    dibuja(() => ctx.drawImage(img, -L / 2, -L / 2));
    if (revela) {
      ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, 380 * A.suave(rt / BARRE), 0, Math.PI * 2); ctx.clip();
      dibuja(() => A.emoji(ctx, d.emo, 0, 0, TAM)); ctx.restore();
    }
  }
  ctx.restore();
  if (revela && rt > BARRE * 0.6) A.revelar(ctx, rt - BARRE * 0.6, CX, CY, { color: A.VERDE, semilla: e.idx || 3, confetiN: 34, fuerza: 0.8 });
  // «Signos» en los niveles con truco
  if (!revela && (d.espejo || d.giro || d.cerca > 1)) {
    const pista = d.cerca > 1 ? '🔍 Vista de cerca' : d.giro ? '🔄 Volteada y girada' : '🪞 Volteada';
    A.alfa(ctx, A.clamp((lt - 0.5) / 0.3)); ctx.font = font(500, 40); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(pista, W / 2, 868); A.alfa(ctx, 1);
  }
  A.botones(ctx, { ...e, ocultar: false }, lt, 900, { alto: 110, sep: 130 });
}
