import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderizarEn } from '../test/renderizar'

describe('Navegación', () => {
  it('muestra la marca y las cinco pestañas en español', () => {
    renderizarEn('/')
    expect(screen.getByLabelText('FIT BY CARO')).toBeInTheDocument()
    const nav = within(screen.getByRole('navigation', { name: 'Navegación principal' }))
    for (const nombre of ['Inicio', 'Rutinas', 'Entrenar', 'Progreso', 'Más']) {
      expect(nav.getByRole('link', { name: nombre })).toBeInTheDocument()
    }
    expect(nav.getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page')
  })

  it('marca la pestaña activa', async () => {
    renderizarEn('/')
    await userEvent.click(screen.getByRole('link', { name: 'Rutinas' }))
    expect(await screen.findByRole('heading', { name: 'Rutinas' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Rutinas' })).toHaveAttribute('aria-current', 'page')
  })

  it('desde Más se llega a cada sección y "Más" queda activa', async () => {
    renderizarEn('/mas')
    await userEvent.click(await screen.findByRole('link', { name: /Cuerpo/ }))
    expect(await screen.findByRole('heading', { name: 'Cuerpo' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Más' })).toHaveAttribute('aria-current', 'page')
  })

  it('la guía de estilos renderiza sin errores', async () => {
    renderizarEn('/estilos')
    expect(await screen.findByRole('heading', { name: 'Estilos' })).toBeInTheDocument()
  })

  it('una ruta que no existe lleva al inicio', async () => {
    renderizarEn('/no-existe')
    expect(await screen.findByRole('heading', { name: 'Hola, Caro' })).toBeInTheDocument()
  })
})
