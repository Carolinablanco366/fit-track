import type { Entrenamiento, ModoRegistro, Serie } from './tipos'

/**
 * Récords personales. Se calculan siempre a partir de las series guardadas,
 * así que editar o borrar un entrenamiento los actualiza solos.
 */

export const TIPOS_RECORD = ['peso', 'rm', 'serie', 'reps', 'duracion'] as const
export type TipoRecord = (typeof TIPOS_RECORD)[number]

export const NOMBRE_RECORD: Record<TipoRecord, string> = {
  peso: 'Peso máximo',
  rm: '1RM estimado',
  serie: 'Mejor serie',
  reps: 'Más repeticiones',
  duracion: 'Mayor duración',
}

/** Récords que aplican según cómo se registra el ejercicio. */
export const RECORDS_POR_REGISTRO: Record<ModoRegistro, TipoRecord[]> = {
  'peso-reps': ['peso', 'rm', 'serie'],
  reps: ['reps'],
  tiempo: ['duracion'],
}

/** Máximo de repeticiones con el que la estimación de 1RM es confiable. */
export const REPS_MAX_1RM = 12

/** Fórmula de Epley: peso × (1 + reps / 30). Con 1 repetición es el propio peso. */
export function estimar1RM(pesoKg: number, reps: number): number | undefined {
  if (pesoKg <= 0 || reps < 1 || reps > REPS_MAX_1RM) return undefined
  const valor = reps === 1 ? pesoKg : pesoKg * (1 + reps / 30)
  return Math.round(valor * 10) / 10
}

/** Valor de una serie para un tipo de récord (undefined si no aplica). */
export function valorRecord(serie: Pick<Serie, 'pesoKg' | 'reps' | 'duracionSeg'>, tipo: TipoRecord): number | undefined {
  const { pesoKg, reps, duracionSeg } = serie
  switch (tipo) {
    case 'peso':
      return pesoKg !== undefined && pesoKg > 0 && reps ? pesoKg : undefined
    case 'rm':
      return pesoKg !== undefined && reps ? estimar1RM(pesoKg, reps) : undefined
    case 'serie':
      return pesoKg !== undefined && pesoKg > 0 && reps ? Math.round(pesoKg * reps * 10) / 10 : undefined
    case 'reps':
      return reps || undefined
    case 'duracion':
      return duracionSeg || undefined
  }
}

export type MarcaPersonal = {
  tipo: TipoRecord
  valor: number
  serie: Serie
  entrenamientoId: string
  fecha: number
}

export type RecordNuevo = MarcaPersonal & {
  ejercicioId: string
  /** Mejor marca anterior a este entrenamiento. */
  anterior: number
}

export type AnalisisHistorial = {
  /** Récords superados en cada entrenamiento (clave: entrenamientoId). */
  recordsPorEntrenamiento: Map<string, RecordNuevo[]>
  /** Mejores marcas actuales por ejercicio. */
  mejores: Map<string, Partial<Record<TipoRecord, MarcaPersonal>>>
}

/**
 * Recorre los entrenamientos terminados en orden cronológico. Un récord es
 * "nuevo" cuando supera estrictamente la mejor marca previa; la primera vez
 * que se hace un ejercicio no cuenta como récord (no hay con qué comparar).
 * Solo cuentan las series efectivas completadas.
 */
export function analizarHistorial(
  entrenamientos: Entrenamiento[],
  series: Serie[],
  registroDe: (ejercicioId: string) => ModoRegistro | undefined,
): AnalisisHistorial {
  const recordsPorEntrenamiento = new Map<string, RecordNuevo[]>()
  const mejores = new Map<string, Partial<Record<TipoRecord, MarcaPersonal>>>()

  const porEntrenamiento = new Map<string, Serie[]>()
  for (const s of series) {
    if (s.completadaEn === undefined || s.tipo !== 'efectiva') continue
    porEntrenamiento.set(s.entrenamientoId, [...(porEntrenamiento.get(s.entrenamientoId) ?? []), s])
  }

  const cronologicos = entrenamientos.filter((e) => e.estado === 'terminado').sort((a, b) => a.inicio - b.inicio)

  for (const entrenamiento of cronologicos) {
    const nuevos: RecordNuevo[] = []
    const propias = (porEntrenamiento.get(entrenamiento.id) ?? []).sort(
      (a, b) => a.ordenEjercicio - b.ordenEjercicio || a.orden - b.orden,
    )
    const ejercicioIds = [...new Set(propias.map((s) => s.ejercicioId))]

    for (const ejercicioId of ejercicioIds) {
      const registro = registroDe(ejercicioId) ?? 'peso-reps'
      const previas = mejores.get(ejercicioId) ?? {}
      const actualizadas = { ...previas }
      for (const tipo of RECORDS_POR_REGISTRO[registro]) {
        let mejor: MarcaPersonal | undefined
        for (const s of propias) {
          if (s.ejercicioId !== ejercicioId) continue
          const valor = valorRecord(s, tipo)
          if (valor !== undefined && (!mejor || valor > mejor.valor)) {
            mejor = { tipo, valor, serie: s, entrenamientoId: entrenamiento.id, fecha: entrenamiento.inicio }
          }
        }
        if (!mejor) continue
        const anterior = previas[tipo]
        if (!anterior || mejor.valor > anterior.valor) {
          actualizadas[tipo] = mejor
          if (anterior) nuevos.push({ ...mejor, ejercicioId, anterior: anterior.valor })
        }
      }
      mejores.set(ejercicioId, actualizadas)
    }
    if (nuevos.length) recordsPorEntrenamiento.set(entrenamiento.id, nuevos)
  }

  return { recordsPorEntrenamiento, mejores }
}
