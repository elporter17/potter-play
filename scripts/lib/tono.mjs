// Tono de Potter Play: más de compa y menos de maestro. Cada video recibe un registro (siempre el mismo para la misma clave,
// así el render y la publicación coinciden):
//   coloquial · picante (una grosería suave: «carajo», «no jodas») · negro (humor negro sobre la vida, la muerte o el que mira,
//   nunca sobre víctimas) · doble (doble sentido que se entiende dos veces y nunca nombra el acto, ver también picardia.mjs).
// REVISIÓN 2026-12-22 (docs/plan-2026-12-22.md): el humor va al INICIO, a la MITAD y al FINAL, y los tres momentos forman un hilo
// (la misma broma que empieza, sigue y se remata). Por eso el banco ya no son frases sueltas sino hilos [inicio, medio, final],
// separados por TIPO de video, y cada frase tiene sentido dicha en su lugar:
//   dato (curiosidades, 3D) · reto (quizzes, banderas, acertijos) · eleccion (¿qué prefieres?) · proceso (cómo se hace, cómo
//   funciona) · truco (adivino) · historia (relatos, sketches y series)
// Reglas: el inicio se dice ANTES de ver el contenido; el medio es una frase completa que funciona sola; el final cierra con
// chiste o duda y NO pide nada (la única petición, like + seguir, es «pedir»). Nada de «comenta», «etiqueta», «mándaselo» ni
// «dime». Inicio y medio, 12 palabras como máximo. Nada sexual explícito; nada contra víctimas, tragedias, enfermedades, etnias,
// orientación, menores, personas reales ni marcas. Lo vigila tono.test.mjs.
// Cuarto valor de un hilo (opcional): 'hn' = catracho, solo sale con red 'tiktok'; 'fuerte' = no sale en YouTube.
import { PICARDIA } from './picardia.mjs';

export const HILOS = {
  dato: {
    coloquial: [
      ['No manches, esto casi nadie lo sabe.', 'Y falta lo mejor, no te me duermas.', 'Ya sabes más que hace un minuto. Úsalo para presumir.'],
      ['Esto suena inventado, pero es real.', 'Sí, yo también pensé que era mentira.', 'Y no era mentira. La duda es qué más no nos han contado.'],
      ['Tu profe nunca te contó esto.', 'Esto en la escuela se lo saltaron.', 'Te faltó esta clase. Quién sabe cuántas más.'],
      ['Con esto ganas la próxima discusión familiar.', 'Guárdate esta para callar al tío que lo sabe todo.', 'Suéltalo en la cena y no expliques nada. Que investiguen.'],
      ['Dato random que nadie pidió.', 'Nadie lo pidió, pero ya te picó la curiosidad.', 'No lo pediste y ya no se te olvida. De nada.'],
      ['Ni de chiste adivinas cómo termina esto.', '¿A que eso no lo viste venir?', 'Si lo viste venir, algo nos estás ocultando.'],
      ['Te va a volar la cabeza, agárratela.', 'Revisa que la cabeza siga en su lugar.', 'Si todavía tienes la cabeza puesta, mañana lo arreglamos.'],
      ['Puchica, este dato sí está macizo.', 'Va pues, y todavía falta lo más macizo.', 'Ya lo sabés. Ahora andá a presumirlo como si fuera tuyo.', 'hn'],
      ['Maje, ¿vos sabías esto?', 'Poné cuidado, maje, que esto sigue.', 'Si ya lo sabías, maje, ¿por qué no habías dicho nada?', 'hn']
    ],
    picante: [
      ['¿Qué mierda acabo de descubrir?', 'Y lo peor es que es verdad, carajo.', 'Qué mierda más interesante. Y lo que falta por saber.'],
      ['No jodas, ¿esto es real?', 'Sí, carajo, es real. Yo tampoco lo creía.', 'Es real, carajo. Ahora duda de todo lo demás.'],
      ['¿Cómo carajos nadie habla de esto?', 'Y todo el mundo callado, qué bonito, carajo.', 'Alguien lo sabía y no dijo ni mierda. Sospecha de todos.'],
      ['Esto está cabrón, te lo advierto.', 'Te dije que estaba cabrón.', 'Estuvo cabrón. Y lo que no te conté está peor.'],
      ['Qué cagada no haberlo sabido antes.', 'Años viviendo sin esto, qué cagada.', 'Hasta hoy vivías en paz. Qué cagada es saber cosas.'],
      ['Alv, esto no lo sabías.', 'Alv, y eso que todavía falta.', 'Alv, ya no podés hacerte el que no sabía.', 'hn'],
      ['No jodás, maje, ¿esto es en serio?', 'En serio, maje, no te estoy babosiando.', '¿Viste que era en serio? La próxima creé un poquito, maje.', 'hn']
    ],
    negro: [
      ['Este dato te va a quitar el sueño. Otra vez.', 'Esto lo vas a recordar a las tres de la mañana.', 'Buenas noches. Suerte intentando dormir con esto en la cabeza.'],
      ['Descanse en paz tu ignorancia de ayer.', 'Un minuto de silencio por todo lo que creías saber.', 'El funeral de lo que creías saber fue bonito. Fue poca gente.'],
      ['La vida es corta, y la vas a gastar viendo esto.', 'Ya gastaste un rato de vida aquí. Qué importa otro.', 'Ese tiempo no vuelve. Pero mira, al menos aprendiste algo.'],
      ['Todos vamos al mismo hoyo, pero tú vas con datos.', 'Este dato te lo puedes llevar al hoyo.', 'Al final uno no se lleva nada. Bueno, esto sí.'],
      ['Tus neuronas están por perder a una compañera.', 'Ahí cayó otra neurona. Era de las buenas.', 'Sobrevivieron pocas neuronas. A ver si alcanzan para mañana.'],
      ['El mundo es raro, y encima hay que pagar renta.', 'Raro, ¿no? Y aun así mañana hay que trabajar.', 'El universo es un misterio. Tus deudas, no tanto.'],
      ['Un día te vas a morir, y hoy te enteras de esto.', 'Imagina morirte sin saber esto. Qué pena con los demás.', 'Ya te puedes morir en paz. Pero sin prisa, que hay más.', 'fuerte'],
      ['Tu yo del colegio se durmió justo en esta parte.', 'Aquí fue donde cerraste los ojos, y mírate ahora.', 'Te habría ido igual en la vida, pero con mejor conversación.'],
      ['Nadie te va a querer más por saber esto.', 'Todavía nadie te quiere más, pero vas bien.', 'Listo: más sabiduría, misma soledad.'],
      ['Maje, de algo hay que morirse, pero no de ignorante.', 'Vas bien, maje: ya te estás muriendo menos ignorante.', 'Ya sabés esto, maje. Igual mañana hay que madrugar.', 'hn'],
      ['Este dato no te paga el recibo de la luz.', 'Cuando se vaya la luz, ya tenés de qué hablar.', 'Ya sabés esto, pero la luz igual te la cortan el lunes.', 'hn']
    ],
    doble: [
      ['Acomódate, que esto va profundo.', 'Y todavía no hemos llegado hasta el fondo.', 'Llegamos al fondo. La primera vez siempre sorprende.'],
      ['Dato cortito, pero rinde.', 'No es largo, pero mira cómo te tiene.', 'Fue cortito. Lo importante es que los dos quedamos contentos.'],
      ['Esto no entra a la primera, pero con paciencia sí.', 'Respira, que ya te está entrando la idea.', 'Al final sí te entró la idea. Era cuestión de paciencia.', 'fuerte'],
      ['Te lo explico despacito, para que lo disfrutes.', 'Sigo despacito, que con prisa nadie queda contento.', 'Rápido también se puede, pero después uno se queda con ganas.'],
      ['Todo el mundo hace esto a escondidas: buscar datos raros.', 'Sigue mirando, aquí nadie te está juzgando.', 'Ya terminamos. Borra el historial y sal como si nada.'],
      ['Esto se pone cada vez más duro… de creer.', 'Duro de creer, y todavía falta.', 'Estuvo duro hasta el final. De creer, claro.', 'fuerte'],
      ['El tamaño no importa, pero este dato es enorme.', 'Lo ves desde aquí y ya impresiona, ¿verdad?', 'Era más grande de lo que esperabas. Se te nota en la cara.'],
      ['Esto empieza suave y después ya nadie quiere parar.', 'No pares ahora, que viene lo bueno.', 'Y ya. Ahora cada quien se voltea y se duerme.', 'fuerte'],
      ['A cierta edad, uno ya se emociona con cualquier cosa.', 'Mira cómo te emocionaste, y apenas es un dato.', 'Hacía rato que nada te emocionaba así, ¿verdad?'],
      ['Esto se hace calladito para que no oigan los vecinos.', 'Bajale al volumen, que los vecinos ya están oyendo.', 'Los vecinos ya saben. Mañana saludalos como si nada.', 'hn'],
      ['Arrimate, maje, que esto se ve mejor de cerquita.', 'Más cerquita, que no muerde... todavía.', 'Ya te podés despegar, que la gente está viendo.', 'hn']
    ]
  },
  reto: {
    coloquial: [
      ['Nadie saca puntaje perfecto. Inténtalo.', 'Si vas perdiendo, disimula. Nadie te está viendo.', 'Sea cual sea tu puntaje, di que fue perfecto.'],
      ['Ponte las pilas, que el reloj no perdona.', 'El reloj va ganando, para que sepas.', 'El reloj no se cansa. Tú, en cambio, parpadeaste de más.'],
      ['Sin hacer trampa, ¿eh? Te estoy viendo.', 'Vi ese dedo. Nada de pausar.', 'Si hiciste trampa, tu puntaje también es de mentira.'],
      ['Parece fácil. Ese es el truco.', '¿Ves? Tan fácil no era.', 'Era fácil después de ver la respuesta. Siempre lo es.'],
      ['Esto separa a los que piensan de los que asienten.', '¿Sigues pensando o solo estás asintiendo?', 'Si solo asentiste todo el video, cuenta como ejercicio.'],
      ['Juega en familia y descubre quién presume de más.', 'Ese silencio en la sala lo dice todo.', 'Ya saben quién presumía de más. Hoy lava los platos.'],
      ['Si fallas, échale la culpa al celular. Todos lo hacemos.', 'Esa la falló el celular, no tú.', 'Perdió el celular. Tú no tuviste nada que ver.'],
      ['A ver si es cierto que sos tan vivo.', 'Te estás quedando dormido, vivo.', 'Tan vivo que eras, y mirá cómo terminaste.', 'hn'],
      ['Si perdés, maje, decí que se fue la luz.', 'Se fue la luz... en tu cabeza, maje.', 'La luz volvió, maje. Lo tuyo no sé.', 'hn']
    ],
    picante: [
      ['Esto está cabrón, ni de chiste sacas todo.', '¿Vas bien o ya valió madre?', 'Si sacaste todo, no jodas, eso no es normal.'],
      ['No me jodas con que esto es fácil.', '¿Esa la sabías o la adivinaste, carajo?', 'Adivinar también cuenta, carajo. Nadie tiene que enterarse.'],
      ['Concéntrate, carajo, que el tiempo vuela.', 'El tiempo vuela, carajo, y tú pensando en comida.', 'Se acabó el tiempo, carajo. Ya puedes pensar en comida.'],
      ['Qué reto más hijo de su madre.', 'Y se pone peor, el hijo de su madre.', 'Si te ganó un video, carajo, no lo cuentes.'],
      ['Alv, a ver cuántas sacás sin llorar.', 'No llorés, alv, que todavía falta.', 'Si no lloraste, alv, es que no entendiste las preguntas.', 'hn'],
      ['Esto está perro, maje, te lo advierto.', 'Te dije que estaba perro, maje.', 'Estuvo perro, maje. Y mañana lo hacemos más perro.', 'hn']
    ],
    negro: [
      ['Hoy venimos a enterrar un par de neuronas.', 'Un minuto de silencio por la neurona que acaba de caer.', 'El entierro de tus neuronas es mañana. Habrá café.'],
      ['Aquí viene a morir la confianza en uno mismo.', 'Tu confianza sigue viva, pero ya se está despidiendo.', 'Si tu confianza sobrevivió, revísala: puede ser terquedad.'],
      ['Tu cerebro contra esto, a esta hora: descanse en paz.', 'Tu cerebro pidió irse. Dile que todavía no.', 'Ya puedes soltar el cerebro. Dio todo lo que tenía. Era poco.'],
      ['Tus papás invirtieron en tu educación. Vamos a ver.', 'Tus papás acaban de sentir un escalofrío.', 'Tu educación costó dinero. No les enseñes este resultado.'],
      ['De aquí nadie sale ileso, pero pasa, hay lugar.', 'Vamos quedando pocos. Reza lo que te sepas.', 'Si sigues aquí, felicidades: los demás no lo lograron.', 'fuerte'],
      ['Disfruta tu autoestima. Le quedan unos segundos.', 'Tu autoestima pregunta si ya se puede ir.', 'Tu autoestima no sufrió. Bueno, un poquito.'],
      ['La última persona que falló esto ya no sale de casa.', '¿Fallaste? Ve cerrando la puerta.', 'Si te fue mal, quédate en casa. Afuera hay más preguntas.'],
      ['Andá encendiendo la velita, que aquí cae tu orgullo.', 'A tu orgullo ya lo están velando, maje.', 'Enterramos tu orgullo, maje. Hubo tamales y rosquillas.', 'hn'],
      ['El que falle, maje, paga su propio entierro.', 'Andá preguntando cuánto sale la caja, maje.', 'Si fallaste todo, maje, el entierro es a las cuatro.', 'hn']
    ],
    doble: [
      ['A ver cuánto aguantas sin fallar.', 'Aguanta, que los mejores no terminan tan rápido.', 'Lo importante no es ganar, es cuánto aguantaste.'],
      ['Con calma, que si te apuras lo arruinas.', 'No te apures, que así es como se arruina.', 'Te apuraste al final, ¿verdad? Siempre pasa.'],
      ['Esto se puede hacer solo, pero entre dos es mejor.', 'Si son dos, túrnense. No sean egoístas.', 'Solo también se disfruta, pero nadie te felicita.'],
      ['La primera vez siempre cuesta. Tú respira.', 'Ya le vas agarrando el modo.', 'Para ser tu primera vez, no estuvo tan mal.'],
      ['Aquí el tamaño no importa, importa usarla. La cabeza, digo.', 'Usa la cabeza, que para eso la tienes.', 'La cansaste bastante. La cabeza, digo.', 'fuerte'],
      ['Todos dicen que duran mucho. Aquí se comprueba.', '¿Sigues en esto? Vas durando más que el promedio.', 'Duraste lo que duraste. Aquí nadie pregunta.'],
      ['Prométeme que no vas a terminar antes de tiempo.', 'No termines todavía, que falta lo mejor.', 'Ya terminaste. ¿O fingiste que te las sabías?', 'fuerte'],
      ['Aquí se viene a sudar sin quitarse nada.', 'Ya estás sudando, y eso que no te has movido.', 'Sudaste sin moverte del sofá. Eso tiene su mérito.'],
      ['Dale suave, maje, que esto no es carrera.', 'Más suave, maje, que lo vas a quebrar.', 'Terminaste antes que todos, maje. No sé si felicitarte.', 'hn'],
      ['Agarralo bien, maje. El celular, digo.', 'No lo soltés, maje, que ya casi.', 'Ya lo podés soltar, maje. Y lavate las manos.', 'hn']
    ]
  },
  eleccion: {
    coloquial: [
      ['Aquí no hay neutrales. Escoge.', 'Decir «me da igual» no se vale.', 'Si te dio igual, sigues sin entender el juego.'],
      ['Hoy se pelean los amigos por esto.', 'Ahí ya perdiste a un amigo.', 'Si todavía tienes amigos, es que les mentiste.'],
      ['Elige rápido. Si lo piensas, pierdes.', 'Lo estás pensando demasiado, se te nota.', 'Ahora vas a pasar la noche pensando en lo que no elegiste.'],
      ['Lo que elijas dice mucho de ti.', 'Interesante elección. Lo voy anotando.', 'Ya sé cómo eres. Queda entre nosotros.'],
      ['Tu pareja escogería lo contrario. Te apuesto.', 'Si escogieron distinto, hoy alguien duerme en el sofá.', 'El sofá ya está listo. Decidan quién.'],
      ['Escogé ya, maje, que no es matrimonio.', 'Maje, te tardás más que en la pulpería.', 'Tanto pensarlo, maje, para escoger lo de siempre.', 'hn']
    ],
    picante: [
      ['Carajo, escojas lo que escojas, duele.', 'Duele, ¿verdad? Pues falta, carajo.', 'Ya escogiste, carajo. Ahora vive con eso.'],
      ['No jodas, ¿quién inventa estas preguntas?', 'Esta la inventó alguien peor, no jodas.', 'Quien inventó esto necesita vacaciones, carajo. Y tú también.'],
      ['Esto está cabrón de decidir.', 'Escojas lo que escojas te arrepientes. Así de cabrón.', 'No había respuesta buena. Qué cabrón no avisarte antes.'],
      ['Alv, esto sí está yuca.', 'Yuca, ¿va? Y todavía falta, alv.', 'Si te quedó yuca escoger, alv, imaginate la vida.', 'hn']
    ],
    negro: [
      ['No hay opciones buenas. Es práctica para la vida.', 'Escoger mal ya te sale natural.', 'Elegiste mal, pero con confianza. Como siempre en la vida.'],
      ['Elige qué quieres perder primero.', 'Despídete de lo que no escogiste.', 'Lo que no elegiste pregunta por qué. No le contestes.'],
      ['Todos los caminos terminan mal. Escoge el más bonito.', 'Buen camino. Lástima cómo termina.', 'Al final todos terminamos igual. Pero tú escogiste cómo llegar.'],
      ['Escoge bien, que el arrepentimiento dura toda la vida.', 'Ahí viene el arrepentimiento. Salúdalo.', 'El arrepentimiento ya llegó y pregunta dónde va a dormir.'],
      ['Elige como si te quedara un día de vida.', 'Con esa decisión te quedan unas horas.', 'Se acabó el día. Qué raro elegiste para irte.', 'fuerte'],
      ['Tus decisiones te trajeron hasta aquí. Mira nada más.', 'Otra decisión para la lista de «en qué estaba pensando».', 'Calma: has tomado peores decisiones. Y aquí sigues.'],
      ['Escogé con calma, maje. Igual de algo hay que morirse.', 'Con eso te vas más rápido, maje.', 'Ya escogiste, maje. Que Dios te agarre confesado.', 'hn']
    ],
    doble: [
      ['A ti todo te gusta, pero hay que escoger.', 'Con esa cara, ya sabemos qué te gusta.', 'Cada quien con sus gustos. Por los tuyos, mejor ni pregunto.'],
      ['Escoge una, y que la otra no se entere.', 'La que no escogiste te está viendo feo.', 'Escogiste una y te quedaste pensando en la otra. Qué peligro.'],
      ['Lo que pase en este video se queda en este video.', 'Eso que escogiste no se lo digo a nadie.', 'Aquí no pasó nada. Tú y yo no nos conocemos.'],
      ['Con la luz apagada cualquiera escoge. Aquí no.', 'Con la luz prendida cuesta más, ¿verdad?', 'Con luz o sin luz, ya escogiste. No hay devoluciones.'],
      ['Lo normal es probar antes de escoger. Aquí no.', 'Sin probar es más difícil, ya sé.', 'Te quedaste con las ganas de probar. Eso no se quita solo.'],
      ['Escoge con la cabeza. Con la de arriba.', 'Con la de arriba, dije.', 'No sé con cuál escogiste, pero te ves feliz.', 'fuerte'],
      ['Escogé, maje, que tu novia no está viendo.', 'Tranquilo, maje, que ella no se entera.', 'Borrá esa sonrisa, maje, que ya viene tu novia.', 'hn']
    ]
  },
  proceso: {
    coloquial: [
      ['Lo tienes cerca todos los días y no sabías esto.', 'Todo ese trabajo, y tú ni las gracias.', 'La próxima vez que lo veas, salúdalo. Se lo ganó.'],
      ['A alguien se le ocurrió esto, y funcionó.', '¿Quién fue el primero que dijo «probemos así»?', 'Alguien inventó esto. Tú y yo, mientras tanto, viendo videos.'],
      ['Esto por dentro es otra cosa.', 'Por fuera tan normal, y mira por dentro.', 'Por fuera normal, por dentro un desorden. Como cualquiera.'],
      ['Mirá qué chiva es esto por dentro.', 'Cuánto volado lleva esto, maje.', 'Con tanto volado, maje, y uno sin saberlo.', 'hn']
    ],
    picante: [
      ['No jodas, ¿así es por dentro?', 'Cuántos pasos, carajo, y todavía faltan.', 'Tantos pasos, carajo, y uno sin enterarse.'],
      ['¿A quién carajos se le ocurrió esto?', 'Alguien lo pensó, carajo, y le salió.', 'A alguien se le ocurrió esto. A ti, pedir pizza, carajo.'],
      ['Esto está cabrón y nadie lo agradece.', 'Cabrón, ¿no? Pues falta la mejor parte.', 'Cabrón el trabajo, y al final ni las gracias.'],
      ['Alv, ¿todo eso lleva?', 'Alv, y todavía no terminamos.', 'Alv, yo por menos trabajo ya hubiera renunciado.', 'hn']
    ],
    negro: [
      ['Después de esto ya no hay vuelta atrás.', 'Querías saber. Ahora aguántate.', 'Ya lo sabes. La inocencia no tiene devolución.'],
      ['Aquí hay más trabajo que en toda tu semana.', 'Tanto trabajo, sin vacaciones ni aguinaldo.', 'Tanto esfuerzo para que nadie lo note. ¿Te suena?'],
      ['Antes de saber esto vivías más feliz.', 'Vas a extrañar cuando no lo sabías.', 'Y así se muere otra ilusión. Que en paz descanse.'],
      ['Alguien dedicó su vida a esto. Tú, a mirarlo.', 'Años de estudio para esto, y tú en pijama.', 'Alguien se murió con orgullo por esto. Tú sigue en pijama.'],
      ['Esto lleva más trabajo que conseguir chamba, maje.', 'Y con todo eso, maje, seguro pagan el mínimo.', 'Tanto trabajo, maje, y la quincena igual no alcanza.', 'hn']
    ],
    doble: [
      ['Paso a paso y sin prisa, como debe ser.', 'No te saltes pasos, que después se nota.', 'Lo bien hecho toma su tiempo. Quien sabe, sabe.'],
      ['Aquí la preparación es lo más importante.', 'Sin buena preparación, nadie queda contento.', 'Tanta preparación para un ratito. Pero qué ratito.'],
      ['Vamos a ver qué tiene por dentro, con confianza.', 'Ahí por dentro es donde pasa lo bueno.', 'Ya lo viste todo por dentro. Ahora hazte responsable.'],
      ['No es cuestión de fuerza, es de saber moverle.', 'Ahí está: es cuestión de saber moverle.', 'Ya sabes cómo funciona. Moverle bien es otra historia.'],
      ['Con cariño, maje, que esto no es a la fuerza.', 'A la fuerza no, maje, ya te dije.', 'Ya aprendiste cómo se hace, maje. Que lo agradezcan en casa.', 'hn']
    ]
  },
  truco: {
    coloquial: [
      ['Voy a leerte la mente y no te va a doler.', 'Sigue pensando, que te estoy escuchando.', 'Es matemática. O eso me pidieron que dijera.'],
      ['Sigue los pasos y no me hagas trampa.', 'Si haces trampa, también lo voy a saber.', 'Si no salió, alguien se saltó un paso. Y no fui yo.'],
      ['Piensa algo. Yo hago el resto.', 'Ajá. Buena elección. No digas nada.', 'No dijiste ni una palabra. Quédate con la duda.'],
      ['Esto parece brujería, maje, pero es legal.', 'Tranquilo, maje, que nadie te está amarrando.', 'Y sin velas ni gallina, maje. Pura matemática.', 'hn']
    ],
    picante: [
      ['No jodas, esto sí da miedo.', 'Ya casi te tengo, carajo. No pienses en otra cosa.', 'Te lo saqué de la cabeza, carajo. Hasta yo me asusté.'],
      ['Te voy a adivinar y te vas a cagar del susto.', '¿Ya te asustaste? Ni hemos llegado, carajo.', 'Si te asustaste, qué bueno, carajo. Si no, hazlo otra vez.'],
      ['Alv, este video te lee la mente.', 'Alv, qué cosas traés en esa cabeza.', 'Alv, no le cuento a nadie lo que vi ahí.', 'hn']
    ],
    negro: [
      ['Te voy a leer la mente, si es que hay algo.', 'Qué silencio hay aquí adentro. Qué paz.', 'Salí de tu mente. Dejé la luz prendida, estaba muy solo.'],
      ['Voy a entrar en tu cabeza. Espero salir.', 'Aquí adentro hay cosas que ni tú quieres ver.', 'Ya salí. Lo que vi ahí me lo llevo a la tumba.'],
      ['Piensa en lo que te pida, no en tus deudas.', 'Concéntrate, que se me atraviesan tus deudas.', 'Eso era. Tus deudas también las vi, pero no digo nada.'],
      ['El último que se saltó un paso sigue ahí pensando.', 'No te saltes nada. El último no salió.', 'Saliste con vida. Eso ya cuenta como éxito.'],
      ['Esto lo hacía mi abuela y la gente se persignaba.', 'Persignate, maje, que ya te tengo.', 'Ya podés ir a confesarte, maje. Lo vi todo.', 'hn']
    ],
    doble: [
      ['Sin tocarte, y aun así sé lo que quieres.', 'No me digas nada, se te nota.', 'Y ni te toqué. Imagínate.'],
      ['Relájate y déjate llevar, que yo sé lo que hago.', 'Así, despacito. Tú déjate llevar.', '¿Viste? Cuando uno se deja llevar, sale solito.'],
      ['Piensa en algo que puedas decir en voz alta.', 'En eso no. En lo otro.', 'Adiviné eso. Lo otro que pensaste, mejor lo dejamos así.'],
      ['Haz lo que te digo y los dos quedamos contentos.', 'Vas bien. Me gusta la gente que hace caso.', 'Hiciste caso en todo. Qué peligro eres.'],
      ['No me digás qué tenés en mente, maje. Ya sé.', 'Eso no, maje, lo otro. Qué mente la tuya.', 'Te leí todo, maje. Con razón te dejan en visto.', 'hn']
    ]
  },
  historia: {
    coloquial: [
      ['Esta historia empieza tranquila. No te confíes.', 'Hasta aquí todo parecía normal.', 'Y todo empezó como un día cualquiera. Piénsalo mañana.'],
      ['Quédate, que esto no termina como crees.', 'Si ya crees que sabes el final, espérate.', '¿Así te lo imaginabas? Yo tampoco.'],
      ['Siéntate, que te cuento lo que pasó.', 'No te levantes, que esto sigue.', 'Eso es lo que se sabe. Lo demás, quién sabe.'],
      ['Vení, maje, que este chisme está fresco.', 'No le contés a nadie, maje, pero falta lo mejor.', 'Yo no te dije nada, maje. Vos no me conocés.', 'hn']
    ],
    picante: [
      ['No jodas, lo que pasó aquí.', 'Esto ya se puso color de hormiga, carajo.', 'Yo no sé tú, carajo, pero yo sigo con dudas.'],
      ['Qué desmadre de historia, de verdad.', 'Y el desmadre apenas va por la mitad.', 'Qué desmadre. Y seguro alguien sabe más de lo que dice.'],
      ['¿Quién carajos hace algo así?', 'Yo ahí ya me hubiera ido, carajo.', 'Siempre hay alguien así, carajo. Si no lo ubicas, eres tú.'],
      ['Maje, agarrate, que este volado se pone feo.', 'Te dije que se ponía feo, maje.', 'Y así quedó el volado, maje. Feo, pero quedó.', 'hn']
    ],
    negro: [
      ['Esta historia termina bien para alguien. No preguntes para quién.', 'Todavía nadie sospecha nada. Qué bonito momento.', 'A alguien le fue bien. Con eso nos conformamos.'],
      ['Disfruta el principio, que es donde todavía todos sonríen.', 'Aquí todavía estaban a tiempo de salir corriendo.', 'Nadie salió corriendo a tiempo. Por eso hay historia.'],
      ['Aquí todos creían que iba a ser un buen día.', 'Y el día todavía no termina, pobrecitos.', 'Mañana les toca otro buen día. Suerte con eso.'],
      ['Las malas ideas siempre empiezan con «¿qué podría pasar?».', 'Ahí está: eso era lo que podía pasar.', 'Ya sabes qué podía pasar. Y aun así lo vas a intentar.'],
      ['De esta historia nadie sale con la dignidad completa.', 'La dignidad se fue hace rato. Que descanse.', 'Nadie encontró la dignidad. Se sospecha que no había.'],
      ['Aquí alguien va a quedar en boca de todo el barrio.', 'El barrio ya se enteró, maje. Siempre se entera.', 'En el barrio ya lo dan por muerto, maje. De la vergüenza.', 'hn']
    ],
    doble: [
      ['Lo que pasa a puerta cerrada siempre se sabe.', 'Cierra la puerta, que esto ya no es para todos.', 'La puerta se cerró. De lo demás no sabemos nada.'],
      ['Algo se cocina aquí, y no es la cena.', 'Se está calentando, y nadie apaga nada.', 'Se cocinó solo. Ahora, a ver quién limpia.'],
      ['Todos dicen «solo fue una vez». Escucha.', 'Una vez, dicen. Ajá.', 'Una sola vez, dijeron. Nadie les creyó.'],
      ['Esto se iba a quedar entre dos. Ya somos muchos.', 'Con tanta gente mirando ya no es lo mismo.', 'Quedó entre nosotros. O sea, ya lo sabe todo el mundo.'],
      ['Aquí todos traen algo entre manos.', 'Fíjate en las manos, que ahí está el asunto.', 'Al final cada quien se quedó con lo suyo en la mano.', 'fuerte'],
      ['Este chisme se cuenta bajito y bien pegadito.', 'Pegate más, maje, que falta lo mejor.', 'Ya despegate, maje, que ahí viene la gente.', 'hn']
    ]
  }
};
export const TIPOS_TONO = Object.keys(HILOS);
// Cuántas papeletas tiene cada registro. Sin red (o en Instagram y Facebook): 60 % negro o doble (antes, 33 %). TikTok casi no lleva
// coloquial; YouTube (México, mitad mujeres, mucho televisor) va sin groserías ni hilos «fuertes»
const PESOS = {
  equilibrado: { negro: 3, doble: 3, picante: 2, coloquial: 2 },
  tiktok: { negro: 3, doble: 3, picante: 3, coloquial: 1 },
  youtube: { negro: 3, doble: 3, picante: 0, coloquial: 4 }
};
const EMOJIS = {
  dato: ['🤯', '😳', '👀', '😱', '🔥', '🫢'], reto: ['🧠', '⏱️', '👀', '🫣'], eleccion: ['🤔', '😬', '👀', '🫠'],
  proceso: ['⚙️', '👀', '🫢', '🤯'], truco: ['🔮', '🪄', '👀', '😳'], historia: ['👀', '🫢', '🍿', '😳']
};
const EMOJIS_REGISTRO = { negro: ['💀', '⚰️', '🫠'], doble: ['😏', '🫣', '👀'] };
// La única petición del video (like + seguir), del mismo registro que el hilo. Mismas marcas que los hilos
export const PEDIR = {
  coloquial: [
    ['Si te gustó, deja tu like y síguenos, que mañana hay más.'], ['Deja tu like y síguenos. Es gratis y no engorda.'],
    ['Dale like y síguenos antes de que se te olvide.'], ['Deja tu like y síguenos, que esto no se alimenta solo.'],
    ['Dejá el like y seguinos, maje, no seás codo.', 'hn'], ['Dale like y seguinos, maje, que aquí el chisme es diario.', 'hn']
  ],
  picante: [
    ['Dale like y síguenos, carajo, que no cuesta nada.'], ['Un like y síguenos, no jodas, que es gratis.'],
    ['Deja el like y síguenos, carajo, que mañana se pone mejor.'], ['Dale like y seguinos, carajo, que no es fiado.', 'hn'], ['Un like y seguinos, no jodás, que ni saldo gasta.', 'hn']
  ],
  negro: [
    ['Dale like y síguenos: haz algo bonito antes de morirte.', 'fuerte'], ['Dale like y síguenos, que la vida es corta y el botón está cerca.'],
    ['Deja tu like y síguenos. No te lleva al cielo, pero ayuda.'], ['Deja el like y síguenos, así al menos alguien te extraña.'],
    ['Dale like y seguinos, maje, que en la caja no hay señal.', 'hn'], ['Dejá tu like y seguinos, maje, antes de que corten la luz.', 'hn']
  ],
  doble: [
    ['Dale like y síguenos. Suavecito, con un dedo basta.'], ['Deja tu like y síguenos, que una vez no es suficiente.'],
    ['Dale like y síguenos. Sin compromiso, nada serio.'], ['Dale like y síguenos, que a todos nos gusta que nos toquen… el botón.', 'fuerte'],
    ['Tocá el like y seguinos, maje, que no le digo a nadie.', 'hn'], ['Dale like y seguinos, maje, despacito y con cariño.', 'hn']
  ]
};
// Conectores: una muletilla corta que va pegada ANTES de un dato («Pero espera: …»). No son remates: para eso está momentosDe().medio
const MEDIO = [
  'Y ojo:', 'Agárrate:', 'Escucha esto:', 'Y no es broma:', 'Prepárate:', 'Pero espera:', 'Pon atención:', 'Y eso no es todo:', 'Fíjate en esto:'
];
const MEDIO_PICANTE = ['Y aquí viene lo cabrón:', 'Y todavía hay más, carajo:', 'Agárrate, carajo:'];
// El aviso de «subimos el nivel» de los retos (voz y descripción): una pareja por clave, para que no suene siempre igual
const NIVEL_RETO = [
  ['Dijeron que estaban muy fáciles… así que subimos el nivel.', 'Dijeron que estaban muy fáciles… subimos el nivel.'],
  ['Alguien dijo que esto era fácil. Qué ingenuo.', 'Alguien dijo que esto era fácil. Qué ingenuo.'],
  ['Esta vez, sin compasión.', 'Esta vez, sin compasión.'],
  ['Nivel difícil activado.', 'Nivel difícil activado.'],
  ['El modo fácil duró poco. Hoy, difícil.', 'El modo fácil duró poco: hoy, difícil.'],
  ['Si te sentías muy listo, esto es para ti.', 'Si te sentías muy listo, esto es para ti.'],
  ['Ya te confiaste. Ahora sí, nivel difícil.', 'Ya te confiaste. Ahora sí, nivel difícil.'],
  ['Los fáciles ya los sacaste. Vamos con los de verdad.', 'Los fáciles ya los sacaste: vamos con los de verdad.']
];
const hash = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);
const de = (lista, h) => lista[h % lista.length];
// Un número por clave y por asunto, bien mezclado: así el registro no decide de paso el hilo, el emoji ni la petición
function num(clave, asunto) {
  let h = hash(`${clave}|${asunto}`);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
// ¿Sale este hilo (o petición) en esa red? Los catrachos solo en TikTok; los «fuertes», en todas menos YouTube
const marca = (x) => (['hn', 'fuerte'].includes(x.at(-1)) ? x.at(-1) : '');
const vale = (x, red, suave) => (marca(x) === 'hn' ? red === 'tiktok' && !suave : marca(x) !== 'fuerte' || red !== 'youtube');
// Registro e hilo de una clave. En TikTok, la mitad de las veces se escoge entre los catrachos. Si «evitar» deja sin hilos al
// registro, prueba con otro permitido antes de repetir
function elegir(clave, { suave = false, tipo = 'dato', sin = [], evitar = [], red } = {}) {
  const banco = HILOS[tipo] || HILOS.dato, elige = (lista) => de(lista, num(clave, 'hilo'));
  let papeletas = suave ? [] : Object.entries(PESOS[red] || PESOS.equilibrado).flatMap(([r, n]) => (sin.includes(r) ? [] : Array(n).fill(r)));
  if (!papeletas.length) papeletas = ['coloquial'];
  const primero = de(papeletas, num(clave, 'registro')), todos = (r) => banco[r].filter((x) => vale(x, red, suave));
  for (const registro of new Set([primero, ...papeletas])) {
    const libres = todos(registro).filter((x) => !x.some((f) => evitar.includes(f))), catrachos = libres.filter((x) => marca(x) === 'hn');
    if (libres.length) return { registro, hilo: elige(catrachos.length && num(clave, 'hn') % 2 ? catrachos : libres) };
  }
  return { registro: primero, hilo: elige(todos(primero)) };
}

// Los tres momentos de tono de un video y su única petición (contrato común del plan 2026-12-22, lo usan retos, explicadores y 2D):
//   inicio (antes del contenido) · medio (remate completo a la mitad) · final (chiste o duda, sin pedir) · pedir (like + seguir, una vez)
// op: tipo: dato | reto | eleccion | proceso | truco | historia · red: tiktok | instagram | facebook | youtube (opcional)
//   suave: solo coloquial (actualidad, minihistorias) · sin: registros que NO van (p. ej. ['negro', 'doble'] en historia)
//   evitar: frases recientes (basta con una del hilo para saltarlo)
export function momentosDe(clave, op = {}) {
  const { registro, hilo } = elegir(clave, op), [inicio, medio, final] = hilo, { tipo, red, evitar = [], suave } = op;
  // La petición habla igual que el hilo: de vos si es catracho, de tú si no
  const peticiones = PEDIR[registro].filter((x) => vale(x, red, suave) && (marca(x) === 'hn') === (marca(hilo) === 'hn')), libres = peticiones.filter(([f]) => !evitar.includes(f));
  const emojis = EMOJIS_REGISTRO[registro] || EMOJIS[tipo] || EMOJIS.dato;
  return { inicio, medio, final, pedir: de(libres.length ? libres : peticiones, num(clave, 'pedir'))[0], emoji: de(emojis, num(clave, 'emoji')), registro };
}
// Las piezas sueltas, para quien arma el video a mano: «frase» es el inicio, «medio» un conector que va antes de un dato y
// «cierre» el final con la petición incluida (no sumar «pedir» si se usa). Mismo registro que momentosDe con la misma clave y op
export function tonoDe(clave, op = {}) {
  const m = momentosDe(clave, op), picante = m.registro === 'picante';
  return {
    nivel: m.registro === 'coloquial' ? 1 : 2,
    registro: m.registro,
    frase: m.inicio,
    medio: de(picante ? [...MEDIO, ...MEDIO_PICANTE, ...MEDIO_PICANTE] : MEDIO, num(clave, 'conector')),
    cierre: `${m.final} ${m.pedir}`,
    emoji: m.emoji
  };
}
// La voz del gancho (portada de los 3D, intro de los retos): «No manches. <gancho>» (en pantalla sigue el título, sin la frase)
export function vozConTono(texto, clave, op) {
  const f = tonoDe(clave, op).frase.replace(/…$/, '');
  return `${f}${/[?!.]$/.test(f) ? '' : '.'} ${texto}`;
}
// La descripción de una publicación: la frase va como primera línea (el resto igual)
export function textoConTono(texto, clave, op) {
  const t = tonoDe(clave, op);
  return `${t.frase} ${t.emoji}\n${texto}`;
}
// «Dijeron que estaban muy fáciles…» en una de varias formas (voz y texto de la descripción)
export function nivelReto(clave) {
  const [voz, texto] = de(NIVEL_RETO, hash(`${clave}|nivel`) >>> 2);
  return { voz, texto: `😏 ${texto}` };
}
// El tono de un guion 3D o explicador: los temas delicados (historia, Honduras, noticias, minihistorias) van sin humor negro ni
// doble sentido; noticias, minihistorias y los ids de abajo (hay muertos o desastres reales cerca), solo coloquial
const DELICADOS = new Set(['explica-mundo-svalbard-cementerio', 'explica-como-se-forma-huracan', 'explica-ciudades-sin-humanos', 'explica-si-se-derrite-el-hielo',
  // Hablan de niños, bebés o crías: ni doble sentido ni humor negro
  'explica-pez-payaso-cambia', 'explica-bebes-por-segundo', 'explica-chicle-tragado', 'explica-bostezo-contagioso', 'explica-mundo-corea-edad']);
export function opTono(g) {
  const delicado = ['historia', 'honduras', 'noticia', 'minihistoria'].includes(g.categoria);
  const tipo = { comofunciona: 'proceso', minihistoria: 'historia' }[g.categoria] || 'dato';
  return { suave: g.categoria === 'noticia' || g.categoria === 'minihistoria' || DELICADOS.has(g.id), tipo, sin: delicado ? ['negro', 'doble'] : [] };
}
// Un guion 3D completo con su tono: gancho, conector y remate a la mitad, una sola petición y el cierre con su chiste.
// El remate de la mitad es el escrito para ese dato (picardia.mjs), que pega video3d-preparar.mjs; si no tiene, va el del hilo
export function guionConTono(g, { red } = {}) {
  const op = { ...opTono(g), red }, t = tonoDe(g.id, op), m = momentosDe(g.id, op), escenas = g.escenas.map((e) => ({ ...e }));
  const pegar = (e, frase) => { e.texto = `${e.texto} ${frase}`; if (e.voz) e.voz = `${e.voz} ${frase}`; };
  for (const e of escenas) if (e.tipo === 'portada') e.voz = vozConTono(e.voz || e.texto, g.id, op);
  const contenido = escenas.filter((e) => e.tipo !== 'portada' && e.tipo !== 'cierre' && e.texto), n = contenido.length;
  if (n >= 2 && g.categoria !== 'minihistoria') { // en una historia la muletilla a media escena corta el relato
    const e = contenido[Math.floor(n / 2)];
    // Sin el conector del principio («Y …», «Además, …»): la muletilla ya hace de puente
    const base = e.texto.replace(/^(Y además,|Además,|Pero|Y|E)\s+/, ''), sin = base.charAt(0).toLowerCase() + base.slice(1);
    // Siglas o nombres propios conocidos se quedan con su mayúscula
    e.texto = `${t.medio} ${/^[A-ZÁÉÍÓÚ]{2}|^\d|^(Honduras|Brasil|México|Italia|China|Estados|Europa|África|América|Asia|La Luna|El Sol|Tierra)/.test(base) ? base : sin}`;
    if (e.voz) e.voz = `${t.medio} ${e.voz}`;
  }
  // Mismo lugar en que video3d-preparar.mjs pone la picardía: la tercera escena de contenido desde el final (con menos de 4 no la pone)
  if (n >= 2 && !(n >= 4 && (g.picardia ?? PICARDIA[g.id]))) pegar(contenido[n >= 4 ? n - 3 : Math.floor(n / 2)], m.medio);
  // La petición, una sola vez (voz + subtítulo + botón en pantalla): después de dar valor y lejos del gancho; si el video es muy corto, al cierre
  const alMedio = n >= 4;
  if (alMedio) { const e = contenido[Math.floor(n * 0.7)]; pegar(e, m.pedir); e.pedir = true; e.voz ||= e.texto; }
  const cierre = alMedio ? m.final : `${m.final} ${m.pedir}`;
  for (const e of escenas) if (e.tipo === 'cierre') { e.voz = cierre; if (!e.texto) e.texto = cierre; }
  return { ...g, escenas };
}
