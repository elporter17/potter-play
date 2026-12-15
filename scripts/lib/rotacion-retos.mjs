// Qué reto toca en los turnos «variado» y «estrella» (2026-12-15, pedido del dueño): variados cada día, nada que se repita
// ni se parezca a lo de los últimos 2 días, mezclando nuevos y anteriores. Los retos ya suben de dificultad dentro de cada
// video (de fácil a GOD); esto cuida que un día no se sienta una máquina repitiendo lo mismo.
//
// Reglas, de más a menos estrictas (si una deja sin opciones, se pasa a la siguiente):
//  1. no salió en los últimos VENTANA formatos (~2 días: salen ~11 videos al día) y su ESTILO no está entre los de los
//     últimos 3 retos (así no salen dos de memoria, dos de trucos o dos de ilusiones casi seguidos);
//  2. solo lo de la ventana;
//  3. no salió en los últimos 8;
//  4. cualquiera (el que hace más tiempo que no sale).
// Nuevos y anteriores se alternan: un turno solo de Instagram toma uno nuevo 2 de cada 3 veces, los demás 1 de cada 3.
// Dentro del grupo elegido sale uno de los 3 que hace más tiempo que no salen (al azar, para que no sea un orden fijo).
export const VENTANA = 22;
// Estilo de cada reto: dos del mismo estilo no salen cerca
export const ESTILO_RETO = {
  memoria: 'memoria', secuencia: 'memoria', simon: 'memoria', colores: 'memoria',
  cuentamov: 'atencion', cuenta: 'atencion', intruso: 'atencion',
  escondido: 'vista', ilusion: 'vista', sombra: 'vista',
  mentalista: 'truco', carta: 'truco', vasos: 'truco', cuerdas: 'truco',
  acertijos: 'mente', logos: 'mente', retos: 'mente',
  cronometro: 'tiempo', mixto: 'mixto', geo: 'geo'
};
const estiloDe = (f) => ESTILO_RETO[f] || f;

export function elegirReto({ formatos = [], disponibles, nuevos = [], soloIG = false, turno = 0, azar = Math.random }) {
  const pool = [...new Set(disponibles)];
  if (!pool.length) return null;
  const reciente = (n) => new Set(formatos.slice(-n));
  const estilosRecientes = new Set(formatos.filter((f) => ESTILO_RETO[f]).slice(-3).map(estiloDe));
  const niveles = [
    () => pool.filter((f) => !reciente(VENTANA).has(f) && !estilosRecientes.has(estiloDe(f))),
    () => pool.filter((f) => !reciente(VENTANA).has(f)),
    () => pool.filter((f) => !reciente(8).has(f)),
    () => pool
  ];
  let candidatos = [];
  for (const nivel of niveles) { candidatos = nivel(); if (candidatos.length) break; }
  // nuevos o anteriores, según el turno (solo Instagram: 2 de cada 3 nuevos; el resto: 1 de cada 3)
  const quiereNuevo = soloIG ? turno % 3 !== 0 : turno % 3 === 0;
  const esNuevo = new Set(nuevos);
  const grupo = candidatos.filter((f) => esNuevo.has(f) === quiereNuevo);
  const entre = grupo.length ? grupo : candidatos;
  const orden = entre.map((f, i) => [formatos.lastIndexOf(f), i, f]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  const top = orden.slice(0, 3);
  return top[Math.min(top.length - 1, Math.floor(azar() * top.length))];
}
