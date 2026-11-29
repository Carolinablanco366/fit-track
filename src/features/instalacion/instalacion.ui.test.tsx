import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ErrorDeRuta } from '../../app/PantallaError'
import { db } from '../../db/db'
import { renderizarEn } from '../../test/renderizar'

beforeEach(async () => {
  await db.delete()
  await db.open()
})
afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'standalone')
})

describe('Guía de instalación', () => {
  it('en Safari sin instalar muestra los pasos y se puede ocultar', async () => {
    const u = userEvent.setup()
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: false })
    renderizarEn('/')
    const guia = within(await screen.findByRole('region', { name: 'Instalar la app' }))
    expect(guia.getByText('Compartir')).toBeInTheDocument()
    expect(guia.getByText('Agregar a inicio')).toBeInTheDocument()
    await u.click(guia.getByRole('button', { name: 'Entendido' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Instalar la app' })).not.toBeInTheDocument())
  })

  it('instalada en la pantalla de inicio no muestra la guía', async () => {
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: true })
    renderizarEn('/')
    await screen.findByRole('heading', { name: 'Hola, Caro' })
    expect(screen.queryByRole('region', { name: 'Instalar la app' })).not.toBeInTheDocument()
  })
})

describe('Pantallas de error', () => {
  const renderizarError = (error: unknown) => {
    const router = createMemoryRouter([
      {
        path: '/',
        errorElement: <ErrorDeRuta />,
        loader: () => {
          throw error
        },
        element: <p>nunca</p>,
      },
    ])
    render(<RouterProvider router={router} />)
  }

  it('una pantalla que no se pudo descargar explica que los datos no se perdieron', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    renderizarError(new TypeError('Failed to fetch dynamically imported module: /assets/RutinasPage.js'))
    expect(await screen.findByRole('heading', { name: 'No se pudo cargar esta pantalla' })).toBeInTheDocument()
    expect(screen.getByText(/tus datos no se perdieron/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeInTheDocument()
  })

  it('un error inesperado muestra un mensaje amable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    renderizarError(new Error('boom'))
    expect(await screen.findByRole('heading', { name: 'Algo salió mal' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toBeInTheDocument()
  })
})
