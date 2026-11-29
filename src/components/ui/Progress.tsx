import { useId } from 'react'

import { cn } from '../../lib/cn'

function porcentaje(valor: number, maximo: number) {
  if (maximo <= 0) return 0
  return Math.min(1, Math.max(0, valor / maximo))
}

type ProgressRingProps = {
  valor: number
  maximo: number
  etiqueta: string
  tamano?: number
  grosor?: number
  children?: React.ReactNode
  className?: string
}

/** Anillo de progreso con degradé malva → lavanda sobre pista niebla. */
export function ProgressRing({
  valor,
  maximo,
  etiqueta,
  tamano = 120,
  grosor = 10,
  children,
  className,
}: ProgressRingProps) {
  const id = useId()
  const radio = (tamano - grosor) / 2
  const circunferencia = 2 * Math.PI * radio
  const p = porcentaje(valor, maximo)

  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuenow={Math.min(valor, maximo)}
      className={cn('relative inline-grid place-items-center', className)}
      style={{ width: tamano, height: tamano }}
    >
      <svg width={tamano} height={tamano} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--color-malva)" />
            <stop offset="100%" stopColor="var(--color-lavanda)" />
          </linearGradient>
        </defs>
        <circle
          cx={tamano / 2}
          cy={tamano / 2}
          r={radio}
          fill="none"
          stroke="var(--color-niebla)"
          strokeWidth={grosor}
        />
        <circle
          cx={tamano / 2}
          cy={tamano / 2}
          r={radio}
          fill="none"
          stroke={`url(#${CSS.escape(id)})`}
          strokeWidth={grosor}
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={circunferencia * (1 - p)}
          className="transition-[stroke-dashoffset] duration-700 ease-suave"
          opacity={p === 0 ? 0 : 1}
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center text-center">{children}</div>}
    </div>
  )
}

type ProgressBarProps = {
  valor: number
  maximo: number
  etiqueta: string
  className?: string
}

export function ProgressBar({ valor, maximo, etiqueta, className }: ProgressBarProps) {
  const p = porcentaje(valor, maximo)
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuenow={Math.min(valor, maximo)}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-niebla', className)}
    >
      <div
        className="h-full rounded-full bg-linear-to-r from-malva to-lavanda transition-[width] duration-700 ease-suave"
        style={{ width: `${p * 100}%` }}
      />
    </div>
  )
}
