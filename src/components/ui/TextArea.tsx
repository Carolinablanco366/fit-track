import { useId, type TextareaHTMLAttributes } from 'react'

import { cn } from '../../lib/cn'

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  etiqueta: string
  ayuda?: string
  error?: string
}

export function TextArea({ etiqueta, ayuda, error, className, id, rows = 4, ...props }: TextAreaProps) {
  const idGenerado = useId()
  const idCampo = id ?? idGenerado
  const idDescripcion = `${idCampo}-desc`
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={idCampo} className="text-pie font-semibold text-carbon">
        {etiqueta}
      </label>
      <textarea
        id={idCampo}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? idDescripcion : undefined}
        className={cn(
          'resize-none rounded-interno bg-blanco px-4 py-3 font-medium text-carbon ring-1 ring-niebla ring-inset',
          'placeholder:text-topo-texto transition-shadow duration-200 ease-suave',
          'outline-none focus:ring-2 focus:ring-lavanda',
          error && 'ring-alerta focus:ring-alerta',
        )}
        {...props}
      />
      {(error || ayuda) && (
        <p id={idDescripcion} className={cn('text-pie', error ? 'text-alerta' : 'text-topo-texto')}>
          {error ?? ayuda}
        </p>
      )}
    </div>
  )
}
