// Videos de quiz y curiosidades (sin IA): cada video es una lista de escenas (intro, dato, pregunta, bandera, cierre)
// dibujadas con canvas, con sonidos y una melodía de dominio público sintetizados aquí, y codificadas con ffmpeg.
// Lo usa scripts/curiosidades-video.mjs. Formato Reels: 1080×1920; lo importante queda entre y = 170 y 1430, fuera
// de la zona que tapan la descripción y los botones de Facebook.
import { MARCA } from './marca.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { wavBuffer } from '../bounce.mjs';
import { midiFreq } from '../../src/melodias.js';
import { TEMAS } from './tarjetas.mjs';
import { tituloVisual, marcaVisual, insigniaNivel } from './retos-visuales.mjs';
import { escritorio, gancho as ganchoDebate } from './debate.mjs';
import { nivelar } from './motor2d/volumen.mjs';
import { pistaMusical } from './musica.mjs';
import { dibujarMaquina, fondoFabrica } from './maquinas.mjs';
import { cargarObjetos } from './objetos3d.mjs';
import { narrar } from './voz.mjs';
import { banderaCanvas, variante, dibujarSilueta } from './geo-retos.mjs';
import { RETOS } from './retos/index.mjs';
import * as FX from './efectos.mjs';
import { tiempoArranque, VOZ_CPS } from './arranque.mjs';

export const W = 1080, H = 1920;
const SR = 44100, FPS = 30;
const SANS = '"IBM Plex Sans", "STIX Two Text", system-ui, sans-serif', BLACK = '"Archivo Black", Impact, sans-serif';
const VERDE = '#2fbf71', ROJO = '#ff5a5f';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// Opacidad de la escena (FADE es el fundido de salida)
let TAPA_SELLO = false; // el remate de la mitad ocupa el lugar del sello
let FADE = 1, SOMBRA = false, SIN_RELOJ = false, RELOJ_TOTAL = 0;
const alfa = (ctx, v) => { ctx.globalAlpha = clamp(v) * FADE; };
const ease = (x) => 1 - (1 - clamp(x)) ** 3;
const back = (x) => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

// ---------- texto ----------
let EMOJI = '';
const font = (peso, size, fam = SANS) => `${peso} ${size}px ${fam}${EMOJI}`;
function wrap(ctx, text, maxW) {
  const out = [];
  for (const par of String(text).split('\n')) {
    let cur = '';
    for (const w of par.split(/\s+/).filter(Boolean)) { const t = cur ? `${cur} ${w}` : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
    out.push(cur);
  }
  return out;
}
// El tamaño más grande con el que el texto cabe en la caja (se calcula una vez por texto y caja)
const cacheFit = new Map();
function fit(ctx, text, maxW, maxH, { from = 80, to = 34, peso = 700, fam = SANS, lh = 1.2, parejo = false } = {}) {
  const k = [text, maxW, maxH, from, to, peso, fam, parejo].join('|');
  if (cacheFit.has(k)) return cacheFit.get(k);
  let r;
  for (let s = from; s >= to; s -= 2) {
    ctx.font = font(peso, s, fam); const lines = wrap(ctx, text, maxW);
    if (lines.length * s * lh <= maxH && lines.every((l) => ctx.measureText(l).width <= maxW)) { r = { size: s, lines }; break; }
  }
  if (!r) { ctx.font = font(peso, to, fam); r = { size: to, lines: wrap(ctx, text, maxW) }; }
  // parejo: líneas de largo parecido (que no quede una palabra sola abajo)
  if (parejo && r.lines.length > 1) {
    ctx.font = font(peso, r.size, fam); const n = r.lines.length;
    for (let w = maxW - 20; w > maxW * 0.4; w -= 20) { const l = wrap(ctx, text, w); if (l.length > n || l.some((x) => ctx.measureText(x).width > maxW)) break; r.lines = l; }
  }
  r.lh = r.size * lh; r.peso = peso; r.fam = fam; cacheFit.set(k, r);
  return r;
}
// Texto centrado en una caja (cx, y0..y0+h)
function bloque(ctx, f, cx, y0, h, color = '#fff') {
  ctx.font = font(f.peso, f.size, f.fam); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (SOMBRA) { ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 3; }
  const top = y0 + (h - f.lines.length * f.lh) / 2 + f.size * 0.86;
  f.lines.forEach((l, i) => ctx.fillText(l, cx, top + i * f.lh));
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
}
// Caja de texto: translúcida clara sobre los fondos de color, oscura sobre video
const panel = (e) => e.fondo || e.imgFondo ? 'rgba(0,0,0,0.52)' : 'rgba(255,255,255,0.09)';
// Velo sobre el video: más oscuro arriba y abajo, donde van el texto y la interfaz de Facebook
function velo(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.3, 'rgba(0,0,0,0.30)'); g.addColorStop(0.7, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// Imagen que cubre un rectángulo (recortada al centro), dentro de un marco redondeado
function cubrir(ctx, img, x, y, w, h, r) {
  const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.clip(); ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); ctx.restore();
}
// Imagen de fondo a pantalla completa con un zoom lento (arte oficial de GTA VI, por ejemplo) y su crédito
function fondoImagen(ctx, img, lt, dur, sentido = 1) {
  const p = clamp(lt / Math.max(1, dur)), z = 1.04 + 0.1 * p, k = Math.max(W / img.width, H / img.height) * z, iw = img.width * k, ih = img.height * k;
  ctx.drawImage(img, (W - iw) / 2 + sentido * 30 * (p - 0.5), (H - ih) / 2, iw, ih);
}
function credito(ctx, texto) {
  ctx.save(); ctx.font = font(600, 26); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(texto).width + 28; ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.roundRect(60, 1452, w, 44, 22); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(texto, 74, 1475); ctx.restore();
}
function caja(ctx, x, y, w, h, r, fill, stroke, lw = 4) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function emoji(ctx, e, x, y, size) {
  ctx.font = `${size}px ${EMOJI ? EMOJI.slice(2) : 'sans-serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  ctx.fillText(e, x, y);
}
// Escala alrededor de un punto
function escala(ctx, s, x, y, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); fn(); ctx.restore(); }

// ---------- fondo, barra de progreso y marca ----------
function fondo(ctx, tema, t) {
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, tema.a); g.addColorStop(1, tema.b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Círculos concéntricos que laten (el sello de CirculArte)
  ctx.lineWidth = 3;
  for (let k = 0, r = 90; r < 1100; r += 75, k++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.035 + 0.025 * Math.sin(t * 2 - k * 0.6) ** 2})`;
    ctx.beginPath(); ctx.arc(W * 0.92, H * 0.12, r, 0, Math.PI * 2); ctx.stroke();
  }
  // Una cadena de epiciclos girando abajo a la izquierda
  const cx = W * 0.12, cy = H * 0.9, r1 = 150, r2 = 70, r3 = 32, a1 = t * 0.7, a2 = -t * 1.9, a3 = t * 3.1;
  const p1 = [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1)], p2 = [p1[0] + r2 * Math.cos(a2), p1[1] + r2 * Math.sin(a2)], p3 = [p2[0] + r3 * Math.cos(a3), p2[1] + r3 * Math.sin(a3)];
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 3;
  for (const [x, y, r] of [[cx, cy, r1], [...p1, r2], [...p2, r3]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(...p1); ctx.lineTo(...p2); ctx.lineTo(...p3); ctx.stroke();
  ctx.fillStyle = tema.acento; ctx.beginPath(); ctx.arc(...p3, 7, 0, Math.PI * 2); ctx.fill();
}
// lt: segundos desde que empezó la escena (la parte nueva late y el contador entra con un golpe) · claro: sobre fondo claro
function cabecera(ctx, tema, idx, total, avance, { lt = 9, claro = false, y = 172 } = {}) {
  // Barra por partes (como las historias): las pasadas llenas, la actual avanzando con la punta encendida. La última, en rojo
  const x0 = 70, x1 = W - 70, gap = 10, w = (x1 - x0 - gap * (total - 1)) / total, ultima = total > 2 && idx === total - 1;
  const acento = claro ? '#d92b3a' : tema.acento, h = 16;
  for (let i = 0; i < total; i++) {
    const x = x0 + i * (w + gap), golpe = i === idx - 1 ? Math.max(0, 1 - lt / 0.45) : 0;
    caja(ctx, x, y, w, h, h / 2, claro ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.22)');
    const f = i < idx ? 1 : i === idx ? clamp(avance) : 0;
    if (f > 0) caja(ctx, x, y - 5 * golpe, Math.max(h, w * f), h + 10 * golpe, h / 2 + 5 * golpe, golpe > 0.3 ? '#fff' : i === idx && ultima ? ROJO : acento);
    if (i === idx && f > 0) { ctx.fillStyle = claro ? '#111' : '#fff'; ctx.beginPath(); ctx.arc(x + Math.max(h, w * f) - h / 2, y + h / 2, h / 2 + 3 + 1.5 * Math.sin(lt * 9), 0, Math.PI * 2); ctx.fill(); }
  }
  if (!claro) marca(ctx, tema, 235);
  if (idx >= 0) {
    const s = 1 + 0.5 * Math.max(0, 1 - lt / 0.3);
    escala(ctx, s, W - 110, y + 68, () => { ctx.font = font(400, claro ? 42 : 50, BLACK); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = ultima ? ROJO : claro ? '#555' : '#fff'; ctx.fillText(`${idx + 1}/${total}`, W - 70, y + 68); });
  }
}
function marca(ctx, tema, y) {
  ctx.strokeStyle = tema.acento; ctx.lineWidth = 3;
  for (const r of [7, 13, 19]) { ctx.beginPath(); ctx.arc(92, y + 5, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.font = font(400, 34, BLACK); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillText(MARCA, 124, y + 6);
}
// Etiqueta tipo píldora (formato de la pregunta)
function pildora(ctx, texto, y, tema, s = 1) {
  ctx.font = font(400, 42, BLACK); for (let t = 42; ctx.measureText(texto).width > W - 200 && t > 26;) ctx.font = font(400, (t -= 2), BLACK); // que nunca se salga de la pantalla
  const w = ctx.measureText(texto).width + 70;
  escala(ctx, s, W / 2, y + 40, () => {
    caja(ctx, (W - w) / 2, y, w, 80, 40, tema.acento);
    ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, W / 2, y + 43);
  });
}
// Cuenta atrás: un círculo que se vacía con el número en el centro
function reloj(ctx, cx, cy, r, restante, total, tema) {
  if (SIN_RELOJ) return;
  const f = clamp(restante / (RELOJ_TOTAL || total), 0, 0.9999), urge = restante <= 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = urge ? ROJO : tema.acento; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke(); ctx.lineCap = 'butt';
  // Los dos últimos segundos aprietan: el número golpea más y un anillo rojo sale del reloj
  const n = Math.max(1, Math.ceil(restante - 1e-6)), u = 1 - (restante % 1 || 1), pulso = 1 + (urge ? 0.24 : 0.12) * u;
  if (urge && restante > 0) { ctx.strokeStyle = `rgba(255,90,95,${0.55 * (1 - u)})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, r * (1.08 + 0.45 * u), 0, Math.PI * 2); ctx.stroke(); }
  escala(ctx, pulso, cx, cy, () => { ctx.font = font(400, r * 0.95, BLACK); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), cx, cy + 4); });
}

// ---------- geografía (scripts/lib/geo-retos.mjs) ----------
// Una bandera (imagen ya recortada) dentro de un rectángulo, con sombra y esquinas redondeadas
function dibujarImagen(ctx, img, cx, cy, maxW, maxH, { pixel = 0, zoom = 1, foco = [0.5, 0.5], borde = null, mitad = null } = {}) {
  if (!img) return null;
  const k = Math.min(maxW / img.width, maxH / img.height), h = img.height * k, y = cy - h / 2;
  // mitad: 0 = solo la mitad izquierda, 1 = la derecha (a su tamaño, sin estirar)
  const w = img.width * k * (mitad == null ? 1 : 0.5), x = cx - w / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.clip();
  if (mitad != null) ctx.drawImage(img, mitad * img.width / 2, 0, img.width / 2, img.height, x, y, w, h);
  else if (pixel > 0) {
    // Pixelada: se dibuja en pocos píxeles y se agranda sin suavizar
    const pw = Math.max(2, Math.round(pixel)), ph = Math.max(2, Math.round(pixel * img.height / img.width));
    const tmp = createCanvas(pw, ph); tmp.getContext('2d').drawImage(img, 0, 0, pw, ph);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(tmp, x, y, w, h); ctx.imageSmoothingEnabled = true;
  } else if (zoom > 1.001) {
    // Zoom a un pedacito (foco en proporciones de la bandera)
    const sw = img.width / zoom, sh = img.height / zoom;
    const sx = Math.max(0, Math.min(img.width - sw, foco[0] * img.width - sw / 2)), sy = Math.max(0, Math.min(img.height - sh, foco[1] * img.height - sh / 2));
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  } else ctx.drawImage(img, x, y, w, h);
  ctx.restore();
  if (borde) { ctx.lineWidth = 9; ctx.strokeStyle = borde; ctx.beginPath(); ctx.roundRect(x - 6, y - 6, w + 12, h + 12, 24); ctx.stroke(); }
  return { x, y, w, h };
}
function visualGeo(ctx, e, lt, revela, rt, cy) {
  const g = e.geo, s = back((lt - 0.05) / 0.4), p = clamp(lt / e.piensa);
  escala(ctx, s, W / 2, cy, () => {
    if (g.modo === 'silueta') {
      dibujarSilueta(ctx, g.c, W / 2, cy, 400, { relleno: '#ffffff', borde: e.tema.acento, ancho: 7 });
      if (revela) dibujarImagen(ctx, e.imgGeo, W / 2 + 330, cy - 160, 210, 140);
    } else if (g.modo === 'pixel') dibujarImagen(ctx, e.imgGeo, W / 2, cy, 780, 420, { pixel: revela ? 0 : 5 + 30 * p ** 1.8 });
    else if (g.modo === 'gris') dibujarImagen(ctx, revela ? e.imgGeo : e.imgGris, W / 2, cy, 780, 420);
    else if (g.modo === 'mitad') dibujarImagen(ctx, e.imgGeo, W / 2, cy, 780, 420, { mitad: revela ? null : g.lado });
    else if (g.modo === 'tapada') {
      const r = dibujarImagen(ctx, e.imgGeo, W / 2, cy, 780, 420);
      // Un cuadro «?» tapa el centro (donde van los escudos y las estrellas); al responder se quita
      const a = revela ? 1 - ease(rt / 0.4) : 1;
      if (r && a > 0.01) { alfa(ctx, a); caja(ctx, r.x + r.w * 0.27, r.y + r.h * 0.12, r.w * 0.46, r.h * 0.76, 28, '#0f2a3f', 'rgba(255,255,255,0.5)', 4); ctx.font = font(900, 150); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', r.x + r.w / 2, r.y + r.h / 2 + 6); alfa(ctx, 1); }
    }
    else if (g.modo === 'zoom') dibujarImagen(ctx, e.imgGeo, W / 2, cy, 780, 420, { zoom: revela ? 1 + 3 * (1 - ease(rt / 0.5)) : 9 - 4.5 * ease(p), foco: g.foco });
    else dibujarImagen(ctx, e.imgGeo, W / 2, cy, 780, 420);
  });
}

// La frase del narrador, en una cinta que se llena mientras la dice
function cinta(ctx, frase, y, lt, dice, { acento, claro = false }) {
  const f = fit(ctx, frase, W - 220, 60, { from: 50, to: 30, peso: 400, fam: BLACK });
  ctx.font = font(400, f.size, BLACK); const w = Math.min(W - 120, ctx.measureText(f.lines[0]).width + 70), x = (W - w) / 2;
  caja(ctx, x, y, w, 78, 39, claro ? '#16130f' : 'rgba(0,0,0,0.55)');
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, 78, 39); ctx.clip(); ctx.fillStyle = acento; ctx.globalAlpha *= 0.55; ctx.fillRect(x, y, w * clamp(0.12 + lt / Math.max(0.8, dice || 1.4)), 78); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.lines[0], W / 2, y + 42);
}
// Rayos que giran detrás del título: hay movimiento desde el primer cuadro
function rayos(ctx, cy, lt, color, { largo = 640, a = 0.17 } = {}) {
  ctx.save(); ctx.translate(W / 2, cy); ctx.rotate(lt * 0.9);
  const g = ctx.createLinearGradient(0, 0, largo, 0); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha *= a; ctx.fillStyle = g;
  for (let k = 0; k < 14; k++) { ctx.rotate(Math.PI / 7); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(largo, -largo * 0.097); ctx.lineTo(largo, largo * 0.097); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

// ---------- escenas ----------
// Cada escena: { tipo, dur, tema, ...datos }. dibujar(ctx, escena, lt) con lt = segundos desde que empieza la escena
// Escenas con fondo propio (el motor lo pinta quieto y lo que se mueve en las transiciones es solo el contenido)
const FONDOS = {
  debate: (ctx) => escritorio(ctx, W, H),
  visual(ctx, e, lt) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fdfaf2'); g.addColorStop(1, '#efe8d8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,0,0,0.05)'; ctx.lineWidth = 3;
    for (let r = 80; r < 900; r += 60) { ctx.beginPath(); ctx.arc(W * 0.95, H * 0.85, r + 10 * Math.sin(lt * 2), 0, Math.PI * 2); ctx.stroke(); }
  }
};
const ESCENAS = {
  intro(ctx, e, lt) {
    // e.lineas: [{ texto, size, color? }]; e.iconos: emojis en fila
    // Portada: el primer cuadro del video ya muestra todo (es la miniatura del Reel)
    // e.viva: todo está puesto desde el cuadro 0 y se mueve sin parar (rayos, golpes de las líneas por turno, íconos que
    // saltan y un acercamiento lento); e.frase: lo que dice el narrador, en una cinta
    const viva = e.viva && e.portada, pop = (x) => viva || (e.portada && lt === 0) ? 1 : back(x);
    let y = e.y0 || 520;
    if (viva) {
      rayos(ctx, y + 210, lt, e.tema.acento, { largo: 900, a: 0.2 });
      const z = 1 + 0.045 * clamp(lt / (e.dur || 3.5)); ctx.translate(W / 2, y + 210); ctx.scale(z, z); ctx.translate(-W / 2, -(y + 210));
      if (e.frase) cinta(ctx, e.frase, y - 118, lt, (e._dice || 2) + 0.12, { acento: e.tema.acento });
    }
    e.lineas.forEach((l, i) => {
      const s = pop((lt - i * 0.18) / 0.45) * (viva ? 1 + 0.09 * FX.campana(((lt + 0.12 - i * 0.22) % 1.5) / 0.32) : 1);
      const f = fit(ctx, l.texto, W - 160, l.size * 2.3, { from: l.size, to: Math.round(l.size * 0.55), peso: 400, fam: BLACK, lh: 1.08, parejo: !!l.parejo });
      const h = f.lines.length * f.lh;
      if (s > 0.01) escala(ctx, s, W / 2, y + h / 2, () => bloque(ctx, f, W / 2, y, h, l.color || '#fff'));
      y += h + 26;
    });
    // Recortes (del póster oficial, por ejemplo) que entran y flotan alrededor del título
    if (e.imgRecortes) {
      const POS = [[170, 1250, -8], [910, 1260, 9], [400, 1420, -4], [690, 1420, 6]];
      e.imgRecortes.forEach((im, i) => { if (!im) return; const [x, y, giro] = POS[i % POS.length], s = e.portada && lt === 0 ? 1 : back((lt - 0.2 - i * 0.12) / 0.5); if (s <= 0.01) return;
        const k = 300 / Math.max(im.width, im.height) * s; ctx.save(); ctx.translate(x, y + 10 * Math.sin(lt * 2 + i)); ctx.rotate(giro * Math.PI / 180); ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); ctx.restore(); });
    }
    if (e.iconos && !e.imgRecortes) {
      const n = e.iconos.length, paso = Math.min(170, (W - 200) / n);
      e.iconos.forEach((ic, i) => {
        const s = pop((lt - 0.5 - i * 0.08) / 0.4); if (s <= 0.01) return;
        escala(ctx, s, W / 2 + (i - (n - 1) / 2) * paso, y + 110, () => emoji(ctx, ic, W / 2 + (i - (n - 1) / 2) * paso, y + 110 + (viva ? 14 - 44 * Math.abs(Math.sin(lt * 3.6 - i * 0.55)) : 8 * Math.sin(lt * 4 + i)), 120));
      });
    }
    return y; // dónde terminan las líneas
  },
  dato(ctx, e, lt) {
    const s = back(lt / 0.35);
    escala(ctx, s, W / 2, 440, () => {
      ctx.fillStyle = e.tema.acento; ctx.beginPath(); ctx.arc(W / 2, 440, 92, 0, Math.PI * 2); ctx.fill();
      ctx.font = font(400, 84, BLACK); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`#${e.n}`, W / 2, 446);
    });
    const si = back((lt - 0.1) / 0.4);
    if (si > 0.01 && !e.fondo && !e.imgFondo) escala(ctx, si, W / 2, 680, () => emoji(ctx, e.icono, W / 2, 680 + 10 * Math.sin(lt * 3), 180));
    const a = ease((lt - 0.15) / 0.35);
    alfa(ctx, a);
    const dy = (1 - a) * 60, y0 = e.fondo || e.imgFondo ? 860 : 820;
    caja(ctx, 70, y0 + dy, W - 140, 520, 36, panel(e), 'rgba(255,255,255,0.16)', 3);
    bloque(ctx, fit(ctx, e.texto, W - 220, 470, { from: 72, to: 40, peso: 700 }), W / 2, y0 + 25 + dy, 470);
    alfa(ctx, 1);
  },
  // Paso de una guía (scripts/gta6-guias.mjs): la imagen o el clip de fondo se ven casi enteros; abajo, el número del
  // paso, la etiqueta, el título en el color del tema, la explicación y un consejo opcional
  // e: { n, etiqueta, titulo, texto, consejo? }
  paso(ctx, e, lt) {
    const x0 = 70, ancho = W - 140, base = e.consejo ? 820 : 900;
    // Número y etiqueta
    const s = back(lt / 0.35);
    escala(ctx, s, x0 + 78, base, () => {
      ctx.fillStyle = e.tema.acento; ctx.beginPath(); ctx.arc(x0 + 78, base, 78, 0, Math.PI * 2); ctx.fill();
      ctx.font = font(400, e.n > 9 ? 70 : 92, BLACK); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(e.n), x0 + 78, base + 6);
    });
    if (e.etiqueta) {
      alfa(ctx, ease((lt - 0.1) / 0.3)); ctx.font = font(400, 34, BLACK); const w = ctx.measureText(e.etiqueta).width + 44;
      caja(ctx, x0 + 180, base - 34, w, 68, 34, 'rgba(0,0,0,0.55)', e.tema.acento, 3);
      ctx.font = font(400, 34, BLACK); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(e.etiqueta, x0 + 202, base + 2); alfa(ctx, 1);
    }
    // Título y texto en un panel oscuro que sube
    const a = ease((lt - 0.2) / 0.35), dy = (1 - a) * 70, y0 = base + 110 + dy, alto = e.consejo ? 340 : 420;
    alfa(ctx, a);
    caja(ctx, x0, y0, ancho, alto, 34, 'rgba(0,0,0,0.6)', 'rgba(255,255,255,0.14)', 3);
    const ft = fit(ctx, e.titulo, ancho - 80, 130, { from: 64, to: 40, peso: 400, fam: BLACK, lh: 1.06 });
    ctx.font = font(400, ft.size, BLACK); ctx.fillStyle = e.tema.acento; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ft.lines.forEach((l, i) => ctx.fillText(l, x0 + 40, y0 + 30 + ft.size * 0.9 + i * ft.lh));
    const ty = y0 + 30 + ft.lines.length * ft.lh + 18, fx = fit(ctx, e.texto, ancho - 80, y0 + alto - 28 - ty, { from: 50, to: 30, peso: 600 });
    ctx.font = font(fx.peso, fx.size); ctx.fillStyle = '#fff';
    fx.lines.forEach((l, i) => ctx.fillText(l, x0 + 40, ty + fx.size * 0.86 + i * fx.lh));
    alfa(ctx, 1);
    // Consejo (entra un poco después)
    if (e.consejo) {
      const c = ease((lt - 0.9) / 0.35); if (c <= 0.01) return;
      alfa(ctx, c); const cy = y0 + alto + 24 + (1 - c) * 40;
      caja(ctx, x0, cy, ancho, 120, 28, 'rgba(10,40,60,0.85)', '#6fd3ff', 3);
      const fc = fit(ctx, `💡 ${e.consejo}`, ancho - 70, 100, { from: 38, to: 26, peso: 600 });
      ctx.font = font(fc.peso, fc.size); ctx.fillStyle = '#e8f7ff'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      const yc = cy + (120 - fc.lines.length * fc.lh) / 2 + fc.size * 0.86;
      fc.lines.forEach((l, i) => ctx.fillText(l, x0 + 35, yc + i * fc.lh));
      alfa(ctx, 1);
    }
  },
  // Verdadero o falso: la afirmación, dos botones, cuenta atrás y la respuesta
  vf(ctx, e, lt) {
    const revela = lt >= e.piensa, rt = lt - e.piensa;
    pildora(ctx, '¿VERDADERO O FALSO?', 300, e.tema, back(lt / 0.35));
    const a = ease(lt / 0.3);
    alfa(ctx, a);
    const borde = revela ? (e.verdadero ? VERDE : ROJO) : 'rgba(255,255,255,0.16)';
    caja(ctx, 70, 420, W - 140, 580, 36, panel(e), borde, revela ? 7 : 3);
    if (!revela || e.verdadero) {
      emoji(ctx, e.icono, W / 2, 505, 110);
      bloque(ctx, fit(ctx, `«${e.texto}»`, W - 220, 400, { from: 68, to: 38, peso: 700 }), W / 2, 570, 400);
    } else {
      // Si era falso, se muestra lo real
      const b = ease(rt / 0.3); alfa(ctx, a * b);
      ctx.font = font(400, 40, BLACK); ctx.fillStyle = VERDE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✔ LO REAL:', W / 2, 490);
      bloque(ctx, fit(ctx, e.real, W - 220, 430, { from: 62, to: 36, peso: 700 }), W / 2, 540, 430);
    }
    alfa(ctx, a);
    const bot = [{ t: '✅ VERDADERO', ok: e.verdadero, x: 70 }, { t: '❌ FALSO', ok: !e.verdadero, x: W / 2 + 15 }];
    for (const b of bot) {
      const w = W / 2 - 85, s = revela && b.ok ? 1 + 0.07 * back(rt / 0.3) : 1;
      alfa(ctx, a * (revela && !b.ok ? 0.3 : 1));
      escala(ctx, s, b.x + w / 2, 1125, () => {
        caja(ctx, b.x, 1060, w, 130, 65, revela && b.ok ? VERDE : 'rgba(255,255,255,0.14)', revela && b.ok ? '#fff' : null, 4);
        ctx.font = font(700, 48); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.t, b.x + w / 2, 1127);
      });
    }
    alfa(ctx, 1);
    if (!revela) reloj(ctx, W / 2, 1335, 72, e.piensa - lt, e.piensa, e.tema);
    else sello(ctx, e.verdadero ? '¡VERDADERO!' : '¡FALSO!', e.verdadero ? VERDE : ROJO, rt);
  },
  // Tres opciones (retos de matemáticas, cálculo mental y banderas)
  opciones(ctx, e, lt) {
    const revela = lt >= e.piensa, rt = lt - e.piensa;
    pildora(ctx, e.etiqueta, 300, e.tema, back(lt / 0.35));
    const a = ease(lt / 0.3);
    alfa(ctx, a);
    let yOp;
    // La pregunta encima (al revelar puede cambiar: «Es Bután»)
    const preg = revela && e.revela ? e.revela : e.pregunta;
    if (preg) { ctx.font = font(700, 46); ctx.fillStyle = revela && e.revela ? VERDE : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(preg, W / 2, 405); }
    const sin = e.sinOpciones, dy = sin ? 150 : 0;
    if (e.geo) { visualGeo(ctx, e, lt, revela, rt, (e.pregunta ? 665 : 620) + dy); yOp = e.pregunta ? 885 : 870; }
    else if (e.bandera) {
      const s = back((lt - 0.05) / 0.4);
      escala(ctx, s, W / 2, 610 + dy, () => emoji(ctx, e.bandera, W / 2, 610 + dy, sin ? 380 : 300));
      yOp = 850;
    } else {
      caja(ctx, 70, 420, W - 140, 370, 36, panel(e), 'rgba(255,255,255,0.16)', 3);
      if (revela && e.explicacion) {
        alfa(ctx, a * ease(rt / 0.3));
        bloque(ctx, fit(ctx, e.explicacion, W - 220, 320, { from: 54, to: 32, peso: 600 }), W / 2, 445, 320);
      } else bloque(ctx, fit(ctx, e.texto, W - 220, 320, { from: 70, to: 38, peso: 700 }), W / 2, 445, 320);
      yOp = 830;
    }
    if (sin) sinOpciones(ctx, e, lt, e.geo || e.bandera ? 1110 : 960); // al revelar, ahí mismo sale la respuesta
    else e.opciones.forEach((op, i) => {
      const y = yOp + i * 150, ok = i === e.respuesta, s0 = back((lt - 0.15 - i * 0.08) / 0.35);
      const s = s0 * (revela && ok ? 1 + 0.06 * back(rt / 0.3) : 1);
      alfa(ctx, a * (revela && !ok ? 0.3 : 1));
      if (s > 0.01) escala(ctx, s, W / 2, y + 62, () => {
        caja(ctx, 110, y, W - 220, 124, 62, revela && ok ? VERDE : 'rgba(255,255,255,0.14)', revela && ok ? '#fff' : null, 4);
        const f = fit(ctx, `${'ABC'[i]})  ${op}${revela && ok ? '  ✅' : ''}`, W - 300, 100, { from: 52, to: 30, peso: 700 });
        bloque(ctx, f, W / 2, y + 12, 100);
      });
    });
    alfa(ctx, 1);
    if (!revela && !e.sinReloj) reloj(ctx, W / 2, 1335 + (e.bandera || e.geo ? 25 : 0), 62, e.piensa - lt, e.piensa, e.tema);
    else if (sin) FX.confeti(ctx, W / 2, 1100, rt, { n: 45, semilla: (e.idx || 0) + 3 });
    else sello(ctx, `¡ES LA ${'ABC'[e.respuesta]}!`, VERDE, rt, 1335 + (e.bandera || e.geo ? 25 : 0));
  },
  // Elegir entre banderas: gemelas («¿cuál es Rumania?») o «¿cuál es la real?» (las otras están al revés, en espejo o
  // con los colores cambiados). e.items: [{ c, v, nota }], e.respuesta: el índice bueno
  cuadros(ctx, e, lt) {
    const revela = lt >= e.piensa, rt = lt - e.piensa, n = e.items.length;
    pildora(ctx, e.etiqueta, 300, e.tema, back(lt / 0.35));
    const a = ease(lt / 0.3);
    alfa(ctx, a);
    ctx.font = font(700, 50); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const f = fit(ctx, e.pregunta, W - 160, 120, { from: 54, to: 36, peso: 700 }); bloque(ctx, f, W / 2, 372, 120);
    // 2: una encima de otra, grandes · 3 o 4: cuadrícula de 2 × 2
    const celdas = n === 2 ? [[W / 2, 680], [W / 2, 1050]] : [[W / 2 - 255, 660], [W / 2 + 255, 660], [W / 2 - 255, 1030], [W / 2 + 255, 1030]].slice(0, n);
    if (n === 3) celdas[2][0] = W / 2;
    e.items.forEach((it, i) => {
      const [cx, cy] = celdas[i], ok = i === e.respuesta, s0 = back((lt - 0.1 - i * 0.1) / 0.4);
      if (s0 <= 0.01) return;
      alfa(ctx, a * (revela && !ok ? 0.35 : 1));
      escala(ctx, s0 * (revela && ok ? 1 + 0.06 * back(rt / 0.3) : 1), cx, cy, () => {
        const r = dibujarImagen(ctx, it.img, cx, cy, n === 2 ? 600 : 470, n === 2 ? 290 : 300, { borde: revela && ok ? VERDE : null });
        if (!r) return;
        // La letra de la opción
        ctx.fillStyle = revela && ok ? VERDE : e.tema.acento; ctx.beginPath(); ctx.arc(r.x + 8, r.y + 8, 40, 0, Math.PI * 2); ctx.fill();
        ctx.font = font(400, 44, BLACK); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ABCD'[i], r.x + 8, r.y + 11);
        // Al revelar: qué es cada una (el país, o la trampa: espejo, al revés, colores)
        if (revela && it.nota) {
          alfa(ctx, a * ease(rt / 0.3) * (ok ? 1 : 0.9));
          ctx.font = font(700, 40); const tw = ctx.measureText(it.nota).width + 40;
          caja(ctx, cx - tw / 2, r.y + r.h + 14, tw, 60, 30, ok ? VERDE : 'rgba(0,0,0,0.55)', null);
          ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.nota, cx, r.y + r.h + 45);
        }
      });
    });
    alfa(ctx, 1);
    const yr = n === 2 ? 1345 : 1350;
    if (!revela) reloj(ctx, W / 2, yr, 62, e.piensa - lt, e.piensa, e.tema);
    else sello(ctx, `¡ES LA ${'ABCD'[e.respuesta]}!`, VERDE, rt, yr);
  },
  // «Cómo se hace»: la máquina del paso animada en 2D (scripts/lib/maquinas.mjs) y el texto que aparece letra a letra.
  // Con e.resultado es el cierre: el producto terminado y un dato curioso.
  proceso(ctx, e, lt) {
    pildora(ctx, e.etiqueta, 290, e.tema, back(lt / 0.35));
    const caja0 = { x: 50, y: 395, w: W - 100, h: 740 };
    if (e.resultado) {
      ctx.save(); ctx.beginPath(); ctx.roundRect(caja0.x, caja0.y, caja0.w, caja0.h, 40); ctx.clip();
      const g = ctx.createRadialGradient(W / 2, caja0.y + 360, 40, W / 2, caja0.y + 360, 520); g.addColorStop(0, e.tema.acento); g.addColorStop(1, e.tema.b);
      ctx.fillStyle = g; ctx.fillRect(caja0.x, caja0.y, caja0.w, caja0.h);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + lt * 0.4; ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(W / 2, caja0.y + 360); ctx.lineTo(W / 2 + Math.cos(a) * 700, caja0.y + 360 + Math.sin(a) * 700); ctx.stroke(); }
      ctx.restore();
      if (e.imgA) escala(ctx, back(lt / 0.5), W / 2, caja0.y + 360, () => { caja(ctx, W / 2 - 390, caja0.y + 70, 780, 580, 34, '#fff'); cubrir(ctx, e.imgA, W / 2 - 372, caja0.y + 88, 744, 544, 24); emoji(ctx, e.resultado, W / 2 + 330, caja0.y + 620, 150); });
      else escala(ctx, back(lt / 0.5), W / 2, caja0.y + 360, () => emoji(ctx, e.resultado, W / 2, caja0.y + 360 + 14 * Math.sin(lt * 3), 330));
    } else {
      dibujarMaquina(ctx, e.maquina, caja0, lt, e, (c, em, x, y, s) => emoji(c, em, x, y, s), e.tema.acento);
    }
    // Texto del paso: aparece de a poco, como si alguien lo contara
    const n = Math.max(1, Math.round(e.texto.length * clamp((lt - 0.3) / 1.6)));
    caja(ctx, 60, 1160, W - 120, 270, 34, 'rgba(255,255,255,0.95)', 'rgba(0,0,0,0.25)', 4);
    const f = fit(ctx, e.texto, W - 200, 230, { from: 58, to: 36, peso: 700 });
    const vis = f.lines.join('\n').slice(0, n).split('\n');
    bloque(ctx, { ...f, lines: vis.concat(Array(f.lines.length - vis.length).fill('')) }, W / 2, 1180, 230, '#161412');
  },
  // «Cómo se hace» en un solo plano: las máquinas (e.pasos) están una al lado de la otra y la cámara se desliza de una a la
  // siguiente. En cada una se queda casi todo el tiempo y al final viaja a la próxima; el texto cambia con la máquina.
  linea(ctx, e, lt) {
    const n = e.pasos.length, sec = e.dur / n, viaje = Math.min(1.6, sec * 0.2), i = Math.min(n - 1, Math.floor(lt / sec)), enSec = lt - i * sec;
    const cam = (i + (i < n - 1 ? ease((enSec - (sec - viaje)) / viaje) : 0)) * (W - 100);
    // Título fijo arriba
    ctx.font = font(400, 46, BLACK); let fs2 = 46; while (ctx.measureText(e.etiqueta).width > W - 200 && fs2 > 30) { fs2 -= 2; ctx.font = font(400, fs2, BLACK); }
    const tw = ctx.measureText(e.etiqueta).width + 70; caja(ctx, (W - tw) / 2, 290, tw, 82, 41, e.tema.acento);
    ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.etiqueta, W / 2, 333);
    // La fábrica: solo se dibujan las estaciones que se ven
    const vx = 50, vy = 395, vw = W - 100, vh = 740;
    ctx.save(); ctx.beginPath(); ctx.roundRect(vx, vy, vw, vh, 40); ctx.clip();
    // Acercamiento suave mientras la cámara está quieta en una máquina; vuelve a abrir al viajar
    const z = 1 + 0.05 * ease(enSec / Math.max(0.1, sec - viaje)) * (i < n - 1 ? clamp((sec - enSec) / viaje) : 1);
    ctx.translate(W / 2, vy + vh * 0.55); ctx.scale(z, z); ctx.translate(-W / 2, -(vy + vh * 0.55));
    // La nave con profundidad (se mueve más lento que las máquinas) y encima las estaciones, una pegada a la otra
    fondoFabrica(ctx, { x: vx - 60, y: vy - 40, w: vw + 120, h: vh + 80 }, cam, lt, e.tema.acento);
    for (let k = 0; k < n; k++) {
      const bx = vx + k * vw - cam; if (bx > W + 60 || bx + vw < -60) continue;
      dibujarMaquina(ctx, e.pasos[k].maquina, { x: bx, y: vy, w: vw, h: vh }, lt, e.pasos[k], (c, em, x, y, s) => emoji(c, em, x, y, s), e.tema.acento, { continuo: true, mundo: k * vw });
    }
    // Columnas en primer plano, desenfocadas, que pasan más rápido (dan sensación de profundidad)
    for (let k = 0; k <= n; k++) {
      const x = vx + k * vw * 1.4 - cam * 1.4 - 40; if (x < -200 || x > W + 200) continue;
      const g = ctx.createLinearGradient(x - 14, 0, x + 84, 0); g.addColorStop(0, 'rgba(31,36,41,0)'); g.addColorStop(0.15, '#2a3036'); g.addColorStop(0.45, '#55606a'); g.addColorStop(0.85, '#1f2429'); g.addColorStop(1, 'rgba(31,36,41,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 14, vy - 50, 98, vh + 100);
    }
    ctx.restore();
    caja(ctx, vx, vy, vw, vh, 40, null, 'rgba(0,0,0,0.25)', 6);
    // Avance continuo (una sola barra, sin partes)
    caja(ctx, vx + 40, vy + vh - 26, vw - 80, 10, 5, 'rgba(0,0,0,0.25)'); caja(ctx, vx + 40, vy + vh - 26, Math.max(10, (vw - 80) * clamp(lt / e.dur)), 10, 5, e.tema.acento);
    // Lo que pasa en esta máquina: nombre corto y el texto, que aparece de a poco y se va al viajar a la siguiente
    const a = clamp(enSec / 0.35) * (i < n - 1 ? clamp((sec - enSec) / 0.45) : 1);
    alfa(ctx, a);
    ctx.font = font(400, 34, BLACK); const nw = ctx.measureText(e.pasos[i].nombre).width + 50;
    caja(ctx, 80, 1160, nw, 60, 30, e.tema.acento); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.pasos[i].nombre, 80 + nw / 2, 1192);
    caja(ctx, 60, 1232, W - 120, 210, 34, 'rgba(255,255,255,0.95)', 'rgba(0,0,0,0.25)', 4);
    const txt = e.pasos[i].texto, f = fit(ctx, txt, W - 200, 175, { from: 54, to: 34, peso: 700 });
    const nch = Math.max(1, Math.round(txt.length * clamp((enSec - 0.25) / 1.6)));
    const vistas = f.lines.join('\n').slice(0, nch).split('\n');
    bloque(ctx, { ...f, lines: vistas.concat(Array(f.lines.length - vistas.length).fill('')) }, W / 2, 1250, 175, '#161412');
    alfa(ctx, 1);
  },
  // Reto visual (scripts/lib/retos-visuales.mjs) sobre fondo claro, como en la imagen: cuenta atrás y la respuesta marcada
  visual(ctx, e, lt) {
    const revela = lt >= e.piensa, rt = lt - e.piensa, v = e.visual;
    marcaVisual(ctx, W, 205);
    alfa(ctx, ease(lt / 0.3));
    const topT = v.nivel != null ? insigniaNivel(ctx, v.nivel, W / 2, 240, { emoji: EMOJI.slice(2) || 'sans-serif', size: 36 }) + 18 : 250;
    const fin = tituloVisual(ctx, v, { W, top: topT, emoji: EMOJI.slice(2) || 'sans-serif', maxSize: 80 });
    const zona = { x: 70, y: fin + 30, w: W - 140, h: 1250 - fin - 30 };
    // Entrada (2026-12-14): el reto aparece con un barrido circular desde el centro, que sube un poco y se asienta
    const ent = clamp((lt - 0.1) / 0.55);
    ctx.save();
    if (ent < 1) {
      const cx = zona.x + zona.w / 2, cy = zona.y + zona.h / 2, r = Math.hypot(zona.w, zona.h) / 2 * FX.suave(ent);
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(1, r), 0, Math.PI * 2); ctx.clip();
      ctx.translate(0, 40 * (1 - ease(ent)));
    }
    if (ent > 0) v.cuerpo(ctx, zona, EMOJI.slice(2) || 'sans-serif');
    ctx.restore();
    if (revela) { v.revelar(ctx, rt); FX.confeti(ctx, W / 2, 1300, rt, { n: 50, semilla: e.idx + 1 }); }
    alfa(ctx, 1);
    // El reloj se pensó para fondo oscuro: un disco oscuro debajo para que se lea sobre el claro
    if (SIN_RELOJ) return;
    if (!revela) { ctx.fillStyle = '#26221d'; ctx.beginPath(); ctx.arc(W / 2, 1345, 84, 0, Math.PI * 2); ctx.fill(); reloj(ctx, W / 2, 1345, 66, e.piensa - lt, e.piensa, e.tema); }
    else sello(ctx, v.corta, VERDE, rt, 1345);
  },
  // Reto de debate (scripts/lib/debate.mjs): el gancho arriba, la hoja o el pizarrón que se escribe a mano, la cuenta
  // atrás y una pregunta («¿Ya la tienes?», sin pedir comentarios). La respuesta NO se dice (la publica el bot de comentarios unas horas después), salvo con e.muestra
  debate(ctx, e, lt) {
    const d = e.debate, escribe = e.escribe || 2.6, rt = lt - escribe;
    alfa(ctx, ease(lt / 0.25));
    const fin = ganchoDebate(ctx, d.gancho, { W, y: 290, max: 84 });
    d.dibujar(ctx, { x: 70, y: fin + 40, w: W - 140, h: Math.min(1020, 1450 - fin - 40) }, clamp(lt / escribe));
    alfa(ctx, 1);
    if (rt >= 0 && rt < e.piensa) reloj(ctx, W / 2, 1600, 70, e.piensa - rt, e.piensa, e.tema);
    // e.muestra (TikTok y YouTube, sin bot de comentarios): la respuesta y su porqué, en una tarjeta sobre la hoja
    else if (rt >= e.piensa && e.muestra) {
      const u = rt - e.piensa, y = 1225, h = 226, corta = d.explica.length <= 95 ? d.explica : `${d.explica.split('. ')[0].replace(/\.$/, '')}.`;
      FX.confeti(ctx, W / 2, y + h / 2, u, { n: 40, semilla: (e.idx || 0) + 3 });
      escala(ctx, back(u / 0.32), W / 2, y + h / 2, () => {
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; caja(ctx, 60, y, W - 120, h, 34, VERDE); ctx.restore();
        caja(ctx, 60, y, W - 120, h, 34, null, '#fff', 6);
        bloque(ctx, fit(ctx, `✅ ${d.titular}`, W - 200, 84, { from: 64, to: 38, peso: 400, fam: BLACK + EMOJI }), W / 2, y + 14, 84, '#fff');
        bloque(ctx, fit(ctx, corta, W - 200, 118, { from: 42, to: 28, peso: 600 }), W / 2, y + 100, 118, '#fff');
      });
    } else if (rt >= e.piensa && !TAPA_SELLO) {
      const s = back((rt - e.piensa) / 0.35), pulso = 1 + 0.04 * Math.sin((rt - e.piensa) * 6);
      escala(ctx, s * pulso, W / 2, 1600, () => {
        ctx.font = font(400, 54, BLACK + EMOJI); const txt = '🤔 ¿YA LA TIENES?', w = ctx.measureText(txt).width + 90;
        caja(ctx, (W - w) / 2, 1545, w, 110, 55, e.tema.acento);
        ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, W / 2, 1602);
      });
      alfa(ctx, clamp((rt - e.piensa - 0.3) / 0.4)); ctx.font = font(500, 38); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.textAlign = 'center'; ctx.fillText('La respuesta, en los comentarios en unas horas', W / 2, 1700); alfa(ctx, 1);
    }
  },
  // ¿Qué prefieres? Dos opciones enfrentadas, cuenta atrás y la pregunta de vuelta
  prefieres(ctx, e, lt) {
    pildora(ctx, '¿QUÉ PREFIERES?', 290, e.tema, back(lt / 0.35));
    const fin = lt >= e.piensa;
    [[e.a, e.icono_a, 400, '#2f6fb5'], [e.b, e.icono_b, 900, '#c2324a']].forEach(([txt, ic, y, color], i) => {
      const s = back((lt - 0.1 - i * 0.15) / 0.4); if (s <= 0.01) return;
      const pulso = fin ? 1 + 0.025 * Math.sin((lt - e.piensa) * 7 + i * Math.PI) : 1;
      const img = i === 0 ? e.imgA : e.imgB;
      escala(ctx, s * pulso, W / 2, y + 200, () => {
        caja(ctx, 70, y, W - 140, 400, 40, color, 'rgba(255,255,255,0.35)', 4);
        if (img) {
          // Foto real con un degradado del color de la opción abajo, para que el texto se lea
          cubrir(ctx, img, 74, y + 4, W - 148, 392, 36);
          const g = ctx.createLinearGradient(0, y + 120, 0, y + 400); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color);
          ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(74, y + 4, W - 148, 392, 36); ctx.fill();
          emoji(ctx, ic, 150, y + 75, 70);
          SOMBRA = true; bloque(ctx, fit(ctx, txt, W - 220, 150, { from: 70, to: 40, peso: 700 }), W / 2, y + 235, 150); SOMBRA = false;
        } else {
          emoji(ctx, ic, W / 2, y + 115, 130);
          bloque(ctx, fit(ctx, txt, W - 220, 190, { from: 70, to: 40, peso: 700 }), W / 2, y + 190, 190);
        }
      });
    });
    const so = back((lt - 0.4) / 0.3);
    if (so > 0.01) escala(ctx, so, W / 2, 850, () => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, 850, 58, 0, Math.PI * 2); ctx.fill(); ctx.font = font(400, 56, BLACK); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('O', W / 2, 854); });
    if (!fin) reloj(ctx, W / 2, 1375, 48, e.piensa - lt, e.piensa, e.tema);
    else sello(ctx, '¿CUÁL ELEGISTE?', '#7b4bb7', lt - e.piensa, 1375);
  },
  // Adivina con emojis: los emojis grandes, cuenta atrás y la respuesta
  emoji(ctx, e, lt) {
    const revela = lt >= e.piensa, rt = lt - e.piensa;
    pildora(ctx, e.etiqueta, 300, e.tema, back(lt / 0.35));
    const ems = [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(e.emojis)].map((x) => x.segment).filter((x) => x.trim());
    const filas = ems.length > 4 ? [ems.slice(0, Math.ceil(ems.length / 2)), ems.slice(Math.ceil(ems.length / 2))] : [ems];
    const size = Math.min(190, (W - 160) / Math.max(...filas.map((f) => f.length)) * 0.9);
    filas.forEach((fila, r) => fila.forEach((em, i) => {
      const s = back((lt - 0.1 - (r * 4 + i) * 0.09) / 0.35); if (s <= 0.01) return;
      const x = W / 2 + (i - (fila.length - 1) / 2) * size * 1.08, y = 600 + (r - (filas.length - 1) / 2) * size * 1.1 + 8 * Math.sin(lt * 3 + i);
      escala(ctx, s, x, y, () => emoji(ctx, em, x, y, size));
    }));
    if (!revela) reloj(ctx, W / 2, 1050, 72, e.piensa - lt, e.piensa, e.tema);
    else {
      const s = back(rt / 0.35);
      escala(ctx, s, W / 2, 1060, () => {
        caja(ctx, 70, 940, W - 140, 250, 48, VERDE, '#fff', 6);
        ctx.font = font(700, 40); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('LA RESPUESTA ES', W / 2, 985);
        bloque(ctx, fit(ctx, e.respuesta, W - 220, 150, { from: 88, to: 40, peso: 400, fam: BLACK }), W / 2, 1022, 150);
      });
      FX.confeti(ctx, W / 2, 1060, rt, { n: 45, semilla: (e.idx || 0) + 3 });
    }
  },
  // Noticia: categoría, titular grande y, debajo, el resumen corto (entra un poco después); medio y fecha al pie
  noticia(ctx, e, lt) {
    pildora(ctx, e.etiqueta, 300, e.tema, back(lt / 0.35));
    const si = back((lt - 0.1) / 0.4);
    if (si > 0.01) escala(ctx, si, W / 2, 470, () => emoji(ctx, e.icono, W / 2, 470, 110));
    const a = ease((lt - 0.15) / 0.35), dy = (1 - a) * 50;
    alfa(ctx, a);
    caja(ctx, 60, 550 + dy, W - 120, 720, 36, panel(e), 'rgba(255,255,255,0.16)', 3);
    if (!e.resumen) bloque(ctx, fit(ctx, e.titular, W - 200, 660, { from: 74, to: 40, peso: 700 }), W / 2, 580 + dy, 660);
    else {
      // El titular se lleva el espacio que necesite (hasta 360 px) y el resumen, el resto
      const ft = fit(ctx, e.titular, W - 200, 360, { from: 66, to: 40, peso: 700 }), alto = Math.min(360, ft.lines.length * ft.lh + 10);
      bloque(ctx, ft, W / 2, 580 + dy, alto);
      ctx.fillStyle = e.tema.acento; ctx.fillRect(W / 2 - 60, 600 + alto + dy, 120, 5);
      const b = ease((lt - 0.6) / 0.4); alfa(ctx, a * b);
      bloque(ctx, fit(ctx, e.resumen, W - 200, 1240 - (630 + alto), { from: 46, to: 30, peso: 500 }), W / 2, 625 + alto + dy + (1 - b) * 20, 1240 - (630 + alto), 'rgba(255,255,255,0.92)');
      alfa(ctx, a);
    }
    ctx.font = font(600, 38); ctx.fillStyle = e.tema.acento; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.pie, W / 2, 1320 + dy);
    alfa(ctx, 1);
  },
  // Repaso del final (modo difícil): las respuestas de todo el video, una por renglón, que entran una por una
  // e.lista: [{ n, texto }], e.paso: segundos entre una y otra
  respuestas(ctx, e, lt) {
    pildora(ctx, '✅ LAS RESPUESTAS', 290, e.tema, back(lt / 0.35));
    const n = e.lista.length, alto = Math.min(118, 1010 / n), size = Math.min(52, alto * 0.5);
    e.lista.forEach((it, i) => {
      const s = back((lt - 0.4 - i * e.paso) / 0.3); if (s <= 0.01) return;
      const y = 410 + i * alto, h = alto - 16;
      escala(ctx, s, W / 2, y + h / 2, () => {
        // Cada respuesta entra en verde y se asienta
        const nueva = clamp(1 - (lt - 0.4 - i * e.paso - 0.15) / 0.45);
        caja(ctx, 70, y, W - 140, h, h / 2, 'rgba(0,0,0,0.35)', 'rgba(255,255,255,0.18)', 3);
        if (nueva > 0) { alfa(ctx, nueva); caja(ctx, 70, y, W - 140, h, h / 2, VERDE, '#fff', 4); alfa(ctx, 1); }
        ctx.fillStyle = e.tema.acento; ctx.beginPath(); ctx.arc(70 + h / 2, y + h / 2, h / 2 - 6, 0, Math.PI * 2); ctx.fill();
        ctx.font = font(400, size * 0.9, BLACK); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(it.n), 70 + h / 2, y + h / 2 + 3);
        let k = size; ctx.font = font(700, k); while (ctx.measureText(it.texto).width > W - 260 - h && k > 24) { k -= 2; ctx.font = font(700, k); }
        ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(it.texto, 70 + h + 18, y + h / 2 + 2);
      });
    });
    FX.confeti(ctx, W / 2, 420 + n * alto, lt - 0.4 - n * e.paso, { n: 60, semilla: n });
  },
  // Memoriza las posiciones: la cuadrícula con figuras se ve e.ver segundos, las casillas se voltean (quedan con su número)
  // y sale la pregunta con tres opciones. e: { cols, figs: [{ celda, forma, color }], ver, piensa, pregunta, opciones, respuesta }
  memoria(ctx, e, lt) {
    const oculto = lt >= e.ver, rt = lt - e.ver;
    pildora(ctx, e.etiqueta, 290, e.tema, back(lt / 0.35));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!oculto) {
      escala(ctx, back((lt - 0.1) / 0.3), W / 2, 432, () => { ctx.font = font(400, 66, BLACK); ctx.fillStyle = '#fff'; ctx.fillText('¡MEMORIZA! 👀', W / 2, 432); });
      caja(ctx, 190, 486, W - 380, 16, 8, 'rgba(255,255,255,0.2)');
      caja(ctx, 190, 486, Math.max(16, (W - 380) * (1 - clamp(lt / e.ver))), 16, 8, e.tema.acento);
    } else {
      alfa(ctx, ease(rt / 0.25));
      bloque(ctx, fit(ctx, e.pregunta, W - 160, 130, { from: 60, to: 38, peso: 700 }), W / 2, 385, 130);
      alfa(ctx, 1);
    }
    const n = e.cols, lado = 700, gap = n > 3 ? 14 : 20, s = (lado - gap * (n - 1)) / n, x0 = (W - lado) / 2, y0 = 525;
    for (let k = 0; k < n * n; k++) {
      const x = x0 + (k % n) * (s + gap), y = y0 + Math.floor(k / n) * (s + gap), cx = x + s / 2, cy = y + s / 2;
      const fig = e.figs.find((f) => f.celda === k), entra = back((lt - 0.05 - k * 0.025) / 0.3);
      const giro = oculto ? (rt < 0.16 ? 1 - rt / 0.16 : clamp((rt - 0.16) / 0.16)) : 1, cara = !oculto || rt < 0.16;
      if (entra <= 0.01 || giro <= 0.01) continue;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(entra * giro, entra); ctx.translate(-cx, -cy);
      caja(ctx, x, y, s, s, 22, cara ? '#fdfaf2' : 'rgba(0,0,0,0.38)', cara ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.3)', 3);
      if (cara && fig) forma(ctx, fig.forma, fig.color, cx, cy, s * 0.33);
      if (!cara) { ctx.font = font(400, s * 0.4, BLACK); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(k + 1), cx, cy + 4); }
      ctx.restore();
    }
    if (oculto) {
      const w = (W - 140 - 48) / 3, revela = lt >= e.piensa && !e.ocultar;
      e.opciones.forEach((op, i) => {
        const sx = back((rt - 0.3 - i * 0.08) / 0.3); if (sx <= 0.01) return;
        const x = 70 + i * (w + 24), ok = revela && i === e.respuesta;
        alfa(ctx, revela && !ok ? 0.3 : 1);
        escala(ctx, sx * (ok ? 1 + 0.06 * back((lt - e.piensa) / 0.3) : 1), x + w / 2, 1290, () => {
          caja(ctx, x, 1240, w, 100, 50, ok ? VERDE : 'rgba(255,255,255,0.16)', ok ? '#fff' : null, 4);
          const t = `${'ABC'[i]}) ${op}`; let k = 44; ctx.font = font(700, k); while (ctx.measureText(t).width > w - 30 && k > 24) { k -= 2; ctx.font = font(700, k); }
          ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + w / 2, 1292);
        });
      });
      alfa(ctx, 1);
      if (!revela) reloj(ctx, W / 2, 1400, 46, e.piensa - lt, e.piensa - e.ver, e.tema);
      else sello(ctx, `¡ES LA ${'ABC'[e.respuesta]}!`, VERDE, lt - e.piensa, 1425);
    }
  },
  // Retos nuevos (scripts/lib/retos/*.mjs): el módulo dibuja el contenido; aquí van la píldora de nivel, el reloj y el sello
  nuevo(ctx, e, lt) {
    const m = RETOS[e.modulo];
    if (e.etiqueta) pildora(ctx, e.etiqueta, 290, e.tema, back(lt / 0.35));
    m.dibujar(ctx, e, lt, AYUDA);
    alfa(ctx, 1);
    if (e.sinReloj) return; // escenas sin cuenta atrás (por ejemplo «¿Lo recuerdas?»)
    const y = e.yReloj ?? 1340, ini = e.relojDesde ?? 0;
    if (lt < e.piensa) { if (lt >= ini) reloj(ctx, W / 2, y, 58, e.piensa - lt, e.piensa - ini, e.tema); }
    else if (m.conRespuesta !== false && (e.respuesta != null || e.sello)) {
      // e.sello: el texto de la revelación si «¡ES LA B!» no sirve (por ejemplo «¡VASO C!» cuando las letras de las
      // opciones no son las de los vasos); con confeti al revelar
      // e.selloTras: el sello espera a que termine la animación de la revelación (la chispa de las cuerdas, el zoom…)
      const rs = lt - e.piensa - (e.selloTras || 0);
      if (rs >= 0) { FX.confeti(ctx, W / 2, y, rs, { n: 45, semilla: (e.idx || 0) + 3 }); if (!e.sinOpciones) sello(ctx, e.sello || `¡ES LA ${'ABCD'[e.respuesta]}!`, VERDE, rs, y); }
    } else if (m.conRespuesta === false) sello(ctx, e.sello || '¿CUÁL ELEGISTE?', '#7b4bb7', lt - e.piensa, y);
  },
  cierre(ctx, e, lt) {
    const fin = ESCENAS.intro(ctx, { ...e, y0: e.y0 || (e.pedir ? 480 : 560) }, lt);
    if (e.pedir) botonesPedir(ctx, e, lt - (e._pedirEn ?? 1), Math.min(1290, fin + 40));
  }
};
// Figuras de «memoria»: círculo, cuadrado, triángulo, estrella, corazón y rombo, de color con contorno oscuro
function forma(ctx, tipo, color, cx, cy, r) {
  ctx.beginPath();
  if (tipo === 'circulo') ctx.arc(cx, cy, r, 0, Math.PI * 2);
  else if (tipo === 'cuadrado') ctx.roundRect(cx - r * 0.88, cy - r * 0.88, r * 1.76, r * 1.76, r * 0.18);
  else if (tipo === 'triangulo') { ctx.moveTo(cx, cy - r * 1.05); ctx.lineTo(cx + r * 1.05, cy + r * 0.8); ctx.lineTo(cx - r * 1.05, cy + r * 0.8); ctx.closePath(); }
  else if (tipo === 'rombo') { ctx.moveTo(cx, cy - r * 1.1); ctx.lineTo(cx + r * 0.85, cy); ctx.lineTo(cx, cy + r * 1.1); ctx.lineTo(cx - r * 0.85, cy); ctx.closePath(); }
  else if (tipo === 'estrella') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r * 1.08; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); }
  else { const k = r * 1.05; ctx.moveTo(cx, cy + k * 0.85); ctx.bezierCurveTo(cx - k * 1.3, cy + k * 0.05, cx - k * 0.75, cy - k * 1.05, cx, cy - k * 0.4); ctx.bezierCurveTo(cx + k * 0.75, cy - k * 1.05, cx + k * 1.3, cy + k * 0.05, cx, cy + k * 0.85); ctx.closePath(); }
  ctx.fillStyle = color; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(4, r * 0.1); ctx.strokeStyle = '#1d1d2b'; ctx.stroke();
}
// Opciones A/B/C(/D) una debajo de otra (las usan los retos nuevos); con la respuesta en verde si no es modo difícil
// Modo «sin opciones» (2026-12-05): en lugar de A/B/C, un letrero; al acabarse el tiempo, ahí mismo sale la respuesta en verde
function sinOpciones(ctx, e, lt, y) {
  if (lt >= e.piensa && !e.ocultar) {
    escala(ctx, back((lt - e.piensa) / 0.3), W / 2, y, () => {
      caja(ctx, 70, y - 95, W - 140, 235, 48, VERDE, '#fff', 6);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = font(700, 40); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillText('LA RESPUESTA ES', W / 2, y - 53);
      bloque(ctx, fit(ctx, e.opciones[e.respuesta], W - 220, 160, { from: 92, to: 40, peso: 400, fam: BLACK }), W / 2, y - 30, 160);
    });
    return alfa(ctx, 1);
  }
  const s = back((lt - 0.2) / 0.4); if (s <= 0.01) return;
  escala(ctx, s, W / 2, y, () => {
    caja(ctx, 130, y - 95, W - 260, 190, 48, 'rgba(0,0,0,0.35)', e.tema.acento, 5);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(400, 64, BLACK); ctx.fillStyle = '#fff'; ctx.fillText('SIN OPCIONES 😈', W / 2, y - 30);
    ctx.font = font(700, 42); ctx.fillStyle = e.tema.acento; ctx.fillText('Dila antes de que acabe el tiempo', W / 2, y + 45);
  });
  alfa(ctx, 1);
}
function botones(ctx, e, lt, y0, { alto = 120, sep = 145 } = {}) {
  if (e.sinOpciones) return sinOpciones(ctx, e, lt, y0 + Math.min(e.opciones.length * sep, 400) / 2 - 20);
  const revela = lt >= e.piensa && !e.ocultar, rt = lt - e.piensa;
  e.opciones.forEach((op, i) => {
    const y = y0 + i * sep, ok = i === e.respuesta, s0 = back((lt - 0.15 - i * 0.08) / 0.35);
    const s = s0 * (revela && ok ? 1 + 0.06 * back(rt / 0.3) : 1);
    alfa(ctx, revela && !ok ? 0.3 : 1);
    if (s > 0.01) escala(ctx, s, W / 2, y + alto / 2, () => {
      caja(ctx, 110, y, W - 220, alto, alto / 2, revela && ok ? VERDE : 'rgba(255,255,255,0.14)', revela && ok ? '#fff' : null, 4);
      bloque(ctx, fit(ctx, `${'ABCD'[i]})  ${op}`, W - 300, alto - 24, { from: 52, to: 28, peso: 700 }), W / 2, y + 12, alto - 24);
    });
  });
  alfa(ctx, 1);
}
// Lo que reciben los retos nuevos para dibujar
// Desde 2026-12-14 también los efectos de scripts/lib/efectos.mjs: suave, suave5, elastico, campana, tramo, lerp, azarDe,
// ruido, bezier, arco, curva, puntoEn, trazo, largo, confeti, chispas, onda, destello, brillo, revelar, temblor,
// sacudida, foco, zoom, entrar y escribir; y A.sello (el sello verde o morado del motor)
const AYUDA = { ...FX, W, H, VERDE, ROJO, SANS, BLACK, font, caja, fit, bloque, back, ease, clamp, emoji, escala, alfa, botones, forma, panel, wrap, sello: (...a) => sello(...a), reloj: (...a) => reloj(...a) };
function sello(ctx, texto, color, rt, y = 1335) {
  if (TAPA_SELLO) return;
  const s = back(rt / 0.3);
  escala(ctx, s, W / 2, y, () => {
    ctx.font = font(400, 70, BLACK); const w = ctx.measureText(texto).width + 80;
    caja(ctx, (W - w) / 2, y - 60, w, 120, 60, color, '#fff', 5);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, W / 2, y + 4);
  });
}

// ---------- capas del motor: gancho, remate, final y petición (2026-12-22) ----------
// Dónde va el sello de cada tipo de ronda (ahí mismo entra el remate de la mitad: el reloj ya terminó y no tapa nada)
const ySello = (e) => e.tipo === 'nuevo' ? (e.yReloj ?? 1340) : { emoji: 1050, visual: 1345, cuadros: 1350, memoria: 1420, vf: 1335, prefieres: 1375, debate: 1600, dato: 1420 }[e.tipo] ?? (e.geo || e.bandera ? 1360 : 1335);
// Arranque rápido: el primer reto está en pantalla desde el cuadro 0 (que es la portada) un poco más chico, con el gancho
// encima; al terminar, el gancho sale por arriba y el reto ocupa su lugar. out: 0 mientras dura el gancho, 1 cuando ya se fue
const salidaGancho = (e, lt) => clamp((lt - (e._arr.T - 0.12)) / 0.38);
const FIN_CONTENIDO = { emoji: 1170, debate: 1455 }, INICIO_CONTENIDO = { visual: 165 }, TITULO = { y: 380, max: 112, parejo: true };
function finTitulo(ctx, e) {
  if (e._finTitulo == null) { ctx.save(); ctx.globalAlpha = 0; e._finTitulo = ganchoDebate(ctx, e.arranque.titulo, { W, ...TITULO, ancho: W - 90, fuente: BLACK + EMOJI }); ctx.restore(); }
  return e._finTitulo;
}
function capaGancho(ctx, e, lt) {
  const a = e.arranque, out = salidaGancho(e, lt); if (out >= 1) return;
  const claro = e.tipo === 'visual', acento = claro ? '#d92b3a' : e.tema.acento, tinta = claro ? '#16130f' : '#fff', entra = FX.campana(lt / 0.32);
  ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(0, -300 * out * out);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 640); ctx.clip(); rayos(ctx, 420, lt, acento); ctx.restore();
  escala(ctx, 1 + 0.07 * entra, W / 2, 420, () => {
    cinta(ctx, a.frase, 286, lt, a.dice, { acento, claro });
    ganchoDebate(ctx, a.titulo, { W, ...TITULO, ancho: W - 90, fuente: BLACK + EMOJI, base: tinta, acento, sombra: !claro });
  });
  ctx.restore();
}
// Remate de la mitad: la frase que dice el narrador, en una nota que entra torcida donde estaba el reloj
function notaRemate(ctx, e, rt) {
  if (rt < 0) return;
  const s = back(rt / 0.28), f = fit(ctx, e.remate.texto, W - 260, 128, { from: 56, to: 34, peso: 400, fam: BLACK, lh: 1.12, parejo: true });
  // Un poco más abajo si son dos líneas, para no pisar las opciones; yRemate: donde el reto deja su propio letrero
  const y = Math.min(1600, (e.yRemate ?? (e.tipo === 'debate' ? (e.muestra ? 1535 : 1480) : ySello(e))) + (f.lines.length - 1) * 22);
  ctx.font = font(400, f.size, BLACK); const w = Math.min(W - 110, Math.max(...f.lines.map((l) => ctx.measureText(l).width)) + 110), h = f.lines.length * f.lh + 44;
  FX.chispas(ctx, W / 2, y, rt, { r0: 120, r1: 460, color: e.tipo === 'visual' ? '#7b4bb7' : '#fff6c2' });
  ctx.save(); ctx.translate(W / 2, y); ctx.rotate(-0.025 * Math.min(1, s) + 0.008 * Math.sin(rt * 5)); ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10; caja(ctx, -w / 2, -h / 2, w, h, 26, '#fff'); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  caja(ctx, -w / 2, -h / 2, w, h, 26, null, '#7b4bb7', 6);
  const sombra = SOMBRA; SOMBRA = false; bloque(ctx, f, 0, -h / 2, h, '#1b1530'); SOMBRA = sombra;
  if (e.remate.emoji) emoji(ctx, e.remate.emoji, w / 2 - 14, -h / 2 + 4, 64);
  ctx.restore();
}
// Último nivel: el borde late en rojo, cada vez más, hasta que se acaba el tiempo
function tension(ctx, e, lt) {
  const ini = e.relojDesde || e.escribe || 0, u = clamp((lt - ini) / Math.max(0.5, (e.piensa ?? e.dur) - (e.escribe ? 0 : ini))); if (u <= 0 || (e.piensa != null && lt >= e.piensa + (e.escribe || 0))) return;
  const x = lt % 1, late = Math.exp(-7 * x) + 0.6 * Math.exp(-7 * Math.abs(x - 0.2)), g = ctx.createRadialGradient(W / 2, 800, 520, W / 2, 800, 1240);
  g.addColorStop(0, 'rgba(255,40,50,0)'); g.addColorStop(1, `rgba(255,40,50,${(0.16 + 0.3 * u) * (0.45 + 0.55 * late)})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// La petición del cierre (una sola vez): el corazón se llena y «SEGUIR» se aprieta cuando la voz lo dice
function botonesPedir(ctx, e, t, y) {
  const s = back((t + 0.5) / 0.35); if (s <= 0.01) return;
  const h = 116, k1 = 1 - 0.12 * FX.campana((t - 0.35) / 0.25), k2 = 1 - 0.1 * FX.campana((t - 1.05) / 0.25), like = t > 0.45, sigue = t > 1.15;
  escala(ctx, s, W / 2, y + h / 2, () => {
    escala(ctx, k1, 270, y + h / 2, () => { caja(ctx, 90, y, 360, h, h / 2, like ? '#ff3b5c' : 'rgba(255,255,255,0.16)', '#fff', 4); ctx.font = font(400, 48, BLACK); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('LIKE', 316, y + h / 2 + 4); emoji(ctx, like ? '❤️' : '🤍', 186, y + h / 2 + 2, 64); });
    escala(ctx, k2, 730, y + h / 2, () => { caja(ctx, 480, y, 510, h, h / 2, sigue ? VERDE : e.tema.acento, '#fff', 4); ctx.font = font(400, 48, BLACK); ctx.fillStyle = sigue ? '#fff' : '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sigue ? 'SIGUIENDO ✅' : '+ SEGUIR', 735, y + h / 2 + 4); });
  });
  if (like) FX.chispas(ctx, 186, y + h / 2, t - 0.45, { r0: 60, r1: 170, color: '#ff8fa3', n: 12 });
  if (sigue) FX.confeti(ctx, 735, y + h / 2, t - 1.15, { n: 40, semilla: 9 });
}

// ---------- audio ----------
function tono(buf, t, f, dur, vol, { tipo = 'sine', ataque = 0.004, caida = dur / 3, barrido = 0 } = {}) {
  const i0 = Math.floor(t * SR), n = Math.floor(dur * SR);
  let fase = 0;
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const x = i / SR, env = Math.min(1, x / ataque) * Math.exp(-x / caida);
    fase += 2 * Math.PI * (f + barrido * x / dur) / SR;
    const w = tipo === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(fase)) : Math.sin(fase) + 0.25 * Math.sin(2 * fase);
    buf[i0 + i] += vol * env * w;
  }
}
function ruido(buf, t, dur, vol) {
  const i0 = Math.floor(t * SR), n = Math.floor(dur * SR); let y = 0;
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const x = i / n, env = Math.sin(Math.PI * x) ** 2, k = 0.04 + 0.4 * x; // filtro que se abre: suena a «whoosh»
    y += k * ((Math.random() * 2 - 1) - y); buf[i0 + i] += vol * env * y;
  }
}
const SONIDOS = {
  pop: (b, t) => tono(b, t, 520, 0.12, 0.35, { barrido: 700, caida: 0.05 }),
  tick: (b, t) => tono(b, t, 1800, 0.04, 0.18, { caida: 0.01 }),
  tock: (b, t) => tono(b, t, 1200, 0.05, 0.22, { caida: 0.012 }),
  whoosh: (b, t) => ruido(b, t, 0.35, 0.5),
  bien: (b, t) => { tono(b, t, midiFreq(84), 0.5, 0.25, { caida: 0.18 }); tono(b, t + 0.09, midiFreq(91), 0.7, 0.25, { caida: 0.25 }); },
  mal: (b, t) => { tono(b, t, 220, 0.35, 0.22, { tipo: 'tri', barrido: -80, caida: 0.15 }); },
  final: (b, t) => [72, 76, 79, 84].forEach((m, i) => tono(b, t + i * 0.11, midiFreq(m), 0.9, 0.2, { caida: 0.3 })),
  // 2026-12-14 (retos nuevos). Los sonidos aceptan argumentos: [t, 'nota', 64, 0.4] = la nota MIDI 64 durante 0,4 s
  nota: (b, t, midi = 69, dur = 0.4) => { tono(b, t, midiFreq(midi), dur, 0.26, { tipo: 'tri', caida: dur * 0.6 }); tono(b, t, midiFreq(midi + 12), dur * 0.6, 0.08, { caida: dur * 0.3 }); },
  // Redoble de tambor (ruido en golpecitos cada vez más seguidos) para el suspenso antes de revelar
  redoble: (b, t, dur = 1.4) => { let x = 0; for (let k = 0; x < dur; k++) { ruidoCorto(b, t + x, 0.05, 0.14 + 0.18 * (x / dur)); x += Math.max(0.035, 0.09 - 0.05 * (x / dur)); } },
  tada: (b, t) => { [60, 64, 67].forEach((m) => tono(b, t, midiFreq(m), 0.25, 0.16, { caida: 0.08 })); [72, 76, 79, 84].forEach((m) => tono(b, t + 0.18, midiFreq(m), 1.2, 0.15, { caida: 0.45 })); },
  brillo: (b, t) => [88, 91, 95, 100].forEach((m, i) => tono(b, t + i * 0.05, midiFreq(m), 0.35, 0.07, { caida: 0.12 })),
  clic: (b, t) => tono(b, t, 2600, 0.025, 0.2, { caida: 0.006 }),
  boom: (b, t) => { tono(b, t, 90, 0.6, 0.45, { barrido: -50, caida: 0.2 }); ruidoCorto(b, t, 0.25, 0.3); },
  // Latido: dos golpes graves (el último nivel)
  latido: (b, t, v = 0.4) => { tono(b, t, 74, 0.2, v, { barrido: -24, caida: 0.07 }); tono(b, t + 0.2, 62, 0.22, v * 0.75, { barrido: -20, caida: 0.08 }); },
  zumbido: (b, t, dur = 0.35) => tono(b, t, 140, dur, 0.18, { tipo: 'tri', caida: dur })
};
// Golpe de ruido corto (sin el filtro del «whoosh»): tambor, choque
function ruidoCorto(buf, t, dur, vol) {
  const i0 = Math.floor(t * SR), n = Math.floor(dur * SR);
  for (let i = 0; i < n && i0 + i < buf.length; i++) buf[i0 + i] += vol * (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.25));
}

// ---------- duración ----------
// En Facebook los Reels de 45 a 60 s tienen unas 7 veces más vistas que los de 15 a 30, así que ninguno baja de 55 s.
// El tope es 59.5 s porque las historias de Facebook e Instagram no aceptan más de 60.
export const DURACION_MIN = 55, DURACION_MAX = 59.5;
const total = (escenas) => escenas.reduce((a, e) => a + e.dur, 0);
// Si falta tiempo, se reparte entre las escenas de contenido (más tiempo para leer o ver la respuesta; la cuenta atrás
// no cambia). Si sobra, se recorta de esas mismas sin tocar la cuenta atrás ni dejar menos de 1.4 s para la respuesta.
// e.finExtra: segundos que necesita la revelación después del reloj (vasos, cuerdas…); e.pisoDur: mínimo fijo; e._arr: el
// arranque rápido corre el reloj de la primera ronda
function piso(e) {
  const corre = e._arr?.corre || 0;
  return Math.max(e.pisoVoz || 0, (e.pisoDur || 0) + (e.pisoDur ? corre : 0), e.piensa != null ? (e.escribe || 0) + e.piensa + corre + (e.finExtra ?? (e.ocultar ? 0.8 : 1.4)) : 3.5);
}
export function ajustarDuracion(escenas, { min = DURACION_MIN, max = DURACION_MAX } = {}) {
  const contenido = escenas.filter((e) => e.tipo !== 'intro' && e.tipo !== 'cierre');
  if (!contenido.length) return escenas;
  const antes = total(escenas);
  if (antes < min) { const extra = (min + 0.3 - antes) / contenido.length; for (const e of contenido) e.dur += extra; }
  else if (antes > max) {
    const holgura = contenido.reduce((a, e) => a + Math.max(0, e.dur - piso(e)), 0);
    const quitar = Math.min(antes - (max - 0.3), holgura);
    for (const e of contenido) e.dur -= (Math.max(0, e.dur - piso(e)) / (holgura || 1)) * quitar;
  }
  if (total(escenas) < min) throw new Error(`El Reel dura ${total(escenas).toFixed(1)} s: el mínimo es ${min} s`);
  return escenas;
}

// ---------- render ----------
// escenas: [{ tipo, dur, tema: id de TEMAS, idx?, total?, sonidos?: [[t, nombre]] }]
// estilo: pop | dembow | lofi | electro | synthwave (scripts/lib/musica.mjs). outIG: además, una copia con solo los
// efectos (sin música), para ponerle en Instagram una canción del catálogo autorizado de Meta
// duracion: { min, max } si el formato tiene otro rango (por ejemplo «Cómo se hace», que pasa del minuto)
// dinamico: transiciones entre rondas, golpe al acabarse el tiempo y tensión en la última (los videos de retos)
// e.arranque: { frase, titulo } = arranque rápido en la primera ronda · e.remate: { texto, t0 } = remate de la mitad (lib/arranque.mjs)
// voz: e.voz en una escena es lo que dice el narrador al empezarla (en «linea», una frase por máquina). Si la frase no
// cabe, la escena se alarga. voz: false lo apaga (por ejemplo en la vista previa de un cuadro)
export async function renderQuiz({ escenas, out, melodia, estilo = 'pop', semilla = Date.now(), outIG, emojiFont = '', still, duracion, voz = true, dinamico = false, log = (m) => process.stderr.write(m) }) {
  EMOJI = emojiFont ? `, ${emojiFont}` : '';
  const narrado = prepararVoz(escenas, log, { voz: voz && still == null, estimar: still != null });
  // Nunca más de 59.5 s (ni menos del mínimo del formato): ver ajustarDuracion. Si lo que se narra no cabe, se quita lo opcional
  recortarVoz(escenas, duracion?.max ?? DURACION_MAX, log);
  const antes = total(escenas); ajustarDuracion(escenas, duracion);
  if (Math.abs(total(escenas) - antes) > 0.05) log(`Duración ajustada: ${antes.toFixed(1)} → ${total(escenas).toFixed(1)} s\n`);
  let t0 = 0;
  const lista = escenas.map((e) => { const r = { ...e, t0, tema: TEMAS[e.tema] || TEMAS.noticias }; t0 += e.dur; return r; });
  // «linea»: un «whoosh» cada vez que la cámara viaja a la máquina siguiente (con la duración ya ajustada)
  for (const e of lista) if (e.tipo === 'linea' && e.whoosh) {
    const n = e.pasos.length, sec = e.dur / n, viaje = Math.min(1.6, sec * 0.2);
    e.sonidos = [...(e.sonidos || []), ...e.pasos.slice(1).map((_, i) => [sec * (i + 1) - viaje * 0.58, 'whoosh'])];
  }
  const dur = t0, frames = Math.ceil(dur * FPS);
  const cv = createCanvas(W, H), ctx = cv.getContext('2d');
  for (const e of lista) for (const k of ['A', 'B']) if (e[`foto${k}`]) e[`img${k}`] = await loadImage(fs.readFileSync(e[`foto${k}`])).catch(() => null);
  // Banderas de los retos de geografía (el emoji dibujado aparte; en «cuadros», cada una con su variante)
  const fam = EMOJI ? EMOJI.slice(2) : '';
  for (const e of lista) {
    if (e.geo) { e.imgGeo = banderaCanvas(e.geo.c, fam); if (e.geo.modo === 'gris') e.imgGris = variante(e.imgGeo, 'gris'); }
    if (e.items) for (const it of e.items) it.img = variante(banderaCanvas(it.c, fam), it.v || 'real');
  }
  // Imagen de fondo (e.imagen) y recortes de la portada (e.recortes)
  for (const e of lista) {
    if (e.imagen) e.imgFondo = await loadImage(fs.readFileSync(e.imagen)).catch(() => null);
    if (e.recortes) e.imgRecortes = await Promise.all(e.recortes.map((f) => loadImage(fs.readFileSync(f)).catch(() => null)));
  }
  for (const e of lista) if (e.imagenObj) e.imgObj = await loadImage(fs.readFileSync(e.imagenObj)).catch(() => null);
  for (const e of lista) if (e.fotos) e.imgs = await Promise.all(e.fotos.map((f) => (f ? loadImage(fs.readFileSync(f)).catch(() => null) : null)));
  // Objetos 3D de las máquinas de «Cómo se hace» (lo que entra, lo que sale y los ingredientes)
  const glifos = lista.flatMap((e) => (e.pasos || (e.maquina ? [e] : [])).flatMap((p) => [p.entrada, p.salida, ...(p.extra || [])]));
  if (glifos.length) await cargarObjetos([...glifos, '❄️', '✅', '🚚', '🏪', '📦']);
  const conVideo = lista.filter((e) => e.fondo);
  // Rondas (para las transiciones) y la última, con latidos mientras corre su reloj
  if (dinamico) lista.forEach((e, i) => {
    e._ronda = e.idx != null && !e.propio; e._entra = e._ronda && i > 0;
    if (e._ronda && e.idx === e.total - 1 && e.total > 2 && e.piensa != null && !e.sinReloj) {
      e._ultima = true; const ini = e.relojDesde || e.escribe || 0, fin = e.piensa + (e.escribe || 0);
      e.sonidos = [...(e.sonidos || [])]; for (let k = Math.ceil(ini); k < fin - 0.3; k++) e.sonidos.push([k, 'latido', 0.24 + 0.2 * (k - ini) / (fin - ini)]);
    }
  });
  const dibujar = (t, debajo) => {
    const e = lista.find((x) => t < x.t0 + x.dur) || lista.at(-1), real = t - e.t0, arr = e._arr, lt = arr ? arr.hora(real) : real;
    // Formatos con cara propia (por ejemplo «¿Lo recuerdas?»): el módulo dibuja el cuadro entero, sin fondo ni cabecera
    if (e.propio && RETOS[e.propio]?.pantalla) { FADE = 1; SOMBRA = false; ctx.globalAlpha = 1; RETOS[e.propio].pantalla(ctx, e, lt, t, AYUDA); ctx.globalAlpha = 1; if (e.remate) notaRemate(ctx, e, real - e.remate.en); return; }
    // Con video, el canvas es una capa transparente (velo y texto) que ffmpeg pone encima del clip
    if (e.fondo) { ctx.clearRect(0, 0, W, H); if (debajo) ctx.drawImage(debajo, 0, 0, W, H); velo(ctx); }
    else if (e.imgFondo) { fondoImagen(ctx, e.imgFondo, real, e.dur, e.idx % 2 ? -1 : 1); velo(ctx); }
    else if (FONDOS[e.tipo]) FONDOS[e.tipo](ctx, e, t);
    else fondo(ctx, e.tema, t);
    if (e._ultima) tension(ctx, e, lt);
    SOMBRA = !!(e.fondo || e.imgFondo);
    const claro = e.tipo === 'visual';
    if (e.idx != null) cabecera(ctx, e.tema, e.idx, e.total, real / e.dur, { lt: e._entra ? real : 9, claro, y: claro ? 132 : 172 }); else marca(ctx, e.tema, 235);
    // Salida: las escenas se desvanecen el último cuarto de segundo
    FADE = e === lista.at(-1) ? 1 : clamp((e.dur - real) / 0.22);
    alfa(ctx, 1);
    ctx.save();
    if (dinamico && e._ronda) {
      // Transición: la ronda que termina sale disparada a la izquierda y la siguiente entra desde la derecha
      const sale = clamp(1 - (e.dur - real) / 0.2), entra = e._entra ? 1 - ease(real / 0.26) : 0;
      if (sale > 0) ctx.translate(-W * 0.7 * sale * sale, 0); else if (entra > 0) ctx.translate(W * 0.55 * entra, 0);
      // Se acabó el tiempo: un golpe de cámara
      const g = e.piensa != null && !e.revelaEnRonda ? FX.sacudida(lt, e.piensa + (e.escribe || 0), 0.3) : 0;
      if (g > 0) ctx.translate(FX.ruido(lt * 26, 5) * 16 * g, FX.ruido(lt * 26, 12) * 16 * g);
      // La última se acerca despacio mientras corre el tiempo
      if (e._ultima) { const z = 1 + 0.03 * clamp(lt / e.piensa); ctx.translate(W / 2, 800); ctx.scale(z, z); ctx.translate(-W / 2, -800); }
      if (arr && e.arranque.titulo) {
        // Mientras dura el gancho, el reto (de su inicio, casi siempre y = 290, hasta su final) cabe entero debajo del título
        const o = FX.suave(salidaGancho(e, real)), ini = INICIO_CONTENIDO[e.tipo] || 290, y0 = finTitulo(ctx, e) + 34, k0 = Math.min(1, (1470 - y0) / ((FIN_CONTENIDO[e.tipo] || 1430) - ini)) * (0.97 + 0.03 * clamp(real / arr.T)), k = FX.lerp(k0, 1, o);
        ctx.translate(W / 2, FX.lerp(y0, ini, o)); ctx.scale(k, k); ctx.translate(-W / 2, -ini);
      }
    }
    RELOJ_TOTAL = arr && e.piensa != null && !e.relojDesde && !e.escribe ? e.piensa - arr.desde : 0;
    // Modo difícil (e.ocultar): la respuesta no se muestra aquí; la escena se queda quieta sin reloj y sale «¿LA TIENES?».
    // Todas las respuestas van juntas al final (escena «respuestas»)
    // e.revelaEnRonda (2026-12-14): retos cuya gracia es ver la respuesta (el vaso que se levanta, la cuerda que se
    // recorre, el zoom al panda): el módulo la anima aunque sea modo difícil
    const rem = e.remate ? real - e.remate.en : -1;
    if (e.ocultar && lt >= e.piensa && !e.revelaEnRonda) {
      SIN_RELOJ = true; ESCENAS[e.tipo](ctx, e, e.piensa - 0.001); SIN_RELOJ = false; alfa(ctx, 1);
      const yS = ySello(e), rs = lt - e.piensa;
      if (rem < 0) {
        FX.chispas(ctx, W / 2, yS, rs, { r0: 150, r1: 420, color: claro ? '#7b4bb7' : '#fff6c2' }); sello(ctx, '¿LA TIENES? 👀', '#7b4bb7', rs, yS);
        // En las dos primeras se avisa dónde están las respuestas (en el arranque rápido no hay portada que lo diga)
        if (e.avisa) { alfa(ctx, ease((rs - 0.15) / 0.25)); ctx.font = font(400, 38, BLACK); ctx.fillStyle = claro ? '#16130f' : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Las respuestas, al final', W / 2, yS + 98); alfa(ctx, 1); }
      }
    } else { TAPA_SELLO = rem >= 0; ESCENAS[e.tipo](ctx, e, lt); TAPA_SELLO = false; }
    RELOJ_TOTAL = 0;
    alfa(ctx, 1);
    if (e.remate) notaRemate(ctx, e, rem);
    ctx.restore();
    if (e.credito) { ctx.globalAlpha = FADE; credito(ctx, e.credito); }
    FADE = 1; ctx.globalAlpha = 1; SOMBRA = false;
    if (arr && e.arranque.titulo) capaGancho(ctx, e, real);
  };
  if (still != null) {
    // Vista previa: el cuadro del clip en ese instante debajo del texto
    const e = lista.find((x) => +still < x.t0 + x.dur) || lista.at(-1); let debajo = null;
    if (e.fondo) {
      const png = path.join(os.tmpdir(), `cuadro-${process.pid}.png`);
      spawnSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(Math.max(0, +still - e.t0)), '-i', e.fondo, '-frames:v', '1', '-vf', `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`, png]);
      debajo = await loadImage(fs.readFileSync(png)).catch(() => null); fs.rmSync(png, { force: true });
    }
    dibujar(+still, debajo); fs.writeFileSync(out, cv.toBuffer('image/png')); return { out, duration: dur };
  }

  // Audio: música propia + efectos de cada escena (por separado, para la copia de Instagram); limitador suave al final
  const largo = Math.ceil((dur + 0.5) * SR), efectos = new Float32Array(largo), mus = new Float32Array(largo);
  for (const e of lista) {
    // En el arranque rápido los sonidos de la primera ronda se corren con ella; los de su entrada ya pasaron
    for (const [t, s, ...args] of e.sonidos || []) { if (e._arr && t < e._arr.desde) continue; SONIDOS[s]?.(efectos, e.t0 + t + (e._arr?.corre || 0), ...args); }
    if (e._arr) { SONIDOS.pop(efectos, e.t0); SONIDOS.whoosh(efectos, e.t0 + Math.max(0, e._arr.T - 0.2)); }
    if (e.remate) SONIDOS.pop(efectos, e.t0 + e.remate.en);
    if (e.tipo === 'respuestas') SONIDOS.brillo(efectos, e.t0 + 0.4 + e.lista.length * e.paso);
  }
  pistaMusical(mus, dur, { estilo, semilla, SR });
  // Narración: cada frase en su momento; la música baja mientras habla (y vuelve a subir despacio)
  const narra = new Float32Array(largo), baja = new Float32Array(largo);
  if (narrado) {
    for (const e of lista) for (const p of e._piezas || []) {
      const a = p.audio; if (!a || p.fuera) continue;
      // e.vozEn: el segundo (dentro de la escena) en que empieza cada frase (por ejemplo, los pasos del mentalista)
      const ini = Math.round((e.t0 + (e.tipo === 'linea' ? p.i * (e.dur / e.pasos.length) + VOZ_PASO : p.en)) * SR);
      for (let k = 0; k < a.length && ini + k < largo; k++) narra[ini + k] += a[k];
      // Se queda abajo 0,7 s después de cada frase: en las pausas cortas no vuelve a subir de golpe
      for (let k = Math.max(0, ini - 0.2 * SR); k < Math.min(largo, ini + a.length + 0.7 * SR); k++) baja[k] = 1;
    }
    let v = 0; const sube = 1 / (1.2 * SR), cae = 1 / (0.12 * SR);
    for (let i = 0; i < largo; i++) { v += baja[i] > v ? Math.min(cae, baja[i] - v) : -Math.min(sube, v - baja[i]); baja[i] = v; }
  }
  // Con narrador, la música va a un nivel fijo (−24 dB RMS, la voz anda por −17) y baja ~9 dB más mientras habla: queda
  // unos 16 dB por debajo de la voz, como en la radio. Antes quedaba a 6 dB y en las pausas subía por encima de la voz.
  const rmsMus = Math.sqrt(mus.reduce((s, x) => s + x * x, 0) / mus.length) || 1;
  const gMus = narrado ? 0.06 / rmsMus : 0.75;
  const buf = efectos.map((x, i) => Math.tanh((x + gMus * mus[i] * (1 - 0.65 * baja[i]) + 0.95 * narra[i]) * 1.2) * 0.9);
  const wav = `${os.tmpdir()}/quiz-${process.pid}-${Date.now()}.wav`;
  fs.writeFileSync(wav, wavBuffer(buf, SR));
  const wavIG = outIG ? wav.replace(/\.wav$/, '-efectos.wav') : null;
  if (wavIG) fs.writeFileSync(wavIG, wavBuffer(efectos.map((x, i) => Math.tanh((x + 0.95 * narra[i]) * 1.2) * 0.9), SR));
  // Volumen medido y corregido a −14 LUFS con pico bajo −1 dBTP; si falla, el loudnorm de una pasada (se queda ~2 LU corto).
  // La copia sin música se nivela solo si lleva voz: con puros efectos quedarían a todo volumen
  const listo = (f) => { const n = f.replace(/\.wav$/, '-nivel.wav'), r = nivelar(ffmpegPath, f, n); if (r) { fs.renameSync(n, f); log(`Volumen: ${r.lufs} LUFS, pico ${r.pico} dBTP\n`); } return !!r; };
  const nivelado = listo(wav); if (wavIG && narrado) listo(wavIG);

  // Sin video: el canvas es el cuadro entero. Con video: cada escena aporta su clip (o negro), se concatenan y el
  // canvas (con transparencia) va encima
  const color = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p';
  const entradas = []; let mapa = ['-map', '0:v', '-map', '1:a', '-vf', color];
  if (conVideo.length) {
    const partes = lista.map((e, i) => {
      const d = e.dur.toFixed(3);
      if (!e.fondo) return `color=c=black:s=${W}x${H}:r=${FPS}:d=${d},format=yuv420p,setsar=1[b${i}]`;
      // e.fondoDesde: segundo del clip donde empieza (capturas propias largas: se elige el momento)
      const k = 2 + conVideo.indexOf(e); entradas.push('-stream_loop', '-1', ...(e.fondoDesde ? ['-ss', String(e.fondoDesde)] : []), '-t', d, '-i', e.fondo);
      return `[${k}:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=${FPS},trim=duration=${d},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[b${i}]`;
    });
    const filtro = `${partes.join(';')};${lista.map((_, i) => `[b${i}]`).join('')}concat=n=${lista.length}:v=1:a=0[fondo];[0:v]format=rgba[capa];[fondo][capa]overlay=0:0:format=auto,${color}[v]`;
    mapa = ['-filter_complex', filtro, '-map', '[v]', '-map', '1:a'];
  }
  const args = ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0', '-i', wav, ...entradas, ...mapa,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '5M', '-bufsize', '10M', '-profile:v', 'high', '-level:v', '4.2', '-g', String(FPS * 2),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    ...(nivelado ? [] : ['-af', 'loudnorm=I=-14:TP=-1.5:LRA=11']), '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', '-t', dur.toFixed(3), '-movflags', '+faststart', out];
  const ff = spawn(ffmpegPath, args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = ''; ff.stderr.on('data', (d) => { err += d; });
  const fin = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', (c) => c === 0 ? res() : rej(new Error(`ffmpeg terminó con código ${c}: ${err.trim().slice(-600)}`))); });
  ff.stdin.on('error', () => {});
  const ti = Date.now();
  try {
    for (let i = 0; i < frames; i++) {
      dibujar(i / FPS);
      if (!ff.stdin.write(Buffer.from(cv.data()))) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % (FPS * 10) === 0) log(`  ${Math.round(100 * i / frames)}%\n`);
    }
    ff.stdin.end(); await fin;
    // Copia para Instagram: el mismo video, con solo los efectos
    if (wavIG) {
      const r = spawnSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-i', out, '-i', wavIG, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-t', dur.toFixed(3), '-movflags', '+faststart', outIG]);
      if (r.status !== 0) log(`No se pudo hacer la copia para Instagram: ${String(r.stderr).slice(-200)}\n`);
    }
  } finally { fs.rmSync(wav, { force: true }); if (wavIG) fs.rmSync(wavIG, { force: true }); }
  log(`  listo en ${((Date.now() - ti) / 1000).toFixed(1)} s\n`);
  return { out, outIG: outIG && fs.existsSync(outIG) ? outIG : null, duration: +dur.toFixed(3), narrado: !!narrado };
}

// La frase de una escena empieza a VOZ_INI s; en «linea», VOZ_PASO s después de llegar a cada máquina, y la cámara no
// viaja a la siguiente hasta que termina (más 1,8 s para el viaje)
const VOZ_INI = 0.3, VOZ_PASO = 0.3;
// Cada escena con voz queda con e._piezas: [{ clase, audio, largo, en }] (gancho, frases de la escena y remate) en su segundo.
// Sin voz (falló o es una vista previa) el gancho y el remate se calculan igual con su largo aproximado, para que el texto salga
function prepararVoz(escenas, log, { voz = true, estimar = false } = {}) {
  for (const e of escenas) {
    const propias = [e.voz].flat().filter(Boolean).map((texto, i) => ({ clase: 'escena', i, texto }));
    e._piezas = [...(e.arranque ? [{ clase: 'gancho', texto: e.arranque.frase }] : []), ...propias, ...(e.remate ? [{ clase: 'remate', texto: e.remate.texto }] : [])];
    e._durBase ??= e.dur; e.dur = e._durBase; // varios cuadros con --still usan las mismas escenas
  }
  const todas = escenas.flatMap((e) => e._piezas), ti = Date.now();
  const audios = voz && todas.length ? narrar(todas.map((p) => p.texto), { SR, log }) : null;
  todas.forEach((p, k) => { p.audio = audios?.[k] || null; p.largo = p.audio ? p.audio.length / SR : p.texto.length / VOZ_CPS; });
  for (const e of escenas) {
    if (!audios && !estimar) e._piezas = e._piezas.filter((p) => p.clase !== 'escena');
    if (e._piezas.length || e.arranque) colocarVoz(e);
  }
  if (audios) log(`Narración: ${todas.length} frases en ${((Date.now() - ti) / 1000).toFixed(1)} s\n`);
  return !!audios;
}
// Pone cada frase en su segundo: nunca empieza una antes de que acabe la anterior y la escena no termina hasta que se calla
function colocarVoz(e) {
  const ps = e._piezas.filter((p) => !p.fuera), propias = ps.filter((p) => p.clase === 'escena');
  if (e.tipo === 'linea') { e.pisoVoz = propias.length ? e._piezas.length * (VOZ_PASO + Math.max(...propias.map((p) => p.largo)) + 1.8) : 0; e.dur = Math.max(e._durBase, e.pisoVoz); return; }
  if (e.arranque) { const g = ps.find((p) => p.clase === 'gancho'); e.arranque.dice = g?.largo; e._arr = tiempoArranque(e, { voz: g?.largo, propia: propias.length > 0 && !e.revelaTras }); }
  const corre = e._arr?.corre || 0, T = e._arr ? e._arr.T + 0.03 : 0;
  e.dur = e._durBase + corre;
  let fin = 0, cola = 0;
  for (const p of ps) {
    if (p.clase === 'gancho') p.en = 0.04;
    else if (p.clase === 'remate') p.en = Math.max(e.remate.t0 + corre, fin + 0.15);
    else p.en = Math.max(T, (e.vozEn?.[p.i] ?? (p.i ? fin - corre + 0.2 : e.tope ? 0.1 : VOZ_INI)) + corre, fin ? fin + 0.15 : 0);
    fin = p.en + p.largo; cola = p.clase === 'remate' ? 0.35 : p.clase === 'gancho' || e.tope ? 0.2 : 0.6;
  }
  if (e.remate) { const p = ps.find((x) => x.clase === 'remate'); e.remate.en = p ? p.en : e.remate.t0 + corre; if (!p) { fin = Math.max(fin, e.remate.en); cola = 1.3; } }
  // Para los módulos (mentalista): cuándo empezó cada frase, en el tiempo de la ronda
  e._vozIni = Array.isArray(e.vozEn) ? propias.map((p) => p.en - corre) : undefined;
  // Portada (e.tope): dura lo que su frase, que se elige corta (INICIO_MAX), y nunca menos que su base
  if (e.tope) e._dice = propias[0]?.largo;
  if (e.pedir) e._pedirEn = propias.at(-1)?.en ?? 1;
  e.pisoVoz = ps.length || e.remate ? fin + cola : 0;
  e.dur = Math.max(e.dur, e.pisoVoz);
}
// Si con la voz no cabe en el máximo ni recortando las rondas hasta su piso, se quitan frases opcionales, en este orden:
// las de la portada que ya están escritas en pantalla (e.opcional: índices), el chiste final (queda escrito) y la voz del remate
function recortarVoz(escenas, max, log) {
  const minimo = () => escenas.reduce((a, e) => a + (e.tipo === 'intro' || e.tipo === 'cierre' ? e.dur : Math.min(e.dur, piso(e))), 0);
  const opciones = [...escenas.filter((e) => e.tipo === 'intro'), ...escenas.filter((e) => e.tipo === 'cierre')].flatMap((e) => (e.opcional || []).map((i) => [e, e._piezas?.find((p) => p.clase === 'escena' && p.i === i)]));
  for (const e of escenas) if (e.remate) opciones.push([e, e._piezas?.find((p) => p.clase === 'remate')]);
  for (const [e, p] of opciones) {
    if (minimo() <= max - 0.35) return;
    if (!p) continue;
    p.fuera = true; colocarVoz(e); log(`No cabe en ${max} s: sin «${p.texto}» en la voz\n`);
  }
  if (minimo() > max) log(`AVISO: el video no baja de ${minimo().toFixed(1)} s (máximo ${max})\n`);
}
