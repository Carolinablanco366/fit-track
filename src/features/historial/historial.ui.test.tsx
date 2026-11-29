import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { idBiblioteca, sincronizarBiblioteca } from '../../db/biblioteca/sincronizar'
import { db } from '../../db/db'
import { agregarEjerciciosASesion, completarSerie, iniciarEntrenamiento, seriesDe, terminarEntrenamiento } from '../../db/entrenamientos'
import { renderizarEn } from '../../test/renderizar'

const hip = idBiblioteca('hip-thrust-barra')

beforeEach(async () => {
  await db.delete()
  await db.open()
  await sincronizarBiblioteca()
})

/** Registra una sesión terminada en una fecha pasada. */
async function sesion(fecha: Date, titulo: string, valores: Array<[number, number]>, segundos = 0) {
  const e = await iniciarEntrenamiento({})
  await agregarEjerciciosASesion(e.id, [hip])
  const series = await seriesDe(e.id)
  for (const [i, [peso, reps]] of valores.entries()) await completarSerie(series[i]!.id, { pesoKg: peso, reps }, 0)
  await terminarEntrenamiento(e.id)
  const inicio = fecha.getTime() + segundos * 1000
  await db.entrenamientos.update(e.id, { titulo, inicio, fin: inicio + 50 * 60_000 })
  return e.id
}

describe('Historial y récords', () => {
  it('lista por mes, muestra récords, edita y elimina', async () => {
    const u = userEvent.setup()
    await sesion(new Date(2026, 9, 28, 9), 'Día A · Octubre', [[60, 10], [60, 8]])
    const id2 = await sesion(new Date(2026, 10, 3, 9), 'Día A · Noviembre', [[70, 8], [65, 10]])
    const { router } = renderizarEn('/historial')

    // Lista agrupada por mes, del más reciente al más antiguo
    expect(await screen.findByText('2 entrenamientos')).toBeInTheDocument()
    const nov = within(screen.getByRole('list', { name: 'Noviembre de 2026' }))
    const oct = within(screen.getByRole('list', { name: 'Octubre de 2026' }))
    expect(nov.getByText('Día A · Noviembre')).toBeInTheDocument()
    expect(nov.getByText('50 min · 1.210 kg · 2 series')).toBeInTheDocument()
    expect(nov.getByLabelText('3 récords')).toBeInTheDocument()
    expect(oct.queryByLabelText(/récord/)).not.toBeInTheDocument()

    // Detalle con récords nuevos
    await u.click(nov.getByRole('link', { name: /Día A · Noviembre/ }))
    expect(await screen.findByText('3 récords nuevos')).toBeInTheDocument()
    const records = within(screen.getByRole('list', { name: 'Récords nuevos' }))
    expect(records.getByText('70 kg × 8 (antes 60 kg)')).toBeInTheDocument()
    expect(records.getByText('88,7 kg (antes 80 kg)')).toBeInTheDocument()
    expect(records.getByText('65 × 10 · 650 kg (antes 600 kg)')).toBeInTheDocument()

    // Editar: bajar el peso y borrar una serie → ya no hay récords
    await u.click(screen.getByRole('button', { name: 'Editar entrenamiento' }))
    const peso1 = await screen.findByLabelText('Peso serie 1 (kg)')
    await u.clear(peso1)
    await u.type(peso1, '55')
    await u.click(screen.getByRole('button', { name: 'Quitar serie 2 de Hip thrust con barra' }))
    await u.clear(screen.getByLabelText('Duración (minutos)'))
    await u.type(screen.getByLabelText('Duración (minutos)'), '45')
    await u.type(screen.getByLabelText('Notas'), 'Corregido a mano')
    await u.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(router.state.location.pathname).toBe(`/historial/${id2}`))
    await waitFor(() => {
      expect(screen.getByText('Corregido a mano')).toBeInTheDocument()
      expect(screen.getByText('45 min')).toBeInTheDocument()
      expect(screen.queryByRole('list', { name: 'Récords nuevos' })).not.toBeInTheDocument()
    })
    expect((await seriesDe(id2)).map((s) => [s.pesoKg, s.reps])).toEqual([[55, 8]])
    // Sin tocar la fecha, el inicio se conserva exacto (no se redondea al minuto).
    expect((await db.entrenamientos.get(id2))?.inicio).toBe(new Date(2026, 10, 3, 9).getTime())

    // Eliminar
    await u.click(screen.getByRole('button', { name: 'Eliminar entrenamiento' }))
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sí, eliminar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/historial'))
    expect(await screen.findByText('1 entrenamiento')).toBeInTheDocument()
    expect(await db.series.where('entrenamientoId').equals(id2).count()).toBe(0)
  })

  it('editar sin tocar la fecha no cambia el orden de sesiones del mismo minuto', async () => {
    const u = userEvent.setup()
    await sesion(new Date(2026, 10, 3, 9), 'Primera', [[60, 10]], 10)
    const id2 = await sesion(new Date(2026, 10, 3, 9), 'Segunda', [[70, 8]], 40)
    renderizarEn(`/historial/${id2}/editar`)
    await u.type(await screen.findByLabelText('Notas'), 'Nota')
    await u.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText('2 récords nuevos')).toBeInTheDocument()
    expect((await db.entrenamientos.get(id2))?.inicio).toBe(new Date(2026, 10, 3, 9, 0, 40).getTime())
  })

  it('no permite dejar el entrenamiento sin series al editar', async () => {
    const u = userEvent.setup()
    const id = await sesion(new Date(2026, 10, 3, 9), 'Día A', [[60, 10]])
    renderizarEn(`/historial/${id}/editar`)
    await u.click(await screen.findByRole('button', { name: 'Quitar serie 1 de Hip thrust con barra' }))
    await u.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Tiene que quedar al menos una serie')
  })

  it('récords personales, detalle del ejercicio y resumen al terminar', async () => {
    await sesion(new Date(2026, 9, 28, 9), 'Día A', [[60, 10]])
    const id2 = await sesion(new Date(2026, 10, 3, 9), 'Día A', [[70, 8]])

    renderizarEn('/records')
    const tarjeta = within(await screen.findByRole('link', { name: /Hip thrust con barra/ }))
    expect(tarjeta.getByText('70 kg × 8')).toBeInTheDocument()
    expect(tarjeta.getByText('88,7 kg')).toBeInTheDocument()
    expect(tarjeta.getByText('60 × 10 · 600 kg')).toBeInTheDocument()
    expect(tarjeta.getAllByText('03/11/2026')).toHaveLength(2)

    renderizarEn(`/ejercicios/${hip}`)
    expect(await screen.findByText('Tus récords')).toBeInTheDocument()
    const sesiones = within(screen.getByRole('list', { name: 'Últimas sesiones' }))
    expect(sesiones.getAllByRole('listitem')).toHaveLength(2)
    expect(sesiones.getByText('70 × 8')).toBeInTheDocument()

    renderizarEn(`/entrenamiento/${id2}/resumen`)
    expect(await screen.findByText('¡Entrenamiento completado!')).toBeInTheDocument()
    expect(screen.getByText('2 récords nuevos')).toBeInTheDocument()
  })
})
