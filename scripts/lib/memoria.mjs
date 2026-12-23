// Memoria de los retos (2026-12-22, el dueño: «varios retos y preguntas se están repitiendo»). Módulo puro, sin archivos.
// Una sola regla para todos los bancos: sale algo que NUNCA salió (al azar) y, si el banco se agotó, lo que hace MÁS
// tiempo que no sale. Nunca al azar entre todo: así salía hoy lo de ayer.
//
// «vistos» es { clave: milisegundos de la última vez } y se guarda en el historial (hist.vistos). La clave es la FAMILIA:
// el campo opcional «familia» de cada pregunta («bate-y-pelota») o, si no lo tiene, su id. El mismo acertijo escrito de
// otra forma en otro banco comparte familia: si salió en un debate, su gemelo cuenta como recién salido en todos.
// Los historiales de antes (listas de ids, de lo más viejo a lo más nuevo) se siguen leyendo: su posición vale como una
// fecha muy antigua, así que entre ellos se respeta el orden y siempre van después de lo que nunca salió.
const DIA = 864e5;
export const DESCANSO = 30 * DIA; // un acertijo usado hace menos de esto solo vuelve si no queda otro
export const familiaDe = (x) => (x && typeof x === 'object' ? x.familia || x.id : x);
const idDe = (x) => (x && typeof x === 'object' ? x.id : x);

// Un banco visto desde la memoria. Sirve donde antes había un Set de ids usados: tiene has() y add()
function vista({ leer, anotar, viejo = [], prefijo = '', ahora }) {
  const pos = new Map([...viejo].map((id, i) => [id, i + 1])); // si un id está dos veces, vale la última
  const clave = (x) => (x && typeof x === 'object' && x.familia) || prefijo + idDe(x);
  const ultima = (x) => leer(clave(x)) || pos.get(idDe(x)) || 0; // 0: nunca salió
  return {
    ultima, has: (x) => ultima(x) > 0, add: (x) => { anotar(clave(x)); },
    reciente: (x) => { const u = ultima(x); return u > 0 && ahora - u < DESCANSO; }
  };
}

export function crearMemoria(vistos = {}, { ahora = Date.now() } = {}) {
  const todo = new Map(Object.entries(vistos)), nuevos = {};
  const leer = (k) => todo.get(k) || 0, anotar = (k) => { todo.set(k, ahora); nuevos[k] = ahora; };
  return {
    nuevos, // lo anotado en este video, para guardarlo en el historial
    // prefijo: para ids cortos que se podrían confundir con los de otro banco («color» de ilusion y de escondido)
    banco: (prefijo = '', viejo = []) => vista({ leer, anotar, viejo, prefijo, ahora })
  };
}
// Acepta también un Set de ids (o nada): pruebas y llamadas sueltas. El orden del Set es de lo más viejo a lo más nuevo
export function comoVista(usados) {
  if (usados?.ultima) return usados;
  const propios = new Map();
  return vista({ leer: (k) => propios.get(k) || 0, anotar: (k) => { propios.set(k, Date.now()); usados?.add?.(k); }, viejo: [...(usados || [])], ahora: Date.now() });
}

// La lista en el orden en que debe salir: lo nunca visto (al azar) y después de lo más viejo a lo más reciente
export function porAntiguedad(lista, usados, azar = Math.random) {
  const v = comoVista(usados);
  return lista.map((x) => [v.ultima(x), azar(), x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p[2]);
}
// Los n primeros, sin dos de la misma familia
export function elegir(lista, usados, n = 1, azar = Math.random) {
  const ya = new Set();
  return porAntiguedad(lista, usados, azar).filter((x) => { const f = familiaDe(x); return ya.has(f) ? false : (ya.add(f), true); }).slice(0, n);
}
// Uno del nivel pedido. Orden: lo nunca visto (del nivel, si no del más cercano), lo que ya descansó (igual) y, si todo es
// reciente, lo más viejo del nivel o de uno vecino, para no romper la dificultad
export function elegirNivel(lista, usados, nivel, azar = Math.random) {
  const v = comoVista(usados), d = (x) => Math.abs(x.nivel - nivel);
  for (const sirve of [(x) => !v.has(x), (x) => !v.reciente(x)]) for (let k = 0; k <= 4; k++) {
    const c = lista.filter((x) => d(x) === k && sirve(x));
    if (c.length) return porAntiguedad(c, v, azar)[0];
  }
  const cerca = lista.filter((x) => d(x) <= 1);
  return porAntiguedad(cerca.length ? cerca : lista, v, azar)[0];
}
// Para lo que se genera al azar: prueba varias veces y devuelve el primero que nunca salió o, si no hay, el más viejo.
// claveDe: qué lo hace «el mismo» (la operación, la pareja de letras…)
export function fresco(generar, usados, claveDe = (r) => r, intentos = 60) {
  const v = comoVista(usados); let mejor, cuando = Infinity;
  for (let i = 0; i < intentos; i++) {
    const r = generar(), u = v.ultima(claveDe(r));
    if (!u) return r;
    if (u < cuando) { mejor = r; cuando = u; }
  }
  return mejor;
}

// ---------- guardar ----------
// Une dos o más «vistos» (videos e imágenes tienen historiales aparte): de cada clave, la fecha más nueva
export function unirVistos(...varios) {
  const r = {};
  for (const v of varios) for (const [k, t] of Object.entries(v || {})) if (!(r[k] >= t)) r[k] = t;
  return r;
}
// Se guardan las últimas «max» claves: todos los bancos juntos no llegan a 2.000 y el resto son operaciones generadas
export function podar(vistos, max = 5000) {
  const e = Object.entries(vistos);
  return e.length <= max ? vistos : Object.fromEntries(e.sort((a, b) => a[1] - b[1]).slice(-max));
}
