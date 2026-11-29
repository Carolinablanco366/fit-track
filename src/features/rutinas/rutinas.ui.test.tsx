import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { sincronizarBiblioteca } from '../../db/biblioteca/sincronizar'
import { db } from '../../db/db'
import { renderizarEn } from '../../test/renderizar'

beforeEach(async () => {
  await db.delete()
  await db.open()
  await sincronizarBiblioteca()
})

const dialogo = (nombre: string) => screen.findByRole('dialog', { name: nombre })
const filasDia = () =>
  within(screen.getByRole('list', { name: 'Ejercicios del día' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent)

describe('Rutinas', () => {
  it('flujo completo: crear rutina, día, ejercicios, ajustar, ordenar, quitar, duplicar y eliminar', async () => {
    const u = userEvent.setup()
    const { router } = renderizarEn('/rutinas')

    // Rutina
    expect(await screen.findByText('Todavía no tenés rutinas')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Crear rutina' }))
    let hoja = await dialogo('Nueva rutina')
    await u.type(within(hoja).getByLabelText('Nombre de la rutina'), 'Glúteos 4 días')
    await u.click(within(hoja).getByRole('button', { name: 'Crear rutina' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Glúteos 4 días' })).toBeInTheDocument()
    expect(screen.getByText('Rutina activa')).toBeInTheDocument()
    const rutina = (await db.rutinas.toArray())[0]!
    expect(rutina.activa).toBe(true)

    // Día con grupos y días de la semana
    await u.click(screen.getByRole('button', { name: 'Agregar día' }))
    hoja = await dialogo('Nuevo día')
    expect(within(hoja).getByLabelText('Nombre del día')).toHaveValue('Día A')
    await u.clear(within(hoja).getByLabelText('Nombre del día'))
    await u.type(within(hoja).getByLabelText('Nombre del día'), 'Día A · Glúteos')
    await u.click(within(hoja).getByRole('button', { name: 'Glúteos' }))
    await u.click(within(hoja).getByRole('button', { name: 'Isquiotibiales' }))
    await u.click(within(hoja).getByRole('button', { name: 'Lun' }))
    await u.click(within(hoja).getByRole('button', { name: 'Jue' }))
    await u.click(within(hoja).getByRole('button', { name: 'Agregar día' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Día A · Glúteos' })).toBeInTheDocument()
    expect(screen.getByText('Lun · Jue')).toBeInTheDocument()

    // Selector: arranca filtrado por los grupos del día
    await u.click(screen.getByRole('button', { name: 'Agregar ejercicios' }))
    expect(await screen.findByRole('button', { name: 'Grupos del día' })).toHaveAttribute('aria-pressed', 'true')
    const disponibles = within(screen.getByRole('list', { name: 'Ejercicios disponibles' }))
    for (const fila of disponibles.getAllByRole('button')) {
      expect(fila.textContent).toMatch(/Glúteos|Isquiotibiales|Abductores/)
    }
    // Día de pierna: las abducciones aparecen aunque no se haya marcado Abductores.
    expect(disponibles.getByRole('button', { name: /^Abducción de cadera en máquina/ })).toBeInTheDocument()
    await u.click(disponibles.getByRole('button', { name: /^Hip thrust con barra/ }))
    await u.click(disponibles.getByRole('button', { name: /^Sentadilla búlgara/ }))
    await u.click(disponibles.getByRole('button', { name: /^Curl femoral tumbado/ }))
    await u.click(screen.getByRole('button', { name: 'Agregar 3 ejercicios' }))

    await screen.findByRole('list', { name: 'Ejercicios del día' })
    expect(filasDia()).toEqual([
      expect.stringContaining('Hip thrust con barra3 × 8–12 · Descanso 1 min 30 s'),
      expect.stringContaining('Sentadilla búlgara'),
      expect.stringContaining('Curl femoral tumbado'),
    ])

    // Ajustar series y repeticiones
    await u.click(screen.getByRole('button', { name: /^1Hip thrust con barra/ }))
    hoja = await dialogo('Hip thrust con barra')
    await u.click(within(hoja).getAllByRole('button', { name: 'Sumar 1' })[0]!) // series 3 → 4
    const repsMin = within(hoja).getByLabelText('Reps mín.')
    await u.clear(repsMin)
    await u.type(repsMin, '6{Enter}')
    await u.type(within(hoja).getByLabelText('Notas'), 'Pausa arriba')
    await u.click(within(hoja).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(filasDia()[0]).toContain('4 × 6–12 · Descanso 1 min 30 s'))
    expect(filasDia()[0]).toContain('Pausa arriba')

    // Validación: mínimo mayor que máximo
    await u.click(screen.getByRole('button', { name: /^2Sentadilla búlgara/ }))
    hoja = await dialogo('Sentadilla búlgara')
    const min2 = within(hoja).getByLabelText('Reps mín.')
    await u.clear(min2)
    await u.type(min2, '20{Enter}')
    await u.click(within(hoja).getByRole('button', { name: 'Guardar' }))
    expect(await within(hoja).findByRole('alert')).toHaveTextContent('El mínimo de repeticiones no puede superar al máximo')
    await u.click(within(hoja).getByRole('button', { name: 'Cerrar' }))

    // Ordenar
    await u.click(screen.getByRole('button', { name: 'Ordenar' }))
    await u.click(screen.getByRole('button', { name: 'Bajar Hip thrust con barra' }))
    await waitFor(() => expect(filasDia()[0]).toContain('Sentadilla búlgara'))
    expect(screen.getByRole('button', { name: 'Subir Sentadilla búlgara' })).toBeDisabled()
    await u.click(screen.getByRole('button', { name: 'Listo' }))

    // Quitar del día
    await u.click(screen.getByRole('button', { name: /^3Curl femoral tumbado/ }))
    hoja = await dialogo('Curl femoral tumbado')
    await u.click(within(hoja).getByRole('button', { name: 'Quitar del día' }))
    await waitFor(() => expect(filasDia()).toHaveLength(2))

    // Ya agregados aparecen deshabilitados en el selector
    await u.click(screen.getByRole('button', { name: 'Agregar ejercicios' }))
    expect(await screen.findByRole('button', { name: /^Hip thrust con barraYa está en este día/ })).toBeDisabled()

    // Volver a la rutina: resumen del día
    await router.navigate(`/rutinas/${rutina.id}`)
    expect(await screen.findByText('2 ejercicios · Lun · Jue')).toBeInTheDocument()
    expect(screen.getByText('Sentadilla búlgara y Hip thrust con barra')).toBeInTheDocument()

    // Duplicar
    await u.click(screen.getByRole('button', { name: 'Opciones de la rutina' }))
    await u.click(within(await dialogo('Opciones de la rutina')).getByRole('button', { name: 'Duplicar rutina' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Glúteos 4 días (copia)' })).toBeInTheDocument()
    expect(await db.rutinas.count()).toBe(2)
    expect(await db.ejerciciosDia.count()).toBe(4)

    // Eliminar la copia
    await u.click(screen.getByRole('button', { name: 'Opciones de la rutina' }))
    await u.click(within(await dialogo('Opciones de la rutina')).getByRole('button', { name: 'Eliminar rutina' }))
    await u.click(within(await dialogo('¿Eliminar esta rutina?')).getByRole('button', { name: 'Sí, eliminar rutina' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/rutinas'))
    expect(await db.rutinas.count()).toBe(1)
    expect(await db.ejerciciosDia.count()).toBe(2)
    expect(await screen.findByRole('list', { name: 'Mis rutinas' })).toHaveTextContent('Glúteos 4 días')
  })

  it('renombra la rutina, cambia la activa y elimina un día', async () => {
    const u = userEvent.setup()
    const { crearRutina, agregarDia } = await import('../../db/rutinas')
    const a = await crearRutina({ nombre: 'Rutina uno' })
    const b = await crearRutina({ nombre: 'Rutina dos' })
    const dia = await agregarDia(b.id, { nombre: 'Día A', grupos: ['espalda'] })
    renderizarEn(`/rutinas/${b.id}`)

    await u.click(await screen.findByRole('button', { name: 'Opciones de la rutina' }))
    await u.click(within(await dialogo('Opciones de la rutina')).getByRole('button', { name: /Usar como rutina activa/ }))
    await waitFor(async () => expect((await db.rutinas.get(b.id))?.activa).toBe(true))
    expect((await db.rutinas.get(a.id))?.activa).toBe(false)

    await u.click(screen.getByRole('button', { name: 'Opciones de la rutina' }))
    await u.click(within(await dialogo('Opciones de la rutina')).getByRole('button', { name: 'Editar nombre y notas' }))
    const hoja = await dialogo('Editar rutina')
    await u.clear(within(hoja).getByLabelText('Nombre de la rutina'))
    await u.type(within(hoja).getByLabelText('Nombre de la rutina'), 'Espalda y hombros')
    await u.type(within(hoja).getByLabelText('Notas'), 'Bloque de 6 semanas')
    await u.click(within(hoja).getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Espalda y hombros' })).toBeInTheDocument()
    expect(screen.getByText('Bloque de 6 semanas')).toBeInTheDocument()

    await u.click(screen.getByRole('link', { name: /Día A/ }))
    await u.click(await screen.findByRole('button', { name: 'Editar día' }))
    const hojaDia = await dialogo('Editar día')
    await u.click(within(hojaDia).getByRole('button', { name: 'Eliminar día' }))
    await u.click(within(hojaDia).getByRole('button', { name: 'Sí, eliminar día' }))
    expect(await screen.findByText('Agregá el primer día')).toBeInTheDocument()
    expect(await db.diasRutina.get(dia.id)).toBeUndefined()
  })
})
