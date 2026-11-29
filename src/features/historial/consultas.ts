import { db } from '../../db/db'
import { cargarAnalisis } from '../../db/historial'
import { NOMBRE_RECORD, RECORDS_POR_REGISTRO, type MarcaPersonal, type RecordNuevo, type TipoRecord } from '../../db/records'
import type { Ejercicio, Entrenamiento, Serie } from '../../db/tipos'
import { formatearNumero, formatearSegundos } from '../../lib/formato'
import { cargarSesion, type Sesion } from '../entrenar/consultas'

export async function cargarDetalle(id: string): Promise<{ sesion: Sesion; records: RecordNuevo[] } | null> {
  const sesion = await cargarSesion(id)
  if (!sesion) return null
  const analisis = await cargarAnalisis()
  return { sesion, records: analisis.recordsPorEntrenamiento.get(id) ?? [] }
}

/** "70 kg × 8", "93,3 kg", "70 × 10 · 700 kg", "15 reps", "1 min" */
export function formatearMarca(tipo: TipoRecord, valor: number, serie: Pick<Serie, 'pesoKg' | 'reps'>): string {
  switch (tipo) {
    case 'peso':
      return `${formatearNumero(valor)} kg × ${serie.reps}`
    case 'rm':
      return `${formatearNumero(valor)} kg`
    case 'serie':
      return `${formatearNumero(serie.pesoKg ?? 0)} × ${serie.reps} · ${formatearNumero(valor)} kg`
    case 'reps':
      return `${valor} reps`
    case 'duracion':
      return formatearSegundos(valor)
  }
}

/** "70 kg (antes 65 kg)" */
export function formatearMejora(r: RecordNuevo): string {
  const unidad = r.tipo === 'reps' ? ' reps' : r.tipo === 'duracion' ? '' : ' kg'
  const antes = r.tipo === 'duracion' ? formatearSegundos(r.anterior) : `${formatearNumero(r.anterior)}${unidad}`
  return `${formatearMarca(r.tipo, r.valor, r.serie)} (antes ${antes})`
}

export type RecordsEjercicio = {
  ejercicio: Ejercicio
  marcas: MarcaPersonal[]
  ultimaFecha: number
}

/** Ejercicios con récords, empezando por el que tuvo la marca más reciente. */
export async function cargarRecords(): Promise<RecordsEjercicio[]> {
  const [analisis, ejercicios] = await Promise.all([cargarAnalisis(), db.ejercicios.toArray()])
  const porId = new Map(ejercicios.map((e) => [e.id, e]))
  const lista: RecordsEjercicio[] = []
  for (const [ejercicioId, mejores] of analisis.mejores) {
    const ejercicio = porId.get(ejercicioId)
    if (!ejercicio) continue
    const marcas = RECORDS_POR_REGISTRO[ejercicio.registro]
      .map((t) => mejores[t])
      .filter((m): m is MarcaPersonal => !!m)
    if (marcas.length === 0) continue
    lista.push({ ejercicio, marcas, ultimaFecha: Math.max(...marcas.map((m) => m.fecha)) })
  }
  return lista.sort((a, b) => b.ultimaFecha - a.ultimaFecha)
}

export type SesionDeEjercicio = { entrenamiento: Entrenamiento; series: Serie[] }

/** Récords y últimas sesiones de un ejercicio (para su pantalla de detalle). */
export async function cargarProgresoEjercicio(ejercicioId: string, limite = 5) {
  const ejercicio = await db.ejercicios.get(ejercicioId)
  const analisis = await cargarAnalisis()
  const mejores = analisis.mejores.get(ejercicioId) ?? {}
  const marcas = ejercicio
    ? RECORDS_POR_REGISTRO[ejercicio.registro].map((t) => mejores[t]).filter((m): m is MarcaPersonal => !!m)
    : []
  const series = await db.series
    .where('ejercicioId')
    .equals(ejercicioId)
    .filter((s) => s.completadaEn !== undefined)
    .toArray()
  const ids = [...new Set(series.map((s) => s.entrenamientoId))]
  const entrenamientos = (await db.entrenamientos.bulkGet(ids))
    .filter((e): e is Entrenamiento => !!e && e.estado === 'terminado')
    .sort((a, b) => b.inicio - a.inicio)
  const sesiones: SesionDeEjercicio[] = entrenamientos.slice(0, limite).map((entrenamiento) => ({
    entrenamiento,
    series: series.filter((s) => s.entrenamientoId === entrenamiento.id).sort((a, b) => a.orden - b.orden),
  }))
  return { marcas, sesiones, totalSesiones: entrenamientos.length }
}

export { NOMBRE_RECORD }
