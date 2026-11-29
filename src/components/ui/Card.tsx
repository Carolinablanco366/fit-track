import type { HTMLAttributes } from 'react'

import { cn } from '../../lib/cn'

type Variante = 'blanca' | 'destacada' | 'suave'

const variantes: Record<Variante, string> = {
  blanca: 'bg-blanco shadow-suave',
  destacada: 'bg-linear-135 from-blanco via-[#eee7f0] to-malva shadow-suave',
  suave: 'bg-malva-50',
}

type CardProps = HTMLAttributes<HTMLElement> & {
  variante?: Variante
  /** Quita el relleno interno (útil para listas). */
  sinRelleno?: boolean
}

export function Card({ variante = 'blanca', sinRelleno, className, ...props }: CardProps) {
  return (
    <section
      className={cn('rounded-tarjeta', !sinRelleno && 'p-5', variantes[variante], className)}
      {...props}
    />
  )
}

type SectionTitleProps = {
  children: React.ReactNode
  accion?: React.ReactNode
  className?: string
}

/** Rótulo en mayúsculas para encabezar bloques ("ESTA SEMANA"). */
export function SectionTitle({ children, accion, className }: SectionTitleProps) {
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <h2 className="text-etiqueta uppercase text-topo-texto">{children}</h2>
      {accion}
    </div>
  )
}
