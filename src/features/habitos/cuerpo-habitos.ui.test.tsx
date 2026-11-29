import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { obtenerAjustes } from '../../db/ajustes'
import { registrarMedidas, registrarPeso } from '../../db/cuerpo'
import { db } from '../../db/db'
import { guardarHabitos } from '../../db/habitos'
import { renderizarEn } from '../../test/renderizar'

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 29, 20))
  await db.delete()
  await db.open()
})
afterEach(() => vi.useRealTimers())

describe('Cuerpo', () => {
  it('registra peso y medidas, muestra evolución y elimina registros', async () => {
    const u = userEvent.setup()
    renderizarEn('/cuerpo')
    await u.click(await screen.findByRole('button', { name: 'Registrar peso' }))
    let hoja = within(await screen.findByRole('dialog', { name: 'Registrar peso' }))
    const peso = hoja.getByLabelText('Peso')
    await u.clear(peso)
    await u.type(peso, '62,8{Enter}')
    await u.click(hoja.getByRole('button', { name: 'Guardar peso' }))
    const actual = within(await screen.findByRole('region', { name: 'Peso actual' }))
    expect(actual.getByText('62,8 kg', { selector: '.text-display' })).toBeInTheDocument()

    // Segundo registro en otra fecha, sumando con +
    await u.click(actual.getByRole('button', { name: 'Registrar peso' }))
    hoja = within(await screen.findByRole('dialog', { name: 'Registrar peso' }))
    fireEvent.change(hoja.getByLabelText('Fecha'), { target: { value: '2026-11-20' } })
    await u.click(hoja.getByRole('button', { name: 'Sumar 0,1' }))
    await u.click(hoja.getByRole('button', { name: 'Guardar peso' }))
    await waitFor(async () => expect(await db.pesosCorporales.count()).toBe(2))
    // El más reciente sigue siendo el actual; la evolución muestra −0,1 kg
    expect(actual.getByText('62,8 kg', { selector: '.text-display' })).toBeInTheDocument()
    const evolucion = within(screen.getByRole('region', { name: 'Evolución del peso' }))
    expect(evolucion.getByText('−0,1 kg')).toBeInTheDocument()

    // Medidas
    await u.click(screen.getByRole('button', { name: 'Registrar medidas' }))
    hoja = within(await screen.findByRole('dialog', { name: 'Registrar medidas' }))
    await u.type(hoja.getByLabelText('Cintura'), '68,5')
    await u.type(hoja.getByLabelText('Glúteos'), '98')
    await u.click(hoja.getByRole('button', { name: 'Guardar medidas' }))
    const medidas = within(await screen.findByRole('list', { name: 'Medidas actuales' }))
    expect(medidas.getByRole('button', { name: /Cintura68,5 cm/ })).toBeInTheDocument()
    expect(medidas.getByRole('button', { name: /Glúteos98 cm/ })).toBeInTheDocument()

    // Eliminar los registros del 29/11
    await u.click(screen.getByRole('button', { name: 'Eliminar registros del 29/11/2026' }))
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sí, eliminar' }))
    await waitFor(async () => expect(await db.pesosCorporales.count()).toBe(1))
    expect(await db.medidas.count()).toBe(0)
    expect(await screen.findByText('62,9 kg', { selector: '.text-display' })).toBeInTheDocument()
  })

  it('evolución de una medida elegida', async () => {
    const u = userEvent.setup()
    await registrarPeso({ fecha: '2026-11-01', pesoKg: 63 })
    await registrarMedidas({ fecha: '2026-10-01', valoresCm: { cintura: 70, muslo: 55 } })
    await registrarMedidas({ fecha: '2026-11-28', valoresCm: { cintura: 68, muslo: 56 } })
    renderizarEn('/cuerpo')
    const medidas = within(await screen.findByRole('list', { name: 'Medidas actuales' }))
    expect(medidas.getByText('−2 cm')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Evolución: Cintura' })).toBeInTheDocument()
    await u.click(medidas.getByRole('button', { name: /Muslo/ }))
    expect(await screen.findByRole('region', { name: 'Evolución: Muslo' })).toBeInTheDocument()
  })
})

describe('Hábitos', () => {
  it('agua por vasos, sueño, energía y nota del día', async () => {
    const u = userEvent.setup()
    renderizarEn('/habitos')
    const agua = within(await screen.findByRole('region', { name: 'Agua' }))
    for (let i = 0; i < 3; i++) await u.click(agua.getByRole('button', { name: 'Sumar 250 ml' }))
    await waitFor(async () => expect((await db.habitos.get('2026-11-29'))?.aguaMl).toBe(750))
    expect(await agua.findByText(/^0,75 l/)).toBeInTheDocument()
    await u.click(agua.getByRole('button', { name: 'Vaso 8' }))
    expect(await agua.findByText('¡Meta cumplida!')).toBeInTheDocument()
    expect(agua.getAllByRole('button', { pressed: true })).toHaveLength(8)
    // Tocar el último vaso lleno lo vacía
    await u.click(agua.getByRole('button', { name: 'Vaso 8 (lleno)' }))
    await waitFor(async () => expect((await db.habitos.get('2026-11-29'))?.aguaMl).toBe(1750))

    const sueno = within(screen.getByRole('region', { name: 'Sueño' }))
    await u.click(sueno.getByRole('button', { name: 'Registrar sueño' }))
    await u.click(await sueno.findByRole('button', { name: 'Restar 0,5' }))
    await waitFor(async () => expect((await db.habitos.get('2026-11-29'))?.suenoHoras).toBe(7.5))

    const energia = within(screen.getByRole('region', { name: 'Energía' }))
    await u.click(energia.getByRole('radio', { name: 'Energía alta' }))
    expect(await energia.findByText('Alta')).toBeInTheDocument()

    await u.type(screen.getByLabelText('Nota del día'), 'Día de mucho trabajo')
    await u.tab()
    await waitFor(async () =>
      expect(await db.habitos.get('2026-11-29')).toEqual({
        fecha: '2026-11-29',
        aguaMl: 1750,
        suenoHoras: 7.5,
        energia: 4,
        nota: 'Día de mucho trabajo',
      }),
    )
  })

  it('navega a días anteriores y no permite días futuros', async () => {
    const u = userEvent.setup()
    await guardarHabitos('2026-11-28', { aguaMl: 2000, energia: 2 })
    renderizarEn('/habitos')
    expect(await screen.findByRole('button', { name: 'Día siguiente' })).toBeDisabled()
    await u.click(screen.getByRole('button', { name: 'Día anterior' }))
    expect(await screen.findByText('Ayer')).toBeInTheDocument()
    expect(await within(await screen.findByRole('region', { name: 'Agua' })).findByText('¡Meta cumplida!')).toBeInTheDocument()
    expect(await within(screen.getByRole('region', { name: 'Energía' })).findByText('Baja')).toBeInTheDocument()
    const semana = within(screen.getByRole('region', { name: 'Tu semana' }))
    expect(await semana.findByText('Agua: meta cumplida 1 día')).toBeInTheDocument()
  })

  it('Inicio suma un vaso de agua y Ajustes cambia las metas', async () => {
    const u = userEvent.setup()
    const { router } = renderizarEn('/')
    const tarjeta = within(await screen.findByRole('region', { name: 'Hábitos de hoy' }))
    await u.click(tarjeta.getByRole('button', { name: 'Sumar un vaso de agua' }))
    await u.click(tarjeta.getByRole('button', { name: 'Sumar un vaso de agua' }))
    expect(await tarjeta.findByText('0,5 / 2 l')).toBeInTheDocument()

    await router.navigate('/ajustes')
    await u.click(await screen.findByRole('button', { name: 'Sumar 0,25' }))
    await u.click(screen.getByRole('button', { name: 'Sumar 0,25' }))
    await waitFor(async () => expect((await obtenerAjustes()).metaAguaMl).toBe(2500))
    await router.navigate('/')
    expect(await within(await screen.findByRole('region', { name: 'Hábitos de hoy' })).findByText('0,5 / 2,5 l')).toBeInTheDocument()
  })
})
