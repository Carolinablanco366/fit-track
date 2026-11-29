/**
 * Modelo de datos de FIT BY CARO.
 *
 * Todas las entidades usan IDs de texto (UUID) para que la exportación e
 * importación de copias de seguridad no genere colisiones. Las fechas se
 * guardan como timestamp (ms) salvo los registros diarios, que usan
 * "AAAA-MM-DD" como clave.
 */

export const GRUPOS_MUSCULARES = [
  'gluteos',
  'cuadriceps',
  'isquiotibiales',
  'aductores',
  'abductores',
  'gemelos',
  'espalda',
  'pecho',
  'hombros',
  'biceps',
  'triceps',
  'core',
] as const
export type GrupoMuscular = (typeof GRUPOS_MUSCULARES)[number]

export const MUSCULOS = [
  'gluteo-mayor',
  'gluteo-medio',
  'cuadriceps',
  'isquiotibiales',
  'aductores',
  'abductores',
  'gemelos',
  'flexores-cadera',
  'lumbares',
  'core',
  'oblicuos',
  'dorsal',
  'trapecio',
  'romboides',
  'pecho',
  'deltoides-anterior',
  'deltoides-lateral',
  'deltoides-posterior',
  'biceps',
  'triceps',
  'antebrazos',
] as const
export type Musculo = (typeof MUSCULOS)[number]

export const EQUIPAMIENTOS = [
  'barra',
  'mancuernas',
  'maquina',
  'polea',
  'multipower',
  'kettlebell',
  'banda',
  'peso-corporal',
] as const
export type Equipamiento = (typeof EQUIPAMIENTOS)[number]

export const TIPOS_EJERCICIO = ['compuesto', 'aislamiento', 'isometrico'] as const
export type TipoEjercicio = (typeof TIPOS_EJERCICIO)[number]

/** Cómo se registra cada serie en el modo entrenamiento. */
export const MODOS_REGISTRO = ['peso-reps', 'reps', 'tiempo'] as const
export type ModoRegistro = (typeof MODOS_REGISTRO)[number]

export type OrigenEjercicio = 'biblioteca' | 'propio'

export type Ejercicio = {
  id: string
  origen: OrigenEjercicio
  /** Clave estable del ejercicio en la biblioteca inicial (solo origen "biblioteca"). */
  claveBiblioteca?: string
  nombre: string
  /** Nombre sin tildes ni mayúsculas: búsqueda y control de duplicados. */
  nombreNormalizado: string
  grupoPrincipal: GrupoMuscular
  musculosSecundarios: Musculo[]
  equipamiento: Equipamiento
  tipo: TipoEjercicio
  registro: ModoRegistro
  descripcion: string
  consejos: string[]
  /**
   * Oculto de la biblioteca pero conservado para no romper el historial
   * (ejercicio propio eliminado que ya se usó, o retirado de la biblioteca).
   */
  archivado?: boolean
  creadoEn: number
  actualizadoEn: number
}

/* ── Entidades preparadas para las próximas etapas ─────────────────────── */

export type Rutina = {
  id: string
  nombre: string
  notas?: string
  /** Rutina que se usa para sugerir el próximo entrenamiento. Solo una a la vez. */
  activa?: boolean
  /** Oculta pero conservada porque tiene entrenamientos registrados. */
  archivada?: boolean
  creadaEn: number
  actualizadaEn: number
}

/** Un día dentro de una rutina, por ejemplo "Día B · Glúteos y piernas". */
export type DiaRutina = {
  id: string
  rutinaId: string
  nombre: string
  orden: number
  grupos: GrupoMuscular[]
  /** Días de la semana sugeridos (1 = lunes … 7 = domingo). Opcional. */
  diasSemana?: number[]
}

/** Ejercicio planificado dentro de un día de rutina. */
export type EjercicioDia = {
  id: string
  diaId: string
  ejercicioId: string
  orden: number
  series: number
  /** Objetivo de repeticiones (ejercicios de peso y reps o solo reps). */
  repsMin?: number
  repsMax?: number
  /** Objetivo de duración por serie (ejercicios por tiempo). */
  duracionSeg?: number
  descansoSeg?: number
  notas?: string
}

/** Objetivo de un ejercicio copiado de la rutina al empezar (no cambia si luego se edita la rutina). */
export type ObjetivoEjercicio = {
  repsMin?: number
  repsMax?: number
  duracionSeg?: number
  descansoSeg?: number
  notas?: string
}

export type Entrenamiento = {
  id: string
  /** "Día A · Glúteos" o "Entrenamiento libre": se conserva aunque se borre la rutina. */
  titulo: string
  inicio: number
  fin?: number
  estado: 'en-curso' | 'terminado'
  rutinaId?: string
  diaId?: string
  notas?: string
  /** Objetivos por ejercicio (clave: ejercicioId). */
  objetivos?: Record<string, ObjetivoEjercicio>
  /** Descanso en marcha: se guarda para que sobreviva si iOS cierra la app. */
  descanso?: { inicio: number; fin: number }
}

export type Serie = {
  id: string
  entrenamientoId: string
  ejercicioId: string
  /** Orden del ejercicio dentro del entrenamiento y de la serie dentro del ejercicio. */
  ordenEjercicio: number
  orden: number
  tipo: 'calentamiento' | 'efectiva'
  pesoKg?: number
  reps?: number
  duracionSeg?: number
  rpe?: number
  completadaEn?: number
}

/** Un registro por día ("AAAA-MM-DD"). */
export type PesoCorporal = { id: string; fecha: string; pesoKg: number }

export const ZONAS_MEDIDA = ['cintura', 'cadera', 'gluteos', 'muslo', 'brazo', 'pecho'] as const
export type ZonaMedida = (typeof ZONAS_MEDIDA)[number]

export type Medidas = {
  id: string
  /** "AAAA-MM-DD": un registro por día. */
  fecha: string
  /** Centímetros por zona. */
  valoresCm: Partial<Record<ZonaMedida, number>>
}

export type RegistroHabitos = {
  /** "AAAA-MM-DD" */
  fecha: string
  aguaMl?: number
  suenoHoras?: number
  energia?: 1 | 2 | 3 | 4 | 5
  nota?: string
}

export type Meta = { clave: string; valor: unknown }
