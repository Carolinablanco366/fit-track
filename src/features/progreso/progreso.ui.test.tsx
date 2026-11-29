import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { idBiblioteca, sincronizarBiblioteca } from '../../db/biblioteca/sincronizar'
import { db } from '../../db/db'
import { agregarEjerciciosASesion, completarSerie, iniciarEntrenamiento, seriesDe, terminarEntrenamiento } from '../../db/entrenamientos'
import { renderizarEn } from '../../test/renderizar'

const hip = idBiblioteca('hip-thrust-barra')
const remo = idBiblioteca('remo-mancuerna')
const HOY = new Date(2026, 10, 29, 20) // domingo

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(HOY)
  await db.delete()
  await db.open()
  await sincronizarBiblioteca()
})
afterEach(() => vi.useRealTimers())

async function sesion(fecha: Date, valores: Array<[string, number, number]>) {
  vi.setSystemTime(fecha)
  const e = await iniciarEntrenamiento({})
  await agregarEjerciciosASesion(e.id, [...new Set(valores.map((v) => v[0]))])
  const series = await seriesDe(e.id)
  const usadas = new Set<string>()
  for (const [ej, peso, reps] of valores) {
    const s = series.find((x) => x.ejercicioId === ej && !usadas.has(x.id))!
    usadas.add(s.id)
    await completarSerie(s.id, { pesoKg: peso, reps }, 0)
  }
  vi.setSystemTime(new Date(fecha.getTime() + 45 * 60_000))
  await terminarEntrenamiento(e.id)
  vi.setSystemTime(HOY)
}

async function cargarDatos() {
  await sesion(new Date(2026, 10, 3, 9), [[hip, 60, 10], [hip, 60, 10]])
  await sesion(new Date(2026, 10, 10, 9), [[hip, 65, 10], [remo, 20, 12]])
  await sesion(new Date(2026, 10, 24, 9), [[hip, 70, 8], [hip, 70, 8]])
  await sesion(new Date(2026, 10, 26, 9), [[hip, 75, 6], [remo, 22, 10]])
}

describe('Progreso', () => {
  it('resumen, volumen, fuerza y grupos del período, con vista de tabla', async () => {
    const u = userEvent.setup()
    await cargarDatos()
    renderizarEn('/progreso')

    // Por defecto: últimas 4 semanas
    expect(await screen.findByText('Resumen de las últimas 4 semanas')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Mes' })).toHaveAttribute('aria-checked', 'true')
    const volumen = within(screen.getByRole('region', { name: 'Volumen' }))
    expect(volumen.getByText('3.880 kg en las últimas 4 semanas')).toBeInTheDocument()

    // Tabla del volumen por semana
    await u.click(volumen.getByRole('button', { name: 'Ver volumen como tabla' }))
    const filas = within(volumen.getByRole('table')).getAllByRole('row').map((f) => f.textContent)
    expect(filas).toEqual([
      'SemanaVolumen',
      'Semana del 2/111.200 kg',
      'Semana del 9/11890 kg',
      'Semana del 16/110 kg',
      'Semana del 23/111.790 kg',
    ])
    await u.click(volumen.getByRole('button', { name: 'Ver volumen como gráfico' }))
    // Tocar una barra muestra su detalle
    await u.click(volumen.getByTestId('barra-3'))
    const detalle = within(volumen.getByRole('status'))
    expect(detalle.getByText('Semana del 23/11')).toBeInTheDocument()
    expect(detalle.getByText('1.790 kg')).toBeInTheDocument()
    // Tocar de nuevo (como en el iPhone) no lo cierra.
    await u.click(volumen.getByTestId('barra-3'))
    expect(volumen.getByRole('status')).toBeInTheDocument()

    // Fuerza: el ejercicio más entrenado por defecto, peso máximo por sesión
    const fuerza = within(screen.getByRole('region', { name: 'Fuerza' }))
    expect(fuerza.getByRole('button', { name: 'Ejercicio: Hip thrust con barra. Cambiar' })).toBeInTheDocument()
    expect(fuerza.getByText('+15 kg en las últimas 4 semanas')).toBeInTheDocument()
    await u.click(fuerza.getByRole('radio', { name: '1RM est.' }))
    await u.click(fuerza.getByRole('button', { name: 'Ver fuerza como tabla' }))
    await waitFor(() =>
      expect(within(fuerza.getByRole('table')).getAllByRole('row').map((f) => f.textContent)).toEqual([
        'Sesión1RM est.',
        'Mar 3 nov80 kg',
        'Mar 10 nov86,7 kg',
        'Mar 24 nov88,7 kg',
        'Jue 26 nov90 kg',
      ]),
    )

    // Grupos musculares
    const grupos = within(screen.getByRole('region', { name: 'Grupos musculares' }))
    expect(grupos.getByText('Glúteos y piernas: 75 % de tus series')).toBeInTheDocument()
    const barras = within(grupos.getByRole('list', { name: 'Series por grupo muscular' })).getAllByRole('listitem')
    expect(barras.map((b) => b.textContent)).toEqual(['Glúteos6', 'Espalda2'])
  })

  it('cambia de período y de ejercicio', async () => {
    const u = userEvent.setup()
    await cargarDatos()
    renderizarEn('/progreso')
    await screen.findByText('Resumen de las últimas 4 semanas')

    // Elegir una barra y cambiar de período reinicia la selección.
    const volumen = within(screen.getByRole('region', { name: 'Volumen' }))
    await u.click(volumen.getByTestId('barra-3'))
    expect(volumen.getByRole('status')).toHaveTextContent('Semana del 23/11')
    await u.click(screen.getByRole('radio', { name: 'Semana' }))
    expect(await screen.findByText('Resumen de esta semana')).toBeInTheDocument()
    expect(volumen.getByRole('status')).toHaveTextContent('Tocá una barra para ver el detalle')
    expect(within(screen.getByRole('region', { name: 'Volumen' })).getByText('1.790 kg en esta semana')).toBeInTheDocument()
    // Tocar la barra del jueves dos veces mantiene el detalle abierto (comportamiento táctil).
    expect(screen.getByText('Variación vs. semana pasada')).toBeInTheDocument()

    await u.click(screen.getByRole('radio', { name: 'Año' }))
    expect(await screen.findByText('Resumen de los últimos 12 meses')).toBeInTheDocument()

    const fuerza = within(screen.getByRole('region', { name: 'Fuerza' }))
    await u.click(fuerza.getByRole('button', { name: /Ejercicio: Hip thrust con barra/ }))
    const hoja = within(await screen.findByRole('dialog', { name: 'Elegí un ejercicio' }))
    await u.type(hoja.getByRole('searchbox'), 'remo')
    await u.click(hoja.getByRole('button', { name: /Remo con mancuerna a una mano/ }))
    expect(await fuerza.findByRole('button', { name: /Ejercicio: Remo con mancuerna a una mano/ })).toBeInTheDocument()
    expect(fuerza.getByText('+2 kg en los últimos 12 meses')).toBeInTheDocument()
  })

  it('sin entrenamientos muestra un mensaje y los accesos', async () => {
    renderizarEn('/progreso')
    expect(await screen.findByText('Tus gráficos aparecen acá')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Historial/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Récords personales/ })).toBeInTheDocument()
  })
})
