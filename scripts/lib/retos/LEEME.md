# Retos nuevos (un archivo por tipo)

Cada `*.mjs` de esta carpeta es un tipo de reto. `index.mjs` los carga solos: para agregar uno basta con crear el archivo.
Con eso ya existe el formato `--formato <id>` (un video entero de ese reto) y el reto entra al formato `mixto` si `mezclable` es true.

```js
export const id = 'secuencia';            // nombre corto, sin espacios (también es el --formato)
export const mezclable = true;            // entra al video «mixto»
export const conRespuesta = true;         // false: no hay respuesta correcta (por ejemplo «elige uno, elimina uno»)
export const formato = {
  titulo: 'Completa la secuencia',        // título del video
  tema: 'matematicas',                    // id de TEMAS (scripts/lib/tarjetas.mjs): colores del fondo
  n: 8,                                   // cuántas rondas tiene el video (55 a 59 s en total: ~5 a 6 s por ronda)
  lineas: [{ texto: 'COMPLETA', size: 130, color: 'acento' }, { texto: 'LA SECUENCIA', size: 100 }], // portada
  iconos: ['🔢', '🧠', '❓'],              // emojis de la portada (opcional)
  descripcion: '🔢 Completa la secuencia: …',  // primera parte de la descripción del post
  tags: ['retos', 'logica'],              // hashtags sin #
  cta: 'Comenta tu puntaje 👇'
};
// nivel: 0 (difícil) … 4 (GOD). usados: Set de ids ya usados (para no repetir de un banco de datos)
// h: { azar, mezclar, entre } (azar(lista), mezclar(lista), entre(a, b) entero)
export function crear(nivel, usados, h) {
  return {
    id: 'opcional, para no repetir',     // si viene de un banco de datos
    piensa: 5,                            // segundos de cuenta atrás (desde que empieza la escena)
    relojDesde: 0,                        // opcional: el reloj empieza aquí (por ejemplo después de «memoriza»)
    pregunta: '¿Qué número sigue?',
    opciones: ['30', '28', '32'],         // 3 opciones (2 a 4 se aceptan con A.botones)
    respuesta: 0,                         // índice de la buena
    resp: '30 (suma 2, 4, 6, 8…)',        // texto corto para el repaso de respuestas del final
    datos: { /* lo que necesite dibujar() */ },
    sonidos: [[0, 'whoosh']]              // opcional (por defecto: tic-tac de la cuenta atrás)
  };
}
// Dibuja el contenido de la escena (el fondo, la barra de avance, la píldora de nivel, el reloj y el sello ya los pone el
// motor). lt: segundos desde que empezó la escena. Zona libre: y de 380 a 1270 (el reloj va en y = 1340).
// A: ayudas de scripts/lib/quiz-video.mjs (W, H, font, SANS, BLACK, caja, fit, bloque, back, ease, clamp, emoji, escala,
// alfa, botones, forma, panel, VERDE, ROJO). A.botones(ctx, e, lt, y0, { alto, sep }) dibuja las opciones A/B/C (por defecto 3 × 120 px, cada 145; con y0 = 880, alto 110 y sep 130 terminan en 1260).
export function dibujar(ctx, e, lt, A) { }
```

Reglas:
- Modo difícil: el motor nunca muestra la respuesta en la escena; todas salen juntas al final con `resp`.
- Nada de imágenes de internet ni logos reales de marcas: todo se dibuja con canvas.
- Texto en español neutro (con algo de Honduras si el reto es de Honduras). Revisa con `--still`:
  `node --env-file=.env scripts/curiosidades-video.mjs --dry-run --formato <id> --still 8`
