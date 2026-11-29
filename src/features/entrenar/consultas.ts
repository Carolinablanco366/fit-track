import { db } from '../../db/db'
import { diaSugerido, obtenerEnCurso, seriesAnteriores, seriesDe } from '../../db/entrenamientos'
import type { DiaRutina, Ejercicio, Entrenamiento, ObjetivoEjercicio, Rutina, Serie } from '../../db/tipos'
import { formatearNumero, formatearSegundos } from '../../lib/formato'

export type EjercicioSesion = {
  ejercicioId: string
  ejercicio: Ejercicio | undefined
  ordenEjercicio: number
  series: Serie[]
  objetivo: ObjetivoEjercicio
  anteriores: Serie[]
}

export type Sesion = { entrenamiento: Entrenamiento; ejercicios: EjercicioSesion[] }

export async function cargarSesion(id: string): Promise<Sesion | null> {
  const entrenamiento = await db.entrenamientos.get(id)
  if (!entrenamiento) return null
  const series = await seriesDe(id)
  const grupos = new Map<number, Serie[]>()
  for (const s of series) grupos.set(s.ordenEjercicio, [...(grupos.get(s.ordenEjercicio) ?? []), s])
  const ejercicios = await Promise.all(
    [...grupos.entries()]
      .sort(([a], [b]) => a - b)
      .map(async ([ordenEjercicio, lista]) => {
        const ejercicioId = lista[0]!.ejercicioId
        return {
          ejercicioId,
          ejercicio: await db.ejercicios.get(ejercicioId),
          ordenEjercicio,
          series: lista.sort((a, b) => a.orden - b.orden),
          objetivo: entrenamiento.objetivos?.[ejercicioId] ?? {},
          anteriores: entrenamiento.estado === 'en-curso' ? await seriesAnteriores(ejercicioId, id) : [],
        }
      }),
  )
  return { entrenamiento, ejercicios }
}

export type DiaParaEntrenar = { dia: DiaRutina; ejercicios: number }

export type EstadoEntrenar = {
  enCurso: { entrenamiento: Entrenamiento; completadas: number; total: number } | null
  rutina: Rutina | null
  sugerido: DiaParaEntrenar | null
  otros: DiaParaEntrenar[]
}

export async function cargarEstadoEntrenar(): Promise<EstadoEntrenar> {
  const actual = await obtenerEnCurso()
  let enCurso: EstadoEntrenar['enCurso'] = null
  if (actual) {
    const series = await seriesDe(actual.id)
    enCurso = {
      entrenamiento: actual,
      completadas: series.filter((s) => s.completadaEn !== undefined).length,
      total: series.length,
    }
  }
  const rutina = (await db.rutinas.filter((r) => !!r.activa && !r.archivada).first()) ?? null
  if (!rutina) return { enCurso, rutina: null, sugerido: null, otros: [] }

  const dias = await db.diasRutina.where('rutinaId').equals(rutina.id).sortBy('orden')
  const conConteo = await Promise.all(
    dias.map(async (dia) => ({ dia, ejercicios: await db.ejerciciosDia.where('diaId').equals(dia.id).count() })),
  )
  const sugeridoDia = await diaSugerido(rutina.id)
  const sugerido = conConteo.find((d) => d.dia.id === sugeridoDia?.id) ?? null
  return { enCurso, rutina, sugerido, otros: conConteo.filter((d) => d !== sugerido) }
}

/** "60 × 10", "× 12" o "45 s" */
export function formatearSerie(s: Pick<Serie, 'pesoKg' | 'reps' | 'duracionSeg'>): string {
  if (s.duracionSeg !== undefined) return formatearSegundos(s.duracionSeg)
  if (s.pesoKg !== undefined && s.reps !== undefined) return `${formatearNumero(s.pesoKg)} × ${s.reps}`
  if (s.reps !== undefined) return `× ${s.reps}`
  return '—'
}

/** "Objetivo 4 × 6–10 · Descanso 2 min" */
export function formatearObjetivoSesion(o: ObjetivoEjercicio, series: number): string {
  const partes: string[] = []
  if (o.duracionSeg) partes.push(`${series} × ${formatearSegundos(o.duracionSeg)}`)
  else if (o.repsMin && o.repsMax) partes.push(`${series} × ${o.repsMin === o.repsMax ? o.repsMin : `${o.repsMin}–${o.repsMax}`}`)
  else if (o.repsMin || o.repsMax) partes.push(`${series} × ${o.repsMin ?? o.repsMax}`)
  if (o.descansoSeg) partes.push(`Descanso ${formatearSegundos(o.descansoSeg)}`)
  return partes.length ? `Objetivo ${partes.join(' · ')}` : ''
}
