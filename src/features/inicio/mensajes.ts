/** Mensajes motivadores: uno por día, se mantiene durante todo el día. */
export const MENSAJES = [
  'Cada repetición de hoy es una inversión en la versión más fuerte de vos.',
  'No hace falta que sea perfecto, hace falta que sea hoy.',
  'Tu constancia vale más que cualquier motivación pasajera.',
  'Entrená con intención: calidad en cada serie.',
  'El progreso se construye en los días que no tenés ganas y vas igual.',
  'Fuerte no es un destino, es una práctica diaria.',
  'Hoy sumás un ladrillo más a tu mejor versión.',
  'Respirá, enfocate y disfrutá el movimiento.',
  'Lo que hoy cuesta, mañana es tu nuevo punto de partida.',
  'Tu cuerpo escucha todo lo que tu mente le dice: hablale bonito.',
  'Pequeños avances, todos los días, se convierten en grandes cambios.',
  'Un buen entrenamiento empieza por el primer paso: llegar.',
  'La disciplina es elegirte, incluso en los días difíciles.',
  'Glúteos fuertes, mente fuerte. ¡A darlo todo!',
  'Hoy no competís con nadie más que con tu versión de ayer.',
  'Cada gota de esfuerzo cuenta. Hacé que hoy cuente.',
  'Sé paciente con el proceso y exigente con tu técnica.',
  'El cansancio pasa; el orgullo de haberlo hecho queda.',
  'Tu energía de hoy es el resultado de cuidarte ayer.',
  'Elegí moverte: tu cuerpo te lo va a agradecer.',
  'Una serie más, un paso más cerca de tu objetivo.',
  'Entrenar es una forma de quererte. Date ese regalo hoy.',
  'Confiá en el plan, cumplí la rutina, celebrá cada avance.',
  'Lo importante no es la intensidad de un día, sino la constancia de todos.',
  'Tu mejor récord todavía está por llegar.',
  'Hoy es un gran día para superar una marca.',
  'Mové el cuerpo, despejá la mente, renová la energía.',
  'No se trata de tener tiempo, se trata de hacerte el tiempo.',
  'Cada entrenamiento te acerca a la persona que querés ser.',
  'Hacelo con calma, hacelo bien, hacelo con ganas.',
  'La fuerza también se entrena con paciencia.',
  'Tus metas no se cumplen solas: hoy toca trabajar por ellas.',
  'Agradecé lo que tu cuerpo puede hacer y llevalo un poquito más lejos.',
  'Un día a la vez, una serie a la vez.',
  'La motivación te pone en marcha; el hábito te mantiene.',
  'Hoy elegís sentirte bien. ¡Vamos!',
  'Tu progreso es tuyo: no lo compares, celebralo.',
  'Cada sesión suma, incluso las que parecen pequeñas.',
  'Conectá con tu respiración y dejá que la técnica haga el resto.',
  'Más fuerte que ayer, más paciente que nunca.',
  'Lo que hacés hoy define cómo te sentís mañana.',
  'Hidratate, enfocate y a disfrutar el entrenamiento.',
  'El esfuerzo silencioso de hoy es el resultado visible de mañana.',
  'Tu cuerpo es capaz de mucho más de lo que imaginás.',
  'Cumplir con vos misma es la mejor victoria.',
  'Empezá suave, terminá fuerte.',
  'La constancia transforma lo difícil en natural.',
  'Hoy entrenás por la salud, la fuerza y la confianza.',
  'Cada rutina completada es una promesa cumplida.',
  'Ponele intención a cada movimiento.',
  'Tus límites se mueven cada vez que vos te movés.',
  'Un entrenamiento hecho siempre es mejor que uno perfecto pendiente.',
  'Celebrá lo que lograste esta semana y andá por más.',
  'El descanso también es parte del progreso: escuchá a tu cuerpo.',
  'Paso a paso se llega lejos. ¡Seguí así!',
  'Sentite orgullosa de cada día que elegís entrenar.',
  'Hoy es una nueva oportunidad para ser constante.',
  'Fuerza, técnica y actitud: hoy tenés las tres.',
  'Lo bueno lleva tiempo. Vos lo estás construyendo.',
  'Entrená con alegría: tu cuerpo es tu mejor compañero.',
]

/** Número de día desde una fecha fija (estable durante todo el día, hora local). */
function numeroDeDia(fecha: Date): number {
  return Math.floor(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) / 86_400_000)
}

/**
 * Elige el mensaje del día. Recorre la lista con un salto que es coprimo con
 * su largo: así cambia todos los días, no se repite en días seguidos y pasan
 * todos los mensajes antes de volver a empezar.
 */
export function mensajeDelDia(fecha: Date, mensajes: readonly string[] = MENSAJES): string {
  const n = mensajes.length
  const salto = 37 % n === 0 ? 1 : 37
  return mensajes[(((numeroDeDia(fecha) * salto) % n) + n) % n]!
}
