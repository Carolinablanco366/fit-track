import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

import { cn } from '../../lib/cn'
import { Sparkline } from './Sparkline'

type StatTileProps = {
  etiqueta: string
  valor: string
  unidad?: string
  /** Variación en porcentaje respecto del período anterior. */
  variacion?: number
  tendencia?: number[]
  className?: string
}

export function StatTile({ etiqueta, valor, unidad, variacion, tendencia, className }: StatTileProps) {
  const sube = variacion !== undefined && variacion >= 0
  const Flecha = sube ? ArrowUpRight : ArrowDownRight
  return (
    <section className={cn('flex flex-col gap-2 rounded-tarjeta bg-blanco p-4 shadow-suave', className)}>
      <h3 className="text-etiqueta uppercase text-topo-texto">{etiqueta}</h3>
      <p className="cifras flex items-baseline gap-1">
        <span className="text-[1.625rem] leading-8 font-bold tracking-tight">{valor}</span>
        {unidad && <span className="text-pie text-topo-texto">{unidad}</span>}
      </p>
      <div className="flex items-end justify-between gap-2">
        {variacion !== undefined ? (
          <span
            className={cn(
              'cifras inline-flex items-center gap-0.5 text-pie font-semibold',
              sube ? 'text-lavanda-tinta' : 'text-topo-texto',
            )}
          >
            <Flecha aria-hidden size={14} strokeWidth={2} />
            {`${sube ? '+' : ''}${variacion.toLocaleString('es-AR')} %`}
          </span>
        ) : (
          <span />
        )}
        {tendencia && <Sparkline valores={tendencia} ancho={64} alto={24} />}
      </div>
    </section>
  )
}
