import { cn } from '../../lib/cn'

type ChipProps = {
  children: React.ReactNode
  seleccionado?: boolean
  onClick?: () => void
  className?: string
}

const base =
  'inline-flex h-8 shrink-0 items-center rounded-full px-3.5 text-pie font-semibold transition-colors duration-200 ease-suave'

/** Chip de filtro (con onClick) o etiqueta estática (sin onClick). */
export function Chip({ children, seleccionado = false, onClick, className }: ChipProps) {
  if (!onClick) {
    return <span className={cn(base, 'bg-niebla/70 text-carbon', className)}>{children}</span>
  }
  return (
    <button
      type="button"
      aria-pressed={seleccionado}
      onClick={onClick}
      className={cn(
        base,
        'area-toque focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta',
        seleccionado
          ? 'bg-malva text-carbon'
          : 'bg-blanco text-carbon ring-1 ring-niebla ring-inset active:bg-fondo',
        className,
      )}
    >
      {children}
    </button>
  )
}
