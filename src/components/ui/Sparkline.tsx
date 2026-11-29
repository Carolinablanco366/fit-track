import { useId } from 'react'

type SparklineProps = {
  valores: number[]
  ancho?: number
  alto?: number
  className?: string
}

/** Minigráfico de tendencia: línea lavanda con área malva que se desvanece. */
export function Sparkline({ valores, ancho = 96, alto = 32, className }: SparklineProps) {
  const id = useId()
  if (valores.length < 2) return null

  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const rango = max - min || 1
  const margen = 2
  const puntos = valores.map((v, i) => {
    const x = (i / (valores.length - 1)) * ancho
    const y = margen + (1 - (v - min) / rango) * (alto - margen * 2)
    return [x, y] as const
  })
  const linea = puntos.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${linea} L${ancho},${alto} L0,${alto} Z`

  return (
    <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-malva)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--color-malva)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${CSS.escape(id)})`} />
      <path
        d={linea}
        fill="none"
        stroke="var(--color-lavanda)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
