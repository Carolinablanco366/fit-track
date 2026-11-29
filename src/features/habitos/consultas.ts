import { obtenerAjustes } from '../../db/ajustes'
import { db } from '../../db/db'
import { resumenSemanaHabitos } from '../../db/habitos'
import { entrenamientosTerminados } from '../../db/historial'

export async function cargarHabitos(fecha: string) {
  const [ajustes, registro, registros, entrenamientos] = await Promise.all([
    obtenerAjustes(),
    db.habitos.get(fecha),
    db.habitos.toArray(),
    entrenamientosTerminados(),
  ])
  const resumen = resumenSemanaHabitos(registros, entrenamientos, ajustes.metaAguaMl, new Date(`${fecha}T12:00`))
  return { ajustes, registro: registro ?? { fecha }, resumen }
}
