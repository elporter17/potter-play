// GET /api/relojero?clave=… — lo llama cron-job.org cada 10 minutos. Mira el horario de hoy (scripts/lib/horario.mjs)
// y lanza en GitHub Actions UNA corrida pendiente, la más antigua, si no hay otra esperando: todas comparten la cola
// «daily-tiktok» de GitHub, que solo guarda una en espera (una segunda la reemplazaría).
import { json, diaConEstado, lanzar, claveCorrecta, ACTIVO } from './_panel.js';
import { db } from '../scripts/lib/db.mjs';

// Candado (2026-12-05): la lista de corridas de GitHub filtrada por fecha tarda minutos en mostrar una corrida recién
// lanzada. El 2 de diciembre eso hizo que el horario de las 12:00 (guías GTA VI) se lanzara tres veces seguidas (12:50,
// 13:00 y 13:10), con tres guías distintas en las cuatro redes. Ahora cada lanzamiento queda anotado en Supabase
// (kv «relojero-AAAA-MM-DD»): un horario nunca se lanza dos veces el mismo día, y tras un lanzamiento se esperan
// 12 minutos antes del siguiente (por si la cola de GitHub todavía no lo muestra).
const ESPERA_MIN = 12;
const leerCandado = async (fecha) => { try { return (await db('kv-leer', { clave: `relojero-${fecha}` })) || {}; } catch { return null; } };

export default { async fetch(request) {
  const url = new URL(request.url);
  // La clave va en la cabecera «X-Relojero» (en la URL quedaría en los registros). La de la URL se acepta mientras
  // RELOJ_SOLO_CABECERA no sea «si», para cambiar cron-job.org sin perder corridas.
  const enUrl = process.env.RELOJ_SOLO_CABECERA === 'si' ? null : url.searchParams.get('clave');
  if (!claveCorrecta(request.headers.get('x-relojero') || enUrl, 'RELOJ_CLAVE')) return json({ error: 'Clave incorrecta.' }, 401);
  try {
    const { fecha, min, lista, corridas } = await diaConEstado();
    const esperando = corridas.filter((c) => ACTIVO.includes(c.estado) && c.estado !== 'in_progress');
    const candado = await leerCandado(fecha);
    if (!candado) return json({ fecha, hora: min, accion: 'esperar', mensaje: 'Supabase no responde: sin el candado no lanzo nada (vuelvo en 10 minutos).' });
    const lanzados = candado.lanzados || {}, llave = (s) => `${s.hora}|${s.workflow}`;
    const pendientes = lista.filter((s) => s.estado === 'pendiente' && !lanzados[llave(s)]);
    if (!pendientes.length) return json({ fecha, hora: min, accion: 'nada', mensaje: 'Todo al día.' });
    if (esperando.length) return json({ fecha, hora: min, accion: 'esperar', mensaje: `Hay ${esperando.length} corrida(s) en cola; vuelvo en 10 minutos.`, pendientes: pendientes.map((s) => s.hora) });
    // Solo el último pendiente de cada workflow: si uno se atrasó y ya toca el siguiente, sale el siguiente
    const ultimo = new Map(); for (const s of pendientes) ultimo.set(s.workflow, s);
    const s = [...ultimo.values()].sort((a, b) => a.hora.localeCompare(b.hora))[0];
    const ultimoLanz = Math.max(0, ...Object.values(lanzados).map((t) => Date.parse(t) || 0));
    if (Date.now() - ultimoLanz < ESPERA_MIN * 60e3) return json({ fecha, hora: min, accion: 'esperar', mensaje: 'Acabo de lanzar otra corrida; espero a que GitHub la muestre.', pendientes: pendientes.map((x) => x.hora) });
    // Primero el candado y luego el lanzamiento: si falla al lanzar, ese horario se pierde, pero nunca sale doble
    await db('kv-guardar', { clave: `relojero-${fecha}`, valor: { lanzados: { ...lanzados, [llave(s)]: new Date().toISOString() } } });
    await lanzar(s.workflow, s.inputs || {});
    return json({ fecha, hora: min, accion: 'lanzado', workflow: s.workflow, horario: s.hora, que: s.que });
  } catch (e) { return json({ error: e.message }, 500); }
} };
