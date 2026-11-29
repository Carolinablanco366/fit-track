import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

import { cn } from '../../lib/cn'

type Variante = 'suave' | 'plano' | 'primario'

const variantes: Record<Variante, string> = {
  suave: 'bg-blanco text-carbon shadow-suave active:bg-fondo',
  plano: 'text-carbon active:bg-niebla/60',
  primario: 'bg-lavanda text-carbon shadow-suave active:bg-lavanda-600',
}

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & {
  icono: LucideIcon
  /** Obligatorio: describe la acción para lectores de pantalla. */
  etiqueta: string
  variante?: Variante
  tamano?: number
}

export function IconButton({
  icono: Icono,
  etiqueta,
  variante = 'suave',
  tamano = 44,
  className,
  type = 'button',
  style,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={etiqueta}
      title={etiqueta}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        'transition duration-200 ease-suave active:scale-95',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta',
        'disabled:pointer-events-none disabled:opacity-40',
        variantes[variante],
        tamano < 44 && 'area-toque',
        className,
      )}
      style={{ width: tamano, height: tamano, ...style }}
      {...props}
    >
      <Icono aria-hidden size={Math.round(tamano / 2)} strokeWidth={1.75} />
    </button>
  )
}
