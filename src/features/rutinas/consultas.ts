import { db } from '../../db/db'
import type { DiaRutina, Ejercicio, EjercicioDia, GrupoMuscular, Rutina } from '../../db/tipos'
import { formatearSegundos } from '../../lib/formato'

export type EjercicioPlanificado = { item: EjercicioDia; ejercicio: Ejercicio | undefined }
export type DiaCompleto = { dia: DiaRutina; ejercicios: EjercicioPlanificado[] }
export type RutinaCompleta = { rutina: Rutina; dias: DiaCompleto[] }

export type ResumenRutina = {
  rutina: Rutina
  dias: DiaRutina[]
  totalEjercicios: number
  grupos: GrupoMuscular[]
}

/** Rutinas visibles: primero la activa, luego las editadas más recientemente. */
export async function cargarResumenRutinas(): Promise<ResumenRutina[]> {
  const rutinas = (await db.rutinas.orderBy('actualizadaEn').reverse().toArray()).filter((r) => !r.archivada)
  const resumenes = await Promise.all(
    rutinas.map(async (rutina) => {
      const dias = await db.diasRutina.where('rutinaId').equals(rutina.id).sortBy('orden')
      const totalEjercicios = await db.ejerciciosDia
        .where('diaId')
        .anyOf(dias.map((d) => d.id))
        .count()
      const grupos = [...new Set(dias.flatMap((d) => d.grupos))]
      return { rutina, dias, totalEjercicios, grupos }
    }),
  )
  return resumenes.sort((a, b) => Number(!!b.rutina.activa) - Number(!!a.rutina.activa))
}

async function completarDia(dia: DiaRutina): Promise<DiaCompleto> {
  const items = await db.ejerciciosDia.where('diaId').equals(dia.id).sortBy('orden')
  const ejercicios = await db.ejercicios.bulkGet(items.map((i) => i.ejercicioId))
  return { dia, ejercicios: items.map((item, i) => ({ item, ejercicio: ejercicios[i] })) }
}

export async function cargarRutina(id: string): Promise<RutinaCompleta | null> {
  const rutina = await db.rutinas.get(id)
  if (!rutina || rutina.archivada) return null
  const dias = await db.diasRutina.where('rutinaId').equals(id).sortBy('orden')
  return { rutina, dias: await Promise.all(dias.map(completarDia)) }
}

export async function cargarDia(rutinaId: string, diaId: string) {
  const rutina = await db.rutinas.get(rutinaId)
  const dia = await db.diasRutina.get(diaId)
  if (!rutina || rutina.archivada || !dia || dia.rutinaId !== rutinaId) return null
  return { rutina, ...(await completarDia(dia)) }
}

/** "3 × 8–12", "4 × 10" o "3 × 30 s" */
export function formatearObjetivo(item: EjercicioDia, ejercicio: Ejercicio | undefined): string {
  if (ejercicio?.registro === 'tiempo') {
    return item.duracionSeg ? `${item.series} × ${formatearSegundos(item.duracionSeg)}` : `${item.series} series`
  }
  const { repsMin, repsMax } = item
  if (repsMin && repsMax) return `${item.series} × ${repsMin === repsMax ? repsMin : `${repsMin}–${repsMax}`}`
  if (repsMin || repsMax) return `${item.series} × ${repsMin ?? repsMax}`
  return `${item.series} series`
}

export function formatearDetalle(item: EjercicioDia, ejercicio: Ejercicio | undefined): string {
  const partes = [formatearObjetivo(item, ejercicio)]
  if (item.descansoSeg) partes.push(`Descanso ${formatearSegundos(item.descansoSeg)}`)
  return partes.join(' · ')
}
