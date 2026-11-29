import { db } from '../../db/db'
import { entrenamientosTerminados } from '../../db/historial'
import { estadisticasPeriodo, METRICAS_POR_REGISTRO, progresoEjercicio, type MetricaFuerza, type Periodo } from '../../db/periodos'
import type { Ejercicio, GrupoMuscular } from '../../db/tipos'

export type EjercicioConHistorial = { ejercicio: Ejercicio; sesiones: number }

export async function cargarProgreso(periodo: Periodo, ejercicioId: string | null, metrica: MetricaFuerza | null, hoy = new Date()) {
  const [entrenamientos, series, ejercicios] = await Promise.all([
    entrenamientosTerminados(),
    db.series.filter((s) => s.completadaEn !== undefined).toArray(),
    db.ejercicios.toArray(),
  ])
  const porId = new Map(ejercicios.map((e) => [e.id, e]))
  const grupoDe = (id: string): GrupoMuscular | undefined => porId.get(id)?.grupoPrincipal
  const estadisticas = estadisticasPeriodo(entrenamientos, series, grupoDe, periodo, hoy)

  // Ejercicios con historial, el más entrenado primero.
  const sesiones = new Map<string, Set<string>>()
  for (const s of series) {
    if (s.tipo !== 'efectiva') continue
    if (!sesiones.has(s.ejercicioId)) sesiones.set(s.ejercicioId, new Set())
    sesiones.get(s.ejercicioId)!.add(s.entrenamientoId)
  }
  const terminados = new Set(entrenamientos.map((e) => e.id))
  const conHistorial: EjercicioConHistorial[] = [...sesiones.entries()]
    .map(([id, ids]) => ({ ejercicio: porId.get(id)!, sesiones: [...ids].filter((x) => terminados.has(x)).length }))
    .filter((e) => e.ejercicio && e.sesiones > 0)
    .sort((a, b) => b.sesiones - a.sesiones || a.ejercicio.nombre.localeCompare(b.ejercicio.nombre, 'es'))

  const elegido = conHistorial.find((e) => e.ejercicio.id === ejercicioId)?.ejercicio ?? conHistorial[0]?.ejercicio ?? null
  const metricas = elegido ? METRICAS_POR_REGISTRO[elegido.registro] : []
  const metricaFinal = metrica && metricas.includes(metrica) ? metrica : (metricas[0] ?? null)
  const puntos =
    elegido && metricaFinal
      ? progresoEjercicio(elegido.id, metricaFinal, entrenamientos, series, estadisticas.rango.inicio, estadisticas.rango.fin)
      : []

  return { periodo, estadisticas, conHistorial, elegido, metricas, metrica: metricaFinal, puntos, total: entrenamientos.length }
}
