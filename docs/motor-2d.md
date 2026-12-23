# Motor 2D (historias y series narradas, sin IA de pago)

Hace videos verticales de 1080×1920 a 30 fps a partir de **un JSON**. Los personajes son muñecos articulados con poses, expresiones, parpadeo y boca sincronizada con la voz. Hay fondos dibujados con luces, lluvia y niebla, cámara con planos y transiciones, música y efectos sintetizados, y subtítulos palabra por palabra dentro de la zona segura (y = 170 a 1430). La voz es **Kokoro** local. Todo sale del proyecto, sin APIs de pago.

Primera serie: `historias2d/llamada-317.json` («Llamada de las 3:17», 4 partes). Guion maestro: `guiones/llamada-317.md`, fuera del repo.

## Comandos

```bash
node scripts/motor2d.mjs historias2d/<slug>.json --validar                  # revisa el guion y estima duraciones
node scripts/motor2d.mjs historias2d/<slug>.json --hoja                     # hoja de personajes y de fondos (PNG) para aprobar el estilo
node scripts/motor2d.mjs historias2d/<slug>.json --parte 1 --cuadros 0,4.5  # PNG de esos segundos
node scripts/motor2d.mjs historias2d/<slug>.json --parte 1 --escenas 3,5-8  # muestra: solo esas escenas, sin portada ni tarjeta
node scripts/motor2d.mjs historias2d/<slug>.json --parte 2                  # MP4 de una parte
node scripts/motor2d.mjs historias2d/<slug>.json --parte all                # todas las partes
```
Opciones: `--sin-voz` (tiempos estimados, sin audio de voz), `--sin-musica`, `--crf 20`, `--forzar` (deja pasar una duración fuera de límites, solo para pruebas) y `--salida <carpeta>`.

Salida en `out/motor2d/<slug>/`:
- `<slug>-parte-N.mp4`: H.264 con AAC a 48 kHz y loudnorm a −14 LUFS.
- `<slug>-parte-N-portada.png`: el primer cuadro.
- `<slug>-parte-N.json`: duración, gancho, descripción, hashtags, voces usadas, segundos de render y `cover_ms: 0`.
- `voz-cache/`: la voz de cada línea. Volver a renderizar no vuelve a sintetizar.

### Voz (Kokoro)
- Versiones iguales a las de producción: Python 3.12, `kokoro-onnx==0.6.1` y los modelos v1.0 (`kokoro-v1.0.onnx` y `voices-v1.0.bin`, de las releases `model-files-v1.0` de thewh1teagle/kokoro-onnx).
- En esta PC están en `C:\Users\elpor\pp-voz`, con el venv en `voz\` y los modelos en `kokoro\`. Están fuera del repo porque onnxruntime no carga sus DLL desde rutas de más de 260 caracteres.
- Antes de renderizar:
  ```powershell
  $env:VOZ_PYTHON = 'C:\Users\elpor\pp-voz\voz\Scripts\python.exe'; $env:VOZ_KOKORO = 'C:\Users\elpor\pp-voz\kokoro'
  ```
- **Acento**: `scripts/voz.py` fonemiza con `es-419` (seseo y yeísmo) y le pasa los fonemas a Kokoro, para todos los videos. Si falta `es-419`, adapta los fonemas de `es`; si eso también falla, lee como antes y lo avisa. `VOZ_IDIOMA=es` vuelve al acento anterior. La caché de voz lleva la versión del acento, así que no devuelve audios viejos.
- Sin Kokoro, en Windows se usa SAPI (Sabina) solo para probar. El log y el `.json` lo marcan con `voz_respaldo: true`. Esa versión no se publica.

## Formato del guion

```jsonc
{
  "tipo": "serie",                       // o "historia" (una sola parte: «escenas» en la raíz) o "sketch" (comedia de 30 a 45 s, ver «Sketches»)
  "titulo": "Llamada de las 3:17",
  "muestra": { "fondos": ["cuarto_noche", "sala"] },   // qué fondos salen en --hoja
  "estilo": { "grano": 0.08, "vineta": 0.62, "tonoFrio": 0.24, "musica": true },
  "pronunciar": { "3:17": "tres diecisiete" },          // lo que dice la voz; el subtítulo conserva «3:17»
  "narrador": { "voz": "kokoro:em_alex", "velocidad": 0.9, "tono": -1.5 },
  "personajes": {
    "daniel": { "genero": "m", "edad": "adulto", "piel": "media", "pelo": { "estilo": "despeinado", "color": "#1c1410" },
                "ropa": { "tipo": "sudadera", "color": "#5d6372" }, "accesorios": ["barba_corta", "ojeras"],
                "voz": { "voz": "kokoro:em_alex" }, "subtitulo": "#BFE3FF" },
    "otro":   { "...": "igual que daniel", "parpadeo": false, "brilloOjos": true, "voz": { "voz": "kokoro:em_alex", "filtro": "eco" } }
  },
  "episodios": [{
    "parte": 1, "gancho": "Su número lo llama cada noche", "portada": { "reloj": "3:17" },
    "sello": "PARTE 4 · FINAL",          // opcional: reemplaza «PARTE N» en la pastilla
    "cierre": "¿A qué hora te despertaste anoche?",   // opcional, solo la última parte: texto bajo «FIN»
    "descripcion": "…", "hashtags": ["suspenso", "parte1"],
    "escenas": [ /* ver abajo */ ]
  }]
}
```

### Escena
```jsonc
{
  "fondo": "cuarto_noche", "lluvia": 0.8, "niebla": 0.5, "oscuridad": 0.7, "dia": true,   // «dia»: variante de día del fondo, si la tiene
  "transicion": "negro",                 // corte | flash | negro | fundido | iris
  "desdeNegro": 2.4,                     // la escena aparece desde negro tras esos segundos
  "rotulo": "Noche 3",                   // texto grande arriba durante 2,6 s
  "musica": 0.4,                         // intensidad 0–1 o "silencio"
  "objetos": [{ "id": "reloj_digital", "hora": "3:16" }],   // mismo id que un objeto fijo del fondo = lo ajusta; «nuevo»: true agrega otro
  "actores": [{ "id": "daniel", "x": "cama", "sentado": true, "pose": "telefono", "expresion": "serio", "mira": "der", "mirada": "frente", "ondas": true }],
  "camara": { "plano": "primer", "a": "daniel", "acercar": 0.08, "temblor": 0.3 },
  "video": { "hora": "03:16:58", "fecha": "LUN 23/11", "etiqueta": "CAM 1 · SALA" },   // aspecto de cámara de seguridad
  "cola": 0.6,                           // segundos después de la última línea
  "lineas": [
    { "quien": "narrador", "texto": "Al principio, silencio. Luego, una respiración.", "antes": 0.8, "pausa": 0.3,
      "acciones": [
        { "en": "@respiración.", "sonido": "respiracion" },            // en: @palabra | segundos desde el inicio de la línea (negativos = antes) | "fin" | "50%"
        { "en": "@respiración.", "quien": "daniel", "expresion": "miedo", "pose": "telefono_miedo" },
        { "en": 0, "camara": { "plano": "detalle", "a": "daniel", "dur": 1.5 } },
        { "en": "fin", "cambia": { "reloj_digital": { "hora": "3:17" } } },
        { "en": "fin", "efecto": "golpe" }
      ] },
    { "quien": "otro", "fuera": true, "filtro": "pared", "texto": "Daniel… abre. Soy yo." }   // fuera: voz en off (no mueve la boca)
  ]
}
```

**Vistas especiales** (en lugar de `fondo` y `actores`):
- `"inserto": { "tipo": "celular", "pantalla": "llamando", "nombre": "Yo", "mano": "daniel", "vibra": true }`: el objeto ocupa toda la pantalla.
  - Tipos: `celular` (pantallas `bloqueo`, `llamando` y `en_llamada`, cambiables con la acción `pantalla`), `laptop` (`titulo`, `lineas`, `grande`), `celular_tapa` (`titulo`, `lineas`), `casete` (`etiqueta`), `grabadora` (`etiqueta`) y `mirilla` (`golpea`).
- `"repaso": [vista, vista, vista]`: «Anteriormente». Las vistas se reparten la duración de la escena y salen sin color, con grano y un destello en cada corte.
- `"dividida": [izquierda, derecha]`: pantalla dividida con un leve desfase. Cada vista tiene su fondo, actores, cámara y `centro` (0–1, la parte que se ve). Una acción con `"mitad": 0|1` se aplica solo a esa mitad.

**Acciones de actor**:
- `pose` y `luego`: la pose al llegar.
- `expresion`, `mirada` (frente, camara, izq, der, arriba, abajo o el id de otro actor) y `mira`.
- `cambia` dentro de una acción acepta los objetos de la escena, del `reflejo` y de las dos mitades de `dividida`.
- `objeto`: telefono, celular_rojo, linterna, taza, carta, vela o llave.
- `visible`, `sentado` y `ondas` (arcos de sonido junto a la cabeza).
- `a`, `z` y `velocidad`: caminar a un punto o a una x. Con `sale` sale por la izquierda o la derecha.
- `salto`.
- `desvanece: 1.6`: se deshace en estática durante esos segundos.

**Efectos**: relampago, sacudida, apagon, encender, flash, golpe, puerta (`abrir` 0–1, para el objeto `puerta`), subida, corte e incendio.

**Sonidos**: trueno, golpe, subida, puerta, toques, toc, paso, pasos, telefono, reloj (`dur`), latido, susurro, caida, vidrio, tono_llamada (`grave` en semitonos, `veces`, `distorsion`), vibra, contestar, respiracion, estatica (`dur`), zumbido (`dur`) y cierre.

**Filtros de voz**: telefono, pared, eco y casete.

**Más vistas y efectos** (biblioteca del barrio, 2026-12-15):
- `"reflejo": { vista, "alfa": 0.45, "espejo": true, "rect": [x, y, w, h] }`: otra vista encima de la escena, en espejo y semitransparente (modo pantalla), como el reflejo de un cuarto en el vidrio. Las acciones con `"reflejo": true` (por ejemplo `cambia`) se aplican a esa vista.
- `"inserto": { "tipo": "foto", "vista": {…}, "zoom": [x, y, k], "desde": 0.4, "dur": 2, "titulo": "Fotos" }`: una foto del celular que se amplía (con pixelado y grano) hasta el punto `x, y` con aumento `k`.
- `"inserto": { "tipo": "identificacion", "nombre": "Clara Ibáñez", "foto": "clara", "numero": "…", "fecha": "…" }`: credencial con el retrato del personaje `foto`.
- `"inserto": { "tipo": "cuaderno", "titulo": "…", "lineas": ["…"], "marca": 3, "marcaEn": 3.6 }`: hoja de cuaderno; la línea `marca` se encierra en rojo a los `marcaEn` segundos.
- `"cintillo": { "hora": "7:15", "texto": "Panadería…", "etiqueta": "NOTICIAS DE MAÑANA", "y": 1010 }`: barra de noticias de TV que entra desde un lado.
- `"humo": 0.8` o `{ "fuerza", "x", "y", "ancho", "color" }`: columnas de humo encima de la escena.
- Efecto `corte` (`dur` 0,9): parpadeo a negro con su zumbido; sirve para que alguien aparezca o desaparezca. Con `"silencioso": true` no suena.
- Efecto `incendio` (`x`, `y`): destello naranja de 4 s con temblor, estallido y fuego.

**Actores, más campos**: `alfa` (0–1), `silueta: true` (todo negro, para un intruso sin cara), `escala` (fija el tamaño sin importar `z`), `y` (fracción de alto; con `escala` coloca al actor fuera del suelo) y `detras: true`, que lo recorta al hueco del fondo para que se vea solo a través de la ventana (`ventana_cerca`). Para otro recorte, usa `recorte: [x, y, w, h]` en fracciones.

**Objetos, más campos**: `oculto` (aparece con `cambia`), `voz: "locutor"` (el objeto se ilumina con el volumen de esa voz, por ejemplo la radio), `retrato: "abuelo"` (`foto_marco` dibuja el busto de ese personaje). Cada objeto recibe además el tiempo desde su último `cambia`, que usan las animaciones (vaho que se escribe, camioneta que cruza, pelota que rueda).

**Hospital y recepción** (`scripts/lib/motor2d/objetos-hospital.mjs`, serie «El timbre del nueve»):
- `tablero_timbres` (`cuartos: [6, 7, …]`, `encendido: 9`, `titulo`, `cols`): tablero con un foco por cuarto; el encendido parpadea en rojo y da luz.
- `almohadones` y `manta` (`w`, `h`, `color`, con `"delante": true`): para acostar a alguien en la cama del fondo `hospital`, con la pose `recostado`, `y: 0.714` y `escala: 0.78`.
- `libro_visitas` (`tinta`, `mueble`): libro abierto con almohadilla de tinta; con `mueble` lleva su mostrador y el actor atiende detrás.
- Inserto `{ "tipo": "mano", "mano": "anselmo", "mancha": "#2f56c9", "boton": true, "aprieta": 1.5 }`: mano sobre la sábana; `mancha` pinta de tinta el pulgar y `boton` agrega un timbre con cable que se enciende en el segundo `aprieta`.
- Inserto `cuaderno` con `"huella": true` (o un color) y `huellaEn`: huella digital debajo de la última línea. `letra` (px, 40 por defecto) agranda las líneas para una revelación.

**Portadas**: `{ "reloj": "3:17" }` (reloj digital rojo), `{ "numero": "7" }` (ventana encendida con el número escrito) o `{ "icono": "radio", "hora": "12:00" }` (radio y reloj de pared).

**Sonidos nuevos**: chirrido (`dur`, dedo en el vidrio), cortinilla (`grave`), clic, crujido (`dur`), campanadas (`veces`), sirena (`dur`), fuego (`dur`), estallido, corte y vehiculo (`dur`). Ambiente nuevo: `calle`. **Filtro de voz** nuevo: `radio` (banda AM con estática y zumbido).

### Catálogo
- **Fondos de casa y suspenso**: cuarto_noche, pasillo, sala (con `dia`), cocina, escalera (con `dia`; foco que falla, puerta 2B), depto_arturo, puerta_entrada (cadena y mirilla), dormitorio, estudio, ventana_lluvia, oficina, hospital, atico, casa_noche, bosque, carretera y sotano.
- **Fondos del barrio**:
  - Apartamento con ventanal: sala_ventanal (escritorio, trampilla y pasillo), edificio_noche, ventana_cerca, porteria, depto_vacio, entretecho y calle_noche.
  - Casa vieja: sala_vieja (radio, foto y reloj de pared), cocina_vieja (estufa) y comedor.
  - Exteriores: panaderia, calle_barrio, cruce_escuela y casa_quemada (de día, sin niebla).
  - Otros: depto_moderno.
  - Puntos y objetos fijos de cada uno: `scripts/lib/motor2d/fondos-barrio.mjs`.

  Cada fondo tiene `puntos` con nombre (por ejemplo `cama`, `sofa` o `trampilla`) que sirven en `x` y `a`.
- **Objetos de casa y suspenso**: puerta, puerta_principal (`cadena`, `tiembla`, `abierta`), cajon (`abierto`, `dentro`), celular_rojo (`suena`), grabadora (`suena`), reloj_digital (`hora`), celular (`vibra`, `encendido`), laptop, camara_seguridad, silla, mesa, caja, carta, vela, reloj, telefono_mesa, coche, farola y espejo.
- **Objetos del barrio**:
  - Ventanas y vidrio:
    - `ventana_luz` (`encendida`, `figura`, `numero`);
    - `marco_ventana`;
    - `vaho` (`texto` con `\n`, `dur` para escribirlo, `espejo`, `marcas`, `w`, `h`).
  - Casa:
    - `trampilla` (`abierta` 0–1, `pie` 0–1, `luz`);
    - `radio` (`encendida`, `debil`, `voz`);
    - `foto_marco` (`retrato`, `sepia`);
    - `reloj_pared` (`hora`, `moderno`);
    - `estufa` (`cerrada`, `fuga`);
    - `taza` (`humo`), `harina` (`huellas` 0–1, `hacia`), `cartera`, `dibujo` y `lampara`.
  - Calle:
    - `patrulla` (`luces`);
    - `camioneta` (`cruza` 0–1, `mira`);
    - `pelota` (`rueda`, `hasta`, `aplastada`);
    - `fuego` (`w`, `alto`);
    - `camion_bomberos`.
- **Personajes**:
  - Pieles: palida, clara, media, trigueña, morena y oscura.
  - Pelos: corto, despeinado, raya, largo, cola, moño, rizado, rapado, calvo, flequillo, melena, ondulado, suelto y recogido.
  - Ropas: camisa, sueter, chaqueta, sudadera, bata, vestido, abrigo, uniforme, cardigan, chaleco, policia, blusa, mezclilla, bombero, harapos y delantal. Chaleco y delantal usan `interior` como color de la camisa.
  - Accesorios: lentes, lentes_redondos, barba, barba_corta, bigote, gorra, gorra_reves, casco, sombrero, bufanda, panuelo, collar, reloj, arrugas, cicatriz, ojeras, tizne, curita, radio_hombro, mochila, llavero y descalzo. El color de cada uno va en `colores: { mochila: "#…" }`.
  - Otros campos: `silueta: true` (siempre negro), `parpadeo: false` y `soloVoz: true` (un personaje que solo se oye, como el locutor; no sale en la hoja).
- **Poses**:
  - de_pie, de_perfil, de_espaldas, brazos_cruzados, abrazarse, abrazar, manos_bolsillos, encoger_hombros, saludar;
  - señalar, señalar_arriba, manos_cara, boca_tapada, asustado, retroceder, encogido, pensar, grito, caer, esconderse;
  - telefono, telefono_miedo, bajar_telefono, mirar_telefono, laptop, leer, instalar, abrir_cajon, sostener, cargar, sujetar, echar, girar_perilla;
  - linterna, linterna_arriba, tocar_puerta, abrir_puerta, mirar_ventana, tocar_vidrio, escribir_vidrio, escuchar, alcanzar, subir;
  - agacharse, de_rodillas, sentado, sentado_brazos, sentado_miedo, acostado_despierta.
- **Ciclos** (se repiten mientras dura la pose): caminar, caminar_lento, caminar_linterna, correr, escribir, tocar_puerta, temblar, respirar_agitado, escribir_vidrio, forcejear y buscar.
- **Expresiones**: neutral, serio, miedo, terror, sorpresa, triste, llanto, enojo, sospecha, alivio, sonrisa, sonrisa_rara, pensativo, decidido, cansado, dormido, confundido, angustiado, inexpresivo y ojos_cerrados (sin la rendija de «dormido»).

## Cómo armar una serie nueva solo con JSON
No hace falta tocar código mientras la historia quepa en el catálogo.

1. **Biblia**: copia `historias2d/ventana-de-enfrente.json` y deja `episodios: []`. Define:
   - `titulo`;
   - `narrador`;
   - `personajes` (aspecto, voz y color de subtítulo);
   - `pronunciar` para cifras y siglas;
   - `muestra`: poses, expresiones y fondos de ejemplo. Un fondo de ejemplo puede llevar `{ fondo, dia, titulo, objetos, actores }` para mostrar una escena armada.
2. **Hoja**: `node scripts/motor2d.mjs historias2d/<slug>.json --hoja --forzar` hace `out/motor2d/<slug>/<slug>-hoja-personajes.png` y `-hoja-fondos.png`, para que el dueño apruebe el reparto antes de escribir episodios (`--forzar` las hace aunque aún no haya episodios).
3. **Episodios**: escribe una entrada por parte con:
   - `parte`, `gancho` (3 s) y `portada`;
   - `sello` y `cierre` solo en la última parte;
   - `descripcion` y `hashtags`, sin pedir comentarios;
   - `escenas`.

   Usa una escena por cada fila de la tabla del guion. Pasos para cada escena:
   1. Elige el fondo y coloca los actores en los puntos del fondo.
   2. Escribe las líneas.
   3. Agrega las acciones, atadas a palabras (`"@palabra"`), para que todo pase cuando la voz lo dice.

   Para series largas conviene un script que arme el JSON con funciones para las vistas que se repiten. Así se hicieron las dos series de ejemplo.
4. **Revisión**: haz estos pasos en orden.
   1. `--validar` comprueba ids, poses, objetos, `cambia`, texto prohibido y duración estimada.
   2. Revisa cuadros sueltos con `--parte N --cuadros 0,2,30` (PNG de esos segundos) o una muestra con `--escenas 3,5-8`.
   3. Renderiza con `--parte all`.
   4. Revisa la portada (cuadro 0), el gancho (2 s) y la tarjeta final (último segundo) de cada MP4.
5. Si falta algo (un fondo, una pose, un objeto), agrégalo a la biblioteca genérica (`fondos-barrio.mjs`, `poses.mjs`, `personaje.mjs`), no a la serie, y documéntalo aquí.

Ejemplos completos:
- `historias2d/llamada-317.json` (4 partes);
- `historias2d/ventana-de-enfrente.json` (4 partes; vaho, reflejo, foto ampliada, identificación y cuaderno);
- `historias2d/radio-de-las-doce.json` (3 partes; radio con voz propia, cintillos, incendio y pantalla dividida).

## Sketches (comedia corta, `"tipo": "sketch"`)

Una sola parte de **30 a 45 s**, a color, con dos o tres personajes que hablan entre ellos y un remate al final. Ejemplos: `historias2d/sketch-fiado.json` y `historias2d/sketch-ya-voy-llegando.json`. El dibujo cómico (cabeza grande, ojos grandes, cejas gruesas, dientes, manos con dedos) solo se activa con este tipo: las series y las historias se dibujan igual que siempre.

Las `escenas` van en la raíz, como en una `historia`. Diferencias:
- **Arranque**: no hay portada, pastilla ni tarjeta final. El cuadro 0 ya es la escena y la primera voz entra antes de 0,3 s. `gancho` es una etiqueta blanca arriba durante `ganchoDur` segundos (3 por defecto).
- **Ritmo**: las líneas van casi pegadas (`antes` 0,04 y `pausa` 0,12 por defecto).
- **Pausa cómica**: una línea `{ "silencio": 0.8, "acciones": [...] }`. Nadie habla y la música se corta (con `"musica": true` sigue).
- **Voz**: cada personaje lleva su `voz` con `tono` (semitonos) y `velocidad`; una línea puede cambiarlos con sus propios `tono` (se suma) y `velocidad`. El acento latino sale de `voz.py` (ver «Voz»): escribe con ortografía normal, sin cambiar la z ni la c. `like` se pronuncia con `"pronunciar": { "like": "laik" }`.

El validador rechaza un sketch si:
- dura menos de 30 s o más de 45 s estimados. El tiempo real suele salir entre 1 y 4 s más corto que el estimado, así que apunta a 33 s o más;
- la primera línea no habla enseguida;
- la petición de like y seguir no aparece **exactamente una vez**, o cae en el primer tercio;
- alguien pide comentar, etiquetar o compartir.

**Cámara**: planos `dos` (dos personajes de cuerpo casi entero) y `busto`, además de los de siempre. `"a": "chepe", "con": "mirna"` centra entre los dos. La cara queda en el tercio superior para que el subtítulo no la tape.

**Acciones nuevas**:
- `{ "efecto": "zoom_seco", "quien": "chepe", "nivel": 2.6, "golpes": 3 }`: acercamiento de golpe a una cara, en uno o varios saltos. Dura hasta el siguiente cambio de `camara`, o `dur` segundos.
- `{ "efecto": "rayas", "quien": "chepe", "dur": 0.6 }`: rayas de impacto alrededor de la cara.
- `{ "quien": "chepe", "emote": "gota", "dur": 1.3, "lado": "izq" }`: gota, enojo, duda, sorpresa, idea, puntos, corazon, mareo o sueño.
- `"mirada": "camara"`: el personaje gira la cara hacia el público.

**Catálogo cómico** (también se puede usar en otros tipos, pero está pensado para la cara cómica):
- **Expresiones**: culpa, descaro, reclamo, furia, asombro, incredulo, seco, picaro, guino, inocente, susto, orgullo, pena y carcajada.
- **Poses**: manos_cintura, brazos_abiertos, a_mi_que, rogar, palma_frente, rascarse, al_oido, al_oido_reclamo, mostrar, revisar, dedo_arriba, puntillas, pecho, secreto, de_la_barra, de_la_barra_grito, apretado, desmayo, recostado, recostado_telefono, recostado_ronca, recostado_brinco y recostado_cobija. Las `recostado*` llevan `y` en el actor (la altura del colchón) y `escala`.
- **Ciclos**: reclamar, gesticular, negar, llamar_gente y de_puntillas.
- **En la mano** (`objeto`): huevos, cuaderno, yuca, billete, papel, lonchera y bolsa. `"nada"` la vacía.
- **Ropa y accesorios**: camiseta (`interior` es la franja), corbata, aretes, tubos y lapiz_oreja.
- **Sonidos**: redoble, trombon, rayon, resorte, plop, zas, impacto, tantan, caja, campanita, pito, grillitos (`dur`), brillo, palmada, frenazo y sistema.

**Volumen**: la mezcla del sketch se mide y se nivela a −14 LUFS con el pico real por debajo de −1 dBTP (`scripts/lib/motor2d/volumen.mjs`). Las series siguen con `loudnorm` de una pasada, que se queda cerca de −16.

**Fondos de día** (`scripts/lib/motor2d/fondos-dia.mjs`), con su ambiente y sus puntos. Entre y = 600 y 900 van las cabezas: no pongas ahí carteles ni nada que cuelgue.

| Fondo | Puntos | Objetos fijos que se pueden ajustar |
| --- | --- | --- |
| `cuarto_dia` | cama, puerta, centro, frente | ventilador, cama_tigre (`tapado` 0–1) |
| `pulperia` | mostrador, cliente, puerta, centro | mostrador |
| `banco` | caja, cliente, fila, centro | ventanilla (`caido`), turno (`numero`) |
| `oficina_dia` | escritorio, jefe, puerta, centro | reloj_pared (`hora`), escritorio_dia |
| `bus` | puerta, izq, centro, der, fondo | paisaje_bus (`parado`), asientos_bus, barra_bus |
| `sala_dia` | puerta, centro, izq, der, sofa | ninguno; `equipaje` (maletas y gallina) se agrega con `"nuevo": true` |
| `velorio` | izq, centro, der, fondo | ninguno |
| `puesto_baleadas` | mostrador, cliente, centro | `mesa_baleadas` (plancha con humo, masa y frijoles) |
| `puesto_frutas` | mostrador, cliente, centro | `mesa_frutas` |
| `gimnasio` | centro, izq, der | ninguno |
| `salon` (de belleza) | centro, izq, der | ninguno |
| `obra` (cuarto sin terminar y sin puerta) | centro, izq, der | ninguno |

En los puestos, quien vende va detrás de la mesa: el que tenga oficio vendedor, cocinero o pulpero, o el que lleve `"puesto": "casa"`. Objetos sueltos para la raíz del guion corto: `perro`, `zapato_regalo` y `bola_cristal`, p. ej. `"objetos": [{ "id": "perro", "x": 0.5, "y": 0.87, "delante": true }]`.

La primera toma se acomoda sola para que la etiqueta del gancho no pise el rótulo del fondo (tabla `LETRERO` de `corto.mjs`: si agregas un fondo con rótulo alto, ponlo ahí).

Un objeto con `capa` (0–1) se dibuja entre los actores según su `z`: quien tenga una `z` mayor queda detrás (por ejemplo, la señora detrás del mostrador).

**Cómo se escribe uno**: conflicto en la primera línea, frases de 3 a 12 palabras, giro hacia la mitad, petición de like y seguir en boca de un personaje como parte del chiste y remate en la última línea, seguido de una pausa de alrededor de 1 s con la reacción. Doble sentido sí, sin nombrar nunca el acto. Nada de personas reales, marcas, menores en doble sentido ni burla de víctimas, etnias, orientación, enfermedades o acentos.

## Formato corto de sketch

Se escribe qué pasa y el motor dirige. Al cargarlo se convierte en un guion detallado normal (`scripts/lib/motor2d/corto.mjs`), sin IA y siempre igual para el mismo texto. Los guiones detallados no cambian.

```json
{
  "tipo": "sketch", "titulo": "El préstamo", "gancho": "Pedir un préstamo sin tener ni para el bus",
  "descripcion": "Para que te presten, primero demostrá que no te hace falta.",
  "fondo": "banco", "personajes": ["chepe", "cajera"],
  "lineas": [
    "chepe (suplica): Señorita, vengo por un préstamo. ¡Es *urgente*!",
    "cajera (cuenta, con papel): Con gusto. Tráigame una constancia de que no lo *necesita*.",
    "cajera (idea, giro): ¡Qué bueno! Entonces deposítelo *aquí*.",
    "chepe (pedir): Denle like y sígannos, que eso todavía es gratis.",
    "cajera (seco, remate): Lo único que le puedo prestar es el lapicero. Y está *amarrado*."
  ]
}
```

(Es un extracto; el completo es `historias2d/sketch-el-prestamo.json`.)

Cada línea es `personaje (intención, modificadores): texto`. La palabra entre `*asteriscos*` es el golpe: ahí caen el gesto y el sonido.
- **Intenciones**: explica, saludo, pregunta, suplica, cuenta, excusa, mentira, descaro, reclamo, furia, amenaza, sorpresa, susto, duda, sospecha, seco, orgullo, culpa, picaro, secreto, burla, pena, alivio, idea, orden y pedir (el like). Sin intención, el motor la deduce del texto.
- **Marcas**: `giro` (a la mitad: silencio, rayón y zoom) y `remate` (la última línea lo es siempre).
- **Modificadores**: `a mirna`, `con papel`, `entra izq`, `sale`, `por telefono`, `fuera`, `pausa 0.4` o un plano (`dos`, `busto`, `primer`…). Una línea `"pausa 0.8"` es un silencio.

**Lo pone el motor**: el puesto de cada quien en el fondo, encuadres y cortes, pose, cara y mirada de quien habla y de quien escucha, emotes, sonidos, hasta 3 pausas cómicas si caben, zoom en el giro y el remate, hashtags y la pronunciación de «like».

**Ajustar a mano**: una línea puede ser `{ "linea": "chepe (seco): …", "pose": "pensar", "camara": {…}, "pausa": 0.3, "acciones": […] }` o una línea detallada completa; `actores` y `objetos` en la raíz mueven o agregan. `--detallado` imprime el guion que resulta.

### Elenco

`scripts/lib/motor2d/elenco.mjs` tiene 16 personajes fijos: chepe, mirna, wilmer, karla, oscar, cajera, senora, cobrador, rosa, tono, nelson, jefe, abuela, lupe, tulio y maritza. En `personajes` va una lista de ids, o un objeto:

```json
"personajes": { "chepe": { "elenco": "chepe" }, "vecina": { "crear": { "genero": "f", "edad": "mayor", "oficio": "vendedora" } } }
```

- `crear` arma piel, pelo, ropa, accesorios, voz y color de subtítulo según género, edad (joven, adulto o mayor; no hay menores) y oficio. La semilla es `slug:id`: el mismo guion da siempre el mismo personaje. `"semilla": "…"` da otro.
- Un creado nunca comparte ropa, peinado, voz ni color de subtítulo con los demás de la escena. Si dos del elenco comparten voz, se corre el tono de uno.
- Lo que se escriba junto a `elenco` o `crear` (`ropa`, `voz`…) manda.

## Reglas que aplica el motor
- **Portada (primer cuadro)**: reloj rojo (`portada.reloj`), número en la ventana (`portada.numero`) o radio (`portada.icono`), título, pastilla «PARTE N» y gancho. Con `--escenas` no hay portada. Sin reloj, número ni icono, el título se ajusta a dos líneas (si no cabe, el gancho baja) y el fondo se oscurece. El primer cuadro de un `repaso` no lleva destello, para que la portada no salga lavada.
- **Gancho**: los primeros 3 s llevan el texto del gancho. En esta serie, además, suena el tono de llamada.
- **Duración**: cada parte dura al menos 60 s; un sketch, de 30 a 45 s. Si no, el render se detiene.
- **Tarjeta final**: «PARTE N+1 EN MI PERFIL». En la última parte va «FIN» y el `cierre`. Nunca se pide comentar ni compartir.
- **Texto**: sin flechas, ≈ ni emojis; el validador los rechaza porque salen como cuadros. Todo el texto va dentro de la zona segura y el render avisa si algún subtítulo se sale.
- **Planos cerrados**: llevan luz de relleno, así que la cara se ve aunque el cuarto esté a oscuras.

## Publicación automática (serie2d.yml)

Las series salen solas, **una parte por día**, en el orden de `historias2d/cola.json` (todas las partes de una serie antes de pasar a la siguiente). La misma parte sale en las 4 redes, cada red a su hora.

- **Piezas** (tabla `programacion` de Supabase, `scripts/lib/horario.mjs`):
  - `renderserie2d` lanza `serie2d.yml` con `modo: render`. Va de madrugada; un segundo renglón más tarde sirve de respaldo y termina en 2-3 min si el video ya está listo.
  - `serie2d` lanza `modo: publicar` y lleva `redes` como las demás piezas. Hay un renglón por red, cada uno a su hora.
- **Estado**: en Supabase, kv `serie2d:estado` (por `/api/datos` desde Actions). Su forma: `dias[AAAA-MM-DD] = { clave: 'slug#n', url, duracion, redes: { fb: { ok, status, … } } }`.
- **Reglas** (`scripts/lib/serie2d-cola.mjs`, con pruebas en `serie2d-cola.test.mjs`):
  - La parte del día se decide una vez y queda guardada. Es la primera de la cola que no salió en ninguna red.
  - Si un día no salió en ningún lado, al siguiente se repite esa parte. Si salió en al menos una, sigue la próxima.
  - Cada red publica las partes de los últimos 2 días que ella todavía no tiene, en orden. Nunca repite una parte.
  - Si el relojero se saltó una red porque otra del mismo workflow venía detrás, la corrida siguiente publica también en las redes cuya hora ya pasó.
- **Video**: `renderParte` lo comprime a ≤ 24 MB (H.264 a ~1,8 Mbps en dos pasadas, AAC 128k) y lo sube al almacén por 3 días con `publicarEnlace`. Si no hay video cuando toca publicar, la corrida lo renderiza ahí mismo.
- **Textos**: título · Parte N de M, el gancho y `#suspenso #misterio #historiasdeterror #parteN`, sin pedir comentarios. YouTube lleva «<Título> · Parte N #Shorts». TikTok va como borrador, con la descripción por Telegram. Sin historias.
- **Duración**: Facebook acepta Reels de 3 a 90 s por la API. Las partes de más de 90 s no van a Facebook: queda «omitido» y llega un aviso. `SERIE2D_FB_MAX_SEG` sube ese tope para probar. Instagram acepta hasta 15 min, YouTube Shorts hasta 3 min y TikTok hasta 10 min.
- **Avisos**: cuando quedan ≤ 3 días de cola, y cuando la cola está vacía (ese día no sale nada).
- **Comandos**:
  - `node scripts/serie2d.mjs --cola` muestra qué salió en cada red y cuántos días quedan.
  - `--render --dry-run [--fecha AAAA-MM-DD] [--parte slug#n]` y `--publicar --redes fb,ig --dry-run` hacen todo en local, sin subir ni publicar. El estado queda en `out/serie2d-estado.json`.
- **Agregar una serie**: su JSON en `historias2d/<slug>.json` (ver arriba) y su slug al final de `historias2d/cola.json`.

## Publicación de los sketches (sketch2d.yml)

Un sketch por día, el mismo en las 4 redes, con el mismo código y las mismas reglas que las series (`scripts/serie2d.mjs --tipo sketch`), pero con su cola y su estado.

- **Cola**: `historias2d/cola-sketches.json`. Los `sketch-*.json` que no están en `sketches` son el **banco**: esperan aprobación y no salen. Aprobar uno es agregar su slug al final de la lista.
- **Ya publicado a mano**: `"publicados": { "sketch-fiado": ["tt"] }`. En esas redes no se repite; en las demás sí sale. Con las 4 redes, se salta entero.
- **Día fijo**: `"fechas": { "sketch-dia-de-reyes": "2027-01-05" }` (además de estar en `sketches`). Ese día sale delante de los demás, que rellenan los días libres. Si el día se pierde, entero o en una red, ahí ya no sale: nunca tarde. `--cola` muestra la fecha prevista de cada uno.
- **TikTok, a mano**: TikTok no acepta publicación directa (falta la auditoría de Direct Post, `docs/AUDITORIA-DIRECT-POST.md`). El render del día manda por Telegram el video y, aparte, el texto para copiar con la fecha y la hora sugeridas (`horaTikTok` en la cola). `--telegram --cuantos 7` manda de una vez los próximos 7 para programar la semana en TikTok Studio. No se manda lo que ya consta en TikTok ni lo ya enviado (kv `sketch2d:telegram`). Si Telegram falla, la publicación sigue y lo reintenta la siguiente corrida.
- **Piezas**: `rendersketch2d` (madrugada), `sketch2d` (un renglón por red: fb, ig y yt) y `telegramsketch2d` (la tanda, un renglón por semana).
- **Estado**: kv `sketch2d:estado`.
- **Textos**: título, `descripcion` y `hashtags` del guion. YouTube lleva «<Título> #Shorts».
- **Avisos**: cuando quedan ≤ 3 días de cola (con la lista del banco) y cuando está vacía.
- **Comandos**: los de las series con `--tipo sketch`; en local, el estado queda en `out/sketch2d-estado.json`.

## Series de humor y enredos

Una serie (`"tipo": "serie"`) también puede ser comedia, con el dibujo y las reglas de siempre. Ejemplo: `historias2d/el-muerto-llego-tarde.json` (5 partes).
- **Música**: `"estilo": { "musica": "comica" }` usa la pista de pizzicato de los sketches en vez de la de suspenso. Con `"musica": "silencio"` en una escena o acción se calla.
- **Luz**: baja `vineta`, `grano` y `tonoFrio`, y dale a cada escena `oscuridad` (0,3 a 0,45) y `luces` cálidas para que los fondos de noche y los de día se vean de la misma serie.
- **Objetos** (`scripts/lib/motor2d/objetos-enredo.mjs`):
  - `ataud_abierto` (`dentro: "televisor"`): va en `x` 0.5, `y` 0.5, `z` 0 sobre el fondo `velorio` y tapa la caja cerrada que ya trae pintada.
  - `televisor` (`encendida`), `zapatos` (`color`) y `sobre` (`para`, `sello`, `giro`).
- **Sonido**: `ladrido` (`veces`, 2 por defecto).
