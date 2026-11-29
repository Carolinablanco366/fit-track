import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { obtenerAjustes } from '../../db/ajustes'
import { idBiblioteca, sincronizarBiblioteca } from '../../db/biblioteca/sincronizar'
import { db } from '../../db/db'
import { agregarEjerciciosASesion, completarSerie, iniciarEntrenamiento, seriesDe, terminarEntrenamiento } from '../../db/entrenamientos'
import { agregarDia, agregarEjerciciosAlDia, crearRutina } from '../../db/rutinas'
import { renderizarEn } from '../../test/renderizar'
import { mensajeDelDia } from './mensajes'

const hip = idBiblioteca('hip-thrust-barra')
const HOY = new Date(2026, 10, 29, 20) // domingo

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(HOY)
  await db.delete()
  await db.open()
  await sincronizarBiblioteca()
})
afterEach(() => vi.useRealTimers())

async function sesionEl(fecha: Date, peso: number) {
  vi.setSystemTime(fecha)
  const e = await iniciarEntrenamiento({})
  await agregarEjerciciosASesion(e.id, [hip])
  const [s] = await seriesDe(e.id)
  await completarSerie(s!.id, { pesoKg: peso, reps: 10 }, 0)
  vi.setSystemTime(new Date(fecha.getTime() + 50 * 60_000))
  await terminarEntrenamiento(e.id)
  vi.setSystemTime(HOY)
}

describe('Inicio', () => {
  it('muestra mensaje del día, objetivo, racha, semana, indicadores, próximo y último récord', async () => {
    const u = userEvent.setup()
    // Semana pasada: 5 días (cumple). Esta semana: lunes y jueves.
    for (const d of [16, 17, 18, 19, 20]) await sesionEl(new Date(2026, 10, d, 9), 60)
    await sesionEl(new Date(2026, 10, 23, 9), 70)
    await sesionEl(new Date(2026, 10, 26, 9), 65)
    const rutina = await crearRutina({ nombre: 'Glúteos y piernas' })
    const dia = await agregarDia(rutina.id, { nombre: 'Día A · Glúteos', grupos: ['gluteos'] })
    await agregarEjerciciosAlDia(dia.id, [hip, idBiblioteca('sentadilla-bulgara')])

    const { router } = renderizarEn('/')
    expect(within(await screen.findByRole('region', { name: 'Mensaje del día' })).getByText(mensajeDelDia(HOY))).toBeInTheDocument()

    const objetivo = within(await screen.findByRole('region', { name: 'Objetivo semanal' }))
    expect(objetivo.getByText('2/5')).toBeInTheDocument()
    expect(objetivo.getByText('Meta: 5–6 días')).toBeInTheDocument()
    expect(objetivo.getByText('Te faltan 3 días para tu objetivo.')).toBeInTheDocument()
    expect(objetivo.getByText('Racha de 1 semana')).toBeInTheDocument()

    const semana = within(screen.getByRole('list', { name: 'Días entrenados esta semana' }))
    expect(semana.getByLabelText('lunes: entrenaste')).toBeInTheDocument()
    expect(semana.getByLabelText('jueves: entrenaste')).toBeInTheDocument()
    expect(semana.getByLabelText('martes: sin entrenamiento')).toBeInTheDocument()
    expect(semana.getByLabelText('domingo (hoy): sin entrenamiento')).toBeInTheDocument()

    // Volumen: 700 + 650 = 1.350 kg vs 3.000 kg la semana pasada → −55 %
    expect(screen.getByText('1.350')).toBeInTheDocument()
    expect(screen.getByText('-55 %')).toBeInTheDocument()

    const ultimo = within(screen.getByRole('region', { name: 'Último récord' }))
    expect(ultimo.getByText('Hip thrust con barra · 70 kg × 10')).toBeInTheDocument()

    const proximo = within(screen.getByRole('region', { name: 'Próximo entrenamiento' }))
    expect(proximo.getByText('Día A · Glúteos')).toBeInTheDocument()
    expect(proximo.getByText('Glúteos y piernas · 2 ejercicios (recomendado 4–6)')).toBeInTheDocument()
    await u.click(proximo.getByRole('button', { name: 'Empezar' }))
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/entrenamiento\//))
  })

  it('objetivo cumplido y semana perfecta', async () => {
    for (const d of [23, 24, 25, 26, 27]) await sesionEl(new Date(2026, 10, d, 9), 60)
    renderizarEn('/')
    const objetivo = within(await screen.findByRole('region', { name: 'Objetivo semanal' }))
    expect(objetivo.getByText('¡Objetivo cumplido! Con 6 días es semana perfecta.')).toBeInTheDocument()
    expect(objetivo.getByText('Racha de 1 semana')).toBeInTheDocument()
    await sesionEl(new Date(2026, 10, 28, 9), 60)
    expect(await objetivo.findByText('¡Semana perfecta! Cumpliste todo lo que te propusiste.')).toBeInTheDocument()
  })

  it('sin entrenamientos invita a empezar y a crear la rutina', async () => {
    renderizarEn('/')
    expect(await screen.findByText('Tu primera semana empieza hoy')).toBeInTheDocument()
    expect(screen.getByText('Tu racha empieza esta semana')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Crear rutina' })).toBeInTheDocument()
  })
})

describe('Ajustes y recomendación por día', () => {
  it('cambia el objetivo semanal y lo refleja en Inicio', async () => {
    const u = userEvent.setup()
    await sesionEl(new Date(2026, 10, 23, 9), 60)
    await sesionEl(new Date(2026, 10, 24, 9), 60)
    const { router } = renderizarEn('/ajustes')
    const dias = within(await screen.findByRole('group', { name: 'Días de entrenamiento por semana' }))
    for (let i = 0; i < 3; i++) await u.click(dias.getAllByRole('button', { name: 'Restar 1' })[0]!)
    await waitFor(async () => expect((await obtenerAjustes()).objetivoSemanal).toEqual({ min: 2, max: 6 }))
    // El máximo no puede quedar por debajo del mínimo
    for (let i = 0; i < 5; i++) await u.click(dias.getAllByRole('button', { name: 'Restar 1' })[1]!)
    await waitFor(async () => expect((await obtenerAjustes()).objetivoSemanal).toEqual({ min: 1, max: 1 }))
    for (let i = 0; i < 2; i++) await u.click(dias.getAllByRole('button', { name: 'Sumar 1' })[0]!)
    await waitFor(async () => expect((await obtenerAjustes()).objetivoSemanal).toEqual({ min: 3, max: 3 }))

    await router.navigate('/')
    const objetivo = within(await screen.findByRole('region', { name: 'Objetivo semanal' }))
    expect(objetivo.getByText('2/3')).toBeInTheDocument()
    expect(objetivo.getByText('Te falta 1 día para tu objetivo.')).toBeInTheDocument()
  })

  it('el día de rutina muestra la recomendación de 4 a 6 ejercicios', async () => {
    const rutina = await crearRutina({ nombre: 'Rutina' })
    const dia = await agregarDia(rutina.id, { nombre: 'Día A', grupos: ['gluteos'] })
    await agregarEjerciciosAlDia(dia.id, [hip, idBiblioteca('sentadilla-bulgara')])
    renderizarEn(`/rutinas/${rutina.id}/dias/${dia.id}`)
    expect(await screen.findByText('Te recomendamos entre 4 y 6 ejercicios por día: faltan 2.')).toBeInTheDocument()
    await agregarEjerciciosAlDia(dia.id, [idBiblioteca('abduccion-maquina'), idBiblioteca('curl-femoral-tumbado')])
    expect(await screen.findByText('4 ejercicios: dentro de tu recomendación de 4–6')).toBeInTheDocument()
  })
})
