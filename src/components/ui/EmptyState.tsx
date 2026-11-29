import type { LucideIcon } from 'lucide-react'

import { cn } from '../../lib/cn'

type EmptyStateProps = {
  icono: LucideIcon
  titulo: string
  texto: string
  accion?: React.ReactNode
  className?: string
}

export function EmptyState({ icono: Icono, titulo, texto, accion, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-10 text-center', className)}>
      <span className="grid size-14 place-items-center rounded-full bg-malva-50 text-lavanda-tinta">
        <Icono aria-hidden size={26} strokeWidth={1.75} />
      </span>
      <h2 className="text-encabezado">{titulo}</h2>
      <p className="max-w-72 text-cuerpo text-topo-texto">{texto}</p>
      {accion && <div className="mt-2">{accion}</div>}
    </div>
  )
}
