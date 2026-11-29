import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { idBiblioteca, sincronizarBiblioteca } from '../../db/biblioteca/sincronizar'
import { db } from '../../db/db'
import {
  agregarEjerciciosASesion,
  completarSerie,
  iniciarEntrenamiento,
  seriesDe,
  terminarEntrenamiento,
} from '../../db/entrenamientos'
import { actualizarPrescripcion, agregarDia, agregarEjerciciosAlDia, crearRutina } from '../../db/rutinas'
import { renderizarEn } from '../../test/renderizar'

const hip = idBiblioteca('hip-thrust-barra')
const plancha = idBiblioteca('plancha')

beforeEach(async () => {
  await db.delete()
  await db.open()
  await sincronizarBiblioteca()
})

async function prepararRutina() {
  const rutina = await crearRutina({ nombre: 'Glúteos' })
  const dia = await agregarDia(rutina.id, { nombre: 'Día A · Glúteos', grupos: ['gluteos'] })
  await agregarEjerciciosAlDia(dia.id, [hip, plancha])
  const item = (await db.ejerciciosDia.where('ejercicioId').equals(hip).first())!
  await actualizarPrescripcion(item.id, { series: 4, repsMin: 6, repsMax: 10, descansoSeg: 120 })
  // Entrenamiento anterior: hip thrust 60 × 10, 60 × 9.
  const previo = await iniciarEntrenamiento({})
  await agregarEjerciciosASesion(previo.id, [hip])
  const s = await seriesDe(previo.id)
  await completarSerie(s[0]!.id, { pesoKg: 60, reps: 10 }, 0)
  await completarSerie(s[1]!.id, { pesoKg: 60, reps: 9 }, 0)
  await terminarEntrenamiento(previo.id)
  return { rutina, dia }
}

const tarjeta = (nombre: string) => within(screen.getByRole('region', { name: nombre }))

describe('Modo entrenamiento', () => {
  it('registra series con valores anteriores, descanso, terminar y resumen', async () => {
    const u = userEvent.setup()
    await prepararRutina()
    renderizarEn('/entrenar')

    expect(await screen.findByText('Sugerido para hoy')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Empezar' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Día A · Glúteos' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).not.toBeInTheDocument()

    const hipT = tarjeta('Hip thrust con barra')
    expect(hipT.getByText('Objetivo 4 × 6–10 · Descanso 2 min')).toBeInTheDocument()
    expect(hipT.getByLabelText('Anterior: 60 × 10')).toBeInTheDocument()
    expect(hipT.getByLabelText('Peso serie 1 (kg)')).toHaveAttribute('placeholder', '60')
    expect(hipT.getByLabelText('Repeticiones serie 1')).toHaveAttribute('placeholder', '10')

    // Serie 1 sin escribir nada: toma los valores de la vez anterior e inicia el descanso.
    await u.click(hipT.getByRole('button', { name: 'Completar serie 1' }))
    expect(await screen.findByRole('region', { name: 'Descanso' })).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: '' }).textContent).toMatch(/^(2:00|1:59)$/)
    await u.click(screen.getByRole('button', { name: 'Saltar' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Descanso' })).not.toBeInTheDocument())

    // Serie 2 con valores propios y coma decimal.
    await u.type(hipT.getByLabelText('Peso serie 2 (kg)'), '62,5')
    await u.type(hipT.getByLabelText('Repeticiones serie 2'), '8')
    await u.click(hipT.getByRole('button', { name: 'Completar serie 2' }))
    await waitFor(() => expect(hipT.getByRole('button', { name: 'Desmarcar serie 2' })).toBeInTheDocument())

    // Serie 3 sin dato anterior de peso: avisa y no se completa.
    await u.click(hipT.getByRole('button', { name: 'Completar serie 3' }))
    expect(await screen.findByText('Indicá peso y repeticiones')).toBeInTheDocument()
    expect(hipT.getByRole('button', { name: 'Completar serie 3' })).toHaveAttribute('aria-pressed', 'false')

    // Plancha: por tiempo, toma el objetivo de 30 s.
    const planchaT = tarjeta('Plancha frontal')
    expect(planchaT.getByLabelText('Segundos serie 1')).toHaveAttribute('placeholder', '30')
    await u.click(planchaT.getByRole('button', { name: 'Completar serie 1' }))
    await waitFor(() => expect(planchaT.getByRole('button', { name: 'Desmarcar serie 1' })).toBeInTheDocument())

    // Agregar y marcar una serie de calentamiento.
    await u.click(hipT.getByRole('button', { name: 'Agregar serie' }))
    await waitFor(() => expect(hipT.getByLabelText('Peso serie 5 (kg)')).toBeInTheDocument())
    await u.click(hipT.getByRole('button', { name: 'Opciones de la serie 5' }))
    await u.click(within(await screen.findByRole('dialog', { name: 'Serie 5' })).getByRole('button', { name: /Quitar serie/ }))
    await waitFor(() => expect(hipT.queryByLabelText('Peso serie 5 (kg)')).not.toBeInTheDocument())

    const entrenamiento = (await db.entrenamientos.where('estado').equals('en-curso').first())!
    const guardadas = (await seriesDe(entrenamiento.id)).filter((s) => s.completadaEn)
    expect(guardadas.map((s) => [s.pesoKg, s.reps, s.duracionSeg])).toEqual([
      [60, 10, undefined],
      [62.5, 8, undefined],
      [undefined, undefined, 30],
    ])

    // Terminar
    await u.click(screen.getByRole('button', { name: 'Terminar' }))
    const hoja = await screen.findByRole('dialog', { name: 'Terminar entrenamiento' })
    expect(hoja).toHaveTextContent('Completaste 3 de 7 series. Las series sin completar no se guardan.')
    await u.type(within(hoja).getByLabelText('Notas'), 'Muy buena energía')
    await u.click(within(hoja).getByRole('button', { name: 'Terminar y guardar' }))

    expect(await screen.findByText('¡Entrenamiento completado!')).toBeInTheDocument()
    expect(screen.getByText('1.100 kg')).toBeInTheDocument()
    expect(screen.getByText('Muy buena energía')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Ejercicios realizados' })).getByText('60 × 10 · 62,5 × 8')).toBeInTheDocument()
    expect((await db.entrenamientos.get(entrenamiento.id))?.estado).toBe('terminado')
    expect(await db.series.where('entrenamientoId').equals(entrenamiento.id).count()).toBe(3)
  })

  it('retoma un entrenamiento en curso después de cerrar la app', async () => {
    const u = userEvent.setup()
    await prepararRutina()
    const e = await iniciarEntrenamiento({})
    await agregarEjerciciosASesion(e.id, [hip])
    const [s1] = await seriesDe(e.id)
    await completarSerie(s1!.id, { pesoKg: 70, reps: 6 }, 90)

    // "Reabrir" la app en el inicio.
    renderizarEn('/')
    expect(await screen.findByText('Entrenamiento en curso')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Entrenar (entrenamiento en curso)' })).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Entrenamiento libre' })).toBeInTheDocument()
    const hipT = tarjeta('Hip thrust con barra')
    expect(hipT.getByLabelText('Peso serie 1 (kg)')).toHaveValue('70')
    expect(hipT.getByRole('button', { name: 'Desmarcar serie 1' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Descanso' })).toBeInTheDocument()
    cleanup()

    // La pestaña Entrenar ofrece continuar en lugar de empezar otro.
    renderizarEn('/entrenar')
    expect(await screen.findByText('Entrenamiento en curso')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Empezar' })).not.toBeInTheDocument()
  })

  it('entrenamiento libre: agregar ejercicios, no terminar vacío y descartar', async () => {
    const u = userEvent.setup()
    const { router } = renderizarEn('/entrenar')
    await u.click(await screen.findByRole('button', { name: 'Entrenamiento libre' }))
    expect(await screen.findByText('Agregá tu primer ejercicio')).toBeInTheDocument()

    await u.click(screen.getByRole('button', { name: 'Agregar ejercicio' }))
    const lista = within(await screen.findByRole('list', { name: 'Ejercicios disponibles' }))
    await u.click(lista.getByRole('button', { name: /^Hip thrust con barra/ }))
    await u.click(screen.getByRole('button', { name: 'Agregar 1 ejercicio' }))
    expect(await screen.findByRole('region', { name: 'Hip thrust con barra' })).toBeInTheDocument()

    await u.click(screen.getByRole('button', { name: 'Terminar' }))
    let hoja = await screen.findByRole('dialog', { name: 'Terminar entrenamiento' })
    await u.click(within(hoja).getByRole('button', { name: 'Terminar y guardar' }))
    expect(await within(hoja).findByRole('alert')).toHaveTextContent('Completá al menos una serie o descartá el entrenamiento')

    await u.click(within(hoja).getByRole('button', { name: 'Descartar entrenamiento' }))
    hoja = await screen.findByRole('dialog', { name: '¿Descartar el entrenamiento?' })
    await u.click(within(hoja).getByRole('button', { name: 'Sí, descartar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrenar'))
    expect(await db.entrenamientos.count()).toBe(0)
    expect(await db.series.count()).toBe(0)
  })
})
