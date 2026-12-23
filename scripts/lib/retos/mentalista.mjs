// «Adivino tu número» (2026-12-14): trucos de matemáticas que siempre funcionan. La voz narra cada paso (vozEn), los
// pasos entran uno por uno junto a una bola de cristal y al final, con redoble, la bola revela el resultado. No hay
// respuesta correcta ni reloj: el espectador hace las cuentas en su cabeza. Tres trucos por video, al azar entre:
//   doble    piensa un número, ×2, + 2k, ÷2, − el número = k
//   1089     un número de 3 cifras, al revés, resta, al revés otra vez y suma = 1089
//   tabla    un número de 2 cifras menos la suma de sus cifras siempre es múltiplo de 9: en la tabla todos los
//            múltiplos de 9 tienen el mismo símbolo, y la bola lo adivina
//   letra    del 1 al 9, ×9, suma las cifras (= 9), − 5 = 4 = D… y casi todos piensan en Dinamarca
import { porAntiguedad } from '../memoria.mjs';

export const id = 'mentalista';
export const mezclable = false;
export const conRespuesta = false;
export const formato = {
  titulo: 'Adivino tu número',
  corto: 'ADIVINO TU NÚMERO',
  tema: 'debate',
  n: 3,
  lineas: [{ texto: 'ADIVINO', size: 150, color: 'acento' }, { texto: 'TU NÚMERO', size: 130 }, { texto: 'Haz las cuentas en tu cabeza 🔮', size: 54, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🔮', '🧠', '🔢', '✨', '🤯'],
  voz: 'Voy a adivinar el número que estás pensando. Haz las cuentas en tu cabeza.',
  descripcion: '🔮 Adivino tu número: haz las cuentas en tu cabeza y la bola de cristal te dice el resultado. Tres trucos que funcionan con cualquier número.',
  tags: ['trucos', 'magia', 'matematicas', 'trucosdemagia', 'mentalista', 'retos'],
  cierre: ['¿TE SALIÓ? 🤯', 'Funciona con cualquier número', '¿Te salió? Funciona con cualquier número.']
};

// Símbolos de la tabla mágica (se ven bien grandes y chicos)
const SIMBOLOS = ['⭐', '🌙', '❤️', '🍀', '🔥', '⚡', '💎', '🎈', '🍎', '🐱', '🎵', '☀️', '🌀', '🍕', '👻', '🚀'];
const ORDEN = ['doble', 'tabla', '1089', 'letra'];
let cola = [];
// Se llama una vez por video: elige los tres trucos (la tabla casi siempre, es la más vistosa) y en qué orden
export function variante(h, usados) {
  // La letra es la más larga: no va junto con el 1089 (no cabrían en 59 s). Se turnan: sale el que hace más que no sale
  const dos = ['doble', porAntiguedad(['1089', 'letra'], usados)[0]];
  cola = h.mezclar([...dos, 'tabla']);
  return {};
}

const PASO = 2.4, PRIMERO = 3.0, SUSPENSO = 1.5, REVELA = 2.5, TABLA = 5.5;
function truco(tipo, h, usados) {
  if (tipo === 'doble') {
    const k = +porAntiguedad(['3', '4', '5', '6', '7', '8', '9'], usados)[0];
    return { clave: String(k), pasos: ['Piensa un número del 1 al 10', 'Multiplícalo por 2', `Súmale ${2 * k}`, 'Divídelo entre 2', 'Réstale el número que pensaste'],
      revela: String(k), dice: `Te dio ${k}`, voz: `Te dio ${k}.` };
  }
  if (tipo === '1089') {
    return { pasos: ['Piensa un número de 3 cifras distintas', 'Escríbelo al revés', 'Resta el menor al mayor', 'Al resultado dale la vuelta', 'Suma esos dos números'],
      nota: ['', '', 'Si te da 99, escríbelo 099', '', ''], revela: '1089', dice: 'Te dio 1089', voz: 'Te dio mil ochenta y nueve.' };
  }
  if (tipo === 'letra') {
    return { pasos: ['Piensa un número del 1 al 9', 'Multiplícalo por 9', 'Si tiene dos cifras, súmalas', 'Réstale 5', 'Conviértelo en letra: 1 = A, 2 = B…', 'Piensa un país con esa letra'],
      vozPasos: { 4: 'Conviértelo en letra: uno es A, dos es B.' }, revela: '🇩🇰', dice: '¿Pensaste en Dinamarca?', voz: '¿Pensaste en Dinamarca?', bandera: true };
  }
  // Tabla: los múltiplos de 9 (9 a 90) con el mismo símbolo; los demás, al azar entre los otros
  const [sim] = porAntiguedad(SIMBOLOS, usados), otros = SIMBOLOS.filter((s) => s !== sim);
  const tabla = Array.from({ length: 100 }, (_, i) => (i % 9 === 0 && i >= 9 && i <= 90 ? sim : h.azar(otros)));
  return { pasos: ['Piensa un número de 2 cifras', 'Réstale la suma de sus dos cifras', 'Busca el resultado en la tabla y memoriza su símbolo'],
    clave: sim, tabla, revela: sim, dice: 'Este es tu símbolo', voz: 'Tu símbolo es este.', simbolo: true };
}

export function crear(nivel, usados, h) {
  const tipo = cola.shift() || h.azar(ORDEN), tr = truco(tipo, h, usados);
  // Tiempos: cada paso entra en su segundo; la tabla se queda TABLA segundos
  const t = [0.2]; tr.pasos.forEach((_, i) => { if (i) t.push(t[i - 1] + (i === 1 ? PRIMERO : PASO)); });
  const finPasos = t.at(-1) + (tr.tabla ? TABLA : PASO), piensa = +(finPasos + SUSPENSO).toFixed(2);
  const sonidos = [[0, 'whoosh'], ...t.map((x) => [x, 'pop']), [finPasos, 'redoble', SUSPENSO - 0.1], [piensa, 'tada'], [piensa, 'boom']];
  if (tr.tabla) sonidos.push([t.at(-1) + 0.3, 'brillo']);
  return {
    id: tipo, claves: tr.clave ? [tr.clave] : [], piensa, sinReloj: true, fijo: true, yRemate: 1455, finExtra: REVELA, pisoDur: piensa + REVELA,
    etiqueta: `TRUCO ${['DEL DOBLE', 'DE LA TABLA', 'DEL 1089', 'DEL PAÍS'][ORDEN.indexOf(tipo)]} 🔮`,
    voz: [...tr.pasos.map((p, i) => tr.vozPasos?.[i] || `${p}.`), tr.voz], vozEn: [...t.map((x) => x + 0.1), piensa + 0.25],
    datos: { tipo, ...tr, t, finPasos }, sonidos
  };
}

// ---------- dibujo ----------
// Bola de cristal con neblina que gira; brilla más cuando «piensa» (k de 0 a 1)
function bola(ctx, A, cx, cy, r, lt, k) {
  A.brillo(ctx, cx, cy, r * (1.5 + 0.5 * k), lt, { color: '190,140,255', fuerza: 0.25 + 0.45 * k });
  // Base dorada
  ctx.save();
  const g0 = ctx.createLinearGradient(cx - r, 0, cx + r, 0); g0.addColorStop(0, '#7a5200'); g0.addColorStop(0.5, '#ffd36b'); g0.addColorStop(1, '#7a5200');
  ctx.fillStyle = g0; ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy + r * 0.82); ctx.lineTo(cx + r * 0.55, cy + r * 0.82); ctx.lineTo(cx + r * 0.78, cy + r * 1.18); ctx.lineTo(cx - r * 0.78, cy + r * 1.18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.18, r * 0.78, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  // Cristal
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#f4e9ff'); g.addColorStop(0.35, '#b78cff'); g.addColorStop(0.8, '#5a2aa8'); g.addColorStop(1, '#2a0c5c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.clip();
  // Neblina: elipses translúcidas que giran (más rápido cuando piensa)
  for (let i = 0; i < 6; i++) {
    const a = lt * (0.6 + 1.6 * k) * (i % 2 ? 1 : -1) + i, rr = r * (0.35 + 0.1 * i);
    ctx.fillStyle = `rgba(255,255,255,${0.07 + 0.05 * k})`; ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r * 0.25, cy + Math.sin(a * 1.3) * r * 0.2, rr, rr * 0.45, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Reflejo
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.38, cy - r * 0.45, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  // Chispitas que orbitan cuando piensa
  if (k > 0.05) for (let i = 0; i < 8; i++) {
    const a = lt * 3 + (i * Math.PI) / 4, d = r * (1.15 + 0.08 * Math.sin(lt * 7 + i));
    ctx.globalAlpha *= 1; ctx.fillStyle = `rgba(255,240,180,${0.9 * k})`; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9, 7, 0, Math.PI * 2); ctx.fill();
  }
}

function tablaMagica(ctx, A, d, x0, y0, w, h, u) {
  const cw = w / 10, ch = h / 10;
  A.caja(ctx, x0 - 14, y0 - 14, w + 28, h + 28, 26, 'rgba(10,0,30,0.55)', 'rgba(255,255,255,0.2)', 3);
  for (let i = 0; i < 100; i++) {
    const c = i % 10, f = Math.floor(i / 10), x = x0 + c * cw, y = y0 + f * ch, s = A.back((u - (c + f) * 0.012) / 0.25);
    if (s <= 0.01) continue;
    A.escala(ctx, s, x + cw / 2, y + ch / 2, () => {
      ctx.fillStyle = (c + f) % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 1, y + 1, cw - 2, ch - 2);
      ctx.font = A.font(600, ch * 0.32); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i), x + cw / 2, y + ch * 0.26);
      A.emoji(ctx, d.tabla[i], x + cw / 2, y + ch * 0.66, ch * 0.42);
    });
  }
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, back, ease, clamp } = A, d = e.datos;
  const ti = (i) => (e._vozIni && i ? e._vozIni[i] - 0.1 : d.t[i]); // el primer paso se ve desde el principio, aunque hable el gancho
  const actual = d.pasos.reduce((k, _, i) => (lt >= ti(i) ? i : k), -1);
  const enTabla = d.tabla && actual === d.pasos.length - 1 && lt < d.finPasos;
  const revela = lt >= e.piensa, rt = lt - e.piensa, piensaK = clamp((lt - d.finPasos) / 0.4) * (revela ? Math.max(0, 1 - rt / 0.5) : 1);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (enTabla) {
    // La tabla ocupa la pantalla: el paso arriba y los 100 números con su símbolo
    const u = lt - ti(actual);
    A.entrar(ctx, u / 0.35, () => A.bloque(ctx, A.fit(ctx, d.pasos[actual], W - 160, 120, { from: 54, to: 36, peso: 600 }), W / 2, 380, 120), { dy: -40 });
    tablaMagica(ctx, A, d, 85, 525, W - 170, 770, u);
    // Barra de tiempo para memorizar
    const p = clamp(u / Math.max(0.5, d.finPasos - ti(actual)));
    caja(ctx, 190, 1335, W - 380, 16, 8, 'rgba(255,255,255,0.2)'); caja(ctx, 190, 1335, Math.max(16, (W - 380) * (1 - p)), 16, 8, e.tema.acento);
    return;
  }
  // Bola de cristal: arriba mientras se dan los pasos; al revelar crece al centro
  const crece = revela ? A.suave(rt / 0.45) : 0, by = 565 + 185 * crece, br = 138 + 102 * crece;
  A.temblor(ctx, 5 * piensaK, lt, () => bola(ctx, A, W / 2, by, br, lt, Math.max(piensaK, revela ? 0.6 : 0)));
  if (!revela) {
    // Pasos: el actual grande; los anteriores, chiquitos y palomeados arriba de él
    const y0 = 870;
    d.pasos.forEach((p, i) => {
      if (i > actual) return;
      const u = lt - ti(i), es = i === actual, prev = actual - i;
      if (!es && prev > 2) return;
      const y = es ? y0 + 220 : y0 + 65 - (prev - 1) * 72, alto = es ? 200 : 62;
      A.entrar(ctx, u / 0.4, () => {
        ctx.globalAlpha *= es ? 1 : 0.65 - 0.15 * prev;
        caja(ctx, 80, y - alto / 2, W - 160, alto, es ? 40 : 31, es ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.12)', es ? e.tema.acento : null, 5);
        if (es) {
          ctx.fillStyle = e.tema.acento; ctx.beginPath(); ctx.arc(140, y, 38, 0, Math.PI * 2); ctx.fill();
          ctx.font = font(400, 44, BLACK); ctx.fillStyle = '#111'; ctx.fillText(String(i + 1), 140, y + 3);
          A.bloque(ctx, A.fit(ctx, p, W - 330, alto - 40, { from: 58, to: 34, peso: 600 }), W / 2 + 40, y - alto / 2 + 20, alto - 40, '#1a1030');
        } else { ctx.font = font(600, 32); ctx.fillStyle = '#fff'; ctx.fillText(`✅ ${p}`, W / 2, y + 2); }
      }, { dx: es ? 160 : 0, dy: es ? 0 : 0 });
      if (es && d.nota?.[i]) { A.alfa(ctx, ease((u - 0.6) / 0.4)); ctx.font = font(600, 36); ctx.fillStyle = '#ffd60a'; ctx.fillText(d.nota[i], W / 2, y + alto / 2 + 44); A.alfa(ctx, 1); }
    });
    if (lt >= d.finPasos) {
      // Suspenso: «Leyendo tu mente…» con puntitos
      const pts = '.'.repeat(1 + (Math.floor(lt * 4) % 3));
      A.entrar(ctx, (lt - d.finPasos) / 0.3, () => { ctx.font = font(400, 64, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(`Leyendo tu mente${pts}`, W / 2, 1300); });
    }
  } else {
    // Revelación: destello, el resultado dentro de la bola y el texto abajo
    A.destello(ctx, rt, { dur: 0.4, max: 0.8 });
    const s = A.elastico(rt / 0.7);
    if (d.bandera || d.simbolo) A.escala(ctx, Math.max(0.01, s), W / 2, by, () => A.emoji(ctx, d.revela, W / 2, by, br * 1.05));
    else A.escala(ctx, Math.max(0.01, s), W / 2, by, () => {
      let k = br * (d.revela.length > 2 ? 0.62 : 1.1); ctx.font = font(400, k, BLACK);
      ctx.lineWidth = 14; ctx.strokeStyle = '#2a0c5c'; ctx.lineJoin = 'round'; ctx.strokeText(d.revela, W / 2, by + k * 0.05);
      ctx.fillStyle = '#fff'; ctx.fillText(d.revela, W / 2, by + k * 0.05);
    });
    A.revelar(ctx, rt - 0.05, W / 2, by, { color: e.tema.acento, semilla: (e.idx || 0) + 4, fuerza: 1.3, confetiN: 90 });
    const sc = back((rt - 0.3) / 0.4);
    if (sc > 0.01) A.escala(ctx, sc, W / 2, 1250, () => {
      ctx.font = font(400, 70, BLACK); const w = ctx.measureText(d.dice).width + 90;
      caja(ctx, (W - w) / 2, 1190, w, 120, 60, e.tema.acento, '#fff', 5);
      ctx.fillStyle = '#111'; ctx.fillText(d.dice, W / 2, 1253);
    });
  }
}
