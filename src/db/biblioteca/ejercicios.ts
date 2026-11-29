import type { Ejercicio } from '../tipos'

/** Ejercicio tal como se define en la biblioteca inicial. */
export type EjercicioBiblioteca = Pick<
  Ejercicio,
  | 'nombre'
  | 'grupoPrincipal'
  | 'musculosSecundarios'
  | 'equipamiento'
  | 'tipo'
  | 'registro'
  | 'descripcion'
  | 'consejos'
> & {
  /** Identificador estable: nunca cambiarlo una vez publicado. */
  clave: string
}

/**
 * Versión de la biblioteca. Subirla cada vez que se agregan, modifican o
 * retiran ejercicios: la app sincroniza los cambios al abrirse sin tocar
 * los ejercicios propios.
 */
export const VERSION_BIBLIOTECA = 1

export const BIBLIOTECA: EjercicioBiblioteca[] = [
  /* ── Glúteos ─────────────────────────────────────────────────────────── */
  {
    clave: 'hip-thrust-barra',
    nombre: 'Hip thrust con barra',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'cuadriceps', 'core'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con la parte alta de la espalda apoyada en un banco y la barra sobre la cadera, empujá con los talones hasta extender la cadera por completo y bajá con control.',
    consejos: [
      'Usá una almohadilla para la barra.',
      'Mentón levemente hacia el pecho y costillas abajo: la extensión viene de la cadera, no de la zona lumbar.',
      'Arriba, las tibias quedan verticales; apretá los glúteos un segundo.',
    ],
  },
  {
    clave: 'hip-thrust-maquina',
    nombre: 'Hip thrust en máquina',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'cuadriceps'],
    equipamiento: 'maquina',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Sentada en la máquina con la espalda apoyada y el rodillo sobre la cadera, empujá la plataforma con los talones hasta extender la cadera.',
    consejos: [
      'Ajustá el respaldo para que el borde quede debajo de los omóplatos.',
      'Evitá arquear la espalda al final del recorrido.',
    ],
  },
  {
    clave: 'hip-thrust-unilateral',
    nombre: 'Hip thrust a una pierna',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['gluteo-medio', 'isquiotibiales', 'core'],
    equipamiento: 'peso-corporal',
    tipo: 'compuesto',
    registro: 'reps',
    descripcion:
      'Con la espalda alta en un banco, apoyá un solo pie y llevá la otra rodilla al pecho. Elevá la cadera empujando con el talón de apoyo.',
    consejos: [
      'Mantené la pelvis nivelada: que no se caiga hacia el lado libre.',
      'Para progresar, sumá una mancuerna sobre la cadera.',
    ],
  },
  {
    clave: 'puente-gluteos',
    nombre: 'Puente de glúteos',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'core'],
    equipamiento: 'peso-corporal',
    tipo: 'compuesto',
    registro: 'reps',
    descripcion:
      'Acostada boca arriba con rodillas flexionadas y pies apoyados, elevá la cadera hasta alinear rodillas, cadera y hombros. Bajá lento.',
    consejos: [
      'Empujá con los talones; podés levantar la punta de los pies para sentir más el glúteo.',
      'Ideal como activación antes de entrenar piernas.',
    ],
  },
  {
    clave: 'puente-gluteos-barra',
    nombre: 'Puente de glúteos con barra',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'core'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Desde el suelo, con la barra sobre la cadera, elevá la pelvis hasta extender la cadera y bajá hasta rozar el suelo con los glúteos.',
    consejos: [
      'Recorrido más corto que el hip thrust: permite cargar más peso.',
      'Mantené la tensión abajo sin apoyar del todo.',
    ],
  },
  {
    clave: 'patada-gluteo-polea',
    nombre: 'Patada de glúteo en polea',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'core'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Con la tobillera en la polea baja e inclinada hacia adelante, llevá la pierna hacia atrás extendiendo la cadera y volvé sin perder la tensión.',
    consejos: [
      'El movimiento sale de la cadera: no arquees la zona lumbar para llegar más lejos.',
      'Sostené la máquina para estabilizar el tronco.',
    ],
  },
  {
    clave: 'patada-gluteo-cuadrupedia',
    nombre: 'Patada de glúteo en cuadrupedia',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'core'],
    equipamiento: 'peso-corporal',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'En cuatro apoyos, con la rodilla flexionada a 90°, elevá una pierna llevando la planta del pie hacia el techo y bajá con control.',
    consejos: [
      'Abdomen firme y espalda neutra en todo momento.',
      'Podés sumar una banda o una tobillera con peso.',
    ],
  },
  {
    clave: 'patada-gluteo-maquina',
    nombre: 'Patada de glúteo en máquina',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales'],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Con el pecho apoyado en la máquina y el pie en la plataforma, empujá hacia atrás y arriba hasta extender la cadera.',
    consejos: ['Pausá un segundo arriba.', 'Evitá girar la cadera hacia afuera.'],
  },
  {
    clave: 'peso-muerto-rumano-barra',
    nombre: 'Peso muerto rumano con barra',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'lumbares', 'antebrazos'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'De pie con la barra en las manos, rodillas apenas flexionadas, llevá la cadera hacia atrás bajando la barra pegada a las piernas hasta media tibia y volvé empujando la cadera hacia adelante.',
    consejos: [
      'La espalda se mantiene neutra: bajá solo hasta donde no se redondee.',
      'Pensá en "cadera atrás", no en "bajar el pecho".',
      'La barra roza muslos y rodillas en todo el recorrido.',
    ],
  },
  {
    clave: 'peso-muerto-rumano-mancuernas',
    nombre: 'Peso muerto rumano con mancuernas',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'lumbares', 'antebrazos'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con una mancuerna en cada mano frente a los muslos, flexioná la cadera llevándola hacia atrás y bajá las mancuernas cerca de las piernas. Subí apretando los glúteos.',
    consejos: [
      'Rodillas suaves pero fijas durante todo el movimiento.',
      'Buena opción para aprender la bisagra de cadera.',
    ],
  },
  {
    clave: 'peso-muerto-rumano-unilateral',
    nombre: 'Peso muerto rumano a una pierna',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'gluteo-medio', 'core'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Apoyada en una pierna, inclinate hacia adelante llevando la otra pierna hacia atrás hasta que el tronco quede casi paralelo al suelo, y volvé.',
    consejos: [
      'La cadera queda cuadrada al suelo: no la abras hacia el costado.',
      'Mirá un punto fijo para mejorar el equilibrio.',
    ],
  },
  {
    clave: 'sentadilla-bulgara',
    nombre: 'Sentadilla búlgara',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['cuadriceps', 'aductores', 'gluteo-medio'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con el empeine de la pierna trasera apoyado en un banco, bajá flexionando la rodilla delantera hasta que el muslo quede casi paralelo al suelo y subí.',
    consejos: [
      'Inclinar levemente el tronco hacia adelante pone más énfasis en el glúteo.',
      'Un paso más largo trabaja más glúteo; más corto, más cuádriceps.',
    ],
  },
  {
    clave: 'step-up-cajon',
    nombre: 'Subida al cajón',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['cuadriceps', 'gluteo-medio'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con un pie sobre un cajón o banco, subí empujando con esa pierna hasta quedar de pie arriba y bajá lento con la misma pierna.',
    consejos: [
      'Evitá impulsarte con la pierna de abajo.',
      'La rodilla acompaña la dirección de la punta del pie.',
    ],
  },
  {
    clave: 'pull-through-polea',
    nombre: 'Pull through en polea',
    grupoPrincipal: 'gluteos',
    musculosSecundarios: ['isquiotibiales', 'lumbares'],
    equipamiento: 'polea',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'De espaldas a la polea baja con la cuerda entre las piernas, llevá la cadera hacia atrás y extendela con fuerza hasta quedar erguida.',
    consejos: [
      'Los brazos solo sostienen la cuerda: el trabajo es de la cadera.',
      'Alejate lo suficiente de la polea para mantener tensión.',
    ],
  },

  /* ── Cuádriceps ──────────────────────────────────────────────────────── */
  {
    clave: 'sentadilla-barra',
    nombre: 'Sentadilla con barra',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: ['gluteo-mayor', 'aductores', 'core', 'lumbares'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con la barra sobre la parte alta de la espalda, bajá flexionando cadera y rodillas a la vez hasta al menos la paralela y subí empujando el suelo.',
    consejos: [
      'Respirá hondo y apretá el abdomen antes de bajar.',
      'Rodillas en la dirección de las puntas de los pies.',
      'Talones siempre apoyados.',
    ],
  },
  {
    clave: 'sentadilla-goblet',
    nombre: 'Sentadilla goblet',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: ['gluteo-mayor', 'aductores', 'core'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Sosteniendo una mancuerna o kettlebell contra el pecho, bajá en sentadilla manteniendo el torso erguido y subí.',
    consejos: [
      'Los codos pueden bajar por dentro de las rodillas.',
      'Excelente para aprender la técnica de sentadilla.',
    ],
  },
  {
    clave: 'sentadilla-frontal',
    nombre: 'Sentadilla frontal',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: ['gluteo-mayor', 'core'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con la barra apoyada sobre los hombros por delante del cuello, bajá en sentadilla con el torso vertical y subí.',
    consejos: ['Codos altos para que la barra no se deslice.', 'Exige buena movilidad de tobillo.'],
  },
  {
    clave: 'sentadilla-hack',
    nombre: 'Sentadilla hack',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: ['gluteo-mayor', 'aductores'],
    equipamiento: 'maquina',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con la espalda apoyada en el respaldo de la máquina hack, bajá flexionando las rodillas y subí empujando la plataforma.',
    consejos: [
      'Pies más bajos en la plataforma: más cuádriceps.',
      'No bloquees las rodillas arriba.',
    ],
  },
  {
    clave: 'prensa-piernas',
    nombre: 'Prensa de piernas',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: ['gluteo-mayor', 'aductores'],
    equipamiento: 'maquina',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Sentada en la prensa con los pies en la plataforma, bajá flexionando las rodillas hacia el pecho y empujá hasta casi extender.',
    consejos: [
      'La zona lumbar no se despega del respaldo.',
      'Pies altos y abiertos ponen más énfasis en glúteos.',
    ],
  },
  {
    clave: 'extension-cuadriceps',
    nombre: 'Extensión de cuádriceps',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: [],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Sentada en la máquina con el rodillo sobre los tobillos, extendé las rodillas por completo y bajá con control.',
    consejos: ['Alineá la rodilla con el eje de la máquina.', 'Pausá un segundo arriba.'],
  },
  {
    clave: 'zancada-caminando',
    nombre: 'Zancadas caminando',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: ['gluteo-mayor', 'gluteo-medio', 'aductores'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con una mancuerna en cada mano, da un paso largo hacia adelante bajando la rodilla trasera cerca del suelo y avanzá con la otra pierna.',
    consejos: ['Torso erguido y abdomen firme.', 'Contá las repeticiones por pierna.'],
  },
  {
    clave: 'zancada-atras',
    nombre: 'Zancada hacia atrás',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: ['gluteo-mayor', 'gluteo-medio'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'De pie, da un paso hacia atrás y bajá hasta que ambas rodillas formen 90°. Volvé empujando con la pierna delantera.',
    consejos: [
      'Más amable con las rodillas que la zancada hacia adelante.',
      'El peso queda en el talón de la pierna delantera.',
    ],
  },
  {
    clave: 'sentadilla-multipower',
    nombre: 'Sentadilla en multipower',
    grupoPrincipal: 'cuadriceps',
    musculosSecundarios: ['gluteo-mayor', 'aductores'],
    equipamiento: 'multipower',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con la barra guiada sobre la espalda, bajá en sentadilla y subí. Ubicar los pies apenas adelantados ayuda a mantener el torso erguido.',
    consejos: [
      'Asegurá los topes de seguridad antes de empezar.',
      'Buena opción para entrenar con cargas altas sin compañero.',
    ],
  },

  /* ── Isquiotibiales ──────────────────────────────────────────────────── */
  {
    clave: 'curl-femoral-tumbado',
    nombre: 'Curl femoral tumbado',
    grupoPrincipal: 'isquiotibiales',
    musculosSecundarios: ['gemelos'],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Boca abajo en la máquina con el rodillo sobre los tobillos, flexioná las rodillas llevando los talones hacia los glúteos y bajá lento.',
    consejos: ['Cadera pegada al banco.', 'Bajada en tres segundos para más estímulo.'],
  },
  {
    clave: 'curl-femoral-sentado',
    nombre: 'Curl femoral sentado',
    grupoPrincipal: 'isquiotibiales',
    musculosSecundarios: ['gemelos'],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Sentada con el rodillo sobre los tobillos y el muslo sujeto, flexioná las rodillas hacia abajo y volvé con control.',
    consejos: [
      'Inclinar el torso hacia adelante estira más los isquiotibiales.',
      'Ajustá bien el rodillo superior sobre los muslos.',
    ],
  },
  {
    clave: 'peso-muerto-piernas-rigidas',
    nombre: 'Peso muerto con piernas rígidas',
    grupoPrincipal: 'isquiotibiales',
    musculosSecundarios: ['gluteo-mayor', 'lumbares'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con las rodillas casi extendidas, flexioná la cadera bajando la barra hasta sentir un estiramiento fuerte detrás de los muslos y volvé.',
    consejos: [
      'Menos flexión de rodilla que el rumano: más estiramiento de isquios.',
      'Usá cargas moderadas y espalda siempre neutra.',
    ],
  },
  {
    clave: 'buenos-dias',
    nombre: 'Buenos días con barra',
    grupoPrincipal: 'isquiotibiales',
    musculosSecundarios: ['gluteo-mayor', 'lumbares'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con la barra sobre la espalda y rodillas apenas flexionadas, inclinate hacia adelante llevando la cadera atrás hasta casi paralelo y volvé.',
    consejos: ['Empezá con poco peso hasta dominar la técnica.', 'Pecho abierto y espalda neutra.'],
  },
  {
    clave: 'curl-nordico',
    nombre: 'Curl nórdico',
    grupoPrincipal: 'isquiotibiales',
    musculosSecundarios: ['gluteo-mayor'],
    equipamiento: 'peso-corporal',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'De rodillas con los tobillos sujetos, dejate caer hacia adelante lo más lento posible manteniendo cadera extendida y frená con las manos.',
    consejos: [
      'Es muy exigente: empezá solo con la fase de bajada.',
      'Usá una colchoneta para las rodillas.',
    ],
  },
  {
    clave: 'curl-femoral-fitball',
    nombre: 'Curl femoral con fitball',
    grupoPrincipal: 'isquiotibiales',
    musculosSecundarios: ['gluteo-mayor', 'core'],
    equipamiento: 'peso-corporal',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Boca arriba con los talones sobre una pelota, elevá la cadera y llevá la pelota hacia los glúteos flexionando las rodillas.',
    consejos: ['Mantené la cadera arriba durante toda la serie.', 'También sirve con deslizadores.'],
  },
  {
    clave: 'peso-muerto-convencional',
    nombre: 'Peso muerto convencional',
    grupoPrincipal: 'isquiotibiales',
    musculosSecundarios: ['gluteo-mayor', 'lumbares', 'trapecio', 'antebrazos', 'cuadriceps'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con la barra sobre el medio del pie, agarrala, tensá la espalda y levantala empujando el suelo hasta quedar erguida. Bajá por el mismo camino.',
    consejos: [
      'La barra viaja pegada a las piernas.',
      'Hombros apenas por delante de la barra al inicio.',
      'No hiperextiendas la espalda arriba.',
    ],
  },

  /* ── Aductores ───────────────────────────────────────────────────────── */
  {
    clave: 'aduccion-maquina',
    nombre: 'Aducción en máquina',
    grupoPrincipal: 'aductores',
    musculosSecundarios: [],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Sentada en la máquina con las almohadillas por dentro de las rodillas, juntá las piernas y volvé lento a la apertura.',
    consejos: ['Elegí una apertura inicial cómoda.', 'Evitá que el peso golpee al volver.'],
  },
  {
    clave: 'sentadilla-sumo',
    nombre: 'Sentadilla sumo',
    grupoPrincipal: 'aductores',
    musculosSecundarios: ['gluteo-mayor', 'cuadriceps'],
    equipamiento: 'kettlebell',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con los pies bien separados y las puntas hacia afuera, sostené una kettlebell entre las piernas y bajá en sentadilla con el torso erguido.',
    consejos: ['Rodillas empujando hacia afuera.', 'Podés subirte a dos cajones para bajar más.'],
  },
  {
    clave: 'plancha-copenhague',
    nombre: 'Plancha Copenhague',
    grupoPrincipal: 'aductores',
    musculosSecundarios: ['oblicuos', 'core'],
    equipamiento: 'peso-corporal',
    tipo: 'isometrico',
    registro: 'tiempo',
    descripcion:
      'En plancha lateral con la pierna de arriba apoyada en un banco por el interior de la rodilla o el tobillo, elevá la cadera y sostené.',
    consejos: [
      'Versión más fácil: apoyá la rodilla en lugar del tobillo.',
      'Cuerpo alineado de cabeza a pies.',
    ],
  },
  {
    clave: 'aduccion-polea',
    nombre: 'Aducción en polea',
    grupoPrincipal: 'aductores',
    musculosSecundarios: ['core'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De costado a la polea baja con la tobillera en la pierna más cercana, llevá esa pierna hacia y por delante de la otra.',
    consejos: ['Sostenete de la máquina para no balancearte.', 'Movimiento lento y controlado.'],
  },

  /* ── Abductores ──────────────────────────────────────────────────────── */
  {
    clave: 'abduccion-maquina',
    nombre: 'Abducción de cadera en máquina',
    grupoPrincipal: 'abductores',
    musculosSecundarios: ['gluteo-medio', 'gluteo-mayor'],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Sentada con las almohadillas por fuera de las rodillas, separá las piernas al máximo y volvé con control.',
    consejos: [
      'Inclinar el torso hacia adelante involucra más el glúteo mayor.',
      'Pausá un segundo en la máxima apertura.',
    ],
  },
  {
    clave: 'abduccion-banda-sentada',
    nombre: 'Abducción con banda sentada',
    grupoPrincipal: 'abductores',
    musculosSecundarios: ['gluteo-medio'],
    equipamiento: 'banda',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Sentada en el borde de un banco con una banda sobre las rodillas, separá las rodillas contra la resistencia y volvé lento.',
    consejos: ['Ideal como activación o finalizador.', 'Mantené los pies apoyados.'],
  },
  {
    clave: 'abduccion-polea',
    nombre: 'Abducción de pie en polea',
    grupoPrincipal: 'abductores',
    musculosSecundarios: ['gluteo-medio'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De costado a la polea baja con la tobillera en la pierna más alejada, llevá la pierna hacia afuera sin inclinar el tronco.',
    consejos: ['El pie apunta hacia adelante, no hacia arriba.', 'Recorrido corto y controlado.'],
  },
  {
    clave: 'almeja-banda',
    nombre: 'Almeja con banda',
    grupoPrincipal: 'abductores',
    musculosSecundarios: ['gluteo-medio'],
    equipamiento: 'banda',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Acostada de lado con rodillas flexionadas y una banda sobre ellas, abrí la rodilla de arriba manteniendo los pies juntos.',
    consejos: ['La cadera no rota hacia atrás.', 'Muy útil para estabilidad de rodilla y cadera.'],
  },
  {
    clave: 'caminata-lateral-banda',
    nombre: 'Caminata lateral con banda',
    grupoPrincipal: 'abductores',
    musculosSecundarios: ['gluteo-medio', 'cuadriceps'],
    equipamiento: 'banda',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Con una banda sobre las rodillas o los tobillos y en semisentadilla, da pasos laterales manteniendo la tensión de la banda.',
    consejos: ['No juntes los pies del todo entre pasos.', 'Contá los pasos por lado.'],
  },

  /* ── Gemelos ─────────────────────────────────────────────────────────── */
  {
    clave: 'elevacion-talones-pie',
    nombre: 'Elevación de talones de pie',
    grupoPrincipal: 'gemelos',
    musculosSecundarios: [],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Con la punta de los pies sobre un escalón, bajá los talones hasta estirar y subí lo más alto posible.',
    consejos: ['Pausá arriba y abajo para evitar el rebote.', 'Rodillas extendidas pero no bloqueadas.'],
  },
  {
    clave: 'elevacion-talones-sentada',
    nombre: 'Elevación de talones sentada',
    grupoPrincipal: 'gemelos',
    musculosSecundarios: [],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Sentada con el peso sobre los muslos y las puntas en la plataforma, elevá los talones y bajá hasta estirar.',
    consejos: ['Con la rodilla flexionada trabaja más el sóleo.', 'Recorrido completo y lento.'],
  },
  {
    clave: 'elevacion-talones-prensa',
    nombre: 'Elevación de talones en prensa',
    grupoPrincipal: 'gemelos',
    musculosSecundarios: [],
    equipamiento: 'maquina',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'En la prensa, con solo la punta de los pies en el borde de la plataforma y piernas extendidas, empujá con los tobillos.',
    consejos: ['Mantené las rodillas fijas.', 'No sueltes los seguros de la prensa.'],
  },

  /* ── Espalda ─────────────────────────────────────────────────────────── */
  {
    clave: 'jalon-pecho',
    nombre: 'Jalón al pecho',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['dorsal', 'biceps', 'romboides', 'deltoides-posterior'],
    equipamiento: 'polea',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Sentada con los muslos sujetos, tirá de la barra hacia la parte alta del pecho llevando los codos hacia abajo y volvé con control.',
    consejos: ['Pecho alto, sin balancear el tronco.', 'Pensá en llevar los codos a los bolsillos.'],
  },
  {
    clave: 'dominadas-asistidas',
    nombre: 'Dominadas asistidas',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['dorsal', 'biceps', 'antebrazos'],
    equipamiento: 'maquina',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'En la máquina de asistencia, colgada de la barra, subí hasta pasar el mentón por encima y bajá hasta extender los brazos.',
    consejos: [
      'El peso indicado es la asistencia: cuanto menos, más difícil.',
      'También podés usar una banda elástica.',
    ],
  },
  {
    clave: 'remo-barra',
    nombre: 'Remo con barra',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['dorsal', 'romboides', 'trapecio', 'biceps', 'lumbares'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Inclinada hacia adelante con la espalda neutra, tirá de la barra hacia el abdomen juntando los omóplatos y bajá con control.',
    consejos: ['Torso entre 30° y 45° respecto del suelo.', 'No uses impulso de la cadera.'],
  },
  {
    clave: 'remo-mancuerna',
    nombre: 'Remo con mancuerna a una mano',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['dorsal', 'romboides', 'biceps'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con una mano y una rodilla apoyadas en el banco, tirá de la mancuerna hacia la cadera y bajala estirando el brazo.',
    consejos: ['El codo va pegado al cuerpo.', 'Evitá girar el tronco al subir.'],
  },
  {
    clave: 'remo-sentado-polea',
    nombre: 'Remo sentado en polea',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['romboides', 'dorsal', 'biceps', 'deltoides-posterior'],
    equipamiento: 'polea',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Sentada con los pies apoyados y la espalda erguida, tirá del agarre hacia el abdomen juntando los omóplatos y volvé.',
    consejos: ['No te inclines hacia atrás para tirar.', 'Hombros lejos de las orejas.'],
  },
  {
    clave: 'remo-maquina',
    nombre: 'Remo en máquina',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['romboides', 'trapecio', 'biceps'],
    equipamiento: 'maquina',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Con el pecho apoyado en el soporte, tirá de las asas hacia atrás llevando los codos detrás del cuerpo.',
    consejos: ['Ajustá el asiento para que las asas queden a la altura del pecho.'],
  },
  {
    clave: 'pullover-polea',
    nombre: 'Pullover en polea alta',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['dorsal', 'triceps', 'core'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De pie frente a la polea alta, con brazos casi extendidos, llevá la barra o la cuerda hacia los muslos en un arco y volvé.',
    consejos: ['Codos levemente flexionados y fijos.', 'Sentí el trabajo en los dorsales.'],
  },
  {
    clave: 'hiperextensiones',
    nombre: 'Hiperextensiones',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['lumbares', 'gluteo-mayor', 'isquiotibiales'],
    equipamiento: 'peso-corporal',
    tipo: 'compuesto',
    registro: 'reps',
    descripcion:
      'En el banco de hiperextensiones con la cadera apoyada, bajá el tronco y subí hasta alinearlo con las piernas.',
    consejos: [
      'Redondear la espalda alta y apretar glúteos lo convierte en ejercicio de glúteo.',
      'No subas más allá de la línea recta.',
    ],
  },
  {
    clave: 'face-pull',
    nombre: 'Face pull',
    grupoPrincipal: 'espalda',
    musculosSecundarios: ['deltoides-posterior', 'trapecio', 'romboides'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Con la cuerda en la polea a la altura de la cara, tirá hacia el rostro separando las manos y llevando los codos altos.',
    consejos: ['Excelente para la postura y la salud del hombro.', 'Peso moderado, ejecución lenta.'],
  },

  /* ── Pecho ───────────────────────────────────────────────────────────── */
  {
    clave: 'press-banca',
    nombre: 'Press de banca',
    grupoPrincipal: 'pecho',
    musculosSecundarios: ['triceps', 'deltoides-anterior'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Acostada en el banco con los omóplatos juntos, bajá la barra hasta la parte baja del pecho y empujala hasta extender los brazos.',
    consejos: [
      'Pies firmes en el suelo y glúteos apoyados.',
      'Codos a unos 45° del cuerpo.',
      'Usá topes de seguridad o alguien que te asista.',
    ],
  },
  {
    clave: 'press-mancuernas',
    nombre: 'Press con mancuernas',
    grupoPrincipal: 'pecho',
    musculosSecundarios: ['triceps', 'deltoides-anterior'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Acostada en el banco con una mancuerna en cada mano, bajalas a los costados del pecho y empujá hacia arriba.',
    consejos: ['Mayor recorrido que con barra.', 'Bajá con control, sin rebotar.'],
  },
  {
    clave: 'press-inclinado-mancuernas',
    nombre: 'Press inclinado con mancuernas',
    grupoPrincipal: 'pecho',
    musculosSecundarios: ['deltoides-anterior', 'triceps'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'En un banco inclinado a 30°, bajá las mancuernas hacia la parte alta del pecho y empujá hasta arriba.',
    consejos: ['Una inclinación mayor trabaja más el hombro.', 'Omóplatos juntos y hacia abajo.'],
  },
  {
    clave: 'aperturas-mancuernas',
    nombre: 'Aperturas con mancuernas',
    grupoPrincipal: 'pecho',
    musculosSecundarios: ['deltoides-anterior'],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Acostada con los brazos extendidos sobre el pecho y codos apenas flexionados, abrí los brazos en arco hasta sentir el estiramiento y cerrá.',
    consejos: ['Los codos no cambian su ángulo.', 'Usá menos peso que en el press.'],
  },
  {
    clave: 'cruce-poleas',
    nombre: 'Cruce de poleas',
    grupoPrincipal: 'pecho',
    musculosSecundarios: ['deltoides-anterior'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De pie entre dos poleas altas, con un paso adelante, llevá las manos hacia el frente y abajo hasta juntarlas y volvé.',
    consejos: ['Pecho abierto y leve inclinación hacia adelante.', 'Apretá un segundo al juntar las manos.'],
  },
  {
    clave: 'flexiones',
    nombre: 'Flexiones de brazos',
    grupoPrincipal: 'pecho',
    musculosSecundarios: ['triceps', 'deltoides-anterior', 'core'],
    equipamiento: 'peso-corporal',
    tipo: 'compuesto',
    registro: 'reps',
    descripcion:
      'En plancha con las manos algo más abiertas que los hombros, bajá el pecho hacia el suelo y empujá hasta extender los brazos.',
    consejos: [
      'Cuerpo en línea recta: la cadera no se hunde.',
      'Versión más fácil: apoyá las rodillas o las manos en un banco.',
    ],
  },
  {
    clave: 'press-pecho-maquina',
    nombre: 'Press de pecho en máquina',
    grupoPrincipal: 'pecho',
    musculosSecundarios: ['triceps', 'deltoides-anterior'],
    equipamiento: 'maquina',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Sentada con la espalda apoyada, empujá las asas hacia adelante hasta casi extender los brazos y volvé con control.',
    consejos: ['Asas a la altura del medio del pecho.', 'Buena opción para entrenar sin ayudante.'],
  },

  /* ── Hombros ─────────────────────────────────────────────────────────── */
  {
    clave: 'press-militar-mancuernas',
    nombre: 'Press de hombros con mancuernas',
    grupoPrincipal: 'hombros',
    musculosSecundarios: ['deltoides-anterior', 'deltoides-lateral', 'triceps'],
    equipamiento: 'mancuernas',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Sentada con respaldo, con las mancuernas a la altura de los hombros, empujalas hacia arriba hasta extender los brazos y bajá.',
    consejos: ['No arquees la zona lumbar.', 'Las mancuernas bajan hasta la altura de las orejas.'],
  },
  {
    clave: 'press-militar-barra',
    nombre: 'Press militar con barra',
    grupoPrincipal: 'hombros',
    musculosSecundarios: ['deltoides-anterior', 'triceps', 'core'],
    equipamiento: 'barra',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'De pie con la barra sobre la clavícula, empujala por encima de la cabeza hasta extender los brazos y volvé.',
    consejos: ['Apretá glúteos y abdomen para no arquear la espalda.', 'Llevá la cabeza atrás al pasar la barra.'],
  },
  {
    clave: 'elevaciones-laterales',
    nombre: 'Elevaciones laterales',
    grupoPrincipal: 'hombros',
    musculosSecundarios: ['deltoides-lateral', 'trapecio'],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De pie con una mancuerna en cada mano, elevá los brazos hacia los costados hasta la altura de los hombros y bajá lento.',
    consejos: ['Codos levemente flexionados y guiando el movimiento.', 'Evitá el impulso: mejor menos peso.'],
  },
  {
    clave: 'elevaciones-laterales-polea',
    nombre: 'Elevación lateral en polea',
    grupoPrincipal: 'hombros',
    musculosSecundarios: ['deltoides-lateral'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De costado a la polea baja, tomá el agarre con la mano más alejada y elevá el brazo hacia el costado hasta la altura del hombro.',
    consejos: ['Mantiene la tensión en todo el recorrido.', 'Tronco quieto.'],
  },
  {
    clave: 'elevaciones-frontales',
    nombre: 'Elevaciones frontales',
    grupoPrincipal: 'hombros',
    musculosSecundarios: ['deltoides-anterior', 'pecho'],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De pie, elevá las mancuernas por delante del cuerpo con brazos casi extendidos hasta la altura de los ojos y bajá.',
    consejos: ['Podés alternar brazos.', 'No balancees el tronco.'],
  },
  {
    clave: 'pajaros',
    nombre: 'Pájaros con mancuernas',
    grupoPrincipal: 'hombros',
    musculosSecundarios: ['deltoides-posterior', 'romboides', 'trapecio'],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Inclinada hacia adelante con la espalda neutra, abrí los brazos hacia los costados llevando las mancuernas a la altura de los hombros.',
    consejos: ['Pensá en empujar las mancuernas hacia afuera, no hacia arriba.', 'Peso liviano.'],
  },
  {
    clave: 'press-hombros-maquina',
    nombre: 'Press de hombros en máquina',
    grupoPrincipal: 'hombros',
    musculosSecundarios: ['deltoides-anterior', 'triceps'],
    equipamiento: 'maquina',
    tipo: 'compuesto',
    registro: 'peso-reps',
    descripcion:
      'Sentada en la máquina con las asas a la altura de los hombros, empujá hacia arriba y volvé con control.',
    consejos: ['Espalda bien apoyada.', 'Ajustá el asiento para que las asas queden a la altura del mentón.'],
  },

  /* ── Bíceps ──────────────────────────────────────────────────────────── */
  {
    clave: 'curl-biceps-mancuernas',
    nombre: 'Curl de bíceps con mancuernas',
    grupoPrincipal: 'biceps',
    musculosSecundarios: ['antebrazos'],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De pie con los brazos extendidos y las palmas hacia adelante, flexioná los codos llevando las mancuernas hacia los hombros y bajá lento.',
    consejos: ['Codos pegados al cuerpo.', 'Sin balanceo del tronco.'],
  },
  {
    clave: 'curl-biceps-barra',
    nombre: 'Curl de bíceps con barra',
    grupoPrincipal: 'biceps',
    musculosSecundarios: ['antebrazos'],
    equipamiento: 'barra',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De pie con la barra agarrada a la altura de los hombros, flexioná los codos hasta llevarla al pecho y bajá con control.',
    consejos: ['Una barra Z es más cómoda para las muñecas.', 'Extendé por completo al bajar.'],
  },
  {
    clave: 'curl-martillo',
    nombre: 'Curl martillo',
    grupoPrincipal: 'biceps',
    musculosSecundarios: ['antebrazos'],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Con las palmas enfrentadas, flexioná los codos subiendo las mancuernas sin girar las muñecas.',
    consejos: ['Trabaja también el braquial y el antebrazo.', 'Podés alternar brazos.'],
  },
  {
    clave: 'curl-polea',
    nombre: 'Curl de bíceps en polea',
    grupoPrincipal: 'biceps',
    musculosSecundarios: ['antebrazos'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Frente a la polea baja con una barra o cuerda, flexioná los codos llevando el agarre hacia el pecho y bajá con control.',
    consejos: ['La polea mantiene la tensión abajo.', 'Codos quietos.'],
  },
  {
    clave: 'curl-concentrado',
    nombre: 'Curl concentrado',
    grupoPrincipal: 'biceps',
    musculosSecundarios: [],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Sentada con el codo apoyado en la cara interna del muslo, flexioná el brazo llevando la mancuerna hacia el hombro.',
    consejos: ['Movimiento lento y estricto.', 'Apretá arriba un segundo.'],
  },

  /* ── Tríceps ─────────────────────────────────────────────────────────── */
  {
    clave: 'extension-triceps-polea',
    nombre: 'Extensión de tríceps en polea',
    grupoPrincipal: 'triceps',
    musculosSecundarios: [],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Frente a la polea alta con cuerda o barra, extendé los codos hacia abajo hasta estirar los brazos y volvé.',
    consejos: ['Codos pegados a los costados.', 'Con cuerda, separá las manos al final.'],
  },
  {
    clave: 'extension-triceps-sobre-cabeza',
    nombre: 'Extensión de tríceps sobre la cabeza',
    grupoPrincipal: 'triceps',
    musculosSecundarios: [],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Sentada o de pie, sostené una mancuerna con ambas manos detrás de la cabeza y extendé los brazos hacia arriba.',
    consejos: ['Codos apuntando al frente, no hacia afuera.', 'Gran estiramiento de la cabeza larga.'],
  },
  {
    clave: 'fondos-banco',
    nombre: 'Fondos en banco',
    grupoPrincipal: 'triceps',
    musculosSecundarios: ['pecho', 'deltoides-anterior'],
    equipamiento: 'peso-corporal',
    tipo: 'compuesto',
    registro: 'reps',
    descripcion:
      'Con las manos en el borde de un banco detrás tuyo, bajá el cuerpo flexionando los codos y subí empujando.',
    consejos: ['Mantené la espalda cerca del banco.', 'No bajes más allá de 90° si molestan los hombros.'],
  },
  {
    clave: 'patada-triceps',
    nombre: 'Patada de tríceps',
    grupoPrincipal: 'triceps',
    musculosSecundarios: [],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Inclinada hacia adelante con el brazo pegado al cuerpo y el codo a 90°, extendé el codo llevando la mancuerna hacia atrás.',
    consejos: ['Solo se mueve el antebrazo.', 'Peso liviano y apretá al extender.'],
  },
  {
    clave: 'press-frances',
    nombre: 'Press francés',
    grupoPrincipal: 'triceps',
    musculosSecundarios: [],
    equipamiento: 'barra',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'Acostada en un banco con la barra sobre el pecho y brazos extendidos, flexioná los codos bajando la barra hacia la frente y extendé.',
    consejos: ['Codos fijos apuntando al techo.', 'Una barra Z cuida las muñecas.'],
  },

  /* ── Abdomen y core ──────────────────────────────────────────────────── */
  {
    clave: 'plancha',
    nombre: 'Plancha frontal',
    grupoPrincipal: 'core',
    musculosSecundarios: ['oblicuos', 'gluteo-mayor', 'deltoides-anterior'],
    equipamiento: 'peso-corporal',
    tipo: 'isometrico',
    registro: 'tiempo',
    descripcion:
      'Apoyada en antebrazos y puntas de pie, mantené el cuerpo en línea recta de cabeza a talones.',
    consejos: ['Apretá glúteos y llevá el ombligo hacia adentro.', 'Mejor 30 segundos bien hechos que 2 minutos con la cadera caída.'],
  },
  {
    clave: 'plancha-lateral',
    nombre: 'Plancha lateral',
    grupoPrincipal: 'core',
    musculosSecundarios: ['oblicuos', 'gluteo-medio'],
    equipamiento: 'peso-corporal',
    tipo: 'isometrico',
    registro: 'tiempo',
    descripcion:
      'De costado, apoyada en un antebrazo y el borde del pie, elevá la cadera hasta alinear el cuerpo y sostené.',
    consejos: ['Versión más fácil: con las rodillas apoyadas.', 'La cadera no se va hacia atrás.'],
  },
  {
    clave: 'dead-bug',
    nombre: 'Dead bug',
    grupoPrincipal: 'core',
    musculosSecundarios: ['flexores-cadera'],
    equipamiento: 'peso-corporal',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Boca arriba con brazos hacia el techo y rodillas a 90°, extendé un brazo y la pierna contraria sin despegar la zona lumbar del suelo.',
    consejos: ['Exhalá al extender.', 'Lento y controlado: la espalda baja no se arquea.'],
  },
  {
    clave: 'crunch',
    nombre: 'Crunch abdominal',
    grupoPrincipal: 'core',
    musculosSecundarios: ['oblicuos'],
    equipamiento: 'peso-corporal',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Boca arriba con rodillas flexionadas, elevá los hombros del suelo acercando las costillas a la pelvis y bajá lento.',
    consejos: ['No tires del cuello con las manos.', 'Recorrido corto, contracción intensa.'],
  },
  {
    clave: 'crunch-polea',
    nombre: 'Crunch en polea',
    grupoPrincipal: 'core',
    musculosSecundarios: ['oblicuos'],
    equipamiento: 'polea',
    tipo: 'aislamiento',
    registro: 'peso-reps',
    descripcion:
      'De rodillas frente a la polea alta con la cuerda junto a la cabeza, flexioná el tronco llevando los codos hacia los muslos.',
    consejos: ['La cadera queda quieta: se mueve la columna.', 'Permite progresar con carga.'],
  },
  {
    clave: 'elevacion-piernas-colgada',
    nombre: 'Elevación de piernas colgada',
    grupoPrincipal: 'core',
    musculosSecundarios: ['flexores-cadera', 'antebrazos'],
    equipamiento: 'peso-corporal',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Colgada de una barra, elevá las piernas hasta la altura de la cadera o más, sin balancearte, y bajá con control.',
    consejos: ['Versión más fácil: con rodillas flexionadas.', 'Al final, intentá rodar la pelvis hacia arriba.'],
  },
  {
    clave: 'elevacion-piernas-suelo',
    nombre: 'Elevación de piernas en el suelo',
    grupoPrincipal: 'core',
    musculosSecundarios: ['flexores-cadera'],
    equipamiento: 'peso-corporal',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Boca arriba con las piernas extendidas, elevalas hasta la vertical y bajalas lento sin que la zona lumbar se despegue.',
    consejos: ['Manos debajo de la cadera si la espalda se arquea.', 'No apoyes los talones entre repeticiones.'],
  },
  {
    clave: 'pallof-press',
    nombre: 'Pallof press',
    grupoPrincipal: 'core',
    musculosSecundarios: ['oblicuos', 'gluteo-medio'],
    equipamiento: 'polea',
    tipo: 'isometrico',
    registro: 'reps',
    descripcion:
      'De costado a la polea a la altura del pecho, con el agarre junto al esternón, extendé los brazos al frente resistiendo la rotación y volvé.',
    consejos: ['Ejercicio de antirrotación: el tronco no gira.', 'Pies a la altura de la cadera, glúteos apretados.'],
  },
  {
    clave: 'rueda-abdominal',
    nombre: 'Rueda abdominal',
    grupoPrincipal: 'core',
    musculosSecundarios: ['dorsal', 'triceps'],
    equipamiento: 'peso-corporal',
    tipo: 'compuesto',
    registro: 'reps',
    descripcion:
      'De rodillas con las manos en la rueda, rodá hacia adelante extendiendo el cuerpo y volvé sin arquear la espalda.',
    consejos: ['Empezá con recorridos cortos.', 'Apretá glúteos y abdomen durante todo el movimiento.'],
  },
  {
    clave: 'russian-twist',
    nombre: 'Giro ruso',
    grupoPrincipal: 'core',
    musculosSecundarios: ['oblicuos'],
    equipamiento: 'mancuernas',
    tipo: 'aislamiento',
    registro: 'reps',
    descripcion:
      'Sentada con el torso inclinado hacia atrás y los pies apoyados o elevados, girá el tronco de un lado al otro sosteniendo una mancuerna.',
    consejos: ['El giro sale del tronco, no solo de los brazos.', 'Espalda larga, sin encorvarte.'],
  },
]
