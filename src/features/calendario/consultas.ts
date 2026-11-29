import { datosDelMes } from '../../db/calendario'
import { db } from '../../db/db'
import { cargarAnalisis, entrenamientosTerminados } from '../../db/historial'

export async function cargarCalendario(anio: number, mes: number) {
  const [entrenamientos, series, analisis, pesos, medidas, habitos, ejercicios] = await Promise.all([
    entrenamientosTerminados(),
    db.series.filter((s) => s.completadaEn !== undefined).toArray(),
    cargarAnalisis(),
    db.pesosCorporales.toArray(),
    db.medidas.toArray(),
    db.habitos.toArray(),
    db.ejercicios.toArray(),
  ])
  const recordsPor = new Map([...analisis.recordsPorEntrenamiento].map(([id, r]) => [id, r.length]))
  const nombres = new Map(ejercicios.map((e) => [e.id, e.nombre]))
  // Nombres de los ejercicios de cada entrenamiento (para el detalle del día).
  const ejerciciosPor = new Map<string, string[]>()
  for (const s of series) {
    const lista = ejerciciosPor.get(s.entrenamientoId) ?? []
    const nombre = nombres.get(s.ejercicioId) ?? 'Ejercicio'
    if (!lista.includes(nombre)) lista.push(nombre)
    ejerciciosPor.set(s.entrenamientoId, lista)
  }
  return { ...datosDelMes(anio, mes, entrenamientos, series, recordsPor, pesos, medidas, habitos), ejerciciosPor }
}
