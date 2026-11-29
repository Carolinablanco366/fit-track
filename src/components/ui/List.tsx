import { ChevronRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

import { cn } from '../../lib/cn'

export function ListGroup({
  children,
  className,
  etiqueta,
}: {
  children: React.ReactNode
  className?: string
  etiqueta?: string
}) {
  return (
    <ul aria-label={etiqueta} className={cn('divide-y divide-niebla/80 overflow-hidden rounded-tarjeta bg-blanco shadow-suave', className)}>
      {children}
    </ul>
  )
}

type ListItemProps = {
  titulo: string
  subtitulo?: string
  icono?: LucideIcon
  /** Navega a esta ruta al tocar. */
  a?: string
  onClick?: () => void
  final?: React.ReactNode
}

export function ListItem({ titulo, subtitulo, icono: Icono, a, onClick, final }: ListItemProps) {
  const contenido = (
    <>
      {Icono && (
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
          <Icono aria-hidden size={20} strokeWidth={1.75} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold">{titulo}</span>
        {subtitulo && <span className="truncate text-pie text-topo-texto">{subtitulo}</span>}
      </span>
      {final ?? ((a || onClick) && <ChevronRight aria-hidden size={18} strokeWidth={1.75} className="text-topo" />)}
    </>
  )
  const clases =
    'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 active:bg-fondo focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavanda-tinta'

  return (
    <li>
      {a ? (
        <Link to={a} className={clases}>
          {contenido}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={clases}>
          {contenido}
        </button>
      ) : (
        <div className={clases}>{contenido}</div>
      )}
    </li>
  )
}
