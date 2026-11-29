import { useId, useState } from 'react'

import { Lectura } from './Lectura'
import { guias, useAncho } from './useAncho'

export type DatoLinea = { x: number; titulo: string; valor: number }

type GraficoLineaProps = {
  datos: DatoLinea[]
  formatear: (v: number) => string
  formatearEje?: (v: number) => string
  descripcion: string
  alto?: number
  /** Texto de ayuda de la lectura (por defecto, para sesiones de entrenamiento). */
  ayuda?: string
}

const IZQ = 44
const DER = 12
const ABAJO = 8
const ARRIBA = 20

/** Línea de una sola serie en el tiempo, con área suave, cruz de guía y detalle al tocar. */
export function GraficoLinea({
  datos,
  formatear,
  formatearEje = formatear,
  descripcion,
  alto = 180,
  ayuda = 'Tocá el gráfico para ver cada sesión',
}: GraficoLineaProps) {
  const id = useId()
  const [ref, ancho] = useAncho<HTMLDivElement>()
  const [elegido, setElegido] = useState<number | null>(null)

  const valores = datos.map((d) => d.valor)
  const minV = Math.min(...valores)
  const maxV = Math.max(...valores)
  const margen = (maxV - minV) * 0.2 || Math.max(1, maxV * 0.1)
  const bajo = Math.max(0, minV - margen)
  const alto2 = maxV + margen
  const lineas = guias(bajo, alto2)
  const plotW = Math.max(1, ancho - IZQ - DER)
  const plotH = alto - ABAJO - ARRIBA
  const x0 = datos[0]?.x ?? 0
  const x1 = datos.at(-1)?.x ?? 1
  const x = (v: number) => (datos.length === 1 ? IZQ + plotW / 2 : IZQ + ((v - x0) / (x1 - x0 || 1)) * plotW)
  const y = (v: number) => ARRIBA + plotH - ((v - bajo) / (alto2 - bajo || 1)) * plotH
  const puntos = datos.map((d) => [x(d.x), y(d.valor)] as const)
  const linea = puntos.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ')
  const area = puntos.length > 1 ? `${linea} L${puntos.at(-1)![0]},${ARRIBA + plotH} L${puntos[0]![0]},${ARRIBA + plotH} Z` : ''

  const elegirCercano = (clientX: number, rect: DOMRect) => {
    const px = clientX - rect.left
    let mejor = 0
    puntos.forEach(([cx], i) => {
      if (Math.abs(cx - px) < Math.abs(puntos[mejor]![0] - px)) mejor = i
    })
    setElegido(mejor)
  }

  const ultimo = datos.length - 1

  return (
    <div ref={ref} className="relative flex flex-col gap-3">
      <svg
        width={ancho}
        height={alto}
        role="img"
        aria-label={descripcion}
        className="block touch-pan-y overflow-visible"
        onPointerMove={(e) => elegirCercano(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerDown={(e) => elegirCercano(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setElegido(null)}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-malva)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--color-malva)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {lineas.map((v) => (
          <g key={v}>
            <line x1={IZQ} x2={ancho - DER} y1={y(v)} y2={y(v)} stroke="var(--color-niebla)" strokeWidth={1} />
            <text x={IZQ - 6} y={y(v)} dy="0.32em" textAnchor="end" className="cifras fill-topo-texto text-[10px]">
              {formatearEje(v)}
            </text>
          </g>
        ))}
        {area && <path d={area} fill={`url(#${CSS.escape(id)})`} />}
        {elegido !== null && puntos[elegido] && (
          <line
            x1={puntos[elegido][0]}
            x2={puntos[elegido][0]}
            y1={ARRIBA}
            y2={ARRIBA + plotH}
            stroke="var(--color-topo)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}
        <path d={linea} fill="none" stroke="var(--color-lavanda-tinta)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {puntos.map(([px, py], i) => (
          <circle
            key={datos[i]!.x}
            cx={px}
            cy={py}
            r={elegido === i ? 6 : 4}
            fill="var(--color-lavanda-tinta)"
            stroke="var(--color-blanco)"
            strokeWidth={2}
          />
        ))}
        {elegido === null && puntos[ultimo] && (
          <text
            x={puntos[ultimo][0]}
            // Si la línea baja hacia el último punto, la etiqueta va debajo; si sube, arriba.
            y={puntos[ultimo][1] > (puntos[ultimo - 1]?.[1] ?? Infinity) ? puntos[ultimo][1] + 20 : puntos[ultimo][1] - 10}
            textAnchor={datos.length > 1 ? 'end' : 'middle'}
            className="cifras fill-carbon text-[11px] font-semibold"
          >
            {formatear(datos[ultimo]!.valor)}
          </text>
        )}
      </svg>
      <Lectura
        titulo={elegido !== null ? datos[elegido]?.titulo : undefined}
        valor={elegido !== null && datos[elegido] ? formatear(datos[elegido].valor) : undefined}
        ayuda={ayuda}
      />
    </div>
  )
}
