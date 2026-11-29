import { z } from 'zod'

import { db as baseDefecto, type BaseFit } from './db'
import { calcularResumen, ErrorEntrenamiento, seriesDe, type Resumen } from './entrenamientos'
import { analizarHistorial, type AnalisisHistorial } from './records'
import type { Entrenamiento, ModoRegistro } from './tipos'

/* ── Consultas ──────────────────────────────────────────────────────────── */

export async function entrenamientosTerminados(base: BaseFit = baseDefecto): Promise<Entrenamiento[]> {
  return (await base.entrenamientos.orderBy('inicio').reverse().toArray()).filter((e) => e.estado === 'terminado')
}

/** Analiza todo el historial (récords por sesión y mejores marcas). */
export async function cargarAnalisis(base: BaseFit = baseDefecto): Promise<AnalisisHistorial> {
  const [entrenamientos, series, ejercicios] = await Promise.all([
    entrenamientosTerminados(base),
    base.series.filter((s) => s.completadaEn !== undefined).toArray(),
    base.ejercicios.toArray(),
  ])
  const registros = new Map<string, ModoRegistro>(ejercicios.map((e) => [e.id, e.registro]))
  return analizarHistorial(entrenamientos, series, (id) => registros.get(id))
}

export type ItemHistorial = { entrenamiento: Entrenamiento; resumen: Resumen; records: number }

export async function listarHistorial(base: BaseFit = baseDefecto): Promise<ItemHistorial[]> {
  const [entrenamientos, analisis, series] = await Promise.all([
    entrenamientosTerminados(base),
    cargarAnalisis(base),
    base.series.toArray(),
  ])
  const porEntrenamiento = new Map<string, typeof series>()
  for (const s of series) porEntrenamiento.set(s.entrenamientoId, [...(porEntrenamiento.get(s.entrenamientoId) ?? []), s])
  return entrenamientos.map((entrenamiento) => ({
    entrenamiento,
    resumen: calcularResumen(entrenamiento, porEntrenamiento.get(entrenamiento.id) ?? []),
    records: analisis.recordsPorEntrenamiento.get(entrenamiento.id)?.length ?? 0,
  }))
}

/* ── Editar ─────────────────────────────────────────────────────────────── */

const numero = (max: number, mensaje: string) =>
  z.number({ error: mensaje }).min(0, { error: mensaje }).max(max, { error: mensaje }).optional()

const esquemaEdicion = z.object({
  inicio: z.number().refine((v) => v <= Date.now() + 60_000, { error: 'La fecha no puede ser futura' }),
  duracionMin: z
    .number({ error: 'Indicá la duración en minutos' })
    .int({ error: 'La duración debe ser un número entero de minutos' })
    .min(1, { error: 'La duración va de 1 a 600 minutos' })
    .max(600, { error: 'La duración va de 1 a 600 minutos' }),
  notas: z.string().trim().max(500, { error: 'Las notas pueden tener hasta 500 caracteres' }),
  series: z.array(
    z.object({
      id: z.string(),
      pesoKg: numero(1000, 'El peso va de 0 a 1000 kg'),
      reps: numero(1000, 'Las repeticiones van de 0 a 1000').refine((v) => v === undefined || Number.isInteger(v), {
        error: 'Las repeticiones deben ser un número entero',
      }),
      duracionSeg: numero(36000, 'La duración de la serie no es válida'),
    }),
  ),
  eliminar: z.array(z.string()),
})
export type EdicionEntrenamiento = z.input<typeof esquemaEdicion>

/** Guarda los cambios de un entrenamiento terminado en una sola operación. */
export async function guardarEdicion(id: string, datos: EdicionEntrenamiento, base: BaseFit = baseDefecto) {
  const r = esquemaEdicion.safeParse(datos)
  if (!r.success) throw new ErrorEntrenamiento(r.error.issues[0]?.message ?? 'Datos inválidos')
  const v = r.data
  await base.transaction('rw', base.entrenamientos, base.series, async () => {
    const e = await base.entrenamientos.get(id)
    if (!e || e.estado !== 'terminado') throw new ErrorEntrenamiento('El entrenamiento no existe')
    const actuales = await seriesDe(id, base)
    const eliminar = new Set(v.eliminar)
    const quedan = actuales.filter((s) => !eliminar.has(s.id))
    if (quedan.length === 0) {
      throw new ErrorEntrenamiento('Tiene que quedar al menos una serie. Para borrar todo, eliminá el entrenamiento.')
    }
    const cambios = new Map(v.series.map((s) => [s.id, s]))
    // Renumerar ejercicios y series después de borrar.
    const ordenEjercicios = [...new Set(quedan.map((s) => s.ordenEjercicio))].sort((a, b) => a - b)
    const contador = new Map<number, number>()
    const finales = quedan.map((s) => {
      const c = cambios.get(s.id)
      const nueva = { ...s, ordenEjercicio: ordenEjercicios.indexOf(s.ordenEjercicio) }
      nueva.orden = contador.get(nueva.ordenEjercicio) ?? 0
      contador.set(nueva.ordenEjercicio, nueva.orden + 1)
      if (c) {
        for (const campo of ['pesoKg', 'reps', 'duracionSeg'] as const) {
          if (c[campo] === undefined) delete nueva[campo]
          else nueva[campo] = c[campo]
        }
      }
      return nueva
    })
    await base.series.bulkDelete([...eliminar])
    await base.series.bulkPut(finales)
    const notas = v.notas
    const editado: Entrenamiento = { ...e, inicio: v.inicio, fin: v.inicio + v.duracionMin * 60_000 }
    if (notas) editado.notas = notas
    else delete editado.notas
    await base.entrenamientos.put(editado)
  })
}

export async function eliminarEntrenamiento(id: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.entrenamientos, base.series, async () => {
    const e = await base.entrenamientos.get(id)
    if (!e || e.estado !== 'terminado') throw new ErrorEntrenamiento('El entrenamiento no existe')
    await base.series.where('entrenamientoId').equals(id).delete()
    await base.entrenamientos.delete(id)
  })
}
