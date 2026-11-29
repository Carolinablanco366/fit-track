import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { obtenerAjustes } from '../../db/ajustes'
import { sincronizarBiblioteca } from '../../db/biblioteca/sincronizar'
import { registrarPeso } from '../../db/cuerpo'
import { db } from '../../db/db'
import { crearRespaldo, registrarCopia, validarRespaldo } from '../../db/respaldo'
import { crearRutina } from '../../db/rutinas'
import { renderizarEn } from '../../test/renderizar'

const HOY = new Date(2026, 10, 29, 20)

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(HOY)
  await db.delete()
  await db.open()
  await sincronizarBiblioteca()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'share')
  Reflect.deleteProperty(navigator, 'canShare')
})

function simularCompartir(resultado: 'ok' | 'cancelar') {
  const compartido: File[] = []
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
  Object.defineProperty(navigator, 'share', {
    configurable: true,
    value: vi.fn(async ({ files }: { files: File[] }) => {
      compartido.push(...files)
      if (resultado === 'cancelar') throw new DOMException('cancelado', 'AbortError')
    }),
  })
  return compartido
}

describe('Exportar y recordatorio', () => {
  it('recuerda hacer copia, exporta por la hoja de compartir y registra la fecha', async () => {
    const u = userEvent.setup()
    await registrarPeso({ fecha: '2026-11-28', pesoKg: 62.4 })
    const archivos = simularCompartir('ok')
    const { router } = renderizarEn('/')

    const aviso = within(await screen.findByRole('region', { name: 'Recordatorio de copia de seguridad' }))
    expect(aviso.getByText('Todavía no hiciste ninguna copia de seguridad.')).toBeInTheDocument()
    await u.click(aviso.getByRole('button', { name: 'Hacer copia' }))
    expect(await screen.findByText('Copia de seguridad lista')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Recordatorio de copia de seguridad' })).not.toBeInTheDocument())

    // El archivo compartido es una copia válida y completa
    expect(archivos).toHaveLength(1)
    expect(archivos[0]!.name).toBe('fit-by-caro-copia-2026-11-29.json')
    expect(archivos[0]!.type).toBe('application/json')
    const v = await validarRespaldo(await archivos[0]!.text())
    expect(v.valido && v.resumen.pesos).toBe(1)

    await router.navigate('/ajustes')
    const seccion = within(await screen.findByRole('region', { name: 'Copia de seguridad' }))
    expect(seccion.getByText('Última copia: 29/11/2026 (hoy).')).toBeInTheDocument()
    expect(seccion.getByText('Tus datos están respaldados.')).toBeInTheDocument()
  })

  it('si se cancela la hoja de compartir no se registra la copia', async () => {
    const u = userEvent.setup()
    await registrarPeso({ fecha: '2026-11-28', pesoKg: 62.4 })
    simularCompartir('cancelar')
    renderizarEn('/ajustes')
    await u.click(await screen.findByRole('button', { name: 'Exportar copia' }))
    expect(await screen.findByText('No se guardó la copia')).toBeInTheDocument()
    expect(await db.meta.get('ultimaCopia')).toBeUndefined()
  })

  it('a los 7 días vuelve el recordatorio; "Más tarde" lo oculta hasta mañana; el plazo se configura', async () => {
    const u = userEvent.setup()
    await registrarPeso({ fecha: '2026-11-20', pesoKg: 62.4 })
    await registrarCopia(db, new Date(2026, 10, 22, 10).getTime())
    const { router } = renderizarEn('/')
    const aviso = within(await screen.findByRole('region', { name: 'Recordatorio de copia de seguridad' }))
    expect(aviso.getByText('Hace 7 días que no hacés una copia de seguridad.')).toBeInTheDocument()
    await u.click(aviso.getByRole('button', { name: 'Más tarde' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Recordatorio de copia de seguridad' })).not.toBeInTheDocument())

    await router.navigate('/ajustes')
    const seccion = within(await screen.findByRole('region', { name: 'Copia de seguridad' }))
    expect(seccion.getByText('Última copia: 22/11/2026 (hace 7 días).')).toBeInTheDocument()
    await u.click(seccion.getByRole('button', { name: 'Sumar 1' }))
    await waitFor(async () => expect((await obtenerAjustes()).recordatorioCopiaDias).toBe(8))
  })
})

describe('Importar', () => {
  async function archivoDeCopia() {
    await crearRutina({ nombre: 'Rutina de la copia' })
    await registrarPeso({ fecha: '2026-11-10', pesoKg: 63 })
    const texto = JSON.stringify(await crearRespaldo())
    // Datos "actuales" distintos de los de la copia
    await crearRutina({ nombre: 'Rutina nueva' })
    await registrarPeso({ fecha: '2026-11-28', pesoKg: 62 })
    return new File([texto], 'fit-by-caro-copia-2026-11-20.json', { type: 'application/json' })
  }

  it('valida, muestra la vista previa, pide confirmación, importa y permite deshacer', async () => {
    const u = userEvent.setup()
    const archivo = await archivoDeCopia()
    renderizarEn('/ajustes/importar')
    await u.upload(await screen.findByLabelText('Archivo de copia de seguridad'), archivo)

    const contenido = within(await screen.findByRole('region', { name: 'Contenido del archivo' }))
    expect(contenido.getByText('Copia válida')).toBeInTheDocument()
    expect(contenido.getByText(/fit-by-caro-copia-2026-11-20\.json · versión/)).toBeInTheDocument()

    const filas = within(screen.getByRole('table')).getAllByRole('row').map((f) => f.textContent)
    expect(filas).toContain('Rutinas21')
    expect(filas).toContain('Registros de peso21')
    expect(screen.getByText(/El archivo tiene menos datos que los actuales/)).toBeInTheDocument()

    // Nada cambió todavía; el botón exige confirmar
    expect(await db.rutinas.count()).toBe(2)
    const confirmar = within(screen.getByRole('region', { name: 'Confirmar importación' }))
    const boton = confirmar.getByRole('button', { name: 'Reemplazar mis datos' })
    expect(boton).toBeDisabled()
    await u.click(confirmar.getByRole('checkbox', { name: /Entiendo que mis datos actuales se reemplazarán/ }))
    expect(boton).toBeEnabled()
    await u.click(boton)

    const listo = within(await screen.findByRole('region', { name: 'Importación completa' }))
    expect(listo.getByText('Datos importados')).toBeInTheDocument()
    expect((await db.rutinas.toArray()).map((r) => r.nombre)).toEqual(['Rutina de la copia'])
    expect(await db.pesosCorporales.count()).toBe(1)

    await u.click(listo.getByRole('button', { name: 'Deshacer importación' }))
    expect(await screen.findByText('Se restauraron tus datos anteriores')).toBeInTheDocument()
    expect((await db.rutinas.toArray()).map((r) => r.nombre).sort()).toEqual(['Rutina de la copia', 'Rutina nueva'])
    expect(await db.pesosCorporales.count()).toBe(2)
  })

  it('rechaza archivos inválidos sin tocar los datos', async () => {
    const u = userEvent.setup()
    await crearRutina({ nombre: 'Mi rutina' })
    renderizarEn('/ajustes/importar')
    await u.upload(
      await screen.findByLabelText('Archivo de copia de seguridad'),
      new File(['{"app":"otra-app"}'], 'otra.json', { type: 'application/json' }),
    )
    const error = within(await screen.findByRole('region', { name: 'Archivo no válido' }))
    expect(error.getByRole('alert')).toHaveTextContent('El archivo no es una copia de seguridad de FIT BY CARO.')
    expect(error.getByText('Tus datos actuales no se modificaron.')).toBeInTheDocument()
    expect((await db.rutinas.toArray()).map((r) => r.nombre)).toEqual(['Mi rutina'])
  })

  it('cancelar en la vista previa no cambia nada', async () => {
    const u = userEvent.setup()
    const archivo = await archivoDeCopia()
    const { router } = renderizarEn('/ajustes')
    await u.click(await screen.findByRole('button', { name: 'Importar copia' }))
    await u.upload(await screen.findByLabelText('Archivo de copia de seguridad'), archivo)
    await u.click(within(await screen.findByRole('region', { name: 'Confirmar importación' })).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/ajustes'))
    expect(await db.rutinas.count()).toBe(2)
  })
})
