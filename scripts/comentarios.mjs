#!/usr/bin/env node
// Contesta los comentarios de los últimos 3 días en Facebook e Instagram como lo haría una persona de la comunidad
// (lib/respuestas.mjs, sin IA): a quien acierta o dice su puntaje, a quien saluda (y de dónde), se ríe, elogia, recuerda,
// propone un tema, dice que estuvo fácil o difícil, escribe en inglés o portugués… Los emojis sueltos en Facebook solo
// llevan «me gusta». El spam no se toca. Ninguna frase se repite en un mismo video, ni entre las últimas 400 de la
// cuenta (data/respuestas-usadas.json), ni a la misma persona (data/respuestas-por-persona.json); como mucho 2
// respuestas por persona en cada corrida. Al final imprime cuántos comentarios hubo de cada tipo (solo números).
// Cada comentario se mira una sola vez (data/comentarios-respondidos.json) y no se contesta lo que no es una respuesta.
// Las frases están en data/respuestas-banco.json. Lo que no se entiende, los delicados (dudas, temas sensibles…:
// delicado() en lib/respuestas.mjs; a las correcciones además se les contesta con broma) y lo que alguien sigue
// escribiendo debajo de una respuesta de la cuenta NO se contestan solos: llegan por Telegram y los contestas tú
// (respondes al mensaje del bot; api/telegram.js lo deja en la cola y esta corrida lo publica).
// Permisos del token: pages_read_user_content y pages_manage_engagement (Facebook), instagram_manage_comments.
//   node --env-file=.env scripts/comentarios.mjs [--max 25] [--dry-run]
import fs from 'node:fs';
import path from 'node:path';
import { parseCli } from './lib/cli.mjs';
import { ROOT } from './lib/node-env.mjs';
import { graph, facebookReady } from './facebook.mjs';
import { instagramReady } from './instagram.mjs';
import { publicacionesRecientes, decidir, mensaje, firma, inferirClave, comentarioNormal, delicado } from './lib/respuestas.mjs';
import { telegram, esc, comentariosEnCola, quitarDeCola } from './lib/control.mjs';
import { sugerirRespuesta, guionDe } from './lib/video3d-cola.mjs';

const o = parseCli({ max: { type: 'string', default: '25' }, 'dry-run': { type: 'boolean', default: false }, diagnostico: { type: 'boolean', default: false } });
const VISTOS = path.join(ROOT, 'data', 'comentarios-respondidos.json');
const vistos = new Set((() => { try { return JSON.parse(fs.readFileSync(VISTOS, 'utf8')); } catch { return []; } })());
const USADAS = path.join(ROOT, 'data', 'respuestas-usadas.json');
const recientes = (() => { try { return JSON.parse(fs.readFileSync(USADAS, 'utf8')); } catch { return []; } })();
// Lo que ya se le dijo a cada persona (red:id → firmas), para no repetirle nunca la misma frase
const POR_PERSONA = path.join(ROOT, 'data', 'respuestas-por-persona.json');
const porPersona = (() => { try { return JSON.parse(fs.readFileSync(POR_PERSONA, 'utf8')); } catch { return {}; } })();
// Comentarios que ya te mandé por Telegram (para no repetir el aviso)
const AVISADOS = path.join(ROOT, 'data', 'comentarios-avisados.json');
const avisados = new Set((() => { try { return JSON.parse(fs.readFileSync(AVISADOS, 'utf8')); } catch { return []; } })());
const pausa = () => new Promise((r) => setTimeout(r, 3000 + Math.random() * 3000)); // sin ráfagas: parece menos automático

if (!facebookReady()) { console.log('Faltan FB_PAGE_ID o FB_PAGE_TOKEN'); process.exit(0); }
const page = process.env.FB_PAGE_ID, ig = await instagramReady();
const igUser = ig ? (await graph('GET', `/${ig}`, { fields: 'username' }).catch(() => ({}))).username : null;

// Cada comentario de otra persona, con «respondido» si la cuenta ya le contestó (así nunca se contesta dos veces),
// «usuario» (@usuario en Instagram, nombre de pila en Facebook si la API lo da) y «propias»: lo que la cuenta ya contestó
// en ese hilo, para no repetir frases dentro del mismo video
const pila = (n) => (n || '').trim().split(/\s+/)[0] || null;
async function comentarios(p) {
  if (p.red === 'facebook') {
    const d = await graph('GET', `/${p.id}/comments`, { filter: 'toplevel', limit: 100, fields: 'id,message,permalink_url,from{id,name},created_time,comments.limit(25){id,from{id,name},message,created_time}' });
    return (d.data || []).filter((c) => c.from?.id !== page).map((c) => {
      const hilo = c.comments?.data || [], propias = hilo.filter((r) => r.from?.id === page), ultima = hilo.map((r) => r.from?.id === page).lastIndexOf(true);
      return { id: c.id, texto: c.message || '', usuario: pila(c.from?.name), autor: c.from?.id || null, enlace: c.permalink_url, respondido: propias.length > 0, propias: propias.map((r) => r.message || ''),
        siguen: ultima < 0 ? [] : hilo.slice(ultima + 1).filter((r) => r.from?.id !== page).map((r) => ({ id: r.id, texto: r.message || '', usuario: pila(r.from?.name) })) };
    });
  }
  const d = await graph('GET', `/${p.id}/comments`, { limit: 100, fields: 'id,text,username,timestamp,replies{id,username,text,timestamp}' });
  return (d.data || []).filter((c) => c.username !== igUser).map((c) => {
    const hilo = c.replies?.data || [], propias = hilo.filter((r) => r.username === igUser), ultima = hilo.map((r) => r.username === igUser).lastIndexOf(true);
    return { id: c.id, texto: c.text || '', usuario: c.username ? `@${c.username}` : null, autor: c.username || null, respondido: propias.length > 0, propias: propias.map((r) => r.text || ''),
      siguen: ultima < 0 ? [] : hilo.slice(ultima + 1).filter((r) => r.username !== igUser).map((r) => ({ id: r.id, texto: r.text || '', usuario: r.username ? `@${r.username}` : null })) };
  });
}
async function contestar(p, c, msg, bien) {
  if (p.red === 'facebook') {
    await graph('POST', `/${c.id}/comments`, { message: msg });
    if (bien) await graph('POST', `/${c.id}/likes`).catch(() => {});
  } else await graph('POST', `/${c.id}/replies`, { message: msg });
}

// ---------- contestar a mano un comentario desde la cuenta (comentarios.yml, campo «responder») ----------
// «usuario|palabra|texto»: busca en las publicaciones de los últimos 3 días el comentario de ese usuario que trae esa
// palabra y le contesta con el texto, desde la página o la cuenta de Instagram (no desde un perfil personal)
const aMano = (process.env.FIGURA_INPUT || '').startsWith('responder|') ? process.env.FIGURA_INPUT.split('|').slice(1) : null;
if (aMano && !o['dry-run']) {
  const [quien, palabra, ...resto] = aMano, texto = resto.join('|').trim(), u = quien.replace(/^@/, '').toLowerCase();
  const sin = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let hecho = false;
  const candidatas = [...publicacionesRecientes(3)];
  if (ig) for (const m of (await graph('GET', `/${ig}/media`, { limit: 30, fields: 'id,timestamp' }).catch(() => ({ data: [] }))).data || []) if (!candidatas.some((x) => x.id === m.id)) candidatas.push({ red: 'instagram', id: m.id });
  for (const p of candidatas) {
    if (hecho || (p.red === 'instagram' && !ig)) continue;
    const c = (await comentarios(p).catch(() => [])).find((x) => sin(x.usuario).replace(/^@/, '').startsWith(u.slice(0, 20)) && sin(x.texto).includes(sin(palabra)));
    if (!c) continue;
    try {
      const msg = p.red === 'instagram' && !texto.includes(`@${u}`) ? `@${u} ${texto}` : texto;
      await graph('POST', p.red === 'facebook' ? `/${c.id}/comments` : `/${c.id}/replies`, { message: msg });
      vistos.add(c.id); avisados.add(c.id); hecho = true;
      await telegram(`✅ Contesté a ${esc(c.usuario || quien)} en ${({ facebook: 'Facebook', instagram: 'Instagram' })[p.red]} desde la cuenta:\n«${esc(msg)}»`);
      console.log(`Respuesta a mano publicada en ${p.red}`);
    } catch (e) { console.log(`Aviso (respuesta a mano): ${e.message.slice(0, 160)}`); await telegram(`⚠️ No pude contestar a ${esc(quien)}: ${esc(e.message.slice(0, 200))}`); hecho = true; }
  }
  if (!hecho) { console.log('Respuesta a mano: no encontré ese comentario'); await telegram(`⚠️ No encontré un comentario de ${esc(quien)} con «${esc(palabra)}» en los últimos 3 días.`); }
}

// ---------- lo que decidiste en Telegram (responder, me gusta, ocultar) ----------
const NOMBRE_RED = { facebook: 'Facebook', instagram: 'Instagram' };
if (!o.diagnostico && !o['dry-run']) {
  for (const a of await comentariosEnCola().catch(() => [])) {
    if (a.red === 'instagram' && !ig) continue;
    try {
      if (a.accion === 'responder') await graph('POST', a.red === 'facebook' ? `/${a.id}/comments` : `/${a.id}/replies`, { message: a.texto });
      else if (a.accion === 'like' && a.red === 'facebook') await graph('POST', `/${a.id}/likes`);
      else if (a.accion === 'ocultar') await graph('POST', `/${a.id}`, a.red === 'facebook' ? { is_hidden: 'true' } : { hide: 'true' });
      vistos.add(a.id); avisados.add(a.id);
      await telegram(`✅ ${a.accion === 'responder' ? `Publiqué tu respuesta en ${NOMBRE_RED[a.red]}${a.usuario ? ` a ${esc(a.usuario)}` : ''}:\n«${esc(a.texto)}»` : a.accion === 'like' ? 'Le di «me gusta» al comentario.' : `Oculté el comentario en ${NOMBRE_RED[a.red]}.`}`);
      console.log(`Cola de Telegram: ${a.accion} en ${a.red}`);
    } catch (e) { await telegram(`⚠️ No pude ${a.accion === 'responder' ? 'publicar tu respuesta' : a.accion === 'like' ? 'dar «me gusta»' : 'ocultar el comentario'} en ${NOMBRE_RED[a.red]}: ${esc(e.message.slice(0, 200))}`); }
    await quitarDeCola(a.url);
  }
}
// Te manda un comentario delicado (o la continuación de un hilo) para que lo contestes tú
const enlaces = new Map();
async function enlaceDe(p, c) {
  if (c.enlace) return c.enlace;
  if (p.red === 'instagram') { if (!enlaces.has(p.id)) enlaces.set(p.id, (await graph('GET', `/${p.id}`, { fields: 'permalink' }).catch(() => ({}))).permalink || null); return enlaces.get(p.id); }
  return null;
}
let avisosHoy = 0; // como mucho 6 avisos por corrida (los demás, en la siguiente)
async function avisarDelicado(p, c, { motivo, raiz, sigue, broma }) {
  if (avisosHoy >= 6) return false;
  const enlace = await enlaceDe(p, raiz || c), red = p.red === 'facebook' ? 'fb' : 'ig';
  // En los videos 3D: una respuesta sugerida con las fuentes del guion (video3d/guiones/cola)
  const sugerencia = sugerirRespuesta(guionDe({ id: p.clave?.guion, titulo: p.titulo }), c.texto, red === 'ig' ? c.usuario || '' : '');
  const texto = `💬 <b>Comentario para que contestes tú</b> (${esc(motivo)})\n📍 ${NOMBRE_RED[p.red]} · ${enlace ? `<a href="${esc(enlace)}">${esc(p.titulo || 'la publicación')}</a>` : esc(p.titulo || 'una publicación')}\n${sigue ? `🧵 Sigue la conversación con ${esc(c.usuario || 'alguien')}. Antes la cuenta le dijo: «${esc((raiz.propias.at(-1) || '').slice(0, 160))}»\n` : ''}👤 ${esc(c.usuario || 'Alguien')}\n«${esc(c.texto.slice(0, 600))}»${sugerencia ? `\n\n💡 Respuesta sugerida (con las fuentes del video):\n«${esc(sugerencia)}»` : ''}${broma ? '\n\n🤡 El bot le contesta con una broma. Si tiene razón, contéstale tú también.' : ''}\n\n↩️ <b>Responde a este mensaje</b> con tu texto y lo publico (en unos minutos)${sugerencia ? ', o toca «Usar la sugerida»' : ''}.\n🆔 ${red} ${(raiz || c).id}${red === 'ig' && c.usuario ? ` ${c.usuario}` : ''}`;
  const teclado = { inline_keyboard: [...(sugerencia ? [[{ text: '✅ Usar la sugerida', callback_data: `cm|s|${red}|${(raiz || c).id}` }]] : []), [...(p.red === 'facebook' ? [{ text: '👍 Me gusta', callback_data: `cm|l|${red}|${c.id}` }] : []), { text: '🙈 Ocultar', callback_data: `cm|o|${red}|${c.id}` }, { text: '✅ Ignorar', callback_data: 'cm|i' }]] };
  if (await telegram(texto, { teclado })) { avisados.add(c.id); avisosHoy++; return true; }
  return false;
}

// Diagnóstico: cruza las publicaciones recientes de Instagram con las registradas y cuenta qué pasaría con cada
// comentario. Solo números: los registros de Actions son públicos, así que nunca se imprime quién comentó ni qué dijo.
if (o.diagnostico) {
  const reg = publicacionesRecientes(7);
  console.log(`Registradas (7 días): ${reg.length} · Facebook ${reg.filter((x) => x.red === 'facebook').length} · Instagram ${reg.filter((x) => x.red === 'instagram').length}`);
  if (!ig) { console.log('Instagram no disponible'); process.exit(0); }
  const media = await graph('GET', `/${ig}/media`, { limit: 30, fields: 'id,timestamp,comments_count,media_product_type,caption' });
  for (const m of media.data || []) {
    // Lo no registrado se reconoce por su descripción, igual que en la corrida normal
    const r = reg.find((x) => x.red === 'instagram' && x.id === m.id) || { clave: inferirClave(m.caption), inferida: true }, cuenta = {};
    if (m.comments_count) {
      try {
        for (const c of await comentarios({ red: 'instagram', id: m.id })) {
          const d = decidir(c.texto, r.clave, { red: 'instagram', contexto: r.titulo || m.caption });
          const k = c.respondido ? 'ya-respondido' : d.accion === 'responder' ? d.tipo : d.accion === 'telegram' ? 'para-ti' : d.accion === 'nada' ? 'ignorado' : d.accion;
          cuenta[k] = (cuenta[k] || 0) + 1;
        }
      } catch (e) { cuenta.error = e.message.slice(0, 120); }
    }
    console.log(`${m.timestamp.slice(0, 16)} ${m.media_product_type.padEnd(5)} comentarios=${m.comments_count} clave=${r.clave.modo}${r.inferida ? ' (por descripción)' : ''} ${JSON.stringify(cuenta)} «${(m.caption || '').slice(0, 28).replace(/\n/g, ' ')}»`);
  }
  process.exit(0);
}

// Retos de debate: 6 horas después de publicar, la cuenta comenta la respuesta con su explicación (una sola vez)
const REVELADOS = path.join(ROOT, 'data', 'debates-revelados.json');
const revelados = new Set((() => { try { return JSON.parse(fs.readFileSync(REVELADOS, 'utf8')); } catch { return []; } })());
if (!o.diagnostico && !o['dry-run']) {
  for (const p of publicacionesRecientes(3)) {
    if (p.clave?.modo !== 'debate' || !p.clave.revelar || revelados.has(`${p.red}:${p.id}`) || Date.now() - Date.parse(p.creado) < 6 * 3600e3) continue;
    if (p.red === 'instagram' && !ig) continue;
    try { await graph('POST', `/${p.id}/comments`, { message: p.clave.revelar }); revelados.add(`${p.red}:${p.id}`); console.log(`${p.red} · ${p.titulo} → respuesta del debate publicada`); await pausa(); }
    catch (e) { console.log(`Aviso (${p.red}: respuesta del debate): ${e.message.slice(0, 160)}`); }
  }
  fs.writeFileSync(REVELADOS, JSON.stringify([...revelados].slice(-500)) + '\n');
}

let hechas = 0, revisados = 0, likes = 0;
const errores = new Map(), tipos = {}, porCorrida = new Map();
// Lo registrado al publicar, más lo de Instagram de los últimos 3 días que no está registrado (publicado antes de que
// existiera el registro): su clave se deduce de la descripción
const publicaciones = publicacionesRecientes(3);
if (ig) {
  const media = await graph('GET', `/${ig}/media`, { limit: 40, fields: 'id,timestamp,comments_count,caption' }).catch(() => ({ data: [] }));
  for (const m of media.data || []) {
    if (!m.comments_count || Date.now() - Date.parse(m.timestamp) > 3 * 864e5 || publicaciones.some((x) => x.id === m.id)) continue;
    publicaciones.push({ red: 'instagram', id: m.id, clave: inferirClave(m.caption), titulo: (m.caption || '').split('\n')[0].slice(0, 40) });
  }
}
for (const p of publicaciones) {
  if (hechas >= +o.max) break;
  if (p.red === 'instagram' && !ig) continue;
  let lista;
  try { lista = await comentarios(p); } catch (e) { errores.set(`${p.red}: leer`, e.message); continue; }
  // Lo ya dicho en este video y lo reciente de todos: la respuesta nueva no puede ser ninguna de esas
  const usadas = new Set([...recientes, ...lista.flatMap((c) => c.propias.map(firma))]);
  for (const c of lista) {
    if (hechas >= +o.max) break;
    // Alguien sigue escribiendo debajo de una respuesta de la cuenta: eso lo contestas tú
    if (!o['dry-run']) for (const r of c.siguen || []) if (!avisados.has(r.id) && comentarioNormal(r.texto)) await avisarDelicado(p, r, { motivo: delicado(r.texto) || 'sigue la conversación', raiz: c, sigue: true });
    // Ya contestado o ya mirado (spam, «me gusta», ignorado): no se vuelve a tocar
    if (c.respondido || vistos.has(c.id)) continue;
    revisados++;
    // Qué es (lib/respuestas.mjs): respuesta al reto, saludo, risa, elogio, nostalgia…; spam; o algo que contestas tú
    const d = decidir(c.texto, p.clave, { red: p.red, contexto: p.titulo });
    tipos[d.tipo || d.accion] = (tipos[d.tipo || d.accion] || 0) + 1;
    // Dudas, correcciones, temas delicados, críticas…: no se contestan solos, te llegan por Telegram (una vez)
    if (d.accion === 'telegram') {
      if (!avisados.has(c.id) && !o['dry-run']) await avisarDelicado(p, c, { motivo: d.motivo, broma: !!d.v });
      console.log(`${p.red} · ${p.titulo} → para ti (${d.motivo})`);
      // Una corrección además se contesta con broma, pero solo si el aviso te llegó (si no, se intenta en la próxima)
      if (!d.v || (!avisados.has(c.id) && !o['dry-run'])) continue;
    }
    if (d.accion === 'nada') { vistos.add(c.id); console.log(`${p.red} · ${p.titulo} → sin respuesta (${d.motivo})`); continue; }
    // Como mucho 2 respuestas por persona en cada corrida (lo demás, en la próxima): nadie recibe una ráfaga
    const persona = c.autor ? `${p.red}:${c.autor}` : null;
    if (persona && (porCorrida.get(persona) || 0) >= 2) continue;
    if (persona) porCorrida.set(persona, (porCorrida.get(persona) || 0) + 1);
    if (d.accion === 'like') {
      if (!o['dry-run']) { try { await graph('POST', `/${c.id}/likes`); likes++; await pausa(); } catch (e) { errores.set(`${p.red}: me gusta`, e.message); continue; } }
      console.log(`${p.red} · ${p.titulo} → 👍 (solo me gusta)`); vistos.add(c.id); continue;
    }
    // Sin repetir: lo dicho en este video, lo reciente de la cuenta y todo lo que ya se le dijo a esta persona
    const yaDichas = persona ? porPersona[persona] || [] : [];
    const msg = mensaje(d.v, p.clave, { usadas: new Set([...usadas, ...yaDichas]), usuario: c.usuario });
    if (!msg) { vistos.add(c.id); continue; }
    // Sin el texto ni el nombre de quien comentó: los registros son públicos
    console.log(`${p.red} · ${p.titulo} → ${c.usuario ? msg.replace(c.usuario, '[nombre]') : msg}`);
    if (!o['dry-run']) {
      try { await contestar(p, c, msg, d.v === 'bien' || !!d.v.bien || d.v.puntaje != null); hechas++; await pausa(); }
      catch (e) { errores.set(`${p.red}: contestar`, e.message); continue; } // sin permiso: se reintenta en la próxima corrida
    }
    vistos.add(c.id);
    usadas.add(firma(msg));
    recientes.push(firma(msg));
    if (persona) porPersona[persona] = [...yaDichas, firma(msg)].slice(-30);
  }
}
if (!o['dry-run']) {
  fs.writeFileSync(VISTOS, JSON.stringify([...vistos].slice(-5000)) + '\n');
  fs.writeFileSync(USADAS, JSON.stringify(recientes.slice(-400)) + '\n');
  fs.writeFileSync(AVISADOS, JSON.stringify([...avisados].slice(-3000)) + '\n');
  // Las 3000 personas más recientes
  fs.writeFileSync(POR_PERSONA, JSON.stringify(Object.fromEntries(Object.entries(porPersona).slice(-3000))) + '\n');
}
console.log(`Comentarios nuevos revisados: ${revisados} · respuestas: ${hechas} · solo «me gusta»: ${likes} · avisos por Telegram (para ti): ${avisosHoy}`);
// Qué tipos de comentario llegan (solo números: sirve para ir afinando el banco de respuestas)
if (revisados) console.log(`Tipos: ${Object.entries(tipos).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ')}`);
for (const [k, e] of errores) console.log(`Aviso (${k}): ${e}`);
