// ¿Lo recuerdas? Nostalgia de los 2000 (2026-12-05): objetos, redes sociales viejas, golosinas y costumbres, para todo
// Latinoamérica (sin precios ni monedas de un país). Cada escena: una foto real SIN derechos (solo CC0 o dominio público,
// de Wikimedia Commons u Openverse) o un dibujo propio en SVG, el nombre y una frase narrada.
// Datos: data/nostalgia/objetos.json · créditos: data/nostalgia/creditos.json · imágenes: assets/nostalgia/{fotos,dibujos}
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from '@napi-rs/canvas';

export const id = 'recuerdas';
export const mezclable = false;
export const conRespuesta = false;
export const formato = {
  titulo: '¿Lo recuerdas?',
  tema: 'nostalgia',
  n: 8,
  lineas: [{ texto: '¿LO', size: 130 }, { texto: 'RECUERDAS?', size: 130, color: 'acento' }, { texto: 'Solo si creciste en los 2000 👀', size: 54, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['📼', '💿', '📟', '🎮', '💾'],
  voz: 'Si recuerdas estas cosas, creciste en los dos mil.',
  cierre: ['¿CUÁL EXTRAÑAS MÁS?', 'Compártelo con quien lo vivió contigo 👇', 'Compártelo con alguien que lo vivió contigo.'],
  descripcion: '📼 ¿Lo recuerdas? Cosas que solo entiende quien creció en los 2000. ¿Cuál extrañas más? Compártelo con quien lo vivió contigo 👇',
  tags: ['nostalgia', 'dosmil', 'infancia', 'recuerdos', 'generacion2000', 'losdosmil'],
  cta: 'Compártelo con quien lo vivió contigo 👇'
};

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../../..');
const DATOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/nostalgia/objetos.json'), 'utf8'));
const CREDITOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/nostalgia/creditos.json'), 'utf8'));
const CAT = { internet: '💻 INTERNET', tecnologia: '📟 TECNOLOGÍA', juguete: '🪀 JUGUETES', golosina: '🍬 GOLOSINAS', escuela: '✏️ ESCUELA', costumbres: '🏠 COSTUMBRES' };
const imagenDe = (o) => {
  const foto = path.join(RAIZ, 'assets/nostalgia/fotos', `${o.id}.jpg`), dib = path.join(RAIZ, 'assets/nostalgia/dibujos', `${o.id}.svg`);
  return fs.existsSync(foto) ? { archivo: foto, foto: true } : fs.existsSync(dib) ? { archivo: dib, foto: false } : null;
};
const corto = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
// Licencia abreviada para la pantalla: «CC BY-SA 4.0», «Dominio público»…
const lic = (l) => (/public domain|^pd/i.test(l) ? 'Dominio público' : l);

// Intro y cierre en broma, distintos en cada video (2026-12-05): [intro en pantalla, voz de la intro, cierre en pantalla, voz del cierre]
const CHISTES = [
  ['Si recuerdas esto, ya te duele la rodilla 🦵', 'Si recuerdas esto, ya te duele la rodilla.', 'Envíaselo a quien ya le duele la rodilla 🦵', 'Envíaselo a quien ya le duele la rodilla.'],
  ['Si te acuerdas de esto, ya se te empezó a caer el pelo 👨‍🦲', 'Si te acuerdas de esto, es porque ya se te empezó a caer el pelo.', 'Mándaselo a tu amigo que ya se está quedando pelón 👨‍🦲', 'Mándaselo a tu amigo que ya se está quedando pelón.'],
  ['Si sabes qué es esto, ya dices «en mis tiempos» 👴', 'Si sabes qué es esto, ya dices en mis tiempos.', 'Envíaselo a quien todavía dice «en mis tiempos» 👴', 'Envíaselo a quien todavía dice en mis tiempos.'],
  ['Si recuerdas esto, ya te truena la espalda al levantarte 🔧', 'Si recuerdas esto, ya te truena la espalda al levantarte.', 'Mándaselo a quien le truena la espalda 🔧', 'Mándaselo a quien le truena todo al levantarse.'],
  ['Si te acuerdas de esto, ya te duermes viendo tele 😴', 'Si te acuerdas de esto, ya te duermes viendo la tele.', 'Envíaselo a quien se duerme viendo una película 😴', 'Envíaselo a quien se duerme a los diez minutos de la película.'],
  ['Si reconoces esto, en la tienda ya te dicen «señor» o «señora» 🙃', 'Si reconoces esto, en la tienda ya te dicen señor o señora.', 'Mándaselo a quien ya le dicen «señor» o «señora» 🙃', 'Mándaselo a quien ya le dicen señor o señora.'],
  ['Si recuerdas esto, ya te emociona más una olla que una fiesta 🍲', 'Si recuerdas esto, ya te emociona más una olla nueva que una fiesta.', 'Envíaselo a quien prefiere dormir que salir de fiesta 🍲', 'Envíaselo a quien ya prefiere dormir que salir de fiesta.'],
  ['Si te acuerdas de esto, una desvelada ya te dura tres días 🥱', 'Si te acuerdas de esto, una desvelada ya te dura tres días.', 'Mándaselo a quien se desvela una vez y sufre toda la semana 🥱', 'Mándaselo a quien se desvela una noche y sufre toda la semana.'],
  ['Si sabes qué es esto, ya tienes una silla favorita 🪑', 'Si sabes qué es esto, ya tienes tu silla favorita.', 'Envíaselo a quien ya tiene su silla favorita 🪑', 'Envíaselo a quien ya tiene su silla favorita y nadie se la puede quitar.'],
  ['Si recuerdas esto, ya haces ruido al sentarte 😮‍💨', 'Si recuerdas esto, ya haces ruido al sentarte.', 'Mándaselo a quien hace «ay» cada vez que se sienta 😮‍💨', 'Mándaselo a quien dice ay cada vez que se sienta.'],
  ['Si te acuerdas de esto, ya te acuestas a las 9 y feliz 🛌', 'Si te acuerdas de esto, ya te acuestas a las nueve y feliz.', 'Envíaselo a quien ya se duerme a las 9 🛌', 'Envíaselo a quien ya se duerme a las nueve de la noche.'],
  ['Si recuerdas esto, ya lees con el celular lejos 👓', 'Si recuerdas esto, ya lees con el celular bien lejos de la cara.', 'Mándaselo a quien ya aleja el celular para leer 👓', 'Mándaselo a quien ya aleja el celular para poder leer.'],
  ['Si sabes qué es esto, ya no aguantas la música a todo volumen 🔉', 'Si sabes qué es esto, ya le pides a todos que bajen la música.', 'Envíaselo a quien ya pide que le bajen a la música 🔉', 'Envíaselo a quien ya pide que le bajen a la música.'],
  ['Si te acuerdas de esto, ya te cuesta adivinar la edad de los jóvenes 🤷', 'Si te acuerdas de esto, para ti todos los jóvenes ya tienen doce años.', 'Mándaselo a quien ya ve a todos los jóvenes como niños 🤷', 'Mándaselo a quien ya ve a todos los jóvenes como niños.']
];
export function variante(h) {
  const [intro, vozIntro, cierre, vozCierre] = h.azar(CHISTES);
  return {
    lineas: [formato.lineas[0], formato.lineas[1], { texto: intro, size: 54, color: 'rgba(255,255,255,0.9)' }],
    voz: vozIntro,
    cierre: ['¿CUÁL EXTRAÑAS MÁS?', cierre, vozCierre],
    descripcion: `📼 ${intro} ¿Cuál extrañas más? ${cierre}`
  };
}

let ultimas = [];
export function crear(nivel, usados, h) {
  // Con imagen, sin repetir (del historial ni del mismo video) y sin dos seguidas de la misma categoría
  let lista = DATOS.filter((o) => imagenDe(o) && !usados.has(o.id));
  if (lista.length < 8) lista = DATOS.filter((o) => imagenDe(o) && !ultimas.includes(o.id)); // ya salieron todas: se reinicia
  const otraCat = lista.filter((o) => o.cat !== DATOS.find((x) => x.id === ultimas.at(-1))?.cat);
  const o = h.azar(otraCat.length ? otraCat : lista);
  ultimas = [...ultimas, o.id].slice(-8);
  const img = imagenDe(o), c = img.foto ? CREDITOS[o.id] : null;
  return {
    id: o.id, cat: o.cat, piensa: 4, sinReloj: true, etiqueta: CAT[o.cat] || '📼 LOS 2000',
    voz: `${o.nombre.replace(/[«»]/g, "")}. ${o.linea}`, nombre: o.nombre, linea: o.linea, imagenObj: img.archivo, esFoto: img.foto,
    credito: c ? `Foto sin derechos (${c.licencia})${c.autor && c.autor !== 'desconocido' ? ` · ${corto(c.autor, 30)}` : ''}` : '',
    creditoLargo: c ? `${o.nombre}: ${c.autor} (${c.licencia}), ${c.fuente}` : '',
    sonidos: [[0, 'whoosh'], [2.6, 'pop']]
  };
}

// Texto extra para la descripción del post: los créditos de las fotos que salieron
export function extraTexto(rondas) {
  const cs = rondas.map((e) => e.creditoLargo).filter(Boolean);
  return cs.length ? `\n\n📷 Fotos sin derechos de autor (CC0 o dominio público):\n${cs.join('\n')}` : '';
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, back, ease, escala, alfa, fit, bloque, wrap } = A;
  const im = e.imgObj, cx = W / 2, cy = 730, lado = 600;
  // La imagen: foto como polaroid un poco ladeada que se acerca despacio; el dibujo flota
  const s = back((lt - 0.05) / 0.45);
  if (im && s > 0.01) {
    escala(ctx, s, cx, cy, () => {
      ctx.save(); ctx.translate(cx, cy);
      if (e.esFoto) {
        ctx.rotate(((e.idx % 2 ? 1 : -1) * 2.2 * Math.PI) / 180);
        const m = 26, abajo = 70;
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
        ctx.fillStyle = '#fbf8f1'; ctx.fillRect(-lado / 2 - m, -lado / 2 - m, lado + 2 * m, lado + m + abajo);
        ctx.shadowColor = 'transparent';
        ctx.beginPath(); ctx.rect(-lado / 2, -lado / 2, lado, lado); ctx.clip();
        const z = 1.04 + 0.06 * Math.min(1, lt / 6), k = Math.max(lado / im.width, lado / im.height) * z;
        ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
      } else {
        const f = 1 + 0.025 * Math.sin(lt * 2.2), k = Math.min(lado / im.width, lado / im.height) * 1.3 * f;
        ctx.translate(0, -8 * Math.sin(lt * 1.6));
        ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
      }
      ctx.restore();
    });
  }
  // Nombre y frase
  const a = ease((lt - 0.35) / 0.35);
  alfa(ctx, a);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let k = 76; ctx.font = font(400, k, BLACK); while (ctx.measureText(e.nombre).width > W - 120 && k > 40) { k -= 2; ctx.font = font(400, k, BLACK); }
  ctx.fillStyle = '#fff'; ctx.fillText(e.nombre, cx, 1215);
  const ls = fit(ctx, e.linea, W - 180, 150, { from: 46, to: 32, peso: 600 });
  ctx.fillStyle = e.tema.acento; bloque(ctx, ls, cx, 1268, 150);
  alfa(ctx, 1);
  // Sello «¿LO RECUERDAS?» a los 2,6 s
  const t = lt - 2.6;
  if (t > 0) {
    const sc = back(t / 0.3), y = 1630;
    escala(ctx, sc, cx, y, () => {
      ctx.font = font(400, 66, BLACK); const w = ctx.measureText('¿LO RECUERDAS? 👀').width + 80;
      caja(ctx, (W - w) / 2, y - 58, w, 116, 58, '#7b4bb7', '#fff', 5);
      ctx.fillStyle = '#fff'; ctx.fillText('¿LO RECUERDAS? 👀', cx, y + 4);
    });
  }
}

// ---------- Cara propia (2026-12-05): una tele de tubo con look de cinta VHS ----------
// Cada recuerdo es un «canal» de la tele; entre uno y otro, estática y rayas de tracking. Arriba, el contador de la
// videocasetera; en la tele, una cinta de papel escrita a mano con la categoría; abajo, el nombre con el corrimiento de
// color del VHS y la frase como subtítulo amarillo de DVD. El motor no dibuja fondo ni cabecera (e.propio).
export const pantalla = dibujarTodo;
const OSD = '"IBM Plex Mono", monospace', MANO = 'Kalam, "IBM Plex Sans", sans-serif';
const COLOR = { internet: '#3b82f6', tecnologia: '#14b8a6', juguete: '#f97316', golosina: '#ec4899', escuela: '#eab308', costumbres: '#a855f7' };
const NOMBRE_CAT = { internet: 'Internet', tecnologia: 'Tecnología', juguete: 'Juguetes', golosina: 'Golosinas', escuela: 'Escuela', costumbres: 'Costumbres' };
const TV = { x: 100, y: 380, w: 880, h: 800 }, PAN = { x: 160, y: 440, w: 760, h: 590 };
const MARCA_TXT = '@potterplay';
let RUIDO = null, RAYAS = null, BUF = null;
function texturas(W, H) {
  if (RUIDO) return;
  RUIDO = Array.from({ length: 6 }, () => {
    const c = createCanvas(190, 148), x = c.getContext('2d'), d = x.createImageData(190, 148);
    for (let i = 0; i < d.data.length; i += 4) { const v = (Math.random() * 255) | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  });
  RAYAS = createCanvas(W, H); const r = RAYAS.getContext('2d'); r.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < H; y += 4) r.fillRect(0, y, W, 2);
  BUF = createCanvas(PAN.w, PAN.h);
}
const ruido = (t) => RUIDO[Math.floor(t * 24) % RUIDO.length];
const reloj = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t) % 60).padStart(2, '0')}`;
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const sombraOSD = (ctx) => { ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 3; };
const sinSombra = (ctx) => { ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; ctx.shadowBlur = 0; };

function dibujarTodo(ctx, e, lt, t, A) {
  const { W, H } = A; texturas(W, H);
  const color = COLOR[e.cat] || '#ff4fa3';
  // Pared oscura con el brillo de la tele
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d1430'); g.addColorStop(1, '#09060f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const bri = ctx.createRadialGradient(W / 2, 760, 50, W / 2, 760, 900); bri.addColorStop(0, hexA(color, 0.38)); bri.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = bri; ctx.fillRect(0, 0, W, H);
  osdArriba(ctx, t, A);
  tele(ctx, e, lt, t, A, color);
  if (e.tipo === 'intro') abajoIntro(ctx, e, A);
  else if (e.tipo === 'cierre') abajoCierre(ctx, e, A);
  else abajoRecuerdo(ctx, e, lt, A);
  // Grano y rayas de todo el cuadro, y viñeta
  ctx.globalAlpha = 0.05; ctx.imageSmoothingEnabled = false; ctx.drawImage(ruido(t + 0.5), 0, 0, W, H); ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 0.35; ctx.drawImage(RAYAS, 0, 0); ctx.globalAlpha = 1;
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
// Arriba: «▶ PLAY» con el contador de la cinta, y la marca
function osdArriba(ctx, t, A) {
  ctx.textBaseline = 'middle'; ctx.font = `400 44px ${OSD}`; sombraOSD(ctx);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(72, 212); ctx.lineTo(102, 230); ctx.lineTo(72, 248); ctx.closePath(); ctx.fill(); ctx.fillText(`PLAY  ${reloj(t)}`, 120, 230);
  ctx.textAlign = 'right'; ctx.font = `400 36px ${OSD}`; ctx.fillText(MARCA_TXT, A.W - 70, 232);
  sinSombra(ctx);
}
// La tele: mueble beige de plástico, antenas, perillas y la pantalla curva
function tele(ctx, e, lt, t, A, color) {
  const { x, y, w, h } = TV;
  ctx.strokeStyle = '#c9c4ba'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const [ax, ay] of [[330, 300], [770, 285]]) { ctx.beginPath(); ctx.moveTo(540, y + 10); ctx.lineTo(ax, ay); ctx.stroke(); ctx.fillStyle = '#e8e4dc'; ctx.beginPath(); ctx.arc(ax, ay, 12, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#3a3542'; ctx.beginPath(); ctx.ellipse(540, y + 8, 70, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  const m = ctx.createLinearGradient(0, y, 0, y + h); m.addColorStop(0, '#e2dccf'); m.addColorStop(1, '#a9a193');
  ctx.fillStyle = m; ctx.beginPath(); ctx.roundRect(x, y, w, h, 48); ctx.fill(); sinSombra(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 46); ctx.stroke();
  ctx.fillStyle = '#4a4552'; ctx.beginPath(); ctx.roundRect(PAN.x - 24, PAN.y - 24, PAN.w + 48, PAN.h + 48, 60); ctx.fill();
  // Panel de abajo: rejilla del parlante, perillas y el foco rojo
  const py = PAN.y + PAN.h + 40;
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(640, py + 14 + i * 15); ctx.lineTo(760, py + 14 + i * 15); ctx.stroke(); }
  for (const [kx, r, ang] of [[830, 30, -0.8], [910, 24, 2.1]]) {
    ctx.fillStyle = '#5b5562'; ctx.beginPath(); ctx.arc(kx, py + 52, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8d2c6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(kx, py + 52); ctx.lineTo(kx + r * 0.7 * Math.cos(ang), py + 52 + r * 0.7 * Math.sin(ang)); ctx.stroke();
  }
  ctx.fillStyle = Math.sin(t * 3) > -0.6 ? '#ff3b3b' : '#7a1f1f'; ctx.beginPath(); ctx.arc(605, py + 52, 8, 0, Math.PI * 2); ctx.fill();
  // Cinta de papel escrita a mano (la categoría o el nombre de la cinta)
  const etiqueta = e.tipo === 'intro' ? 'Cinta: los 2000 · lado A' : e.tipo === 'cierre' ? 'Fin de la cinta' : NOMBRE_CAT[e.cat] || 'Los 2000';
  ctx.save(); ctx.translate(370, py + 52); ctx.rotate(-0.025);
  let k = 46; ctx.font = `700 ${k}px ${MANO}`; const ew = Math.min(500, ctx.measureText(etiqueta).width + 70);
  ctx.fillStyle = '#f6eed7'; ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3; ctx.fillRect(-ew / 2, -38, ew, 76); sinSombra(ctx);
  ctx.fillStyle = hexA(color, 0.9); ctx.fillRect(-ew / 2, -38, 12, 76);
  ctx.fillStyle = '#1e2a5a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  while (ctx.measureText(etiqueta).width > ew - 50 && k > 28) { k -= 2; ctx.font = `700 ${k}px ${MANO}`; }
  ctx.fillText(etiqueta, 6, 4); ctx.restore();
  pantallaTele(ctx, e, lt, t, A, color);
}
function pantallaTele(ctx, e, lt, t, A, color) {
  const b = BUF.getContext('2d'), { w, h } = PAN;
  b.save(); b.clearRect(0, 0, w, h);
  if (e.tipo === 'intro') contenidoIntro(b, e, t, A);
  else if (e.tipo === 'cierre') contenidoCierre(b, e, A);
  else contenidoRecuerdo(b, e, lt, A, color);
  b.restore();
  // Cambio de canal: estática y rayas corridas al empezar cada escena (la portada sale limpia)
  const glitch = e.portada ? 0 : Math.max(0, 1 - lt / 0.4);
  ctx.save(); ctx.beginPath(); ctx.roundRect(PAN.x, PAN.y, w, h, 46); ctx.clip();
  ctx.fillStyle = '#000'; ctx.fillRect(PAN.x, PAN.y, w, h);
  // Apagado de la tele al final del cierre: la imagen se aplasta en una línea y luego en un punto
  const apaga = e.tipo === 'cierre' ? Math.max(0, 1 - (e.dur - lt) / 0.7) : 0;
  if (apaga > 0) {
    const sy = Math.max(0.006, 1 - apaga * 1.6), sx = apaga > 0.62 ? Math.max(0, 1 - (apaga - 0.62) / 0.38) : 1;
    ctx.drawImage(BUF, PAN.x + (w * (1 - sx)) / 2, PAN.y + (h * (1 - sy)) / 2, w * sx, h * sy);
    ctx.fillStyle = `rgba(255,255,255,${0.8 * apaga})`; ctx.fillRect(PAN.x + (w * (1 - sx)) / 2, PAN.y + h / 2 - 3, w * sx, 6);
  } else if (glitch > 0) {
    for (let y = 0; y < h; y += 24) { const r = Math.abs(Math.sin(y * 12.9898 + Math.floor(t * 30) * 78.233) * 43758.5453) % 1; ctx.drawImage(BUF, 0, y, w, 24, PAN.x + (r - 0.5) * 120 * glitch, PAN.y + y, w, 24); }
    ctx.globalAlpha = 0.85 * glitch; ctx.imageSmoothingEnabled = false; ctx.drawImage(ruido(t), PAN.x, PAN.y, w, h); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1;
  } else ctx.drawImage(BUF, PAN.x, PAN.y);
  // Rayas de la pantalla, sombra de los bordes curvos y brillo del vidrio
  ctx.globalAlpha = 0.9; ctx.drawImage(RAYAS, PAN.x, PAN.y, w, h, PAN.x, PAN.y, w, h); ctx.globalAlpha = 1;
  const v = ctx.createRadialGradient(PAN.x + w / 2, PAN.y + h / 2, h * 0.35, PAN.x + w / 2, PAN.y + h / 2, h * 0.85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v; ctx.fillRect(PAN.x, PAN.y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.ellipse(PAN.x + w * 0.3, PAN.y + h * 0.2, w * 0.42, h * 0.24, -0.35, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// Letras de la tele (verde, como el menú de los televisores viejos)
function osdTele(b, texto, x, y, align = 'left', size = 40, color = '#8dff7a') {
  b.font = `400 ${size}px ${OSD}`; b.textAlign = align; b.textBaseline = 'middle';
  b.fillStyle = 'rgba(0,0,0,0.75)'; b.fillText(texto, x + 3, y + 3); b.fillStyle = color; b.fillText(texto, x, y);
}
// Título con el corrimiento de color del VHS (rojo y cian a los lados)
function tituloVHS(c, texto, x, y, maxW, size, A, color = '#fff') {
  let k = size; c.font = A.font(400, k, A.BLACK); while (c.measureText(texto).width > maxW && k > 30) { k -= 2; c.font = A.font(400, k, A.BLACK); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(255,40,90,0.85)'; c.fillText(texto, x - 5, y + 1); c.fillStyle = 'rgba(40,220,255,0.85)'; c.fillText(texto, x + 5, y - 1);
  c.fillStyle = color; c.fillText(texto, x, y);
}
function contenidoIntro(b, e, t, A) {
  const { w, h } = PAN;
  b.globalAlpha = 0.5; b.imageSmoothingEnabled = false; b.drawImage(ruido(t), 0, 0, w, h); b.imageSmoothingEnabled = true; b.globalAlpha = 1;
  b.fillStyle = 'rgba(20,8,40,0.55)'; b.fillRect(0, 0, w, h);
  const [l1, l2] = e.lineas || [];
  tituloVHS(b, (l1?.texto || '¿LO').toUpperCase(), w / 2, h * 0.36, w - 80, 150, A);
  tituloVHS(b, (l2?.texto || 'RECUERDAS?').toUpperCase(), w / 2, h * 0.62, w - 70, 130, A, '#ffd23f');
  osdTele(b, 'CH 00', 34, 44); osdTele(b, 'AV', w - 34, 44, 'right');
}
function contenidoCierre(b, e, A) {
  const { w, h } = PAN, barras = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
  barras.forEach((c, i) => { b.fillStyle = c; b.fillRect((i * w) / 7, 0, w / 7 + 1, h); });
  b.fillStyle = 'rgba(10,6,20,0.62)'; b.fillRect(0, 0, w, h);
  const l1 = e.lineas?.[0]?.texto || '¿CUÁL EXTRAÑAS MÁS?', pal = l1.split(' '), mitad = Math.ceil(pal.length / 2);
  tituloVHS(b, pal.slice(0, mitad).join(' '), w / 2, h * 0.4, w - 80, 104, A);
  tituloVHS(b, pal.slice(mitad).join(' '), w / 2, h * 0.6, w - 80, 104, A, '#ffd23f');
  osdTele(b, 'STOP', 34, 44);
}
function contenidoRecuerdo(b, e, lt, A, color) {
  const { w, h } = PAN, im = e.imgObj;
  if (e.esFoto && im) {
    const p = Math.min(1, lt / 6), k = Math.max(w / im.width, h / im.height) * (1.03 + 0.07 * p);
    b.drawImage(im, (w - im.width * k) / 2 + (e.idx % 2 ? -1 : 1) * 14 * p, (h - im.height * k) / 2, im.width * k, im.height * k);
    b.fillStyle = 'rgba(255,170,90,0.08)'; b.fillRect(0, 0, w, h); // tono cálido de cinta vieja
  } else {
    const fg = b.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.7); fg.addColorStop(0, hexA(color, 0.95)); fg.addColorStop(1, '#120a22');
    b.fillStyle = fg; b.fillRect(0, 0, w, h);
    b.save(); b.translate(w / 2, h / 2); b.rotate(lt * 0.15); b.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = 0; i < 12; i++) { b.beginPath(); b.moveTo(0, 0); b.arc(0, 0, w, (i * Math.PI) / 6, (i * Math.PI) / 6 + Math.PI / 12); b.closePath(); b.fill(); }
    b.restore();
    if (im) {
      const s = A.back((lt - 0.1) / 0.45), f = 1 + 0.025 * Math.sin(lt * 2.2), k = Math.min((w * 0.72) / im.width, (h * 0.74) / im.height) * f * Math.max(0, s);
      if (k > 0) b.drawImage(im, w / 2 - (im.width * k) / 2, h / 2 - 10 - (im.height * k) / 2 - 8 * Math.sin(lt * 1.6), im.width * k, im.height * k);
    }
  }
  osdTele(b, `CH ${String((e.idx ?? 0) + 1).padStart(2, '0')}`, 34, 44);
  osdTele(b, `${(e.idx ?? 0) + 1}/${e.total || 8}`, w - 34, 44, 'right', 34, '#ffffff');
  // «¿LO RECUERDAS?» aparece a los 2,6 s en la parte de abajo de la pantalla
  const rt = lt - 2.6;
  if (rt > 0) {
    const s = A.back(rt / 0.3); b.save(); b.translate(w / 2, h - 66); b.scale(s, s);
    b.font = A.font(400, 50, A.BLACK); const tw = b.measureText('¿LO RECUERDAS?').width + 110;
    b.fillStyle = '#ffd23f'; b.beginPath(); b.roundRect(-tw / 2, -40, tw, 80, 14); b.fill();
    b.fillStyle = '#e8262b'; b.beginPath(); b.arc(-tw / 2 + 36, 0, 12, 0, Math.PI * 2); b.fill();
    b.fillStyle = '#141414'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('¿LO RECUERDAS?', 18, 3); b.restore();
  }
}
// Debajo de la tele
const Y_ABAJO = TV.y + TV.h + 70;
function subtitulo(ctx, texto, cy, maxH, A, { from = 46, to = 32, color = '#ffd23f' } = {}) {
  const f = A.fit(ctx, texto, A.W - 160, maxH, { from, to, peso: 600 });
  ctx.font = A.font(600, f.size); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const top = cy - (f.lines.length * f.lh) / 2 + f.size * 0.86;
  f.lines.forEach((l, i) => { ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(l, A.W / 2, top + i * f.lh); ctx.fillStyle = color; ctx.fillText(l, A.W / 2, top + i * f.lh); });
}
function abajoRecuerdo(ctx, e, lt, A) {
  const a = A.ease((lt - 0.3) / 0.35); if (a <= 0) return;
  ctx.globalAlpha = a;
  tituloVHS(ctx, e.nombre.toUpperCase(), A.W / 2, Y_ABAJO + (1 - a) * 30, A.W - 120, 74, A);
  subtitulo(ctx, e.linea, Y_ABAJO + 120, 140, A);
  if (e.credito) { ctx.font = `400 24px ${OSD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText(e.credito, A.W / 2, Y_ABAJO + 225); }
  ctx.globalAlpha = 1;
}
function abajoIntro(ctx, e, A) {
  subtitulo(ctx, e.lineas?.[2]?.texto || 'Solo si creciste en los 2000 👀', Y_ABAJO + 20, 130, A, { from: 60, to: 40, color: '#ffffff' });
}
function abajoCierre(ctx, e, A) {
  subtitulo(ctx, e.lineas?.[1]?.texto || formato.cta, Y_ABAJO + 10, 130, A, { from: 54, to: 38, color: '#ffd23f' });
  subtitulo(ctx, e.lineas?.[2]?.texto || `Sigue a ${MARCA_TXT}`, Y_ABAJO + 125, 70, A, { from: 40, to: 30, color: '#ffffff' });
}
