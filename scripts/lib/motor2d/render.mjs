// Dibuja un instante cualquiera de un episodio compilado (guion.mjs → compilar): escena con cámara, personajes,
// luces y atmósfera; transiciones; portada en el primer cuadro; gancho de 3 s; subtítulos palabra por palabra en la
// zona segura y tarjeta final «PARTE N+1 EN MI PERFIL». Cada cuadro depende solo de t.
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { W, H, FPS, SEGURA, clamp, lerp, ease, easeInOut, azar, hash, ruido1, PI2 } from './util.mjs';
import { preparar, poseBase, mezclar, mezclarExpr, dibujarPersonaje, esqueleto } from './personaje.mjs';
import { CICLOS, POSES } from './poses.mjs';
import { FONDOS, OBJETOS, pisoY, escalaZ } from './fondos.mjs';
import { iluminar, relampago, lluviaAfuera, lluviaVentana, niebla, polvo, acabado, humo } from './luz.mjs';
import { retrato } from './fondos-barrio.mjs';
import { PLANOS } from './guion.mjs';
import { envolvente } from './sonido.mjs';
import { dibujarInserto } from './pantallas.mjs';
import { huella } from './objetos-hospital.mjs';
import { relojDigital } from './fondos-depto.mjs';
import { emote, rayasImpacto } from './comedia.mjs';

const PX = 6.2; // píxeles por unidad del personaje con z = 0
const CACHE_ESC = 1.5;

export function fuentes(root) {
  const reg = (pkg, re, fam) => { const d = path.join(root, 'node_modules', '@fontsource', pkg, 'files'); for (const f of fs.readdirSync(d).filter((x) => re.test(x))) GlobalFonts.registerFromPath(path.join(d, f), fam); };
  reg('montserrat', /-latin(-ext)?-(300|800|900)-normal\.woff2$/, 'Montserrat');
  reg('playfair-display', /-latin(-ext)?-900-normal\.woff2$/, 'Playfair Display');
}

/* ---------- personajes: pista de estados en el tiempo ---------- */
const VEL_BASE = 76; // unidades por ciclo de caminar (dos pasos)
function aPx(v, fondo, def = 0.5) { if (typeof v === 'string') return (fondo.puntos?.[v]?.[0] ?? def) * W; return (v ?? def) * W; }
function aZ(v, z, fondo) { if (typeof v === 'string' && fondo.puntos?.[v]) return fondo.puntos[v][1]; return z ?? 0.2; }

function pistaActor(a, escena, eventos, S) {
  const F = escena.fondo, z0 = aZ(a.x, a.z, F);
  let st = { x: aPx(a.x, F), z: z0, pose: a.pose || 'de_pie', posePrev: a.pose || 'de_pie', poseT: -9, expr: a.expresion || 'neutral', exprPrev: a.expresion || 'neutral', exprT: -9,
    mira: a.mira === 'izq' ? -1 : 1, mirada: a.mirada || 'frente', objeto: a.objeto ?? null, visible: a.visible !== false, mov: null, saltoT: -9, sentado: !!a.sentado, ondas: !!a.ondas, desvT: null, desvDur: 1.5 };
  const marcas = [];
  // «entra»: arranca fuera de cuadro y camina a su x
  if (a.entra) { const x1 = st.x, x0 = a.entra === 'izq' ? -160 : W + 160; st.x = x0; eventos = [{ t: escena.ini + (a.en ?? 0.3), a: x1 / W, z: a.z, pose: a.andar || 'caminar', luego: a.pose || 'de_pie', _abs: true }, ...eventos]; }
  marcas.push({ t: -Infinity, st: { ...st } });
  const xEn = (s, t) => { if (!s.mov) return [s.x, s.z]; const m = s.mov, k = clamp((t - m.t0) / (m.t1 - m.t0)); return [lerp(m.x0, m.x1, k), lerp(m.z0, m.z1, k)]; };
  for (const ev of [...eventos].sort((p, q) => p.t - q.t)) {
    const [x, z] = xEn(st, ev.t), n = { ...st, x, z };
    if (st.mov && ev.t >= st.mov.t1) { n.mov = null; }
    if (ev.expresion) { n.exprPrev = st.expr; n.expr = ev.expresion; n.exprT = ev.t; }
    if (ev.mira) n.mira = ev.mira === 'izq' ? -1 : 1;
    if (ev.mirada) n.mirada = ev.mirada;
    if (ev.objeto !== undefined) n.objeto = ev.objeto;
    if (ev.visible !== undefined) n.visible = ev.visible;
    if (ev.salto) n.saltoT = ev.t;
    if (ev.sentado !== undefined) n.sentado = !!ev.sentado;
    if (ev.ondas !== undefined) n.ondas = !!ev.ondas;
    if (ev.desvanece) { n.desvT = ev.t; n.desvDur = ev.desvanece === true ? 1.5 : ev.desvanece; }
    const destino = ev.sale ? (ev.sale === 'izq' ? -200 / W : (W + 200) / W) : ev.a;
    if (destino != null) {
      const x1 = ev._abs ? destino * W : aPx(destino, F), z1 = ev.z ?? (typeof destino === 'string' ? aZ(destino, z, F) : z);
      const andar = ev.pose && CICLOS[ev.pose] ? ev.pose : 'caminar', c = CICLOS[andar];
      const vel = c.ritmo * VEL_BASE * PX * escalaZ((z + z1) / 2) * (ev.velocidad ?? 1) * (andar === 'correr' ? 2.2 : 1);
      const d = Math.max(0.5, Math.hypot(x1 - x, (z1 - z) * 900) / vel);
      n.posePrev = st.mov ? st.mov.andar : st.pose; n.mov = { t0: ev.t, t1: ev.t + d, x0: x, x1, z0: z, z1, andar };
      n.mira = x1 >= x ? 1 : -1; n.pose = ev.luego || (st.pose && !CICLOS[st.pose] ? st.pose : 'de_pie'); n.poseT = ev.t + d;
      if (ev.luego === undefined && ['de_pie', 'de_perfil'].includes(n.pose) === false) n.pose = 'de_pie';
    } else if (ev.pose) { n.posePrev = st.pose; n.pose = ev.pose; n.poseT = ev.t; }
    st = n; marcas.push({ t: ev.t, st: { ...st } });
  }
  const parpados = !S.parpadea ? [] : (() => { const r = azar(hash(S.id + escena.k)), l = []; for (let t = escena.ini + 0.8 + r() * 2; t < escena.fin + 5; t += 2.2 + r() * 3.4) l.push(t); return l; })();
  return function estado(t) {
    let i = marcas.length - 1; while (i > 0 && marcas[i].t > t) i--;
    const s = marcas[i].st;
    let x = s.x, z = s.z, poseQ; const paso = S.comico ? 0.2 : 0.35; // la comedia cambia de pose de golpe
    const P = (nombre, tt) => preparar(poseBase(nombre, tt, s.sentado && !CICLOS[nombre]), S);
    if (s.mov && t < s.mov.t1) {
      const m = s.mov, k = (t - m.t0) / (m.t1 - m.t0); x = lerp(m.x0, m.x1, k); z = lerp(m.z0, m.z1, k);
      const ciclo = P(m.andar, t - m.t0); poseQ = t - m.t0 < 0.25 ? mezclar(P(s.posePrev, t), ciclo, ease((t - m.t0) / 0.25)) : ciclo;
    } else {
      if (s.mov) { x = s.mov.x1; z = s.mov.z1; }
      const cur = P(s.pose, t - s.poseT);
      if (t - s.poseT < paso) { const prev = s.mov && Math.abs(s.poseT - s.mov.t1) < 1e-6 ? P(s.mov.andar, s.mov.t1 - s.mov.t0) : P(s.posePrev, t); poseQ = mezclar(prev, cur, easeInOut((t - s.poseT) / paso)); }
      else poseQ = cur;
    }
    const sa = t - s.saltoT; if (sa >= 0 && sa < 0.9) { poseQ = { ...poseQ, salto: poseQ.salto + (sa < 0.35 ? 12 * Math.sin(Math.PI * sa / 0.35) : 0), torso: poseQ.torso - 6 * Math.exp(-sa * 4) }; x += sa < 0.9 ? Math.sin(sa * 60) * 2 * (1 - sa) : 0; }
    const expr = mezclarExpr(s.exprPrev, s.expr, easeInOut((t - s.exprT) / (S.comico ? 0.14 : 0.3)));
    let parp = 0; for (const b of parpados) { const d = t - b; if (d >= 0 && d < 0.16) parp = 1 - Math.abs(d - 0.08) / 0.08; }
    return { x, z, pose: poseQ, expr, mira: s.mira, mirada: s.mirada, objeto: s.objeto, visible: s.visible, parpadeo: clamp(parp), ondas: s.ondas, desv: s.desvT != null ? clamp((t - s.desvT) / s.desvDur) : 0 };
  };
}

/* ---------- subtítulos ---------- */
const DEBILES = new Set('el la los las lo un una unos unas al del de en a y e o u ni que con sin por para mi mis tu tus su sus me te se le les nos no muy más tan como cuando si pero porque hasta desde entre sobre'.split(' '));
function bloques(palabras) {
  const frases = []; let cur = [];
  for (const w of palabras) { cur.push(w); if (/[.,;:!?…]["»”)]*$/u.test(w.w)) { frases.push(cur); cur = []; } }
  if (cur.length) frases.push(cur);
  const out = [];
  for (const f of frases) {
    let i = 0;
    while (i < f.length) { const resto = f.length - i; let n = resto <= 4 ? resto : resto === 5 ? 3 : 3; if (n === 3 && resto > 4 && DEBILES.has(f[i + 2].w.toLowerCase().replace(/[^\p{L}]/gu, ''))) n = 4; if (resto - n === 1) n = resto <= 4 ? resto : n - 1; out.push(f.slice(i, i + n)); i += n; }
  }
  return out;
}
const limpiaSub = (w) => w.replace(/[.,;:…]+(["»”)]*)$/u, '$1').toLocaleUpperCase('es');
function medirFila(ctx, ws, size) { ctx.font = `900 ${size}px Montserrat`; const sp = ctx.measureText(' ').width, wd = ws.map((w) => ctx.measureText(w).width); return { wd, sp, ancho: wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1) }; }
function maquetar(ctx, textos, { size = 80, min = 54, ancho = SEGURA.x1 - SEGURA.x0 - 30 } = {}) {
  for (let s = size; s >= min; s -= 2) {
    const una = medirFila(ctx, textos, s); if (una.ancho <= ancho) return { size: s, filas: [{ ws: textos, ...una }] };
    if (textos.length > 1) { let mejor = null; for (let k = 1; k < textos.length; k++) { const a = medirFila(ctx, textos.slice(0, k), s), b = medirFila(ctx, textos.slice(k), s); const m = Math.max(a.ancho, b.ancho); if (m <= ancho && (!mejor || m < mejor.m)) mejor = { m, filas: [{ ws: textos.slice(0, k), ...a }, { ws: textos.slice(k), ...b }] }; } if (mejor) return { size: s, filas: mejor.filas }; }
  }
  return { size: min, filas: [{ ws: textos, ...medirFila(ctx, textos, min) }] };
}
function textoFilas(ctx, L, cy, { activo = -1, color = '#fff', colorActivo = '#FFD23C', trazo = 14, escala = 1, alfa = 1, fuente = 'Montserrat', peso = 900 } = {}) {
  const cx = (SEGURA.x0 + SEGURA.x1) / 2, lh = L.size * 1.1, y0 = cy - (L.filas.length - 1) * lh / 2;
  ctx.save(); ctx.globalAlpha = alfa; ctx.translate(cx, cy); ctx.scale(escala, escala); ctx.translate(-cx, -cy);
  ctx.font = `${peso} ${L.size}px ${fuente}`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; let idx = 0;
  L.filas.forEach((f, fi) => { let x = cx - f.ancho / 2; const y = y0 + fi * lh; f.ws.forEach((w, wi) => {
    ctx.lineWidth = trazo; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4; ctx.strokeText(w, x, y);
    ctx.shadowColor = 'transparent'; ctx.fillStyle = idx === activo ? colorActivo : color; ctx.fillText(w, x, y); x += f.wd[wi] + f.sp; idx++; }); });
  ctx.restore();
  const anchoMax = Math.max(...L.filas.map((f) => f.ancho));
  return { x0: cx - anchoMax / 2 - trazo / 2, x1: cx + anchoMax / 2 + trazo / 2, y0: y0 - L.size * 0.62, y1: y0 + (L.filas.length - 1) * lh + L.size * 0.62 };
}

/* ---------- renderer ---------- */
// De noche pero legible: en un celular con brillo medio, la oscuridad completa de los fondos se ve negra
const LUZ_CELULAR = 0.68;
export function crearRender(C, { root }) {
  fuentes(root);
  const { g, ep, escenas, lineas, personajes } = C, comico = g.tipo === 'sketch', estilo = { ...(comico ? { vineta: 0.1, grano: 0, tonoFrio: 0 } : {}), ...(g.estilo || {}) };
  const cv = createCanvas(W, H), ctx = cv.getContext('2d'), aux = createCanvas(W, H), actx = aux.getContext('2d');
  const caches = new Map();
  const fondoCache = (nombre, dia) => { const k = nombre + (dia ? ':dia' : ''); if (!caches.has(k)) { const c = createCanvas(W * CACHE_ESC, H * CACHE_ESC), x = c.getContext('2d'); x.scale(CACHE_ESC, CACHE_ESC); FONDOS[nombre].pintar(x, { dia: !!dia }); caches.set(k, c); } return caches.get(k); };
  const subCv = createCanvas(W, H), sctx = subCv.getContext('2d'), tmpCv = createCanvas(W, H), tctx = tmpCv.getContext('2d'), pixCv = createCanvas(100, 180);
  // Ruido (grano de video y estática): 4 baldosas que se alternan por cuadro
  const ruidos = [0, 1, 2, 3].map((k) => { const c = createCanvas(256, 256), x = c.getContext('2d'), img = x.createImageData(256, 256), r = azar(77 + k); for (let i = 0; i < img.data.length; i += 4) { const v = r() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } x.putImageData(img, 0, 0); return c; });
  function grano(c, t, fuerza, modo = 'overlay') { const r = azar(hash('g' + Math.floor(t * FPS))); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = modo; c.globalAlpha = fuerza; c.fillStyle = c.createPattern(ruidos[Math.floor(r() * 4)], 'repeat'); c.translate(-r() * 256, -r() * 256); c.fillRect(0, 0, W + 256, H + 256); c.restore(); }
  function rayas(c, a = 0.1) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(0,0,0,${a})`; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2); c.restore(); }
  function desaturar(c, k, tinte, aTinte) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'saturation'; c.globalAlpha = k; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); if (tinte) { c.globalCompositeOperation = 'color'; c.globalAlpha = aTinte; c.fillStyle = tinte; c.fillRect(0, 0, W, H); } c.restore(); }
  function prepararEscena(e, evs) {
    e.pistas = {};
    for (const a of e.spec.actores || []) e.pistas[a.id] = pistaActor(a, e, evs.filter((v) => v.quien === a.id), personajes[a.id]);
    e.camaras = [{ t: e.ini, ...(e.spec.camara || { plano: 'general' }), dur: 0 }, ...evs.filter((v) => v.camara).map((v) => ({ dur: 1.4, ...v.camara, t: v.t }))];
    e.efs = evs.filter((v) => v.efecto); e.emotes = evs.filter((v) => v.emote);
    e.cambios = evs.filter((v) => v.cambia).sort((p, q) => p.t - q.t);
    e.pantallas = evs.filter((v) => v.pantalla).sort((p, q) => p.t - q.t);
    // Objetos: los fijos del fondo + los de la escena (mismo id = se ajusta el fijo)
    const fijos = (e.fondo?.fijos || []).map((o) => ({ ...o })), propios = e.spec.objetos || [];
    for (const o of propios) { const i = fijos.findIndex((x) => x.id === o.id && !o.nuevo); if (i >= 0) fijos[i] = { ...fijos[i], ...o }; else fijos.push({ ...o }); }
    e.objetos = fijos;
    const sub = (spec, i, ini, fin, filtro) => { const s = { k: e.k + '.' + i, spec, ini, fin, fondo: FONDOS[spec.fondo] }; prepararEscena(s, evs.filter(filtro)); return s; };
    if (e.spec.repaso) { const d = (e.fin - e.ini) / e.spec.repaso.length; e.subs = e.spec.repaso.map((x, i) => sub(x, i, e.ini + i * d, e.ini + (i + 1) * d, () => false)); }
    if (e.spec.reflejo) e.subs = [sub(e.spec.reflejo, 0, e.ini, e.fin, (v) => v.reflejo === true || (!!v.quien && (e.spec.reflejo.actores || []).some((a) => a.id === v.quien)))];
    if (e.spec.inserto?.vista) e.subs = [sub(e.spec.inserto.vista, 0, e.ini, e.fin, () => false)];
    if (e.spec.dividida) e.subs = e.spec.dividida.map((x, i) => sub(x, i, e.ini, e.fin, (v) => v.mitad === i || (v.mitad == null && !v.camara && (!v.quien || (x.actores || []).some((a) => a.id === v.quien)))));
  }
  for (const e of escenas) prepararEscena(e, C.eventos.filter((v) => v.escena === e.k));
  // Boca: envolvente de cada línea
  for (const l of lineas) l.env = l.audio ? envolvente(l.audio, FPS) : null;
  // Nivel 0–1 de la voz de «id» en t (también las líneas «fuera» de cuadro): hace latir objetos que hablan (radio, celular)
  const nivelVoz = (id, t) => { const l = lineas.find((x) => x.quien === id && t >= x.ini - 0.02 && t <= x.fin + 0.04); if (!l) return 0;
    return l.env ? l.env[Math.min(l.env.length - 1, Math.max(0, Math.floor((t - l.ini) * FPS)))] || 0 : 0.5 + 0.5 * Math.sin(t * 18); };
  const hablaDe = (id, t) => {
    const l = lineas.find((x) => x.quien === id && !x.fuera && t >= x.ini - 0.02 && t <= x.fin + 0.04); if (!l) return null;
    const v = l.env ? l.env[Math.min(l.env.length - 1, Math.max(0, Math.floor((t - l.ini) * FPS)))] || 0 : 0.5 + 0.5 * Math.sin(t * 18);
    const w = l.palabras.find((p) => t >= p.start && t < p.end);
    let vis = 'reposo';
    if (w) { const s = w.w.toLowerCase().replace(/[^a-záéíóúüñ]/g, ''), k = Math.floor(clamp((t - w.start) / (w.end - w.start), 0, 0.999) * s.length), c = s[k] || '';
      const vocal = s.slice(k).match(/[aeiouáéíóú]/)?.[0] || s.match(/[aeiouáéíóú]/)?.[0] || 'a';
      vis = /[mbp]/.test(c) ? 'M' : /[fv]/.test(c) ? 'F' : ({ a: 'A', á: 'A', e: 'E', é: 'E', i: 'I', í: 'I', o: 'O', ó: 'O', u: 'U', ú: 'U' })[vocal] || 'A'; }
    return { abre: clamp(v * 1.15), visema: v < 0.08 ? 'M' : vis };
  };

  // Arcos que salen del celular (se oye algo por la llamada)
  function ondasDe(c, x, y, px, mira, t) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const a0 = mira > 0 ? Math.PI : 0; // salen hacia atrás de la cabeza
    for (let k = 0; k < 3; k++) { const f = (t * 0.8 + k / 3) % 1, r = (10 + f * 40) * px; c.strokeStyle = `rgba(150,205,255,${0.6 * (1 - f)})`; c.lineWidth = 2 * px * (1 - f * 0.5);
      c.beginPath(); c.arc(x, y, r, a0 - 0.55, a0 + 0.55); c.stroke(); }
    c.restore();
  }

  function camara(e, t, estados) {
    const desde = (c) => {
      const z0 = PLANOS[c.plano || 'general'] * (1 + (c.acercar || 0) * Math.max(0, t - c.t) / 10);
      const id = c.sigue || c.a; let cx = W / 2, cy = H / 2;
      if (typeof id === 'string' && estados[id]) {
        const s = estados[id], cab = s.cabeza;
        cx = cab[0];
        if (comico) { const otro = c.con && estados[c.con]; if (otro) cx = (cab[0] + otro.cabeza[0]) / 2; cy = (otro ? (cab[1] + otro.cabeza[1]) / 2 : cab[1]) + (z0 >= 1.5 ? 250 : 330) / z0; } // la cara queda en el tercio de arriba, lejos del subtítulo
        else if (z0 >= 1.5) cy = cab[1] + 230 / z0; else if (z0 > 1.05) cy = (cab[1] + s.pies) / 2 + 20; else cy = H / 2;
      } else if (Array.isArray(id)) { cx = id[0] * W; cy = id[1] * H; }
      if (c.x != null) cx = c.x * W; if (c.y != null) cy = c.y * H;
      return { z: Math.max(1, z0), cx, cy, temblor: c.temblor ?? 0.25 };
    };
    let i = 0; for (let k = 0; k < e.camaras.length; k++) if (e.camaras[k].t <= t) i = k;
    const cur = desde(e.camaras[i]); let res = cur;
    if (i > 0 && e.camaras[i].dur > 0) { const k = easeInOut((t - e.camaras[i].t) / e.camaras[i].dur); if (k < 1) { const prev = desde(e.camaras[i - 1]); res = { z: lerp(prev.z, cur.z, k), cx: lerp(prev.cx, cur.cx, k), cy: lerp(prev.cy, cur.cy, k), temblor: lerp(prev.temblor, cur.temblor, k) }; } }
    // Golpe: acerca de un tirón y vuelve
    for (const f of e.efs) if (f.efecto === 'golpe' && t >= f.t && t < f.t + 1.2) res.z *= 1 + 0.08 * Math.exp(-(t - f.t) / 0.25);
    // Zoom seco: salta a la cara de «quien» en 1–3 golpes y se queda ahí (o.dur; por defecto, hasta el siguiente plano)
    for (const f of e.efs) if (f.efecto === 'zoom_seco' && t >= f.t && t < f.t + (f.dur ?? 99) && f.t >= e.camaras[i].t) {
      const n = f.golpes ?? 1, d = t - f.t, paso = Math.min(n - 1, Math.floor(d / 0.24)), k = (paso + ease((d - paso * 0.24) / 0.07)) / n, s = estados[f.quien];
      const z1 = lerp(res.z, (f.nivel ?? 2.3) * (1 + 0.02 * d), k); if (s) { res.cx = lerp(res.cx, s.cabeza[0], k); res.cy = lerp(res.cy, s.cabeza[1] + 250 / z1, k); } res.z = z1; }
    const z = res.z; res.cx = clamp(res.cx, W / 2 / z, W - W / 2 / z); res.cy = clamp(res.cy, H / 2 / z, H - H / 2 / z);
    let ox = (ruido1(t * 0.6, 3) - 0.5) * 18 * res.temblor, oy = (ruido1(t * 0.5, 7) - 0.5) * 14 * res.temblor, rot = (ruido1(t * 0.4, 11) - 0.5) * 0.008 * res.temblor;
    for (const f of e.efs) if (f.efecto === 'incendio' && t >= f.t && t < f.t + 1.2) { const a = 22 * (1 - (t - f.t) / 1.2); ox += Math.sin(t * 61) * a; oy += Math.cos(t * 53) * a; }
    for (const f of e.efs) if (f.efecto === 'sacudida' && t >= f.t && t < f.t + (f.dur ?? 0.6)) { const a = (f.fuerza ?? 1) * 16 * (1 - (t - f.t) / (f.dur ?? 0.6)); ox += Math.sin(t * 61) * a; oy += Math.cos(t * 53) * a; }
    return { ...res, ox, oy, rot };
  }

  function dibujarEscena(c, e, t) {
    const F = e.fondo, sp = e.spec, I = relampago(C.relampagos, t);
    const nada = { cam: { cx: W / 2, cy: H / 2, z: 1 }, estados: {} };
    if (sp.repaso) { // «Anteriormente»: cuadros cortos de partes anteriores, sin color, con grano y un destello en cada corte
      const n = e.subs.length, d = (e.fin - e.ini) / n, i = clamp(Math.floor((t - e.ini) / d), 0, n - 1), s = e.subs[i];
      dibujarEscena(c, s, t); desaturar(c, 0.85, '#b08a5a', 0.18); grano(c, t, 0.22); rayas(c, 0.08);
      const k = t - s.ini; if (k < 0.18 && s.ini > 0) { // el primero no lleva destello: el cuadro 0 es la portada
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(255,255,255,${0.7 * (1 - k / 0.18)})`; c.fillRect(0, 0, W, H); c.restore(); }
      return nada;
    }
    if (sp.dividida) { // pantalla dividida: dos escenas en mitades verticales con un leve desfase
      e.subs.forEach((s, i) => { sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; sctx.globalCompositeOperation = 'source-over'; sctx.fillStyle = '#000'; sctx.fillRect(0, 0, W, H);
        const dy = Math.sin(t * 0.8 + i * Math.PI) * 12 - 24, cx0 = clamp((s.spec.centro ?? 0.5) * W - 270, 0, W - 540); s.recorte = [cx0, cx0 + 540]; dibujarEscena(sctx, s, t);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(i * 540, 0, 540, H); c.clip(); c.drawImage(subCv, cx0, 0, 540, H, i * 540, dy, 540, H + 48); c.restore(); });
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(533, 0, 14, H); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(539, 0, 2, H); c.restore();
      return nada;
    }
    if (sp.inserto?.tipo === 'foto') { fotoCelular(c, e, t); return nada; }
    if (sp.inserto?.tipo === 'identificacion' || sp.inserto?.tipo === 'cuaderno') { documento(c, sp.inserto, t - e.ini, t); efectosPantalla(c, e, t); return nada; }
    if (sp.inserto) {
      let est = { pantalla: sp.inserto.pantalla, desde: 0, piel: sp.inserto.mano ? personajes[sp.inserto.mano]?.piel : null };
      for (const p of e.pantallas) if (p.t <= t) est = { ...est, pantalla: p.pantalla, desde: p.t - e.ini };
      c.save(); dibujarInserto(c, sp.inserto, t - e.ini, t, est); c.restore();
      for (const f of e.efs) if (f.efecto === 'flash' && t >= f.t && t < f.t + 0.3) { c.fillStyle = `rgba(255,255,255,${0.8 * (1 - (t - f.t) / 0.3)})`; c.fillRect(0, 0, W, H); }
      return { cam: { cx: W / 2, cy: H / 2, z: 1 }, estados: {} };
    }
    // Estado de cada actor (antes de la cámara, que los sigue)
    const estados = {};
    for (const a of sp.actores || []) { const s = e.pistas[a.id](t), S = personajes[a.id]; if (S.comico) s.pose = vida(s, a.id, t); const y = a.y != null ? a.y * H : pisoY(s.z), px = PX * (a.escala ?? escalaZ(s.z));
      const K = esqueleto(s.pose, S); estados[a.id] = { ...s, S, y, px, alfa: a.alfa, silueta: a.silueta, hueco: a.detras ? F.hueco : a.recorte ? [a.recorte[0] * W, a.recorte[1] * H, (a.recorte[2] - a.recorte[0]) * W, (a.recorte[3] - a.recorte[1]) * H] : null, cabeza: [s.x + K.cab[0] * px * (s.mira < 0 ? -1 : 1), y + K.cab[1] * px], pies: y }; }
    const cam = camara(e, t, estados), z = cam.z;
    const M = [z * Math.cos(cam.rot), z * Math.sin(cam.rot), -z * Math.sin(cam.rot), z * Math.cos(cam.rot), W / 2 - cam.cx * z + cam.ox, H / 2 - cam.cy * z + cam.oy];
    const aplicar = (x) => x.setTransform(...M);
    c.save(); aplicar(c);
    c.drawImage(fondoCache(sp.fondo, sp.dia), 0, 0, W, H);
    if (sp.lluvia && F.ventanas?.length) lluviaVentana(c, F.ventanas, t, typeof sp.lluvia === 'number' ? sp.lluvia : 1);
    if (I > 0) for (const [x, y, w, h] of F.ventanas || []) { c.fillStyle = `rgba(225,235,255,${0.85 * I})`; c.fillRect(x, y, w, h); }
    const luces = [];
    // delante: false (detrás de todos) | true (delante de todos) | 'capa': entre los actores según su z (el mostrador de una tienda)
    const objetos = (delante, z0 = 0, z1 = 0) => { for (const o0 of e.objetos) { if (delante === 'capa' ? !(o0.capa != null && o0.capa > z0 && o0.capa <= z1) : o0.capa != null || !!o0.delante !== delante) continue;
      let o = o0, tc = t - e.ini; for (const cb of e.cambios) if (cb.t <= t && cb.cambia[o0.id]) { o = { ...o, ...cb.cambia[o0.id] }; tc = t - cb.t; }
      if (o.oculto) continue;
      const oz = o.z ?? 0.3, y = o.y != null ? o.y * H : pisoY(oz), s = escalaZ(oz) * (o.escala ?? 1);
      let ab = o.abierta ?? 0; if (o.id === 'puerta') for (const f of e.efs) if (f.efecto === 'puerta' && t >= f.t) ab = lerp(ab, f.abrir ?? 1, easeInOut((t - f.t) / (f.dur ?? 1.4)));
      const l = OBJETOS[o.id](c, (o.x ?? 0.5) * W, y, s, t, { ...o, abierta: ab, ts: t - e.ini, tc, nivel: o.voz ? nivelVoz(o.voz, t) : o.nivel, S: o.retrato ? personajes[o.retrato] : null }); if (l) luces.push(l); } };
    objetos(false);
    let capaT = Infinity; const orden = Object.keys(estados).sort((p, q) => estados[q].z - estados[p].z);
    for (const id of orden) {
      const s = estados[id]; objetos('capa', s.z, capaT); capaT = Math.min(capaT, s.z); if (!s.visible) continue;
      const otro = typeof s.mirada === 'string' && estados[s.mirada];
      const g0 = s.pose.giro, mir = s.mirada === 'camara' ? [-0.55 * g0, 0] : s.mirada === 'arriba' ? [0.2, -1] : s.mirada === 'abajo' ? [0.2, 0.9] : s.mirada === 'izq' ? [-s.mira, 0] : s.mirada === 'der' ? [s.mira, 0] : otro ? [Math.sign(otro.x - s.x) * s.mira, 0] : [0.5, 0];
      mir[0] += (ruido1(t * 1.3, hash(id) % 97) - 0.5) * 0.25;
      const args = { pose: s.pose, expr: s.expr, mira: s.mira, mirada: mir, parpadeo: s.parpadeo, habla: hablaDe(id, t), objeto: s.objeto, t, luzLado: -1 };
      if (s.desv >= 1) continue;
      if (s.desv > 0) { // se deshace en estática: el personaje se dibuja aparte, se llena de ruido y se corta en franjas desplazadas
        tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalAlpha = 1; tctx.clearRect(0, 0, W, H); aplicar(tctx); dibujarPersonaje(tctx, s.S, args, s.x, s.y, s.px);
        const r = azar(hash('st' + Math.floor(t * FPS))), k = s.desv;
        tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'source-atop'; tctx.globalAlpha = Math.min(1, 0.25 + k * 1.4); tctx.fillStyle = tctx.createPattern(ruidos[Math.floor(r() * 4)], 'repeat'); tctx.fillRect(0, 0, W, H); tctx.globalCompositeOperation = 'source-over'; tctx.globalAlpha = 1;
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); for (let y = 0; y < H; y += 6) { const big = r() < 0.1, off = (r() - 0.5) * (8 + k * (big ? 260 : 60)); c.globalAlpha = clamp((1 - k) * (0.5 + 0.5 * r())); c.drawImage(tmpCv, 0, y, W, 6, off, y, W, 6); } c.restore();
        continue;
      }
      if (s.alfa != null) args.alfa = s.alfa; if (s.silueta != null) args.silueta = s.silueta;
      if (s.hueco) { c.save(); c.beginPath(); c.rect(...s.hueco); c.clip(); }
      const r = dibujarPersonaje(c, s.S, args, s.x, s.y, s.px);
      if (s.hueco) c.restore();
      if (r.emisor) luces.push(r.emisor.tipo === 'cono' ? r.emisor : { ...r.emisor, tipo: 'punto', radio: r.emisor.alcance * 1.5 });
      if (s.ondas && r.emisor) ondasDe(c, r.emisor.x, r.emisor.y, s.px, s.mira, t);
    }
    objetos('capa', -Infinity, capaT); objetos(true);
    for (const m of e.emotes) { const d = t - m.t, D = m.dur ?? 1.3, s = estados[m.quien]; if (d >= 0 && d < D && s?.visible) emote(c, m.emote, s.cabeza[0], s.cabeza[1], s.px, m.lado === 'izq' ? -1 : 1, d, D); }
    // Luz de relleno en planos cerrados: la cara se ve aunque el cuarto esté a oscuras
    const relleno = comico ? 0 : clamp((z - 1.35) / 0.9);
    if (relleno > 0) for (const s of Object.values(estados)) if (s.visible && s.desv < 1) luces.push({ tipo: 'punto', x: s.cabeza[0], y: s.cabeza[1] + 3 * s.px, radio: 70 * s.px, color: '#c4d2ee', fuerza: 0.34 * relleno });
    const exterior = !!F.exterior;
    const nb = sp.niebla === true ? 0.7 : sp.niebla ?? (exterior ? F.niebla ?? 0.7 : 0); if (nb) niebla(c, t, { fuerza: nb, y: exterior ? 1300 : 1450 });
    if (sp.fondo === 'atico') polvo(c, t, [380, 520, 400, 900]);
    c.restore();
    // Luces del fondo (se apagan con «apagon»)
    let on = sp.apagado ? 0 : 1; for (const f of e.efs) { const d = t - f.t; if (d < 0) continue; if (f.efecto === 'apagon') on = d < 0.5 ? (Math.floor(d * 20) % 2 ? 0.5 : 0.05) : 0; if (f.efecto === 'encender') on = d < 0.4 ? (Math.floor(d * 16) % 2 ? 0.2 : 0.8) : 1; }
    const base = F.luces({ dia: !!sp.dia }).filter((_, i) => !(sp.apagar || []).includes(i)).map((l) => ({ ...l, fuerza: (l.fuerza ?? 0.7) * (l.tipo === 'rect' ? 1 : on) }));
    iluminar(c, { cam: aplicar, luces: [...base, ...(sp.luces || []), ...luces], oscuridad: ((sp.oscuridad ?? F.oscuridad) + (1 - on) * 0.12 - 0.07 * relleno) * LUZ_CELULAR, t, flash: I });
    if (exterior && sp.lluvia) lluviaAfuera(c, t, typeof sp.lluvia === 'number' ? sp.lluvia : 1);
    for (const f of e.efs) if (f.efecto === 'flash' && t >= f.t && t < f.t + 0.3) { c.fillStyle = `rgba(255,255,255,${0.8 * (1 - (t - f.t) / 0.3)})`; c.fillRect(0, 0, W, H); }
    if (sp.humo) { c.save(); aplicar(c); humo(c, t, sp.humo); c.restore(); }
    if (sp.reflejo && e.subs?.[0]) reflejo(c, e, t);
    if (sp.video) videoCamara(c, sp.video, t - e.ini, t, e.recorte);
    efectosPantalla(c, e, t);
    for (const f of e.efs) if (f.efecto === 'rayas' && t >= f.t && t < f.t + (f.dur ?? 0.7)) { const s = estados[f.quien], foco = s ? [(s.cabeza[0] - cam.cx) * z + W / 2, (s.cabeza[1] - cam.cy) * z + H / 2] : [W / 2, 700]; rayasImpacto(c, foco, clamp(((f.dur ?? 0.7) - (t - f.t)) / 0.25), Math.round(t * FPS)); }
    return { cam, estados };
  }

  // Vida del personaje cómico: cabecea y rebota con su propia voz, respira cuando calla y gira la cara si mira a cámara
  function vida(s, id, t) {
    const h = hablaDe(id, t), a = h ? h.abre : 0, f = hash(id) % 7, P = s.pose;
    return { ...P, giro: s.mirada === 'camara' ? P.giro * 0.3 : P.giro, cabeza: P.cabeza + (h ? Math.sin(t * 9 + f) * 3 * a : Math.sin(t * 1.9 + f) * 0.8), torso: P.torso + (h ? Math.sin(t * 6.3 + f) * 1.3 : Math.sin(t * 1.7 + f) * 0.5), salto: P.salto + (P.salto || s.mov ? 0 : a * 0.9) };
  }

  // Reflejo en un vidrio: otra vista (normalmente lo que está detrás del personaje) en espejo, aclarando lo que ya hay
  // (modo «screen»), dentro de sp.reflejo.rect = [x0, y0, x1, y1] en fracciones de pantalla
  function reflejo(c, e, t) {
    const R = e.spec.reflejo, s = e.subs[0]; sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; sctx.globalCompositeOperation = 'source-over'; sctx.fillStyle = '#000'; sctx.fillRect(0, 0, W, H); dibujarEscena(sctx, s, t);
    const [x0, y0, x1, y1] = R.rect || [0, 0, 1, 1];
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H); c.clip();
    c.globalCompositeOperation = 'screen'; c.globalAlpha = R.alfa ?? 0.45; if (R.espejo !== false) { c.translate(W, 0); c.scale(-1, 1); } c.drawImage(subCv, 0, 0); c.restore();
  }
  // Corte de luz (negro que parpadea: tapa un aparecer/desaparecer) e incendio (destello naranja que llena la pantalla)
  function efectosPantalla(c, e, t) {
    for (const f of e.efs) { const d = t - f.t; if (d < 0) continue;
      if (f.efecto === 'corte' && d < (f.dur ?? 0.9)) { const D = f.dur ?? 0.9, k = d / D;
        const neg = k < 0.06 ? 0 : k < 0.62 ? (Math.abs(k - 0.34) < 0.03 ? 0.55 : 0.97) : k < 0.7 ? 0.4 : k < 0.76 ? 0.9 : Math.max(0, 1 - (k - 0.76) / 0.24) * 0.6;
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (k < 0.06) { c.fillStyle = 'rgba(255,250,235,0.3)'; c.fillRect(0, 0, W, H); } c.fillStyle = `rgba(0,0,0,${neg})`; c.fillRect(0, 0, W, H); c.restore(); }
      if (f.efecto === 'incendio' && d < 4) { const k = d < 0.15 ? d / 0.15 : Math.exp(-(d - 0.15) / 1.1);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; const g = c.createRadialGradient(W * (f.x ?? 0.5), H * (f.y ?? 0.55), 50, W * (f.x ?? 0.5), H * (f.y ?? 0.55), 1500);
        g.addColorStop(0, `rgba(255,236,190,${0.98 * k})`); g.addColorStop(0.4, `rgba(255,140,40,${0.9 * k})`); g.addColorStop(1, `rgba(160,40,10,${0.7 * k})`); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
    }
  }
  // Foto ampliada en el celular: la vista se recorta alrededor de «zoom» [x, y] y se acerca hasta «zoom[2]» veces, cada vez
  // más pixelada y con grano, dentro de una pantalla de celular sobre una mesa a oscuras
  function fotoCelular(c, e, t) {
    const I = e.spec.inserto, s = e.subs[0], ts = t - e.ini, D = e.fin - e.ini;
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; sctx.globalCompositeOperation = 'source-over'; sctx.fillStyle = '#000'; sctx.fillRect(0, 0, W, H); dibujarEscena(sctx, s, s.ini + 0.5);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const fondo = c.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H * 0.45, 1100); fondo.addColorStop(0, '#22252c'); fondo.addColorStop(1, '#050608'); c.fillStyle = fondo; c.fillRect(0, 0, W, H);
    const cw = 600, ch = 1120, px = W / 2 - cw / 2 + Math.sin(ts * 1.3) * 4, py = 230 + Math.cos(ts * 1.1) * 4;
    c.fillStyle = '#0b0c10'; c.beginPath(); c.roundRect(px - 22, py - 22, cw + 44, ch + 44, 56); c.fill(); c.strokeStyle = '#2c2f36'; c.lineWidth = 4; c.stroke();
    const [zx, zy, zk] = I.zoom || [0.5, 0.5, 4], k = lerp(1.15, zk, easeInOut(clamp((ts - (I.desde ?? 0.6)) / Math.max(0.5, (I.dur ?? D * 0.6))))), vw = cw / k * 1.6, vh = ch / k * 1.6;
    const sx = clamp(zx * W - vw / 2, 0, W - vw), sy = clamp(zy * H - vh / 2, 0, H - vh), pix = Math.max(1, Math.round(k * 1.4));
    const pw = Math.max(8, Math.round(cw / pix)), ph = Math.max(8, Math.round(ch / pix)); if (pixCv.width !== pw || pixCv.height !== ph) { pixCv.width = pw; pixCv.height = ph; }
    const p = pixCv.getContext('2d'); p.imageSmoothingEnabled = true; p.drawImage(subCv, sx, sy, vw, vh, 0, 0, pw, ph);
    c.save(); c.beginPath(); c.roundRect(px, py, cw, ch, 36); c.clip(); c.imageSmoothingEnabled = false; c.drawImage(pixCv, 0, 0, pw, ph, px, py, cw, ch); c.imageSmoothingEnabled = true;
    grano(c, t, 0.18 + 0.05 * k); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(px, py, cw, 70); c.font = '700 30px Montserrat'; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(I.titulo || 'Fotos', px + 28, py + 36);
    c.textAlign = 'right'; c.fillText(`${k.toFixed(1)}x`, px + cw - 28, py + 36); c.restore();
    c.restore(); efectosPantalla(c, e, t);
  }
  // Documento sobre una superficie, bajo una linterna: identificación (nombre, foto de un personaje) o cuaderno de registros
  function documento(c, I, ts, t) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = I.superficie || '#2a2219'; c.fillRect(0, 0, W, H); const r0 = azar(5); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 3; for (let i = 0; i < 30; i++) { const y = r0() * H; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y + 20, W * 0.6, y - 20, W, y + 10); c.stroke(); }
    const z = 1 + 0.06 * ease(ts / 6); c.translate(W / 2, 760); c.scale(z, z); c.rotate(I.giro ?? -0.04);
    if (I.tipo === 'identificacion') {
      const w = 820, h = 520; c.fillStyle = '#e9e3d3'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 30); c.fill(); c.fillStyle = '#2f5a7a'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, 96, [30, 30, 0, 0]); c.fill();
      c.fillStyle = '#fff'; c.font = '800 40px Montserrat'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(I.titulo || 'DOCUMENTO DE IDENTIDAD', -w / 2 + 36, -h / 2 + 50);
      c.save(); c.beginPath(); c.rect(-w / 2 + 36, -h / 2 + 130, 220, 290); c.clip(); c.fillStyle = '#8fa3b5'; c.fillRect(-w / 2 + 36, -h / 2 + 130, 220, 290); if (I.foto && personajes[I.foto]) retrato(c, personajes[I.foto], -w / 2 + 146, -h / 2 + 235, 4.2); c.restore();
      c.fillStyle = '#6b6457'; c.font = '700 26px Montserrat'; const xl = -w / 2 + 290; c.fillText('NOMBRE', xl, -h / 2 + 150); c.fillText('NÚMERO', xl, -h / 2 + 290); c.fillText('NACIMIENTO', xl, -h / 2 + 370);
      c.fillStyle = '#1b1b1b'; c.font = '900 50px Montserrat'; const [n1, ...n2] = String(I.nombre || '').toLocaleUpperCase('es').split(' '); c.fillText(n1 || '', xl, -h / 2 + 198); c.fillText(n2.join(' '), xl, -h / 2 + 246);
      c.font = '800 34px Montserrat'; c.fillText(I.numero || '0801-1995-04417', xl, -h / 2 + 328); c.fillText(I.fecha || '14 / 03 / 1995', xl, -h / 2 + 408);
      c.fillStyle = 'rgba(80,60,30,0.18)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(-w * 0.2 + i * 90, h * 0.32 - (i % 2) * 30, 60, 22, 0.4, 0, PI2); c.fill(); } // manchas de polvo
    } else {
      const w = 840, h = 1060, L = I.lineas || []; c.fillStyle = '#efe7d2'; c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = 'rgba(70,110,170,0.35)'; c.lineWidth = 2; for (let y = -h / 2 + 150; y < h / 2 - 20; y += 74) { c.beginPath(); c.moveTo(-w / 2 + 20, y); c.lineTo(w / 2 - 20, y); c.stroke(); }
      c.strokeStyle = 'rgba(200,60,60,0.45)'; c.beginPath(); c.moveTo(-w / 2 + 110, -h / 2); c.lineTo(-w / 2 + 110, h / 2); c.stroke();
      c.fillStyle = '#2b2b33'; c.font = '900 46px "Playfair Display"'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(I.titulo || 'CONTRATOS', -w / 2 + 130, -h / 2 + 100);
      const px = I.letra || 40, paso = 74 * Math.max(1, Math.round(px / 56)); c.font = `italic 700 ${px}px "Playfair Display"`; L.forEach((l, i) => { const y = -h / 2 + 140 + paso + i * paso; c.fillStyle = i === I.marca ? '#1d2a6b' : '#3a3a48'; c.fillText(l, -w / 2 + 130, y);
        if (i === I.marca) { const a = clamp((ts - (I.marcaEn ?? 1)) / 0.8); if (a > 0) { const ww = c.measureText(l).width + 40; c.strokeStyle = 'rgba(200,30,40,0.9)'; c.lineWidth = 6; c.beginPath(); c.ellipse(-w / 2 + 130 + ww / 2 - 20, y - px * 0.35, ww / 2 + 6, px, -0.02, -Math.PI * 0.6, -Math.PI * 0.6 + PI2 * a); c.stroke(); } } });
      if (I.huella) huella(c, 40, -h / 2 + 200 + (L.length + 1.2) * paso, 1.3, I.huella === true ? '#2f56c9' : I.huella, clamp((ts - (I.huellaEn ?? 0)) / 0.25));
    }
    c.restore();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const lx = W / 2 + Math.sin(ts * 0.7) * 50, ly = 760 + Math.cos(ts * 0.5) * 40, g = c.createRadialGradient(lx, ly, 200, lx, ly, 900); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.88)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  }

  // Video de cámara de seguridad: sin color, verdoso, grano fuerte, rayas, hora que avanza y «REC»
  function videoCamara(c, V, ts, t, [xa, xb] = [0, W]) {
    const xl = Math.max(SEGURA.x0, xa + 30) + 10, xr = Math.min(SEGURA.x1, xb - 30) - 14;
    desaturar(c, 0.92, '#7fae8c', 0.3);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(30,48,36,0.55)'; c.fillRect(0, 0, W, H); c.restore();
    grano(c, t, 0.3); rayas(c, 0.12);
    const r = azar(hash('v' + Math.floor(t * 6))); if (r() < 0.18) { const y = r() * H, h = 20 + r() * 90; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(c.canvas, 0, y, W, h, (r() - 0.5) * 50, y, W, h); c.restore(); }
    const [hh, mm, ss] = String(V.hora || '03:16:58').split(':').map(Number), tot = hh * 3600 + mm * 60 + (ss || 0) + Math.floor(ts * (V.ritmo ?? 1)), p2 = (x) => String(x).padStart(2, '0');
    const hora = `${p2(Math.floor(tot / 3600) % 24)}:${p2(Math.floor(tot / 60) % 60)}:${p2(tot % 60)}`;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = '800 40px Montserrat'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(235,245,235,0.92)'; c.shadowColor = '#000'; c.shadowBlur = 8;
    c.textAlign = 'left'; c.fillText(V.etiqueta || 'CAM 1', xl, 300); c.fillText(V.fecha || '', xl, 352); c.font = '800 54px Montserrat'; c.fillText(hora, xl, 416);
    c.textAlign = 'right'; c.font = '800 40px Montserrat'; c.fillText('REC', xr, 300); if (Math.floor(t * 1.6) % 2) { c.fillStyle = '#ff3030'; c.beginPath(); c.arc(xr - 106, 300, 14, 0, PI2); c.fill(); }
    c.strokeStyle = 'rgba(235,245,235,0.6)'; c.lineWidth = 4; for (const [x, y, sx, sy] of [[xa + 70, 220, 1, 1], [xb - 70, 220, -1, 1], [xa + 70, 1440, 1, -1], [xb - 70, 1440, -1, -1]]) { c.beginPath(); c.moveTo(x, y + sy * 60); c.lineTo(x, y); c.lineTo(x + sx * 60, y); c.stroke(); }
    c.restore();
  }

  const sceneAt = (t) => { let i = 0; for (let k = 0; k < escenas.length; k++) if (escenas[k].ini <= t) i = k; return i; };
  const subs = lineas.flatMap((l) => { const bs = bloques(l.palabras); return bs.map((b, i) => ({ quien: l.quien, ini: b[0].start, fin: i + 1 < bs.length ? bs[i + 1][0].start : l.fin + 0.3, ws: b, textos: b.map((w) => limpiaSub(w.w)) })); });
  for (let i = 0; i < subs.length - 1; i++) subs[i].fin = Math.min(subs[i].fin, subs[i + 1].ini);
  const fueraZona = [];
  for (const s of subs) { s.L = maquetar(ctx, s.textos); const b = { y0: 1300 - (s.L.filas.length) * s.L.size * 0.6, y1: 1300 + s.L.filas.length * s.L.size * 0.6 }; if (b.y0 < SEGURA.y0 || b.y1 > SEGURA.y1) fueraZona.push(s.textos.join(' ')); }
  const colorDe = (q) => (q === 'narrador' ? '#FFFFFF' : g.personajes?.[q]?.subtitulo || '#BFE3FF');
  const titulo = String(ep.titulo || g.titulo).toLocaleUpperCase('es');
  const gancho = ep.gancho ? maquetar(ctx, ep.gancho.toLocaleUpperCase('es').split(/\s+/), { size: 64, min: 44 }) : null;
  const ultima = g.tipo !== 'serie' || n(ep) >= g.episodios.length;
  function n(e) { return e.parte; }

  // Título de la portada. Sin reloj, número ni icono se busca que quepa en dos líneas; si no cabe, el gancho baja lo necesario
  const conCaja = !!(ep.portada?.reloj || ep.portada?.numero || ep.portada?.icono);
  const tituloL = (() => {
    const anchoT = SEGURA.x1 - SEGURA.x0 - 20, pal = titulo.split(/\s+/); let size, filas;
    const intento = (desde, hasta, max) => { for (size = desde; size >= hasta; size -= 4) { ctx.font = `900 ${size}px "Playfair Display"`; filas = []; let cur = ''; for (const w of pal) { const p = cur ? cur + ' ' + w : w; if (ctx.measureText(p).width > anchoT && cur) { filas.push(cur); cur = w; } else cur = p; } filas.push(cur); if (filas.length <= max && filas.every((f) => ctx.measureText(f).width <= anchoT)) return true; } return false; };
    if (conCaja) intento(118, 70, 3); else if (!intento(132, 84, 2)) intento(132, 70, 3);
    return { size, filas, y: conCaja ? 318 : 400 };
  })();
  const ganchoY = conCaja || !gancho ? 720 : 1495; // bajo las caras y bajo los subtítulos, que ya corren en el primer segundo

  function portada(t) {
    if (C.fragmento || comico) return;
    const k = t < 1.4 ? 1 : 1 - ease((t - 1.4) / 0.4); if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = k;
    if (!conCaja) { ctx.save(); ctx.globalCompositeOperation = 'color-dodge'; ctx.fillStyle = 'rgb(120,112,100)'; ctx.fillRect(0, 0, W, H); ctx.restore(); } // la escena se aclara: en la cuadrícula del perfil se tiene que ver quién sale
    const gr = ctx.createLinearGradient(0, 0, 0, 900); gr.addColorStop(0, 'rgba(0,0,0,0.78)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 900);
    // Título grande (serif) con brillo rojo
    const P = ep.portada || {}, { size, filas } = tituloL; ctx.font = `900 ${size}px "Playfair Display"`;
    const cx = (SEGURA.x0 + SEGURA.x1) / 2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (P.numero) { // ventana encendida con un número escrito en el vaho
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.beginPath(); ctx.roundRect(cx - 250, 700, 500, 560, 30); ctx.fill(); const gv = ctx.createLinearGradient(0, 730, 0, 1230); gv.addColorStop(0, '#fff1cf'); gv.addColorStop(1, '#e7b56b'); ctx.fillStyle = gv; ctx.fillRect(cx - 220, 730, 440, 500);
      ctx.fillStyle = 'rgba(235,240,245,0.55)'; ctx.fillRect(cx - 220, 730, 440, 500); ctx.font = '800 380px Montserrat'; ctx.lineJoin = 'round'; ctx.lineWidth = 46; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.strokeText(String(P.numero), cx, 990); ctx.lineWidth = 36; ctx.strokeStyle = '#d39a4e'; ctx.strokeText(String(P.numero), cx, 990); ctx.fillStyle = '#d39a4e'; ctx.fillText(String(P.numero), cx, 990);
      ctx.strokeStyle = '#121418'; ctx.lineWidth = 18; ctx.strokeRect(cx - 220, 730, 440, 500); ctx.beginPath(); ctx.moveTo(cx - 220, 900); ctx.lineTo(cx + 220, 900); ctx.lineWidth = 10; ctx.stroke(); ctx.restore(); }
    if (P.icono === 'radio') { // radio encendida en la oscuridad + reloj de pared
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.82)'; ctx.beginPath(); ctx.roundRect(cx - 400, 760, 800, 470, 40); ctx.fill(); const gl = ctx.createRadialGradient(cx - 90, 1080, 20, cx - 90, 1080, 380); gl.addColorStop(0, 'rgba(90,255,140,0.45)'); gl.addColorStop(1, 'rgba(90,255,140,0)'); ctx.fillStyle = gl; ctx.fillRect(cx - 400, 760, 800, 470);
      OBJETOS.radio(ctx, cx - 90, 1190, 1.65, 0, { encendida: true, nivel: 0.6 }); OBJETOS.reloj_pared(ctx, cx + 250, 930, 1.25, 0, { hora: P.hora || '12:00' }); ctx.restore(); }
    if (P.reloj) { // reloj rojo enorme
      ctx.fillStyle = 'rgba(0,0,0,0.82)'; ctx.beginPath(); ctx.roundRect(cx - 400, 830, 800, 330, 40); ctx.fill(); ctx.strokeStyle = 'rgba(255,40,40,0.35)'; ctx.lineWidth = 4; ctx.stroke();
      relojDigital(ctx, ep.portada.reloj, cx, 995, 230); }
    filas.forEach((f, i) => { const y = tituloL.y + i * size * 1.02; ctx.shadowColor = 'rgba(200,20,30,0.9)'; ctx.shadowBlur = 40; ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.strokeText(f, cx, y); ctx.fillStyle = '#F4EFE6'; ctx.fillText(f, cx, y); ctx.shadowBlur = 0; });
    ctx.restore();
  }
  // Sketch: la situación en una etiqueta blanca desde el primer cuadro (sin tapar la acción ni esperar a nadie)
  const etiqueta = comico && ep.gancho ? maquetar(ctx, ep.gancho.split(/\s+/), { size: 60, min: 42, ancho: SEGURA.x1 - SEGURA.x0 - 70 }) : null;
  function etiquetaSketch(t) {
    const D = ep.ganchoDur ?? 3; if (!etiqueta || t > D + 0.2) return;
    const L = etiqueta, k = t > D ? 1 - (t - D) / 0.2 : 1, lh = L.size * 1.16, cx = (SEGURA.x0 + SEGURA.x1) / 2, y0 = 196, giro = -0.018;
    ctx.save(); ctx.globalAlpha = k; ctx.translate(cx, y0 + L.filas.length * lh / 2 + 14); ctx.rotate(giro); ctx.scale(1 + 0.05 * Math.exp(-t / 0.12), 1 + 0.05 * Math.exp(-t / 0.12)); ctx.font = `900 ${L.size}px Montserrat`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    const an = Math.max(...L.filas.map((f) => f.ancho)) + 64, al = L.filas.length * lh + 30; ctx.fillStyle = 'rgba(40,20,20,0.35)'; ctx.beginPath(); ctx.roundRect(-an / 2 + 8, -al / 2 + 10, an, al, 24); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-an / 2, -al / 2, an, al, 24); ctx.fill(); ctx.strokeStyle = '#1d1514'; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = '#1d1514'; L.filas.forEach((f, i) => ctx.fillText(f.ws.join(' '), 0, (i - (L.filas.length - 1) / 2) * lh + 2)); ctx.restore();
  }
  function pastillaParte(t) {
    if (g.tipo !== 'serie' || t > 3.3 || C.fragmento) return;
    const a = t < 3 ? 1 : 1 - (t - 3) / 0.3, txt = ep.sello || `PARTE ${ep.parte}`;
    ctx.save(); ctx.globalAlpha = a; ctx.font = '900 46px Montserrat'; const w = ctx.measureText(txt).width + 60, cx = (SEGURA.x0 + SEGURA.x1) / 2;
    const py = conCaja ? 176 : 205; ctx.fillStyle = 'rgba(190,18,40,0.95)'; ctx.beginPath(); ctx.roundRect(cx - w / 2, py, w, 70, 35); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, py + 37); ctx.restore();
  }
  // Cintillo de noticiero (hora + lugar) que entra desde la izquierda, en la franja segura sobre los subtítulos
  function cintillo(K, ts, resta) {
    const en = K.en ?? 0.4, a = ease((ts - en) / 0.45) * clamp(resta / 0.4); if (a <= 0) return;
    const x0 = SEGURA.x0 - (1 - a) * 900, y = K.y ?? 1010, hora = String(K.hora || ''), txt = String(K.texto || '').toLocaleUpperCase('es');
    ctx.save(); ctx.globalAlpha = clamp(a * 1.5); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = '800 30px Montserrat'; const et = (K.etiqueta || 'NOTICIAS DE MAÑANA').toLocaleUpperCase('es'), we = ctx.measureText(et).width + 40; ctx.fillStyle = K.color || '#1fae5b'; ctx.fillRect(x0, y - 92, we, 50); ctx.fillStyle = '#fff'; ctx.fillText(et, x0 + 20, y - 66);
    ctx.font = '900 64px Montserrat'; const wh = hora ? ctx.measureText(hora).width + 50 : 0; let size = 60; ctx.font = `900 ${size}px Montserrat`; while (ctx.measureText(txt).width > SEGURA.x1 - SEGURA.x0 - wh - 50 && size > 34) ctx.font = `900 ${(size -= 2)}px Montserrat`;
    const wt = ctx.measureText(txt).width + 50; if (hora) { ctx.fillStyle = '#c8102e'; ctx.fillRect(x0, y - 40, wh, 104); ctx.font = '900 64px Montserrat'; ctx.fillStyle = '#fff'; ctx.fillText(hora, x0 + 25, y + 13); }
    ctx.fillStyle = '#f4efe6'; ctx.fillRect(x0 + wh, y - 40, wt, 104); ctx.font = `900 ${size}px Montserrat`; ctx.fillStyle = '#121418'; ctx.fillText(txt, x0 + wh + 25, y + 13); ctx.restore();
  }
  function tarjeta(t) {
    const a = t - C.finHistoria; if (a < 0 || C.fragmento || comico) return;
    ctx.fillStyle = `rgba(0,0,0,${0.75 * clamp(a / 0.4)})`; ctx.fillRect(0, 0, W, H);
    const k = ease(a / 0.35), cx = (SEGURA.x0 + SEGURA.x1) / 2;
    ctx.save(); ctx.globalAlpha = clamp(a / 0.25); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!ultima) {
      ctx.font = '900 150px Montserrat'; ctx.lineWidth = 18; ctx.strokeStyle = '#000'; ctx.save(); ctx.translate(cx, 760); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.strokeText(`PARTE ${ep.parte + 1}`, 0, 0); ctx.fillStyle = '#FFD23C'; ctx.fillText(`PARTE ${ep.parte + 1}`, 0, 0); ctx.restore();
      ctx.font = '900 74px Montserrat'; ctx.strokeText('EN MI PERFIL', cx, 900); ctx.fillStyle = '#fff'; ctx.fillText('EN MI PERFIL', cx, 900);
    } else {
      ctx.font = '900 180px "Playfair Display"'; ctx.shadowColor = 'rgba(200,20,30,0.9)'; ctx.shadowBlur = 40; ctx.fillStyle = '#F4EFE6'; ctx.fillText('FIN', cx, 760); ctx.shadowBlur = 0;
      if (ep.cierre) { ctx.textAlign = 'left'; const L = maquetar(ctx, ep.cierre.toLocaleUpperCase('es').split(/\s+/), { size: 58, min: 40 }); textoFilas(ctx, L, 960, { color: '#FFD23C', trazo: 10, alfa: clamp((a - 0.5) / 0.4) }); }
    }
    ctx.restore();
  }

  function render(t, frame = Math.round(t * FPS)) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const i = sceneAt(t), e = escenas[i], ts = t - e.ini;
    const { cam, estados } = dibujarEscena(ctx, e, t);
    if (e.spec.desdeNegro && ts < e.spec.desdeNegro + 0.8) { ctx.fillStyle = `rgba(0,0,0,${1 - easeInOut(clamp((ts - e.spec.desdeNegro) / 0.8))})`; ctx.fillRect(0, 0, W, H); }
    // Transiciones de entrada
    const tr = e.transicion;
    if (i > 0 && tr === 'fundido' && ts < 0.8) { actx.setTransform(1, 0, 0, 1, 0, 0); actx.fillStyle = '#000'; actx.fillRect(0, 0, W, H); dibujarEscena(actx, escenas[i - 1], t); ctx.save(); ctx.globalAlpha = 1 - easeInOut(ts / 0.8); ctx.drawImage(aux, 0, 0); ctx.restore(); }
    if (i > 0 && tr === 'flash' && ts < 0.3) { ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - ts / 0.3)})`; ctx.fillRect(0, 0, W, H); }
    if (i > 0 && tr === 'negro' && ts < 0.7) { ctx.fillStyle = `rgba(0,0,0,${1 - easeInOut(ts / 0.7)})`; ctx.fillRect(0, 0, W, H); }
    const iris = (k, foco) => { if (k >= 1) return; ctx.save(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(foco[0], foco[1], Math.max(0.1, k * 1300), 0, PI2, true); ctx.fill('evenodd'); ctx.restore(); };
    const focoPantalla = (st) => { const a = Object.values(st)[0]; if (!a) return [W / 2, H * 0.45]; return [(a.cabeza[0] - cam.cx) * cam.z + W / 2, (a.cabeza[1] - cam.cy) * cam.z + H / 2]; };
    if (i > 0 && tr === 'iris' && ts < 0.7) iris(easeInOut(ts / 0.7), focoPantalla(estados));
    // Transiciones de salida (hacia una escena que entra con negro o iris)
    const sig = escenas[i + 1];
    if (sig && t > e.fin - 0.45) { const k = (t - (e.fin - 0.45)) / 0.45; if (sig.transicion === 'negro') { ctx.fillStyle = `rgba(0,0,0,${easeInOut(k)})`; ctx.fillRect(0, 0, W, H); } if (sig.transicion === 'iris') iris(1 - easeInOut(k), focoPantalla(estados)); }
    acabado(ctx, { vineta: estilo.vineta ?? 0.6, grano: estilo.grano ?? 0.07, frame, tonoFrio: estilo.tonoFrio ?? 0.22 });
    // Textos
    portada(t); pastillaParte(t); if (comico && !C.fragmento) etiquetaSketch(t);
    if (t < 3.35 && !C.fragmento && !comico && gancho) { const a = t < 3 ? 1 : 1 - (t - 3) / 0.35; textoFilas(ctx, gancho, t < 1.6 ? ganchoY : lerp(ganchoY, 470, ease((t - 1.6) / 0.4)), { color: '#FFD23C', trazo: 12, alfa: a, escala: 0.94 + 0.06 * ease(t / 0.2) }); }
    if (e.spec.repaso && !C.fragmento) { const a = clamp((t - 1.5) / 0.3) * clamp((e.fin - t) / 0.3); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.font = '900 58px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const cx = (SEGURA.x0 + SEGURA.x1) / 2, tx = 'ANTERIORMENTE';
      ctx.lineWidth = 10; ctx.strokeStyle = '#000'; ctx.strokeText(tx, cx, 1110); ctx.fillStyle = '#F4EFE6'; ctx.fillText(tx, cx, 1110); const w = ctx.measureText(tx).width; ctx.fillStyle = 'rgba(200,30,40,0.95)'; ctx.fillRect(cx - w / 2, 1150, w, 6); ctx.restore(); } }
    if (e.spec.rotulo && ts < 2.6) { const a = ts < 0.3 ? ts / 0.3 : ts > 2.2 ? 1 - (ts - 2.2) / 0.4 : 1; ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = '900 112px "Playfair Display"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const txt = String(e.spec.rotulo).toLocaleUpperCase('es'), y = 330, cx = (SEGURA.x0 + SEGURA.x1) / 2; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 30; ctx.fillStyle = '#F4EFE6'; ctx.fillText(txt, cx, y); ctx.shadowBlur = 0;
      const w = ctx.measureText(txt).width * Math.min(1, ts / 0.8); ctx.fillStyle = 'rgba(200,30,40,0.9)'; ctx.fillRect(cx - w / 2, y + 70, w, 6); ctx.restore(); }
    if (e.spec.cintillo) cintillo(e.spec.cintillo, ts, e.fin - t);
    const s = subs.find((x) => t >= x.ini && t < x.fin);
    if (s && t < C.finHistoria) { let act = -1; s.ws.forEach((w, k) => { if (t >= w.start - 0.02) act = k; }); textoFilas(ctx, s.L, 1300, { activo: act, color: colorDe(s.quien), escala: 0.92 + 0.08 * ease((t - s.ini) / 0.1) }); }
    tarjeta(t);
    return cv;
  }
  return { render, fueraZona, subs };
}
