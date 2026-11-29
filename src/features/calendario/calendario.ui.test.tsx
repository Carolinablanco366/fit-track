import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { idBiblioteca, sincronizarBiblioteca } from '../../db/biblioteca/sincronizar'
import { registrarPeso } from '../../db/cuerpo'
import { db } from '../../db/db'
import { agregarEjerciciosASesion, completarSerie, iniciarEntrenamiento, seriesDe, terminarEntrenamiento } from '../../db/entrenamientos'
import { guardarHabitos } from '../../db/habitos'
import { renderizarEn } from '../../test/renderizar'

const hip = idBiblioteca('hip-thrust-barra')
const HOY = new Date(2026, 10, 29, 20)

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(HOY)
  await db.delete()
  await db.open()
  await sincronizarBiblioteca()
})
afterEach(() => vi.useRealTimers())

async function sesion(fecha: Date, titulo: string, series: number, peso: number) {
  vi.setSystemTime(fecha)
  const e = await iniciarEntrenamiento({})
  await agregarEjerciciosASesion(e.id, [hip])
  for (let i = 3; i < series; i++) {
    const { agregarSerie } = await import('../../db/entrenamientos')
    await agregarSerie(e.id, hip)
  }
  for (const s of await seriesDe(e.id)) await completarSerie(s.id, { pesoKg: peso, reps: 10 }, 0)
  vi.setSystemTime(new Date(fecha.getTime() + 50 * 60_000))
  await terminarEntrenamiento(e.id)
  await db.entrenamientos.update(e.id, { titulo })
  vi.setSystemTime(HOY)
  return e.id
}

const celda = (texto: RegExp) => screen.getByRole('button', { name: texto })

describe('Calendario', () => {
  it('muestra la actividad del mes, el resumen y el detalle de cada día', async () => {
    const u = userEvent.setup()
    await sesion(new Date(2026, 9, 28, 9), 'Octubre', 3, 60)
    await sesion(new Date(2026, 10, 3, 9), 'Día A mañana', 8, 60)
    await sesion(new Date(2026, 10, 3, 18), 'Día A tarde', 5, 60)
    await sesion(new Date(2026, 10, 10, 9), 'Día B', 4, 65)
    await registrarPeso({ fecha: '2026-11-15', pesoKg: 62.4 })
    await guardarHabitos('2026-11-10', { aguaMl: 2000, energia: 4, nota: 'Mucha energía' })

    renderizarEn('/calendario')
    expect(await screen.findByRole('heading', { name: 'Noviembre 2026' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeDisabled()

    // Celdas con nivel y descripción accesible
    await waitFor(() => expect(celda(/^Martes, 3 de noviembre, 2 entrenamientos, 13 series$/)).toHaveClass('bg-malva'))
    expect(celda(/^Martes, 10 de noviembre, 1 entrenamiento, 4 series, con registros/)).toHaveClass('bg-malva-50')
    expect(celda(/^Domingo, 15 de noviembre, sin entrenamiento, con registros/)).toBeInTheDocument()

    // Resumen del mes
    const resumen = within(screen.getByRole('region', { name: 'Resumen del mes' }))
    expect(resumen.getByText('Días').nextSibling).toHaveTextContent('2')
    expect(resumen.getByText('Series').nextSibling).toHaveTextContent('17')
    expect(resumen.getByText('Récords').nextSibling).toHaveTextContent('3')

    // Por defecto se ve hoy (día sin entrenamiento)
    expect(screen.getByText('Día de descanso: sin entrenamientos registrados.')).toBeInTheDocument()

    // Tocar el 10: entrenamiento con récords, hábitos y enlace para editarlos
    await u.click(celda(/^Martes, 10 de noviembre/))
    const detalle = within(await screen.findByRole('region', { name: 'Detalle del Martes, 10 de noviembre' }))
    expect(detalle.getByRole('link', { name: /Día B/ })).toHaveAttribute('href', expect.stringMatching(/^\/historial\//))
    expect(detalle.getByLabelText('3 récords')).toBeInTheDocument()
    expect(detalle.getByText('2 l')).toBeInTheDocument()
    expect(detalle.getByText('Alta')).toBeInTheDocument()
    expect(detalle.getByText('“Mucha energía”')).toBeInTheDocument()
    expect(detalle.getByRole('link', { name: 'Editar' })).toHaveAttribute('href', '/habitos?fecha=2026-11-10')

    // El 3 tiene dos entrenamientos en orden
    await u.click(celda(/^Martes, 3 de noviembre/))
    const lista = within(await screen.findByRole('list', { name: 'Entrenamientos del día' }))
    expect(lista.getAllByRole('link').map((l) => l.textContent?.split('5')[0])).toEqual([
      expect.stringContaining('Día A mañana'),
      expect.stringContaining('Día A tarde'),
    ])

    // Mes anterior
    await u.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(await screen.findByRole('heading', { name: 'Octubre 2026' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeEnabled()
    await waitFor(() => expect(celda(/^Miércoles, 28 de octubre, 1 entrenamiento/)).toBeInTheDocument())
    expect(screen.queryByRole('region', { name: /Detalle/ })).not.toBeInTheDocument()
  })

  it('se abre desde Inicio y desde Más', async () => {
    const u = userEvent.setup()
    const { router } = renderizarEn('/')
    await u.click(await screen.findByRole('link', { name: 'Ver calendario' }))
    expect(await screen.findByRole('heading', { name: 'Noviembre 2026' })).toBeInTheDocument()
    await router.navigate('/mas')
    await u.click(await screen.findByRole('link', { name: /Calendario/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/calendario'))
  })
})
