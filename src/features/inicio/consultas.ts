import { obtenerAjustes } from '../../db/ajustes'
import { db } from '../../db/db'
import { diaSugerido, obtenerEnCurso } from '../../db/entrenamientos'
import { calcularRacha, claveDia, resumenSemanas } from '../../db/estadisticas'
import { cargarAnalisis, entrenamientosTerminados } from '../../db/historial'
import type { RecordNuevo } from '../../db/records'

export async function cargarInicio(hoy: Date = new Date()) {
  const [ajustes, enCurso, terminados] = await Promise.all([obtenerAjustes(), obtenerEnCurso(), entrenamientosTerminados()])
  const semanas = resumenSemanas(terminados, await db.series.filter((s) => s.completadaEn !== undefined).toArray(), hoy, 6)
  const racha = calcularRacha(terminados, ajustes.objetivoSemanal.min, hoy)

  // Próximo entrenamiento sugerido de la rutina activa.
  const rutina = (await db.rutinas.filter((r) => !!r.activa && !r.archivada).first()) ?? null
  let proximo = null
  if (rutina) {
    const dia = await diaSugerido(rutina.id, hoy)
    if (dia) {
      const items = await db.ejerciciosDia.where('diaId').equals(dia.id).sortBy('orden')
      const ejercicios = await db.ejercicios.bulkGet(items.map((i) => i.ejercicioId))
      proximo = { dia, nombres: ejercicios.map((e) => e?.nombre ?? 'Ejercicio') }
    }
  }

  // Último récord logrado.
  let ultimoRecord: { record: RecordNuevo; nombre: string } | null = null
  const analisis = await cargarAnalisis()
  for (const e of terminados) {
    const records = analisis.recordsPorEntrenamiento.get(e.id)
    if (records?.length) {
      const record = records.find((r) => r.tipo === 'peso') ?? records[0]!
      ultimoRecord = { record, nombre: (await db.ejercicios.get(record.ejercicioId))?.nombre ?? 'Ejercicio' }
      break
    }
  }

  const habitosHoy = (await db.habitos.get(claveDia(hoy))) ?? { fecha: claveDia(hoy) }
  const entrenoHoy = terminados.some((e) => new Date(e.inicio).toDateString() === hoy.toDateString())
  return { ajustes, habitosHoy, enCurso: enCurso ?? null, semanas, racha, rutina, proximo, ultimoRecord, entrenoHoy, total: terminados.length }
}
export type DatosInicio = Awaited<ReturnType<typeof cargarInicio>>
