import { Minus, Plus } from 'lucide-react'
import { useId, useState } from 'react'

import { cn } from '../../lib/cn'
import { formatearNumero, interpretarNumero } from '../../lib/formato'
import { IconButton } from './IconButton'

type NumberStepperProps = {
  etiqueta: string
  valor: number
  onChange: (valor: number) => void
  paso?: number
  min?: number
  max?: number
  unidad?: string
  /** Muestra teclado con coma decimal (peso) o solo enteros (repeticiones). */
  decimales?: boolean
  className?: string
}

function redondear(valor: number) {
  return Math.round(valor * 100) / 100
}

/** Selector numérico grande para peso y repeticiones. */
export function NumberStepper({
  etiqueta,
  valor,
  onChange,
  paso = 1,
  min = 0,
  max = 9999,
  unidad,
  decimales = false,
  className,
}: NumberStepperProps) {
  const id = useId()
  const [borrador, setBorrador] = useState<string | null>(null)

  const limitar = (v: number) => Math.min(max, Math.max(min, redondear(v)))

  const confirmar = () => {
    if (borrador === null) return
    const n = interpretarNumero(borrador)
    if (n !== null) onChange(limitar(decimales ? n : Math.round(n)))
    setBorrador(null)
  }

  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      <label htmlFor={id} className="text-etiqueta uppercase text-topo-texto">
        {etiqueta}
      </label>
      <div className="flex items-center gap-2">
        <IconButton
          icono={Minus}
          etiqueta={`Restar ${formatearNumero(paso)}`}
          onClick={() => onChange(limitar(valor - paso))}
          disabled={valor <= min}
        />
        <div className="flex w-22 items-baseline justify-center gap-1">
          <input
            id={id}
            type="text"
            inputMode={decimales ? 'decimal' : 'numeric'}
            autoComplete="off"
            value={borrador ?? formatearNumero(valor)}
            onFocus={(e) => {
              setBorrador(formatearNumero(valor))
              e.currentTarget.select()
            }}
            onChange={(e) => setBorrador(e.target.value)}
            onBlur={confirmar}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            className="cifras w-full min-w-0 bg-transparent text-center text-[1.75rem]! leading-9 font-bold tracking-tight outline-none"
          />
          {unidad && <span className="text-pie text-topo-texto">{unidad}</span>}
        </div>
        <IconButton
          icono={Plus}
          etiqueta={`Sumar ${formatearNumero(paso)}`}
          onClick={() => onChange(limitar(valor + paso))}
          disabled={valor >= max}
        />
      </div>
    </div>
  )
}
