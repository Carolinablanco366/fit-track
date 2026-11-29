import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

import { cn } from '../../lib/cn'

type Variante = 'primario' | 'secundario' | 'discreto' | 'peligro'
type Tamano = 'sm' | 'md' | 'lg'

const variantes: Record<Variante, string> = {
  primario: 'bg-lavanda text-carbon shadow-suave active:bg-lavanda-600',
  secundario: 'bg-blanco text-carbon ring-1 ring-niebla ring-inset active:bg-fondo',
  discreto: 'text-lavanda-tinta active:bg-lavanda-50',
  peligro: 'bg-blanco text-alerta ring-1 ring-niebla ring-inset active:bg-malva-50',
}

const tamanos: Record<Tamano, string> = {
  sm: 'h-9 px-4 text-pie font-semibold gap-1.5',
  md: 'h-12 px-6 text-boton gap-2',
  lg: 'h-14 px-7 text-boton gap-2',
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante
  tamano?: Tamano
  icono?: LucideIcon
  bloque?: boolean
}

export function Button({
  variante = 'primario',
  tamano = 'md',
  icono: Icono,
  bloque = false,
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex select-none items-center justify-center rounded-full font-semibold',
        'transition duration-200 ease-suave active:scale-[0.98]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta',
        'disabled:pointer-events-none disabled:opacity-50',
        variantes[variante],
        tamanos[tamano],
        bloque && 'w-full',
        className,
      )}
      {...props}
    >
      {Icono && <Icono aria-hidden size={tamano === 'sm' ? 16 : 20} strokeWidth={1.75} />}
      {children}
    </button>
  )
}
