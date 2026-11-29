import { useState } from 'react'

import { Lectura } from './Lectura'
import { guias, useAncho } from './useAncho'

export type DatoBarra = { etiqueta: string; titulo: string; valor: number }

type GraficoBarrasProps = {
  datos: DatoBarra[]
  formatear: (v: number) => string
  /** Formato corto para el eje y la etiqueta directa (por defecto, el mismo). */
  formatearEje?: (v: number) => string
  descripcion: string
  alto?: number
}

const IZQ = 42
const ABAJO = 22
const ARRIBA = 18

/** Barras verticales de una sola serie, con barra destacada y detalle al tocar. */
export function GraficoBarras({ datos, formatear, formatearEje = formatear, descripcion, alto = 168 }: GraficoBarrasProps) {
  const [ref, ancho] = useAncho<HTMLDivElement>()
  const [elegido, setElegido] = useState<number | null>(null)
  const max = Math.max(...datos.map((d) => d.valor), 0)
  const lineas = max > 0 ? guias(0, max) : [0]
  const tope = Math.max(max, lineas.at(-1) ?? 0) || 1
  const plotW = Math.max(1, ancho - IZQ)
  const plotH = alto - ABAJO - ARRIBA
  const slot = plotW / datos.length
  const barW = Math.max(4, Math.min(28, slot - Math.max(4, slot * 0.35)))
  const y = (v: number) => ARRIBA + plotH - (v / tope) * plotH
  const indiceMax = datos.reduce((m, d, i) => (d.valor > (datos[m]?.valor ?? -1) ? i : m), 0)

  return (
    <div ref={ref} className="relative flex flex-col gap-3" onPointerLeave={(e) => e.pointerType === 'mouse' && setElegido(null)}>
      <svg width={ancho} height={alto} role="img" aria-label={descripcion} className="block overflow-visible">
        {lineas.map((v) => (
          <g key={v}>
            <line x1={IZQ} x2={ancho} y1={y(v)} y2={y(v)} stroke="var(--color-niebla)" strokeWidth={1} />
            <text x={IZQ - 6} y={y(v)} dy="0.32em" textAnchor="end" className="cifras fill-topo-texto text-[10px]">
              {formatearEje(v)}
            </text>
          </g>
        ))}
        {datos.map((d, i) => {
          const cx = IZQ + slot * i + slot / 2
          const h = Math.max(0, y(0) - y(d.valor))
          const r = Math.min(4, barW / 2, h)
          const x0 = cx - barW / 2
          const base = y(0)
          const activo = elegido === i
          return (
            <g key={d.titulo}>
              {d.valor > 0 && (
                <path
                  d={`M${x0},${base} V${base - h + r} Q${x0},${base - h} ${x0 + r},${base - h} H${x0 + barW - r} Q${x0 + barW},${base - h} ${x0 + barW},${base - h + r} V${base} Z`}
                  fill={activo ? 'var(--color-lavanda-tinta)' : 'var(--color-lavanda)'}
                  className="transition-[fill] duration-150"
                />
              )}
              {/* Etiqueta directa solo en la barra más alta (o la elegida). */}
              {d.valor > 0 && (i === indiceMax ? elegido === null : false) && (
                <text x={cx} y={base - h - 6} textAnchor="middle" className="cifras fill-carbon text-[10px] font-semibold">
                  {formatearEje(d.valor)}
                </text>
              )}
              <text x={cx} y={alto - 6} textAnchor="middle" className="fill-topo-texto text-[10px]">
                {d.etiqueta}
              </text>
              <rect
                x={IZQ + slot * i}
                y={0}
                width={slot}
                height={alto}
                fill="transparent"
                data-testid={`barra-${i}`}
                // En pantallas táctiles el toque abre el detalle; el "hover" es solo para mouse.
                onPointerEnter={(e) => e.pointerType === 'mouse' && setElegido(i)}
                onClick={() => setElegido(i)}
              />
            </g>
          )
        })}
      </svg>
      <Lectura
        titulo={elegido !== null ? datos[elegido]?.titulo : undefined}
        valor={elegido !== null && datos[elegido] ? formatear(datos[elegido].valor) : undefined}
        ayuda="Tocá una barra para ver el detalle"
      />
    </div>
  )
}
