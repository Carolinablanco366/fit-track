import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { BottomSheet } from './BottomSheet'
import { NumberStepper } from './NumberStepper'
import { ProgressRing } from './Progress'
import { SegmentedControl } from './SegmentedControl'

function StepperControlado({ inicial = 40 }: { inicial?: number }) {
  const [valor, setValor] = useState(inicial)
  return <NumberStepper etiqueta="Peso" unidad="kg" valor={valor} onChange={setValor} paso={2.5} decimales />
}

describe('NumberStepper', () => {
  it('suma y resta con el paso indicado', async () => {
    render(<StepperControlado />)
    await userEvent.click(screen.getByRole('button', { name: 'Sumar 2,5' }))
    expect(screen.getByLabelText('Peso')).toHaveValue('42,5')
    await userEvent.click(screen.getByRole('button', { name: 'Restar 2,5' }))
    await userEvent.click(screen.getByRole('button', { name: 'Restar 2,5' }))
    expect(screen.getByLabelText('Peso')).toHaveValue('37,5')
  })

  it('acepta coma decimal al escribir', async () => {
    render(<StepperControlado />)
    const campo = screen.getByLabelText('Peso')
    await userEvent.clear(campo)
    await userEvent.type(campo, '52,5{Enter}')
    expect(campo).toHaveValue('52,5')
  })

  it('no baja de cero e ignora texto inválido', async () => {
    render(<StepperControlado inicial={0} />)
    expect(screen.getByRole('button', { name: 'Restar 2,5' })).toBeDisabled()
    const campo = screen.getByLabelText('Peso')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'abc{Enter}')
    expect(campo).toHaveValue('0')
  })
})

describe('ProgressRing', () => {
  it('expone el progreso a lectores de pantalla', () => {
    render(<ProgressRing valor={3} maximo={4} etiqueta="Objetivo semanal" />)
    const anillo = screen.getByRole('progressbar', { name: 'Objetivo semanal' })
    expect(anillo).toHaveAttribute('aria-valuenow', '3')
    expect(anillo).toHaveAttribute('aria-valuemax', '4')
  })
})

describe('SegmentedControl', () => {
  it('cambia la opción seleccionada', async () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl
        etiqueta="Período"
        valor="semana"
        onChange={onChange}
        opciones={[
          { valor: 'semana', etiqueta: 'Semana' },
          { valor: 'mes', etiqueta: 'Mes' },
        ]}
      />,
    )
    expect(screen.getByRole('radio', { name: 'Semana' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(screen.getByRole('radio', { name: 'Mes' }))
    expect(onChange).toHaveBeenCalledWith('mes')
  })
})

describe('BottomSheet', () => {
  it('se cierra con Escape y con el botón Cerrar', async () => {
    const onCerrar = vi.fn()
    render(
      <BottomSheet abierto onCerrar={onCerrar} titulo="Nuevo ejercicio">
        contenido
      </BottomSheet>,
    )
    expect(screen.getByRole('dialog', { name: 'Nuevo ejercicio' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onCerrar).toHaveBeenCalledTimes(2)
  })
})

describe('BottomSheet y foco', () => {
  it('no pierde el foco del campo cuando la pantalla de fondo se vuelve a dibujar', async () => {
    function Contador() {
      const [n, setN] = useState(0)
      return (
        <>
          <button onClick={() => setN(n + 1)}>Redibujar {n}</button>
          <BottomSheet abierto onCerrar={() => {}} titulo="Notas">
            <textarea aria-label="Texto" />
          </BottomSheet>
        </>
      )
    }
    render(<Contador />)
    const campo = screen.getByLabelText('Texto')
    await userEvent.type(campo, 'Ho')
    // Redibujar sin mover el foco (como hace el cronómetro).
    screen.getByRole('button', { name: /Redibujar/ }).click()
    await userEvent.type(campo, 'la', { skipClick: true })
    expect(campo).toHaveValue('Hola')
    expect(campo).toHaveFocus()
  })
})
