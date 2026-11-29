import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from './App'

describe('App', () => {
  it('muestra la marca FIT BY CARO', () => {
    render(<App />)
    expect(screen.getByLabelText('FIT BY CARO')).toBeInTheDocument()
  })

  it('está en español', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Empezar' })).toBeInTheDocument()
  })
})
